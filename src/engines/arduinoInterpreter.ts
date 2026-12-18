export type ArduinoBoardModel = 'uno' | 'mega' | 'nano';

export interface ArduinoPinState {
  pin: string;
  mode: 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP';
  digitalValue: 0 | 1;
  pwmValue: number; // 0-255
  analogInput: number; // 0-1023
}

export interface ArduinoVmState {
  board: ArduinoBoardModel;
  pins: Record<string, ArduinoPinState>;
  variables: Record<string, number>;
  serialOutput: string[];
  cycleCount: number;
  lastDelayMs: number;
  errors: string[];
}

export interface ArduinoProgram {
  constants: Record<string, number>;
  setupStatements: string[];
  loopStatements: string[];
  parseErrors: string[];
}

const BOARD_PIN_LISTS: Record<ArduinoBoardModel, string[]> = {
  uno: ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'],
  nano: ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'],
  mega: ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'D22', 'D24', 'D26', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'],
};

export function normalizePinName(raw: string, constants: Record<string, number>): string {
  const trimmed = raw.trim();
  if (trimmed in constants) {
    return `D${constants[trimmed]}`;
  }
  if (/^A\d+$/i.test(trimmed)) return trimmed.toUpperCase();
  if (/^\d+$/.test(trimmed)) return `D${trimmed}`;
  if (trimmed === 'LED_BUILTIN') return 'D13';
  return trimmed.toUpperCase();
}

export function createInitialArduinoState(board: ArduinoBoardModel): ArduinoVmState {
  const pins: Record<string, ArduinoPinState> = {};
  for (const p of BOARD_PIN_LISTS[board]) {
    pins[p] = {
      pin: p,
      mode: 'INPUT',
      digitalValue: 0,
      pwmValue: 0,
      analogInput: p === 'A0' ? 512 : 0,
    };
  }
  return {
    board,
    pins,
    variables: {},
    serialOutput: [],
    cycleCount: 0,
    lastDelayMs: 0,
    errors: [],
  };
}

function extractFunctionBody(code: string, fnName: string): string | null {
  const regex = new RegExp(`void\\s+${fnName}\\s*\\(\\s*\\)\\s*\\{`);
  const match = regex.exec(code);
  if (!match) return null;
  let depth = 1;
  let i = match.index + match[0].length;
  const start = i;
  while (i < code.length && depth > 0) {
    if (code[i] === '{') depth++;
    else if (code[i] === '}') depth--;
    i++;
  }
  if (depth !== 0) return null;
  return code.slice(start, i - 1);
}

