import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ExternalLink,
  Flame,
  Info,
  Layers,
  Lightbulb,
  Maximize2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Wrench,
  X,
  Zap,
  ZoomIn,
  Box,
  Cpu,
  Scissors,
  Check,
} from 'lucide-react';
import '../styles/build-guide.css';

interface BuildGuideViewProps {
  onBackToStudio: () => void;
  onOpen3DViewer: () => void;
}

const SCHEMATIC_KEYS = [
  // Left Column (Backside View): Column 2 (Keys 3, 6, 9)
  { id: 'k3', keyNum: 3, x: 90, y: 168, r: 0, c: 2, rowY: 222, colX: 152 },
  { id: 'k6', keyNum: 6, x: 90, y: 288, r: 1, c: 2, rowY: 342, colX: 152 },
  { id: 'k9', keyNum: 9, x: 90, y: 408, r: 2, c: 2, rowY: 462, colX: 152 },

  // Middle Column: Column 1 (Keys 2, 5, 8)
  { id: 'k2', keyNum: 2, x: 290, y: 168, r: 0, c: 1, rowY: 222, colX: 352 },
  { id: 'k5', keyNum: 5, x: 290, y: 288, r: 1, c: 1, rowY: 342, colX: 352 },
  { id: 'k8', keyNum: 8, x: 290, y: 408, r: 2, c: 1, rowY: 462, colX: 352 },

  // Right Column (Backside View): Column 0 (Keys 1, 4, 7)
  { id: 'k1', keyNum: 1, x: 490, y: 168, r: 0, c: 0, rowY: 222, colX: 552 },
  { id: 'k4', keyNum: 4, x: 490, y: 288, r: 1, c: 0, rowY: 342, colX: 552 },
  { id: 'k7', keyNum: 7, x: 490, y: 408, r: 2, c: 0, rowY: 462, colX: 552 },
];

const SCHEMATIC_COLS = [
  { id: 'c2', name: 'Col 2 (GP5)', colX: 152, badgeX: 107 },
  { id: 'c1', name: 'Col 1 (GP4)', colX: 352, badgeX: 307 },
  { id: 'c0', name: 'Col 0 (GP3)', colX: 552, badgeX: 507 },
];

const SCHEMATIC_ROWS = [
  { id: 'r0', name: 'Row 0 (GP0)', rowY: 222, badgeY: 208 },
  { id: 'r1', name: 'Row 1 (GP1)', rowY: 342, badgeY: 328 },
  { id: 'r2', name: 'Row 2 (GP2)', rowY: 462, badgeY: 448 },
];

interface PinoutEntry {
  pin: string;
  group: string;
  groupColor: 'red' | 'blue' | 'purple' | 'amber' | 'emerald' | 'slate';
  signal: string;
  target: string;
  details: string;
  mode: string;
}

const PINOUT_DATA: PinoutEntry[] = [
  // Matrix Rows (Red)
  {
    pin: 'GP0',
    group: 'Matrix Rows',
    groupColor: 'red',
    signal: 'Matrix Row 0',
    target: 'Keys 1, 2, 3 (Top Row)',
    details: 'Black cathode bands of Diodes on Keys 1, 2, 3 (continuous red horizontal bus; wire exits on right)',
    mode: 'Input Pull-Down',
  },
  {
    pin: 'GP1',
    group: 'Matrix Rows',
    groupColor: 'red',
    signal: 'Matrix Row 1',
    target: 'Keys 4, 5, 6 (Middle Row)',
    details: 'Black cathode bands of Diodes on Keys 4, 5, 6 (continuous red horizontal bus; wire exits on right)',
    mode: 'Input Pull-Down',
  },
  {
    pin: 'GP2',
    group: 'Matrix Rows',
    groupColor: 'red',
    signal: 'Matrix Row 2',
    target: 'Keys 7, 8, 9 (Bottom Row)',
    details: 'Black cathode bands of Diodes on Keys 7, 8, 9 (continuous red horizontal bus; wire exits on right)',
    mode: 'Input Pull-Down',
  },

  // Matrix Columns (Blue)
  {
    pin: 'GP3',
    group: 'Matrix Columns',
    groupColor: 'blue',
    signal: 'Matrix Column 0',
    target: 'Keys 1, 4, 7 (Right Column in Backside View)',
    details: 'Lower right switch pin of Keys 1, 4, 7 (jumps over Rows 0 & 1, terminates on Key 7 pin)',
    mode: 'Active High Output',
  },
  {
    pin: 'GP4',
    group: 'Matrix Columns',
    groupColor: 'blue',
    signal: 'Matrix Column 1',
    target: 'Keys 2, 5, 8 (Center Column)',
    details: 'Lower right switch pin of Keys 2, 5, 8 (jumps over Rows 0 & 1, terminates on Key 8 pin)',
    mode: 'Active High Output',
  },
  {
    pin: 'GP5',
    group: 'Matrix Columns',
    groupColor: 'blue',
    signal: 'Matrix Column 2',
    target: 'Keys 3, 6, 9 (Left Column in Backside View)',
    details: 'Lower right switch pin of Keys 3, 6, 9 (jumps over Rows 0 & 1, terminates on Key 9 pin)',
    mode: 'Active High Output',
  },

  // Top Key & Encoder
  {
    pin: 'GP6',
    group: 'Mode Key',
    groupColor: 'purple',
    signal: 'Mode Select Key',
    target: 'Top-Right Key (Backside) / Top-Left (Front)',
    details: 'Pin 1 to GP6, Pin 2 to Common Ground. Direct digital input, no diode required.',
    mode: 'Input Pull-Up (Active LOW)',
  },
  {
    pin: 'GP7',
    group: 'HW-040 Encoder',
    groupColor: 'amber',
    signal: 'Encoder Phase A',
    target: 'HW-040 CLK Pin',
    details: 'Quadrature channel A pulse detection for knob clockwise/counter-clockwise steps',
    mode: 'Digital Input',
  },
  {
    pin: 'GP8',
    group: 'HW-040 Encoder',
    groupColor: 'amber',
    signal: 'Encoder Phase B',
    target: 'HW-040 DT Pin',
    details: 'Quadrature channel B pulse detection for knob rotation direction sensing',
    mode: 'Digital Input',
  },
  {
    pin: 'GP9',
    group: 'HW-040 Encoder',
    groupColor: 'amber',
    signal: 'Encoder Push Switch',
    target: 'HW-040 SW Pin',
    details: 'Knob center pushbutton switch (hold down while plugging in for CIRCUITPY storage)',
    mode: 'Input Pull-Up (Active LOW)',
  },

  // NeoPixel Dual LEDs
  {
    pin: 'GP10',
    group: 'Status LEDs',
    groupColor: 'emerald',
    signal: 'WS2812B Data In (DIN)',
    target: 'LED 0 DIN (OS Status)',
    details: 'LED 0 DOUT bridges to LED 1 DIN (follow white printed arrow on strip; 800 kHz serial)',
    mode: 'Serial Data Output',
  },
  {
    pin: '5V',
    group: 'Power & Ground',
    groupColor: 'slate',
    signal: 'VBUS (5V USB Rail)',
    target: 'Dual WS2812B 5V Pads',
    details: 'Direct USB 5V power rail (~35mA draw for 2 LEDs; no electrolytic capacitor needed)',
    mode: '5V Power Supply',
  },
  {
    pin: '3V3',
    group: 'Power & Ground',
    groupColor: 'slate',
    signal: '3.3V Logic Rail',
    target: 'HW-040 Encoder + Pin',
    details: '3.3V regulated logic supply powering onboard encoder breakout pull-up resistors',
    mode: '3.3V Power Supply',
  },
  {
    pin: 'GND',
    group: 'Power & Ground',
    groupColor: 'slate',
    signal: 'Common Ground (GND)',
    target: 'Unified Single Ground Bus',
    details: 'Single continuous black ground wire daisy-chained across Mode Key, HW-040 GND, and LED strip GND',
    mode: 'Ground Bus',
  },
];

interface BomPart {
  id: string;
  name: string;
  moduleName?: string;
  category: 'electronics' | 'hardware' | 'printed';
  qty: string;
  spec: string;
  description: string;
  image?: string;
  isRealPhoto?: boolean;
  pinout?: { pin: string; target: string; note: string }[];
  keyNotes: string[];
}

