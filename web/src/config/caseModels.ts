export interface PartDefinition {
  id: string;
  name: string;
  file: string;
  colorType: 'case' | 'diffuser' | 'knob' | 'accent';
  // Exploded translation vector relative to assembly [dx, dy, dz] in CAD space
  explodeDir: [number, number, number];
  // Optional baseline offset if needed [x, y, z]
  baseOffset: [number, number, number];
  description: string;
}

export const STANDARD_STLS = [
  {
    id: 'base',
    name: 'Base Enclosure',
    file: '/models/3x3/base.stl',
    filename: '3x3-mini-base.stl',
    size: '~224 KB',
    description: 'Bottom tray housing RP2040-Zero, USB-C cutout, and matrix wiring cavity.',
  },
  {
    id: 'cover',
    name: 'Top Faceplate',
    file: '/models/3x3/cover.stl',
    filename: '3x3-mini-cover.stl',
    size: '~78 KB',
    description: 'Switch plate with 10 MX cutouts (9 matrix + 1 Mode key) and rectangular LED window.',
  },
  {
    id: 'side',
    name: 'Side Rails',
    file: '/models/3x3/side.stl',
    filename: '3x3-mini-side.stl',
    size: '~46 KB',
    description: 'Perimeter protective bumper and ergonomic desk accent rail.',
  },
  {
    id: 'led',
    name: 'LED Diffuser Window',
    file: '/models/3x3/led.stl',
    filename: '3x3-mini-led-diffuser.stl',
    size: '~1.4 KB',
    description: 'Optical light cover window. Must be printed in white translucent / clear natural filament.',
  },
  {
    id: 'knob',
    name: 'Rotary Encoder Knob',
    file: '/models/3x3/knob.stl',
    filename: '3x3-mini-knob.stl',
    size: '~157 KB',
    description: 'Fluted rotary knob designed for the M2-mounted HW-040 / EC11 encoder D-shaft.',
  },
  {
    id: 'keycap',
    name: '1U MX Keycap',
    file: '/models/3x3/keycap.stl',
    filename: '3x3-mini-keycap.stl',
    size: '~158 KB',
    description: 'Flat-top 1U MX-stem keycap (18.3 × 18.3 × 9.3 mm; print 10× per macro pad).',
  },
];

export const ALL_DOWNLOADABLE_STLS = [...STANDARD_STLS];

export const CASE_PARTS: PartDefinition[] = [
  {
    id: 'base',
    name: 'Base Enclosure',
    file: '/models/3x3/base.stl',
    colorType: 'case',
    explodeDir: [0, 0, 24],
    baseOffset: [0, 0, 0],
    description: 'Bottom tray housing the RP2040-Zero, USB-C port cutout, and switch diode matrix.',
  },
  {
    id: 'side',
    name: 'Side Rails',
    file: '/models/3x3/side.stl',
    colorType: 'accent',
    explodeDir: [0, 0, 10],
    baseOffset: [0, 0, 0],
    description: 'Protective perimeter frame and ergonomic desktop accent rail.',
  },
  {
    id: 'cover',
    name: 'Top Faceplate',
    file: '/models/3x3/cover.stl',
    colorType: 'case',
    explodeDir: [0, 0, -24],
    baseOffset: [0, 0, 0],
    description: 'Switch mounting plate with cutouts for 10 mechanical switches (9 in matrix + 1 Mode key) and dual LED window.',
  },
  {
    id: 'led',
    name: 'LED Diffuser Window',
    file: '/models/3x3/led.stl',
    colorType: 'diffuser',
    explodeDir: [0, 0, -42],
    baseOffset: [0, 0, 0],
    description: 'Translucent light-pipe cover that presses into the faceplate window for dual status LEDs.',
  },
  {
    id: 'knob',
    name: 'Rotary Encoder Knob',
    file: '/models/3x3/knob.stl',
    colorType: 'knob',
    explodeDir: [0, 0, -58],
    baseOffset: [0, 0, 0],
    description: 'Fluted rotary knob for the EC11 / HW-040 encoder module.',
  },
];
