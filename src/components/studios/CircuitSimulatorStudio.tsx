import { useMemo, useState } from 'react';
import { Play, Plus, Save, Trash2, Zap } from 'lucide-react';
import {
  solveCircuit,
  type CircuitComponent,
  type CircuitComponentType,
} from '../../engines/circuitSolver';
import { DEFAULT_CIRCUIT_PRESETS } from '../../data/catalog';
import { useWorkspace } from '../../context/WorkspaceContext';

export function CircuitSimulatorStudio() {
  const { projects, activeProjectId, saveProject, recordSimulation, reportError, saveStatus } =
    useWorkspace();
  const activeCircuitProject = projects.find(
    (p) => p.id === activeProjectId && p.moduleType === 'circuit',
  );
  const [presetKey, setPresetKey] = useState<string>(() =>
    typeof activeCircuitProject?.payload?.preset === 'string'
      ? activeCircuitProject.payload.preset
      : 'divider',
  );
  const [projectName, setProjectName] = useState<string>(
    activeCircuitProject?.name ?? DEFAULT_CIRCUIT_PRESETS.divider.name,
  );
  const [components, setComponents] = useState<CircuitComponent[]>(() =>
    Array.isArray(activeCircuitProject?.payload?.components)
      ? (activeCircuitProject.payload.components as CircuitComponent[])
      : DEFAULT_CIRCUIT_PRESETS.divider.components,
  );
  const [probePos, setProbePos] = useState<string>('VOUT');
  const [probeRef, setProbeRef] = useState<string>('GND');
  const [runCount, setRunCount] = useState(1);

  // Add component form state
  const [newType, setNewType] = useState<CircuitComponentType>('resistor');
  const [newLabel, setNewLabel] = useState('R3');
  const [newNodeA, setNewNodeA] = useState('VOUT');
  const [newNodeB, setNewNodeB] = useState('GND');
  const [newValue, setNewValue] = useState('4700');

  const analysis = useMemo(() => solveCircuit(components), [components]);

  const allNodes = useMemo(() => {
    const s = new Set<string>(['GND']);
    components.forEach((c) => {
      s.add(c.nodeA);
      s.add(c.nodeB);
    });
    return Array.from(s);
  }, [components]);

  const multimeterV = useMemo(() => {
    if (!analysis.valid) return null;
    const va = analysis.nodeVoltages[probePos] ?? 0;
    const vb = analysis.nodeVoltages[probeRef] ?? 0;
    return Number((va - vb).toFixed(4));
  }, [analysis, probePos, probeRef]);

  const loadPreset = (key: string) => {
    const preset = DEFAULT_CIRCUIT_PRESETS[key];
    if (!preset) return;
    setPresetKey(key);
    setProjectName(preset.name);
    setComponents(preset.components.map((c) => ({ ...c })));
    const firstNonGnd =
      preset.components.find((c) => c.nodeB !== 'GND')?.nodeB ||
      preset.components[0]?.nodeA ||
      'GND';
    setProbePos(firstNonGnd);
    setProbeRef('GND');
  };

  const updateComponentValue = (id: string, value: number, frequencyHz?: number) => {
    setComponents((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, value, ...(frequencyHz !== undefined ? { frequencyHz } : {}) }
          : c,
      ),
    );
  };

  const handleAddComponent = (e: React.FormEvent) => {
    e.preventDefault();
    const numericVal = Number(newValue);
    if (!newLabel.trim() || !newNodeA.trim() || !newNodeB.trim() || Number.isNaN(numericVal)) {
      return;
    }
    const id = `c-${Date.now()}`;
    setComponents((prev) => [
      ...prev,
      {
        id,
        label: newLabel.trim(),
        type: newType,
        nodeA: newNodeA.trim().toUpperCase(),
        nodeB: newNodeB.trim().toUpperCase(),
        value: numericVal,
        frequencyHz: newType === 'voltage_source' ? 0 : undefined,
      },
    ]);
    setNewLabel(`R${components.length + 1}`);
  };

  const handleRunAnalysis = async () => {
    setRunCount((c) => c + 1);
    if (!analysis.valid) {
      await reportError({
        category: 'Electrical Simulation',
        severity: 'HIGH',
        module: 'Circuit Simulator',
        affectedFile: 'src/engines/circuitSolver.ts',
        message: analysis.error || 'Nodal matrix failed to converge.',
      });
      await recordSimulation({
        projectId: `circuit-${presetKey}`,
        projectName,
        moduleType: 'circuit',
        status: 'failed',
        summary: analysis.error || 'Solver failed',
        durationMs: 3,
      });
      return;
    }

    await recordSimulation({
      projectId: `circuit-${presetKey}`,
      projectName,
      moduleType: 'circuit',
      status: 'passed',
      summary: `${analysis.mode} MNA converged · Probe ${probePos}-${probeRef} = ${multimeterV ?? 0} V · Total Power = ${analysis.totalPowerMw} mW`,
      durationMs: 4,
    });
  };

  const handleSave = async () => {
    await saveProject({
      id: `proj-circuit-${presetKey}`,
      name: projectName,
      moduleType: 'circuit',
      description: `${analysis.mode} electrical network with ${components.length} components.`,
      version: runCount,
      payload: { preset: presetKey, components },
    });
  };

  // Oscilloscope SVG polyline calculation
  const oscPaths = useMemo(() => {
    if (!analysis.valid || analysis.waveform.length === 0) return { srcPath: '', loadPath: '', maxV: 12 };
    const w = 540;
    const h = 180;
    const maxV = Math.max(
      1,
      ...analysis.waveform.map((p) => Math.max(Math.abs(p.sourceV), Math.abs(p.loadV))),
    );
    const toPt = (idx: number, val: number) => {
      const x = (idx / Math.max(1, analysis.waveform.length - 1)) * w;
      const y = h / 2 - (val / (maxV * 1.15)) * (h / 2 - 12);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    };
    const srcPath = analysis.waveform.map((p, i) => toPt(i, p.sourceV)).join(' ');
    const loadPath = analysis.waveform.map((p, i) => toPt(i, p.loadV)).join(' ');
    return { srcPath, loadPath, maxV };
  }, [analysis]);

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-6 space-y-6">
      {/* Top Studio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Zap className="w-3.5 h-3.5 text-cyan-500" />
            <span>Software Simulation · Modified Nodal Analysis (MNA)</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
            Electrical Circuit Simulator
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="circuit-preset" className="sr-only">
            Circuit Preset
          </label>
          <select
            id="circuit-preset"
            value={presetKey}
            onChange={(e) => loadPreset(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322] text-slate-900 dark:text-slate-100"
          >
            {Object.entries(DEFAULT_CIRCUIT_PRESETS).map(([k, p]) => (
              <option key={k} value={k}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void handleRunAnalysis()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4" />
            Run DC/AC Analysis
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            {saveStatus === 'saving' ? 'Saving...' : 'Save Project'}
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Control Column */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Network Components ({components.length})
            </h2>
            <div className="space-y-3">
              {components.map((comp) => (
                <div
                  key={comp.id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {comp.label}
                      </p>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        {comp.type} · {comp.nodeA} → {comp.nodeB}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${comp.label}`}
                      onClick={() =>
                        setComponents((prev) => prev.filter((item) => item.id !== comp.id))
                      }
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {comp.type === 'voltage_source' && (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Voltage (V)
                        <input
                          type="number"
                          step="0.5"
                          value={comp.value}
                          onChange={(e) =>
                            updateComponentValue(comp.id, Number(e.target.value), comp.frequencyHz)
                          }
                          className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                        />
                      </label>
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Freq (Hz, 0=DC)
                        <input
                          type="number"
                          min="0"
                          step="100"
                          value={comp.frequencyHz ?? 0}
                          onChange={(e) =>
                            updateComponentValue(comp.id, comp.value, Number(e.target.value))
                          }
                          className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                        />
                      </label>
                    </div>
                  )}

                  {comp.type === 'resistor' && (
                    <label className="block text-xs text-slate-500 dark:text-slate-400">
                      Resistance: <span className="font-mono tabular-nums">{comp.value} Ω</span>
                      <input
                        type="range"
                        min="10"
                        max="10000"
                        step="10"
                        value={Math.min(10000, Math.max(10, comp.value))}
                        onChange={(e) => updateComponentValue(comp.id, Number(e.target.value))}
                        className="mt-1 w-full accent-blue-500"
                      />
                    </label>
                  )}

                  {comp.type === 'capacitor' && (
                    <label className="block text-xs text-slate-500 dark:text-slate-400">
                      Capacitance (µF)
                      <input
                        type="number"
                        step="0.1"
                        min="0.01"
                        value={Number((comp.value * 1e6).toFixed(3))}
                        onChange={(e) =>
                          updateComponentValue(comp.id, Math.max(1e-9, Number(e.target.value) * 1e-6))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      />
                    </label>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Add Component Form */}
          <form
            onSubmit={handleAddComponent}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Add Circuit Component
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-slate-500 dark:text-slate-400">
                Type
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as CircuitComponentType)}
                  className="mt-1 w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="resistor">Resistor (Ω)</option>
                  <option value="capacitor">Capacitor (F)</option>
                  <option value="inductor">Inductor (H)</option>
                  <option value="diode">Diode (Vf=0.7V)</option>
                  <option value="led">LED (Vf=2.0V)</option>
                  <option value="voltage_source">Voltage Source (V)</option>
                </select>
              </label>
              <label className="text-xs text-slate-500 dark:text-slate-400">
                Label
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="text-xs text-slate-500 dark:text-slate-400">
                Node A (+)
                <input
                  type="text"
                  value={newNodeA}
                  onChange={(e) => setNewNodeA(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="text-xs text-slate-500 dark:text-slate-400">
                Node B (-)
                <input
                  type="text"
                  value={newNodeB}
                  onChange={(e) => setNewNodeB(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>
            <div className="flex items-end gap-2">
              <label className="flex-1 text-xs text-slate-500 dark:text-slate-400">
                Value (SI units: Ω, F, H, V)
                <input
                  type="number"
                  step="any"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-blue-600 text-white hover:opacity-90"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </form>
        </div>

        {/* Right Instruments & Telemetry Column */}
        <div className="lg:col-span-7 space-y-5">
          {!analysis.valid && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-300">
              {analysis.error}
            </div>
          )}

          {/* Digital Multimeter + Circuit Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Digital Multimeter
              </p>
              <p className="text-2xl font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                {multimeterV !== null ? `${multimeterV} V` : 'ERR'}
              </p>
              <div className="flex items-center gap-1.5 text-xs">
                <select
                  aria-label="Multimeter positive probe node"
                  value={probePos}
                  onChange={(e) => setProbePos(e.target.value)}
                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
                >
                  {allNodes.map((n) => (
                    <option key={n} value={n}>
                      +{n}
                    </option>
                  ))}
                </select>
                <span>to</span>
                <select
                  aria-label="Multimeter reference probe node"
                  value={probeRef}
                  onChange={(e) => setProbeRef(e.target.value)}
                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
                >
                  {allNodes.map((n) => (
                    <option key={n} value={n}>
                      -{n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Dissipated Power
              </p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {analysis.totalPowerMw} <span className="text-xs font-normal text-slate-400">mW</span>
              </p>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Mode: {analysis.mode} {analysis.frequencyHz > 0 ? `@ ${analysis.frequencyHz} Hz` : ''}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Equivalent Load Resistance
              </p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {analysis.equivalentResistanceOhms !== null
                  ? `${analysis.equivalentResistanceOhms} Ω`
                  : 'N/A'}
              </p>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Run #{runCount}
              </p>
            </div>
          </div>

          {/* Dual-Channel SVG Oscilloscope */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#070B14] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-slate-300">
                Virtual 2-Channel Oscilloscope (±{oscPaths.maxV.toFixed(1)} V scale)
              </span>
              <div className="flex items-center gap-4 font-mono">
                <span className="text-blue-400">CH1: Source V</span>
                <span className="text-cyan-400">CH2: Load Node V</span>
              </div>
            </div>
            <svg
              viewBox="0 0 540 180"
              className="w-full h-44 rounded border border-slate-800 bg-[#050810]"
              role="img"
              aria-label="Oscilloscope voltage waveform trace"
            >
              {[30, 60, 90, 120, 150].map((y) => (
                <line key={y} x1="0" y1={y} x2="540" y2={y} stroke="#1E293B" strokeWidth="1" />
              ))}
              {[90, 180, 270, 360, 450].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="180" stroke="#1E293B" strokeWidth="1" />
              ))}
              <line x1="0" y1="90" x2="540" y2="90" stroke="#334155" strokeWidth="1.2" />
              <text x="6" y="16" fill="#64748B" fontSize="10" fontFamily="monospace">
                +{oscPaths.maxV.toFixed(1)}V
              </text>
              <text x="6" y="86" fill="#64748B" fontSize="10" fontFamily="monospace">
                0V
              </text>
              <text x="6" y="172" fill="#64748B" fontSize="10" fontFamily="monospace">
                -{oscPaths.maxV.toFixed(1)}V
              </text>
              {oscPaths.srcPath && (
                <polyline
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="2"
                  points={oscPaths.srcPath}
                />
              )}
              {oscPaths.loadPath && (
                <polyline
                  fill="none"
                  stroke="#06B6D4"
                  strokeWidth="2.5"
                  points={oscPaths.loadPath}
                />
              )}
            </svg>
          </div>

          {/* Branch Measurements Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Branch Voltage, Current & Power Readout
              </h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {Object.keys(analysis.nodeVoltages).length} nodes solved
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-medium">Component</th>
                    <th className="text-right px-4 py-2.5 font-medium">Drop (V)</th>
                    <th className="text-right px-4 py-2.5 font-medium">Current (mA)</th>
                    <th className="text-right px-4 py-2.5 font-medium">Power (mW)</th>
                    <th className="text-right px-4 py-2.5 font-medium">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums text-xs">
                  {analysis.branchMetrics.map((m) => (
                    <tr key={m.componentId}>
                      <td className="px-4 py-2.5 font-sans font-medium text-slate-900 dark:text-slate-100">
                        {m.label}
                      </td>
                      <td className="px-4 py-2.5 text-right">{m.voltageDropV.toFixed(3)}</td>
                      <td className="px-4 py-2.5 text-right">{m.currentMa.toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-right">{m.powerMw.toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <span
                          className={
                            m.status === 'overpower'
                              ? 'text-rose-500'
                              : m.status === 'conducting'
                                ? 'text-emerald-500'
                                : 'text-slate-400'
                          }
                        >
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
