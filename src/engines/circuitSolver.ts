export type CircuitComponentType =
  | 'voltage_source'
  | 'current_source'
  | 'resistor'
  | 'capacitor'
  | 'inductor'
  | 'diode'
  | 'led';

export interface CircuitComponent {
  id: string;
  label: string;
  type: CircuitComponentType;
  nodeA: string; // Positive / Anode / Node 1
  nodeB: string; // Negative / Cathode / Node 2
  value: number; // Volts, Amps, Ohms, Farads, Henrys, or Forward Voltage (V)
  frequencyHz?: number; // For AC voltage sources (0 = DC)
  seriesResistance?: number; // Internal / LED series R (ohms)
}

export interface CircuitAnalysisResult {
  valid: boolean;
  error?: string;
  mode: 'DC' | 'AC';
  frequencyHz: number;
  nodeVoltages: Record<string, number>;
  branchMetrics: Array<{
    componentId: string;
    label: string;
    type: CircuitComponentType;
    voltageDropV: number;
    currentMa: number;
    powerMw: number;
    status: 'nominal' | 'conducting' | 'reverse_biased' | 'overpower';
  }>;
  totalPowerMw: number;
  equivalentResistanceOhms: number | null;
  waveform: Array<{
    timeMs: number;
    sourceV: number;
    loadV: number;
    currentMa: number;
  }>;
}

function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-12) {
      return null; // Singular matrix (floating node or voltage source loop)
    }
    if (pivotRow !== col) {
      [M[col], M[pivotRow]] = [M[pivotRow], M[col]];
    }

    const pivot = M[col][col];
    for (let c = col; c <= n; c++) {
      M[col][c] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  return M.map((row) => row[n]);
}

