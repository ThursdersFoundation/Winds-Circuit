export type PlcElementType = 'NO' | 'NC' | 'COIL' | 'TON' | 'CTU';

export interface PlcElement {
  id: string;
  type: PlcElementType;
  address: string; // e.g. I0.0, Q0.0, T1, C1
  label: string;
  presetMs?: number; // For TON
  presetCount?: number; // For CTU
}

export interface PlcRung {
  id: string;
  name: string;
  inputs: PlcElement[]; // Series AND contacts / timers / counters
  output: PlcElement; // Output coil
}

export interface PlcState {
  inputs: Record<string, boolean>; // I0.0, I0.1, I0.2, I0.3
  outputs: Record<string, boolean>; // Q0.0 (Motor), Q0.1 (Conveyor), Q0.2 (Alarm)
  timers: Record<string, { accMs: number; presetMs: number; done: boolean }>;
  counters: Record<string, { count: number; preset: number; done: boolean; prevClk: boolean }>;
  rungPower: Record<string, boolean>;
  motorRpm: number;
  scanCount: number;
}

export function createInitialPlcState(): PlcState {
  return {
    inputs: {
      'I0.0': false, // Start Pushbutton (NO)
      'I0.1': true, // Stop Pushbutton (wired NC physical input -> true when unpressed)
      'I0.2': false, // Thermal Overload Trip
      'I0.3': false, // Part Sensor Pulse
    },
    outputs: {
      'Q0.0': false, // Main Motor Contactor
      'Q0.1': false, // Conveyor Drive
      'Q0.2': false, // Fault Indicator
    },
    timers: {
      T1: { accMs: 0, presetMs: 3000, done: false },
    },
    counters: {
      C1: { count: 0, preset: 5, done: false, prevClk: false },
    },
    rungPower: {},
    motorRpm: 0,
    scanCount: 0,
  };
}

function readContactValue(address: string, state: PlcState): boolean {
  if (address in state.inputs) return state.inputs[address];
  if (address in state.outputs) return state.outputs[address];
  if (address in state.timers) return state.timers[address].done;
  if (address in state.counters) return state.counters[address].done;
  return false;
}

export function runPlcScanCycle(
  prev: PlcState,
  rungs: PlcRung[],
  dtMs = 200,
): PlcState {
  const next: PlcState = {
    inputs: { ...prev.inputs },
    outputs: { ...prev.outputs },
    timers: Object.fromEntries(
      Object.entries(prev.timers).map(([k, v]) => [k, { ...v }]),
    ),
    counters: Object.fromEntries(
      Object.entries(prev.counters).map(([k, v]) => [k, { ...v }]),
    ),
    rungPower: {},
    motorRpm: prev.motorRpm,
    scanCount: prev.scanCount + 1,
  };

  for (const rung of rungs) {
    let railActive = true;

    for (const el of rung.inputs) {
      if (!railActive) {
        if (el.type === 'TON') {
          const preset = el.presetMs ?? 3000;
          next.timers[el.address] = { accMs: 0, presetMs: preset, done: false };
        } else if (el.type === 'CTU') {
          const existing = next.counters[el.address] ?? {
            count: 0,
            preset: el.presetCount ?? 5,
            done: false,
            prevClk: false,
          };
          next.counters[el.address] = { ...existing, prevClk: false };
        }
        continue;
      }

      if (el.type === 'NO') {
        railActive = readContactValue(el.address, next);
      } else if (el.type === 'NC') {
        railActive = !readContactValue(el.address, next);
      } else if (el.type === 'TON') {
        const preset = el.presetMs ?? 3000;
        const t: PlcState['timers'][string] = next.timers[el.address] ?? {
          accMs: 0,
          presetMs: preset,
          done: false,
        };
        const accMs = Math.min(preset, t.accMs + dtMs);
        const done = accMs >= preset;
        next.timers[el.address] = { accMs, presetMs: preset, done };
        railActive = done;
      } else if (el.type === 'CTU') {
        const preset = el.presetCount ?? 5;
        const c: PlcState['counters'][string] = next.counters[el.address] ?? {
          count: 0,
          preset,
          done: false,
          prevClk: false,
        };
        const risingEdge: boolean = railActive && !c.prevClk;
        const newCount: number = risingEdge ? c.count + 1 : c.count;
        const done: boolean = newCount >= preset;
        next.counters[el.address] = {
          count: newCount,
          preset,
          done,
          prevClk: railActive,
        };
        railActive = done;
      }
    }

    next.rungPower[rung.id] = railActive;
    if (rung.output.type === 'COIL') {
      next.outputs[rung.output.address] = railActive;
    }
  }

  // Motor ramp physics driven by Main Motor Contactor Q0.0
  const targetRpm = next.outputs['Q0.0'] ? 1450 : 0;
  if (next.motorRpm < targetRpm) {
    next.motorRpm = Math.min(targetRpm, next.motorRpm + 290);
  } else if (next.motorRpm > targetRpm) {
    next.motorRpm = Math.max(0, next.motorRpm - 360);
  }

  return next;
}
