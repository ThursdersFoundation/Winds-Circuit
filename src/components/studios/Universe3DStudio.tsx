import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Box,
  Cable,
  Camera,
  CheckCircle2,
  Cpu,
  Download,
  History,
  Layers,
  MousePointer,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Trash2,
  Undo2,
  UploadCloud,
  AlertTriangle,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  compileUniverseCircuit,
  createHistory,
  DEFAULT_UNIVERSE_WORKSPACES,
  getAllUniverseComponents,
  getUniverseComponentSpec,
  LAB_ENVIRONMENT_THEMES,
  pushHistory,
  redoHistory,
  undoHistory,
  WIRE_COLORS,
  type LabEnvironmentThemeId,
  type PlacedComponent3D,
  type UniverseCategory,
  type WireColorKey,
  type WorkspaceState3D,
} from '../../engines/universeGraph';
import {
  createInitialArduinoState,
  parseArduinoSketch,
  stepArduinoVm,
} from '../../engines/arduinoInterpreter';
import { UniverseCanvas3D, type CameraPreset } from '../universe/UniverseCanvas3D';
import { SchematicView2D } from '../universe/SchematicView2D';
import { PublishProjectModal } from '../PublishProjectModal';

const CATEGORIES: Array<'All' | UniverseCategory> = [
  'All',
  'Passives',
  'Semiconductors',
  'Microcontrollers',
  'PCB Components',
  'Sensors & IoT',
  'Electrical & Power',
  'Prototyping',
];