const BOM_PARTS: BomPart[] = [
  {
    id: 'rp2040',
    name: 'Waveshare RP2040-Zero',
    moduleName: 'Microcontroller Board',
    category: 'electronics',
    qty: '1 piece',
    spec: 'Dual ARM Cortex-M0+ @ 133MHz, 2MB Flash, USB-C, Castellated Pads',
    description: 'The core processing engine running the KMK firmware framework, USB HID keystroke emulation, media dial controls, and Web Serial configurator.',
    image: '/guide/rp2040-zero.jpg',
    isRealPhoto: true,
    keyNotes: [
      'USB-C port must align squarely with the rear cutout channel in base.stl.',
      'All 20 GPIOs are easily solderable via edge castellated pads.',
      'Active pins: GP0–GP5 (Matrix), GP6 (Mode Key), GP7–GP9 (Encoder), GP10 (RGB LEDs).',
    ],
    pinout: [
      { pin: 'GP0–GP2', target: 'Rows 0, 1, 2', note: 'Cathodes of Diodes (Input Pull-Down)' },
      { pin: 'GP3–GP5', target: 'Cols 0, 1, 2', note: 'Direct to Switch Pin 2 (Active High)' },
      { pin: 'GP6', target: 'Mode Mechanical Key', note: 'Direct to Switch Pin 1 (Active Low, No Diode)' },
      { pin: 'GP7–GP9', target: 'EC11 CLK, DT, SW', note: 'Quadrature Phase A, B & Push Switch' },
      { pin: 'GP10', target: 'WS2812B DIN', note: '800kHz Single-wire Addressable Data' },
      { pin: '5V', target: 'WS2812B LED +5V', note: 'Direct 5V USB Power Rail (No capacitor needed)' },
      { pin: '3V3', target: 'HW-040 Encoder +', note: '3.3V Logic Pull-Up Supply' },
      { pin: 'GND', target: 'Common Ground Bus', note: 'Single Shared Rail across Mode, Encoder, LEDs' },
    ],
  },
  {
    id: 'hw040',
    name: 'M274 / HW-040 360° Rotary Encoder Module',
    moduleName: 'Encoder Sensor Brick',
    category: 'electronics',
    qty: '1 module',
    spec: 'EC11 Quadrature Encoder, 20 Pulses/Rev, Internal M2 Screw Holes, Push Switch',
    description: 'Smooth-bushing rotary encoder module mounted on an HW-040 breakout PCB. Features 2× M2 mounting holes for internal fastening directly beneath the cover faceplate.',
    image: '/guide/rotary-encoder-hw040.webp',
    isRealPhoto: true,
    keyNotes: [
      'Mounting: Screws into 2× M2 heat-set brass inserts under cover.stl using 2× M2 6mm screws.',
      'Knob Pairing: Requires knob.stl (13mm compact knob) because the bushing is low-profile and has no outer hex nut.',
      'Integrated Switch: Pressing the knob triggers GP9 (hold during USB plug-in to mount CIRCUITPY flash drive).',
      'Ground: Pin labeled "GND" connects directly to the unified shared common ground bus.',
    ],
    pinout: [
      { pin: 'CLK', target: 'RP2040 GP7', note: 'Phase A Encoder Output' },
      { pin: 'DT', target: 'RP2040 GP8', note: 'Phase B Encoder Output' },
      { pin: 'SW', target: 'RP2040 GP9', note: 'Knob Push Button (Active Low Pull-Up)' },
      { pin: '+', target: 'RP2040 3V3', note: 'Breakout Pull-up Resistor Power' },
      { pin: 'GND', target: 'Shared Ground Rail', note: 'Ties together with Mode Key & LEDs GND' },
    ],
  },
  {
    id: 'switches',
    name: 'Mechanical Switches (Any MX Compatible)',
    moduleName: 'Standard MX Switches',
    category: 'electronics',
    qty: '10 pieces',
    spec: 'Any MX-Compatible Mechanical Switches (3-Pin or 5-Pin, Linear, Tactile, or Clicky)',
    description: '10 standard MX-compatible mechanical switches (9 for the 3×3 shortcut matrix + 1 for the dedicated Mode key). You can choose any switch type or brand you prefer (Gateron, Cherry MX, Kailh, Outemu, Akko, etc.). Tactile brown switch pictured as an example.',
    image: '/guide/mx-switch-brown.webp',
    isRealPhoto: true,
    keyNotes: [
      'Universal MX Plate Cutouts: Fits any standard MX-style switch (Cherry, Gateron, Kailh, Outemu, Akko, JWK, etc.) into the 14×14mm faceplate slots.',
      'Any Switch Type: Linear (Red/Yellow/Black), Tactile (Brown/Panda), Clicky (Blue), or Silent switches all work — choose according to your personal typing preference.',
      'Pin Compatibility: Both 3-pin (plate mount) and 5-pin (PCB mount) switches fit cover.stl easily.',
      'Uniform Orientation: Orient all 10 switches in the same direction (metal contact pins at the top) to keep diode soldering neat.',
      'Top-Left Mode Key: Uses the exact same MX switch, wired directly between GP6 and GND (NO DIODE NEEDED).',
    ],
  },
  {
    id: 'keycaps',
    name: '1U Keycaps (Any Profile & Color)',
    moduleName: '1U MX Keycaps',
    category: 'hardware',
    qty: '10 pieces',
    spec: 'Any 1U MX-Compatible Keycaps (Any Profile: XDA, DSA, OEM, Cherry, MOA, etc. • Any Color/Style)',
    description: '10 standard 1U keycaps for MX cross-stems (9 for the matrix + 1 for the Mode key). You can use any profile (flat uniform profiles like XDA/DSA/MOA or sculpted profiles like Cherry/OEM) in any color, legend, or artisan style. Blank black XDA keycap pictured as an example.',
    image: '/guide/xda-keycap-black.jpg',
    isRealPhoto: true,
    keyNotes: [
      'Universal MX Cross-Stem: Compatible with any keycap featuring standard (+) MX stem mounting.',
      'Any Profile: Uniform flat profiles (XDA, DSA, KAM, MOA) give a consistent height across all keys, but standard sculpted profiles (Cherry, OEM, SA) work great too.',
      'Any Color & Style: Blank, printed legends, translucent/pudding, custom novelty, or artisan keycaps can be used.',
      'Full Coverage: 10 keycaps in total (9 for shortcut matrix + 1 for top-left Mode key).',
    ],
  },
  {
    id: 'diodes',
    name: '1N4148 Switching Diodes',
    moduleName: 'Anti-Ghosting Diodes',
    category: 'electronics',
    qty: '9 pieces',
    spec: 'Fast Switching Glass Diodes (1N4148 / DO-35 Axial Package)',
    description: 'High-speed glass switching diodes that prevent electrical backfeed and key ghosting when pressing multiple keys simultaneously.',
    image: '/guide/1n4148-diode.jpg',
    isRealPhoto: true,
    keyNotes: [
      'Staggered Switch Pins: When looking at the back of the seated MX switch, the left pin is slightly higher than the right pin.',
      'Solder Anode to Higher Left Pin: Solder the diode anode (plain lead) to this higher left pin, orienting the diode body pointing straight down.',
      '90° L-Shape Bend: Bend the cathode lead (black band side) 90° towards the right side across the middle of the switch, creating a clean L-shape.',
      'Interlinked Row Bus: Solder the horizontal overlapping L-legs together across all switches in that row to form the continuous row bus.',
      'Leftmost L End to GPIO: Connect the leftmost end of the row of diodes directly to the RP2040 GPIO (Row 0 ➔ GP0, Row 1 ➔ GP1, Row 2 ➔ GP2).',
      'Lower Right Pin for Columns: The lower right pin on each switch is reserved for vertical column wiring (GP3–GP5).',
      'Top-Left Mode Key: Connects directly between GP6 & GND with NO DIODE.',
    ],
  },
  {
    id: 'led_strip',
    name: 'WS2812B / ARGB Status LED Strip',
    moduleName: 'Dual NeoPixel Status LEDs',
    category: 'electronics',
    qty: '2 individual cut LEDs',
    spec: 'WS2812B 5V Addressable RGB Strip with Pre-applied 3M Adhesive Tape',
    description: 'Two addressable RGB LEDs cut individually from a WS2812B strip, adhered into the casing cavities directly under the translucent led.stl optical diffuser.',
    image: '/guide/ws2812b-led-strip.jpg',
    isRealPhoto: true,
    keyNotes: [
      'Cut Individually: Strip pitches vary between manufacturers (30/60/144 LEDs/m). Cut 2 LEDs separately across the copper pads (see red circle in photo) to perfectly match the hole spacing.',
      'Stick Individually: Peel the pre-applied 3M backing tape and stick each LED squarely under its respective hole in the case.',
      'Data Arrow Direction (DO ➔ DIN): Solder short jumper wires bridging the two LEDs together. Pay close attention to the printed white arrow: DIN is Data In, DO is Data Out. DO NOT CONNECT IN REVERSE!',
      'Wiring: LED 0 DIN connects to RP2040 GP10. LED 0 DO connects to LED 1 DIN.',
      'Power & Ground: +5V connects to RP2040 5V rail (USB VBUS). GND connects to the unified common ground rail.',
      'No Capacitor Needed: With only 2 LEDs, power draw is minimal and no capacitor is required, saving enclosure space.',
    ],
    pinout: [
      { pin: 'DIN (LED 0)', target: 'RP2040 GP10', note: 'Data Input from Microcontroller' },
      { pin: 'DO (LED 0)', target: 'DIN (LED 1)', note: 'Forward Data (Follow Printed Arrow ↑)' },
      { pin: '+5V (Both)', target: 'RP2040 5V Pin', note: 'Direct 5V USB Power Rail (No capacitor needed)' },
      { pin: 'GND (Both)', target: 'Shared Ground Bus', note: 'Daisy-chained with Mode Key & Encoder GND' },
    ],
  },
  {
    id: 'm2_screws',
    name: 'M2 Flat-Head Machine Screws',
    moduleName: 'Countersunk Fasteners',
    category: 'hardware',
    qty: '4 pieces total',
    spec: 'M2 Countersunk Flat-Head Screws (Phillips Cross Drive, Stainless Steel)',
    description: 'Flush-mounting machine screws used to fasten the casing assembly and securely mount the HW-040 rotary encoder module.',
    image: '/guide/m2-screws.jpg',
    isRealPhoto: true,
    keyNotes: [
      'Case Mounting: 2× M2 screws (6mm to 10mm length) fasten cover.stl down into the base corner brass inserts.',
      'HW-040 Encoder: 2× M2 screws (6mm length) secure the encoder PCB into the underside bosses of cover.stl.',
      'Flush Finish: Countersunk flat head seats flush against the 3D-printed surface without snagging.',
    ],
  },
  {
    id: 'm2_inserts',
    name: 'M2 Brass Heat-Set Threaded Inserts',
    moduleName: 'Knurled Metal Bosses',
    category: 'hardware',
    qty: '4 pieces total',
    spec: 'M2 Threaded Brass Inserts (OD ~3.5mm, 3mm–4mm Length, Straight/Helical Knurls)',
    description: 'Provides durable, high-strength internal metal threads melted directly into the 3D printed plastic standoffs.',
    image: '/guide/m2-brass-insert.jpg',
    isRealPhoto: true,
    keyNotes: [
      'Base Housing: 2× M2 brass inserts melted into the two corner standoffs of base.stl.',
      'Cover Faceplate: 2× M2 brass inserts melted into the underside mounting bosses of cover.stl for the HW-040 module.',
      'Soldering Iron Tip: Heat to 220°C–240°C, press insert gently until flush with the plastic rim, then let cool 60 seconds.',
      'Knurled Walls: Outer knurls lock into molten plastic to prevent spin-out or pull-out under tension.',
    ],
  },
  {
    id: 'case_parts',
    name: '3D Printed Enclosure & Assembled Chassis',
    moduleName: 'Enclosure Assembly',
    category: 'printed',
    qty: '5 parts set',
    spec: '0.20mm Layer Height, 20% Gyroid Infill, Space Gray / Matte PLA or PETG',
    description: 'Custom low-profile enclosure comprising base.stl, cover.stl, side.stl, translucent led.stl, and knob.stl. Photo shows real internal wiring and hardware seating.',
    image: '/guide/assembled-inside.jpg',
    isRealPhoto: true,
    keyNotes: [
      'Base Housing: Features dedicated standoffs for 2× M2 heat-set brass inserts and a rear cradle for the RP2040-Zero.',
      'Cover Faceplate: Holds all 10 MX switches firmly and provides mounting bosses for the HW-040 encoder module.',
      'LED Diffuser: led.stl prints in translucent white/clear filament to diffuse the dual WS2812B LEDs smoothly.',
      'Knob Pairing: Use knob.stl (13mm compact knob) for the HW-040 M2-screw mounted module.',
    ],
  },
];

