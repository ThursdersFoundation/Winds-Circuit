import { useState } from 'react';
import { ArrowRight, Cpu, Layers, Radio, Terminal, Activity } from 'lucide-react';
import { useWorkspace, type NavSection } from '../context/WorkspaceContext';

interface StudioShowcaseCard {
  id: NavSection;
  title: string;
  meta: string;
  description: string;
  image?: string;
  icon: typeof Layers;
}

const SHOWCASE_MODULES: StudioShowcaseCard[] = [
  {
    id: 'pcb',
    title: 'PCB Designer & ERC/DRC',
    meta: 'Multi-Layer · Copper Routing · Rule Check',
    description:
      'Lay out dual-sided copper boards, snap footprints to metric grids, place vias, and validate netlist clearances.',
    image: '/src/assets/images/module_pcb_layout_1797600533934.jpg',
    icon: Layers,
  },
  {
    id: 'iot',
    title: 'IoT Studio & MQTT Telemetry',
    meta: 'ESP32 · ESP8266 · Live Sensor Broker',
    description:
      'Simulate Wi-Fi microcontrollers, environmental sensors, and MQTT pub/sub streams with threshold alerts.',
    image: '/src/assets/images/module_iot_hardware_1797600533389.jpg',
    icon: Radio,
  },
  {
    id: 'plc',
    title: 'PLC Ladder Logic Studio',
    meta: 'IEC 61131-3 · TON Timers · CTU Counters',
    description:
      'Program relay contacts, motor interlocks, and industrial automation sequences with deterministic scan cycles.',
    image: '/src/assets/images/module_plc_rack_1797600534956.jpg',
    icon: Activity,
  },
];

export function HomeView() {
  const { setActiveNav, projects, simulations } = useWorkspace();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedCards, setFailedCards] = useState<Record<string, boolean>>({});

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-10 space-y-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <p className="text-xs font-mono tracking-wide text-cyan-600 dark:text-cyan-400">
            WindsCircuit Engineering Platform
          </p>
          <h1 className="text-4xl lg:text-[3.25rem] font-bold leading-[1.1] tracking-tight text-slate-900 dark:text-white text-balance">
            Design. Connect. Simulate. Engineer the Future.
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
            WindsCircuit unifies multi-layer PCB layout, SPICE-grade nodal circuit analysis,
            Arduino firmware execution, ESP32/ESP8266 IoT telemetry, and IEC ladder logic in one
            browser-native engineering workbench.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveNav('universe3d')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              Launch 3D Electronics Universe
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('community')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap shrink-0"
            >
              Explore Community
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[300px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_circuit_workbench_1797600531377.jpg"
                alt="Multi-layer printed circuit board assembly on an engineering test bench"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-900 to-blue-950 text-slate-300">
                <Cpu className="w-12 h-12 text-cyan-400 mb-3" />
                <p className="text-sm font-medium">WindsCircuit Hardware Simulation Workbench</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Full-width 4-column Key Platform Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-slate-200 dark:border-slate-800 py-6">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Simulation Studios</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            6 Integrated
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">3D Lab · PCB · IoT · Arduino · PLC · MNA</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Workspace Projects</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {projects.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Auto-saved schematics & code</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Recorded Simulation Runs</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {simulations.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Deterministic solver logs</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Solver & Validation</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            Software Sim
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Client MNA + Rule Checkers</p>
        </div>
      </section>

      {/* Core Hardware & Automation Studios */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
              Hardware & Industrial Simulation Studios
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Every module runs an interactive deterministic engine—no static mockups.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav('library')}
            className="text-sm font-medium text-blue-600 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0"
          >
            Browse Component Library
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SHOWCASE_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.id}
                className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
                  {mod.image && !failedCards[mod.id] ? (
                    <img
                      src={mod.image}
                      alt={mod.title}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedCards((p) => ({ ...p, [mod.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-900 text-cyan-400">
                      <Icon className="w-10 h-10" />
                    </div>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{mod.meta}</p>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {mod.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {mod.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNav(mod.id)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-cyan-400 hover:underline self-start"
                  >
                    Open {mod.title.split('&')[0].trim()}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Secondary Firmware & Electrical Analysis Row */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Terminal className="w-4 h-4 text-cyan-500" />
              <span>Arduino Uno · Mega · Nano</span>
            </div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
              Arduino Firmware Lab
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Write C++ sketches, drive PWM outputs and LEDs, inject analog voltage on A0, and
              inspect real-time Serial Monitor logs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav('arduino')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-cyan-400 hover:underline self-start"
          >
            Launch Arduino Lab
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Cpu className="w-4 h-4 text-blue-500" />
              <span>Modified Nodal Analysis · DC & AC Oscilloscope</span>
            </div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
              Electrical Circuit Simulator
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Analyze resistor, capacitor, inductor, and diode/LED topologies with live nodal
              voltages, branch currents, power dissipation, and multi-channel oscilloscope waveforms.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav('circuit')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-cyan-400 hover:underline self-start"
          >
            Launch Circuit Simulator
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