export function Universe3DStudio() {
  const {
    theme,
    activeProjectId,
    activeUniverseWorkspace,
    setActiveUniverseWorkspace,
    saveProject,
    saveProjectVersion,
    listProjectVersions,
    restoreProjectVersion,
    projectVersions,
    recordSimulation,
    setActiveNav,
  } = useWorkspace();

  const [history, setHistory] = useState(() => createHistory(activeUniverseWorkspace));
  const workspace = history.present;

  // Sync when external navigation loads a different 3D workspace
  useEffect(() => {
    setHistory(createHistory(activeUniverseWorkspace));
  }, [activeUniverseWorkspace]);

  const commitWorkspace = (next: WorkspaceState3D) => {
    setHistory((prev) => pushHistory(prev, next));
  };

  const [viewMode, setViewMode] = useState<'3d' | 'schematic'>('3d');
  const [activeTool, setActiveTool] = useState<'select' | 'wire'>('select');
  const [wireColor, setWireColor] = useState<WireColorKey>('yellow');
  const [pendingWireStart, setPendingWireStart] = useState<{
    instanceId: string;
    pinId: string;
    label: string;
  } | null>(null);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(
    workspace.components[0]?.instanceId ?? null,
  );
  const [libraryOpen, setLibraryOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<'props' | 'scope' | 'arduino' | 'versions'>('props');
  const [categoryFilter, setCategoryFilter] = useState<'All' | UniverseCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cameraPresetTrigger, setCameraPresetTrigger] = useState<{ preset: CameraPreset; seq: number }>({
    preset: 'iso',
    seq: 0,
  });

  // Simulation + Arduino MCU VM state
  const [simRunning, setSimRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [mcuVm, setMcuVm] = useState(() => createInitialArduinoState('uno'));
  const [mcuNotice, setMcuNotice] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);

  // Run Arduino VM step on initial code load or upload
  const runMcuProgram = (code: string) => {
    const program = parseArduinoSketch(code);
    if (program.parseErrors.length > 0) {
      setMcuNotice(program.parseErrors[0]);
      return;
    }
    const base = createInitialArduinoState('uno');
    const nextVm = stepArduinoVm(base, program, true);
    setMcuVm(nextVm);
    setMcuNotice(`Compiled & stepped cycle #${nextVm.cycleCount}.`);
  };

  useEffect(() => {
    runMcuProgram(workspace.arduinoCode);
  }, []);

  // Derive live GPIO pin voltages from MCU VM when running
  const mcuPinVoltages = useMemo(() => {
    if (!simRunning) return {};
    const map: Record<string, number> = {};
    for (const [pinName, st] of Object.entries(mcuVm.pins)) {
      if (st.mode === 'OUTPUT' || st.pwmValue > 0 || st.digitalValue > 0) {
        map[pinName] = Number(((st.pwmValue / 255) * 5).toFixed(2));
      }
    }
    return map;
  }, [mcuVm, simRunning]);

  const simResult = useMemo(
    () => compileUniverseCircuit(workspace, mcuPinVoltages),
    [workspace, mcuPinVoltages],
  );

  const selectedComp =
    workspace.components.find((c) => c.instanceId === selectedInstanceId) ?? null;
  const selectedSpec = selectedComp ? getUniverseComponentSpec(selectedComp.typeId) : undefined;

  const catalogItems = useMemo(() => {
    const all = getAllUniverseComponents();
    return all.filter((item) => {
      const catOk = categoryFilter === 'All' || item.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [categoryFilter, searchQuery]);

  const spawnComponent = (typeId: string) => {
    const spec = getUniverseComponentSpec(typeId);
    if (!spec) return;
    const count = workspace.components.length;
    const gx = ((count % 5) - 2) * 2.5;
    const gz = (Math.floor(count / 5) - 1) * 2.5;
    const instanceId = `${spec.shortName.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString().slice(-4)}`;
    const newComp: PlacedComponent3D = {
      instanceId,
      typeId,
      label: `${spec.shortName} ${count + 1}`,
      position: [gx, 0, gz],
      rotationYDeg: 0,
      scale: 1,
      props: {
        value: spec.defaultValue,
        color: spec.defaultColor,
        closed: true,
        wiper: 0.5,
      },
    };
    commitWorkspace({
      ...workspace,
      components: [...workspace.components, newComp],
    });
    setSelectedInstanceId(instanceId);
  };

  const handleMoveComponent = (instanceId: string, newPos: [number, number, number]) => {
    commitWorkspace({
      ...workspace,
      components: workspace.components.map((c) =>
        c.instanceId === instanceId ? { ...c, position: newPos } : c,
      ),
    });
  };

  const handlePinClick = (instanceId: string, pinId: string, label: string) => {
    if (!pendingWireStart) {
      setPendingWireStart({ instanceId, pinId, label });
      return;
    }
    if (pendingWireStart.instanceId === instanceId && pendingWireStart.pinId === pinId) {
      setPendingWireStart(null);
      return;
    }
    const wireId = `w-${Date.now()}`;
    commitWorkspace({
      ...workspace,
      wires: [
        ...workspace.wires,
        {
          id: wireId,
          fromInstanceId: pendingWireStart.instanceId,
          fromPinId: pendingWireStart.pinId,
          toInstanceId: instanceId,
          toPinId: pinId,
          color: wireColor,
        },
      ],
    });
    setPendingWireStart(null);
  };

  const updateSelectedProp = (patch: Partial<PlacedComponent3D> & { propsPatch?: Partial<PlacedComponent3D['props']> }) => {
    if (!selectedComp) return;
    commitWorkspace({
      ...workspace,
      components: workspace.components.map((c) =>
        c.instanceId === selectedComp.instanceId
          ? {
              ...c,
              ...patch,
              props: { ...c.props, ...(patch.propsPatch ?? {}) },
            }
          : c,
      ),
    });
  };

  const deleteSelectedComponent = () => {
    if (!selectedComp) return;
    commitWorkspace({
      ...workspace,
      components: workspace.components.filter((c) => c.instanceId !== selectedComp.instanceId),
      wires: workspace.wires.filter(
        (w) =>
          w.fromInstanceId !== selectedComp.instanceId &&
          w.toInstanceId !== selectedComp.instanceId,
      ),
    });
    setSelectedInstanceId(null);
  };

  const handleSaveWorkspace = async () => {
    const targetId = activeProjectId?.startsWith('proj-universe')
      ? activeProjectId
      : 'proj-universe-uno-motor';
    await saveProject({
      id: targetId,
      name: workspace.name,
      moduleType: 'universe3d',
      description: workspace.notes || '3D Electronics Universe hardware assembly.',
      version: (projectVersions[targetId]?.[0]?.version ?? 0) + 1,
      payload: workspace as unknown as Record<string, unknown>,
    });
    const ver = await saveProjectVersion(
      targetId,
      `3D Bench (${workspace.components.length} parts, ${workspace.wires.length} wires)`,
      workspace as unknown as Record<string, unknown>,
    );
    await recordSimulation({
      projectId: targetId,
      projectName: workspace.name,
      moduleType: 'universe3d',
      status: simResult.valid ? 'passed' : 'warning',
      summary: simResult.valid
        ? `3D Bench solved · Vbus ${simResult.multimeter.busVoltageV}V · Itot ${simResult.multimeter.totalCurrentMa}mA`
        : simResult.issues[0]?.title || 'Circuit validation incomplete',
      durationMs: 6,
    });
    setSaveNotice(`Saved v${ver.version} snapshot.`);
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const handleExportBomAndNetlist = () => {
    const pkg = {
      platform: 'WindsCircuit 3D Electronics Universe',
      exportedAt: new Date().toISOString(),
      workspaceName: workspace.name,
      billOfMaterials: workspace.components.map((c) => ({
        designator: c.label,
        typeId: c.typeId,
        spec: getUniverseComponentSpec(c.typeId)?.name,
        value: c.props.value,
        unit: getUniverseComponentSpec(c.typeId)?.unit,
      })),
      netMap: simResult.netMap,
      wires: workspace.wires,
    };
    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workspace.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-pcb-netlist.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentProjectKey = activeProjectId?.startsWith('proj-universe')
    ? activeProjectId
    : 'proj-universe-uno-motor';
  const versionsList = projectVersions[currentProjectKey] ?? [];

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] min-h-[620px] bg-slate-100 dark:bg-[#060911]">
      {/* TOP ENGINEERING WORKSPACE BAR */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B101D] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-label="Toggle component library drawer"
            onClick={() => setLibraryOpen((v) => !v)}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {libraryOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          <select
            aria-label="Load starter 3D workspace"
            value=""
            onChange={(e) => {
              const preset = DEFAULT_UNIVERSE_WORKSPACES[e.target.value];
              if (preset) {
                setActiveUniverseWorkspace(preset);
                setPendingWireStart(null);
              }
            }}
            className="max-w-[190px] truncate px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium"
          >
            <option value="" disabled>
              Load Bench: {workspace.name}
            </option>
            <option value="arduino_led_motor">Arduino Uno + LED & DC Motor Rig</option>
            <option value="esp32_iot_sensor">ESP32 DevKit + MQ-2 & PIR Rig</option>
            <option value="dc_relay_stage">9V Battery + SPDT Relay Stage</option>
          </select>

          {/* Physical 3D vs Schematic Mode Toggle */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                viewMode === '3d'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              Physical 3D
            </button>
            <button
              type="button"
              onClick={() => setViewMode('schematic')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                viewMode === 'schematic'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Schematic 2D
            </button>
          </div>

          {/* Select/Move vs Wire Tool */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setActiveTool('select');
                setPendingWireStart(null);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                activeTool === 'select'
                  ? 'bg-slate-800 text-white dark:bg-cyan-500 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <MousePointer className="w-3.5 h-3.5" />
              Move
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('wire')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                activeTool === 'wire'
                  ? 'bg-slate-800 text-white dark:bg-cyan-500 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Cable className="w-3.5 h-3.5" />
              Wire
            </button>
          </div>

          {/* Color-coded wire selector */}
          <select
            aria-label="Wire insulation color"
            value={wireColor}
            onChange={(e) => setWireColor(e.target.value as WireColorKey)}
            className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {Object.values(WIRE_COLORS).map((wc) => (
              <option key={wc.key} value={wc.key}>
                {wc.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-label="Undo edit"
            disabled={history.past.length === 0}
            onClick={() => setHistory((h) => undoHistory(h))}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Redo edit"
            disabled={history.future.length === 0}
            onClick={() => setHistory((h) => redoHistory(h))}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSaveWorkspace()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>
          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 whitespace-nowrap"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Publish
          </button>
          <button
            type="button"
            aria-label="Toggle properties inspector"
            onClick={() => setInspectorOpen((v) => !v)}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {inspectorOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT DRAWER: PHYSICAL 3D COMPONENT LIBRARY */}
        {libraryOpen && (
          <aside className="w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B101D] flex flex-col min-h-0">
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 3D parts (Uno, ESP32...)"
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <select
                aria-label="Filter component category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | UniverseCategory)}
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {catalogItems.map((item) => (
                <button
                  key={item.typeId}
                  type="button"
                  onClick={() => spawnComponent(item.typeId)}
                  className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500/60 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.shortName}
                    </span>
                    <Plus className="w-3.5 h-3.5 text-blue-500 shrink-0 opacity-75 group-hover:opacity-100" />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate mt-0.5">
                    {item.category} · {item.packageName}
                  </p>
                </button>
              ))}
            </div>
          </aside>
        )}

        {/* CENTER VIEWPORT (3D WEBGL OR 2D SCHEMATIC) */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Dedicated Viewport Simulation & Camera Bar (never overlaps 2D schematic or 3D meshes) */}
          <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSimRunning((r) => !r)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-semibold ${
                  simRunning
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {simRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {simRunning ? 'Pause' : 'Simulate'}
              </button>
              <button
                type="button"
                aria-label="Reset simulation"
                onClick={() => {
                  setSimRunning(true);
                  runMcuProgram(workspace.arduinoCode);
                }}
                className="p-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-slate-600 dark:text-slate-300">
                Vbus {simResult.multimeter.busVoltageV}V · I {simResult.multimeter.totalCurrentMa}mA ·{' '}
                {simResult.multimeter.totalPowerMw}mW
              </span>
            </div>

            {viewMode === '3d' && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5 text-slate-400 mr-0.5" />
                  {(['iso', 'top', 'front', 'side'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCameraPresetTrigger((p) => ({ preset, seq: p.seq + 1 }))}
                      className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[11px] uppercase hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <select
                  aria-label="3D Laboratory Environment Theme"
                  value={workspace.environment}
                  onChange={(e) =>
                    commitWorkspace({
                      ...workspace,
                      environment: e.target.value as LabEnvironmentThemeId,
                    })
                  }
                  className="px-2 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {LAB_ENVIRONMENT_THEMES.map((env) => (
                    <option key={env.id} value={env.id}>
                      {env.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex-1 relative min-w-0 min-h-0">
            {viewMode === '3d' ? (
              <UniverseCanvas3D
                components={workspace.components}
                wires={workspace.wires}
                environmentId={workspace.environment}
                appTheme={theme}
                selectedInstanceId={selectedInstanceId}
                activeTool={activeTool}
                pendingWireStart={pendingWireStart}
                snapToGrid={workspace.snapToGrid}
                gridStep={workspace.gridStep}
                simRunning={simRunning}
                simSpeed={simSpeed}
                simResult={simResult}
                cameraPresetTrigger={cameraPresetTrigger}
                onSelectComponent={setSelectedInstanceId}
                onMoveComponent={handleMoveComponent}
                onPinClick={handlePinClick}
              />
            ) : (
              <SchematicView2D
                simResult={simResult}
                selectedInstanceId={selectedInstanceId}
                onSelectComponent={setSelectedInstanceId}
              />
            )}

            {/* Pending Wire Banner */}
            {pendingWireStart && (
              <div className="absolute top-3 right-3 z-10 rounded-lg border border-cyan-500 bg-[#0D1322] text-cyan-300 px-3 py-1.5 text-xs font-mono shadow-md">
                Wiring from {pendingWireStart.label} — click target terminal pin
              </div>
            )}

            {/* Save Notice */}
            {saveNotice && (
              <div className="absolute bottom-3 left-3 z-10 rounded-lg border border-emerald-500 bg-[#0D1322] text-emerald-400 px-3 py-1.5 text-xs shadow-md flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {saveNotice}
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B101D] px-3 py-1 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
            Electrical Simulation (MNA Solver) · Firmware Emulation (Arduino VM) · Visual Animation (3D Rotors/LEDs)
          </div>
        </div>

        {/* RIGHT DRAWER: INSPECTOR / OSCILLOSCOPE / ARDUINO & PCB / VERSIONS */}
        {inspectorOpen && (
          <aside className="w-80 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B101D] flex flex-col min-h-0">
            <div className="grid grid-cols-4 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold">
              {(
                [
                  { id: 'props', label: 'Inspect' },
                  { id: 'scope', label: 'Scope' },
                  { id: 'arduino', label: 'MCU/PCB' },
                  { id: 'versions', label: 'Versions' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setInspectorTab(t.id);
                    if (t.id === 'versions') void listProjectVersions(currentProjectKey);
                  }}
                  className={`py-2.5 text-center border-b-2 transition-colors ${
                    inspectorTab === t.id
                      ? 'border-blue-600 text-blue-600 dark:text-cyan-400'
                      : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* TAB 1: COMPONENT PROPERTIES */}
              {inspectorTab === 'props' && (
                <>
                  {selectedComp && selectedSpec ? (
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                        <div>
                          <p className="text-xs font-mono text-cyan-500">{selectedSpec.category}</p>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {selectedSpec.name}
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-0.5">{selectedSpec.voltageRating}</p>
                        </div>
                        <button
                          type="button"
                          aria-label="Delete selected component"
                          onClick={deleteSelectedComponent}
                          className="p-1.5 rounded text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <label className="block text-xs text-slate-500">
                        Designator / Label
                        <input
                          type="text"
                          value={selectedComp.label}
                          onChange={(e) => updateSelectedProp({ label: e.target.value })}
                          className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>

                      <label className="block text-xs text-slate-500">
                        Electrical Value ({selectedSpec.unit})
                        <input
                          type="number"
                          step="any"
                          value={selectedComp.props.value}
                          onChange={(e) =>
                            updateSelectedProp({ propsPatch: { value: Number(e.target.value) || 0 } })
                          }
                          className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>

                      {selectedSpec.electricalKind === 'led' && (
                        <label className="block text-xs text-slate-500">
                          LED Emission Color
                          <select
                            value={selectedComp.props.color || '#ef4444'}
                            onChange={(e) =>
                              updateSelectedProp({ propsPatch: { color: e.target.value } })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="#ef4444">Red (625nm)</option>
                            <option value="#22c55e">Green (525nm)</option>
                            <option value="#22d3ee">Cyan / Ice Blue</option>
                            <option value="#3b82f6">Royal Blue (470nm)</option>
                            <option value="#f59e0b">Amber (590nm)</option>
                            <option value="#f8fafc">Cool White</option>
                          </select>
                        </label>
                      )}

                      {(selectedSpec.electricalKind === 'switch' || selectedSpec.electricalKind === 'button') && (
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedProp({ propsPatch: { closed: !(selectedComp.props.closed ?? true) } })
                          }
                          className={`w-full py-2 text-xs font-semibold rounded-lg ${
                            selectedComp.props.closed !== false
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-700 text-slate-200'
                          }`}
                        >
                          Switch State: {selectedComp.props.closed !== false ? 'CLOSED (ON)' : 'OPEN (OFF)'}
                        </button>
                      )}

                      {/* Transform controls */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedProp({
                              rotationYDeg: (selectedComp.rotationYDeg + 90) % 360,
                            })
                          }
                          className="inline-flex items-center justify-center gap-1 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          Rotate +90° ({selectedComp.rotationYDeg}°)
                        </button>
                        <label className="flex items-center justify-between px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700">
                          <span>Scale</span>
                          <input
                            type="number"
                            min={0.5}
                            max={2.5}
                            step={0.1}
                            value={selectedComp.scale}
                            onChange={(e) =>
                              updateSelectedProp({ scale: Math.max(0.5, Number(e.target.value) || 1) })
                            }
                            className="w-12 bg-transparent text-right font-mono"
                          />
                        </label>
                      </div>

                      {/* Quick Pin-to-Pin Wiring List */}
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Physical Pins (Click two pins to wire)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedSpec.pins.map((pin) => {
                            const isPending =
                              pendingWireStart?.instanceId === selectedComp.instanceId &&
                              pendingWireStart?.pinId === pin.id;
                            return (
                              <button
                                key={pin.id}
                                type="button"
                                onClick={() => handlePinClick(selectedComp.instanceId, pin.id, `${selectedComp.label}:${pin.label}`)}
                                className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors ${
                                  isPending
                                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                                    : 'border-slate-300 dark:border-slate-700 hover:border-blue-500'
                                }`}
                              >
                                {pin.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Connected wires */}
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Connected Wires
                        </p>
                        {workspace.wires
                          .filter(
                            (w) =>
                              w.fromInstanceId === selectedComp.instanceId ||
                              w.toInstanceId === selectedComp.instanceId,
                          )
                          .map((w) => (
                            <div
                              key={w.id}
                              className="flex items-center justify-between text-[11px] font-mono px-2 py-1 rounded bg-slate-100 dark:bg-slate-900"
                            >
                              <span className="truncate">
                                {w.fromPinId} → {w.toPinId} ({w.color})
                              </span>
                              <button
                                type="button"
                                aria-label="Remove wire"
                                onClick={() =>
                                  commitWorkspace({
                                    ...workspace,
                                    wires: workspace.wires.filter((x) => x.id !== w.id),
                                  })
                                }
                                className="text-rose-500 hover:underline ml-2"
                              >
                                Cut
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 space-y-2">
                      <p>Select any 3D component on the bench to inspect electrical specs, rotate, or wire terminals.</p>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={workspace.snapToGrid}
                          onChange={(e) =>
                            commitWorkspace({ ...workspace, snapToGrid: e.target.checked })
                          }
                        />
                        Snap-to-Grid ({workspace.gridStep} units)
                      </label>
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: OSCILLOSCOPE & VALIDATION */}
              {inspectorTab === 'scope' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-cyan-500" />
                      Electrical Rule & Netlist Check
                    </h3>
                    {simResult.issues.length === 0 ? (
                      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-500">
                        All nets solved cleanly ({simResult.analysis.branchMetrics.length} branches).
                      </div>
                    ) : (
                      simResult.issues.map((iss) => (
                        <div
                          key={iss.id}
                          className={`rounded-lg border p-2.5 text-xs space-y-0.5 ${
                            iss.severity === 'error'
                              ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                              : 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                          }`}
                        >
                          <p className="font-semibold flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {iss.title}
                          </p>
                          <p className="opacity-90">{iss.detail}</p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* SVG Oscilloscope */}
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>Oscilloscope Ch1/Ch2</span>
                      <span className="text-cyan-400">{simResult.analysis.mode}</span>
                    </div>
                    <svg viewBox="0 0 240 80" className="w-full h-20">
                      <line x1="0" y1="40" x2="240" y2="40" stroke="#1e293b" strokeWidth="1" />
                      {simResult.analysis.waveform.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#22d3ee"
                          strokeWidth="1.8"
                          points={simResult.analysis.waveform
                            .map((pt, i) => {
                              const x = (i / Math.max(1, simResult.analysis.waveform.length - 1)) * 240;
                              const maxV = Math.max(5, simResult.multimeter.busVoltageV);
                              const y = 40 - (pt.loadV / maxV) * 32;
                              return `${x.toFixed(1)},${y.toFixed(1)}`;
                            })
                            .join(' ')}
                        />
                      )}
                    </svg>
                  </div>

                  {/* Branch Metrics */}
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Live Branch Telemetry
                    </h4>
                    {simResult.analysis.branchMetrics.map((m) => (
                      <div
                        key={m.componentId}
                        className="flex items-center justify-between text-[11px] font-mono p-2 rounded border border-slate-200 dark:border-slate-800"
                      >
                        <span className="truncate max-w-[120px]">{m.label}</span>
                        <span className="text-cyan-500">
                          {m.voltageDropV}V · {m.currentMa}mA
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: ARDUINO FIRMWARE & PCB EXPORT */}
              {inspectorTab === 'arduino' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-cyan-500" />
                      Arduino / MCU Firmware
                    </h3>
                    <button
                      type="button"
                      onClick={() => runMcuProgram(workspace.arduinoCode)}
                      className="px-2.5 py-1 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-500"
                    >
                      Run MCU
                    </button>
                  </div>
                  <textarea
                    rows={9}
                    value={workspace.arduinoCode}
                    onChange={(e) =>
                      commitWorkspace({ ...workspace, arduinoCode: e.target.value })
                    }
                    className="w-full p-2.5 text-[11px] font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100"
                  />
                  {mcuNotice && (
                    <p className="text-[11px] font-mono text-cyan-500">{mcuNotice}</p>
                  )}
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 p-2.5 text-[11px] font-mono text-emerald-400 max-h-24 overflow-y-auto">
                    {mcuVm.serialOutput.length === 0
                      ? '[Serial Monitor Ready]'
                      : mcuVm.serialOutput.map((line, i) => <div key={i}>{line}</div>)}
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                      PCB Export & Engineering Bridge
                    </h4>
                    <button
                      type="button"
                      onClick={handleExportBomAndNetlist}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export BOM & Netlist Package (.json)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveNav('pcb')}
                      className="w-full py-2 text-xs font-medium rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700"
                    >
                      Open PCB Layout Editor
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 4: VERSION HISTORY */}
              {inspectorTab === 'versions' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-cyan-500" />
                      Project Version Snapshots
                    </h3>
                    <button
                      type="button"
                      onClick={() => void handleSaveWorkspace()}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded bg-blue-600 text-white"
                    >
                      + Snapshot
                    </button>
                  </div>
                  {versionsList.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Click Save or + Snapshot to create immutable restorable versions of your 3D circuit.
                    </p>
                  ) : (
                    versionsList.map((ver) => (
                      <div
                        key={ver.id}
                        className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="font-bold text-cyan-500">v{ver.version}</span>
                          <span className="text-slate-500">{ver.createdAt.slice(11, 19)}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{ver.note}</p>
                        <button
                          type="button"
                          onClick={() => void restoreProjectVersion(currentProjectKey, ver)}
                          className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
                        >
                          Restore Version
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      <PublishProjectModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        sourceProjectId={currentProjectKey}
        initialTitle={workspace.name}
        initialSummary={workspace.notes}
        moduleType="universe3d"
        payload={workspace as unknown as Record<string, unknown>}
      />
    </div>
  );
}
