import { useState } from 'react';
import {
  Download,
  FolderPlus,
  History,
  Lock,
  RotateCcw,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { EngineeringProjectRecord, ModuleType, ProjectVersionRecord } from '../data/catalog';
import { DEFAULT_UNIVERSE_WORKSPACES, type WorkspaceState3D } from '../engines/universeGraph';
import { PublishProjectModal } from './PublishProjectModal';

export function ProjectsView() {
  const {
    user,
    isProfileComplete,
    projects,
    saveProject,
    deleteProject,
    projectVersions,
    listProjectVersions,
    saveProjectVersion,
    restoreProjectVersion,
    setActiveNav,
    setActiveProjectId,
    setActiveUniverseWorkspace,
    exportBackupJson,
    restoreBackupJson,
    saveStatus,
    saveError,
  } = useWorkspace();

  const [filterModule, setFilterModule] = useState<'all' | ModuleType>('all');
  const [newName, setNewName] = useState('');
  const [newModule, setNewModule] = useState<ModuleType>('universe3d');
  const [newDesc, setNewDesc] = useState('');
  const [restoreFeedback, setRestoreFeedback] = useState<string | null>(null);

  const [versionDrawerProject, setVersionDrawerProject] = useState<EngineeringProjectRecord | null>(null);
  const [snapshotNote, setSnapshotNote] = useState('');
  const [versionStatus, setVersionStatus] = useState<string | null>(null);
  const [publishTarget, setPublishTarget] = useState<EngineeringProjectRecord | null>(null);

  const visibleProjects =
    filterModule === 'all' ? projects : projects.filter((p) => p.moduleType === filterModule);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const id = `proj-${newModule}-${Date.now()}`;
    const payload: Record<string, unknown> =
      newModule === 'universe3d'
        ? ({
            ...DEFAULT_UNIVERSE_WORKSPACES.arduino_led_motor,
            name: newName.trim(),
            notes: newDesc.trim() || 'Custom 3D Electronics Universe assembly.',
          } as unknown as Record<string, unknown>)
        : {};
    await saveProject({
      id,
      name: newName.trim(),
      moduleType: newModule,
      description: newDesc.trim() || `Custom ${newModule.toUpperCase()} simulation project.`,
      version: 1,
      payload,
    });
    setNewName('');
    setNewDesc('');
  };

  const handleOpenProject = (proj: EngineeringProjectRecord) => {
    setActiveProjectId(proj.id);
    if (
      proj.moduleType === 'universe3d' &&
      Array.isArray(proj.payload?.components) &&
      Array.isArray(proj.payload?.wires)
    ) {
      setActiveUniverseWorkspace(proj.payload as unknown as WorkspaceState3D);
    }
    setActiveNav(proj.moduleType);
  };

  const handleOpenVersionDrawer = async (proj: EngineeringProjectRecord) => {
    setVersionDrawerProject(proj);
    setVersionStatus(null);
    setSnapshotNote('');
    await listProjectVersions(proj.id);
  };

  const handleCreateSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionDrawerProject) return;
    const snap = await saveProjectVersion(
      versionDrawerProject.id,
      snapshotNote.trim() || `Manual snapshot v${versionDrawerProject.version + 1}`,
      versionDrawerProject.payload,
    );
    setSnapshotNote('');
    setVersionStatus(`Saved snapshot v${snap.version}.`);
  };

  const handleRestoreVersion = async (projId: string, ver: ProjectVersionRecord) => {
    await restoreProjectVersion(projId, ver);
    setVersionStatus(`Restored snapshot v${ver.version} as current project state.`);
  };

  const handleDownloadVersion = (proj: EngineeringProjectRecord, ver: ProjectVersionRecord) => {
    const blob = new Blob([JSON.stringify({ project: proj.name, version: ver }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proj.id}-v${ver.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `windscircuit-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = restoreBackupJson(text);
    setRestoreFeedback(res.message);
  };

  const canPublishDirectly = Boolean(user && user.emailVerified && isProfileComplete);
  const drawerVersions = versionDrawerProject ? projectVersions[versionDrawerProject.id] ?? [] : [];

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            My Engineering Projects
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Persistent 3D assemblies, schematics, PCB layouts, Arduino sketches, PLC programs, version snapshots, and community publishing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 mr-2">
            Sync: {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'error' ? 'Error' : 'Saved'}
          </span>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            Export Backup JSON
          </button>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Restore Backup
            <input
              type="file"
              accept="application/json"
              onChange={(e) => void handleRestoreFile(e)}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {saveError && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500">
          {saveError}
        </div>
      )}
      {restoreFeedback && (
        <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-3 text-xs text-cyan-500">
          {restoreFeedback}
        </div>
      )}

      {/* Create Project Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-4">
          <label className="block text-xs text-slate-500 dark:text-slate-400">
            New Project Name
            <input
              type="text"
              required
              placeholder="e.g., Buck Converter 12V-5V"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </label>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-slate-500 dark:text-slate-400">
            Studio Module
            <select
              value={newModule}
              onChange={(e) => setNewModule(e.target.value as ModuleType)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="universe3d">3D Universe</option>
              <option value="circuit">Circuit</option>
              <option value="pcb">PCB</option>
              <option value="iot">IoT</option>
              <option value="arduino">Arduino</option>
              <option value="plc">PLC</option>
            </select>
          </label>
        </div>
        <div className="md:col-span-4">
          <label className="block text-xs text-slate-500 dark:text-slate-400">
            Description
            <input
              type="text"
              placeholder="Brief technical objective..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </label>
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
          >
            <FolderPlus className="w-4 h-4" />
            Create
          </button>
        </div>
      </form>

      {/* Filter Segmented Bar */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 w-fit">
        {(['all', 'universe3d', 'circuit', 'pcb', 'iot', 'arduino', 'plc'] as const).map((mod) => (
          <button
            key={mod}
            type="button"
            onClick={() => setFilterModule(mod)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md uppercase transition-colors ${
              filterModule === mod
                ? 'bg-white dark:bg-[#1A2336] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {mod === 'universe3d' ? '3D Universe' : mod}
          </button>
        ))}
      </div>

      {/* Project List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleProjects.map((proj) => (
          <div
            key={proj.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
                <span className="uppercase text-cyan-600 dark:text-cyan-400">
                  {proj.moduleType === 'universe3d' ? '3D Universe' : proj.moduleType}
                </span>
                <span>
                  v{proj.version} · {proj.storageSource === 'cloud' ? 'Cloud' : 'Local Draft'}
                </span>
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {proj.name}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {proj.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleOpenProject(proj)}
                className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
              >
                Open in Studio
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Version history for ${proj.name}`}
                  onClick={() => void handleOpenVersionDrawer(proj)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <History className="w-3 h-3" />
                  Versions
                </button>
                <button
                  type="button"
                  aria-label={`Publish ${proj.name}`}
                  title={
                    canPublishDirectly
                      ? 'Publish to WindsCircuit Community'
                      : 'Sign in & complete Engineer Profile to publish'
                  }
                  onClick={() => setPublishTarget(proj)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 hover:border-blue-500/60"
                >
                  {canPublishDirectly ? (
                    <UploadCloud className="w-3 h-3 text-blue-500" />
                  ) : (
                    <Lock className="w-3 h-3 text-amber-500" />
                  )}
                  Publish
                </button>
                <button
                  type="button"
                  aria-label={`Delete project ${proj.name}`}
                  onClick={() => void deleteProject(proj.id)}
                  className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Version History Modal */}
      {versionDrawerProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Version History for ${versionDrawerProject.name}`}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-white dark:bg-[#0D1322] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Version History · {versionDrawerProject.name}
                </h2>
                <p className="text-xs text-slate-500 font-mono">
                  Current active version: v{versionDrawerProject.version}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close version history"
                onClick={() => setVersionDrawerProject(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSnapshot} className="flex gap-2">
              <input
                type="text"
                placeholder="Snapshot note (e.g., Added 220Ω LED limiter)..."
                value={snapshotNote}
                onChange={(e) => setSnapshotNote(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
              >
                Save Snapshot
              </button>
            </form>

            {versionStatus && <p className="text-xs text-cyan-500">{versionStatus}</p>}

            <div className="max-h-72 overflow-y-auto space-y-2">
              {drawerVersions.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No saved snapshots yet. Click Save Snapshot to record a restore point.
                </p>
              ) : (
                drawerVersions.map((ver) => (
                  <div
                    key={ver.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        v{ver.version} · {ver.note}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">
                        {new Date(ver.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadVersion(versionDrawerProject, ver)}
                        className="px-2 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRestoreVersion(versionDrawerProject.id, ver)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded bg-blue-600 text-white hover:bg-blue-500"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {publishTarget && (
        <PublishProjectModal
          open={Boolean(publishTarget)}
          onClose={() => setPublishTarget(null)}
          sourceProjectId={publishTarget.id}
          initialTitle={publishTarget.name}
          initialSummary={publishTarget.description}
          moduleType={publishTarget.moduleType}
          payload={publishTarget.payload}
        />
      )}
    </div>
  );
}
