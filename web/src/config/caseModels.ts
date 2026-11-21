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
];

export const KNOB_VARIANTS = [
  {
    id: 'knob-long',
    tag: 'Variant A • 16mm',
    subTitle: 'External Hex Nut Bushing Mount',
    name: 'Knob Long (External Nut Bushing)',
    file: '/models/3x3/knob-long.stl',
    filename: '3x3-mini-knob-long.stl',
    size: '~143 KB',
    btnLabel: 'Download Long Knob (16mm)',
    description: 'Designed for standard EC11 breakout boards tightened with an external hex nut & washer from the outside of the faceplate. Features a recessed underside cavity that clears the 11mm hex nut.',
  },
  {
    id: 'knob-short',
    tag: 'Variant B • 13mm',
    subTitle: 'Internal M2 Heat-Set Mount',
    name: 'Knob Short (M2 Internal Heat-Set)',
    file: '/models/3x3/knob.stl',
    filename: '3x3-mini-knob-short.stl',
    size: '~140 KB',
    btnLabel: 'Download Short Knob (13mm)',
    description: 'Designed for the default kit setup where the HW-040 encoder PCB is screwed internally from the underside into 2× M2 brass heat-set inserts (no outer hex nut). Sits low-profile and flush against the plate.',
  },
];

export const ALL_DOWNLOADABLE_STLS = [
  ...STANDARD_STLS,
  ...KNOB_VARIANTS,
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
