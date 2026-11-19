# Safe Web Serial OTA Update Helper for MacroPad 3x3 Mini
import os
import binascii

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

def compute_file_crc32(path):
    try:
        c = 0
        with open(path, "rb") as f:
            while True:
                buf = f.read(512)
                if not buf:
                    break
                c = binascii.crc32(buf, c)
        return "%08x" % (c & 0xFFFFFFFF)
    except Exception:
        return None

def is_fs_writable():
    if storage is None:
        return True
    try:
        return not storage.getmount("/").readonly
    except Exception:
        return False

def disable_autoreload():
    if supervisor is None:
        return
    try:
        supervisor.runtime.autoreload = False
    except Exception:
        pass

def _safe_remove(p):
    try:
        os.remove(p)
    except OSError:
        pass

class OtaManager:
    def __init__(self, root_dir="/"):
        self.root = root_dir if root_dir.endswith("/") else root_dir + "/"
        self._tmp = self.root + ".ota_tmp"
        self._bak = self.root + ".ota_bak"
        self._f = None
        self._active = False
        self._fname = None
        self._exp_sz = 0
        self._w_sz = 0

    def _close_tmp(self):
        if self._f:
            try:
                self._f.close()
            except Exception:
                pass
            self._f = None

    def get_fw_info_dict(self):
        return {
            "version": FW_VERSION,
            "model": FW_MODEL,
            "writable": is_fs_writable(),
        }

    def start(self):
        self._close_tmp()
        self._fname = None
        self._exp_sz = self._w_sz = 0
        if not is_fs_writable():
            self._active = False
            return "OTA_ERR:READONLY_FS"
        disable_autoreload()
        _safe_remove(self._tmp)
        _safe_remove(self._bak)
        self._active = True
        return "OTA_READY"

    def begin_file(self, args):
        if not self._active:
            return "OTA_ERR:NOT_STARTED"
        parts = args.strip().split()
        if len(parts) != 2:
            return "OTA_ERR:BAD_ARGS"
        fn, sz_s = parts
        if fn not in ALLOWED_FILES:
            return "OTA_ERR:FORBIDDEN_FILE"
        try:
            sz = int(sz_s)
        except ValueError:
            return "OTA_ERR:BAD_SIZE"
        if sz < 0 or sz > 262144:
            return "OTA_ERR:BAD_SIZE"
        self._close_tmp()
        _safe_remove(self._tmp)
        try:
            self._f = open(self._tmp, "wb")
        except OSError:
            return "OTA_ERR:OPEN_FAIL"
        self._fname = fn
        self._exp_sz = sz
        self._w_sz = 0
        return "OTA_BEGIN_OK"

    def write_data(self, b64):
        if not self._active or not self._f:
            return "OTA_ERR:NO_ACTIVE_FILE"
        try:
            raw = binascii.a2b_base64(b64)
        except Exception:
            self._close_tmp()
            return "OTA_ERR:BAD_BASE64"
        if self._w_sz + len(raw) > self._exp_sz:
            self._close_tmp()
            return "OTA_ERR:SIZE_OVERFLOW"
        try:
            self._f.write(raw)
        except OSError:
            self._close_tmp()
            return "OTA_ERR:WRITE_FAIL"
        self._w_sz += len(raw)
        return "OTA_DATA_OK"

    def end_file(self, args):
        if not self._active or not self._f or not self._fname:
            return "OTA_ERR:NO_ACTIVE_FILE"
        fn = self._fname
        exp = self._exp_sz
        self._close_tmp()
        self._fname = None
        parts = args.strip().split()
        if len(parts) != 2:
            _safe_remove(self._tmp)
            return "OTA_ERR:BAD_ARGS"
        exp_crc = parts[0].lower()
        try:
            arg_sz = int(parts[1])
        except ValueError:
            _safe_remove(self._tmp)
            return "OTA_ERR:BAD_SIZE"
        if self._w_sz != exp or arg_sz != exp:
            _safe_remove(self._tmp)
            return "OTA_ERR:SIZE_MISMATCH"
        act_crc = compute_file_crc32(self._tmp)
        if not act_crc or act_crc != exp_crc:
            _safe_remove(self._tmp)
            return "OTA_ERR:CRC_MISMATCH"
        tgt = self.root + fn
        _safe_remove(self._bak)
        has_old = False
        try:
            os.stat(tgt)
            has_old = True
        except OSError:
            pass
        try:
            if has_old:
                os.rename(tgt, self._bak)
            os.rename(self._tmp, tgt)
            _safe_remove(self._bak)
        except OSError:
            if has_old:
                try:
                    os.rename(self._bak, tgt)
                except OSError:
                    pass
            _safe_remove(self._tmp)
            return "OTA_ERR:RENAME_FAIL"
        return "OTA_FILE_OK:%s:%s" % (fn, act_crc)

    def reboot(self):
        self._close_tmp()
        try:
            if supervisor:
                supervisor.reload()
        except Exception:
            pass
        if microcontroller:
            microcontroller.reset()
