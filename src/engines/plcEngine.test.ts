import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPlcState, runPlcScanCycle, type PlcRung } from './plcEngine';

test('PLC ladder logic latches motor contactor and runs TON timer', () => {
  const rungs: PlcRung[] = [
    {
      id: 'rung1',
      name: 'Motor Latch',
      inputs: [
        { id: 'e1', type: 'NO', address: 'I0.0', label: 'Start' },
        { id: 'e2', type: 'NO', address: 'I0.1', label: 'Stop NC' },
        { id: 'e3', type: 'NC', address: 'I0.2', label: 'Overload' },
      ],
      output: { id: 'o1', type: 'COIL', address: 'Q0.0', label: 'Motor' },
    },
    {
      id: 'rung2',
      name: 'Conveyor Delay',
      inputs: [
        { id: 'e4', type: 'NO', address: 'Q0.0', label: 'Motor Running' },
        { id: 'e5', type: 'TON', address: 'T1', label: 'Start Delay', presetMs: 400 },
      ],
      output: { id: 'o2', type: 'COIL', address: 'Q0.1', label: 'Conveyor' },
    },
  ];

  let state = createInitialPlcState();
  state.inputs['I0.0'] = true;

  state = runPlcScanCycle(state, rungs, 200);
  assert.equal(state.outputs['Q0.0'], true);
  assert.equal(state.outputs['Q0.1'], false);
  assert.equal(state.timers['T1'].accMs, 200);

  state = runPlcScanCycle(state, rungs, 200);
  assert.equal(state.timers['T1'].done, true);
  assert.equal(state.outputs['Q0.1'], true);
  assert.ok(state.motorRpm > 0);
});
