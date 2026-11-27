export type SubsystemId =
  | 'display_panel'
  | 'display_lid'
  | 'top_deck'
  | 'thermal_system'
  | 'motherboard'
  | 'battery_pack'
  | 'speakers'
  | 'hinge_assembly'
  | 'bottom_chassis'
  | 'fasteners';

export type FinishId = 'wedgewood' | 'olive' | 'obsidian';

export type CameraPresetId = 'hero' | 'pcb' | 'thermal' | 'profile' | 'display';

export interface SubsystemSpec {
  id: SubsystemId;
  index: string;
  name: string;
  category: string;
  summary: string;
  specs: { label: string; value: string }[];
  focusOffset: [number, number, number];
}

export interface FinishOption {
  id: FinishId;
  name: string;
  pantoneLabel: string;
  chassisHex: string;
  accentHex: string;
  hingeHex: string;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  recommendedExplode?: number;
}

export const FINISH_OPTIONS: FinishOption[] = [
  {
    id: 'wedgewood',
    name: 'Wedgewood Blue',
    pantoneLabel: 'Pantone Curated Blue',
    chassisHex: '#6f82cf',
    accentHex: '#8798e0',
    hingeHex: '#596ab4',
  },
  {
    id: 'olive',
    name: 'Bronze Olive',
    pantoneLabel: 'Pantone Bronze Green',
    chassisHex: '#636851',
    accentHex: '#7b8067',
    hingeHex: '#4f5340',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Slate',
    pantoneLabel: 'Anodized Graphite',
    chassisHex: '#2f3542',
    accentHex: '#475063',
    hingeHex: '#242934',
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'hero',
    label: 'Hero 3/4',
    position: [3.35, 2.55, 4.15],
    target: [0, 1.1, -0.15],
  },
  {
    id: 'pcb',
    label: 'Logic Board',
    position: [0.45, 2.65, 1.95],
    target: [0, 1.05, -0.32],
    recommendedExplode: 0.85,
  },
  {
    id: 'thermal',
    label: 'Thermal Array',
    position: [-2.15, 2.35, 1.75],
    target: [0, 1.38, -0.36],
    recommendedExplode: 0.9,
  },
  {
    id: 'profile',
    label: 'Side Stack',
    position: [4.35, 1.45, 0.25],
    target: [0, 1.15, -0.1],
    recommendedExplode: 1.0,
  },
  {
    id: 'display',
    label: 'OLED Assembly',
    position: [1.65, 2.75, 2.85],
    target: [0, 2.05, -0.85],
    recommendedExplode: 0.75,
  },
];