const ASSEMBLY_STEPS = [
  {
    step: 1,
    title: 'M2 Heat-Set Brass Inserts Installation',
    tag: 'Hardware Prep',
    summary: 'Melt M2 brass threaded inserts into the plastic bosses using a soldering iron.',
    details: [
      'Set your soldering iron temperature to ~220°C–240°C (slightly above your filament glass transition temperature).',
      'Case Mounting: Place 1× M2 brass insert squarely over each of the 2 corner standoffs inside base.stl.',
      'HW-040 Encoder Mounting: Place 1× M2 brass insert squarely over each of the 2 mounting bosses on the underside of cover.stl.',
      'Gently press the iron tip into the insert bore until it sinks flush with the plastic rim. Let cool for 60 seconds before threading screws.',
    ],
    proTip: 'Never push inserts forcibly. Let the heat soften the plastic gently so it seats perpendicular and flush.',
  },
  {
    step: 2,
    title: 'Switch Seating in Faceplate (cover.stl)',
    tag: 'Mechanical',
    summary: 'Orient and snap all 10 MX switches into the 3D-printed faceplate.',
    details: [
      'Lay cover.stl face down on a flat surface.',
      'Snap all 9 macro matrix switches into the 3x3 grid cutouts. Any MX-compatible switches work (Linear, Tactile, or Clicky). Orient them in the same direction (pins at the top).',
      'Snap the 10th mechanical switch into the top-left Mode key cutout.',
      'Ensure all switch clips click firmly into the 1.5mm plate rim without tilting.',
    ],
    proTip: 'Look at the backside: all switch pins should be neatly aligned in rows for easier diode soldering.',
  },
  {
    step: 3,
    title: '1N4148 Diode L-Shape Soldering & Row Bus (COL2ROW)',
    tag: 'Soldering',
    summary: 'Solder diode anodes to the higher left pin pointing straight down, bend 90° right into an L-shape, and interlink into rows.',
    details: [
      'Inspect Flipped Pins: Flip cover.stl face down. Looking at the back of each seated MX switch, notice the two metal pins: the left pin is slightly higher than the right pin.',
      'Solder Anode to Higher Left Pin: Take a 1N4148 diode by its plain orange anode lead. Solder it cleanly to the higher left pin so the glass diode body points straight down vertically.',
      'Bend 90° Right (L-Shape): At the bottom cathode end (black ring side), bend the lead 90° towards the right side across the middle of the switch, creating a clean L-shape.',
      'Interlink into Continuous Row: Repeat for all 3 switches across the row. Solder the overlapping horizontal L-legs together to form a continuous, rigid horizontal row bus.',
      'Connect Right End to GPIO: In this backside view (Col 0 on right), solder an insulated hookup wire from the right end of each continuous row bus (Key 1, Key 4, Key 7) directly to its RP2040 GPIO (Row 0 ➔ GP0, Row 1 ➔ GP1, Row 2 ➔ GP2).',
      'Mode Key Exception: The top-right Mode switch (backside view) does NOT get a diode (wires directly between GP6 and GND).',
    ],
    proTip: 'Starting from the left (Col 2) and bending rightward creates an intuitive, ultra-clean bus with all Row GPIO wires exiting on the right side.',
  },
  {
    step: 4,
    title: 'Matrix Column Bus Wiring',
    tag: 'Matrix Circuit',
    summary: 'Link the lower right pins of each switch vertically into 3 Columns and connect to GP3–GP5.',
    details: [
      'Backside Column Alignment: In this flipped underside view, Column 2 is on the left, Column 1 is center, and Column 0 is on the right.',
      'Col 0 (Right): Connect the lower right pins of Keys 1, 4, and 7 vertically, terminating at Key 7 pin. Wire to RP2040 GP3.',
      'Col 1 (Center): Connect the lower right pins of Keys 2, 5, and 8 vertically, terminating at Key 8 pin. Wire to RP2040 GP4.',
      'Col 2 (Left): Connect the lower right pins of Keys 3, 6, and 9 vertically, terminating at Key 9 pin. Wire to RP2040 GP5.',
      'Stops at Bottom Pin: Column wires jump over Row 0 and Row 1 red row lines, and terminate directly on each bottom switch pin without crossing the bottom (Row 2) red line.',
    ],
    proTip: 'Use silicone-insulated 30 AWG wire for columns with half-circle jumpers over the bare horizontal row buses to prevent shorts. Remember column lines stop directly at the bottom switch pins.',
  },
  {
    step: 5,
    title: 'Unified Single Common Ground Bus',
    tag: 'Grounding',
    summary: 'Daisy-chain the Mode switch, HW-040 encoder GND, and LED strip GND into 1 single ground rail.',
    details: [
      'The top-left Mode switch, the HW-040 encoder module GND pin, and the WS2812B LED strip GND pad MUST all share 1 common ground wire.',
      'Solder a ground wire from Mode switch Pin 2 ➔ HW-040 GND pin ➔ WS2812B GND pad.',
      'Connect this unified ground rail to any RP2040-Zero GND pin.',
      'Wire Mode switch Pin 1 directly to RP2040 GP6 (uses active-low internal pull-up resistor).',
    ],
    proTip: 'A single daisy-chained ground rail eliminates wire clutter inside the shallow base.stl housing.',
  },
  {
    step: 6,
    title: 'Individual LED Mounting & Data Direction (WS2812B)',
    tag: 'Lighting',
    summary: 'Cut 2 LEDs individually, stick them under the casing holes, and bridge together following the data arrow.',
    details: [
      'Cut 2 LEDs Individually: Strip pitch varies across vendors. Cut 2 LEDs separately across the copper pads (see the red circle in the photo) so each fits squarely under its casing hole.',
      'Stick in Place: Peel the pre-applied 3M adhesive backing and stick each LED individually inside the casing cavity directly under the status holes.',
      'Bridge Leads (+5V, GND): Solder short jumper wires bridging +5V to +5V, and GND to GND.',
      'Bridge Data (DO ➔ DIN): Solder a wire from LED 0 DO (Data Out) to LED 1 DIN (Data In). Follow the printed white arrow on the strip. DO NOT CONNECT IN REVERSE!',
      'Connect to RP2040: Wire LED 0 DIN to GP10, +5V to the RP2040 5V pin, and GND to the unified common ground rail.',
      'NO CAPACITOR NEEDED: Running 2 LEDs draws minimal current directly from 5V; an extra capacitor is not needed and omitted for casing clearance.',
      'Insert Diffuser: Press the 3D-printed translucent led.stl optical window into the rectangular cover cutout until flush.',
    ],
    proTip: 'LED #0 is the left hole (OS Mode indicator: Mac White / Win Blue), and LED #1 is the right hole (Active Profile color). Always verify the white arrow on the PCB points from left to right!',
  },
  {
    step: 7,
    title: 'HW-040 Rotary Encoder Module Mounting',
    tag: 'Encoder',
    summary: 'Secure the breakout PCB with 2× M2 6mm screws and solder the 5 control leads.',
    details: [
      'Position the HW-040 module under the encoder cutout in cover.stl with its D-shaft protruding upward.',
      'Secure the PCB through its two mounting holes into the cover brass inserts using 2× M2 6mm screws.',
      'Wire CLK to RP2040 GP7 (Phase A).',
      'Wire DT to RP2040 GP8 (Phase B).',
      'Wire SW to RP2040 GP9 (Knob push button).',
      'Wire + to RP2040 3.3V rail.',
      'Wire GND to the unified common ground rail.',
    ],
    proTip: 'Press knob.stl (compact knob) firmly onto the D-shaft, leaving 1mm clearance above the plate.',
  },
  {
    step: 8,
    title: 'RP2040-Zero Seating, Final Closure & Testing',
    tag: 'Final Assembly',
    summary: 'Seat the MCU in base.stl, close the enclosure with 2× M2 screws, and test in Web Studio.',
    details: [
      'Seat the RP2040-Zero into the rear tray of base.stl with its USB-C port aligned with the casing cutout.',
      'Wrap side.stl accent bumper around the casing perimeter.',
      'Fasten cover.stl to base.stl using 2× M2 machine screws (6mm to 10mm length) into the base corner brass inserts.',
      'Install your preferred 1U keycaps (any profile such as XDA, DSA, Cherry, OEM; any color or legends) across all 10 switches.',
      'Plug into your PC via USB-C, open Web Studio, and verify all keys, encoder rotation, and LED indicators!',
    ],
    proTip: 'Hold down the encoder knob while plugging in USB to enter CIRCUITPY flash mode anytime you want to inspect files.',
  },
];

