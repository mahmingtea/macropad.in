/**
 * Firmware Version Changelog for MacroPad 3x3 Mini
 */

export const FIRMWARE_CHANGELOG = [
  {
    version: '0.0.22',
    date: 'Latest Release',
    isLatest: true,
    title: 'Fix KC Import in SET_PROFILES Full Sync',
    changes: [
      {
        type: 'fix',
        category: 'Serial & Profiles',
        title: 'Import KC in serial_manager.py',
        description: 'Added missing from kmk.keys import KC in serial_manager.py so SET_PROFILES no longer throws PROFILES_ERR:name \'KC\' isn\'t defined when adding, duplicating, or deleting profiles, and completes layer switching, LED #1 updates, and NVRAM persistence.',
      },
    ],
  },
  {
    version: '0.0.21',
    date: 'Prior Release',
    isLatest: false,
    title: 'Reliable Profile Add/Delete Sync, Full Serial RX Drain & Compact NVRAM',
    changes: [
      {
        type: 'fix',
        category: 'Serial & Profiles',
        title: 'Drain Full USB CDC RX Buffer & Prevent Stale Command Poisoning',
        description: 'Drained buffered serial bytes per scan tick in serial_manager.py and guarded incomplete lines so large SET_PROFILES updates never drop bytes or corrupt subsequent SET_KEY commands.',
      },
      {
        type: 'fix',
        category: 'Profiles & RGB',
        title: 'Compact NVRAM Save & Immediate Active Layer Broadcast',
        description: 'Compacted NVRAM writes inside apply_new_profiles() and emitted ACTIVE:<idx> after resizing profiles so deleting or adding profiles immediately updates active keymaps and LED #1 color.',
      },
    ],
  },
  {
    version: '0.0.20',
    date: 'Prior Release',
    isLatest: false,
    title: 'Cross-OS Screenshot & System Keys, Boot Order Fix & macropad.in Branding',
    changes: [
      {
        type: 'fix',
        category: 'Cross-OS & Key Parsing',
        title: 'Screenshot, MediaKeys, MOD & Lazy Keycode Resolution',
        description: 'Registered KMK MediaKeys and Macros before boot keymap parsing in code.py, switched keycode and modifier resolution in profiles.py to KC.get(), and added cross-OS SCREENSHOT/SNIP/PSCR (Cmd+Shift+4 on macOS, Win+Shift+S on Windows) and MOD translation.',
      },
      {
        type: 'fix',
        category: 'Encoder & Macros',
        title: 'Reliable Knob Click & Turn Key Dispatch',
        description: 'Added _tap_key() via pre_process_key() in settings_manager.py so rotary encoder turns and knob clicks run cleanly through KMK modules for macros and system shortcuts.',
      },
      {
        type: 'improvement',
        category: 'Branding & Defaults',
        title: 'macropad.in USB Identity & Profile Label Update',
        description: 'Updated USB manufacturer/product strings to macropad.in across boot.py, version.py, and code.py, and renamed the default Profile 1 Lock key label to Lock Screen.',
      },
    ],
  },
  {
    version: '0.0.19',
    date: 'Prior Release',
    isLatest: false,
    title: 'Macro Token Parsing, RGB Brightness & OS Color NVRAM Persistence',
    changes: [
      {
        type: 'fix',
        category: 'Serial & Studio Sync',
        title: 'Paren-Safe SET_KEY / SET_ENC & Opposite-OS Cache Sync',
        description: 'Fixed SET_KEY and SET_ENC command parsing so MACRO(...) and TEXT(...) entries containing spaces are preserved intact, and synced key edits across cached keymap_mac/keymap_win layers for instant OS toggling.',
      },
      {
        type: 'fix',
        category: 'RGB & Persistence',
        title: 'Persist Brightness & Custom OS Colors Across Reboots',
        description: 'Stored LED brightness in RP2040 NVRAM, restored saved brightness and custom OS LED colors during boot, preserved them in SAVE_NVM, woke Always-Off LEDs during Mode + Knob brightness adjustments, and saved on Mode release.',
      },
      {
        type: 'fix',
        category: 'Reliability & NVRAM',
        title: 'Compact NVRAM Serialization, CMD++ Key & Tick Wraparound',
        description: 'Removed duplicate keymap fields from SAVE_NVM, fixed max_profiles reporting (4), added CMD++ trailing-plus parsing, and added 29-bit supervisor.ticks_ms() wraparound safety for long uptimes.',
      },
    ],
  },
  {
    version: '0.0.18',
    date: 'Prior Release',
    isLatest: false,
    title: 'NVRAM Keymap Compatibility & Custom Profile Recovery',
    changes: [
      {
        type: 'fix',
        category: 'Profiles & NVRAM',
        title: 'Universal Keymap Resolution',
        description: 'Fixed profile loader to seamlessly support raw_keymap_mac/win and keymap_mac/win keys, ensuring customized profiles persisted in hardware NVRAM retain all 9 key mappings upon firmware updates instead of falling back to NO.',
      },
      {
        type: 'fix',
        category: 'Persistence & Serialization',
        title: 'Dual Keymap Serialization',
        description: 'Hardware SAVE_NVM and JSON streaming now serialize both keymap_mac/win and raw_keymap_mac/win for full forward and backward compatibility across firmware versions.',
      },
    ],
  },
  {
    version: '0.0.17',
    date: 'Prior Release',
    isLatest: false,
    title: '4-Profile Hardware Architecture',
    changes: [
      {
        type: 'feature',
        category: 'Profiles & Layers',
        title: 'Expanded to 4 Hardware Profiles',
        description: 'Increased maximum on-device profile slots from 3 to 4 with zero performance overhead, leveraging on-demand active layer generation (~28.5 KB free RAM maintained).',
      },
      {
        type: 'feature',
        category: 'Default Presets',
        title: 'Default Slot 4 Timeline & Scrubbing Profile',
        description: 'Added factory default Slot 4 (#FF9E00 Warm Amber) dedicated to Timeline / Jog-Scrub editing with directional encoder scrubbing and dual Mac/Windows cut shortcuts.',
      },
    ],
  },
  {
    version: '0.0.16',
    date: 'Prior Release',
    isLatest: false,
    title: 'Instant Zero-Delay Bootup',
    changes: [
      {
        type: 'feature',
        category: 'Boot Performance',
        title: 'Instant Boot with Zero Delay',
        description: 'Completely removed artificial blocking sleep delays and ping-pong boot pulses. LEDs stay completely dark during initialization and immediately light up with active OS and profile colors once the KMK engine is ready.',
      },
      {
        type: 'feature',
        category: 'LED Sleep',
        title: 'Momentary 3-Second Boot Indication in Always-Off Mode',
        description: 'When LED sleep mode is configured to Always Off, the LEDs illuminate for 3 seconds on boot to confirm the active OS and profile before cleanly turning off.',
      },
    ],
  },
  {
    version: '0.0.15',
    date: 'Prior Release',
    isLatest: false,
    title: 'Zero-Drop Web Serial OTA Soft Reboot',
    changes: [
      {
        type: 'fix',
        category: 'Firmware Serial',
        title: 'Fix OTA_REBOOT UnboundLocalError Crash',
        description: 'Eliminated shadowed module-level imports in serial_manager.py to prevent local variable referenced before assignment during OTA_REBOOT, ensuring reliable automated reboots on Web Serial OTA completion.',
      },
      {
        type: 'feature',
        category: 'OTA Lifecycle',
        title: 'Zero-Drop Soft Reboot over USB CDC',
        description: 'Firmware reboot now leverages supervisor.reload() so the USB serial connection remains continuously connected without re-prompting or losing the Web Serial port.',
      },
      {
        type: 'fix',
        category: 'Web Studio',
        title: 'TextEncoderStream String Transmission Fix',
        description: 'Fixed softReboot and REPL wakeup commands passing raw Uint8Array buffers to TextEncoderStream, ensuring all reboot and reload signals reach the board reliably.',
      },
    ],
  },
  {
    version: '0.0.14',
    date: 'Prior Release',
    isLatest: false,
    title: 'Calm Rhythmic Boot Ping-Pong Pulse',
    changes: [
      {
        type: 'feature',
        category: 'LED Animation',
        title: 'Calm & Rhythmic Alternating Boot Pulse',
        description: 'Slowed down the alternating boot pulse duration from rapid 70ms to a calm, distinct 180ms per side, creating a smooth and rhythmic ping-pong indicator between OS and Profile LEDs.',
      },
    ],
  },
  {
    version: '0.0.13',
    date: 'Prior Release',
    isLatest: false,
    title: 'Alternating Boot Ping-Pong Flash & Automated OTA Lifecycle',
    changes: [
      {
        type: 'feature',
        category: 'LED Animation',
        title: 'Alternating Boot Ping-Pong Flash Indicator',
        description: 'LEDs now pulse alternatively between Left (active OS indicator) and Right (active profile indicator) while booting, followed by a crisp confirmation flash and solid lock once KMK is ready.',
      },
      {
        type: 'feature',
        category: 'Web OTA Flashing',
        title: 'Seamless Web Serial OTA Updates',
        description: 'Streamlined firmware delivery over Web Serial with zero runtime heap allocation, automatic teardown, and instant post-update verification.',
      },
      {
        type: 'fix',
        category: 'Web Studio',
        title: 'Auto-Reboot & Live UI Refresh',
        description: 'Automatically issues device reboot signals and re-queries firmware version upon reboot, immediately transitioning the Web Studio to Up to Date without requiring manual reconnections.',
      },
    ],
  },
  {
    version: '0.0.12',
    date: 'Prior Release',
    isLatest: false,
    title: 'Virgin Heap Import Architecture & Single-Pass Loader',
    changes: [
      {
        type: 'perf',
        category: 'RAM Optimization',
        title: 'Single-Pass Top-Level Import Architecture',
        description: 'Moves all module imports to lines 1–25 so the MicroPython bytecode compiler compiles every module sequentially on a clean 180 KB heap with zero heap fragmentation, permanently preventing 1280-byte MemoryErrors.',
      },
      {
        type: 'perf',
        category: 'Boot Speed',
        title: 'Single-Pass Unified Configuration Loader',
        description: 'Replaces 4 redundant disk reads and JSON parses during boot with a single-pass load_all_config() function that parses only the active OS profile set.',
      },
      {
        type: 'fix',
        category: 'Web OTA Flashing',
        title: 'Zero-Allocation Pre-Instantiated OTA Manager',
        description: 'Pre-instantiates OtaManager at startup and passes it directly to SerialManager, preventing runtime compiler memory allocations during Web Serial OTA updates.',
      },
      {
        type: 'feature',
        category: 'Safety & Diagnostics',
        title: 'LED Error Signals & Crash Logging',
        description: 'Catches unhandled boot exceptions, outputs traceback to /crash.log, and flashes both LEDs in bright red 5 times to visually indicate startup errors.',
      },
    ],
  },
  {
    version: '0.0.11',
    date: 'Prior Release',
    isLatest: false,
    title: 'Dynamic Boot Flashing Indicator & Pre-Boot NVRAM Detection',
    changes: [
      {
        type: 'feature',
        category: 'LED Animation',
        title: 'Active LED Flashing During Bootup',
        description: 'Replaces frozen default blue/red LEDs with an energetic boot flashing sequence until KMK engine is fully initialized and ready for keystrokes.',
      },
      {
        type: 'perf',
        category: 'Fast NVRAM Detection',
        title: 'Instant OS Mode & Active Profile Detection on Power-On',
        description: 'Reads hardware NVRAM memory at the very start of initialization to immediately display the correct OS and profile indicator colors without defaulting to Windows blue on Mac.',
      },
      {
        type: 'feature',
        category: 'Ready Confirmation',
        title: 'Crisp Ready Flash & Settle',
        description: 'Once all layers, modules, and key scanners are ready, the device gives a crisp confirmation blink before settling into solid active colors.',
      },
    ],
  },
  {
    version: '0.0.10',
    date: 'Prior Release',
    isLatest: false,
    title: 'Lean 3-Profile Memory Architecture & Zero-Fragmentation OTA',
    changes: [
      {
        type: 'perf',
        category: 'Memory Optimization',
        title: 'Lean 3-Profile Architecture (6 Hardware Layers)',
        description: 'Optimized on-device profile slots from 5 down to 3, reducing KMK hardware layers from 10 to 6 and immediately recovering ~7 KB of active RAM.',
      },
      {
        type: 'fix',
        category: 'Web OTA Flashing',
        title: 'Active KMK Teardown & Defragmentation on OTA_START',
        description: 'Automatically tears down active keymaps, matrix buffers, and runs dual GC defragmentation on OTA_START, giving the web firmware flasher over 30 KB of contiguous heap.',
      },
      {
        type: 'fix',
        category: 'Rotary Encoder',
        title: 'Instant Hardware Execution for Knob Actions',
        description: 'Fixed SET_ENC in serial_manager so knob turns (left/right) and press (click) update active memory immediately without requiring a reboot.',
      },
      {
        type: 'fix',
        category: 'Persistence',
        title: 'Persistent Knob Actions Across Reboots',
        description: 'Updated parse_profiles_list to decode raw_encoder_mac/win so customized knob actions persist in hardware NVRAM flash across restarts.',
      },
      {
        type: 'fix',
        category: 'Encoder Direction',
        title: 'Aligned Turn Left / Turn Right Parameter Order',
        description: 'Aligned encoder ordering to [0]=CCW (Turn Left), [1]=CW (Turn Right), [2]=Click across web studio and firmware.',
      },
    ],
  },
  {
    version: '0.0.9',
    date: 'Prior Release',
    isLatest: false,
    title: 'Granular Delta Key Commands & Instant Hardware Save',
    changes: [
      {
        type: 'perf',
        category: 'Memory & Speed',
        title: 'Granular Delta Serial Commands',
        description: 'Introduced lightweight SET_KEY, SET_ENC, SET_COLOR, and SAVE_NVM commands (~30 bytes each). Eliminates monolithic 2KB JSON allocations and instantaneous in-place layer updates.',
      },
      {
        type: 'fix',
        category: 'Serial Receiver',
        title: 'Zero-Loop RX Buffer Flush & Defrag',
        description: 'Enforced immediate buffer popping and active garbage collection on serial frame detection, eliminating infinite MemoryError loops on RP2040.',
      },
      {
        type: 'feat',
        category: 'UX & Workflow',
        title: 'Floating Save & Discard Action Dock',
        description: 'Replaced continuous auto-syncing with an intuitive floating save dock, showing dirty-state indicators and allowing instant saves or reverts.',
      },
    ],
  },
  {
    version: '0.0.8',
    date: 'Prior Release',
    isLatest: false,
    title: 'Streaming JSON Delivery & Silent Profile Sync',
    changes: [
      {
        type: 'perf',
        category: 'Memory & Heap',
        title: 'Zero-Allocation Streaming Profile Serialization',
        description: 'Replaced monolithic 3.2 KB JSON dumps with chunked, profile-by-profile streaming output and active GC collection, eliminating RP2040 heap fragmentation (3162B MemoryError).',
      },
      {
        type: 'fix',
        category: 'LED Sleep',
        title: 'Silenced Background LED Sleep Echoes',
        description: 'Silenced EV:LED_SLEEP serial echo broadcasts during background profile syncs, eliminating phantom "LED Sleep: Always On" toasts when saving key or label changes.',
      },
      {
        type: 'fix',
        category: 'Web Serial',
        title: 'CircuitPython Terminal Escape Filtering',
        description: 'Added automatic stripping of CircuitPython terminal title bar sequences (]0;code.py...) and ANSI escape codes for rock-solid version handshake and telemetry parsing.',
      },
    ],
  },
  {
    version: '0.0.7',
    date: 'Prior Release',
    isLatest: false,
    title: 'Lightweight Version Verification & Zero-Latency Telemetry',
    changes: [
      {
        type: 'perf',
        category: 'Firmware Check',
        title: 'Instant In-Memory Version Handshake',
        description: 'Replaced heavy filesystem CRC scans with instant in-memory version comparison (<1ms), completely eliminating serial freeze and watchdog timeouts.',
      },
      {
        type: 'fix',
        category: 'Active Profile',
        title: 'Decoupled Profile Slot from Auto-Sync',
        description: 'Decoupled transient profile switching from configuration dirty-checks, preventing unwanted full flash writes when changing active profiles.',
      },
      {
        type: 'fix',
        category: 'Web Serial',
        title: 'Safe Port Reusability & Recovery',
        description: 'Safely reuse and close active Web Serial ports to eliminate "The port is already open" exceptions on reconnect.',
      },
    ],
  },
  {
    version: '0.0.6',
    date: 'Prior Release',
    isLatest: false,
    title: 'LED Driver Resilience & Active Profile Synchronization',
    changes: [
      {
        type: 'fix',
        category: 'RGB LED',
        title: 'NeoPixel Heap Allocation & Sleep Restoration',
        description: 'Reordered initialization to instantiate DualRgbManager before loading KMK modules, eliminating RP2040 heap fragmentation (1280B MemoryError). Added automatic self-healing driver recovery and fixed sleep timer tick stalling.',
      },
      {
        type: 'fix',
        category: 'Web Serial',
        title: 'Active Profile Web Sync',
        description: 'Fixed web sync payload ingestion to immediately switch active hardware profile on device when saving profiles from the studio.',
      },
      {
        type: 'perf',
        category: 'Memory',
        title: 'Zero-Copy NVRAM Profile Persistence',
        description: 'Optimized NVRAM profile serialization to eliminate redundant 2.8 KB in-memory string duplicates, guaranteeing reliable saves under tight RP2040 RAM budgets.',
      },
    ],
  },
  {
    version: '0.0.5',
    date: 'Prior Release',
    isLatest: false,
    title: '10-Layer QMK/VIA Dual-OS Architecture',
    changes: [
      {
        type: 'feat',
        category: 'Architecture',
        title: 'Dedicated Hardware Layers per OS',
        description: 'Implemented 10-layer QMK/VIA architecture: Layers 0-4 for Windows and Layers 5-9 for macOS. Instant switching without keycode translation latency or modifier conflicts.',
      },
    ],
  },
  {
    version: '0.0.4',
    date: 'Prior Release',
    isLatest: false,
    title: 'Bidirectional OS Translation & Boot Keymap Sync',
    changes: [
      {
        type: 'fix',
        category: 'macOS',
        title: 'Spotlight & Mac Hotkey Preservation',
        description: 'Fixed CMD+SPACE (Spotlight / Search) registering as CTRL+SPACE after fresh installs or OS switching. Added bidirectional mapping for CMD+K, CMD+B, CMD+D, CMD+R, CMD+N, CMD+T, and multi-key combinations.',
      },
      {
        type: 'fix',
        category: 'Engine',
        title: 'Bootup Keymap OS Synchronization',
        description: 'Fixed bootup engine keymap initialization to directly synchronize with the persisted NVRAM OS mode instead of defaulting to Windows keymaps on power cycle.',
      },
    ],
  },
  {
    version: '0.0.3',
    date: 'Prior Release',
    isLatest: false,
    title: 'LED Sleep Modes & Hardware Combos',
    changes: [
      {
        type: 'feat',
        category: 'LED Sleep',
        title: 'Three LED Sleep Modes',
        description: 'Added Idle Timeout (configurable 1m-30m, default 5m), Always On (never sleep), and Always Off (dark by default with 2.5s momentary wake on profile or OS switch).',
      },
      {
        type: 'feat',
        category: 'Combos',
        title: 'Hardware Sleep Shortcuts',
        description: 'Hold Mode Button + K1 (Idle Timeout), K2 (Always On), or K3 (Always Off). Swallows matrix keystrokes and provides instant LED color confirmation.',
      },
      {
        type: 'feat',
        category: 'Storage',
        title: 'NVRAM Sleep State Persistence',
        description: 'Sleep mode and timeout seconds are permanently stored in RP2040 hardware NVM and restored across power cycles.',
      },
      {
        type: 'fix',
        category: 'Macros',
        title: 'Precision Macro Delays',
        description: 'Full parser support for sequential delays (DELAY(ms)) and sub-millisecond precision with no input dropping.',
      },
      {
        type: 'fix',
        category: 'macOS',
        title: 'Mac Lock Screen Shortcut Preservation',
        description: 'Preserved CTRL key modifier so CTRL+CMD+Q lock screen shortcut is not incorrectly rewritten as CMD+CMD+Q.',
      },
      {
        type: 'fix',
        category: 'UI',
        title: 'Clean Sync Notification',
        description: 'Simplified sync toast to "Saved profiles to device!".',
      },
    ],
  },
  {
    version: '0.0.2',
    date: 'November 2026',
    isLatest: false,
    title: 'Macro Engine & Voltage Stabilization',
    changes: [
      {
        type: 'feat',
        category: 'Macros',
        title: 'Keystroke Recorder & Timeline Playback',
        description: 'Record custom keystrokes and play back complex key combinations with delays directly on physical hardware.',
      },
      {
        type: 'fix',
        category: 'Power',
        title: 'Low-Brightness Brownout Prevention',
        description: 'Clamped brightness floor to 10% and added atomic single-frame show to eliminate RP2040 voltage brownout resets.',
      },
      {
        type: 'feat',
        category: 'Controls',
        title: 'Live Brightness & OS Gestures',
        description: 'Hold Mode Button and rotate knob to adjust brightness; hold Mode and click knob repeatedly to cycle OS mode.',
      },
    ],
  },
  {
    version: '0.0.1',
    date: 'November 2026',
    isLatest: false,
    title: 'Initial Firmware Release',
    changes: [
      {
        type: 'feat',
        category: 'Hardware',
        title: 'RP2040-Zero Core Firmware',
        description: 'High-speed 3x3 mechanical key matrix scanning, rotary encoder handler, and dedicated Mode switch.',
      },
      {
        type: 'feat',
        category: 'RGB',
        title: 'Dual WS2812B Indicators',
        description: 'Dedicated OS indicator (Mac/Win) and slot-customizable profile indicator lights.',
      },
      {
        type: 'feat',
        category: 'Storage',
        title: 'Web Serial Sync & NVRAM Storage',
        description: '4KB hardware NVRAM persistence for profiles and real-time Web Serial customization.',
      },
    ],
  },
];
