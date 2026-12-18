import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Box,
  Check,
  Code2,
  Copy,
  Flag,
  Heart,
  Layers,
  Lock,
  MessageSquare,
  Search,
  Share2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  COMMUNITY_CATEGORIES,
  type ProjectCommentRecord,
  type PublishedProjectRecord,
  type UserProfileRecord,
} from '../data/catalog';
import {
  compileUniverseCircuit,
  getUniverseComponentSpec,
  type WorkspaceState3D,
} from '../engines/universeGraph';
import { UniverseCanvas3D, type CameraPreset } from './universe/UniverseCanvas3D';
import { SchematicView2D } from './universe/SchematicView2D';

type SortOption = 'likes' | 'newest';

function isUniversePayload(payload: Record<string, unknown>): payload is WorkspaceState3D & Record<string, unknown> {
  return Array.isArray(payload?.components) && Array.isArray(payload?.wires);
}

export function CommunityView() {
  const {
    theme,
    user,
    isProfileComplete,
    publishedProjects,
    selectedCommunityProjectId,
    setSelectedCommunityProjectId,
    likedProjectIds,
    savedProjectIds,
    followingUids,
    toggleLikeProject,
    toggleBookmarkProject,
    toggleFollowCreator,
    fetchPublicProfile,
    listComments,
    addComment,
    submitReport,
    setActiveUniverseWorkspace,
    setActiveNav,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | string>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [sortBy, setSortBy] = useState<SortOption>('likes');

  // Detail state
  const [detailMode, setDetailMode] = useState<'3d' | 'schematic'>('3d');
  const [detailTab, setDetailTab] = useState<'overview' | 'netlist' | 'code' | 'comments'>('overview');
  const [cameraPresetTrigger, setCameraPresetTrigger] = useState<{ preset: CameraPreset; seq: number }>({
    preset: 'iso',
    seq: 0,
  });
  const [selectedPreviewCompId, setSelectedPreviewCompId] = useState<string | null>(null);
  const [comments, setComments] = useState<ProjectCommentRecord[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [commentNotice, setCommentNotice] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  // Creator profile drawer
  const [creatorDrawerOpen, setCreatorDrawerOpen] = useState(false);
  const [creatorProfile, setCreatorProfile] = useState<UserProfileRecord | null>(null);
  const [creatorLoading, setCreatorLoading] = useState(false);

  // Report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<
    'unsafe_wiring' | 'spam' | 'misleading' | 'harassment' | 'copyright'
  >('unsafe_wiring');
  const [reportDetails, setReportDetails] = useState('');
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const selectedProject = useMemo(
    () => publishedProjects.find((p) => p.id === selectedCommunityProjectId) ?? null,
    [publishedProjects, selectedCommunityProjectId],
  );

  // Keep URL query parameter synchronized when viewing a project detail
  useEffect(() => {
    const url = new URL(window.location.href);
    if (selectedProject) {
      url.searchParams.set('project', selectedProject.id);
    } else {
      url.searchParams.delete('project');
    }
    window.history.replaceState({}, '', url.toString());
  }, [selectedProject]);

  // Load comments when project opens
  useEffect(() => {
    if (!selectedProject) {
      setComments([]);
      return;
    }
    setDetailMode('3d');
    setDetailTab('overview');
    setCommentNotice(null);
    setActionNotice(null);
    setSelectedPreviewCompId(null);
    let active = true;
    void listComments(selectedProject.id).then((list) => {
      if (active) setComments(list);
    });
    return () => {
      active = false;
    };
  }, [selectedProject?.id, listComments]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = publishedProjects.filter((p) => {
      if (p.visibility === 'private' && p.ownerId !== user?.uid) return false;
      const catOk = categoryFilter === 'All' || p.category === categoryFilter;
      const diffOk = difficultyFilter === 'All' || p.difficulty === difficultyFilter;
      const queryOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q));
      return catOk && diffOk && queryOk;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'likes') {
        return b.likesCount - a.likesCount;
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [publishedProjects, searchQuery, categoryFilter, difficultyFilter, sortBy, user?.uid]);

  const handleOpenCreator = async (proj: PublishedProjectRecord) => {
    setCreatorDrawerOpen(true);
    setCreatorLoading(true);
    try {
      const fetched = await fetchPublicProfile(proj.ownerId);
      if (fetched) {
        setCreatorProfile(fetched);
      } else {
        setCreatorProfile({
          uid: proj.ownerId,
          username: proj.authorUsername,
          displayName: proj.authorDisplayName,
          photoURL: proj.authorPhotoUrl ?? '',
          bio: proj.isCuratedTemplate
            ? 'Official WindsCircuit reference hardware lab providing verified 3D assemblies and simulation benchmarks.'
            : 'WindsCircuit hardware and embedded systems engineer.',
          location: 'Global Engineering Lab',
          skills: [proj.category, 'Circuit Simulation', 'Embedded Systems'],
          engineeringInterests: ['3D Electronics', 'PCB Design', 'IoT'],
          website: '',
          githubUrl: '',
          linkedinUrl: '',
          isPublic: true,
          showSavedProjects: false,
          profileCompleted: true,
          joinedAt: proj.createdAt,
          updatedAt: proj.updatedAt,
        });
      }
    } finally {
      setCreatorLoading(false);
    }
  };

  const handleShare = async (proj: PublishedProjectRecord) => {
    const shareUrl = `${window.location.origin}/?project=${encodeURIComponent(proj.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      setActionNotice(`Share URL: ${shareUrl}`);
    }
  };

  const handleOpenIn3DUniverse = (proj: PublishedProjectRecord) => {
    if (!isUniversePayload(proj.payload)) return;
    const cloned: WorkspaceState3D = {
      ...proj.payload,
      name: `${proj.title} (Community Copy)`,
      notes: proj.summary,
    };
    setActiveUniverseWorkspace(cloned);
    setActiveNav('universe3d');
  };

  const handleFollow = async (targetUid: string) => {
    setActionNotice(null);
    try {
      await toggleFollowCreator(targetUid);
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Sign in required to follow creators.');
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setCommentNotice(null);
    try {
      const created = await addComment(selectedProject.id, commentBody);
      setComments((prev) => [created, ...prev]);
      setCommentBody('');
    } catch (err) {
      setCommentNotice(err instanceof Error ? err.message : 'Could not post comment.');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setReportStatus(null);
    try {
      await submitReport(selectedProject.id, reportReason, reportDetails);
      setReportStatus('Report submitted for moderation review. Thank you.');
      setReportDetails('');
    } catch (err) {
      setReportStatus(err instanceof Error ? err.message : 'Sign in required to submit a report.');
    }
  };

  if (selectedProject) {
    const is3d = selectedProject.moduleType === 'universe3d' && isUniversePayload(selectedProject.payload);
    const universePayload = is3d ? (selectedProject.payload as unknown as WorkspaceState3D) : null;
    const simPreview = universePayload ? compileUniverseCircuit(universePayload, {}) : null;
    const isLiked = likedProjectIds.includes(selectedProject.id);
    const isSaved = savedProjectIds.includes(selectedProject.id);
    const isFollowing = followingUids.includes(selectedProject.ownerId);

    const bomRows = universePayload
      ? Object.values(
          universePayload.components.reduce<
            Record<string, { name: string; category: string; count: number; value: string }>
          >((acc, c) => {
            const spec = getUniverseComponentSpec(c.typeId);
            const key = c.typeId;
            if (!acc[key]) {
              const val = c.props.value ?? spec?.defaultValue;
              acc[key] = {
                name: spec?.name ?? c.typeId,
                category: spec?.category ?? 'Component',
                count: 0,
                value: val !== undefined ? `${val}${spec?.unit ? ` ${spec.unit}` : ''}` : '-',
              };
            }
            acc[key].count += 1;
            return acc;
          }, {}),
        )
      : [];

    const codeSnippet =
      (universePayload?.arduinoCode && universePayload.arduinoCode.trim()) ||
      (typeof selectedProject.payload?.code === 'string' ? selectedProject.payload.code : '');

    return (
      <div className="max-w-[1320px] mx-auto px-6 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedCommunityProjectId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 self-start sm:self-auto"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Community
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                <span className="uppercase text-cyan-600 dark:text-cyan-400">
                  {selectedProject.category}
                </span>
                <span>·</span>
                <span>{selectedProject.difficulty}</span>
                <span>·</span>
                <span className="uppercase">{selectedProject.moduleType}</span>
              </div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white leading-snug">
                {selectedProject.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void toggleLikeProject(selectedProject.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                isLiked
                  ? 'border-rose-500/60 bg-rose-500/10 text-rose-500'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
              <span>{selectedProject.likesCount}</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleBookmarkProject(selectedProject.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                isSaved
                  ? 'border-blue-500/60 bg-blue-500/10 text-blue-500'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShare(selectedProject)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {shareCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{shareCopied ? 'Link Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setReportStatus(null);
                setReportOpen(true);
              }}
              aria-label="Report project"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-rose-500/50 hover:text-rose-500"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report</span>
            </button>

            {is3d && (
              <button
                type="button"
                onClick={() => handleOpenIn3DUniverse(selectedProject)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
              >
                <Copy className="w-3.5 h-3.5" />
                Open Copy in 3D Universe
              </button>
            )}
          </div>
        </div>

        {actionNotice && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-500 flex items-center justify-between gap-2">
            <span>{actionNotice}</span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Creator Bar */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-sm font-bold text-cyan-500 uppercase">
              {selectedProject.authorDisplayName.slice(0, 2)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleOpenCreator(selectedProject)}
                  className="text-sm font-semibold text-slate-900 dark:text-white hover:text-cyan-400 text-left"
                >
                  {selectedProject.authorDisplayName}
                </button>
                <span className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                  @{selectedProject.authorUsername}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Updated {new Date(selectedProject.updatedAt).toLocaleDateString()} · Click author to view engineering bio & skills
              </p>
            </div>
          </div>

          {selectedProject.ownerId !== user?.uid && (
            <button
              type="button"
              onClick={() => void handleFollow(selectedProject.ownerId)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                isFollowing
                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isFollowing ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
              <span>{isFollowing ? 'Following Creator' : 'Follow Creator'}</span>
            </button>
          )}
        </div>

        {/* Interactive 3D / Schematic Viewport */}
        {is3d && universePayload && simPreview ? (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setDetailMode('3d')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                      detailMode === '3d' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    Physical 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailMode('schematic')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                      detailMode === 'schematic' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Schematic 2D
                  </button>
                </div>
                <span className="text-xs font-mono text-slate-400">
                  {universePayload.components.length} components · {universePayload.wires.length} wires
                </span>
              </div>

              {detailMode === '3d' && (
                <div className="flex items-center gap-1.5">
                  {(['iso', 'top', 'front', 'side'] as CameraPreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCameraPresetTrigger((prev) => ({ preset, seq: prev.seq + 1 }))}
                      className="px-2.5 py-1 text-[11px] font-mono uppercase rounded border border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="h-[420px] relative" data-testid="community-3d-preview">
              {detailMode === '3d' ? (
                <UniverseCanvas3D
                  components={universePayload.components}
                  wires={universePayload.wires}
                  environmentId={universePayload.environment}
                  appTheme={theme}
                  selectedInstanceId={selectedPreviewCompId}
                  activeTool="select"
                  pendingWireStart={null}
                  snapToGrid
                  gridStep={0.5}
                  simRunning
                  simSpeed={1}
                  simResult={simPreview}
                  cameraPresetTrigger={cameraPresetTrigger}
                  onSelectComponent={(id) => setSelectedPreviewCompId(id)}
                  onMoveComponent={() => {}}
                  onPinClick={() => {}}
                />
              ) : (
                <SchematicView2D
                  simResult={simPreview}
                  selectedInstanceId={selectedPreviewCompId}
                  onSelectComponent={(id) => setSelectedPreviewCompId(id)}
                />
              )}
            </div>
          </section>
        ) : (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5">
            <p className="text-xs font-mono text-cyan-500 uppercase mb-2">
              {selectedProject.moduleType} Engineering Specification
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300">{selectedProject.summary}</p>
          </section>
        )}

        {/* Detail Tabs */}
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-800 pb-2">
          {[
            { id: 'overview', label: 'Overview & BOM' },
            { id: 'netlist', label: 'Circuit & Validation' },
            { id: 'code', label: 'Firmware / Code' },
            { id: 'comments', label: `Comments (${comments.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDetailTab(tab.id as typeof detailTab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                detailTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {detailTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Technical Summary
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {selectedProject.summary}
                </p>
                {selectedProject.tags.length > 0 && (
                  <div className="pt-2 flex flex-wrap gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                    {selectedProject.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Assembly & Testing Instructions
                </h2>
                <pre className="whitespace-pre-wrap text-xs font-sans text-slate-600 dark:text-slate-300 leading-relaxed">
                  {selectedProject.instructions}
                </pre>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Bill of Materials ({bomRows.length} unique parts)
              </h2>
              {bomRows.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No physical 3D component list attached to this project.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {bomRows.map((row) => (
                    <div key={row.name} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{row.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {row.category} · Spec: {row.value}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-cyan-500">×{row.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {detailTab === 'netlist' && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-4">
            {simPreview ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] text-slate-500">Bus Voltage</p>
                    <p className="text-base font-mono font-bold">
                      {simPreview.multimeter.busVoltageV.toFixed(2)} V
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] text-slate-500">Total Current</p>
                    <p className="text-base font-mono font-bold">
                      {simPreview.multimeter.totalCurrentMa.toFixed(1)} mA
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] text-slate-500">Solved Nodes</p>
                    <p className="text-base font-mono font-bold">
                      {Object.keys(simPreview.analysis.nodeVoltages).length}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] text-slate-500">ERC Issues</p>
                    <p className="text-base font-mono font-bold">{simPreview.issues.length}</p>
                  </div>
                </div>

                {simPreview.issues.length > 0 && (
                  <div className="space-y-2">
                    {simPreview.issues.map((issue) => (
                      <div
                        key={issue.id}
                        className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500 flex items-center gap-2"
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          <strong>{issue.title}:</strong> {issue.detail}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Solved Node Voltages
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {Object.entries(simPreview.analysis.nodeVoltages).map(([nodeName, volts]) => (
                      <div
                        key={nodeName}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 text-xs flex items-center justify-between"
                      >
                        <span className="font-mono font-semibold text-cyan-500">{nodeName}</span>
                        <span className="font-mono text-slate-500">{volts.toFixed(2)} V</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                Netlist preview is available for 3D Electronics Universe projects.
              </p>
            )}
          </div>
        )}

        {detailTab === 'code' && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Code2 className="w-4 h-4 text-cyan-500" />
              <span>Firmware & Sketch Source</span>
            </div>
            {codeSnippet ? (
              <pre className="p-4 rounded-lg bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto leading-relaxed">
                {codeSnippet}
              </pre>
            ) : (
              <p className="text-xs text-slate-500">No microcontroller firmware included in this design.</p>
            )}
          </div>
        )}

        {detailTab === 'comments' && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <MessageSquare className="w-4 h-4 text-cyan-500" />
              <span>Engineering Discussion</span>
            </div>

            {user && user.emailVerified && isProfileComplete ? (
              <form onSubmit={handlePostComment} className="space-y-3">
                {commentNotice && (
                  <p className="text-xs text-rose-500">{commentNotice}</p>
                )}
                <textarea
                  rows={2}
                  required
                  maxLength={1000}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Ask about component values, pin assignments, or MNA simulation results..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
                >
                  Post Comment
                </button>
              </form>
            ) : (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-amber-500">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    {!user
                      ? 'Sign in and complete your Engineer Profile to post engineering comments.'
                      : !user.emailVerified
                      ? 'Verify your email in Account Settings before commenting.'
                      : 'Complete your Engineer Profile (@username, display name, skills) before commenting.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav(!user || !user.emailVerified ? 'account' : 'profile')}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950"
                >
                  {!user || !user.emailVerified ? 'Go to Account' : 'Complete Profile'}
                </button>
              </div>
            )}

            <div className="space-y-3 divide-y divide-slate-200 dark:divide-slate-800">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-500">No engineering comments yet.</p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="pt-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {c.authorDisplayName}{' '}
                        <span className="font-mono text-cyan-500">@{c.authorUsername}</span>
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {new Date(c.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{c.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Creator Profile Modal */}
        {creatorDrawerOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Creator Public Profile"
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md rounded-xl border border-slate-700 bg-white dark:bg-[#0D1322] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Creator Profile</h2>
                <button
                  type="button"
                  aria-label="Close creator profile"
                  onClick={() => setCreatorDrawerOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {creatorLoading || !creatorProfile ? (
                <p className="text-xs text-slate-500">Loading creator details...</p>
              ) : (
                <div className="space-y-3">
                  <div>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">
                      {creatorProfile.displayName}
                    </p>
                    <p className="text-xs font-mono text-cyan-500">@{creatorProfile.username}</p>
                    {creatorProfile.location && (
                      <p className="text-xs text-slate-500 mt-0.5">{creatorProfile.location}</p>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {creatorProfile.bio || 'WindsCircuit hardware & simulation engineer.'}
                  </p>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-slate-500 mb-1">Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {creatorProfile.skills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 text-xs rounded border border-slate-300 dark:border-slate-700"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Content Report Modal */}
        {reportOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Report Project Content"
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md rounded-xl border border-slate-700 bg-white dark:bg-[#0D1322] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Report Project</h2>
                <button
                  type="button"
                  aria-label="Close report dialog"
                  onClick={() => setReportOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleReportSubmit} className="space-y-3">
                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Reason
                  <select
                    value={reportReason}
                    onChange={(e) =>
                      setReportReason(
                        e.target.value as
                          | 'unsafe_wiring'
                          | 'spam'
                          | 'misleading'
                          | 'harassment'
                          | 'copyright',
                      )
                    }
                    className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="unsafe_wiring">Unsafe Hardware / Mains Wiring Hazard</option>
                    <option value="misleading">Misleading Simulation Claims</option>
                    <option value="spam">Spam or Off-Topic</option>
                    <option value="copyright">Copyright / Attribution Issue</option>
                    <option value="harassment">Harassment</option>
                  </select>
                </label>
                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Details
                  <textarea
                    rows={3}
                    required
                    maxLength={600}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Describe the safety or policy concern..."
                    className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
                {reportStatus && <p className="text-xs text-cyan-500">{reportStatus}</p>}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            WindsCircuit Community
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Inspect interactive 3D electronics assemblies, bill of materials, firmware, and circuit schematics shared by engineers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveNav('universe3d')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
        >
          <Box className="w-4 h-4" />
          Open 3D Electronics Universe
        </button>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search community projects"
            placeholder="Search projects, @creators, or #tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322]"
          />
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322]"
          >
            <option value="All">All Categories</option>
            {COMMUNITY_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by difficulty"
            value={difficultyFilter}
            onChange={(e) =>
              setDifficultyFilter(e.target.value as 'All' | 'Beginner' | 'Intermediate' | 'Advanced')
            }
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322]"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Sort community projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322]"
          >
            <option value="likes">Most Liked</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            No matching community projects found
          </p>
          <p className="text-xs text-slate-500">
            Adjust filters or publish your own 3D Electronics Universe project.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((proj) => {
            const liked = likedProjectIds.includes(proj.id);
            const saved = savedProjectIds.includes(proj.id);
            const compCount = isUniversePayload(proj.payload) ? proj.payload.components.length : 0;

            return (
              <article
                key={proj.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 flex flex-col justify-between space-y-4 hover:border-blue-500/50 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span className="text-cyan-600 dark:text-cyan-400 uppercase">{proj.category}</span>
                    <span>{proj.difficulty}</span>
                  </div>

                  <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {proj.title}
                  </h2>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                    {proj.summary}
                  </p>

                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-1">
                    <span>@{proj.authorUsername}</span>
                    <span>{compCount > 0 ? `${compCount} 3D parts` : proj.moduleType.toUpperCase()}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <button
                      type="button"
                      aria-label={`Like ${proj.title}`}
                      onClick={() => void toggleLikeProject(proj.id)}
                      className={`inline-flex items-center gap-1 ${liked ? 'text-rose-500' : 'hover:text-rose-500'}`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                      <span>{proj.likesCount}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Bookmark ${proj.title}`}
                      onClick={() => void toggleBookmarkProject(proj.id)}
                      className={`inline-flex items-center gap-1 ${saved ? 'text-blue-500' : 'hover:text-blue-500'}`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                      <span>{proj.bookmarksCount}</span>
                    </button>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{proj.commentsCount}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCommunityProjectId(proj.id)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
                  >
                    Inspect Project
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
