import type { CircuitComponent } from '../engines/circuitSolver';
import type { PcbBoard } from '../engines/pcbEngine';
import type { PlcRung } from '../engines/plcEngine';

import { DEFAULT_UNIVERSE_WORKSPACES, type WorkspaceState3D } from '../engines/universeGraph';

export type ModuleType = 'universe3d' | 'pcb' | 'iot' | 'arduino' | 'plc' | 'circuit';

export interface EngineeringProjectRecord {
  id: string;
  name: string;
  moduleType: ModuleType;
  description: string;
  version: number;
  updatedAt: string;
  storageSource: 'cloud' | 'local';
  payload: Record<string, unknown>;
}

export interface ProjectVersionRecord {
  id: string;
  projectId: string;
  version: number;
  note: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface UserProfileRecord {
  uid: string;
  username: string;
  displayName: string;
  photoURL: string;
  bio: string;
  location: string;
  skills: string[];
  engineeringInterests: string[];
  website: string;
  githubUrl: string;
  linkedinUrl: string;
  isPublic: boolean;
  showSavedProjects: boolean;
  profileCompleted: boolean;
  joinedAt: string;
  updatedAt: string;
}

export type CommunityCategory =
  | 'PCB Design'
  | 'Arduino'
  | 'ESP32'
  | 'IoT'
  | 'PLC Automation'
  | 'Electrical Engineering'
  | 'Robotics'
  | 'Embedded Systems'
  | 'Sensors'
  | 'Power Electronics'
  | 'Circuit Design';

export const COMMUNITY_CATEGORIES: CommunityCategory[] = [
  'PCB Design',
  'Arduino',
  'ESP32',
  'IoT',
  'PLC Automation',
  'Electrical Engineering',
  'Robotics',
  'Embedded Systems',
  'Sensors',
  'Power Electronics',
  'Circuit Design',
];

export interface PublishedProjectRecord {
  id: string;
  sourceProjectId?: string;
  ownerId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorPhotoUrl?: string;
  title: string;
  summary: string;
  instructions: string;
  category: CommunityCategory;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  visibility: 'public' | 'unlisted' | 'private';
  tags: string[];
  moduleType: ModuleType;
  payload: Record<string, unknown>;
  likesCount: number;
  bookmarksCount: number;
  commentsCount: number;
  createdAt: string;
  updatedAt: string;
  isCuratedTemplate?: boolean;
}

export interface ProjectCommentRecord {
  id: string;
  projectId: string;
  authorUid: string;
  authorUsername: string;
  authorDisplayName: string;
  body: string;
  createdAt: string;
}

export interface ErrorLogRecord {
  id: string;
  category:
    | 'Frontend'
    | 'Backend'
    | 'Database'
    | 'API'
    | 'Authentication'
    | 'PCB Simulation'
    | 'Arduino Simulation'
    | 'PLC Simulation'
    | 'IoT Communication'
    | 'Electrical Simulation';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  module: string;
  affectedFile: string;
  message: string;
  status: 'open' | 'investigating' | 'resolved';
  notified: boolean;
  createdAt: string;
}

export interface SimulationHistoryRecord {
  id: string;
  projectId: string;
  projectName: string;
  moduleType: ModuleType;
  status: 'passed' | 'warning' | 'failed';
  summary: string;
  durationMs: number;
  createdAt: string;
}

export interface ElectronicComponentSpec {
  id: string;
  name: string;
  partNumber: string;
  category: 'Microcontrollers' | 'Passives' | 'Semiconductors' | 'Sensors' | 'Industrial PLC' | 'Power';
  packageType: string;
  voltageRating: string;
  keySpec: string;
  pins: string[];
  description: string;
  supportedModules: ModuleType[];
}

export const COMPONENT_LIBRARY: ElectronicComponentSpec[] = [
  {
    id: 'comp-esp32',
    name: 'ESP32-WROOM-32 Dual-Core Wi-Fi/BLE MCU',
    partNumber: 'ESP32-WROOM-32E',
    category: 'Microcontrollers',
    packageType: 'SMD-38 Module',
    voltageRating: '3.0V – 3.6V',
    keySpec: '240 MHz Xtensa LX6 · 520 KB SRAM · 802.11 b/g/n',
    pins: ['3V3', 'EN', 'VP', 'VN', 'IO34', 'IO32', 'IO25', 'IO26', 'IO27', 'IO14', 'GND', 'TXD0', 'RXD0'],
    description: 'Dual-core wireless microcontroller used for real-time MQTT telemetry, edge sensor fusion, and Wi-Fi automation nodes.',
    supportedModules: ['iot', 'pcb'],
  },
  {
    id: 'comp-atmega328p',
    name: 'ATmega328P 8-bit AVR Microcontroller',
    partNumber: 'ATMEGA328P-PU',
    category: 'Microcontrollers',
    packageType: 'DIP-28 / TQFP-32',
    voltageRating: '1.8V – 5.5V',
    keySpec: '16 MHz · 32 KB Flash · 6x PWM · 6x 10-bit ADC',
    pins: ['PC6/RESET', 'PD0/RX', 'PD1/TX', 'PB5/D13', 'PC0/A0', 'VCC', 'GND', 'AREF'],
    description: 'Core microcontroller powering Arduino Uno and Nano platforms with deterministic GPIO, timers, and hardware UART.',
    supportedModules: ['arduino', 'pcb'],
  },
  {
    id: 'comp-res-1k',
    name: 'Precision Metal Film Resistor 1 kΩ ±1%',
    partNumber: 'YAGEO-RC0805FR-071KL',
    category: 'Passives',
    packageType: '0805 SMD / Axial',
    voltageRating: '150V Max · 0.25W',
    keySpec: '1,000 Ω · ±1% Tolerance · 100 ppm/°C',
    pins: ['Pin 1', 'Pin 2'],
    description: 'Standard current-limiting and voltage-divider resistor for signal conditioning, LED biasing, and pull-up networks.',
    supportedModules: ['circuit', 'pcb', 'arduino'],
  },
  {
    id: 'comp-cap-10u',
    name: 'Multilayer Ceramic Capacitor 10 µF',
    partNumber: 'MURATA-GRM21BR61E106KA73L',
    category: 'Passives',
    packageType: '0805 SMD',
    voltageRating: '25V DC · X5R',
    keySpec: '10 µF · Low ESR · RC Filtering & Decoupling',
    pins: ['Terminal A', 'Terminal B'],
    description: 'High-density decoupling and RC low-pass filter capacitor for stabilizing microcontroller rails and analog signals.',
    supportedModules: ['circuit', 'pcb'],
  },
  {
    id: 'comp-ind-10m',
    name: 'Shielded Power Inductor 10 mH',
    partNumber: 'WURTH-7447714102',
    category: 'Passives',
    packageType: 'SMD-1210',
    voltageRating: '1.2A Saturation',
    keySpec: '10 mH · DCR 0.45 Ω · AC Reactance Filter',
    pins: ['Winding Start', 'Winding End'],
    description: 'Magnetic energy storage inductor for RL filtering, buck converters, and AC impedance phase networks.',
    supportedModules: ['circuit', 'pcb'],
  },
  {
    id: 'comp-diode-1n4148',
    name: 'Fast Switching Signal Diode',
    partNumber: '1N4148WS',
    category: 'Semiconductors',
    packageType: 'SOD-323 / DO-35',
    voltageRating: '100V Reverse · 300 mA',
    keySpec: 'Vf = 0.7V · trr = 4 ns',
    pins: ['Anode (+)', 'Cathode (-)'],
    description: 'High-speed silicon rectifier diode for flyback protection, clamping circuits, and polarity isolation.',
    supportedModules: ['circuit', 'pcb'],
  },
  {
    id: 'comp-opamp-lm358',
    name: 'Dual Low-Power Operational Amplifier',
    partNumber: 'LM358DR',
    category: 'Semiconductors',
    packageType: 'SOIC-8',
    voltageRating: '3V – 32V Single Supply',
    keySpec: 'GBW 1.0 MHz · 2 Channels · Rail-to-GND Input',
    pins: ['OUT1', 'IN1-', 'IN1+', 'GND', 'IN2+', 'IN2-', 'OUT2', 'VCC'],
    description: 'General-purpose analog amplifier for sensor signal gain, voltage followers, and active filter stages.',
    supportedModules: ['circuit', 'pcb'],
  },
  {
    id: 'comp-dht22',
    name: 'BME280 / DHT22 Environmental Sensor',
    partNumber: 'BOSCH-BME280',
    category: 'Sensors',
    packageType: 'LGA-8 Breakout',
    voltageRating: '1.8V – 3.6V',
    keySpec: '-40 to +85 °C · 0–100% RH · I2C / SPI',
    pins: ['VCC', 'GND', 'SCL', 'SDA'],
    description: 'Precision digital temperature and relative humidity module for ESP32/ESP8266 environmental telemetry.',
    supportedModules: ['iot', 'arduino'],
  },
  {
    id: 'comp-mq2',
    name: 'MQ-2 Combustible Gas & Smoke Sensor',
    partNumber: 'HANWEI-MQ2',
    category: 'Sensors',
    packageType: 'TO-39 Mesh Module',
    voltageRating: '5.0V Heater · Analog Out',
    keySpec: '300 – 10,000 ppm LPG/Smoke Detection',
    pins: ['VCC', 'GND', 'DO', 'AO'],
    description: 'SnO2 chemoresistive gas concentration sensor used in industrial safety monitors and IoT alert nodes.',
    supportedModules: ['iot', 'arduino'],
  },
  {
    id: 'comp-plc-contactor',
    name: '3-Phase Industrial Motor Contactor & Relay',
    partNumber: 'SIEMENS-3RT2016',
    category: 'Industrial PLC',
    packageType: 'DIN-Rail 45mm',
    voltageRating: '24V DC Coil · 400V AC Load',
    keySpec: '9A AC-3 · 1 NO Auxiliary Contact',
    pins: ['A1 (+24V)', 'A2 (0V)', 'L1/T1', 'L2/T2', 'L3/T3', '13/14 NO'],
    description: 'Electromechanical power switching relay driven by PLC digital outputs Q0.0–Q0.2 for conveyor and motor control.',
    supportedModules: ['plc'],
  },
];

export const DEFAULT_CIRCUIT_PRESETS: Record<string, { name: string; components: CircuitComponent[] }> = {
  divider: {
    name: '12V Precision Voltage Divider',
    components: [
      { id: 'v1', label: 'V1 (12V DC)', type: 'voltage_source', nodeA: 'VCC', nodeB: 'GND', value: 12, frequencyHz: 0 },
      { id: 'r1', label: 'R1 (1 kΩ)', type: 'resistor', nodeA: 'VCC', nodeB: 'VOUT', value: 1000 },
      { id: 'r2', label: 'R2 (2 kΩ)', type: 'resistor', nodeA: 'VOUT', nodeB: 'GND', value: 2000 },
    ],
  },
  led_driver: {
    name: '5V Current-Limited LED Stage',
    components: [
      { id: 'v1', label: 'V1 (5V USB)', type: 'voltage_source', nodeA: 'VCC', nodeB: 'GND', value: 5, frequencyHz: 0 },
      { id: 'r1', label: 'R1 (150 Ω)', type: 'resistor', nodeA: 'VCC', nodeB: 'ANODE', value: 150 },
      { id: 'd1', label: 'LED1 (2.0V)', type: 'led', nodeA: 'ANODE', nodeB: 'GND', value: 2.0, seriesResistance: 15 },
    ],
  },
  ac_rc_filter: {
    name: 'AC 1 kHz RC Low-Pass Filter',
    components: [
      { id: 'v1', label: 'V_AC (10V 1kHz)', type: 'voltage_source', nodeA: 'VIN', nodeB: 'GND', value: 10, frequencyHz: 1000 },
      { id: 'r1', label: 'R1 (470 Ω)', type: 'resistor', nodeA: 'VIN', nodeB: 'VOUT', value: 470 },
      { id: 'c1', label: 'C1 (0.47 µF)', type: 'capacitor', nodeA: 'VOUT', nodeB: 'GND', value: 470e-9 },
      { id: 'r2', label: 'R_load (10 kΩ)', type: 'resistor', nodeA: 'VOUT', nodeB: 'GND', value: 10000 },
    ],
  },
};

export const DEFAULT_PCB_BOARD: PcbBoard = {
  widthMm: 100,
  heightMm: 70,
  minClearanceMm: 0.25,
  components: [
    {
      id: 'u1',
      designator: 'U1',
      footprint: 'ESP32-WROOM',
      x: 32,
      y: 35,
      width: 18,
      height: 24,
      rotation: 0,
      layer: 'top_copper',
      pads: [
        { id: 'u1-vcc', label: '3V3', dx: -8, dy: -8, net: 'VCC_3V3' },
        { id: 'u1-gnd', label: 'GND', dx: -8, dy: 8, net: 'GND' },
        { id: 'u1-tx', label: 'TX0', dx: 8, dy: -6, net: 'UART_TX' },
        { id: 'u1-io2', label: 'IO2', dx: 8, dy: 6, net: 'LED_DRV' },
      ],
    },
    {
      id: 'r1',
      designator: 'R1',
      footprint: '0805',
      x: 62,
      y: 41,
      width: 6,
      height: 3.5,
      rotation: 0,
      layer: 'top_copper',
      pads: [
        { id: 'r1-1', label: '1', dx: -2.2, dy: 0, net: 'LED_DRV' },
        { id: 'r1-2', label: '2', dx: 2.2, dy: 0, net: 'LED_ANODE' },
      ],
    },
    {
      id: 'd1',
      designator: 'D1',
      footprint: 'LED-0805',
      x: 78,
      y: 41,
      width: 5,
      height: 3.5,
      rotation: 0,
      layer: 'top_copper',
      pads: [
        { id: 'd1-a', label: 'A', dx: -2, dy: 0, net: 'LED_ANODE' },
        { id: 'd1-k', label: 'K', dx: 2, dy: 0, net: 'GND' },
      ],
    },
    {
      id: 'c1',
      designator: 'C1',
      footprint: '0805',
      x: 16,
      y: 35,
      width: 4,
      height: 8,
      rotation: 0,
      layer: 'top_copper',
      pads: [
        { id: 'c1-1', label: '1', dx: 0, dy: -3, net: 'VCC_3V3' },
        { id: 'c1-2', label: '2', dx: 0, dy: 3, net: 'GND' },
      ],
    },
  ],
  traces: [
    { id: 'tr-1', net: 'VCC_3V3', layer: 'top_copper', widthMm: 0.6, x1: 24, y1: 27, x2: 16, y2: 32 },
    { id: 'tr-2', net: 'GND', layer: 'bottom_copper', widthMm: 0.8, x1: 24, y1: 43, x2: 16, y2: 38 },
    { id: 'tr-3', net: 'LED_DRV', layer: 'top_copper', widthMm: 0.4, x1: 40, y1: 41, x2: 59.8, y2: 41 },
    { id: 'tr-4', net: 'LED_ANODE', layer: 'top_copper', widthMm: 0.4, x1: 64.2, y1: 41, x2: 76, y2: 41 },
    { id: 'tr-5', net: 'GND', layer: 'bottom_copper', widthMm: 0.8, x1: 80, y1: 41, x2: 24, y2: 43 },
  ],
  vias: [
    { id: 'via-1', net: 'GND', x: 80, y: 41, drillMm: 0.4 },
    { id: 'via-2', net: 'GND', x: 24, y: 43, drillMm: 0.4 },
  ],
};

export const DEFAULT_PLC_RUNGS: PlcRung[] = [
  {
    id: 'rung-1',
    name: 'Rung 01 · Main Motor Contactor & Overload Interlock',
    inputs: [
      { id: 'in-1', type: 'NO', address: 'I0.0', label: 'Start PB' },
      { id: 'in-2', type: 'NO', address: 'I0.1', label: 'Stop NC' },
      { id: 'in-3', type: 'NC', address: 'I0.2', label: 'Overload' },
    ],
    output: { id: 'out-1', type: 'COIL', address: 'Q0.0', label: 'Motor Q0.0' },
  },
  {
    id: 'rung-2',
    name: 'Rung 02 · Conveyor On-Delay Startup Timer (3.0s)',
    inputs: [
      { id: 'in-4', type: 'NO', address: 'Q0.0', label: 'Motor Run' },
      { id: 'in-5', type: 'TON', address: 'T1', label: 'TON 3000ms', presetMs: 3000 },
    ],
    output: { id: 'out-2', type: 'COIL', address: 'Q0.1', label: 'Conveyor Q0.1' },
  },
  {
    id: 'rung-3',
    name: 'Rung 03 · Batch Counter & Thermal Fault Alarm',
    inputs: [
      { id: 'in-6', type: 'NO', address: 'I0.3', label: 'Part Sensor' },
      { id: 'in-7', type: 'CTU', address: 'C1', label: 'CTU Preset 5', presetCount: 5 },
    ],
    output: { id: 'out-3', type: 'COIL', address: 'Q0.2', label: 'Batch/Alarm Q0.2' },
  },
];

export const ARDUINO_SKETCHES: Record<string, { title: string; code: string }> = {
  blink_serial: {
    title: 'Blink & Serial Telemetry',
    code: `const int ledPin = 13;
const int pwmPin = 9;

void setup() {
  pinMode(ledPin, OUTPUT);
  pinMode(pwmPin, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int sensorVal = analogRead(A0);
  int brightness = map(sensorVal, 0, 1023, 0, 255);
  analogWrite(pwmPin, brightness);

  if (sensorVal > 500) {
    digitalWrite(ledPin, HIGH);
    Serial.println("STATUS: THRESHOLD_HIGH | D13=ON");
  } else {
    digitalWrite(ledPin, LOW);
    Serial.println("STATUS: NOMINAL | D13=OFF");
  }
  delay(400);
}`,
  },
  motor_pwm: {
    title: 'DC Motor PWM Speed Control',
    code: `const int motorPin = 5;
const int statusLed = 13;

void setup() {
  pinMode(motorPin, OUTPUT);
  pinMode(statusLed, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int throttle = analogRead(A0);
  int duty = map(throttle, 0, 1023, 0, 255);
  analogWrite(motorPin, duty);
  digitalWrite(statusLed, HIGH);
  Serial.println(duty);
  delay(250);
}`,
  },
};

export const STARTER_PROJECTS: EngineeringProjectRecord[] = [
  {
    id: 'proj-universe-uno-motor',
    name: '3D Smart LED & DC Motor Rig',
    moduleType: 'universe3d',
    description: 'Physical 3D Arduino Uno R3 assembly with 830-tie breadboard, switch, LED, DC motor, and HC-SR04 sonar.',
    version: 1,
    updatedAt: '2026-12-18T05:00:00Z',
    storageSource: 'local',
    payload: DEFAULT_UNIVERSE_WORKSPACES.arduino_led_motor as unknown as Record<string, unknown>,
  },
  {
    id: 'proj-pcb-esp32-node',
    name: 'ESP32 Telemetry Carrier v2',
    moduleType: 'pcb',
    description: 'Two-layer ESP32-WROOM carrier board with UART headers, status LED driver, and power decoupling.',
    version: 3,
    updatedAt: '2026-12-18T04:15:00Z',
    storageSource: 'local',
    payload: DEFAULT_PCB_BOARD as unknown as Record<string, unknown>,
  },
  {
    id: 'proj-circuit-rc-filter',
    name: 'AC 1 kHz RC Low-Pass Filter',
    moduleType: 'circuit',
    description: 'AC impedance and phase response verification using 470 Ω resistor and 0.47 µF capacitor.',
    version: 2,
    updatedAt: '2026-12-18T03:40:00Z',
    storageSource: 'local',
    payload: { preset: 'ac_rc_filter', components: DEFAULT_CIRCUIT_PRESETS.ac_rc_filter.components },
  },
  {
    id: 'proj-iot-cleanroom',
    name: 'Cleanroom Air & Thermal Node',
    moduleType: 'iot',
    description: 'ESP32 MQTT telemetry node monitoring temperature, humidity, and MQ-2 combustible gas ppm.',
    version: 1,
    updatedAt: '2026-12-18T02:20:00Z',
    storageSource: 'local',
    payload: { board: 'ESP32-WROOM-32', topic: 'windscircuit/lab01/telemetry' },
  },
  {
    id: 'proj-arduino-pwm',
    name: 'Arduino PWM Sensor Controller',
    moduleType: 'arduino',
    description: 'ATmega328P firmware reading A0 potentiometer and driving PWM pin D9 plus D13 status LED.',
    version: 4,
    updatedAt: '2026-12-17T22:10:00Z',
    storageSource: 'local',
    payload: { board: 'uno', code: ARDUINO_SKETCHES.blink_serial.code },
  },
  {
    id: 'proj-plc-conveyor',
    name: 'Automated Conveyor & Motor Starter',
    moduleType: 'plc',
    description: 'Three-rung ladder logic program with thermal overload interlock, 3s TON delay, and batch CTU counter.',
    version: 2,
    updatedAt: '2026-12-17T19:50:00Z',
    storageSource: 'local',
    payload: { rungs: DEFAULT_PLC_RUNGS },
  },
];

export const CURATED_COMMUNITY_PROJECTS: PublishedProjectRecord[] = [
  {
    id: 'comm-arduino-motor-3d',
    sourceProjectId: 'proj-universe-uno-motor',
    ownerId: 'windscircuit_lab',
    authorUsername: 'windscircuit_lab',
    authorDisplayName: 'WindsCircuit Reference Lab',
    title: '3D Arduino Uno LED & Brushed DC Motor Bench',
    summary: 'Full physical 3D electronics bench wiring an Arduino Uno R3, SPST switch, 220Ω resistor, 5mm cyan LED, brushed DC motor, and HC-SR04 sonar.',
    instructions: '1. Inspect the Red/Black/Yellow/Blue physical jumper routing.\n2. Toggle SW1 in the Inspector or upload the Arduino sketch.\n3. Observe real MNA branch current illuminating LED1 and driving M1 rotor RPM.',
    category: 'Arduino',
    difficulty: 'Beginner',
    visibility: 'public',
    tags: ['arduino-uno', '3d-bench', 'dc-motor', 'pwm', 'starter'],
    moduleType: 'universe3d',
    payload: DEFAULT_UNIVERSE_WORKSPACES.arduino_led_motor as unknown as Record<string, unknown>,
    likesCount: 24,
    bookmarksCount: 14,
    commentsCount: 2,
    createdAt: '2026-12-18T02:00:00Z',
    updatedAt: '2026-12-18T02:00:00Z',
    isCuratedTemplate: true,
  },
  {
    id: 'comm-esp32-iot-node',
    ownerId: 'thunders_robotics',
    authorUsername: 'thunders_robotics',
    authorDisplayName: 'Thunders Embedded Group',
    title: 'ESP32 DevKit Gas & PIR Safety Telemetry Rig',
    summary: '3.3V ESP32 DevKit V1 physical assembly wired with MQ-2 combustible gas mesh detector, PIR Fresnel motion sensor, and 150Ω indicator LED.',
    instructions: '1. Switch lab theme to IoT Laboratory.\n2. Inspect the 3.3V rail and GND star wiring.\n3. Run Simulation to verify MQ-2 quiescent draw and LED status output.',
    category: 'ESP32',
    difficulty: 'Intermediate',
    visibility: 'public',
    tags: ['esp32', 'mq2', 'pir', 'iot', 'telemetry'],
    moduleType: 'universe3d',
    payload: DEFAULT_UNIVERSE_WORKSPACES.esp32_iot_sensor as unknown as Record<string, unknown>,
    likesCount: 19,
    bookmarksCount: 11,
    commentsCount: 1,
    createdAt: '2026-12-18T01:30:00Z',
    updatedAt: '2026-12-18T01:30:00Z',
    isCuratedTemplate: true,
  },
  {
    id: 'comm-9v-relay-driver',
    ownerId: 'windscircuit_lab',
    authorUsername: 'windscircuit_lab',
    authorDisplayName: 'WindsCircuit Reference Lab',
    title: '9V SPDT Electromagnetic Relay & Status Stage',
    summary: 'Discrete 9V battery power pack driving an SRD-05VDC electromechanical relay coil alongside a 330Ω current-limited status LED.',
    instructions: '1. Toggle SW1 to energize the 70Ω relay coil.\n2. Verify coil branch current exceeds the 25 mA pull-in threshold.\n3. Inspect both 3D assembly and synced 2D schematic view.',
    category: 'Power Electronics',
    difficulty: 'Beginner',
    visibility: 'public',
    tags: ['relay', '9v-battery', 'switching', 'power'],
    moduleType: 'universe3d',
    payload: DEFAULT_UNIVERSE_WORKSPACES.dc_relay_stage as unknown as Record<string, unknown>,
    likesCount: 15,
    bookmarksCount: 9,
    commentsCount: 0,
    createdAt: '2026-12-17T23:00:00Z',
    updatedAt: '2026-12-17T23:00:00Z',
    isCuratedTemplate: true,
  },
];

export type UniverseWorkspacePayload = WorkspaceState3D;

export const INITIAL_SIMULATION_HISTORY: SimulationHistoryRecord[] = [
  {
    id: 'sim-101',
    projectId: 'proj-circuit-rc-filter',
    projectName: 'AC 1 kHz RC Low-Pass Filter',
    moduleType: 'circuit',
    status: 'passed',
    summary: 'MNA solver converged in 1 iteration · Vout = 6.94 V RMS · I_total = 13.7 mA',
    durationMs: 4,
    createdAt: '2026-12-18T05:10:00Z',
  },
  {
    id: 'sim-102',
    projectId: 'proj-pcb-esp32-node',
    projectName: 'ESP32 Telemetry Carrier v2',
    moduleType: 'pcb',
    status: 'warning',
    summary: 'DRC passed 0 errors · ERC flagged 1 unrouted UART_TX pad',
    durationMs: 9,
    createdAt: '2026-12-18T04:42:00Z',
  },
  {
    id: 'sim-103',
    projectId: 'proj-plc-conveyor',
    projectName: 'Automated Conveyor & Motor Starter',
    moduleType: 'plc',
    status: 'passed',
    summary: 'Scan cycle 1450 RPM nominal · TON T1 elapsed 3000ms · Q0.1 energized',
    durationMs: 12,
    createdAt: '2026-12-18T04:05:00Z',
  },
];

export const INITIAL_ERROR_LOGS: ErrorLogRecord[] = [
  {
    id: 'err-201',
    category: 'PCB Simulation',
    severity: 'MEDIUM',
    module: 'PCB Designer',
    affectedFile: 'src/engines/pcbEngine.ts',
    message: 'ERC warning: Net UART_TX on U1 pad TX0 has no outgoing copper trace.',
    status: 'open',
    notified: false,
    createdAt: '2026-12-18T04:42:00Z',
  },
  {
    id: 'err-202',
    category: 'IoT Communication',
    severity: 'LOW',
    module: 'IoT Studio',
    affectedFile: 'src/engines/iotEngine.ts',
    message: 'Sampled MQTT payload exceeded default 500 ppm gas threshold during calibration test.',
    status: 'resolved',
    notified: false,
    createdAt: '2026-12-18T03:18:00Z',
  },
];
