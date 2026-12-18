import { useMemo, useState } from 'react';
import { CheckCircle2, Layers, Plus, RotateCw, Save, ShieldAlert } from 'lucide-react';
import {
  getAbsolutePadPosition,
  runPcbDrcErc,
  snapToGrid,
  type PcbBoard,
  type PcbComponent,
} from '../../engines/pcbEngine';
import { DEFAULT_PCB_BOARD } from '../../data/catalog';
import { useWorkspace } from '../../context/WorkspaceContext';

export function PcbDesignerStudio() {
  const { saveProject, recordSimulation, reportError } = useWorkspace();
  const [board, setBoard] = useState<PcbBoard>(DEFAULT_PCB_BOARD);
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_PCB_BOARD.components[0].id);
  const [showTop, setShowTop] = useState(true);
  const [showBottom, setShowBottom] = useState(true);
  const [showSilk, setShowSilk] = useState(true);
  const [activeLayer, setActiveLayer] = useState<'top_copper' | 'bottom_copper'>('top_copper');

  // Add trace form
  const [traceNet, setTraceNet] = useState('UART_TX');
  const [traceX1, setTraceX1] = useState('40');
  const [traceY1, setTraceY1] = useState('29');
  const [traceX2, setTraceX2] = useState('68');
  const [traceY2, setTraceY2] = useState('29');

  const report = useMemo(() => runPcbDrcErc(board), [board]);
  const selectedComp = board.components.find((c) => c.id === selectedId) ?? null;

  const moveSelected = (dx: number, dy: number) => {
    if (!selectedComp) return;
    setBoard((prev) => ({
      ...prev,
      components: prev.components.map((c) =>
        c.id === selectedComp.id
          ? { ...c, x: snapToGrid(c.x + dx, 1), y: snapToGrid(c.y + dy, 1) }
          : c,
      ),
    }));
  };

  const rotateSelected = () => {
    if (!selectedComp) return;
    setBoard((prev) => ({
      ...prev,
      components: prev.components.map((c) =>
        c.id === selectedComp.id
          ? { ...c, rotation: ((c.rotation + 90) % 360) as PcbComponent['rotation'] }
          : c,
      ),
    }));
  };

  const addPassiveFootprint = () => {
    const idx = board.components.length + 1;
    const comp: PcbComponent = {
      id: `comp-${Date.now()}`,
      designator: `R${idx}`,
      footprint: '0805',
      x: snapToGrid(50, 2),
      y: snapToGrid(20 + (idx % 4) * 6, 2),
      width: 6,
      height: 3.5,
      rotation: 0,
      layer: activeLayer,
      pads: [
        { id: `p1-${idx}`, label: '1', dx: -2.2, dy: 0, net: 'UART_TX' },
        { id: `p2-${idx}`, label: '2', dx: 2.2, dy: 0, net: 'GND' },
      ],
    };
    setBoard((prev) => ({ ...prev, components: [...prev.components, comp] }));
    setSelectedId(comp.id);
  };

  const handleAddTrace = (e: React.FormEvent) => {
    e.preventDefault();
    const x1 = Number(traceX1);
    const y1 = Number(traceY1);
    const x2 = Number(traceX2);
    const y2 = Number(traceY2);
    if ([x1, y1, x2, y2].some((v) => Number.isNaN(v))) return;
    setBoard((prev) => ({
      ...prev,
      traces: [
        ...prev.traces,
        {
          id: `tr-${Date.now()}`,
          net: traceNet.trim() || 'NET1',
          layer: activeLayer,
          widthMm: 0.4,
          x1,
          y1,
          x2,
          y2,
        },
      ],
    }));
  };

  const handleRunDrc = async () => {
    if (!report.passed) {
      await reportError({
        category: 'PCB Simulation',
        severity: 'HIGH',
        module: 'PCB Designer',
        affectedFile: 'src/engines/pcbEngine.ts',
        message: `DRC detected ${report.errorCount} layout error(s): ${report.violations[0]?.message}`,
      });
    }
    await recordSimulation({
      projectId: 'proj-pcb-esp32-node',
      projectName: 'ESP32 Telemetry Carrier v2',
      moduleType: 'pcb',
      status: report.passed ? (report.warningCount > 0 ? 'warning' : 'passed') : 'failed',
      summary: `ERC/DRC: ${report.errorCount} error(s), ${report.warningCount} warning(s) · ${report.routedNetCount}/${report.netCount} nets routed`,
      durationMs: 7,
    });
  };

  const handleSave = async () => {
    await saveProject({
      id: 'proj-pcb-esp32-node',
      name: 'ESP32 Telemetry Carrier v2',
      moduleType: 'pcb',
      description: `${board.widthMm}x${board.heightMm}mm 2-layer PCB with ${board.components.length} components and ${board.traces.length} copper traces.`,
      version: 3,
      payload: board as unknown as Record<string, unknown>,
    });
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Layers className="w-3.5 h-3.5 text-cyan-500" />
            <span>Software Simulation · Multi-Layer PCB Layout & ERC/DRC</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
            PCB Design & Verification Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addPassiveFootprint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Plus className="w-4 h-4" />
            Place 0805 Resistor
          </button>
          <button
            type="button"
            onClick={() => void handleRunDrc()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
          >
            Run ERC / DRC Check
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Save className="w-4 h-4" />
            Save Board
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Layer & Inspector Column */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Layer Stackup & Visibility
            </h2>
            <div className="space-y-2 text-sm">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300">Top Copper (F.Cu)</span>
                <input
                  type="checkbox"
                  checked={showTop}
                  onChange={(e) => setShowTop(e.target.checked)}
                  className="accent-rose-500"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300">Bottom Copper (B.Cu)</span>
                <input
                  type="checkbox"
                  checked={showBottom}
                  onChange={(e) => setShowBottom(e.target.checked)}
                  className="accent-blue-500"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300">Silkscreen (F.SilkS)</span>
                <input
                  type="checkbox"
                  checked={showSilk}
                  onChange={(e) => setShowSilk(e.target.checked)}
                  className="accent-cyan-500"
                />
              </label>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Active Routing Layer</p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveLayer('top_copper')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md ${
                    activeLayer === 'top_copper'
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Top Copper
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLayer('bottom_copper')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md ${
                    activeLayer === 'bottom_copper'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Bottom Copper
                </button>
              </div>
            </div>
          </div>

          {selectedComp && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Selected: {selectedComp.designator} ({selectedComp.footprint})
                </h3>
                <button
                  type="button"
                  onClick={rotateSelected}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Rotate 90°
                </button>
              </div>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                X: {selectedComp.x} mm · Y: {selectedComp.y} mm · Rot: {selectedComp.rotation}°
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => moveSelected(-2, 0)}
                  className="px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Left -2
                </button>
                <button
                  type="button"
                  onClick={() => moveSelected(2, 0)}
                  className="px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Right +2
                </button>
                <button
                  type="button"
                  onClick={() => moveSelected(0, -2)}
                  className="px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Up -2
                </button>
                <button
                  type="button"
                  onClick={() => moveSelected(0, 2)}
                  className="px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Down +2
                </button>
              </div>
            </div>
          )}

          {/* Add Trace Form */}
          <form
            onSubmit={handleAddTrace}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Route Copper Trace (mm)
            </h3>
            <label className="block text-xs text-slate-500 dark:text-slate-400">
              Net Name
              <input
                type="text"
                value={traceNet}
                onChange={(e) => setTraceNet(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              <label className="text-xs text-slate-500">
                X1
                <input
                  type="number"
                  value={traceX1}
                  onChange={(e) => setTraceX1(e.target.value)}
                  className="mt-1 w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="text-xs text-slate-500">
                Y1
                <input
                  type="number"
                  value={traceY1}
                  onChange={(e) => setTraceY1(e.target.value)}
                  className="mt-1 w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="text-xs text-slate-500">
                X2
                <input
                  type="number"
                  value={traceX2}
                  onChange={(e) => setTraceX2(e.target.value)}
                  className="mt-1 w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="text-xs text-slate-500">
                Y2
                <input
                  type="number"
                  value={traceY2}
                  onChange={(e) => setTraceY2(e.target.value)}
                  className="mt-1 w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
            </div>
            <button
              type="submit"
              className="w-full py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-blue-600 text-white"
            >
              Add Copper Segment
            </button>
          </form>
        </div>

        {/* Right Interactive PCB Viewport & ERC/DRC Diagnostics */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#050810] p-4">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-3">
              <span>Board Outline: {board.widthMm} × {board.heightMm} mm · Min Clearance: {board.minClearanceMm} mm</span>
              <span>Nets Routed: {report.routedNetCount} / {report.netCount}</span>
            </div>
            <svg
              viewBox={`0 0 ${board.widthMm} ${board.heightMm}`}
              className="w-full aspect-[10/7] rounded border border-emerald-500/40 bg-[#071612] cursor-crosshair"
              data-testid="pcb-canvas"
              role="img"
              aria-label="Interactive PCB layout viewport"
            >
              {/* Grid lines every 10mm */}
              {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((gx) => (
                <line key={`gx-${gx}`} x1={gx} y1="0" x2={gx} y2={board.heightMm} stroke="#13332B" strokeWidth="0.15" />
              ))}
              {[10, 20, 30, 40, 50, 60].map((gy) => (
                <line key={`gy-${gy}`} x1="0" y1={gy} x2={board.widthMm} y2={gy} stroke="#13332B" strokeWidth="0.15" />
              ))}

              {/* Bottom Copper Traces */}
              {showBottom &&
                board.traces
                  .filter((t) => t.layer === 'bottom_copper')
                  .map((tr) => (
                    <line
                      key={tr.id}
                      x1={tr.x1}
                      y1={tr.y1}
                      x2={tr.x2}
                      y2={tr.y2}
                      stroke="#3B82F6"
                      strokeWidth={tr.widthMm * 1.4}
                      strokeLinecap="round"
                      opacity="0.85"
                    />
                  ))}

              {/* Top Copper Traces */}
              {showTop &&
                board.traces
                  .filter((t) => t.layer === 'top_copper')
                  .map((tr) => (
                    <line
                      key={tr.id}
                      x1={tr.x1}
                      y1={tr.y1}
                      x2={tr.x2}
                      y2={tr.y2}
                      stroke="#F43F5E"
                      strokeWidth={tr.widthMm * 1.4}
                      strokeLinecap="round"
                    />
                  ))}

              {/* Vias */}
              {board.vias.map((v) => (
                <g key={v.id}>
                  <circle cx={v.x} cy={v.y} r="0.9" fill="#EAB308" />
                  <circle cx={v.x} cy={v.y} r="0.4" fill="#071612" />
                </g>
              ))}

              {/* Components & Pads */}
              {board.components.map((comp) => {
                const isSelected = comp.id === selectedId;
                const w = comp.rotation === 90 || comp.rotation === 270 ? comp.height : comp.width;
                const h = comp.rotation === 90 || comp.rotation === 270 ? comp.width : comp.height;
                return (
                  <g
                    key={comp.id}
                    onClick={() => setSelectedId(comp.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={comp.x - w / 2}
                      y={comp.y - h / 2}
                      width={w}
                      height={h}
                      fill="#1E293B"
                      fillOpacity="0.7"
                      stroke={isSelected ? '#22D3EE' : '#94A3B8'}
                      strokeWidth={isSelected ? '0.5' : '0.25'}
                    />
                    {comp.pads.map((pad) => {
                      const pos = getAbsolutePadPosition(comp, pad);
                      return (
                        <circle
                          key={pad.id}
                          cx={pos.x}
                          cy={pos.y}
                          r="0.95"
                          fill="#F59E0B"
                          stroke="#0F172A"
                          strokeWidth="0.15"
                        />
                      );
                    })}
                    {showSilk && (
                      <text
                        x={comp.x}
                        y={comp.y + 0.8}
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize="2.4"
                        fontFamily="monospace"
                      >
                        {comp.designator}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* ERC / DRC Report */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {report.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-rose-500" />
                )}
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  ERC / DRC Rule Verification
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {report.errorCount} Errors · {report.warningCount} Warnings
              </span>
            </div>

            {report.violations.length === 0 ? (
              <p className="text-sm text-emerald-600 dark:text-emerald-400">
                All electrical rule and design clearance checks passed.
              </p>
            ) : (
              <div className="space-y-2">
                {report.violations.map((v) => (
                  <div
                    key={v.id}
                    className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <span
                        className={`font-mono font-semibold ${
                          v.severity === 'ERROR' ? 'text-rose-500' : 'text-amber-500'
                        }`}
                      >
                        {v.rule}
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 mt-0.5">{v.message}</p>
                    </div>
                    {v.x !== undefined && v.y !== undefined && (
                      <span className="font-mono text-slate-400 whitespace-nowrap">
                        ({v.x.toFixed(1)}, {v.y.toFixed(1)})
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