export function solveCircuit(components: CircuitComponent[]): CircuitAnalysisResult {
  if (components.length === 0) {
    return {
      valid: false,
      error: 'Circuit contains no components.',
      mode: 'DC',
      frequencyHz: 0,
      nodeVoltages: { GND: 0 },
      branchMetrics: [],
      totalPowerMw: 0,
      equivalentResistanceOhms: null,
      waveform: [],
    };
  }

  const allNodes = new Set<string>();
  let hasGround = false;
  let maxFreq = 0;

  for (const comp of components) {
    allNodes.add(comp.nodeA);
    allNodes.add(comp.nodeB);
    if (comp.nodeA === 'GND' || comp.nodeB === 'GND') {
      hasGround = true;
    }
    if (comp.type === 'voltage_source' && (comp.frequencyHz ?? 0) > maxFreq) {
      maxFreq = comp.frequencyHz ?? 0;
    }
  }

  if (!hasGround) {
    return {
      valid: false,
      error: 'Reference ground node (GND) is required for nodal analysis.',
      mode: maxFreq > 0 ? 'AC' : 'DC',
      frequencyHz: maxFreq,
      nodeVoltages: {},
      branchMetrics: [],
      totalPowerMw: 0,
      equivalentResistanceOhms: null,
      waveform: [],
    };
  }

  const nonGroundNodes = Array.from(allNodes).filter((n) => n !== 'GND').sort();
  const nodeIndex = new Map<string, number>();
  nonGroundNodes.forEach((n, idx) => nodeIndex.set(n, idx));

  const voltageSources = components.filter((c) => c.type === 'voltage_source');
  if (voltageSources.length === 0 && !components.some((c) => c.type === 'current_source')) {
    return {
      valid: false,
      error: 'Circuit requires at least one voltage or current source.',
      mode: 'DC',
      frequencyHz: 0,
      nodeVoltages: { GND: 0 },
      branchMetrics: [],
      totalPowerMw: 0,
      equivalentResistanceOhms: null,
      waveform: [],
    };
  }

  const nNodes = nonGroundNodes.length;
  const nVs = voltageSources.length;
  const size = nNodes + nVs;

  // Iterative diode conduction state (up to 6 iterations for piecewise linear convergence)
  const diodeStates = new Map<string, boolean>();
  for (const c of components) {
    if (c.type === 'diode' || c.type === 'led') {
      diodeStates.set(c.id, true);
    }
  }

  let solution: number[] | null = null;
  const freq = maxFreq;
  const omega = 2 * Math.PI * freq;

  for (let iter = 0; iter < 6; iter++) {
    const A: number[][] = Array.from({ length: size }, () => Array(size).fill(0));
    const b: number[] = Array(size).fill(0);

    const addConductance = (n1: string, n2: string, g: number) => {
      const i1 = nodeIndex.get(n1);
      const i2 = nodeIndex.get(n2);
      if (i1 !== undefined) A[i1][i1] += g;
      if (i2 !== undefined) A[i2][i2] += g;
      if (i1 !== undefined && i2 !== undefined) {
        A[i1][i2] -= g;
        A[i2][i1] -= g;
      }
    };

    const addCurrentSource = (from: string, to: string, currentA: number) => {
      const iFrom = nodeIndex.get(from);
      const iTo = nodeIndex.get(to);
      if (iFrom !== undefined) b[iFrom] -= currentA;
      if (iTo !== undefined) b[iTo] += currentA;
    };

    for (const comp of components) {
      if (comp.type === 'resistor') {
        const r = Math.max(comp.value, 1e-3);
        addConductance(comp.nodeA, comp.nodeB, 1 / r);
      } else if (comp.type === 'capacitor') {
        // In DC steady state, capacitor acts as high impedance; in AC, |Zc| = 1 / (w * C)
        const g = freq > 0 ? omega * Math.max(comp.value, 1e-12) : 1e-9;
        addConductance(comp.nodeA, comp.nodeB, g);
      } else if (comp.type === 'inductor') {
        // In DC steady state, small winding resistance (0.05 ohm); in AC, |Zl| = w * L
        const z = freq > 0 ? Math.max(0.05, omega * Math.max(comp.value, 1e-9)) : 0.05;
        addConductance(comp.nodeA, comp.nodeB, 1 / z);
      } else if (comp.type === 'current_source') {
        addCurrentSource(comp.nodeB, comp.nodeA, comp.value);
      } else if (comp.type === 'diode' || comp.type === 'led') {
        const conducting = diodeStates.get(comp.id) ?? false;
        const rOn = Math.max(comp.seriesResistance ?? (comp.type === 'led' ? 15 : 5), 1);
        if (conducting) {
          const vf = comp.value > 0 ? comp.value : comp.type === 'led' ? 2.0 : 0.7;
          // Norton equivalent of Vf + rOn: conductance 1/rOn with current vf/rOn injected into anode (nodeA)
          addConductance(comp.nodeA, comp.nodeB, 1 / rOn);
          addCurrentSource(comp.nodeB, comp.nodeA, vf / rOn);
        } else {
          addConductance(comp.nodeA, comp.nodeB, 1e-9);
        }
      }
    }

    voltageSources.forEach((vs, vsIdx) => {
      const row = nNodes + vsIdx;
      const iPos = nodeIndex.get(vs.nodeA);
      const iNeg = nodeIndex.get(vs.nodeB);
      if (iPos !== undefined) {
        A[iPos][row] += 1;
        A[row][iPos] += 1;
      }
      if (iNeg !== undefined) {
        A[iNeg][row] -= 1;
        A[row][iNeg] -= 1;
      }
      b[row] = vs.value;
    });

    solution = solveLinearSystem(A, b);
    if (!solution) break;

    let stateChanged = false;
    for (const comp of components) {
      if (comp.type === 'diode' || comp.type === 'led') {
        const va = comp.nodeA === 'GND' ? 0 : solution[nodeIndex.get(comp.nodeA)!];
        const vb = comp.nodeB === 'GND' ? 0 : solution[nodeIndex.get(comp.nodeB)!];
        const vf = comp.value > 0 ? comp.value : comp.type === 'led' ? 2.0 : 0.7;
        const shouldConduct = va - vb >= vf - 0.01;
        if (shouldConduct !== diodeStates.get(comp.id)) {
          diodeStates.set(comp.id, shouldConduct);
          stateChanged = true;
        }
      }
    }
    if (!stateChanged) break;
  }

  if (!solution) {
    return {
      valid: false,
      error: 'Singular circuit matrix: check for floating nodes or shorted voltage sources.',
      mode: freq > 0 ? 'AC' : 'DC',
      frequencyHz: freq,
      nodeVoltages: { GND: 0 },
      branchMetrics: [],
      totalPowerMw: 0,
      equivalentResistanceOhms: null,
      waveform: [],
    };
  }

  const nodeVoltages: Record<string, number> = { GND: 0 };
  nonGroundNodes.forEach((node, idx) => {
    nodeVoltages[node] = Number(solution![idx].toFixed(4));
  });

  const branchMetrics: CircuitAnalysisResult['branchMetrics'] = [];
  let totalDissipatedMw = 0;

  voltageSources.forEach((vs, vsIdx) => {
    const currentA = -solution![nNodes + vsIdx]; // current leaving positive terminal
    const va = nodeVoltages[vs.nodeA] ?? 0;
    const vb = nodeVoltages[vs.nodeB] ?? 0;
    const vDrop = va - vb;
    const currentMa = Number((currentA * 1000).toFixed(3));
    const powerMw = Number((Math.abs(vDrop * currentA) * 1000).toFixed(3));
    branchMetrics.push({
      componentId: vs.id,
      label: vs.label,
      type: vs.type,
      voltageDropV: Number(vDrop.toFixed(4)),
      currentMa,
      powerMw,
      status: 'nominal',
    });
  });

  for (const comp of components) {
    if (comp.type === 'voltage_source') continue;
    const va = nodeVoltages[comp.nodeA] ?? 0;
    const vb = nodeVoltages[comp.nodeB] ?? 0;
    const vDrop = va - vb;
    let currentA = 0;
    let status: 'nominal' | 'conducting' | 'reverse_biased' | 'overpower' = 'nominal';

    if (comp.type === 'resistor') {
      currentA = vDrop / Math.max(comp.value, 1e-3);
    } else if (comp.type === 'capacitor') {
      currentA = freq > 0 ? vDrop * omega * Math.max(comp.value, 1e-12) : 0;
    } else if (comp.type === 'inductor') {
      const z = freq > 0 ? Math.max(0.05, omega * Math.max(comp.value, 1e-9)) : 0.05;
      currentA = vDrop / z;
    } else if (comp.type === 'current_source') {
      currentA = comp.value;
    } else if (comp.type === 'diode' || comp.type === 'led') {
      const conducting = diodeStates.get(comp.id) ?? false;
      const rOn = Math.max(comp.seriesResistance ?? (comp.type === 'led' ? 15 : 5), 1);
      const vf = comp.value > 0 ? comp.value : comp.type === 'led' ? 2.0 : 0.7;
      if (conducting && vDrop > vf) {
        currentA = (vDrop - vf) / rOn;
        status = 'conducting';
      } else {
        currentA = 0;
        status = 'reverse_biased';
      }
    }

    const powerMw = Math.abs(vDrop * currentA) * 1000;
    if (comp.type === 'resistor' && powerMw > 250) {
      status = 'overpower';
    }
    totalDissipatedMw += powerMw;

    branchMetrics.push({
      componentId: comp.id,
      label: comp.label,
      type: comp.type,
      voltageDropV: Number(vDrop.toFixed(4)),
      currentMa: Number((currentA * 1000).toFixed(3)),
      powerMw: Number(powerMw.toFixed(3)),
      status,
    });
  }

  // Equivalent resistance from primary voltage source
  let equivalentResistanceOhms: number | null = null;
  if (voltageSources.length === 1 && branchMetrics[0] && Math.abs(branchMetrics[0].currentMa) > 1e-6) {
    equivalentResistanceOhms = Number(
      Math.abs(voltageSources[0].value / (branchMetrics[0].currentMa / 1000)).toFixed(2),
    );
  }

  // Generate 48 waveform samples for oscilloscope visualization
  const primarySource = voltageSources[0];
  const secondaryNode = nonGroundNodes.find((n) => n !== primarySource?.nodeA) ?? primarySource?.nodeA ?? 'GND';
  const loadRatio =
    primarySource && Math.abs(primarySource.value) > 1e-6
      ? (nodeVoltages[secondaryNode] ?? 0) / primarySource.value
      : 1;
  const totalCurrentMa = branchMetrics[0]?.currentMa ?? 0;

  const hasCap = components.some((c) => c.type === 'capacitor');
  const firstR = components.find((c) => c.type === 'resistor')?.value ?? 1000;
  const firstC = components.find((c) => c.type === 'capacitor')?.value ?? 10e-6;
  const tauMs = Math.max(0.5, firstR * firstC * 1000);
  const periodMs = freq > 0 ? 1000 / freq : Math.max(10, tauMs * 5);

  const waveform = Array.from({ length: 48 }, (_, idx) => {
    const tMs = Number(((idx / 47) * periodMs * (freq > 0 ? 2 : 1)).toFixed(2));
    if (freq > 0 && primarySource) {
      const phase = 2 * Math.PI * freq * (tMs / 1000);
      const sourceV = Number((primarySource.value * Math.sin(phase)).toFixed(3));
      const phaseShift = hasCap ? -0.45 : 0;
      const loadV = Number((primarySource.value * loadRatio * Math.sin(phase + phaseShift)).toFixed(3));
      const currentMa = Number((totalCurrentMa * Math.sin(phase + phaseShift)).toFixed(3));
      return { timeMs: tMs, sourceV, loadV, currentMa };
    }
    const sourceV = primarySource?.value ?? 0;
    const targetLoadV = nodeVoltages[secondaryNode] ?? 0;
    const stepFactor = hasCap ? 1 - Math.exp(-tMs / tauMs) : 1;
    const loadV = Number((targetLoadV * stepFactor).toFixed(3));
    const currentMa = Number((totalCurrentMa * (hasCap ? Math.exp(-tMs / tauMs) : 1)).toFixed(3));
    return { timeMs: tMs, sourceV, loadV, currentMa };
  });

  return {
    valid: true,
    mode: freq > 0 ? 'AC' : 'DC',
    frequencyHz: freq,
    nodeVoltages,
    branchMetrics,
    totalPowerMw: Number(totalDissipatedMw.toFixed(3)),
    equivalentResistanceOhms,
    waveform,
  };
}
