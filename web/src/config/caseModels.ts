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

export const ALL_DOWNLOADABLE_STLS = [
  {
    id: 'base',
    name: 'Base Enclosure',
    file: '/models/3x3/base.stl',
    filename: '3x3-mini-base.stl',
    size: '~193 KB',
    description: 'Bottom tray housing RP2040-Zero, USB-C cutout, and matrix wiring cavity.',
  },
  {
    id: 'cover',
    name: 'Top Faceplate',
    file: '/models/3x3/cover.stl',
    filename: '3x3-mini-cover.stl',
    size: '~75 KB',
    description: 'Switch plate with 10 MX cutouts (9 matrix + 1 Mode key) and rectangular LED window.',
  },
  {
    id: 'side',
    name: 'Side Rails',
    file: '/models/3x3/side.stl',
    filename: '3x3-mini-side.stl',
    size: '~42 KB',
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
    id: 'knob-long',
    name: 'Knob Long (External Nut Bushing Module)',
    file: '/models/3x3/knob-long.stl',
    filename: '3x3-mini-knob-long.stl',
    size: '~143 KB',
    description: '16mm tall fluted knob for EC11 modules secured with an external hex nut.',
  },
  {
    id: 'knob-short',
    name: 'Knob Short (M2 Internal Heat-Set Module)',
    file: '/models/3x3/knob.stl',
    filename: '3x3-mini-knob-short.stl',
    size: '~140 KB',
    description: '13mm compact knob for EC11 modules screwed internally using M2 heat-set brass inserts.',
  },
];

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
    id: 'knob-long',
    name: 'Knob Long (Nut Module)',
    file: '/models/3x3/knob-long.stl',
    colorType: 'knob',
    explodeDir: [0, 0, -58],
    baseOffset: [0, 0, 0],
    description: '16mm tall fluted rotary knob for EC11 modules with external nut bushing.',
  },
  {
    id: 'knob-short',
    name: 'Knob Short (M2 Module)',
    file: '/models/3x3/knob.stl',
    colorType: 'knob',
    explodeDir: [0, 0, -58],
    baseOffset: [0, 0, 0],
    description: '13mm compact rotary knob for EC11 modules mounted with M2 internal heat-set inserts.',
  },
];
