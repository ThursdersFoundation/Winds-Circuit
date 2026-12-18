import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UNIVERSE_CATALOG,
  DEFAULT_UNIVERSE_WORKSPACES,
  compileUniverseCircuit,
  createHistory,
  pushHistory,
  undoHistory,
  redoHistory,
  registerCustomComponent,
  getAllUniverseComponents,
  type UniverseCategory,
} from './universeGraph';

test('UNIVERSE_CATALOG covers all required A-G physical electronics categories and 9 MCU boards', () => {
  const categories = new Set<UniverseCategory>(UNIVERSE_CATALOG.map((c) => c.category));
  assert.ok(categories.has('Passives'));
  assert.ok(categories.has('Semiconductors'));
  assert.ok(categories.has('Microcontrollers'));
  assert.ok(categories.has('PCB Components'));
  assert.ok(categories.has('Sensors & IoT'));
  assert.ok(categories.has('Electrical & Power'));
  assert.ok(categories.has('Prototyping'));

  const mcuIds = UNIVERSE_CATALOG.filter((c) => c.category === 'Microcontrollers').map((c) => c.typeId);
  for (const requiredMcu of [
    'mcu_uno',
    'mcu_mega',
    'mcu_nano',
    'mcu_leonardo',
    'mcu_esp32_devkit',
    'mcu_esp32_wroom',
    'mcu_esp8266',
    'mcu_pico',
    'mcu_stm32',
  ]) {
    assert.ok(mcuIds.includes(requiredMcu), `Missing microcontroller: ${requiredMcu}`);
  }
});

test('compileUniverseCircuit solves starter Arduino + LED + DC Motor rig and turns LED off when switch opens', () => {
  const closedRig = DEFAULT_UNIVERSE_WORKSPACES.arduino_led_motor;
  const simClosed = compileUniverseCircuit(closedRig, { D13: 5, D9: 3.92 });

  assert.equal(simClosed.valid, true);
  assert.ok(simClosed.ledGlow['led-1'] > 0.4, 'LED should glow when switch is closed');
  assert.ok(simClosed.motorRpm['mot-1'] > 500, 'DC motor should spin when powered from D9');
  assert.equal(simClosed.schematicSymbols.length, closedRig.components.length);
  assert.equal(simClosed.schematicWires.length, closedRig.wires.length);

  // Flip switch SW1 open -> LED glow must drop to 0
  const openRig = {
    ...closedRig,
    components: closedRig.components.map((c) =>
      c.instanceId === 'sw-1' ? { ...c, props: { ...c.props, closed: false } } : c,
    ),
  };
  const simOpen = compileUniverseCircuit(openRig, { D13: 5, D9: 3.92 });
  assert.equal(simOpen.valid, true);
  assert.equal(simOpen.ledGlow['led-1'], 0);
});

test('compileUniverseCircuit detects direct VCC-to-GND short circuit', () => {
  const shortWorkspace = {
    ...DEFAULT_UNIVERSE_WORKSPACES.dc_relay_stage,
    wires: [
      {
        id: 'short-wire',
        fromInstanceId: 'bat-1',
        fromPinId: 'pos',
        toInstanceId: 'bat-1',
        toPinId: 'neg',
        color: 'red' as const,
      },
    ],
  };

  const sim = compileUniverseCircuit(shortWorkspace);
  assert.equal(sim.valid, false);
  assert.ok(sim.issues.some((i) => i.severity === 'error' && i.title.includes('Short Circuit')));
});

test('Undo/Redo stack and expandable component registry work deterministically', () => {
  const base = DEFAULT_UNIVERSE_WORKSPACES.arduino_led_motor;
  let stack = createHistory(base);
  const renamed = { ...base, name: 'Modified Rig' };
  stack = pushHistory(stack, renamed);
  assert.equal(stack.present.name, 'Modified Rig');

  stack = undoHistory(stack);
  assert.equal(stack.present.name, base.name);

  stack = redoHistory(stack);
  assert.equal(stack.present.name, 'Modified Rig');

  registerCustomComponent({
    typeId: 'custom_hall_sensor',
    name: 'Hall Effect Magnetic Sensor',
    shortName: 'Hall Sensor',
    category: 'Sensors & IoT',
    electricalKind: 'sensor',
    packageName: 'TO-92',
    dimensionsMm: [4, 4, 3],
    defaultColor: '#0f172a',
    defaultValue: 1,
    unit: 'mT',
    voltageRating: '5V',
    description: 'Custom registered component.',
    pins: [
      { id: 'vcc', label: 'VCC', role: 'power', localPos: [-0.2, 0.08, 0] },
      { id: 'gnd', label: 'GND', role: 'ground', localPos: [0, 0.08, 0] },
      { id: 'out', label: 'OUT', role: 'signal', localPos: [0.2, 0.08, 0] },
    ],
  });
  assert.ok(getAllUniverseComponents().some((c) => c.typeId === 'custom_hall_sensor'));
});
