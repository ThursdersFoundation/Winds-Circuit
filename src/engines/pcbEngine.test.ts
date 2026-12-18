import test from 'node:test';
import assert from 'node:assert/strict';
import { runPcbDrcErc, snapToGrid, type PcbBoard } from './pcbEngine';

test('snapToGrid rounds coordinates to grid multiple', () => {
  assert.equal(snapToGrid(10.1, 2.54), 10.16);
});

test('runPcbDrcErc passes clean routed board and flags clearance violation', () => {
  const cleanBoard: PcbBoard = {
    widthMm: 80,
    heightMm: 60,
    minClearanceMm: 0.25,
    components: [
      {
        id: 'u1',
        designator: 'U1',
        footprint: 'SOIC-8',
        x: 20,
        y: 20,
        width: 8,
        height: 8,
        rotation: 0,
        layer: 'top_copper',
        pads: [{ id: 'p1', label: '1', dx: 0, dy: 0, net: 'VCC' }],
      },
      {
        id: 'r1',
        designator: 'R1',
        footprint: '0805',
        x: 40,
        y: 20,
        width: 4,
        height: 2,
        rotation: 0,
        layer: 'top_copper',
        pads: [{ id: 'p1', label: '1', dx: 0, dy: 0, net: 'VCC' }],
      },
    ],
    traces: [
      { id: 't1', net: 'VCC', layer: 'top_copper', widthMm: 0.4, x1: 20, y1: 20, x2: 40, y2: 20 },
    ],
    vias: [],
  };

  const report = runPcbDrcErc(cleanBoard);
  assert.equal(report.passed, true);
  assert.equal(report.routedNetCount, 1);

  const dirtyBoard: PcbBoard = {
    ...cleanBoard,
    traces: [
      ...cleanBoard.traces,
      { id: 't2', net: 'GND', layer: 'top_copper', widthMm: 0.4, x1: 20, y1: 20.2, x2: 40, y2: 20.2 },
    ],
  };
  const failReport = runPcbDrcErc(dirtyBoard);
  assert.equal(failReport.passed, false);
  assert.ok(failReport.violations.some((v) => v.rule === 'DRC_CLEARANCE'));
});
