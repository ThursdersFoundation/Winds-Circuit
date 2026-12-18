import { useEffect, useMemo, useState } from 'react';
import { Cpu, Play, RotateCcw, Save, Square, StepForward } from 'lucide-react';
import {
  createInitialArduinoState,
  parseArduinoSketch,
  stepArduinoVm,
  type ArduinoBoardModel,
  type ArduinoVmState,
} from '../../engines/arduinoInterpreter';
import { ARDUINO_SKETCHES } from '../../data/catalog';
import { useWorkspace } from '../../context/WorkspaceContext';

export function ArduinoLabStudio() {
  const { saveProject, recordSimulation, reportError } = useWorkspace();
  const [board, setBoard] = useState<ArduinoBoardModel>('uno');
  const [sketchKey, setSketchKey] = useState<string>('blink_serial');
  const [code, setCode] = useState<string>(ARDUINO_SKETCHES.blink_serial.code);
  const [analogA0, setAnalogA0] = useState<number>(640);
  const [running, setRunning] = useState<boolean>(false);
  const [vmState, setVmState] = useState<ArduinoVmState>(() =>
    createInitialArduinoState('uno'),
  );

  const parsed = useMemo(() => parseArduinoSketch(code), [code]);

  const handleAnalogChange = (val: number) => {
    setAnalogA0(val);
    setVmState((prev) => ({
      ...prev,
      pins: {
        ...prev.pins,
        A0: { ...prev.pins['A0'], analogInput: val },
      },
    }));
  };

  const executeStep = (runSetup: boolean) => {
    setVmState((prev) => {
      const prepared: ArduinoVmState = {
        ...prev,
        pins: {
          ...prev.pins,
          A0: { ...prev.pins['A0'], analogInput: analogA0 },
        },
      };
      return stepArduinoVm(prepared, parsed, runSetup);
    });
  };

  const handleUploadAndRun = async () => {
    if (parsed.parseErrors.length > 0) {
      setRunning(false);
      await reportError({
        category: 'Arduino Simulation',
        severity: 'MEDIUM',
        module: 'Arduino Lab',
        affectedFile: 'src/engines/arduinoInterpreter.ts',
        message: parsed.parseErrors[0],
      });
      return;
    }
    const fresh = createInitialArduinoState(board);
    fresh.pins['A0'].analogInput = analogA0;
    const afterFirstCycle = stepArduinoVm(fresh, parsed, true);
    setVmState(afterFirstCycle);
    setRunning(true);

    await recordSimulation({
      projectId: 'proj-arduino-pwm',
      projectName: `Arduino ${board.toUpperCase()} Sketch`,
      moduleType: 'arduino',
      status: 'passed',
      summary: `Uploaded ${ARDUINO_SKETCHES[sketchKey]?.title || 'Custom Sketch'} · D13=${afterFirstCycle.pins['D13']?.digitalValue ?? 0}`,
      durationMs: 3,
    });
  };

  useEffect(() => {
    if (!running) return;
    const delayMs = Math.max(300, Math.min(1500, vmState.lastDelayMs || 450));
    const timer = window.setInterval(() => {
      executeStep(false);
    }, delayMs);
    return () => window.clearInterval(timer);
  });

  const handleBoardChange = (nextBoard: ArduinoBoardModel) => {
    setRunning(false);
    setBoard(nextBoard);
    const init = createInitialArduinoState(nextBoard);
    init.pins['A0'].analogInput = analogA0;
    setVmState(init);
  };

  const handleSave = async () => {
    await saveProject({
      id: 'proj-arduino-pwm',
      name: 'Arduino PWM Sensor Controller',
      moduleType: 'arduino',
      description: `Arduino ${board.toUpperCase()} C++ sketch with serial telemetry.`,
      version: 4,
      payload: { board, code },
    });
  };

  const d13Active = vmState.pins['D13']?.digitalValue === 1;
  const d9Pwm = vmState.pins['D9']?.pwmValue ?? 0;
  const d5Pwm = vmState.pins['D5']?.pwmValue ?? 0;

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Cpu className="w-3.5 h-3.5 text-cyan-500" />
            <span>Software Simulation · Arduino C++ Sketch Parser & GPIO VM</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
            Arduino Simulation Lab
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Arduino Board"
            value={board}
            onChange={(e) => handleBoardChange(e.target.value as ArduinoBoardModel)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322] text-slate-900 dark:text-slate-100"
          >
            <option value="uno">Arduino Uno</option>
            <option value="mega">Arduino Mega 2560</option>
            <option value="nano">Arduino Nano</option>
          </select>

          <select
            aria-label="Sample Sketch"
            value={sketchKey}
            onChange={(e) => {
              const k = e.target.value;
              setSketchKey(k);
              setCode(ARDUINO_SKETCHES[k].code);
              setRunning(false);
            }}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322] text-slate-900 dark:text-slate-100"
          >
            {Object.entries(ARDUINO_SKETCHES).map(([k, s]) => (
              <option key={k} value={k}>
                {s.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void handleUploadAndRun()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
          >
            <Play className="w-4 h-4" />
            Upload & Run
          </button>

          <button
            type="button"
            onClick={() => executeStep(vmState.cycleCount === 0)}
            className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            <StepForward className="w-4 h-4" />
            Step
          </button>

          <button
            type="button"
            onClick={() => setRunning(false)}
            className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            <Square className="w-3.5 h-3.5" />
            Stop
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
        </div>
      </div>

      {parsed.parseErrors.length > 0 && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-500 font-mono">
          Compile Error: {parsed.parseErrors.join(' ')}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Code Editor */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>sketch_{board}.ino</span>
            <span>Cycles: {vmState.cycleCount}</span>
          </div>
          <textarea
            aria-label="Arduino Sketch Code Editor"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            className="flex-1 min-h-[380px] p-4 font-mono text-xs leading-relaxed bg-[#070B14] text-slate-100 focus:outline-none resize-none"
          />
        </div>

        {/* Right Board Hardware & Serial Monitor */}
        <div className="lg:col-span-6 space-y-5">
          {/* Interactive Board Visualization + A0 Slider */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Virtual {board.toUpperCase()} Hardware Bench
              </h2>
              <button
                type="button"
                onClick={() => handleBoardChange(board)}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Board
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">Built-in LED (D13)</p>
                <p
                  className={`text-lg font-bold font-mono ${
                    d13Active ? 'text-amber-400' : 'text-slate-400'
                  }`}
                >
                  {d13Active ? '● HIGH (5V)' : '○ LOW (0V)'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">PWM D9 / D5 Duty</p>
                <p className="text-lg font-bold font-mono tabular-nums text-cyan-500">
                  {Math.round((Math.max(d9Pwm, d5Pwm) / 255) * 100)}% ({Math.max(d9Pwm, d5Pwm)})
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">Analog Input A0</p>
                <p className="text-lg font-bold font-mono tabular-nums text-blue-500">
                  {analogA0} <span className="text-xs text-slate-400">/ 1023</span>
                </p>
              </div>
            </div>

            <label className="block text-xs text-slate-500 dark:text-slate-400">
              Potentiometer A0 Input ({((analogA0 / 1023) * 5).toFixed(2)} V)
              <input
                type="range"
                min="0"
                max="1023"
                step="1"
                value={analogA0}
                onChange={(e) => handleAnalogChange(Number(e.target.value))}
                className="mt-1 w-full accent-blue-500"
              />
            </label>

            {/* Pin Status Matrix */}
            <div className="grid grid-cols-6 gap-1.5 pt-2">
              {Object.values(vmState.pins)
                .slice(0, 12)
                .map((p) => (
                  <div
                    key={p.pin}
                    className={`px-2 py-1.5 rounded text-center font-mono text-xs border ${
                      p.digitalValue === 1
                        ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    <div>{p.pin}</div>
                    <div className="text-[10px]">{p.digitalValue === 1 ? 'HIGH' : 'LOW'}</div>
                  </div>
                ))}
            </div>
          </div>

          {/* Serial Monitor */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#070B14] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span>Serial Monitor</span>
              <span>{vmState.serialOutput.length} lines</span>
            </div>
            <div className="h-44 overflow-y-auto rounded border border-slate-800 bg-[#050810] p-3 font-mono text-xs text-emerald-400 space-y-1">
              {vmState.serialOutput.length === 0 ? (
                <p className="text-slate-500">Click Upload & Run to stream Serial.println output.</p>
              ) : (
                vmState.serialOutput.map((line, i) => <div key={`${i}-${line}`}>{line}</div>)
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
