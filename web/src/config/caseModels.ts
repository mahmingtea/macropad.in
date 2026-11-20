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
    name: 'Knob Long',
    file: '/models/3x3/knob-long.stl',
    colorType: 'knob',
    explodeDir: [0, 0, -58],
    baseOffset: [0, 0, 0],
    description: 'Fluted rotary encoder knob for the EC11 shaft with raised grip profile.',
  },
];
