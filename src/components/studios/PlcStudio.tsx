import { useEffect, useState } from 'react';
import { Activity, Pause, Play, RotateCcw, Save, StepForward } from 'lucide-react';
import {
  createInitialPlcState,
  runPlcScanCycle,
  type PlcRung,
  type PlcState,
} from '../../engines/plcEngine';
import { DEFAULT_PLC_RUNGS } from '../../data/catalog';
import { useWorkspace } from '../../context/WorkspaceContext';

export function PlcStudio() {
  const { saveProject, recordSimulation, reportError } = useWorkspace();
  const [rungs] = useState<PlcRung[]>(DEFAULT_PLC_RUNGS);
  const [plcState, setPlcState] = useState<PlcState>(() => createInitialPlcState());
  const [scanning, setScanning] = useState(false);

  const toggleInput = (addr: string) => {
    setPlcState((prev) => {
      const nextInputs = { ...prev.inputs, [addr]: !prev.inputs[addr] };
      const updated = { ...prev, inputs: nextInputs };
      if (addr === 'I0.2' && nextInputs['I0.2']) {
        void reportError({
          category: 'PLC Simulation',
          severity: 'HIGH',
          module: 'PLC Studio',
          affectedFile: 'src/engines/plcEngine.ts',
          message: 'Thermal Overload Relay (I0.2) tripped during industrial motor scan.',
        });
      }
      return runPlcScanCycle(updated, rungs, 200);
    });
  };

  const stepScan = () => {
    setPlcState((prev) => runPlcScanCycle(prev, rungs, 200));
  };

  useEffect(() => {
    if (!scanning) return;
    const timer = window.setInterval(() => {
      setPlcState((prev) => runPlcScanCycle(prev, rungs, 200));
    }, 200);
    return () => window.clearInterval(timer);
  }, [scanning, rungs]);

  const handleToggleScan = async () => {
    const next = !scanning;
    setScanning(next);
    if (next) {
      await recordSimulation({
        projectId: 'proj-plc-conveyor',
        projectName: 'Automated Conveyor & Motor Starter',
        moduleType: 'plc',
        status: plcState.inputs['I0.2'] ? 'warning' : 'passed',
        summary: `PLC scan running · Q0.0=${plcState.outputs['Q0.0']} · Motor=${plcState.motorRpm} RPM`,
        durationMs: 6,
      });
    }
  };

  const handleSave = async () => {
    await saveProject({
      id: 'proj-plc-conveyor',
      name: 'Automated Conveyor & Motor Starter',
      moduleType: 'plc',
      description: '3-rung IEC ladder logic program with TON timer and CTU batch counter.',
      version: 2,
      payload: { rungs },
    });
  };

  const timerT1 = plcState.timers['T1'];
  const counterC1 = plcState.counters['C1'];

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Activity className="w-3.5 h-3.5 text-cyan-500" />
            <span>Software Simulation · IEC 61131-3 Ladder Logic Scan Cycle</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
            PLC Industrial Automation Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleToggleScan()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
          >
            {scanning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {scanning ? 'Stop PLC Scan' : 'Run Scan Cycle'}
          </button>
          <button
            type="button"
            onClick={stepScan}
            className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            <StepForward className="w-4 h-4" />
            Single Scan
          </button>
          <button
            type="button"
            onClick={() => {
              setScanning(false);
              setPlcState(createInitialPlcState());
            }}
            className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Field Inputs & Industrial Outputs */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Digital Field Inputs (Click to Toggle)
            </h2>
            <div className="space-y-2">
              {[
                { addr: 'I0.0', label: 'Start Motor Pushbutton (NO)' },
                { addr: 'I0.1', label: 'Stop Interlock (Wired NC)' },
                { addr: 'I0.2', label: 'Thermal Overload Fault' },
                { addr: 'I0.3', label: 'Conveyor Part Sensor' },
              ].map((inp) => {
                const active = plcState.inputs[inp.addr];
                return (
                  <button
                    key={inp.addr}
                    type="button"
                    onClick={() => toggleInput(inp.addr)}
                    className={`w-full px-3 py-2.5 rounded-lg border text-left flex items-center justify-between text-xs transition-colors ${
                      active
                        ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span>
                      <span className="font-mono font-semibold mr-2">{inp.addr}</span>
                      {inp.label}
                    </span>
                    <span className="font-mono font-semibold">{active ? '1 (ON)' : '0 (OFF)'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Motor & Contactor Telemetry
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Motor Speed</p>
                <p className="text-xl font-bold font-mono tabular-nums text-cyan-500 mt-1">
                  {plcState.motorRpm} RPM
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Scan Count</p>
                <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                  {plcState.scanCount}
                </p>
              </div>
            </div>
            <div className="space-y-1.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Timer T1 (TON)</span>
                <span className="tabular-nums text-slate-900 dark:text-white">
                  {timerT1.accMs} / {timerT1.presetMs} ms {timerT1.done ? '· DN' : ''}
                </span>
              </div>
              <div className="w-full h-2 rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-cyan-500 transition-all"
                  style={{ width: `${Math.min(100, (timerT1.accMs / timerT1.presetMs) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between pt-2">
                <span className="text-slate-500">Counter C1 (CTU)</span>
                <span className="tabular-nums text-slate-900 dark:text-white">
                  {counterC1.count} / {counterC1.preset} {counterC1.done ? '· DN' : ''}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Ladder Logic Rung Diagram */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#070B14] p-5 space-y-5">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Ladder Diagram · OB1 Main Scan</span>
            <span>Coils Energized: {Object.values(plcState.outputs).filter(Boolean).length} / 3</span>
          </div>

          <div className="space-y-4">
            {rungs.map((rung) => {
              const energized = Boolean(plcState.rungPower[rung.id]);
              return (
                <div
                  key={rung.id}
                  className="rounded-lg border border-slate-800 bg-[#0A101D] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{rung.name}</span>
                    <span
                      className={`font-mono ${
                        energized ? 'text-cyan-400' : 'text-slate-500'
                      }`}
                    >
                      {energized ? '● ENERGIZED' : '○ DE-ENERGIZED'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="text-cyan-500 font-bold">|L1|</span>
                    {rung.inputs.map((el) => (
                      <div key={el.id} className="flex items-center gap-2">
                        <span className={`h-0.5 w-4 ${energized ? 'bg-cyan-400' : 'bg-slate-600'}`} />
                        <div
                          className={`px-3 py-2 rounded border ${
                            energized
                              ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-300'
                              : 'border-slate-700 bg-slate-900 text-slate-300'
                          }`}
                        >
                          <div className="text-[10px] text-slate-400">{el.type} · {el.address}</div>
                          <div>
                            {el.type === 'NO'
                              ? `-[ ]-`
                              : el.type === 'NC'
                                ? `-[/]-`
                                : `[${el.type}]`}
                            {' '}
                            {el.label}
                          </div>
                        </div>
                      </div>
                    ))}
                    <span className={`flex-1 h-0.5 min-w-[20px] ${energized ? 'bg-cyan-400' : 'bg-slate-600'}`} />
                    <div
                      className={`px-3 py-2 rounded border ${
                        plcState.outputs[rung.output.address]
                          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <div className="text-[10px]">{rung.output.address}</div>
                      <div>-( )- {rung.output.label}</div>
                    </div>
                    <span className="text-slate-500 font-bold">|N|</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