function splitStatements(block: string): string[] {
  const stmts: string[] = [];
  let current = '';
  let braceDepth = 0;
  let inQuotes = false;

  for (let i = 0; i < block.length; i++) {
    const ch = block[i];
    if (ch === '"' && block[i - 1] !== '\\') {
      inQuotes = !inQuotes;
    }
    if (!inQuotes) {
      if (ch === '{') braceDepth++;
      if (ch === '}') {
        braceDepth--;
        current += ch;
        if (braceDepth === 0) {
          const trimmed = current.trim();
          if (trimmed) stmts.push(trimmed);
          current = '';
        }
        continue;
      }
      if (ch === ';' && braceDepth === 0) {
        const trimmed = current.trim();
        if (trimmed) stmts.push(trimmed);
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) stmts.push(current.trim());
  return stmts;
}

export function parseArduinoSketch(source: string): ArduinoProgram {
  const stripped = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

  const constants: Record<string, number> = {
    HIGH: 1,
    LOW: 0,
    LED_BUILTIN: 13,
  };
  const parseErrors: string[] = [];

  for (const match of stripped.matchAll(/#define\s+([A-Za-z_]\w*)\s+(\d+)/g)) {
    constants[match[1]] = Number(match[2]);
  }
  for (const match of stripped.matchAll(/(?:const\s+)?int\s+([A-Za-z_]\w*)\s*=\s*(-?\d+)\s*;/g)) {
    constants[match[1]] = Number(match[2]);
  }

  const setupBody = extractFunctionBody(stripped, 'setup');
  const loopBody = extractFunctionBody(stripped, 'loop');

  if (setupBody === null) {
    parseErrors.push('Missing required void setup() { ... } function.');
  }
  if (loopBody === null) {
    parseErrors.push('Missing required void loop() { ... } function.');
  }

  return {
    constants,
    setupStatements: setupBody ? splitStatements(setupBody) : [],
    loopStatements: loopBody ? splitStatements(loopBody) : [],
    parseErrors,
  };
}

function evalNumericExpr(
  expr: string,
  state: ArduinoVmState,
  constants: Record<string, number>,
): number {
  const t = expr.trim();
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  if (t in state.variables) return state.variables[t];
  if (t in constants) return constants[t];

  const analogMatch = /^analogRead\(([^)]+)\)$/.exec(t);
  if (analogMatch) {
    const pin = normalizePinName(analogMatch[1], constants);
    return state.pins[pin]?.analogInput ?? 0;
  }
  const digitalMatch = /^digitalRead\(([^)]+)\)$/.exec(t);
  if (digitalMatch) {
    const pin = normalizePinName(digitalMatch[1], constants);
    return state.pins[pin]?.digitalValue ?? 0;
  }
  const mapMatch = /^map\(([^,]+),([^,]+),([^,]+),([^,]+),([^)]+)\)$/.exec(t);
  if (mapMatch) {
    const val = evalNumericExpr(mapMatch[1], state, constants);
    const inMin = evalNumericExpr(mapMatch[2], state, constants);
    const inMax = evalNumericExpr(mapMatch[3], state, constants);
    const outMin = evalNumericExpr(mapMatch[4], state, constants);
    const outMax = evalNumericExpr(mapMatch[5], state, constants);
    if (inMax === inMin) return outMin;
    return Math.round(((val - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin);
  }
  if (t.includes('/')) {
    const [lhs, rhs] = t.split('/');
    const denom = evalNumericExpr(rhs, state, constants);
    return denom === 0 ? 0 : Math.floor(evalNumericExpr(lhs, state, constants) / denom);
  }
  if (t.includes('+')) {
    const [lhs, rhs] = t.split('+');
    return evalNumericExpr(lhs, state, constants) + evalNumericExpr(rhs, state, constants);
  }
  if (t.includes('-')) {
    const [lhs, rhs] = t.split('-');
    return evalNumericExpr(lhs, state, constants) - evalNumericExpr(rhs, state, constants);
  }
  return 0;
}

function executeStatements(
  stmts: string[],
  state: ArduinoVmState,
  constants: Record<string, number>,
): void {
  for (const stmt of stmts) {
    if (stmt.startsWith('if')) {
      const condMatch = /^if\s*\(([^)]+)\)\s*\{([\s\S]*)\}$/.exec(stmt);
      if (condMatch) {
        const cond = condMatch[1].trim();
        let truthy = false;
        if (cond.includes('==')) {
          const [l, r] = cond.split('==');
          truthy = evalNumericExpr(l, state, constants) === evalNumericExpr(r, state, constants);
        } else if (cond.includes('>')) {
          const [l, r] = cond.split('>');
          truthy = evalNumericExpr(l, state, constants) > evalNumericExpr(r, state, constants);
        } else if (cond.includes('<')) {
          const [l, r] = cond.split('<');
          truthy = evalNumericExpr(l, state, constants) < evalNumericExpr(r, state, constants);
        } else {
          truthy = evalNumericExpr(cond, state, constants) !== 0;
        }
        if (truthy) {
          executeStatements(splitStatements(condMatch[2]), state, constants);
        }
      }
      continue;
    }

    const pinModeMatch = /^pinMode\(([^,]+),\s*([^)]+)\)$/.exec(stmt);
    if (pinModeMatch) {
      const pin = normalizePinName(pinModeMatch[1], constants);
      const modeRaw = pinModeMatch[2].trim();
      const mode =
        modeRaw === 'OUTPUT' || modeRaw === 'INPUT_PULLUP' ? modeRaw : 'INPUT';
      if (state.pins[pin]) {
        state.pins[pin] = {
          ...state.pins[pin],
          mode,
          digitalValue: mode === 'INPUT_PULLUP' ? 1 : state.pins[pin].digitalValue,
        };
      }
      continue;
    }

    const dwMatch = /^digitalWrite\(([^,]+),\s*([^)]+)\)$/.exec(stmt);
    if (dwMatch) {
      const pin = normalizePinName(dwMatch[1], constants);
      const val = evalNumericExpr(dwMatch[2], state, constants) ? 1 : 0;
      if (state.pins[pin]) {
        state.pins[pin] = {
          ...state.pins[pin],
          digitalValue: val,
          pwmValue: val ? 255 : 0,
        };
      }
      continue;
    }

    const awMatch = /^analogWrite\(([^,]+),\s*([^)]+)\)$/.exec(stmt);
    if (awMatch) {
      const pin = normalizePinName(awMatch[1], constants);
      const pwm = Math.max(0, Math.min(255, evalNumericExpr(awMatch[2], state, constants)));
      if (state.pins[pin]) {
        state.pins[pin] = {
          ...state.pins[pin],
          pwmValue: pwm,
          digitalValue: pwm >= 128 ? 1 : 0,
        };
      }
      continue;
    }

    const delayMatch = /^delay\(([^)]+)\)$/.exec(stmt);
    if (delayMatch) {
      state.lastDelayMs = evalNumericExpr(delayMatch[1], state, constants);
      continue;
    }

    const serialBegin = /^Serial\.begin\((\d+)\)$/.exec(stmt);
    if (serialBegin) {
      state.serialOutput.push(`[Serial initialized at ${serialBegin[1]} baud]`);
      continue;
    }

    const serialPrint = /^Serial\.println?\((.*)\)$/.exec(stmt);
    if (serialPrint) {
      const arg = serialPrint[1].trim();
      const strMatch = /^"(.*)"$/.exec(arg);
      const line = strMatch ? strMatch[1] : String(evalNumericExpr(arg, state, constants));
      state.serialOutput.push(line);
      if (state.serialOutput.length > 60) {
        state.serialOutput.shift();
      }
      continue;
    }

    const assignMatch = /^(?:int\s+)?([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(stmt);
    if (assignMatch) {
      state.variables[assignMatch[1]] = evalNumericExpr(assignMatch[2], state, constants);
    }
  }
}

export function stepArduinoVm(
  prevState: ArduinoVmState,
  program: ArduinoProgram,
  runSetup: boolean,
): ArduinoVmState {
  if (program.parseErrors.length > 0) {
    return {
      ...prevState,
      errors: [...program.parseErrors],
    };
  }

  const nextState: ArduinoVmState = {
    ...prevState,
    pins: { ...prevState.pins },
    variables: { ...prevState.variables },
    serialOutput: [...prevState.serialOutput],
    errors: [],
  };

  if (runSetup) {
    executeStatements(program.setupStatements, nextState, program.constants);
  }
  executeStatements(program.loopStatements, nextState, program.constants);
  nextState.cycleCount += 1;
  return nextState;
}
