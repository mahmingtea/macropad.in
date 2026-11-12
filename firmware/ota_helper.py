# Safe Web Serial OTA Update Helper for MacroPad 3x3 Mini
import os

try:
    import binascii
except ImportError:
    binascii = None

try:
    import storage
except ImportError:
    storage = None

try:
    import supervisor
except ImportError:
    supervisor = None

try:
    import microcontroller
except ImportError:
    microcontroller = None

try:
    from version import FW_VERSION, FW_MODEL
except ImportError:
    FW_VERSION = "0.0.0"
    FW_MODEL = "3x3_mini"

ALLOWED_FILES = (
    "boot.py",
    "code.py",
    "kb.py",
    "ota_helper.py",
    "profiles.py",
    "rgb_manager.py",
    "serial_manager.py",
    "settings_manager.py",
    "version.py",
)

TMP_PATH = "/.ota_tmp"
BAK_PATH = "/.ota_bak"
MAX_FILE_BYTES = 262144

_B64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
_CRC_TABLE = None


def _get_crc_table():
    """Build standard IEEE 802.3 CRC-32 lookup table on first pure-Python call."""
    global _CRC_TABLE
    if _CRC_TABLE is not None:
        return _CRC_TABLE
    table = []
    for n in range(256):
        c = n
        for _ in range(8):
            if c & 1:
                c = 0xEDB88320 ^ (c >> 1)
            else:
                c >>= 1
        table.append(c)
    _CRC_TABLE = table
    return table


def crc32_update(data, crc=0):
    """Incrementally update an unsigned 32-bit IEEE CRC-32 checksum."""
    if binascii is not None and hasattr(binascii, "crc32"):
        return binascii.crc32(data, crc) & 0xFFFFFFFF
    table = _get_crc_table()
    c = (crc ^ 0xFFFFFFFF) & 0xFFFFFFFF
    for b in data:
        c = table[(c ^ b) & 0xFF] ^ (c >> 8)
    return (c ^ 0xFFFFFFFF) & 0xFFFFFFFF


def decode_base64(text):
    """Decode ASCII Base64 string into bytes, using binascii if available."""
    if binascii is not None and hasattr(binascii, "a2b_base64"):
        return binascii.a2b_base64(text)

    clean = text.strip()
    if len(clean) % 4 != 0:
        raise ValueError("Invalid base64 length")
    out = bytearray()
    for i in range(0, len(clean), 4):
        c0 = _B64_ALPHABET.find(clean[i])
        c1 = _B64_ALPHABET.find(clean[i + 1])
        p2 = clean[i + 2]
        p3 = clean[i + 3]
        if c0 < 0 or c1 < 0:
            raise ValueError("Invalid base64 char")
        c2 = 0 if p2 == "=" else _B64_ALPHABET.find(p2)
        c3 = 0 if p3 == "=" else _B64_ALPHABET.find(p3)
        if c2 < 0 or c3 < 0:
            raise ValueError("Invalid base64 char")
        val = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3
        out.append((val >> 16) & 0xFF)
        if p2 != "=":
            out.append((val >> 8) & 0xFF)
        if p3 != "=":
            out.append(val & 0xFF)
    return bytes(out)


def compute_file_crc32(path):
    """Compute lowercase 8-char IEEE CRC-32 hex for a file, or None if missing."""
    try:
        crc = 0
        with open(path, "rb") as f:
            while True:
                chunk = f.read(512)
                if not chunk:
                    break
                crc = crc32_update(chunk, crc)
        return "%08x" % (crc & 0xFFFFFFFF)
    except OSError:
        return None


def is_fs_writable():
    """Return True if CircuitPython flash root '/' can be written by Python."""
    if storage is None:
        return True
    try:
        mnt = storage.getmount("/")
        return not mnt.readonly
    except Exception:
        return False


def disable_autoreload():
    """Prevent CircuitPython from soft-rebooting mid-transfer as files change."""
    if supervisor is None:
        return
    try:
        supervisor.runtime.autoreload = False
        return
    except Exception:
        pass
    try:
        supervisor.disable_autoreload()
    except Exception:
        pass


def _safe_remove(path):
    try:
        os.remove(path)
    except OSError:
        pass


