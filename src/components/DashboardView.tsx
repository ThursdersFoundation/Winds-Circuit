import { ArrowRight, Box, Layers, Radio, Cpu, Activity, Zap, AlertTriangle } from 'lucide-react';
import { useWorkspace, type NavSection } from '../context/WorkspaceContext';

const QUICK_TOOLS: Array<{ id: NavSection; label: string; detail: string; icon: typeof Layers }> = [
  { id: 'universe3d', label: '3D Universe', detail: '3D assembly & wired sim', icon: Box },
  { id: 'pcb', label: 'PCB Designer', detail: 'Multi-layer layout & ERC/DRC', icon: Layers },
  { id: 'iot', label: 'IoT Studio', detail: 'ESP32 / ESP8266 & MQTT', icon: Radio },
  { id: 'arduino', label: 'Arduino Lab', detail: 'Uno / Mega / Nano VM', icon: Cpu },
  { id: 'plc', label: 'PLC Studio', detail: 'Ladder logic & timers', icon: Activity },
  { id: 'circuit', label: 'Circuit Simulator', detail: 'MNA solver & oscilloscope', icon: Zap },
];

export function DashboardView() {
  const {
    projects,
    simulations,
    errorLogs,
    user,
    firestoreConnected,
    serverProviders,
    setActiveNav,
    setActiveProjectId,
  } = useWorkspace();

  const pcbCount = projects.filter((p) => p.moduleType === 'pcb').length;
  const arduinoCount = projects.filter((p) => p.moduleType === 'arduino').length;
  const iotCount = projects.filter((p) => p.moduleType === 'iot').length;
  const plcCount = projects.filter((p) => p.moduleType === 'plc').length;
  const openErrors = errorLogs.filter((e) => e.status !== 'resolved');

  const anyPhoneProviderConfigured =
    serverProviders.telegram || serverProviders.whatsapp || serverProviders.sms;

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Engineering Control Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {user
              ? `Signed in as ${user.email} · Cloud sync active`
              : 'Working in local draft workspace · Sign in via Account for cloud persistence'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveNav('projects')}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
        >
          Manage All Projects
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Projects', value: projects.length },
          { label: 'Saved PCBs', value: pcbCount },
          { label: 'Arduino Labs', value: arduinoCount },
          { label: 'IoT Nodes', value: iotCount },
          { label: 'PLC Programs', value: plcCount },
          { label: 'Simulations', value: simulations.length },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Launch Strip */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Quick Access to Simulation Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {QUICK_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveNav(tool.id)}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 hover:border-blue-500/60 transition-colors flex flex-col justify-between gap-3"
              >
                <Icon className="w-5 h-5 text-cyan-500" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {tool.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{tool.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Recent Simulations + System & Error Monitoring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Simulation History
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {simulations.length} recorded
            </span>
          </div>

          {simulations.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              No simulations executed yet. Launch any studio to run an analysis.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {simulations.slice(0, 6).map((sim) => (
                <div key={sim.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="uppercase font-mono">{sim.moduleType}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          sim.status === 'passed'
                            ? 'text-emerald-500 font-medium'
                            : sim.status === 'warning'
                              ? 'text-amber-500 font-medium'
                              : 'text-rose-500 font-medium'
                        }
                      >
                        {sim.status === 'passed'
                          ? '● Passed'
                          : sim.status === 'warning'
                            ? '▲ Warning'
                            : '✖ Failed'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{sim.durationMs} ms</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {sim.projectName}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{sim.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProjectId(sim.projectId);
                      setActiveNav(sim.moduleType);
                    }}
                    className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0 mt-1"
                  >
                    Reopen
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-5">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Platform Status & Integrations
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
                <span className="text-slate-600 dark:text-slate-400">Cloud Database (Firestore)</span>
                <span
                  className={
                    firestoreConnected
                      ? 'text-emerald-500 font-mono text-xs'
                      : 'text-amber-500 font-mono text-xs'
                  }
                >
                  {firestoreConnected ? '● Connected' : '▲ Offline / Local'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
                <span className="text-slate-600 dark:text-slate-400">Simulation Mode</span>
                <span className="text-cyan-500 font-mono text-xs">Software Simulation</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-slate-600 dark:text-slate-400">Phone Error Alerts</span>
                <span
                  className={
                    anyPhoneProviderConfigured
                      ? 'text-emerald-500 font-mono text-xs'
                      : 'text-slate-400 font-mono text-xs'
                  }
                >
                  {anyPhoneProviderConfigured ? '● Provider Ready' : 'Not Configured'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Recent Errors ({openErrors.length} open)
              </h3>
              <button
                type="button"
                onClick={() => setActiveNav('settings')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline"
              >
                Error Log
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-2">
              {errorLogs.slice(0, 3).map((err) => (
                <div
                  key={err.id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-amber-500">{err.severity}</span>
                    <span className="text-slate-500 dark:text-slate-400">{err.module}</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
                    {err.message}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
