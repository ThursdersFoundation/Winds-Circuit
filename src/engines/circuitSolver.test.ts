import test from 'node:test';
import assert from 'node:assert/strict';
import { solveCircuit } from './circuitSolver';

test('solves a 12V DC voltage divider accurately', () => {
  const result = solveCircuit([
    { id: 'v1', label: 'V1', type: 'voltage_source', nodeA: 'VCC', nodeB: 'GND', value: 12 },
    { id: 'r1', label: 'R1', type: 'resistor', nodeA: 'VCC', nodeB: 'VOUT', value: 1000 },
    { id: 'r2', label: 'R2', type: 'resistor', nodeA: 'VOUT', nodeB: 'GND', value: 2000 },
  ]);

  assert.equal(result.valid, true);
  assert.equal(result.nodeVoltages['VCC'], 12);
  assert.ok(Math.abs(result.nodeVoltages['VOUT'] - 8) < 0.001);
  assert.equal(result.equivalentResistanceOhms, 3000);
  const r1 = result.branchMetrics.find((b) => b.componentId === 'r1');
  assert.ok(r1 && Math.abs(r1.currentMa - 4) < 0.01);
});

test('solves forward-biased LED with current-limiting resistor', () => {
  const result = solveCircuit([
    { id: 'v1', label: 'V1', type: 'voltage_source', nodeA: 'VCC', nodeB: 'GND', value: 5 },
    { id: 'r1', label: 'R1', type: 'resistor', nodeA: 'VCC', nodeB: 'ANODE', value: 150 },
    { id: 'd1', label: 'LED1', type: 'led', nodeA: 'ANODE', nodeB: 'GND', value: 2.0, seriesResistance: 15 },
  ]);

  assert.equal(result.valid, true);
  const led = result.branchMetrics.find((b) => b.componentId === 'd1');
  assert.equal(led?.status, 'conducting');
  assert.ok(led && led.currentMa > 15 && led.currentMa < 22);
});

test('rejects circuits missing ground reference', () => {
  const result = solveCircuit([
    { id: 'v1', label: 'V1', type: 'voltage_source', nodeA: 'N1', nodeB: 'N2', value: 5 },
    { id: 'r1', label: 'R1', type: 'resistor', nodeA: 'N1', nodeB: 'N2', value: 100 },
  ]);
  assert.equal(result.valid, false);
  assert.match(result.error ?? '', /ground/i);
});