export const SUBSYSTEM_SPECS: Record<SubsystemId, SubsystemSpec> = {
  display_panel: {
    id: 'display_panel',
    index: '01',
    name: '2.8K OLED Display Stack',
    category: 'Optoelectronics',
    summary:
      '14-inch 120Hz OLED active-matrix panel laminated to ultra-thin cover glass with integrated 1080p IR camera module.',
    specs: [
      { label: 'Resolution', value: '2880 × 1800 (16:10)' },
      { label: 'Color Gamut', value: '100% DCI-P3 · Pantone' },
      { label: 'Peak Luminance', value: '500 nits HDR' },
      { label: 'Refresh Rate', value: '120 Hz Adaptive' },
    ],
    focusOffset: [0, 2.05, -0.85],
  },
  display_lid: {
    id: 'display_lid',
    index: '02',
    name: 'CNC Aluminum A-Cover',
    category: 'Structural Enclosure',
    summary:
      'Bead-blasted 6000-series anodized aluminum rear display housing featuring recessed emblem inlay and RF antenna window.',
    specs: [
      { label: 'Alloy', value: 'Anodized 6063-T6 Al' },
      { label: 'Wall Gauge', value: '1.15 mm Precision Milled' },
      { label: 'Surface', value: '180-Grit Micro-Blast' },
      { label: 'Stiffness', value: 'Internal Rib Matrix' },
    ],
    focusOffset: [0, 2.15, -1.25],
  },
  top_deck: {
    id: 'top_deck',
    index: '03',
    name: 'Keyboard & Haptic C-Deck',
    category: 'Human Interface',
    summary:
      'Unibody palm-rest deck housing a 78-key backlit scissor-switch keyboard, dual top-firing grilles, and glass precision trackpad.',
    specs: [
      { label: 'Key Travel', value: '1.5 mm Scissor Switch' },
      { label: 'Trackpad', value: '120 × 76 mm AG Glass' },
      { label: 'Backlight', value: '3-Stage Adaptive LED' },
      { label: 'Deck', value: 'Seamless Unibody Al' },
    ],
    focusOffset: [0, 1.75, 0.05],
  },
  thermal_system: {
    id: 'thermal_system',
    index: '04',
    name: 'Dual-Fan Heatpipe Array',
    category: 'Thermal Management',
    summary:
      'Twin sintered copper heatpipes bonded to a CNC cold-plate, exhausting heat through dual 67-blade liquid-crystal polymer blowers.',
    specs: [
      { label: 'Heatpipes', value: '2 × Ø6 mm Sintered Cu' },
      { label: 'Blowers', value: 'Dual 12V LCP Impellers' },
      { label: 'Sustained TDP', value: '45 W Thermal Envelope' },
      { label: 'Fin Density', value: '0.18 mm Cu Skived Fins' },
    ],
    focusOffset: [0, 1.38, -0.4],
  },
  motherboard: {
    id: 'motherboard',
    index: '05',
    name: 'Intel Core Logic Board',
    category: 'Compute & Memory',
    summary:
      '10-layer high-density interconnect PCB integrating Intel Core Ultra silicon, soldered LPDDR5X memory, PCIe 4.0 NVMe SSD, and Thunderbolt 4 I/O.',
    specs: [
      { label: 'Processor', value: 'Intel Core Ultra Series' },
      { label: 'Memory', value: '16/32 GB LPDDR5X-7467' },
      { label: 'Storage', value: '1 TB M.2 2280 NVMe' },
      { label: 'Wireless', value: 'Wi-Fi 7 + BT 5.4' },
    ],
    focusOffset: [0, 1.05, -0.38],
  },
  battery_pack: {
    id: 'battery_pack',
    index: '06',
    name: '60Wh Li-Polymer Battery',
    category: 'Power Delivery',
    summary:
      '4-cell stepped high-density lithium-polymer pack with multi-point NTC thermistors and 65W USB-C rapid-charge BMS.',
    specs: [
      { label: 'Capacity', value: '60 Wh (3876 mAh)' },
      { label: 'Voltage', value: '15.48 V 4S1P Array' },
      { label: 'Fast Charge', value: '65 W USB-C PD 3.0' },
      { label: 'Protection', value: '8-Channel Smart BMS' },
    ],
    focusOffset: [0, 0.78, 0.45],
  },
  speakers: {
    id: 'speakers',
    index: '07',
    name: 'Dolby Atmos Stereo Chambers',
    category: 'Acoustics',
    summary:
      'Matched left and right ported resonance chambers with neodymium drivers tuned for spatial vocal clarity and low-end extension.',
    specs: [
      { label: 'Drivers', value: '2 × 2 W Full-Range' },
      { label: 'Tuning', value: 'Dolby Atmos Spatial' },
      { label: 'Isolation', value: 'Silicone Gasket Mount' },
      { label: 'Impedance', value: '4 Ω Neodymium Coil' },
    ],
    focusOffset: [0, 0.75, 0.2],
  },
  hinge_assembly: {
    id: 'hinge_assembly',
    index: '08',
    name: 'Zero-Gap Torque Hinge',
    category: 'Kinematics',
    summary:
      'Dual-cam friction clutch hinge calibrated for single-finger opening while routing shielded eDP 1.4 display and antenna coaxial lines.',
    specs: [
      { label: 'Cycle Life', value: '30,000+ Open/Close' },
      { label: 'Torque', value: 'Single-Finger Lift' },
      { label: 'Max Tilt', value: '145° Ergonomic Sweep' },
      { label: 'Harness', value: 'Shielded eDP + Dual RF' },
    ],
    focusOffset: [0, 1.45, -1.05],
  },
  bottom_chassis: {
    id: 'bottom_chassis',
    index: '09',
    name: 'Unibody Lower Tub (D-Cover)',
    category: 'Structural Enclosure',
    summary:
      'CNC-milled aluminum base shell with slotted intake louvers, anodized port cutouts, and recessed elastomer grip feet.',
    specs: [
      { label: 'Material', value: 'CNC Anodized Aluminum' },
      { label: 'Intake', value: 'Micro-Slotted Vent Grid' },
      { label: 'I/O Cutouts', value: '2× USB-C, HDMI, 3.5mm' },
      { label: 'Profile', value: '16.9 mm Total Stack' },
    ],
    focusOffset: [0, 0.42, 0],
  },
  fasteners: {
    id: 'fasteners',
    index: '10',
    name: 'T5 Torx Perimeter Screws',
    category: 'Mechanical Hardware',
    summary:
      '10 captive stainless-steel M2×3.5 mm Torx T5 fasteners with thread-locking nylon patches securing the D-Cover to internal standoffs.',
    specs: [
      { label: 'Thread', value: 'M2 × 0.4 mm Metric' },
      { label: 'Drive', value: 'Torx T5 Security' },
      { label: 'Finish', value: 'Black Oxide Passivated' },
      { label: 'Count', value: '10 Captive Fasteners' },
    ],
    focusOffset: [0, 0.15, 0],
  },
};

export const ORDERED_SUBSYSTEMS: SubsystemSpec[] = [
  SUBSYSTEM_SPECS.display_panel,
  SUBSYSTEM_SPECS.display_lid,
  SUBSYSTEM_SPECS.top_deck,
  SUBSYSTEM_SPECS.thermal_system,
  SUBSYSTEM_SPECS.motherboard,
  SUBSYSTEM_SPECS.battery_pack,
  SUBSYSTEM_SPECS.speakers,
  SUBSYSTEM_SPECS.hinge_assembly,
  SUBSYSTEM_SPECS.bottom_chassis,
  SUBSYSTEM_SPECS.fasteners,
];