class OtaManager:
    """Chunked, CRC-verified atomic OTA file receiver over Web Serial."""

    def __init__(self, root_dir="/"):
        self.root_dir = root_dir if root_dir.endswith("/") else root_dir + "/"
        self._tmp_path = self.root_dir + ".ota_tmp"
        self._bak_path = self.root_dir + ".ota_bak"
        self._active = False
        self._file = None
        self._filename = None
        self._expected_size = 0
        self._written_size = 0

    def _close_tmp(self):
        if self._file is not None:
            try:
                self._file.close()
            except Exception:
                pass
            self._file = None

    def get_fw_info_dict(self):
        """Return version, model, writability, and per-file CRC32 hex map."""
        files = {}
        for fname in ALLOWED_FILES:
            files[fname] = compute_file_crc32(self.root_dir + fname)
        return {
            "version": FW_VERSION,
            "model": FW_MODEL,
            "writable": is_fs_writable(),
            "files": files,
        }

    def start(self):
        """Enter OTA session: verify writable flash and pause auto-reload."""
        self._close_tmp()
        self._filename = None
        self._expected_size = 0
        self._written_size = 0
        if not is_fs_writable():
            self._active = False
            return "OTA_ERR:READONLY_FS"
        disable_autoreload()
        _safe_remove(self._tmp_path)
        _safe_remove(self._bak_path)
        self._active = True
        return "OTA_READY"

    def begin_file(self, args_str):
        """Begin receiving one whitelisted firmware file: '<filename> <size>'."""
        if not self._active:
            return "OTA_ERR:NOT_STARTED"
        parts = args_str.strip().split()
        if len(parts) != 2:
            return "OTA_ERR:BAD_ARGS"
        fname, size_str = parts
        if fname not in ALLOWED_FILES:
            return "OTA_ERR:FORBIDDEN_FILE"
        try:
            expected_size = int(size_str)
        except ValueError:
            return "OTA_ERR:BAD_SIZE"
        if expected_size < 0 or expected_size > MAX_FILE_BYTES:
            return "OTA_ERR:BAD_SIZE"

        self._close_tmp()
        _safe_remove(self._tmp_path)
        try:
            self._file = open(self._tmp_path, "wb")
        except OSError:
            return "OTA_ERR:OPEN_FAIL"
        self._filename = fname
        self._expected_size = expected_size
        self._written_size = 0
        return "OTA_BEGIN_OK"

    def write_data(self, b64_chunk):
        """Decode Base64 chunk and append bytes to open temp file."""
        if not self._active or self._file is None:
            return "OTA_ERR:NO_ACTIVE_FILE"
        try:
            raw = decode_base64(b64_chunk)
        except Exception:
            self._close_tmp()
            return "OTA_ERR:BAD_BASE64"
        if self._written_size + len(raw) > self._expected_size:
            self._close_tmp()
            return "OTA_ERR:SIZE_OVERFLOW"
        try:
            self._file.write(raw)
        except OSError:
            self._close_tmp()
            return "OTA_ERR:WRITE_FAIL"
        self._written_size += len(raw)
        return "OTA_DATA_OK"

    def end_file(self, args_str):
        """Verify temp file size + CRC32 and atomically swap into place."""
        if not self._active or self._file is None or not self._filename:
            return "OTA_ERR:NO_ACTIVE_FILE"
        fname = self._filename
        expected_size = self._expected_size
        self._close_tmp()
        self._filename = None

        parts = args_str.strip().split()
        if len(parts) != 2:
            _safe_remove(self._tmp_path)
            return "OTA_ERR:BAD_ARGS"
        expected_crc = parts[0].lower()
        try:
            arg_size = int(parts[1])
        except ValueError:
            _safe_remove(self._tmp_path)
            return "OTA_ERR:BAD_SIZE"

        if self._written_size != expected_size or arg_size != expected_size:
            _safe_remove(self._tmp_path)
            return "OTA_ERR:SIZE_MISMATCH"

        actual_crc = compute_file_crc32(self._tmp_path)
        if actual_crc is None or actual_crc != expected_crc:
            _safe_remove(self._tmp_path)
            return "OTA_ERR:CRC_MISMATCH"

        target_path = self.root_dir + fname
        _safe_remove(self._bak_path)
        had_existing = False
        try:
            os.stat(target_path)
            had_existing = True
        except OSError:
            had_existing = False

        try:
            if had_existing:
                os.rename(target_path, self._bak_path)
            os.rename(self._tmp_path, target_path)
            _safe_remove(self._bak_path)
        except OSError:
            # Restore original file if swap failed partway
            if had_existing:
                try:
                    os.rename(self._bak_path, target_path)
                except OSError:
                    pass
            _safe_remove(self._tmp_path)
            return "OTA_ERR:RENAME_FAIL"

        return "OTA_FILE_OK:%s:%s" % (fname, actual_crc)

    def reboot(self):
        """Hard-reset RP2040 cleanly so updated firmware loads from boot.py."""
        self._close_tmp()
        if microcontroller is not None:
            microcontroller.reset()
        elif supervisor is not None:
            supervisor.reload()
