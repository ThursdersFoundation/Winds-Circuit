import {
  solveCircuit,
  type CircuitAnalysisResult,
  type CircuitComponent,
} from './circuitSolver';

export type UniverseCategory =
  | 'Passives'
  | 'Semiconductors'
  | 'Microcontrollers'
  | 'PCB Components'
  | 'Sensors & IoT'
  | 'Electrical & Power'
  | 'Prototyping';

export type WireColorKey = 'red' | 'black' | 'yellow' | 'blue' | 'green';

export interface WireColorSpec {
  key: WireColorKey;
  label: string;
  meaning: string;
  hex: string;
}

export const WIRE_COLORS: Record<WireColorKey, WireColorSpec> = {
  red: { key: 'red', label: 'Red (+ Power)', meaning: 'VCC / +5V / +3.3V / +12V', hex: '#ef4444' },
  black: { key: 'black', label: 'Black (Ground)', meaning: 'GND / 0V Reference', hex: '#1e293b' },
  yellow: { key: 'yellow', label: 'Yellow (Signal)', meaning: 'PWM / Analog / Trigger', hex: '#eab308' },
  blue: { key: 'blue', label: 'Blue (Digital Comm)', meaning: 'GPIO / UART / I2C / SPI', hex: '#3b82f6' },
  green: { key: 'green', label: 'Green (Data/Custom)', meaning: 'Sensor Data / Feedback', hex: '#22c55e' },
};

export type LabEnvironmentThemeId =
  | 'electronics_lab'
  | 'pcb_lab'
  | 'arduino_lab'
  | 'iot_lab'
  | 'industrial_lab'
  | 'electrical_workshop';

export interface LabEnvironmentTheme {
  id: LabEnvironmentThemeId;
  name: string;
  subtitle: string;
  bgDarkHex: number;
  bgLightHex: number;
  benchColorHex: number;
  gridPrimaryHex: number;
  gridSecondaryHex: number;
  accentHex: string;
}

export const LAB_ENVIRONMENT_THEMES: LabEnvironmentTheme[] = [
  {
    id: 'electronics_lab',
    name: 'Electronics Laboratory',
    subtitle: 'Anti-static ESD mat with precision millimeter reference grid',
    bgDarkHex: 0x090d16,
    bgLightHex: 0xeaf0f7,
    benchColorHex: 0x162235,
    gridPrimaryHex: 0x2563eb,
    gridSecondaryHex: 0x1e293b,
    accentHex: '#38bdf8',
  },
  {
    id: 'pcb_lab',
    name: 'PCB Engineering Lab',
    subtitle: 'Cleanroom inspection table with solder-mask contrast lighting',
    bgDarkHex: 0x071310,
    bgLightHex: 0xe8f3ef,
    benchColorHex: 0x112b22,
    gridPrimaryHex: 0x10b981,
    gridSecondaryHex: 0x153a2e,
    accentHex: '#10b981',
  },
  {
    id: 'arduino_lab',
    name: 'Arduino Development Lab',
    subtitle: 'Maker bench calibrated for ATmega & shield prototyping',
    bgDarkHex: 0x081319,
    bgLightHex: 0xe6f4f6,
    benchColorHex: 0x122b36,
    gridPrimaryHex: 0x06b6d4,
    gridSecondaryHex: 0x163c48,
    accentHex: '#06b6d4',
  },
  {
    id: 'iot_lab',
    name: 'IoT Laboratory',
    subtitle: 'RF & telemetry bench for ESP32, wireless nodes, and MQTT sensors',
    bgDarkHex: 0x0c0b18,
    bgLightHex: 0xefedf8,
    benchColorHex: 0x1a1830,
    gridPrimaryHex: 0x6366f1,
    gridSecondaryHex: 0x282545,
    accentHex: '#818cf8',
  },
  {
    id: 'industrial_lab',
    name: 'Industrial Automation Lab',
    subtitle: 'DIN-rail & relay enclosure workbench for PLC and high-load testing',
    bgDarkHex: 0x111317,
    bgLightHex: 0xedeff2,
    benchColorHex: 0x23262e,
    gridPrimaryHex: 0xf59e0b,
    gridSecondaryHex: 0x323640,
    accentHex: '#f59e0b',
  },
  {
    id: 'electrical_workshop',
    name: 'Electrical Engineering Workshop',
    subtitle: 'Insulated high-voltage test bench with neutral studio contrast',
    bgDarkHex: 0x0e1116,
    bgLightHex: 0xf1f4f8,
    benchColorHex: 0x1f242d,
    gridPrimaryHex: 0x3b82f6,
    gridSecondaryHex: 0x2c323f,
    accentHex: '#60a5fa',
  },
];

export type PinElectricalRole = 'power' | 'ground' | 'signal' | 'passive' | 'io';

export interface ComponentPinDef {
  id: string;
  label: string;
  role: PinElectricalRole;
  /** Local 3D offset relative to component root [x, y, z] in world units */
  localPos: [number, number, number];
}

export type ComponentElectricalKind =
  | 'resistor'
  | 'capacitor'
  | 'inductor'
  | 'diode'
  | 'led'
  | 'voltage_source'
  | 'current_source'
  | 'switch'
  | 'button'
  | 'potentiometer'
  | 'mcu'
  | 'sensor'
  | 'motor'
  | 'servo'
  | 'relay'
  | 'regulator'
  | 'transistor'
  | 'ic'
  | 'pcb_carrier'
  | 'breadboard'
  | 'passive_support';

export interface UniverseComponentSpec {
  typeId: string;
  name: string;
  shortName: string;
  category: UniverseCategory;
  electricalKind: ComponentElectricalKind;
  packageName: string;
  dimensionsMm: [number, number, number];
  defaultColor: string;
  defaultValue: number;
  unit: string;
  voltageRating: string;
  description: string;
  pins: ComponentPinDef[];
}

export interface PlacedComponent3D {
  instanceId: string;
  typeId: string;
  label: string;
  position: [number, number, number];
  rotationYDeg: number;
  scale: number;
  props: {
    value: number;
    color?: string;
    closed?: boolean; // for switches/buttons
    wiper?: number; // 0..1 for potentiometer/trimmer
    frequencyHz?: number;
    ledForwardV?: number;
    servoAngleDeg?: number;
  };
}

export interface WireConnection3D {
  id: string;
  fromInstanceId: string;
  fromPinId: string;
  toInstanceId: string;
  toPinId: string;
  color: WireColorKey;
}

export interface WorkspaceState3D {
  name: string;
  environment: LabEnvironmentThemeId;
  snapToGrid: boolean;
  gridStep: number;
  components: PlacedComponent3D[];
  wires: WireConnection3D[];
  arduinoCode: string;
  notes: string;
}

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  componentIds?: string[];
}

export interface SchematicSymbol {
  instanceId: string;
  label: string;
  shortName: string;
  electricalKind: ComponentElectricalKind;
  x: number;
  y: number;
  width: number;
  height: number;
  valueLabel: string;
  pins: Array<{
    pinId: string;
    label: string;
    x: number;
    y: number;
    role: PinElectricalRole;
  }>;
}

export interface SchematicWire {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  hex: string;
  label: string;
}

export interface UniverseSimulationResult {
  valid: boolean;
  issues: ValidationIssue[];
  netMap: Record<string, string>; // "instanceId:pinId" -> NetName
  analysis: CircuitAnalysisResult;
  ledGlow: Record<string, number>; // 0..1
  motorRpm: Record<string, number>;
  servoAngle: Record<string, number>;
  relayEnergized: Record<string, boolean>;
  schematicSymbols: SchematicSymbol[];
  schematicWires: SchematicWire[];
  multimeter: {
    busVoltageV: number;
    totalCurrentMa: number;
    equivalentResistanceOhms: number | null;
    totalPowerMw: number;
  };
}

const TWO_PIN_AXIAL: ComponentPinDef[] = [
  { id: 'p1', label: 'Lead 1', role: 'passive', localPos: [-0.95, 0.08, 0] },
  { id: 'p2', label: 'Lead 2', role: 'passive', localPos: [0.95, 0.08, 0] },
];

const TWO_PIN_RADIAL: ComponentPinDef[] = [
  { id: 'pos', label: '+ / Anode', role: 'passive', localPos: [-0.22, 0.08, 0] },
  { id: 'neg', label: '- / Cathode', role: 'passive', localPos: [0.22, 0.08, 0] },
];

const THREE_PIN_TRANSISTOR: ComponentPinDef[] = [
  { id: 'p1', label: 'Pin 1 (B/G/IN)', role: 'signal', localPos: [-0.28, 0.08, 0] },
  { id: 'p2', label: 'Pin 2 (C/D/GND)', role: 'passive', localPos: [0, 0.08, 0] },
  { id: 'p3', label: 'Pin 3 (E/S/OUT)', role: 'passive', localPos: [0.28, 0.08, 0] },
];

const FOUR_PIN_SENSOR: ComponentPinDef[] = [
  { id: 'vcc', label: 'VCC', role: 'power', localPos: [-0.45, 0.14, 0.55] },
  { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.15, 0.14, 0.55] },
  { id: 'sda', label: 'DATA/SDA', role: 'signal', localPos: [0.15, 0.14, 0.55] },
  { id: 'scl', label: 'CLK/SCL', role: 'io', localPos: [0.45, 0.14, 0.55] },
];