export const BuildGuideView: React.FC<BuildGuideViewProps> = ({
  onBackToStudio,
  onOpen3DViewer,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'electronics' | 'hardware' | 'printed'>('all');
  const [selectedPhoto, setSelectedPhoto] = useState<{
    src: string;
    title: string;
    subtitle: string;
    details: string[];
  } | null>(null);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [activeSchematicFilter, setActiveSchematicFilter] = useState<string | null>(null);

  const toggleStepCompleted = (stepNum: number) => {
    setCompletedSteps((prev) =>
      prev.includes(stepNum) ? prev.filter((s) => s !== stepNum) : [...prev, stepNum]
    );
  };

  const filteredParts = BOM_PARTS.filter(
    (part) => activeCategory === 'all' || part.category === activeCategory
  );

  return (
    <div className="build-guide-container">
      {/* Top Breadcrumb Bar */}
      <div className="build-guide-header">
        <div className="build-guide-header-left">
          <button
            type="button"
            className="ghost build-guide-back-btn"
            onClick={onBackToStudio}
            title="Return to Studio Workbench"
          >
            <ArrowLeft size={16} />
            <span>Studio Configurator</span>
          </button>
          <div className="build-guide-title-lockup">
            <h1 className="build-guide-main-title">Hardware Build &amp; Assembly Guide</h1>
            <span className="build-guide-sub-badge">Visual BOM • Real Module Photos • COL2ROW Matrix</span>
          </div>
        </div>

        <div className="build-guide-header-right">
          <button
            type="button"
            className="secondary build-guide-3d-btn"
            onClick={onOpen3DViewer}
            title="Open Interactive 3D Case Model & Exploded View"
          >
            <Box size={14} />
            <span>View 3D Case &amp; STLs</span>
          </button>
        </div>
      </div>

      {/* Hero Welcome Card */}
      <div className="build-guide-hero-banner">
        <div className="build-guide-hero-content">
          <div className="build-guide-hero-badge">
            <Sparkles size={14} />
            <span>Maker Build Handbook</span>
          </div>
          <h2>Step-by-Step Photographic Assembly</h2>
          <p>
            Welcome to the official build manual for the <strong>MacroPad 3×3 Mini</strong>.
            Follow this guide to assemble your custom keypad using real component photos, COL2ROW diode soldering steps,
            and precise fastener guidelines for the <strong>Waveshare RP2040-Zero</strong> and <strong>HW-040 rotary encoder module</strong>.
          </p>
          <div className="build-guide-progress-bar-wrap">
            <div className="build-guide-progress-info">
              <span>Assembly Progress:</span>
              <strong>{completedSteps.length} of {ASSEMBLY_STEPS.length} Steps Completed ({Math.round((completedSteps.length / ASSEMBLY_STEPS.length) * 100)}%)</strong>
            </div>
            <div className="build-guide-progress-track">
              <div
                className="build-guide-progress-fill"
                style={{ width: `${(completedSteps.length / ASSEMBLY_STEPS.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Two Essential Builder Notes (Ground & Capacitor) */}
      <div className="matrix-critical-callouts">
        <div className="matrix-callout-card ground-callout">
          <div className="matrix-callout-badge">
            <ShieldCheck size={16} />
            <span>Critical: Unified Common Ground Bus</span>
          </div>
          <p>
            The <strong>Dual WS2812B LEDs</strong>, <strong>HW-040 Rotary Encoder</strong>, and the <strong>Mode Mechanical Switch</strong> must all share <strong>1 common ground rail</strong> connected to an RP2040-Zero <code>GND</code> pin. Daisy-chaining their ground connections in series prevents wiring clutter inside <code>base.stl</code>.
          </p>
        </div>

        <div className="matrix-callout-card capacitor-callout">
          <div className="matrix-callout-badge">
            <CheckCircle2 size={16} />
            <span>No Capacitor Required</span>
          </div>
          <p>
            The 2-LED segment is powered directly from the RP2040-Zero <strong>5V rail</strong>. Because it is only 2 LEDs, <strong>no decoupling or electrolytic capacitor is needed</strong>, leaving maximum clearance inside the low-profile enclosure.
          </p>
        </div>
      </div>

      {/* SECTION 1: VISUAL BOM & REAL MODULE GALLERY */}
      <section className="build-guide-section" id="visual-bom">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">Part 1</div>
            <h3 className="build-section-title">Visual Bill of Materials (Real Module Gallery)</h3>
            <p className="build-section-desc">
              Inspect real hardware photos and component specifications. Click any photo with a zoom badge for high-resolution inspection.
            </p>
          </div>

          <div className="build-category-filter">
            <button
              type="button"
              className={`build-cat-btn ${activeCategory === 'all' ? 'active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              All Parts ({BOM_PARTS.length})
            </button>
            <button
              type="button"
              className={`build-cat-btn ${activeCategory === 'electronics' ? 'active' : ''}`}
              onClick={() => setActiveCategory('electronics')}
            >
              Electronics
            </button>
            <button
              type="button"
              className={`build-cat-btn ${activeCategory === 'hardware' ? 'active' : ''}`}
              onClick={() => setActiveCategory('hardware')}
            >
              Fasteners
            </button>
            <button
              type="button"
              className={`build-cat-btn ${activeCategory === 'printed' ? 'active' : ''}`}
              onClick={() => setActiveCategory('printed')}
            >
              3D Prints
            </button>
          </div>
        </div>

        {/* Part Cards Grid */}
        <div className="build-bom-grid">
          {filteredParts.map((part) => (
            <div key={part.id} className={`build-bom-card ${part.isRealPhoto ? 'has-real-photo' : ''}`}>
              {/* Card Photo / Visual Thumbnail */}
              <div className="build-bom-thumb-container">
                {part.image ? (
                  <div
                    className="build-bom-photo-box"
                    onClick={() =>
                      setSelectedPhoto({
                        src: part.image!,
                        title: part.name,
                        subtitle: part.spec,
                        details: part.keyNotes,
                      })
                    }
                    title="Click to zoom high-resolution photo"
                  >
                    <img src={part.image} alt={part.name} className="build-bom-real-image" />
                    <div className="build-bom-zoom-pill">
                      <ZoomIn size={13} />
                      <span>Zoom Photo</span>
                    </div>
                  </div>
                ) : (
                  <div className="build-bom-placeholder-box">
                    <Cpu size={36} className="build-bom-placeholder-icon" />
                    <span className="build-bom-placeholder-label">{part.moduleName || 'Hardware Part'}</span>
                    <span className="build-bom-placeholder-sub">Photo coming soon</span>
                  </div>
                )}
                <div className="build-bom-qty-pill">{part.qty}</div>
              </div>

              {/* Card Info Details */}
              <div className="build-bom-card-body">
                <div className="build-bom-card-header">
                  <h4 className="build-bom-part-name">{part.name}</h4>
                  <span className="build-bom-spec">{part.spec}</span>
                </div>

                <p className="build-bom-desc">{part.description}</p>

                {/* Key Bullet Notes */}
                <div className="build-bom-notes-list">
                  {part.keyNotes.map((note, idx) => (
                    <div key={idx} className="build-bom-note-row">
                      <Check size={13} className="build-bom-check-icon" />
                      <span>{note}</span>
                    </div>
                  ))}
                </div>

                {/* Pinout Snippet if available */}
                {part.pinout && (
                  <div className="build-bom-pinout-box">
                    <span className="build-bom-pinout-label">Pinout Connections:</span>
                    <div className="build-bom-pinout-grid">
                      {part.pinout.map((pin, pIdx) => (
                        <div key={pIdx} className="build-bom-pin-cell">
                          <code>{pin.pin}</code>
                          <span>➔ {pin.target}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: FASTENER SPECIFICATIONS (M2 SCREWS & HEAT-SET INSERTS) */}
      <section className="build-guide-section" id="fasteners">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">Part 2</div>
            <h3 className="build-section-title">Fastener Specifications &amp; Brass Heat-Set Inserts</h3>
            <p className="build-section-desc">
              Accurate breakdown of screws and heat-set inserts required for the enclosure and the HW-040 rotary encoder module.
            </p>
          </div>
        </div>

        <div className="fasteners-grid">
          <div className="fastener-card">
            <div className="fastener-header">
              <span className="fastener-pill">Case Enclosure</span>
              <h5>Cover to Base Assembly</h5>
            </div>
            <ul className="fastener-list">
              <li><strong>Screws:</strong> 2× M2 Socket Head Machine Screws (<strong>6mm to 10mm</strong> length)</li>
              <li><strong>Inserts:</strong> 2× M2 Brass Threaded Heat-Set Inserts (OD ~3.5mm, length 3mm–4mm)</li>
              <li><strong>Location:</strong> Melted into the 2 corner mounting bosses inside <code>base.stl</code></li>
              <li><strong>Purpose:</strong> Clamps <code>cover.stl</code> and <code>side.stl</code> securely to <code>base.stl</code> without wearing out plastic threads.</li>
            </ul>
          </div>

          <div className="fastener-card">
            <div className="fastener-header">
              <span className="fastener-pill alt">HW-040 Encoder Module</span>
              <h5>Internal PCB Mounting (Without Nut)</h5>
            </div>
            <ul className="fastener-list">
              <li><strong>Screws:</strong> 2× M2 Socket Head Machine Screws (<strong>6mm</strong> length)</li>
              <li><strong>Inserts:</strong> 2× M2 Brass Threaded Heat-Set Inserts (OD ~3.5mm, length 3mm–4mm)</li>
              <li><strong>Location:</strong> Melted into the 2 mounting bosses on the underside of <code>cover.stl</code></li>
              <li><strong>Knob Pairing:</strong> Uses <code>knob.stl</code> (13mm compact knob) because there is no outer tightening nut.</li>
              <li><em>Note: If using the alternative external nut module, these 2 screws and inserts are omitted.</em></li>
            </ul>
          </div>
        </div>
      </section>

      {/* MASTER PHOTOGRAPHIC ASSEMBLY REFERENCE */}
      <section className="build-guide-section" id="master-reference">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">Master Photo Reference</div>
            <h3 className="build-section-title">Fully Assembled Interior Wiring Reference</h3>
            <p className="build-section-desc">
              Real hardware photograph of the opened MacroPad 3×3 Mini showing physical wire routing, 
              M2 heat-set insert depth, switch diode orientation, and component placement. Click to zoom high-resolution view.
            </p>
          </div>
        </div>

        <div className="build-master-reference-card">
          <div
            className="build-master-photo-box"
            onClick={() =>
              setSelectedPhoto({
                src: '/guide/assembled-inside.jpg',
                title: 'MacroPad 3×3 Mini — Assembled Interior Wiring Reference',
                subtitle: 'Real hardware photo showing RP2040-Zero, HW-040 encoder, WS2812B dual LEDs, M2 inserts, and matrix diodes',
                details: [
                  'Base Standoffs: 2× M2 brass heat-set inserts melted flush into the standoffs.',
                  'Microcontroller: RP2040-Zero seated squarely at top center with USB-C port facing the cutout.',
                  'Dual LEDs: 2 WS2812B LEDs cut individually, stuck in place, and bridged with jumper wires.',
                  'HW-040 Encoder: Mounted to faceplate bosses with 2× M2 6mm screws.',
                  'Mode Switch: Top-right switch wired with green wire to GP6 and black wire to common ground.',
                  'Diode Matrix: 1N4148 diodes soldered to Switch Pin 1 with black cathode rings facing row buses.',
                  'Clean Wire Harness: Color-coded wires routed neatly without pinching.',
                ],
              })
            }
            title="Click to zoom high-resolution master assembly reference"
          >
            <img
              src="/guide/assembled-inside.jpg"
              alt="MacroPad 3x3 Assembled Interior Wiring"
              className="build-master-image"
            />
            <div className="build-master-zoom-overlay">
              <ZoomIn size={16} />
              <span>Click for High-Res Zoom &amp; Annotation Notes</span>
            </div>
          </div>

          {/* Visual Callout Pills under the master photo */}
          <div className="build-master-callout-grid">
            <div className="build-master-pill">
              <span className="pill-dot blue" />
              <span><strong>RP2040-Zero:</strong> Top center USB-C cradle</span>
            </div>
            <div className="build-master-pill">
              <span className="pill-dot amber" />
              <span><strong>M2 Brass Inserts:</strong> 2× base standoffs</span>
            </div>
            <div className="build-master-pill">
              <span className="pill-dot green" />
              <span><strong>Dual LEDs:</strong> Cut &amp; bridged under diffuser</span>
            </div>
            <div className="build-master-pill">
              <span className="pill-dot purple" />
              <span><strong>HW-040 Encoder:</strong> M2 mounted under cover</span>
            </div>
            <div className="build-master-pill">
              <span className="pill-dot red" />
              <span><strong>COL2ROW Matrix:</strong> Diodes on Switch Pin 1</span>
            </div>
            <div className="build-master-pill">
              <span className="pill-dot gray" />
              <span><strong>Single Ground Bus:</strong> Black wire daisy-chain</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: STEP-BY-STEP PHOTOGRAPHIC ASSEMBLY INSTRUCTIONS */}
      <section className="build-guide-section" id="steps">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">Part 3</div>
            <h3 className="build-section-title">Step-by-Step Assembly Checklist</h3>
            <p className="build-section-desc">
              Click the checkmark next to each step as you complete it to track your assembly progress.
            </p>
          </div>
        </div>

        <div className="build-steps-list">
          {ASSEMBLY_STEPS.map((step) => {
            const isDone = completedSteps.includes(step.step);
            return (
              <div key={step.step} className={`build-step-card ${isDone ? 'is-completed' : ''}`}>
                <div className="build-step-top">
                  <button
                    type="button"
                    className={`build-step-check-btn ${isDone ? 'checked' : ''}`}
                    onClick={() => toggleStepCompleted(step.step)}
                    title={isDone ? 'Mark as incomplete' : 'Mark as completed'}
                  >
                    {isDone ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                  </button>

                  <div className="build-step-header-text">
                    <div className="build-step-tag-row">
                      <span className="build-step-number">Step {step.step}</span>
                      <span className="build-step-tag">{step.tag}</span>
                    </div>
                    <h4 className="build-step-title">{step.title}</h4>
                  </div>
                </div>

                <p className="build-step-summary">{step.summary}</p>

                <div className="build-step-details-list">
                  {step.details.map((detail, dIdx) => (
                    <div key={dIdx} className="build-step-detail-row">
                      <span className="build-step-bullet">•</span>
                      <span>{detail}</span>
                    </div>
                  ))}
                </div>

                <div className="build-step-pro-tip">
                  <Lightbulb size={16} className="build-tip-icon" />
                  <div>
                    <strong>Pro Tip:</strong>
                    <span>{step.proTip}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: ILLUSTRATED DIODE INSTALLATION (COL2ROW) */}
      <section className="build-guide-section" id="diodes">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">Part 4 • Backside View</div>
            <h3 className="build-section-title">Diode Installation &amp; Bending (COL2ROW — Backside View)</h3>
            <p className="build-section-desc">
              Anti-ghosting diodes must be soldered with correct polarity so key combinations register cleanly without backfeed. All illustrations represent the flipped backside view (underside soldering perspective).
            </p>
          </div>
        </div>

        <div className="diode-steps-grid">
          {/* Step 1: Polarity */}
          <div className="diode-step-card">
            <div className="diode-step-num">Step 1</div>
            <h5>Diode Anatomy &amp; Direction</h5>
            <div className="diode-diagram-box">
              <svg viewBox="0 0 400 130" className="diode-svg" role="img" aria-label="1N4148 Diode Polarity and Anatomy">
                {/* Background glow for diode body */}
                <rect x="135" y="36" width="130" height="34" rx="8" fill="#f97316" opacity="0.1" />

                {/* Anode Lead */}
                <line x1="60" y1="53" x2="135" y2="53" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="60" cy="53" r="4.5" fill="#f59e0b" />
                <text x="60" y="80" fontSize="10.5" fontWeight="bold" fill="#f59e0b" textAnchor="middle">Anode (+)</text>
                <text x="60" y="96" fontSize="8.5" fill="var(--text-muted)" textAnchor="middle">To Higher Left Pin</text>

                {/* Diode DO-35 Glass Body */}
                <rect x="135" y="38" width="130" height="30" rx="6" fill="#f97316" stroke="#ea580c" strokeWidth="2" opacity="0.95" />
                {/* Glass Glare Highlight */}
                <rect x="145" y="42" width="75" height="5" rx="2" fill="#fed7aa" opacity="0.65" />
                <text x="180" y="57" fontSize="10" fontWeight="bold" fill="#ffffff" textAnchor="middle">1N4148</text>

                {/* Black Band (Cathode) */}
                <rect x="225" y="38" width="22" height="30" rx="2" fill="#0f172a" stroke="#020617" strokeWidth="1" />
                <line x1="236" y1="18" x2="236" y2="34" stroke="var(--accent)" strokeWidth="1.5" />
                <text x="236" y="14" fontSize="9.5" fontWeight="bold" fill="var(--accent)" textAnchor="middle">BLACK BAND</text>

                {/* Cathode Lead */}
                <line x1="265" y1="53" x2="340" y2="53" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="340" cy="53" r="4.5" fill="#ef4444" />
                <text x="340" y="80" fontSize="10.5" fontWeight="bold" fill="#ef4444" textAnchor="middle">Cathode (-)</text>
                <text x="340" y="96" fontSize="8.5" fill="var(--text-muted)" textAnchor="middle">Bends 90° ➔ Row</text>

                {/* Direction indicator at bottom */}
                <text x="200" y="118" fontSize="8.5" fontWeight="bold" fill="var(--text-main)" textAnchor="middle">
                  Current Flow: Anode (+) ──▶ Cathode (-)
                </text>
              </svg>
            </div>
            <p className="diode-step-desc">
              The <strong>black ring</strong> indicates the cathode. In COL2ROW scanning, the anode connects to the switch and the black ring <strong>points toward the horizontal row wire</strong>.
            </p>
          </div>

          {/* Step 2: Solder to Higher Left Pin & L-Bend */}
          <div className="diode-step-card">
            <div className="diode-step-num">Step 2</div>
            <h5>Higher Left Pin &amp; L-Bend (Backside)</h5>
            <div className="diode-diagram-box">
              <svg viewBox="0 0 400 130" className="diode-svg" role="img" aria-label="Soldering Diode to Higher Left Pin and Bending L-Shape">
                {/* Switch Casing (Backside view) */}
                <rect x="30" y="14" width="90" height="96" rx="8" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
                {/* Center Stem Circle */}
                <circle cx="75" cy="62" r="12" fill="var(--bg-panel)" stroke="var(--border-color)" strokeWidth="1" />
                <text x="75" y="65" fontSize="7.5" fill="var(--text-muted)" textAnchor="middle">Stem</text>

                {/* Pin Guidelines showing height offset */}
                <line x1="52" y1="30" x2="115" y2="30" stroke="#10b981" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />
                <line x1="98" y1="46" x2="120" y2="46" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />

                {/* Higher Left Pin */}
                <rect x="47" y="26" width="10" height="8" rx="1.5" fill="#cbd5e1" stroke="#94a3b8" />
                <circle cx="52" cy="30" r="3.5" fill="#10b981" stroke="#059669" strokeWidth="1" />
                <text x="52" y="21" fontSize="8" fontWeight="bold" fill="#10b981" textAnchor="middle">Left Pin (High)</text>

                {/* Lower Right Pin (for Columns) */}
                <rect x="93" y="42" width="10" height="8" rx="1.5" fill="#cbd5e1" stroke="#94a3b8" />
                <circle cx="98" cy="46" r="3" fill="#0ea5e9" opacity="0.7" />
                <text x="98" y="59" fontSize="7.5" fill="#0ea5e9" textAnchor="middle">Right Pin (Low)</text>

                {/* Diode body pointing straight down */}
                <line x1="52" y1="30" x2="52" y2="38" stroke="#f59e0b" strokeWidth="2.5" />
                <rect x="46" y="38" width="12" height="24" rx="3" fill="#f97316" stroke="#ea580c" strokeWidth="1.5" />
                <rect x="48" y="40" width="3" height="14" rx="1" fill="#fed7aa" opacity="0.6" />
                {/* Black Ring at bottom */}
                <rect x="46" y="54" width="12" height="8" fill="#0f172a" />

                {/* Cathode wire exits bottom and bends 90° right across middle */}
                <path d="M 52 62 L 52 78 L 135 78" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                <polygon points="135,74 143,78 135,82" fill="#ef4444" />

                {/* Callout Info on Right */}
                <rect x="155" y="14" width="220" height="96" rx="6" fill="var(--bg-panel)" stroke="var(--border-color)" strokeWidth="1" />
                <rect x="165" y="21" width="75" height="16" rx="3" fill="#10b981" opacity="0.15" />
                <text x="202" y="33" fontSize="8.5" fontWeight="bold" fill="#10b981" textAnchor="middle">L-SHAPE BEND</text>

                <text x="165" y="52" fontSize="9" fill="var(--text-main)" fontWeight="bold">1. Solder Anode to High Pin</text>
                <text x="165" y="67" fontSize="8.5" fill="var(--text-muted)">2. Body points STRAIGHT DOWN ↓</text>
                <text x="165" y="82" fontSize="8.5" fill="var(--text-muted)">3. Black ring at bottom (Cathode)</text>
                <text x="165" y="97" fontSize="8.5" fill="#ef4444" fontWeight="bold">4. Bend 90° RIGHT ➔ across middle</text>
              </svg>
            </div>
            <p className="diode-step-desc">
              When flipped to the backside soldering view, the <strong>left switch pin is higher than the right pin</strong>. Solder the diode's anode lead to this higher pin pointing <strong>straight down</strong>, then bend the cathode lead <strong>90° towards the right side</strong> (across switch middle) to form an L-shape.
            </p>
          </div>

          {/* Step 3: Interlink L-Diodes into Row Bus & Connect to GPIO on Right */}
          <div className="diode-step-card">
            <div className="diode-step-num">Step 3</div>
            <h5>Interlink Rows &amp; Connect GPIO (Backside)</h5>
            <div className="diode-diagram-box">
              <svg viewBox="0 0 400 130" className="diode-svg" role="img" aria-label="Interlinking L-Shape Diodes into Continuous Row Bus with GPIO Connection on Right End">
                {/* 3 Switches in a Row (Backside View: Col 2 on left, Col 0 on right) */}
                {[
                  { id: 'sw3', label: 'Key 3 (C2)', x: 18 },
                  { id: 'sw2', label: 'Key 2 (C1)', x: 110 },
                  { id: 'sw1', label: 'Key 1 (C0)', x: 202 },
                ].map((sw) => (
                  <g key={sw.id}>
                    <rect x={sw.x} y="12" width="66" height="74" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1" />
                    <text x={sw.x + 33} y="24" fontSize="7.5" fontWeight="bold" fill="var(--text-muted)" textAnchor="middle">{sw.label}</text>
                    {/* Higher Left Pin */}
                    <circle cx={sw.x + 16} cy="32" r="2.5" fill="#10b981" />
                    {/* Lower Right Pin (Connected to vertical blue column) */}
                    <line x1={sw.x + 48} y1="4" x2={sw.x + 48} y2="44" stroke="#0ea5e9" strokeWidth="1.5" strokeDasharray="2 2" />
                    <circle cx={sw.x + 48} cy="44" r="2.8" fill="#0ea5e9" />
                    {/* Diode body straight down */}
                    <rect x={sw.x + 12} y="35" width="8" height="18" rx="2" fill="#f97316" />
                    <rect x={sw.x + 12} y="47" width="8" height="6" fill="#0f172a" />
                  </g>
                ))}

                {/* Horizontal Interlinked Row Bus (RED) */}
                {/* SW3 L-shape: down from 34,32 to 34,66, then right to 126 */}
                <path d="M 34 32 L 34 66 L 126 66" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                {/* SW2 L-shape: down from 126,32 to 126,66, then right to 218 */}
                <path d="M 126 32 L 126 66 L 218 66" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                {/* SW1 L-shape: down from 218,32 to 218,66, then right to 290 */}
                <path d="M 218 32 L 218 66 L 290 66" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />

                {/* Solder Bridge Dots */}
                <circle cx="126" cy="66" r="3.5" fill="#10b981" stroke="#059669" strokeWidth="1" />
                <circle cx="218" cy="66" r="3.5" fill="#10b981" stroke="#059669" strokeWidth="1" />

                {/* Rightmost End connection to GPIO Wire */}
                <circle cx="290" cy="66" r="3.5" fill="#10b981" stroke="#059669" strokeWidth="1" />
                <line x1="290" y1="66" x2="385" y2="66" stroke="#ef4444" strokeWidth="2.5" />
                <circle cx="385" cy="66" r="3" fill="#ef4444" />

                {/* GPIO Callout on Right End */}
                <rect x="270" y="82" width="120" height="22" rx="4" fill="#ef4444" opacity="0.18" stroke="#ef4444" strokeWidth="1" />
                <text x="330" y="96" fontSize="8" fontWeight="bold" fill="#ef4444" textAnchor="middle">TO ROW GPIO (GP0) ➔</text>
                <line x1="330" y1="82" x2="330" y2="70" stroke="#ef4444" strokeWidth="1" strokeDasharray="2 2" />

                {/* Row Bus Label across bottom left */}
                <text x="110" y="104" fontSize="8.5" fontWeight="bold" fill="#10b981" textAnchor="middle">
                  Overlapping L-Legs ➔ Continuous Row
                </text>
              </svg>
            </div>
            <p className="diode-step-desc">
              Repeat for all switches in the row. In this backside view, Column 0 is on the right, so the diodes interlink from left to right: <strong>Key 3 (C2) ➔ Key 2 (C1) ➔ Key 1 (C0)</strong>. On the <strong>right end (Key 1)</strong>, solder a wire to the RP2040 Row GPIO (GP0, GP1, or GP2). Repeat for all 3 rows!
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 5: INTERACTIVE MASTER KEY MATRIX SCHEMATIC */}
      <section className="build-guide-section" id="schematic">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">Part 5 • Backside View</div>
            <h3 className="build-section-title">Master Interactive Key Matrix Schematic (Backside View)</h3>
            <p className="build-section-desc">
              Drawn from the <strong>backside (underside soldering perspective)</strong>, matching how the macropad lies on your desk while wiring. Notice that <strong>Column 0 (GP3) is on the right</strong> and <strong>Column 2 (GP5) is on the left</strong> due to the horizontal flip. Hover over or click filter pills to highlight signal paths across rows, columns, and the common ground rail.
            </p>
          </div>

          <div className="matrix-filter-pills">
            <button
              type="button"
              className={`matrix-pill ${activeSchematicFilter === 'rows' ? 'active' : ''}`}
              onClick={() => setActiveSchematicFilter(activeSchematicFilter === 'rows' ? null : 'rows')}
            >
              Highlight Rows
            </button>
            <button
              type="button"
              className={`matrix-pill ${activeSchematicFilter === 'cols' ? 'active' : ''}`}
              onClick={() => setActiveSchematicFilter(activeSchematicFilter === 'cols' ? null : 'cols')}
            >
              Highlight Columns
            </button>
            <button
              type="button"
              className={`matrix-pill ${activeSchematicFilter === 'gnd' ? 'active' : ''}`}
              onClick={() => setActiveSchematicFilter(activeSchematicFilter === 'gnd' ? null : 'gnd')}
            >
              Highlight Ground Bus
            </button>
            <button
              type="button"
              className={`matrix-pill ${activeSchematicFilter === null ? 'active' : ''}`}
              onClick={() => setActiveSchematicFilter(null)}
            >
              Reset View
            </button>
          </div>
        </div>

        {/* Backside Orientation Callout */}
        <div className="build-step-pro-tip" style={{ marginBottom: '1.25rem' }}>
          <Info size={18} className="build-tip-icon" />
          <div>
            <strong>Backside Soldering Perspective:</strong> You are viewing the underside of the switch matrix as you solder on your workbench.
            Because the faceplate is flipped upside-down, <strong>Column 2 (GP5) is on the left</strong>, <strong>Column 1 (GP4) is in the center</strong>, and <strong>Column 0 (GP3) is on the right</strong>. All horizontal <strong>Row GPIO lines (GP0, GP1, GP2) connect on the right</strong> edge.
          </div>
        </div>

        <div className="matrix-master-schematic-container">
          <svg viewBox="0 0 820 575" className="matrix-master-svg">
            <defs>
              <pattern id="build-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="var(--border-color)" opacity="0.3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#build-grid)" />

            {/* Top Modules Container */}
            <rect x="20" y="16" width="780" height="92" rx="8" fill="var(--bg-panel)" stroke="var(--border-color)" strokeWidth="1.5" />

            {/* HW-040 Rotary Encoder Module (Top-Left in Backside View) */}
            <g className={`matrix-interactive-group ${activeSchematicFilter === 'gnd' ? 'active' : ''}`}>
              <rect x="36" y="24" width="220" height="56" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
              <circle cx="65" cy="52" r="16" fill="var(--bg-panel)" stroke="var(--accent)" strokeWidth="2" />
              <circle cx="65" cy="52" r="5" fill="var(--accent)" />
              <text x="96" y="42" fontSize="10.5" fontWeight="bold" fill="var(--text-main)">HW-040 Encoder Module</text>
              <text x="96" y="55" fontSize="8.5" fill="var(--text-muted)">CLK: GP7 • DT: GP8 • SW: GP9</text>
              <text x="96" y="67" fontSize="8" fill="var(--accent)">Top-Left Position (Backside)</text>
            </g>

            {/* Dual Status LEDs (Center) */}
            <g className={`matrix-interactive-group ${activeSchematicFilter === 'gnd' ? 'active' : ''}`}>
              <rect x="275" y="24" width="270" height="56" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
              <text x="287" y="42" fontSize="10.5" fontWeight="bold" fill="var(--text-main)">Dual ARGB Strip (WS2812B)</text>
              <text x="287" y="55" fontSize="8.5" fill="var(--text-muted)">Cut 2-LED segment • Self-Adhesive Tape</text>
              <text x="287" y="68" fontSize="8" fill="#10b981">5V Power • No capacitor needed</text>

              <circle cx="485" cy="52" r="13" fill="#38bdf8" opacity="0.25" stroke="#38bdf8" strokeWidth="2" />
              <text x="485" y="56" fontSize="8.5" fontWeight="bold" fill="#38bdf8" textAnchor="middle">OS</text>

              <circle cx="522" cy="52" r="13" fill="#ff3366" opacity="0.25" stroke="#ff3366" strokeWidth="2" />
              <text x="522" y="56" fontSize="8.5" fontWeight="bold" fill="#ff3366" textAnchor="middle">PRF</text>
            </g>

            {/* Mode Key (Top-Right in Backside View) */}
            <g className={`matrix-interactive-group ${activeSchematicFilter === 'gnd' ? 'active' : ''}`}>
              <rect x="565" y="24" width="215" height="56" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
              <rect x="575" y="32" width="20" height="20" rx="4" fill="#a855f7" opacity="0.2" />
              <text x="585" y="46" fontSize="10.5" fontWeight="bold" fill="#a855f7" textAnchor="middle">M</text>
              <text x="605" y="42" fontSize="10.5" fontWeight="bold" fill="var(--text-main)">Mode Key</text>
              <text x="605" y="55" fontSize="8.5" fill="var(--text-muted)">GP6 • Direct</text>
              <text x="605" y="67" fontSize="8" fill="#10b981">NO DIODE (Backside Right)</text>
            </g>

            {/* Shared Common Ground Rail */}
            <g className={`matrix-ground-rail ${activeSchematicFilter === 'gnd' ? 'active-rail' : ''}`}>
              <line x1="175" y1="86" x2="690" y2="86" stroke="#64748b" strokeWidth="2.5" strokeDasharray="4 4" />
              <circle cx="175" cy="86" r="3.5" fill="#64748b" />
              <circle cx="410" cy="86" r="3.5" fill="#64748b" />
              <circle cx="670" cy="86" r="3.5" fill="#64748b" />
              <text x="410" y="101" fontSize="9" fontWeight="bold" fill="#64748b" textAnchor="middle">
                SHARED COMMON GROUND (GND) BUS ──▶ TO RP2040 GND
              </text>
            </g>

            {/* LAYER 1: SWITCH HOUSINGS (Rendered FIRST at bottom layer so wires stay on top!) */}
            {SCHEMATIC_KEYS.map((k) => (
              <g key={`housing-${k.id}`} className="matrix-switch-housing">
                {/* Switch Housing Base */}
                <rect
                  x={k.x}
                  y={k.y}
                  width="84"
                  height="76"
                  rx="8"
                  fill="var(--bg-panel)"
                  stroke="var(--border-color)"
                  strokeWidth="1.5"
                />
                {/* Key Label Box */}
                <rect x={k.x + 8} y={k.y + 8} width="22" height="18" rx="4" fill="var(--bg-subtle)" />
                <text x={k.x + 19} y={k.y + 21} fontSize="10" fontWeight="bold" fill="var(--text-main)" textAnchor="middle">
                  K{k.keyNum}
                </text>
                <text x={k.x + 36} y={k.y + 20} fontSize="8" fill="var(--text-muted)">
                  R{k.r}, C{k.c}
                </text>

                {/* Center Stem Circle */}
                <circle cx={k.x + 42} cy={k.y + 42} r="8" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1" opacity="0.6" />
              </g>
            ))}

            {/* LAYER 2: ROWS (RED - Rendered on top of switch housings) */}
            <g className={`matrix-row-group ${activeSchematicFilter === 'rows' ? 'active-row' : ''}`}>
              {/* Continuous Horizontal Row Bus Lines (Running across switches from Key 1/4/7 straight to right badges) */}
              {SCHEMATIC_ROWS.map((r) => (
                <line
                  key={`row-line-${r.id}`}
                  x1="112"
                  y1={r.rowY}
                  x2="705"
                  y2={r.rowY}
                  stroke="#ef4444"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              ))}

              {/* Diodes & L-Bends on Each Switch */}
              {SCHEMATIC_KEYS.map((k) => (
                <g key={`diode-${k.id}`}>
                  {/* Higher Left Pin (Anode Solder Point) */}
                  <circle cx={k.x + 22} cy={k.y + 22} r="3" fill="#cbd5e1" stroke="#94a3b8" />
                  <circle cx={k.x + 22} cy={k.y + 22} r="2" fill="#10b981" />
                  <line x1={k.x + 22} y1={k.y + 22} x2={k.x + 22} y2={k.y + 28} stroke="#f59e0b" strokeWidth="2" />

                  {/* Vertical Diode Body (Pointing Straight Down) */}
                  <rect x={k.x + 18} y={k.y + 28} width="8" height="16" rx="2" fill="#f97316" stroke="#ea580c" strokeWidth="1" />
                  {/* Black Ring (Cathode) at Bottom */}
                  <rect x={k.x + 18} y={k.y + 39} width="8" height="4" fill="#020617" />

                  {/* Vertical Cathode wire to horizontal Row line */}
                  <line x1={k.x + 22} y1={k.y + 43} x2={k.x + 22} y2={k.rowY} stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                  {/* Solder Joint where L-Bend joins horizontal Row line */}
                  <circle cx={k.x + 22} cy={k.rowY} r="3.5" fill="#10b981" stroke="#059669" strokeWidth="1" />
                </g>
              ))}

              {/* Right Row Badges (GP0, GP1, GP2) */}
              {SCHEMATIC_ROWS.map((r) => (
                <g key={`row-badge-${r.id}`} className="matrix-row-label">
                  <rect x="705" y={r.badgeY} width="95" height="28" rx="4" fill="#ef4444" opacity="0.15" stroke="#ef4444" strokeWidth="1.5" />
                  <text x="752" y={r.badgeY + 18} fontSize="11" fontWeight="bold" fill="#ef4444" textAnchor="middle">{r.name}</text>
                </g>
              ))}
            </g>

            {/* LAYER 3: COLUMNS & WIRE JUMPERS (BLUE - Rendered IN FRONT of Rows with Semicircles Jumping Over Red Lines) */}
            <g className={`matrix-col-group ${activeSchematicFilter === 'cols' ? 'active-col' : ''}`}>
              {/* Lower Right Switch Pin Contacts (Connected into vertical column lines) */}
              {SCHEMATIC_KEYS.map((k) => (
                <g key={`col-pin-${k.id}`}>
                  <line x1={k.colX - 10} y1={k.y + 34} x2={k.colX} y2={k.y + 34} stroke="#0ea5e9" strokeWidth="2.5" />
                  <circle cx={k.colX} cy={k.y + 34} r="4.5" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1" />
                  <circle cx={k.colX} cy={k.y + 34} r="3" fill="#0ea5e9" stroke="#0284c7" strokeWidth="1" />
                </g>
              ))}

              {/* Background air-gap masks for half-circle wire jumpers over Row 0 and Row 1 */}
              {SCHEMATIC_COLS.map((c) =>
                SCHEMATIC_ROWS.filter((r) => r.id !== 'r2').map((r) => (
                  <path
                    key={`jump-mask-${c.id}-${r.id}`}
                    d={`M ${c.colX} ${r.rowY - 7} A 7 7 0 0 1 ${c.colX} ${r.rowY + 7}`}
                    fill="none"
                    stroke="var(--bg-panel)"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                  />
                ))
              )}

              {/* Vertical Column Bus Lines with Half-Circle Jumper Arcs (Jumping OVER Row 0 & Row 1, Stopping at Row 2 Pin) */}
              {SCHEMATIC_COLS.map((c) => {
                const colPath = `
                  M ${c.colX} 142
                  L ${c.colX} ${222 - 7}
                  A 7 7 0 0 1 ${c.colX} ${222 + 7}
                  L ${c.colX} ${342 - 7}
                  A 7 7 0 0 1 ${c.colX} ${342 + 7}
                  L ${c.colX} 442
                `;
                return (
                  <g key={`col-wire-${c.id}`}>
                    <path
                      d={colPath}
                      fill="none"
                      stroke="#0ea5e9"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}

              {/* Top Column Badges (GP3, GP4, GP5) */}
              {SCHEMATIC_COLS.map((c) => (
                <g key={`col-badge-${c.id}`} className="matrix-col-label">
                  <rect x={c.badgeX} y="116" width="90" height="26" rx="4" fill="#0ea5e9" opacity="0.15" stroke="#0ea5e9" strokeWidth="1.5" />
                  <text x={c.colX} y="133" fontSize="11" fontWeight="bold" fill="#0ea5e9" textAnchor="middle">{c.name}</text>
                </g>
              ))}

              {/* Backside View Indicator Pill */}
              <g className="matrix-orientation-badge">
                <rect x="635" y="116" width="165" height="26" rx="4" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.2" />
                <text x="717" y="133" fontSize="9.5" fontWeight="bold" fill="var(--accent)" textAnchor="middle">
                  BACKSIDE VIEW (FLIPPED)
                </text>
              </g>
            </g>

            {/* Bottom Backside Soldering Legend Bar (Generous Gap Below Row 2) */}
            <g className="matrix-schematic-footer">
              <rect x="20" y="510" width="780" height="46" rx="6" fill="var(--bg-panel)" stroke="var(--border-color)" strokeWidth="1.2" />
              <circle cx="34" cy="527" r="3.5" fill="#38bdf8" />
              <text x="44" y="530" fontSize="9.5" fontWeight="bold" fill="var(--accent)">
                BACKSIDE SOLDERING PERSPECTIVE (FLIPPED ON WORKBENCH)
              </text>
              <text x="44" y="546" fontSize="9" fill="var(--text-muted)">
                Columns: <tspan fill="#0ea5e9" fontWeight="bold">Col 2 (GP5) on Left</tspan> ◀── <tspan fill="#0ea5e9" fontWeight="bold">Col 1 (GP4) Center</tspan> ──▶ <tspan fill="#0ea5e9" fontWeight="bold">Col 0 (GP3) on Right</tspan> &nbsp;•&nbsp; Rows: <tspan fill="#ef4444" fontWeight="bold">Row 0 (GP0), Row 1 (GP1), Row 2 (GP2)</tspan> exit on Right
              </text>
            </g>
          </svg>
        </div>
      </section>

      {/* SECTION 6: ELECTRICAL PINOUT TABLE */}
      <section className="build-guide-section" id="pinout">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">Part 6</div>
            <h3 className="build-section-title">Complete RP2040-Zero Electrical Pinout Table</h3>
            <p className="build-section-desc">
              Reference pinout mapping between microcontroller edge pads and keypad hardware modules.
            </p>
          </div>
        </div>

        <div className="build-pinout-card">
          <div className="build-pinout-header">
            <div className="build-pinout-stat">
              <span className="build-pinout-count">{PINOUT_DATA.length}</span>
              <span className="build-pinout-label">RP2040-Zero Microcontroller Edge Pins</span>
            </div>
            <div className="build-pinout-legend">
              <span className="legend-chip red"><span className="dot" /> Rows (GP0–GP2)</span>
              <span className="legend-chip blue"><span className="dot" /> Columns (GP3–GP5)</span>
              <span className="legend-chip purple"><span className="dot" /> Mode Key (GP6)</span>
              <span className="legend-chip amber"><span className="dot" /> Encoder (GP7–GP9)</span>
              <span className="legend-chip emerald"><span className="dot" /> LEDs (GP10)</span>
              <span className="legend-chip slate"><span className="dot" /> Power &amp; GND</span>
            </div>
          </div>

          <div className="build-pinout-table-wrapper">
            <table className="build-pinout-table">
              <thead>
                <tr>
                  <th>RP2040 Pin</th>
                  <th>Signal Function</th>
                  <th>Target Component</th>
                  <th>Wiring &amp; Connection Details</th>
                  <th>Electrical Mode</th>
                </tr>
              </thead>
              <tbody>
                {PINOUT_DATA.map((row) => (
                  <tr key={row.pin}>
                    <td>
                      <span className={`pin-badge ${row.groupColor}`}>
                        {row.pin}
                      </span>
                    </td>
                    <td>
                      <span className="pin-signal-name">{row.signal}</span>
                    </td>
                    <td>
                      <span className="pin-target-name">{row.target}</span>
                    </td>
                    <td>
                      <span className="pin-details-desc">{row.details}</span>
                    </td>
                    <td>
                      <span className="pin-mode-tag">{row.mode}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* HIGH RESOLUTION PHOTO LIGHTBOX MODAL */}
      {selectedPhoto && (
        <div className="build-lightbox-overlay" onClick={() => setSelectedPhoto(null)}>
          <div className="build-lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="build-lightbox-close-btn"
              onClick={() => setSelectedPhoto(null)}
              title="Close photo inspection"
            >
              <X size={20} />
            </button>

            <div className="build-lightbox-body">
              <div className="build-lightbox-img-wrap">
                <img
                  src={selectedPhoto.src}
                  alt={selectedPhoto.title}
                  className="build-lightbox-image"
                />
              </div>

              <div className="build-lightbox-details">
                <h3>{selectedPhoto.title}</h3>
                <p className="build-lightbox-spec">{selectedPhoto.subtitle}</p>

                <div className="build-lightbox-notes">
                  <h4>Assembly Notes:</h4>
                  <ul>
                    {selectedPhoto.details.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BuildGuideView;