export const UNIVERSE_CATALOG: UniverseComponentSpec[] = [
  // ================= A. PASSIVE COMPONENTS =================
  {
    typeId: 'resistor_axial',
    name: 'Axial Carbon/Metal Film Resistor',
    shortName: 'Resistor',
    category: 'Passives',
    electricalKind: 'resistor',
    packageName: '0.25W Axial THT',
    dimensionsMm: [19, 3.2, 3.2],
    defaultColor: '#d2b48c',
    defaultValue: 220,
    unit: 'Ω',
    voltageRating: '250V · 0.25W',
    description: 'Precision color-banded axial resistor for current limiting and voltage division.',
    pins: TWO_PIN_AXIAL,
  },
  {
    typeId: 'cap_ceramic',
    name: 'Ceramic Disc Capacitor',
    shortName: 'Ceramic Cap',
    category: 'Passives',
    electricalKind: 'capacitor',
    packageName: 'Radial Disc 5mm',
    dimensionsMm: [6, 8, 3],
    defaultColor: '#d97706',
    defaultValue: 100e-9,
    unit: 'F',
    voltageRating: '50V DC',
    description: 'Non-polarized high-frequency decoupling ceramic disc capacitor (100 nF default).',
    pins: TWO_PIN_RADIAL,
  },
  {
    typeId: 'cap_electrolytic',
    name: 'Aluminum Electrolytic Capacitor',
    shortName: 'Elec Cap',
    category: 'Passives',
    electricalKind: 'capacitor',
    packageName: 'Radial Can 8x11mm',
    dimensionsMm: [8, 12, 8],
    defaultColor: '#1e3a8a',
    defaultValue: 470e-6,
    unit: 'F',
    voltageRating: '25V DC Polarized',
    description: 'High-capacitance polarized cylindrical reservoir capacitor with cathode stripe.',
    pins: [
      { id: 'pos', label: '+ Anode', role: 'power', localPos: [-0.2, 0.08, 0] },
      { id: 'neg', label: '- Cathode', role: 'ground', localPos: [0.2, 0.08, 0] },
    ],
  },
  {
    typeId: 'cap_tantalum',
    name: 'Tantalum Bead Capacitor',
    shortName: 'Tantalum Cap',
    category: 'Passives',
    electricalKind: 'capacitor',
    packageName: 'Dipped Radial',
    dimensionsMm: [5, 7, 4],
    defaultColor: '#eab308',
    defaultValue: 10e-6,
    unit: 'F',
    voltageRating: '16V DC',
    description: 'Compact low-ESR tantalum capacitor for precision power rail stabilization.',
    pins: TWO_PIN_RADIAL,
  },
  {
    typeId: 'inductor_toroid',
    name: 'Toroidal Copper-Wound Inductor',
    shortName: 'Inductor',
    category: 'Passives',
    electricalKind: 'inductor',
    packageName: 'Toroid T50',
    dimensionsMm: [14, 13, 8],
    defaultColor: '#b45309',
    defaultValue: 10e-3,
    unit: 'H',
    voltageRating: '2.5A Max',
    description: 'Ferrite-core toroidal inductor with enameled copper windings for buck/LC stages.',
    pins: [
      { id: 'p1', label: 'Coil A', role: 'passive', localPos: [-0.5, 0.08, 0.3] },
      { id: 'p2', label: 'Coil B', role: 'passive', localPos: [0.5, 0.08, 0.3] },
    ],
  },
  {
    typeId: 'transformer',
    name: 'Step-Down Isolation Transformer',
    shortName: 'Transformer',
    category: 'Passives',
    electricalKind: 'inductor',
    packageName: 'EI-35 Bobbin',
    dimensionsMm: [32, 26, 28],
    defaultColor: '#475569',
    defaultValue: 0.2,
    unit: 'H',
    voltageRating: '120V/240V -> 12V AC',
    description: 'Laminated steel core power transformer with primary and secondary terminal lugs.',
    pins: [
      { id: 'pri1', label: 'PRI 1', role: 'power', localPos: [-1.1, 0.12, -0.5] },
      { id: 'pri2', label: 'PRI 2', role: 'ground', localPos: [-1.1, 0.12, 0.5] },
      { id: 'sec1', label: 'SEC 1', role: 'signal', localPos: [1.1, 0.12, -0.5] },
      { id: 'sec2', label: 'SEC 2', role: 'ground', localPos: [1.1, 0.12, 0.5] },
    ],
  },
  {
    typeId: 'potentiometer',
    name: 'Rotary Potentiometer (10 kΩ)',
    shortName: 'Potentiometer',
    category: 'Passives',
    electricalKind: 'potentiometer',
    packageName: 'WH148 Panel Mount',
    dimensionsMm: [17, 22, 17],
    defaultColor: '#0284c7',
    defaultValue: 10000,
    unit: 'Ω',
    voltageRating: '0.5W Linear',
    description: 'Adjustable rotary voltage divider with knurled control shaft and 3 PCB pins.',
    pins: [
      { id: 'ccw', label: 'VCC / CCW', role: 'power', localPos: [-0.4, 0.08, 0.65] },
      { id: 'wiper', label: 'WIPER', role: 'signal', localPos: [0, 0.08, 0.65] },
      { id: 'cw', label: 'GND / CW', role: 'ground', localPos: [0.4, 0.08, 0.65] },
    ],
  },
  {
    typeId: 'trimmer',
    name: 'Multiturn Trimmer Resistor',
    shortName: 'Trimmer',
    category: 'Passives',
    electricalKind: 'potentiometer',
    packageName: '3296W Top-Adjust',
    dimensionsMm: [9.5, 10, 4.8],
    defaultColor: '#1d4ed8',
    defaultValue: 5000,
    unit: 'Ω',
    voltageRating: '0.5W Cermet',
    description: 'Precision calibration cermet trimmer potentiometer with brass adjustment screw.',
    pins: [
      { id: 'p1', label: 'Pin 1', role: 'passive', localPos: [-0.25, 0.08, 0] },
      { id: 'wiper', label: 'Wiper', role: 'signal', localPos: [0, 0.08, 0] },
      { id: 'p2', label: 'Pin 3', role: 'passive', localPos: [0.25, 0.08, 0] },
    ],
  },
  {
    typeId: 'fuse_glass',
    name: 'Cartridge Glass Safety Fuse',
    shortName: 'Glass Fuse',
    category: 'Passives',
    electricalKind: 'resistor',
    packageName: '5x20mm Holder',
    dimensionsMm: [22, 7, 7],
    defaultColor: '#94a3b8',
    defaultValue: 0.05,
    unit: 'Ω',
    voltageRating: '250V · 2A Fast-Blow',
    description: 'Transparent borosilicate cartridge fuse with nickel-plated end caps and filament.',
    pins: TWO_PIN_AXIAL,
  },
  {
    typeId: 'crystal_osc',
    name: '16 MHz Quartz Crystal Oscillator',
    shortName: 'Crystal 16MHz',
    category: 'Passives',
    electricalKind: 'passive_support',
    packageName: 'HC-49S Metal Can',
    dimensionsMm: [11, 4.5, 4.8],
    defaultColor: '#cbd5e1',
    defaultValue: 16,
    unit: 'MHz',
    voltageRating: '20 pF Load',
    description: 'Hermetically sealed HC-49S quartz timing reference resonator.',
    pins: TWO_PIN_RADIAL,
  },

  // ================= B. SEMICONDUCTORS =================
  {
    typeId: 'diode_std',
    name: '1N4007 Standard Silicon Diode',
    shortName: 'Diode 1N4007',
    category: 'Semiconductors',
    electricalKind: 'diode',
    packageName: 'DO-41 Axial',
    dimensionsMm: [18, 3, 3],
    defaultColor: '#111827',
    defaultValue: 0.7,
    unit: 'V Vf',
    voltageRating: '1000V · 1A',
    description: 'Epoxy-molded rectifier diode with silver cathode band.',
    pins: [
      { id: 'anode', label: 'Anode (+)', role: 'passive', localPos: [-0.95, 0.08, 0] },
      { id: 'cathode', label: 'Cathode (-)', role: 'passive', localPos: [0.95, 0.08, 0] },
    ],
  },
  {
    typeId: 'led_5mm',
    name: '5mm High-Brightness LED',
    shortName: '5mm LED',
    category: 'Semiconductors',
    electricalKind: 'led',
    packageName: 'T-1 3/4 Epoxy Dome',
    dimensionsMm: [6, 12, 6],
    defaultColor: '#ef4444',
    defaultValue: 2.0,
    unit: 'V Vf',
    voltageRating: '20 mA Nominal',
    description: 'Diffused 5mm LED whose dome illuminates realistically based on forward branch current.',
    pins: [
      { id: 'anode', label: 'Anode (+)', role: 'passive', localPos: [-0.18, 0.08, 0] },
      { id: 'cathode', label: 'Cathode (-)', role: 'passive', localPos: [0.18, 0.08, 0] },
    ],
  },
  {
    typeId: 'diode_zener',
    name: '5.1V Zener Reference Diode',
    shortName: 'Zener Diode',
    category: 'Semiconductors',
    electricalKind: 'diode',
    packageName: 'DO-35 Glass',
    dimensionsMm: [16, 2.5, 2.5],
    defaultColor: '#f97316',
    defaultValue: 0.7,
    unit: 'V Vf',
    voltageRating: 'Vz = 5.1V · 0.5W',
    description: 'Hermetic glass-body Zener voltage reference diode.',
    pins: [
      { id: 'anode', label: 'Anode (+)', role: 'passive', localPos: [-0.9, 0.08, 0] },
      { id: 'cathode', label: 'Cathode (-)', role: 'passive', localPos: [0.9, 0.08, 0] },
    ],
  },
  {
    typeId: 'diode_schottky',
    name: '1N5819 Schottky Barrier Diode',
    shortName: 'Schottky Diode',
    category: 'Semiconductors',
    electricalKind: 'diode',
    packageName: 'DO-41 Low-Vf',
    dimensionsMm: [18, 3, 3],
    defaultColor: '#1f2937',
    defaultValue: 0.35,
    unit: 'V Vf',
    voltageRating: '40V · 1A',
    description: 'Fast low-forward-drop Schottky barrier diode for reverse polarity protection.',
    pins: [
      { id: 'anode', label: 'Anode (+)', role: 'passive', localPos: [-0.95, 0.08, 0] },
      { id: 'cathode', label: 'Cathode (-)', role: 'passive', localPos: [0.95, 0.08, 0] },
    ],
  },
  {
    typeId: 'bjt_npn',
    name: '2N2222 NPN BJT Transistor',
    shortName: 'NPN BJT',
    category: 'Semiconductors',
    electricalKind: 'transistor',
    packageName: 'TO-92 D-Body',
    dimensionsMm: [5, 10, 4.5],
    defaultColor: '#111827',
    defaultValue: 200,
    unit: 'hFE',
    voltageRating: '40V · 600 mA',
    description: 'General-purpose NPN bipolar junction switching and amplification transistor.',
    pins: [
      { id: 'c', label: 'Collector', role: 'passive', localPos: [-0.25, 0.08, 0] },
      { id: 'b', label: 'Base', role: 'signal', localPos: [0, 0.08, 0] },
      { id: 'e', label: 'Emitter', role: 'ground', localPos: [0.25, 0.08, 0] },
    ],
  },
  {
    typeId: 'mosfet_n',
    name: 'IRLZ44N Logic-Level N-MOSFET',
    shortName: 'N-MOSFET',
    category: 'Semiconductors',
    electricalKind: 'transistor',
    packageName: 'TO-220AB Heatsink',
    dimensionsMm: [10, 20, 4.6],
    defaultColor: '#1e293b',
    defaultValue: 0.022,
    unit: 'Ω Rds',
    voltageRating: '55V · 47A',
    description: 'High-current power MOSFET with anodized aluminum heatsink mounting tab.',
    pins: [
      { id: 'g', label: 'Gate', role: 'signal', localPos: [-0.3, 0.08, 0] },
      { id: 'd', label: 'Drain', role: 'passive', localPos: [0, 0.08, 0] },
      { id: 's', label: 'Source', role: 'ground', localPos: [0.3, 0.08, 0] },
    ],
  },
  {
    typeId: 'igbt_module',
    name: 'High-Power Trench IGBT',
    shortName: 'IGBT',
    category: 'Semiconductors',
    electricalKind: 'transistor',
    packageName: 'TO-247 Heavy',
    dimensionsMm: [16, 26, 5],
    defaultColor: '#0f172a',
    defaultValue: 600,
    unit: 'V Vces',
    voltageRating: '600V · 40A',
    description: 'Insulated-gate bipolar transistor for inverter drives and industrial switching.',
    pins: THREE_PIN_TRANSISTOR,
  },
  {
    typeId: 'reg_7805',
    name: 'L7805CV +5V Voltage Regulator',
    shortName: '7805 Reg',
    category: 'Semiconductors',
    electricalKind: 'regulator',
    packageName: 'TO-220',
    dimensionsMm: [10, 20, 4.6],
    defaultColor: '#0f172a',
    defaultValue: 5.0,
    unit: 'V Out',
    voltageRating: '7–35V In -> 5V 1.5A',
    description: 'Linear positive +5V voltage regulator IC with integrated thermal heatsink tab.',
    pins: [
      { id: 'vin', label: 'VIN', role: 'power', localPos: [-0.3, 0.08, 0] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0, 0.08, 0] },
      { id: 'vout', label: '+5V OUT', role: 'power', localPos: [0.3, 0.08, 0] },
    ],
  },
  {
    typeId: 'opamp_lm358',
    name: 'LM358 Dual Operational Amplifier',
    shortName: 'LM358 OpAmp',
    category: 'Semiconductors',
    electricalKind: 'ic',
    packageName: 'DIP-8',
    dimensionsMm: [9.5, 6, 7.6],
    defaultColor: '#111827',
    defaultValue: 1.0,
    unit: 'MHz GBW',
    voltageRating: '3V – 32V',
    description: 'Dual operational amplifier in 8-pin dual-inline package with pin-1 notch.',
    pins: [
      { id: 'vcc', label: 'VCC', role: 'power', localPos: [-0.38, 0.08, -0.38] },
      { id: 'in_p', label: 'IN+', role: 'signal', localPos: [-0.12, 0.08, 0.38] },
      { id: 'in_n', label: 'IN-', role: 'signal', localPos: [0.12, 0.08, 0.38] },
      { id: 'out', label: 'OUT', role: 'signal', localPos: [0.38, 0.08, 0.38] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0.38, 0.08, -0.38] },
    ],
  },
  {
    typeId: 'ic_555',
    name: 'NE555 Precision Timer IC',
    shortName: 'NE555 IC',
    category: 'Semiconductors',
    electricalKind: 'ic',
    packageName: 'DIP-8',
    dimensionsMm: [9.5, 6, 7.6],
    defaultColor: '#111827',
    defaultValue: 555,
    unit: 'Timer',
    voltageRating: '4.5V – 16V',
    description: 'Classic astable/monostable oscillator timer integrated circuit.',
    pins: [
      { id: 'vcc', label: 'VCC', role: 'power', localPos: [-0.38, 0.08, -0.38] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.38, 0.08, 0.38] },
      { id: 'trig', label: 'TRIG', role: 'signal', localPos: [-0.12, 0.08, 0.38] },
      { id: 'out', label: 'OUT', role: 'signal', localPos: [0.12, 0.08, 0.38] },
    ],
  },
  {
    typeId: 'logic_74hc08',
    name: '74HC08 Quad 2-Input AND Gate',
    shortName: '74HC08 Gate',
    category: 'Semiconductors',
    electricalKind: 'ic',
    packageName: 'DIP-14',
    dimensionsMm: [19, 6, 7.6],
    defaultColor: '#111827',
    defaultValue: 5,
    unit: 'V CMOS',
    voltageRating: '2V – 6V',
    description: 'High-speed CMOS quad AND logic gate array.',
    pins: [
      { id: 'vcc', label: 'VCC', role: 'power', localPos: [-0.8, 0.08, -0.38] },
      { id: 'a1', label: '1A', role: 'io', localPos: [-0.8, 0.08, 0.38] },
      { id: 'b1', label: '1B', role: 'io', localPos: [-0.5, 0.08, 0.38] },
      { id: 'y1', label: '1Y', role: 'signal', localPos: [-0.2, 0.08, 0.38] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0.8, 0.08, 0.38] },
    ],
  },

  // ================= C. MICROCONTROLLER BOARDS =================
  {
    typeId: 'mcu_uno',
    name: 'Arduino Uno R3 Development Board',
    shortName: 'Arduino Uno R3',
    category: 'Microcontrollers',
    electricalKind: 'mcu',
    packageName: 'ATmega328P · Teal PCB',
    dimensionsMm: [68.6, 14, 53.4],
    defaultColor: '#00878f',
    defaultValue: 5,
    unit: 'V Logic',
    voltageRating: '5V Logic · 7–12V Vin',
    description: 'Full-detail Arduino Uno R3 with USB-B port, DC barrel jack, ATmega328P DIP, reset switch, and female headers.',
    pins: [
      { id: '5v', label: '5V', role: 'power', localPos: [-0.6, 0.55, 2.2] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.15, 0.55, 2.2] },
      { id: 'a0', label: 'A0', role: 'signal', localPos: [0.9, 0.55, 2.2] },
      { id: 'd13', label: 'D13', role: 'io', localPos: [-0.85, 0.55, -2.2] },
      { id: 'd9', label: 'D9~', role: 'signal', localPos: [0.1, 0.55, -2.2] },
      { id: 'd5', label: 'D5~', role: 'signal', localPos: [0.95, 0.55, -2.2] },
      { id: 'd2', label: 'D2', role: 'io', localPos: [1.55, 0.55, -2.2] },
    ],
  },
  {
    typeId: 'mcu_mega',
    name: 'Arduino Mega 2560 Rev3',
    shortName: 'Arduino Mega',
    category: 'Microcontrollers',
    electricalKind: 'mcu',
    packageName: 'ATmega2560 · Extended PCB',
    dimensionsMm: [101.5, 14, 53.3],
    defaultColor: '#00878f',
    defaultValue: 5,
    unit: 'V Logic',
    voltageRating: '5V · 54 Digital I/O',
    description: 'Extended Arduino Mega 2560 featuring 54 GPIO headers, quad UARTs, and TQFP-100 MCU.',
    pins: [
      { id: '5v', label: '5V', role: 'power', localPos: [-1.4, 0.55, 2.2] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.9, 0.55, 2.2] },
      { id: 'd13', label: 'D13', role: 'io', localPos: [-1.6, 0.55, -2.2] },
      { id: 'd9', label: 'D9~', role: 'signal', localPos: [-0.8, 0.55, -2.2] },
      { id: 'd22', label: 'D22', role: 'io', localPos: [3.2, 0.55, -1.2] },
    ],
  },
  {
    typeId: 'mcu_nano',
    name: 'Arduino Nano v3.0',
    shortName: 'Arduino Nano',
    category: 'Microcontrollers',
    electricalKind: 'mcu',
    packageName: 'Breadboard DIP-30',
    dimensionsMm: [45, 10, 18],
    defaultColor: '#0e7490',
    defaultValue: 5,
    unit: 'V Logic',
    voltageRating: '5V · Mini-USB',
    description: 'Compact breadboard-friendly Arduino Nano with Mini-USB connector and male pins.',
    pins: [
      { id: '5v', label: '5V', role: 'power', localPos: [-0.8, 0.28, 0.7] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.4, 0.28, 0.7] },
      { id: 'd13', label: 'D13', role: 'io', localPos: [-1.1, 0.28, -0.7] },
      { id: 'd9', label: 'D9', role: 'signal', localPos: [0.2, 0.28, -0.7] },
      { id: 'a0', label: 'A0', role: 'signal', localPos: [0.7, 0.28, 0.7] },
    ],
  },
  {
    typeId: 'mcu_leonardo',
    name: 'Arduino Leonardo (Native USB HID)',
    shortName: 'Leonardo',
    category: 'Microcontrollers',
    electricalKind: 'mcu',
    packageName: 'ATmega32U4 · Teal PCB',
    dimensionsMm: [68.6, 12, 53.4],
    defaultColor: '#0284c7',
    defaultValue: 5,
    unit: 'V Logic',
    voltageRating: '5V · Micro-USB',
    description: 'ATmega32U4 microcontroller board with native USB keyboard/mouse emulation.',
    pins: [
      { id: '5v', label: '5V', role: 'power', localPos: [-0.6, 0.55, 2.2] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.15, 0.55, 2.2] },
      { id: 'd13', label: 'D13', role: 'io', localPos: [-0.85, 0.55, -2.2] },
      { id: 'd9', label: 'D9', role: 'signal', localPos: [0.1, 0.55, -2.2] },
    ],
  },
  {
    typeId: 'mcu_esp32_devkit',
    name: 'ESP32 DevKit V1 Wi-Fi + BLE',
    shortName: 'ESP32 DevKit',
    category: 'Microcontrollers',
    electricalKind: 'mcu',
    packageName: '30-Pin DevKit PCB',
    dimensionsMm: [51, 11, 28],
    defaultColor: '#1e293b',
    defaultValue: 3.3,
    unit: 'V Logic',
    voltageRating: '3.3V · Dual-Core 240MHz',
    description: 'ESP32-WROOM-32 DevKit with brushed RF shield, PCB trace antenna, Micro-USB, EN/BOOT buttons.',
    pins: [
      { id: '3v3', label: '3V3', role: 'power', localPos: [-1.4, 0.3, 1.1] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.9, 0.3, 1.1] },
      { id: 'd13', label: 'IO2 (LED)', role: 'io', localPos: [-0.4, 0.3, -1.1] },
      { id: 'd9', label: 'IO4 (PWM)', role: 'signal', localPos: [0.3, 0.3, -1.1] },
      { id: 'sda', label: 'IO21 SDA', role: 'io', localPos: [0.9, 0.3, -1.1] },
      { id: 'scl', label: 'IO22 SCL', role: 'io', localPos: [1.4, 0.3, -1.1] },
    ],
  },
  {
    typeId: 'mcu_esp32_wroom',
    name: 'ESP32-WROOM-32 RF Module',
    shortName: 'ESP32-WROOM',
    category: 'Microcontrollers',
    electricalKind: 'mcu',
    packageName: 'SMD-38 Castellated',
    dimensionsMm: [25.5, 3.5, 18],
    defaultColor: '#0f172a',
    defaultValue: 3.3,
    unit: 'V',
    voltageRating: '3.3V · Wi-Fi/BLE',
    description: 'Surface-mount ESP32 RF shield module with castellated solder pads and meander antenna.',
    pins: [
      { id: '3v3', label: '3V3', role: 'power', localPos: [-0.9, 0.14, 0.7] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.5, 0.14, 0.7] },
      { id: 'd13', label: 'IO2', role: 'io', localPos: [0.5, 0.14, -0.7] },
      { id: 'tx', label: 'TXD0', role: 'io', localPos: [0.9, 0.14, -0.7] },
    ],
  },
  {
    typeId: 'mcu_esp8266',
    name: 'ESP8266 NodeMCU v3',
    shortName: 'NodeMCU ESP8266',
    category: 'Microcontrollers',
    electricalKind: 'mcu',
    packageName: 'LoLin DevBoard',
    dimensionsMm: [58, 11, 31],
    defaultColor: '#111827',
    defaultValue: 3.3,
    unit: 'V Logic',
    voltageRating: '3.3V · 80/160 MHz',
    description: 'ESP-12E NodeMCU Wi-Fi board with CH340G USB bridge and dual 15-pin headers.',
    pins: [
      { id: '3v3', label: '3V3', role: 'power', localPos: [-1.4, 0.3, 1.2] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.9, 0.3, 1.2] },
      { id: 'd13', label: 'D4/GPIO2', role: 'io', localPos: [0.4, 0.3, -1.2] },
      { id: 'd9', label: 'D1/GPIO5', role: 'signal', localPos: [1.0, 0.3, -1.2] },
    ],
  },
  {
    typeId: 'mcu_pico',
    name: 'Raspberry Pi Pico (RP2040)',
    shortName: 'RPi Pico',
    category: 'Microcontrollers',
    electricalKind: 'mcu',
    packageName: 'RP2040 · Green PCB',
    dimensionsMm: [51, 6, 21],
    defaultColor: '#15803d',
    defaultValue: 3.3,
    unit: 'V Logic',
    voltageRating: '3.3V · Dual Cortex-M0+',
    description: 'RP2040 dual-core ARM Cortex-M0+ microcontroller board with white BOOTSEL tactile key.',
    pins: [
      { id: '3v3', label: '3V3', role: 'power', localPos: [-1.3, 0.22, 0.85] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.8, 0.22, 0.85] },
      { id: 'd13', label: 'GP25 (LED)', role: 'io', localPos: [0.3, 0.22, -0.85] },
      { id: 'd9', label: 'GP15 PWM', role: 'signal', localPos: [1.0, 0.22, -0.85] },
    ],
  },
  {
    typeId: 'mcu_stm32',
    name: 'STM32F103C8T6 Blue Pill',
    shortName: 'STM32 BluePill',
    category: 'Microcontrollers',
    electricalKind: 'mcu',
    packageName: 'Cortex-M3 · Blue PCB',
    dimensionsMm: [53, 8, 22.8],
    defaultColor: '#1d4ed8',
    defaultValue: 3.3,
    unit: 'V Logic',
    voltageRating: '3.3V · 72 MHz ARM',
    description: 'ARM Cortex-M3 STM32 development board with 8 MHz crystal, BOOT0 jumpers, and SWD header.',
    pins: [
      { id: '3v3', label: '3.3V', role: 'power', localPos: [-1.3, 0.24, 0.9] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.8, 0.24, 0.9] },
      { id: 'd13', label: 'PC13', role: 'io', localPos: [0.3, 0.24, -0.9] },
      { id: 'd9', label: 'PA8', role: 'signal', localPos: [1.0, 0.24, -0.9] },
    ],
  },

  // ================= D. PCB COMPONENTS =================
  {
    typeId: 'pcb_single',
    name: 'Single-Layer Phenolic Prototype PCB',
    shortName: 'Single PCB',
    category: 'PCB Components',
    electricalKind: 'pcb_carrier',
    packageName: 'FR1 1-Layer 70x50mm',
    dimensionsMm: [70, 1.6, 50],
    defaultColor: '#b45309',
    defaultValue: 1,
    unit: 'Layer',
    voltageRating: '1 oz Copper',
    description: 'Single-sided phenolic copper-clad PCB blank with mounting holes and fiducials.',
    pins: [
      { id: 'vcc', label: 'J1 +', role: 'power', localPos: [-2.6, 0.14, 1.6] },
      { id: 'gnd', label: 'J1 -', role: 'ground', localPos: [-2.6, 0.14, 2.0] },
    ],
  },
  {
    typeId: 'pcb_double',
    name: 'Double-Layer FR4 Solder-Mask PCB',
    shortName: 'Double PCB',
    category: 'PCB Components',
    electricalKind: 'pcb_carrier',
    packageName: 'FR4 2-Layer ENIG',
    dimensionsMm: [80, 1.6, 60],
    defaultColor: '#15803d',
    defaultValue: 2,
    unit: 'Layers',
    voltageRating: 'HASL/ENIG Gold',
    description: 'Double-sided FR4 engineering carrier with gold-plated pads, vias, and silkscreen.',
    pins: [
      { id: 'vcc', label: 'PWR+', role: 'power', localPos: [-3.0, 0.14, 2.0] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-3.0, 0.14, 2.4] },
      { id: 'tp1', label: 'TP1', role: 'signal', localPos: [3.0, 0.14, 0] },
    ],
  },
  {
    typeId: 'pcb_multi',
    name: '4-Layer High-Speed Impedance PCB',
    shortName: '4-Layer PCB',
    category: 'PCB Components',
    electricalKind: 'pcb_carrier',
    packageName: 'FR4 4-Layer Matte',
    dimensionsMm: [90, 1.6, 65],
    defaultColor: '#0f172a',
    defaultValue: 4,
    unit: 'Layers',
    voltageRating: 'Controlled 50Ω',
    description: 'Matte black 4-layer RF/high-speed carrier PCB with ENIG gold edge pads and stitch vias.',
    pins: [
      { id: 'vcc', label: 'VCC Plane', role: 'power', localPos: [-3.4, 0.14, 2.2] },
      { id: 'gnd', label: 'GND Plane', role: 'ground', localPos: [-3.4, 0.14, 2.6] },
    ],
  },
  {
    typeId: 'pcb_smd_pack',
    name: 'SMD 0805 Component Carrier',
    shortName: 'SMD 0805 Pack',
    category: 'PCB Components',
    electricalKind: 'resistor',
    packageName: '0805 on Adapter',
    dimensionsMm: [14, 2.5, 10],
    defaultColor: '#065f46',
    defaultValue: 1000,
    unit: 'Ω',
    voltageRating: '150V · 0.125W',
    description: 'Surface-mount 0805 passive resistor mounted on a testable breakout carrier.',
    pins: [
      { id: 'p1', label: 'Pad 1', role: 'passive', localPos: [-0.55, 0.12, 0] },
      { id: 'p2', label: 'Pad 2', role: 'passive', localPos: [0.55, 0.12, 0] },
    ],
  },
  {
    typeId: 'pcb_tht_socket',
    name: 'DIP-16 Through-Hole IC Socket',
    shortName: 'DIP-16 Socket',
    category: 'PCB Components',
    electricalKind: 'passive_support',
    packageName: '2.54mm Machined',
    dimensionsMm: [20, 5, 10],
    defaultColor: '#1e293b',
    defaultValue: 16,
    unit: 'Pins',
    voltageRating: '1A Contact',
    description: 'Gold-contact through-hole DIP-16 IC retention socket.',
    pins: [
      { id: 'p1', label: 'Pin 1', role: 'io', localPos: [-0.8, 0.2, 0.4] },
      { id: 'p16', label: 'Pin 16', role: 'power', localPos: [-0.8, 0.2, -0.4] },
    ],
  },
  {
    typeId: 'conn_pin_header',
    name: '1x6 Male Breakaway Pin Header',
    shortName: 'Pin Header 1x6',
    category: 'PCB Components',
    electricalKind: 'passive_support',
    packageName: '2.54mm Gold Pitch',
    dimensionsMm: [15.2, 11, 2.5],
    defaultColor: '#111827',
    defaultValue: 6,
    unit: 'Pins',
    voltageRating: '3A / Pin',
    description: '2.54mm standard square gold-plated header strip.',
    pins: [
      { id: 'h1', label: 'H1', role: 'io', localPos: [-0.6, 0.4, 0] },
      { id: 'h2', label: 'H2', role: 'io', localPos: [-0.36, 0.4, 0] },
      { id: 'h3', label: 'H3', role: 'io', localPos: [-0.12, 0.4, 0] },
      { id: 'h4', label: 'H4', role: 'io', localPos: [0.12, 0.4, 0] },
    ],
  },
  {
    typeId: 'conn_terminal_2p',
    name: '2-Pin Screw Terminal Block',
    shortName: 'Screw Terminal',
    category: 'PCB Components',
    electricalKind: 'passive_support',
    packageName: 'KF301 5.08mm',
    dimensionsMm: [10.5, 10, 8],
    defaultColor: '#16a34a',
    defaultValue: 16,
    unit: 'A',
    voltageRating: '300V · 16A',
    description: 'Modular PCB screw-clamp power terminal block.',
    pins: [
      { id: 't1', label: 'Term A', role: 'power', localPos: [-0.25, 0.25, 0.3] },
      { id: 't2', label: 'Term B', role: 'ground', localPos: [0.25, 0.25, 0.3] },
    ],
  },
  {
    typeId: 'conn_usb_c',
    name: 'USB Type-C Power Breakout',
    shortName: 'USB-C Breakout',
    category: 'PCB Components',
    electricalKind: 'voltage_source',
    packageName: 'USB-C 5V Sink',
    dimensionsMm: [20, 5, 15],
    defaultColor: '#dc2626',
    defaultValue: 5.0,
    unit: 'V',
    voltageRating: '5V · 3A USB-C',
    description: 'USB-C 5V power supply breakout with stainless shield and CC pull-down resistors.',
    pins: [
      { id: 'vbus', label: 'VBUS +5V', role: 'power', localPos: [-0.4, 0.14, 0.65] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0.4, 0.14, 0.65] },
    ],
  },
  {
    typeId: 'conn_dc_jack',
    name: 'DC Barrel Power Jack (5.5x2.1mm)',
    shortName: 'DC Barrel Jack',
    category: 'PCB Components',
    electricalKind: 'voltage_source',
    packageName: 'DC-005 THT',
    dimensionsMm: [14.5, 11, 9],
    defaultColor: '#1e293b',
    defaultValue: 12.0,
    unit: 'V',
    voltageRating: '12V · 5A',
    description: 'Center-positive DC barrel power adapter input jack.',
    pins: [
      { id: 'pos', label: 'Center +', role: 'power', localPos: [0, 0.15, 0.55] },
      { id: 'gnd', label: 'Sleeve -', role: 'ground', localPos: [-0.45, 0.15, 0] },
    ],
  },
  {
    typeId: 'pcb_test_point',
    name: 'Brass Scope Test Point Loop',
    shortName: 'Test Point',
    category: 'PCB Components',
    electricalKind: 'passive_support',
    packageName: '5010 Keystone',
    dimensionsMm: [4, 7, 4],
    defaultColor: '#f59e0b',
    defaultValue: 0,
    unit: 'Probe',
    voltageRating: 'Oscilloscope Hook',
    description: 'Solderable brass oscilloscope probe test hook loop.',
    pins: [{ id: 'tp', label: 'Probe', role: 'signal', localPos: [0, 0.3, 0] }],
  },
  {
    typeId: 'pcb_mounting_hole',
    name: 'M3 Brass Hex PCB Standoff',
    shortName: 'M3 Standoff',
    category: 'PCB Components',
    electricalKind: 'passive_support',
    packageName: 'M3 x 10mm Brass',
    dimensionsMm: [6, 12, 6],
    defaultColor: '#d97706',
    defaultValue: 3,
    unit: 'mm',
    voltageRating: 'Chassis GND',
    description: 'Machined brass hex standoff with plated mounting pad.',
    pins: [{ id: 'gnd', label: 'Chassis', role: 'ground', localPos: [0, 0.1, 0] }],
  },

  // ================= E. SENSORS & IOT DEVICES =================
  {
    typeId: 'sensor_dht11',
    name: 'DHT11 Temperature & Humidity Sensor',
    shortName: 'DHT11',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'Blue Grid Cage',
    dimensionsMm: [15.5, 22, 12],
    defaultColor: '#0284c7',
    defaultValue: 25,
    unit: '°C',
    voltageRating: '3.3V – 5V',
    description: 'Single-wire digital humidity & temperature transducer in ventilated blue housing.',
    pins: [
      { id: 'vcc', label: 'VCC', role: 'power', localPos: [-0.35, 0.08, 0.55] },
      { id: 'data', label: 'DATA', role: 'signal', localPos: [0, 0.08, 0.55] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0.35, 0.08, 0.55] },
    ],
  },
  {
    typeId: 'sensor_dht22',
    name: 'DHT22 Precision Temp & Humidity',
    shortName: 'DHT22',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'White Grid Cage',
    dimensionsMm: [15.1, 25, 7.7],
    defaultColor: '#f1f5f9',
    defaultValue: 22.5,
    unit: '°C',
    voltageRating: '3.3V – 6V',
    description: 'High-accuracy ±0.5°C calibrated digital thermal & humidity sensor.',
    pins: [
      { id: 'vcc', label: 'VCC', role: 'power', localPos: [-0.35, 0.08, 0.55] },
      { id: 'data', label: 'DATA', role: 'signal', localPos: [0, 0.08, 0.55] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0.35, 0.08, 0.55] },
    ],
  },
  {
    typeId: 'sensor_bmp280',
    name: 'BMP280 Barometric & Altitude Sensor',
    shortName: 'BMP280',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'I2C Breakout PCB',
    dimensionsMm: [15, 3, 12],
    defaultColor: '#7c3aed',
    defaultValue: 1013,
    unit: 'hPa',
    voltageRating: '3.3V I2C/SPI',
    description: 'Bosch precision barometric pressure and altitude sensor on purple breakout PCB.',
    pins: FOUR_PIN_SENSOR,
  },
  {
    typeId: 'sensor_mpu6050',
    name: 'MPU6050 6-Axis IMU Accelerometer/Gyro',
    shortName: 'MPU6050 IMU',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'GY-521 Breakout',
    dimensionsMm: [21, 3.5, 16],
    defaultColor: '#2563eb',
    defaultValue: 6,
    unit: 'DOF',
    voltageRating: '3.3V – 5V I2C',
    description: '3-axis MEMS gyroscope + 3-axis accelerometer inertial measurement breakout.',
    pins: FOUR_PIN_SENSOR,
  },
  {
    typeId: 'sensor_hcsr04',
    name: 'HC-SR04 Ultrasonic Distance Sensor',
    shortName: 'HC-SR04 Sonar',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'Dual Transducer 45mm',
    dimensionsMm: [45, 20, 15],
    defaultColor: '#1d4ed8',
    defaultValue: 120,
    unit: 'cm',
    voltageRating: '5V · 40 kHz',
    description: 'Twin-barrel 40 kHz ultrasonic emitter/receiver sonar module with HC-SR04 control board.',
    pins: [
      { id: 'vcc', label: 'VCC', role: 'power', localPos: [-0.45, 0.12, 0.7] },
      { id: 'trig', label: 'TRIG', role: 'signal', localPos: [-0.15, 0.12, 0.7] },
      { id: 'echo', label: 'ECHO', role: 'io', localPos: [0.15, 0.12, 0.7] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0.45, 0.12, 0.7] },
    ],
  },
  {
    typeId: 'sensor_pir',
    name: 'HC-SR501 PIR Motion Sensor',
    shortName: 'PIR Motion',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'Fresnel Dome 32mm',
    dimensionsMm: [32, 25, 24],
    defaultColor: '#f8fafc',
    defaultValue: 1,
    unit: 'Motion',
    voltageRating: '5V – 20V',
    description: 'Passive infrared pyroelectric motion detector with faceted white Fresnel lens dome.',
    pins: [
      { id: 'vcc', label: 'VCC', role: 'power', localPos: [-0.35, 0.12, 1.1] },
      { id: 'out', label: 'OUT', role: 'signal', localPos: [0, 0.12, 1.1] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0.35, 0.12, 1.1] },
    ],
  },
  {
    typeId: 'sensor_ldr',
    name: 'CdS Photoresistor Light Sensor (LDR)',
    shortName: 'LDR Sensor',
    category: 'Sensors & IoT',
    electricalKind: 'resistor',
    packageName: 'GL5528 5mm',
    dimensionsMm: [5, 8, 4],
    defaultColor: '#f59e0b',
    defaultValue: 1200,
    unit: 'Ω',
    voltageRating: '150V · Analog',
    description: 'Cadmium-sulfide light-dependent resistor with serpentine photosensitive face.',
    pins: TWO_PIN_RADIAL,
  },
  {
    typeId: 'sensor_ir',
    name: 'IR Obstacle Avoidance Module',
    shortName: 'IR Proximity',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'FC-51 Dual IR',
    dimensionsMm: [32, 7, 14],
    defaultColor: '#1e3a8a',
    defaultValue: 1,
    unit: 'IR',
    voltageRating: '3.3V – 5V',
    description: 'Infrared emitter & photodiode receiver pair with LM393 comparator and range trimmer.',
    pins: [
      { id: 'vcc', label: 'VCC', role: 'power', localPos: [-0.35, 0.12, 0.65] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0, 0.12, 0.65] },
      { id: 'out', label: 'OUT', role: 'signal', localPos: [0.35, 0.12, 0.65] },
    ],
  },
  {
    typeId: 'sensor_rfid',
    name: 'RFID-RC522 13.56MHz Reader',
    shortName: 'RFID RC522',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'SPI Antenna PCB',
    dimensionsMm: [40, 4, 60],
    defaultColor: '#1d4ed8',
    defaultValue: 13.56,
    unit: 'MHz',
    voltageRating: '3.3V SPI',
    description: 'MIFARE 13.56 MHz contactless smartcard reader with planar spiral coil antenna.',
    pins: FOUR_PIN_SENSOR,
  },
  {
    typeId: 'sensor_gps',
    name: 'NEO-6M GPS Satellite Receiver',
    shortName: 'GPS NEO-6M',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'Ceramic Patch + PCB',
    dimensionsMm: [25, 8, 35],
    defaultColor: '#0284c7',
    defaultValue: 9600,
    unit: 'Baud',
    voltageRating: '3.3V – 5V UART',
    description: 'U-blox NEO-6M GNSS receiver paired with ceramic patch antenna and backup coin cell.',
    pins: FOUR_PIN_SENSOR,
  },
  {
    typeId: 'sensor_mq2',
    name: 'MQ-2 Combustible Gas & Smoke Sensor',
    shortName: 'MQ-2 Gas',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'Stainless Mesh Dome',
    dimensionsMm: [32, 22, 20],
    defaultColor: '#94a3b8',
    defaultValue: 350,
    unit: 'ppm',
    voltageRating: '5V Heater · Analog',
    description: 'Chemoresistive LPG/smoke gas sensor inside explosion-proof stainless steel mesh cap.',
    pins: FOUR_PIN_SENSOR,
  },
  {
    typeId: 'sensor_ds18b20',
    name: 'DS18B20 1-Wire Precision Temp Probe',
    shortName: 'DS18B20 Temp',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'TO-92 1-Wire',
    dimensionsMm: [5, 11, 4.5],
    defaultColor: '#0f172a',
    defaultValue: 24.0,
    unit: '°C',
    voltageRating: '3.0V – 5.5V',
    description: 'Digital 12-bit 1-Wire temperature sensor with unique 64-bit serial ROM.',
    pins: [
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [-0.25, 0.08, 0] },
      { id: 'dq', label: 'DQ', role: 'signal', localPos: [0, 0.08, 0] },
      { id: 'vdd', label: 'VDD', role: 'power', localPos: [0.25, 0.08, 0] },
    ],
  },

  // ================= F. ELECTRICAL & POWER COMPONENTS =================
  {
    typeId: 'pwr_dc_supply',
    name: 'Benchtop Regulated DC Power Supply',
    shortName: 'DC Power Supply',
    category: 'Electrical & Power',
    electricalKind: 'voltage_source',
    packageName: 'Programmable 0-24V',
    dimensionsMm: [40, 26, 28],
    defaultColor: '#334155',
    defaultValue: 5.0,
    unit: 'V DC',
    voltageRating: '0–24V · 3A CC/CV',
    description: 'Precision benchtop DC voltage source with red/black banana binding posts and readout.',
    pins: [
      { id: 'pos', label: '+V OUT', role: 'power', localPos: [-0.65, 0.55, 1.3] },
      { id: 'neg', label: 'GND (-)', role: 'ground', localPos: [0.65, 0.55, 1.3] },
    ],
  },
  {
    typeId: 'pwr_ac_source',
    name: 'AC Function & Line Generator',
    shortName: 'AC Supply',
    category: 'Electrical & Power',
    electricalKind: 'voltage_source',
    packageName: 'AC Sinusoid Lab Unit',
    dimensionsMm: [38, 24, 26],
    defaultColor: '#1e293b',
    defaultValue: 10.0,
    unit: 'V AC',
    voltageRating: '1 Hz – 10 kHz',
    description: 'Sinusoidal AC signal/power generator for reactive capacitor/inductor phase labs.',
    pins: [
      { id: 'pos', label: 'AC HOT', role: 'power', localPos: [-0.6, 0.5, 1.2] },
      { id: 'neg', label: 'NEUT/GND', role: 'ground', localPos: [0.6, 0.5, 1.2] },
    ],
  },
  {
    typeId: 'pwr_battery_9v',
    name: '9V Alkaline / Li-Ion Battery Pack',
    shortName: '9V Battery',
    category: 'Electrical & Power',
    electricalKind: 'voltage_source',
    packageName: '6LR61 Prismatic',
    dimensionsMm: [26, 48, 17],
    defaultColor: '#b45309',
    defaultValue: 9.0,
    unit: 'V DC',
    voltageRating: '9V · 550 mAh',
    description: 'Metallic gold-and-charcoal 9V prismatic battery with positive and negative snap studs.',
    pins: [
      { id: 'pos', label: '+9V', role: 'power', localPos: [-0.35, 2.3, 0] },
      { id: 'neg', label: 'GND (-)', role: 'ground', localPos: [0.35, 2.3, 0] },
    ],
  },
  {
    typeId: 'pwr_vsource',
    name: 'Precision Programmable Voltage Ref',
    shortName: 'Voltage Source',
    category: 'Electrical & Power',
    electricalKind: 'voltage_source',
    packageName: 'DIN Module',
    dimensionsMm: [24, 18, 20],
    defaultColor: '#0f172a',
    defaultValue: 12.0,
    unit: 'V',
    voltageRating: '12V Nominal',
    description: 'Low-ripple laboratory DC reference voltage source.',
    pins: [
      { id: 'pos', label: '+V', role: 'power', localPos: [-0.45, 0.25, 0.9] },
      { id: 'neg', label: 'GND', role: 'ground', localPos: [0.45, 0.25, 0.9] },
    ],
  },
  {
    typeId: 'pwr_isource',
    name: 'Constant Current Source Module',
    shortName: 'Current Source',
    category: 'Electrical & Power',
    electricalKind: 'current_source',
    packageName: 'CC Driver',
    dimensionsMm: [22, 16, 18],
    defaultColor: '#0e7490',
    defaultValue: 0.02,
    unit: 'A',
    voltageRating: '20 mA Constant',
    description: 'Precision constant-current source driver for LED characterization.',
    pins: [
      { id: 'pos', label: 'I OUT+', role: 'power', localPos: [-0.4, 0.25, 0.8] },
      { id: 'neg', label: 'RET-', role: 'ground', localPos: [0.4, 0.25, 0.8] },
    ],
  },
  {
    typeId: 'pwr_relay',
    name: '5V SPDT Electromagnetic Relay',
    shortName: '5V Relay',
    category: 'Electrical & Power',
    electricalKind: 'relay',
    packageName: 'SRD-05VDC-SL-C',
    dimensionsMm: [19, 15.5, 15],
    defaultColor: '#0284c7',
    defaultValue: 70,
    unit: 'Ω Coil',
    voltageRating: '5V Coil · 10A 250VAC',
    description: 'Blue sugar-cube SPDT electromechanical relay module with isolated high-power contacts.',
    pins: [
      { id: 'coil1', label: 'COIL +', role: 'signal', localPos: [-0.65, 0.1, -0.5] },
      { id: 'coil2', label: 'COIL -', role: 'ground', localPos: [-0.65, 0.1, 0.5] },
      { id: 'com', label: 'COM', role: 'power', localPos: [0.65, 0.1, 0] },
      { id: 'no', label: 'NO', role: 'passive', localPos: [0.65, 0.1, 0.5] },
    ],
  },
  {
    typeId: 'pwr_contactor',
    name: 'Industrial 3-Phase Motor Contactor',
    shortName: 'Contactor',
    category: 'Electrical & Power',
    electricalKind: 'relay',
    packageName: 'DIN-Rail 45mm',
    dimensionsMm: [45, 58, 48],
    defaultColor: '#334155',
    defaultValue: 180,
    unit: 'Ω Coil',
    voltageRating: '24V Coil · 400V AC-3',
    description: 'Heavy-duty industrial contactor with 3 main load phases and DIN-rail latch.',
    pins: [
      { id: 'a1', label: 'A1 +', role: 'signal', localPos: [-1.1, 1.4, -1.6] },
      { id: 'a2', label: 'A2 -', role: 'ground', localPos: [1.1, 1.4, -1.6] },
      { id: 'l1', label: 'L1', role: 'power', localPos: [-0.9, 1.4, 1.6] },
      { id: 't1', label: 'T1', role: 'passive', localPos: [0.9, 1.4, 1.6] },
    ],
  },
  {
    typeId: 'pwr_breaker',
    name: 'DIN-Rail Thermal-Magnetic Breaker',
    shortName: 'Circuit Breaker',
    category: 'Electrical & Power',
    electricalKind: 'switch',
    packageName: '1P MCB 18mm',
    dimensionsMm: [18, 60, 45],
    defaultColor: '#e2e8f0',
    defaultValue: 10,
    unit: 'A Trip',
    voltageRating: '230/400V · 10A',
    description: 'Single-pole miniature circuit breaker with blue trip toggle lever.',
    pins: [
      { id: 'line', label: 'LINE IN', role: 'power', localPos: [0, 0.4, -2.0] },
      { id: 'load', label: 'LOAD OUT', role: 'passive', localPos: [0, 0.4, 2.0] },
    ],
  },
  {
    typeId: 'ctrl_switch',
    name: 'SPST Metallic Toggle Switch',
    shortName: 'Toggle Switch',
    category: 'Electrical & Power',
    electricalKind: 'switch',
    packageName: 'MTS-102 Panel',
    dimensionsMm: [13, 18, 8],
    defaultColor: '#dc2626',
    defaultValue: 1,
    unit: 'State',
    voltageRating: '250V · 3A',
    description: 'Interactive ON/OFF toggle switch; flip in inspector or simulation to break/close current.',
    pins: [
      { id: 'com', label: 'COM', role: 'passive', localPos: [-0.35, 0.08, 0] },
      { id: 'no', label: 'SW OUT', role: 'passive', localPos: [0.35, 0.08, 0] },
    ],
  },
  {
    typeId: 'ctrl_button',
    name: 'Tactile Push Button (6x6mm)',
    shortName: 'Push Button',
    category: 'Electrical & Power',
    electricalKind: 'button',
    packageName: '6x6mm 4-Pin THT',
    dimensionsMm: [6.2, 5, 6.2],
    defaultColor: '#0f172a',
    defaultValue: 1,
    unit: 'Momentary',
    voltageRating: '12V · 50 mA',
    description: 'Interactive tactile push button switch with brass frame and color cap.',
    pins: [
      { id: 'a', label: 'Term A', role: 'passive', localPos: [-0.3, 0.08, 0.25] },
      { id: 'b', label: 'Term B', role: 'passive', localPos: [0.3, 0.08, 0.25] },
    ],
  },
  {
    typeId: 'act_dc_motor',
    name: 'Brushed DC Hobby Motor + Rotor',
    shortName: 'DC Motor',
    category: 'Electrical & Power',
    electricalKind: 'motor',
    packageName: '130-Size Steel Can',
    dimensionsMm: [25, 20, 38],
    defaultColor: '#94a3b8',
    defaultValue: 24,
    unit: 'Ω Armature',
    voltageRating: '3V – 12V DC',
    description: 'Cylindrical brushed DC motor whose rotor fan visually spins proportionally to branch current.',
    pins: [
      { id: 'pos', label: 'M+', role: 'power', localPos: [-0.3, 0.45, 1.55] },
      { id: 'neg', label: 'M-', role: 'ground', localPos: [0.3, 0.45, 1.55] },
    ],
  },
  {
    typeId: 'act_servo',
    name: 'SG90 Micro Servo Actuator',
    shortName: 'SG90 Servo',
    category: 'Electrical & Power',
    electricalKind: 'servo',
    packageName: 'Micro Servo 9g',
    dimensionsMm: [23, 27, 12.5],
    defaultColor: '#0284c7',
    defaultValue: 90,
    unit: 'deg',
    voltageRating: '4.8V – 6V PWM',
    description: 'Translucent blue micro servo motor with rotating white output horn driven by PWM signal.',
    pins: [
      { id: 'sig', label: 'PWM SIG', role: 'signal', localPos: [-0.35, 0.12, 0.9] },
      { id: 'vcc', label: '+5V', role: 'power', localPos: [0, 0.12, 0.9] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0.35, 0.12, 0.9] },
    ],
  },
  {
    typeId: 'act_stepper',
    name: 'NEMA-17 Bipolar Stepper Motor',
    shortName: 'NEMA-17 Stepper',
    category: 'Electrical & Power',
    electricalKind: 'motor',
    packageName: 'NEMA 17 · 42mm',
    dimensionsMm: [42.3, 42.3, 40],
    defaultColor: '#1e293b',
    defaultValue: 12,
    unit: 'Ω/Phase',
    voltageRating: '12V · 1.5A/Phase',
    description: 'Precision 1.8°/step NEMA-17 hybrid stepper motor with CNC-machined faceplate and keyed shaft.',
    pins: [
      { id: 'a1', label: 'Coil A+', role: 'power', localPos: [-0.6, 0.25, 2.0] },
      { id: 'a2', label: 'Coil A-', role: 'ground', localPos: [-0.2, 0.25, 2.0] },
      { id: 'b1', label: 'Coil B+', role: 'signal', localPos: [0.2, 0.25, 2.0] },
      { id: 'b2', label: 'Coil B-', role: 'ground', localPos: [0.6, 0.25, 2.0] },
    ],
  },
  {
    typeId: 'pwr_supply_mb102',
    name: 'MB102 Dual 3.3V/5V Breadboard PSU',
    shortName: 'MB102 PSU',
    category: 'Electrical & Power',
    electricalKind: 'voltage_source',
    packageName: 'Dual Rail Adapter',
    dimensionsMm: [53, 18, 32],
    defaultColor: '#0f172a',
    defaultValue: 5.0,
    unit: 'V DC',
    voltageRating: '5V / 3.3V · 700mA',
    description: 'Snap-on breadboard power supply with barrel jack, USB output, power LED, and 3.3V/5V jumpers.',
    pins: [
      { id: 'v5', label: '+5V RAIL', role: 'power', localPos: [-1.8, 0.14, 1.2] },
      { id: 'gnd', label: 'GND RAIL', role: 'ground', localPos: [-1.4, 0.14, 1.2] },
      { id: 'v33', label: '+3.3V', role: 'power', localPos: [1.4, 0.14, 1.2] },
    ],
  },

  // ================= G. PROTOTYPING COMPONENTS =================
  {
    typeId: 'proto_breadboard',
    name: '830-Tie-Point Solderless Breadboard',
    shortName: '830 Breadboard',
    category: 'Prototyping',
    electricalKind: 'breadboard',
    packageName: 'MB-102 165x55mm',
    dimensionsMm: [165, 9.5, 55],
    defaultColor: '#f8fafc',
    defaultValue: 830,
    unit: 'Tie Pts',
    voltageRating: '300V · 5A Contact',
    description: 'Full-size solderless prototyping breadboard with red/blue power bus rails and central DIP trench.',
    pins: [
      { id: 'rail_pos', label: '+BUS', role: 'power', localPos: [-3.9, 0.48, 1.42] },
      { id: 'rail_gnd', label: '-BUS', role: 'ground', localPos: [-3.9, 0.48, 1.22] },
      { id: 'row_a', label: 'Row 10A', role: 'passive', localPos: [-1.5, 0.48, 0.3] },
      { id: 'row_b', label: 'Row 20A', role: 'passive', localPos: [0.2, 0.48, 0.3] },
      { id: 'row_c', label: 'Row 30A', role: 'passive', localPos: [2.0, 0.48, 0.3] },
    ],
  },
  {
    typeId: 'proto_perfboard',
    name: 'Double-Sided FR4 Matrix Perfboard',
    shortName: 'Perfboard',
    category: 'Prototyping',
    electricalKind: 'breadboard',
    packageName: '70x50mm Tinned',
    dimensionsMm: [70, 1.6, 50],
    defaultColor: '#15803d',
    defaultValue: 480,
    unit: 'Pads',
    voltageRating: '2.54mm Grid',
    description: 'Tinned through-hole solderable perfboard matrix for permanent prototypes.',
    pins: [
      { id: 'p1', label: 'Pad A1', role: 'passive', localPos: [-2.4, 0.14, 1.4] },
      { id: 'p2', label: 'Pad B1', role: 'passive', localPos: [2.4, 0.14, 1.4] },
    ],
  },
  {
    typeId: 'proto_terminal_strip',
    name: 'Brass Soldering Terminal Strip (4-Lug)',
    shortName: 'Solder Strip',
    category: 'Prototyping',
    electricalKind: 'passive_support',
    packageName: 'Phenolic 4-Lug',
    dimensionsMm: [34, 9, 12],
    defaultColor: '#78350f',
    defaultValue: 4,
    unit: 'Lugs',
    voltageRating: '15A Solder Lug',
    description: 'Point-to-point brass solder lug terminal strip on phenolic insulating bar.',
    pins: [
      { id: 'l1', label: 'Lug 1', role: 'passive', localPos: [-1.1, 0.35, 0] },
      { id: 'l2', label: 'Lug 2', role: 'passive', localPos: [-0.35, 0.35, 0] },
      { id: 'l3', label: 'Lug 3', role: 'passive', localPos: [0.35, 0.35, 0] },
      { id: 'l4', label: 'Lug 4', role: 'ground', localPos: [1.1, 0.35, 0] },
    ],
  },
];

const CUSTOM_CATALOG: UniverseComponentSpec[] = [];

export function getAllUniverseComponents(): UniverseComponentSpec[] {
  return [...UNIVERSE_CATALOG, ...CUSTOM_CATALOG];
}

export function getUniverseComponentSpec(typeId: string): UniverseComponentSpec | undefined {
  return UNIVERSE_CATALOG.find((c) => c.typeId === typeId) ?? CUSTOM_CATALOG.find((c) => c.typeId === typeId);
}

export function registerCustomComponent(spec: UniverseComponentSpec): void {
  const idx = CUSTOM_CATALOG.findIndex((c) => c.typeId === spec.typeId);
  if (idx >= 0) CUSTOM_CATALOG[idx] = spec;
  else CUSTOM_CATALOG.push(spec);
}

/** Rotate local [x,y,z] offset around Y axis + scale + translate into world coordinates */
export function getWorldPinPosition(
  comp: PlacedComponent3D,
  pinId: string,
): [number, number, number] {
  const spec = getUniverseComponentSpec(comp.typeId);
  const pin = spec?.pins.find((p) => p.id === pinId);
  if (!pin) return [...comp.position];

  const rad = (comp.rotationYDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const lx = pin.localPos[0] * comp.scale;
  const ly = pin.localPos[1] * comp.scale;
  const lz = pin.localPos[2] * comp.scale;

  const wx = comp.position[0] + lx * cos + lz * sin;
  const wy = comp.position[1] + ly;
  const wz = comp.position[2] - lx * sin + lz * cos;
  return [Number(wx.toFixed(3)), Number(wy.toFixed(3)), Number(wz.toFixed(3))];
}

// =========================================================================
// UNDO / REDO HISTORY STACK
// =========================================================================
export interface HistoryStack3D {
  past: WorkspaceState3D[];
  present: WorkspaceState3D;
  future: WorkspaceState3D[];
}

export function createHistory(initial: WorkspaceState3D): HistoryStack3D {
  return { past: [], present: initial, future: [] };
}

export function pushHistory(stack: HistoryStack3D, next: WorkspaceState3D): HistoryStack3D {
  return {
    past: [...stack.past.slice(-29), stack.present],
    present: next,
    future: [],
  };
}

export function undoHistory(stack: HistoryStack3D): HistoryStack3D {
  if (stack.past.length === 0) return stack;
  const prev = stack.past[stack.past.length - 1];
  return {
    past: stack.past.slice(0, -1),
    present: prev,
    future: [stack.present, ...stack.future],
  };
}

export function redoHistory(stack: HistoryStack3D): HistoryStack3D {
  if (stack.future.length === 0) return stack;
  const next = stack.future[0];
  return {
    past: [...stack.past, stack.present],
    present: next,
    future: stack.future.slice(1),
  };
}

// =========================================================================
// NETLIST COMPILER, VALIDATOR & 3D <-> SCHEMATIC <-> MNA BRIDGE
// =========================================================================
function pinKey(instanceId: string, pinId: string): string {
  return `${instanceId}:${pinId}`;
}

export function compileUniverseCircuit(
  workspace: WorkspaceState3D,
  mcuPinVoltages: Record<string, number> = {},
): UniverseSimulationResult {
  const issues: ValidationIssue[] = [];
  const { components, wires } = workspace;

  // Union-Find over every terminal pin in the workspace
  const parent = new Map<string, string>();
  const allPinKeys: string[] = [];

  for (const comp of components) {
    const spec = getUniverseComponentSpec(comp.typeId);
    if (!spec) continue;
    for (const pin of spec.pins) {
      const k = pinKey(comp.instanceId, pin.id);
      parent.set(k, k);
      allPinKeys.push(k);
    }
  }

  const find = (x: string): string => {
    let cur = x;
    while (parent.get(cur) !== cur) {
      const p = parent.get(cur);
      if (!p) break;
      cur = p;
    }
    return cur;
  };

  const union = (a: string, b: string) => {
    if (!parent.has(a) || !parent.has(b)) return;
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };

  for (const w of wires) {
    const a = pinKey(w.fromInstanceId, w.fromPinId);
    const b = pinKey(w.toInstanceId, w.toPinId);
    if (!parent.has(a) || !parent.has(b)) {
      issues.push({
        id: `orphan-wire-${w.id}`,
        severity: 'warning',
        title: 'Disconnected wire endpoint',
        detail: `Wire ${w.id} references a removed component or invalid pin.`,
      });
      continue;
    }
    union(a, b);
  }

  // Determine canonical net name per Union-Find root, favoring GND if any ground pin belongs to it
  const rootToPins = new Map<string, string[]>();
  for (const k of allPinKeys) {
    const r = find(k);
    const arr = rootToPins.get(r) ?? [];
    arr.push(k);
    rootToPins.set(r, arr);
  }

  const rootToNetName = new Map<string, string>();
  let netCounter = 1;

  for (const [root, members] of rootToPins.entries()) {
    let isGroundNet = false;
    let isVccNet = false;

    for (const m of members) {
      const [instId, pid] = m.split(':');
      const comp = components.find((c) => c.instanceId === instId);
      const spec = comp ? getUniverseComponentSpec(comp.typeId) : undefined;
      const pin = spec?.pins.find((p) => p.id === pid);
      if (
        pid === 'gnd' ||
        pid === 'neg' ||
        pid === 'rail_gnd' ||
        pin?.role === 'ground'
      ) {
        isGroundNet = true;
      }
      if (
        pid === '5v' ||
        pid === '3v3' ||
        pid === 'vcc' ||
        pid === 'vbus' ||
        pid === 'v5' ||
        pid === 'pos'
      ) {
        isVccNet = true;
      }
    }

    if (isGroundNet) {
      rootToNetName.set(root, 'GND');
    } else if (isVccNet) {
      rootToNetName.set(root, `VCC_${netCounter++}`);
    } else {
      rootToNetName.set(root, `N${netCounter++}`);
    }
  }

  const netMap: Record<string, string> = {};
  for (const k of allPinKeys) {
    netMap[k] = rootToNetName.get(find(k)) ?? 'FLOAT';
  }

  // Short-circuit check: any power pin wired directly into the GND net
  for (const comp of components) {
    const spec = getUniverseComponentSpec(comp.typeId);
    if (!spec) continue;
    if (spec.electricalKind === 'voltage_source' || spec.electricalKind === 'mcu') {
      const posPin = spec.pins.find((p) => p.role === 'power');
      const gndPin = spec.pins.find((p) => p.role === 'ground');
      if (posPin && gndPin) {
        const netPos = netMap[pinKey(comp.instanceId, posPin.id)];
        const netGnd = netMap[pinKey(comp.instanceId, gndPin.id)];
        if (netPos && netGnd && netPos === netGnd) {
          issues.push({
            id: `short-${comp.instanceId}`,
            severity: 'error',
            title: `Direct Short Circuit on ${comp.label}`,
            detail: `Power terminal (${posPin.label}) and ground (${gndPin.label}) share the same conductive net.`,
            componentIds: [comp.instanceId],
          });
        }
      }
    }
  }

  // Translate wired 3D components into MNA CircuitComponents
  const solverComponents: CircuitComponent[] = [];
  const componentIdToSolverId = new Map<string, string>();
  let hasPowerSource = false;

  for (const comp of components) {
    const spec = getUniverseComponentSpec(comp.typeId);
    if (!spec) continue;

    if (spec.electricalKind === 'voltage_source') {
      const posPin = spec.pins.find((p) => p.role === 'power') ?? spec.pins[0];
      const negPin = spec.pins.find((p) => p.role === 'ground') ?? spec.pins[1];
      if (!posPin || !negPin) continue;
      const nodeA = netMap[pinKey(comp.instanceId, posPin.id)];
      const nodeB = netMap[pinKey(comp.instanceId, negPin.id)];
      if (nodeA !== nodeB) {
        hasPowerSource = true;
        solverComponents.push({
          id: comp.instanceId,
          label: comp.label,
          type: 'voltage_source',
          nodeA,
          nodeB,
          value: comp.props.value,
          frequencyHz: comp.props.frequencyHz ?? 0,
        });
        componentIdToSolverId.set(comp.instanceId, comp.instanceId);
      }
    } else if (spec.electricalKind === 'current_source') {
      const posPin = spec.pins[0];
      const negPin = spec.pins[1];
      if (!posPin || !negPin) continue;
      hasPowerSource = true;
      solverComponents.push({
        id: comp.instanceId,
        label: comp.label,
        type: 'current_source',
        nodeA: netMap[pinKey(comp.instanceId, posPin.id)],
        nodeB: netMap[pinKey(comp.instanceId, negPin.id)],
        value: comp.props.value,
      });
    } else if (spec.electricalKind === 'mcu') {
      const gndPin = spec.pins.find((p) => p.role === 'ground');
      const vccPin = spec.pins.find((p) => p.role === 'power');
      const gndNet = gndPin ? netMap[pinKey(comp.instanceId, gndPin.id)] : 'GND';
      // 5V/3.3V regulated supply rail output if wired
      if (vccPin) {
        const railNet = netMap[pinKey(comp.instanceId, vccPin.id)];
        // Check if that net is connected to any other components
        const railMembers = rootToPins.get(find(pinKey(comp.instanceId, vccPin.id))) ?? [];
        if (railMembers.length > 1 && railNet !== gndNet) {
          hasPowerSource = true;
          solverComponents.push({
            id: `${comp.instanceId}_rail`,
            label: `${comp.label} Power Rail`,
            type: 'voltage_source',
            nodeA: railNet,
            nodeB: gndNet,
            value: comp.props.value || 5,
            frequencyHz: 0,
          });
        }
      }
      // GPIO pins driven by firmware VM (e.g. D13, D9, D5)
      for (const pin of spec.pins) {
        if (pin.role !== 'io' && pin.role !== 'signal') continue;
        const k = pinKey(comp.instanceId, pin.id);
        const members = rootToPins.get(find(k)) ?? [];
        if (members.length <= 1) continue;
        const netName = netMap[k];
        if (netName === gndNet) continue;

        const gpioUpper = pin.id.toUpperCase();
        const drivenV =
          mcuPinVoltages[gpioUpper] ??
          mcuPinVoltages[pin.id] ??
          (pin.id === 'd13' || pin.id === 'd9' ? comp.props.value || 5 : 0);

        hasPowerSource = true;
        // Model GPIO pin as voltage source through 30 ohm output driver impedance
        const internalNode = `${comp.instanceId}_${pin.id}_drv`;
        solverComponents.push({
          id: `${comp.instanceId}_${pin.id}_src`,
          label: `${comp.label} ${pin.label}`,
          type: 'voltage_source',
          nodeA: internalNode,
          nodeB: gndNet,
          value: drivenV,
          frequencyHz: 0,
        });
        solverComponents.push({
          id: `${comp.instanceId}_${pin.id}_imp`,
          label: `${pin.label} Output R`,
          type: 'resistor',
          nodeA: internalNode,
          nodeB: netName,
          value: 25,
        });
      }
    } else if (spec.electricalKind === 'resistor') {
      const p1 = spec.pins[0];
      const p2 = spec.pins[1];
      if (!p1 || !p2) continue;
      solverComponents.push({
        id: comp.instanceId,
        label: comp.label,
        type: 'resistor',
        nodeA: netMap[pinKey(comp.instanceId, p1.id)],
        nodeB: netMap[pinKey(comp.instanceId, p2.id)],
        value: Math.max(comp.props.value, 0.05),
      });
      componentIdToSolverId.set(comp.instanceId, comp.instanceId);
    } else if (spec.electricalKind === 'capacitor') {
      const p1 = spec.pins[0];
      const p2 = spec.pins[1];
      if (!p1 || !p2) continue;
      solverComponents.push({
        id: comp.instanceId,
        label: comp.label,
        type: 'capacitor',
        nodeA: netMap[pinKey(comp.instanceId, p1.id)],
        nodeB: netMap[pinKey(comp.instanceId, p2.id)],
        value: comp.props.value,
      });
      componentIdToSolverId.set(comp.instanceId, comp.instanceId);
    } else if (spec.electricalKind === 'inductor') {
      const p1 = spec.pins[0];
      const p2 = spec.pins[1];
      if (!p1 || !p2) continue;
      solverComponents.push({
        id: comp.instanceId,
        label: comp.label,
        type: 'inductor',
        nodeA: netMap[pinKey(comp.instanceId, p1.id)],
        nodeB: netMap[pinKey(comp.instanceId, p2.id)],
        value: comp.props.value,
      });
      componentIdToSolverId.set(comp.instanceId, comp.instanceId);
    } else if (spec.electricalKind === 'diode') {
      const p1 = spec.pins[0];
      const p2 = spec.pins[1];
      if (!p1 || !p2) continue;
      solverComponents.push({
        id: comp.instanceId,
        label: comp.label,
        type: 'diode',
        nodeA: netMap[pinKey(comp.instanceId, p1.id)],
        nodeB: netMap[pinKey(comp.instanceId, p2.id)],
        value: comp.props.value || 0.7,
        seriesResistance: 5,
      });
      componentIdToSolverId.set(comp.instanceId, comp.instanceId);
    } else if (spec.electricalKind === 'led') {
      const p1 = spec.pins[0];
      const p2 = spec.pins[1];
      if (!p1 || !p2) continue;
      solverComponents.push({
        id: comp.instanceId,
        label: comp.label,
        type: 'led',
        nodeA: netMap[pinKey(comp.instanceId, p1.id)],
        nodeB: netMap[pinKey(comp.instanceId, p2.id)],
        value: comp.props.ledForwardV ?? comp.props.value ?? 2.0,
        seriesResistance: 15,
      });
      componentIdToSolverId.set(comp.instanceId, comp.instanceId);
    } else if (spec.electricalKind === 'switch' || spec.electricalKind === 'button') {
      const p1 = spec.pins[0];
      const p2 = spec.pins[1];
      if (!p1 || !p2) continue;
      const isClosed = comp.props.closed ?? true;
      solverComponents.push({
        id: comp.instanceId,
        label: comp.label,
        type: 'resistor',
        nodeA: netMap[pinKey(comp.instanceId, p1.id)],
        nodeB: netMap[pinKey(comp.instanceId, p2.id)],
        value: isClosed ? 0.05 : 1e8,
      });
      componentIdToSolverId.set(comp.instanceId, comp.instanceId);
    } else if (spec.electricalKind === 'potentiometer') {
      const ccw = spec.pins[0];
      const wiper = spec.pins[1];
      const cw = spec.pins[2];
      if (!ccw || !wiper || !cw) continue;
      const totalR = Math.max(comp.props.value, 10);
      const w = Math.min(0.98, Math.max(0.02, comp.props.wiper ?? 0.5));
      solverComponents.push({
        id: `${comp.instanceId}_top`,
        label: `${comp.label} Upper`,
        type: 'resistor',
        nodeA: netMap[pinKey(comp.instanceId, ccw.id)],
        nodeB: netMap[pinKey(comp.instanceId, wiper.id)],
        value: totalR * (1 - w),
      });
      solverComponents.push({
        id: `${comp.instanceId}_bot`,
        label: `${comp.label} Lower`,
        type: 'resistor',
        nodeA: netMap[pinKey(comp.instanceId, wiper.id)],
        nodeB: netMap[pinKey(comp.instanceId, cw.id)],
        value: totalR * w,
      });
      componentIdToSolverId.set(comp.instanceId, `${comp.instanceId}_top`);
    } else if (spec.electricalKind === 'motor') {
      const p1 = spec.pins[0];
      const p2 = spec.pins[1];
      if (!p1 || !p2) continue;
      solverComponents.push({
        id: comp.instanceId,
        label: comp.label,
        type: 'resistor',
        nodeA: netMap[pinKey(comp.instanceId, p1.id)],
        nodeB: netMap[pinKey(comp.instanceId, p2.id)],
        value: Math.max(comp.props.value || 24, 4),
      });
      componentIdToSolverId.set(comp.instanceId, comp.instanceId);
    } else if (spec.electricalKind === 'relay') {
      const p1 = spec.pins[0];
      const p2 = spec.pins[1];
      if (!p1 || !p2) continue;
      solverComponents.push({
        id: comp.instanceId,
        label: comp.label,
        type: 'resistor',
        nodeA: netMap[pinKey(comp.instanceId, p1.id)],
        nodeB: netMap[pinKey(comp.instanceId, p2.id)],
        value: Math.max(comp.props.value || 70, 20),
      });
      componentIdToSolverId.set(comp.instanceId, comp.instanceId);
    } else if (spec.electricalKind === 'sensor') {
      const vccPin = spec.pins.find((p) => p.role === 'power');
      const gndPin = spec.pins.find((p) => p.role === 'ground');
      if (vccPin && gndPin) {
        const netA = netMap[pinKey(comp.instanceId, vccPin.id)];
        const netB = netMap[pinKey(comp.instanceId, gndPin.id)];
        if (netA !== netB) {
          solverComponents.push({
            id: comp.instanceId,
            label: `${comp.label} Quiescent Load`,
            type: 'resistor',
            nodeA: netA,
            nodeB: netB,
            value: 1000,
          });
          componentIdToSolverId.set(comp.instanceId, comp.instanceId);
        }
      }
    }
  }

  // Keep only components whose nodes are actually connected in at least a 2-pin conductive path
  const activeSolverComponents = solverComponents.filter((sc) => sc.nodeA !== sc.nodeB);

  const hasErrors = issues.some((i) => i.severity === 'error');
  let analysis: CircuitAnalysisResult;

  if (hasErrors) {
    analysis = {
      valid: false,
      error: issues.find((i) => i.severity === 'error')?.detail ?? 'Circuit validation failed.',
      mode: 'DC',
      frequencyHz: 0,
      nodeVoltages: { GND: 0 },
      branchMetrics: [],
      totalPowerMw: 0,
      equivalentResistanceOhms: null,
      waveform: [],
    };
  } else if (!hasPowerSource || activeSolverComponents.length < 2) {
    issues.push({
      id: 'needs-power-loop',
      severity: 'warning',
      title: 'Incomplete Power Loop',
      detail: 'Wire a voltage source or microcontroller power/GPIO rail to loads and return to GND.',
    });
    analysis = {
      valid: false,
      error: 'Connect a power source, load, and GND return path to solve electrical metrics.',
      mode: 'DC',
      frequencyHz: 0,
      nodeVoltages: { GND: 0 },
      branchMetrics: [],
      totalPowerMw: 0,
      equivalentResistanceOhms: null,
      waveform: [],
    };
  } else {
    analysis = solveCircuit(activeSolverComponents);
    if (!analysis.valid && analysis.error) {
      issues.push({
        id: 'solver-singular',
        severity: 'warning',
        title: 'Floating Nodes Detected',
        detail: analysis.error,
      });
    }
  }

  // Compute physical actuator outputs strictly from solved branch currents / voltages
  const ledGlow: Record<string, number> = {};
  const motorRpm: Record<string, number> = {};
  const servoAngle: Record<string, number> = {};
  const relayEnergized: Record<string, boolean> = {};

  for (const comp of components) {
    const spec = getUniverseComponentSpec(comp.typeId);
    if (!spec) continue;
    const solverId = componentIdToSolverId.get(comp.instanceId) ?? comp.instanceId;
    const metric = analysis.branchMetrics.find((m) => m.componentId === solverId);

    if (spec.electricalKind === 'led') {
      const ma = metric && metric.status === 'conducting' ? Math.max(0, metric.currentMa) : 0;
      ledGlow[comp.instanceId] = analysis.valid ? Number(Math.min(1, ma / 18).toFixed(3)) : 0;
    } else if (spec.electricalKind === 'motor') {
      const ma = metric ? Math.abs(metric.currentMa) : 0;
      motorRpm[comp.instanceId] = analysis.valid && ma > 15 ? Math.round(Math.min(4800, ma * 18)) : 0;
    } else if (spec.electricalKind === 'relay') {
      const ma = metric ? Math.abs(metric.currentMa) : 0;
      relayEnergized[comp.instanceId] = analysis.valid && ma >= 25;
    } else if (spec.electricalKind === 'servo') {
      const sigPin = spec.pins[0];
      const vccPin = spec.pins[1];
      const sigV = sigPin ? Math.abs(analysis.nodeVoltages[netMap[pinKey(comp.instanceId, sigPin.id)]] ?? 0) : 0;
      const vccV = vccPin ? Math.abs(analysis.nodeVoltages[netMap[pinKey(comp.instanceId, vccPin.id)]] ?? 0) : 0;
      servoAngle[comp.instanceId] =
        analysis.valid && vccV >= 3.0
          ? Math.round(Math.min(180, Math.max(0, comp.props.servoAngleDeg ?? (sigV / 5) * 180)))
          : 0;
    }
  }

  // Build synchronized 2D Schematic symbols & orthogonal coordinates from exact same 3D state
  const schematicSymbols: SchematicSymbol[] = components.map((comp) => {
    const spec = getUniverseComponentSpec(comp.typeId)!;
    const sx = Math.round(420 + comp.position[0] * 48);
    const sy = Math.round(280 + comp.position[2] * 48);
    const w = 116;
    const h = Math.max(54, spec.pins.length * 16 + 18);

    return {
      instanceId: comp.instanceId,
      label: comp.label,
      shortName: spec.shortName,
      electricalKind: spec.electricalKind,
      x: sx,
      y: sy,
      width: w,
      height: h,
      valueLabel: `${comp.props.value} ${spec.unit}`,
      pins: spec.pins.map((p, i) => ({
        pinId: p.id,
        label: p.label,
        role: p.role,
        x: i % 2 === 0 ? sx - w / 2 : sx + w / 2,
        y: sy - h / 2 + 22 + Math.floor(i / 2) * 18,
      })),
    };
  });

  const schematicWires: SchematicWire[] = [];
  for (const w of wires) {
    const fromSym = schematicSymbols.find((s) => s.instanceId === w.fromInstanceId);
    const toSym = schematicSymbols.find((s) => s.instanceId === w.toInstanceId);
    const fromPin = fromSym?.pins.find((p) => p.pinId === w.fromPinId);
    const toPin = toSym?.pins.find((p) => p.pinId === w.toPinId);
    if (!fromPin || !toPin) continue;
    schematicWires.push({
      id: w.id,
      fromX: fromPin.x,
      fromY: fromPin.y,
      toX: toPin.x,
      toY: toPin.y,
      hex: WIRE_COLORS[w.color].hex,
      label: netMap[pinKey(w.fromInstanceId, w.fromPinId)] ?? '',
    });
  }

  const busVoltageV =
    Object.entries(analysis.nodeVoltages)
      .filter(([k]) => k !== 'GND')
      .reduce((maxV, [, v]) => Math.max(maxV, Math.abs(v)), 0) || 0;
  const sourceBranchTotalMa = analysis.branchMetrics
    .filter((m) => m.type === 'voltage_source' || m.type === 'current_source')
    .reduce((sum, m) => sum + Math.abs(m.currentMa), 0);
  const primaryCurrentMa =
    sourceBranchTotalMa > 0
      ? sourceBranchTotalMa
      : Math.abs(analysis.branchMetrics[0]?.currentMa ?? 0);

  return {
    valid: analysis.valid,
    issues,
    netMap,
    analysis,
    ledGlow,
    motorRpm,
    servoAngle,
    relayEnergized,
    schematicSymbols,
    schematicWires,
    multimeter: {
      busVoltageV: Number(busVoltageV.toFixed(2)),
      totalCurrentMa: Number(primaryCurrentMa.toFixed(2)),
      equivalentResistanceOhms: analysis.equivalentResistanceOhms,
      totalPowerMw: analysis.totalPowerMw,
    },
  };
}

// =========================================================================
// STARTER 3D LAB WORKSPACES
// =========================================================================
export const DEFAULT_UNIVERSE_WORKSPACES: Record<string, WorkspaceState3D> = {
  arduino_led_motor: {
    name: 'Arduino Uno Smart LED & DC Motor Rig',
    environment: 'arduino_lab',
    snapToGrid: true,
    gridStep: 0.5,
    arduinoCode: `const int ledPin = 13;
const int motorPwmPin = 9;

void setup() {
  pinMode(ledPin, OUTPUT);
  pinMode(motorPwmPin, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(ledPin, HIGH);
  analogWrite(motorPwmPin, 200);
  Serial.println("3D_RIG: LED D13=ON | MOTOR D9=PWM_200");
  delay(400);
}`,
    notes: 'Full physical 3D prototype connecting Arduino Uno R3, 830-point breadboard, tactile switch, 220Ω resistor, 5mm cyan LED, and DC motor.',
    components: [
      {
        instanceId: 'uno-1',
        typeId: 'mcu_uno',
        label: 'U1 Arduino Uno',
        position: [-5.0, 0, -1.0],
        rotationYDeg: 0,
        scale: 1,
        props: { value: 5 },
      },
      {
        instanceId: 'bb-1',
        typeId: 'proto_breadboard',
        label: 'BB1 830-Tie',
        position: [1.8, 0, 3.2],
        rotationYDeg: 0,
        scale: 1,
        props: { value: 830 },
      },
      {
        instanceId: 'sw-1',
        typeId: 'ctrl_switch',
        label: 'SW1 Main',
        position: [-0.8, 0, -3.2],
        rotationYDeg: 0,
        scale: 1,
        props: { value: 1, closed: true },
      },
      {
        instanceId: 'r-1',
        typeId: 'resistor_axial',
        label: 'R1 220Ω',
        position: [2.0, 0, -3.2],
        rotationYDeg: 0,
        scale: 1,
        props: { value: 220 },
      },
      {
        instanceId: 'led-1',
        typeId: 'led_5mm',
        label: 'LED1 Status',
        position: [4.8, 0, -3.2],
        rotationYDeg: 0,
        scale: 1.25,
        props: { value: 2.0, color: '#22d3ee', ledForwardV: 2.0 },
      },
      {
        instanceId: 'mot-1',
        typeId: 'act_dc_motor',
        label: 'M1 Fan Drive',
        position: [3.8, 0, -0.4],
        rotationYDeg: 0,
        scale: 1,
        props: { value: 24 },
      },
      {
        instanceId: 'sonar-1',
        typeId: 'sensor_hcsr04',
        label: 'SEN1 HC-SR04',
        position: [-5.0, 0, 3.2],
        rotationYDeg: 0,
        scale: 1,
        props: { value: 120 },
      },
    ],
    wires: [
      { id: 'w1', fromInstanceId: 'uno-1', fromPinId: 'd13', toInstanceId: 'sw-1', toPinId: 'com', color: 'blue' },
      { id: 'w2', fromInstanceId: 'sw-1', fromPinId: 'no', toInstanceId: 'r-1', toPinId: 'p1', color: 'yellow' },
      { id: 'w3', fromInstanceId: 'r-1', fromPinId: 'p2', toInstanceId: 'led-1', toPinId: 'anode', color: 'yellow' },
      { id: 'w4', fromInstanceId: 'led-1', fromPinId: 'cathode', toInstanceId: 'uno-1', toPinId: 'gnd', color: 'black' },
      { id: 'w5', fromInstanceId: 'uno-1', fromPinId: 'd9', toInstanceId: 'mot-1', toPinId: 'pos', color: 'yellow' },
      { id: 'w6', fromInstanceId: 'mot-1', fromPinId: 'neg', toInstanceId: 'uno-1', toPinId: 'gnd', color: 'black' },
      { id: 'w7', fromInstanceId: 'uno-1', fromPinId: '5v', toInstanceId: 'sonar-1', toPinId: 'vcc', color: 'red' },
      { id: 'w8', fromInstanceId: 'sonar-1', fromPinId: 'gnd', toInstanceId: 'uno-1', toPinId: 'gnd', color: 'black' },
    ],
  },
  esp32_iot_sensor: {
    name: 'ESP32 DevKit + PIR & Gas Telemetry Bench',
    environment: 'iot_lab',
    snapToGrid: true,
    gridStep: 0.5,
    arduinoCode: `const int alarmLed = 13;
void setup() {
  pinMode(alarmLed, OUTPUT);
  Serial.begin(115200);
}
void loop() {
  digitalWrite(alarmLed, HIGH);
  Serial.println("ESP32_MQTT: MQ2=340ppm | PIR=READY");
  delay(500);
}`,
    notes: 'ESP32 IoT telemetry testbench with ultrasonic/gas sensors and status LED.',
    components: [
      { instanceId: 'esp-1', typeId: 'mcu_esp32_devkit', label: 'U1 ESP32', position: [-3.5, 0, 0], rotationYDeg: 0, scale: 1.1, props: { value: 3.3 } },
      { instanceId: 'r-1', typeId: 'resistor_axial', label: 'R1 150Ω', position: [0.2, 0, -1.5], rotationYDeg: 0, scale: 1, props: { value: 150 } },
      { instanceId: 'led-1', typeId: 'led_5mm', label: 'LED1 WiFi', position: [2.8, 0, -1.5], rotationYDeg: 0, scale: 1.25, props: { value: 2.0, color: '#3b82f6', ledForwardV: 2.0 } },
      { instanceId: 'mq2-1', typeId: 'sensor_mq2', label: 'SEN1 MQ-2', position: [0.5, 0, 2.0], rotationYDeg: 0, scale: 1, props: { value: 340 } },
      { instanceId: 'pir-1', typeId: 'sensor_pir', label: 'SEN2 PIR', position: [3.5, 0, 2.0], rotationYDeg: 0, scale: 1, props: { value: 1 } },
    ],
    wires: [
      { id: 'w1', fromInstanceId: 'esp-1', fromPinId: 'd13', toInstanceId: 'r-1', toPinId: 'p1', color: 'blue' },
      { id: 'w2', fromInstanceId: 'r-1', fromPinId: 'p2', toInstanceId: 'led-1', toPinId: 'anode', color: 'yellow' },
      { id: 'w3', fromInstanceId: 'led-1', fromPinId: 'cathode', toInstanceId: 'esp-1', toPinId: 'gnd', color: 'black' },
      { id: 'w4', fromInstanceId: 'esp-1', fromPinId: '3v3', toInstanceId: 'mq2-1', toPinId: 'vcc', color: 'red' },
      { id: 'w5', fromInstanceId: 'mq2-1', fromPinId: 'gnd', toInstanceId: 'esp-1', toPinId: 'gnd', color: 'black' },
    ],
  },
  dc_relay_stage: {
    name: '9V Relay & Power Transistor Driver',
    environment: 'electronics_lab',
    snapToGrid: true,
    gridStep: 0.5,
    arduinoCode: `void setup() {
  Serial.begin(9600);
}
void loop() {
  Serial.println("Analog Bench Mode Active");
  delay(500);
}`,
    notes: 'Discrete 9V DC battery pack driving an electromagnetic SPDT relay coil and indicator LED.',
    components: [
      { instanceId: 'bat-1', typeId: 'pwr_battery_9v', label: 'BAT1 9V', position: [-4.5, 0, 0], rotationYDeg: 0, scale: 1, props: { value: 9 } },
      { instanceId: 'sw-1', typeId: 'ctrl_switch', label: 'SW1 Enable', position: [-1.5, 0, -2.0], rotationYDeg: 0, scale: 1, props: { value: 1, closed: true } },
      { instanceId: 'r-1', typeId: 'resistor_axial', label: 'R1 330Ω', position: [1.5, 0, -2.0], rotationYDeg: 0, scale: 1, props: { value: 330 } },
      { instanceId: 'led-1', typeId: 'led_5mm', label: 'LED1 Coil', position: [4.2, 0, -2.0], rotationYDeg: 0, scale: 1.25, props: { value: 2.0, color: '#22c55e', ledForwardV: 2.0 } },
      { instanceId: 'rel-1', typeId: 'pwr_relay', label: 'K1 Relay', position: [1.5, 0, 1.5], rotationYDeg: 0, scale: 1.1, props: { value: 70 } },
    ],
    wires: [
      { id: 'w1', fromInstanceId: 'bat-1', fromPinId: 'pos', toInstanceId: 'sw-1', toPinId: 'com', color: 'red' },
      { id: 'w2', fromInstanceId: 'sw-1', fromPinId: 'no', toInstanceId: 'r-1', toPinId: 'p1', color: 'red' },
      { id: 'w3', fromInstanceId: 'r-1', fromPinId: 'p2', toInstanceId: 'led-1', toPinId: 'anode', color: 'yellow' },
      { id: 'w4', fromInstanceId: 'led-1', fromPinId: 'cathode', toInstanceId: 'bat-1', toPinId: 'neg', color: 'black' },
      { id: 'w5', fromInstanceId: 'sw-1', fromPinId: 'no', toInstanceId: 'rel-1', toPinId: 'coil1', color: 'blue' },
      { id: 'w6', fromInstanceId: 'rel-1', fromPinId: 'coil2', toInstanceId: 'bat-1', toPinId: 'neg', color: 'black' },
    ],
  },
};
