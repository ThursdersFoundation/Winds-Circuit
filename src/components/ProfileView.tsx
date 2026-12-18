import { useState, useEffect } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  Globe,
  Heart,
  Lock,
  MapPin,
  Save,
  Shield,
  UploadCloud,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { DEFAULT_UNIVERSE_WORKSPACES, type WorkspaceState3D } from '../engines/universeGraph';

type ProfileTab =
  | 'overview'
  | 'edit'
  | 'projects'
  | 'published'
  | 'drafts'
  | 'saved'
  | 'liked'
  | 'network'
  | 'privacy';

export function ProfileView() {
  const {
    user,
    userProfile,
    isProfileComplete,
    saveUserProfile,
    projects,
    publishedProjects,
    savedProjectIds,
    likedProjectIds,
    followingUids,
    followerUids,
    setActiveNav,
    setActiveProjectId,
    setActiveUniverseWorkspace,
    setSelectedCommunityProjectId,
    signOut,
  } = useWorkspace();

  const [tab, setTab] = useState<ProfileTab>(isProfileComplete ? 'overview' : 'edit');
  const [userChoseTab, setUserChoseTab] = useState(false);
  const [username, setUsername] = useState(userProfile?.username ?? '');
  const [displayName, setDisplayName] = useState(
    userProfile?.displayName ?? user?.displayName ?? '',
  );
  const [bio, setBio] = useState(userProfile?.bio ?? '');
  const [location, setLocation] = useState(userProfile?.location ?? '');
  const [skillsInput, setSkillsInput] = useState(
    (userProfile?.skills ?? ['PCB Design', 'Arduino', 'Circuit Simulation']).join(', '),
  );
  const [interestsInput, setInterestsInput] = useState(
    (userProfile?.engineeringInterests ?? ['Embedded Systems', 'Power Electronics']).join(', '),
  );
  const [website, setWebsite] = useState(userProfile?.website ?? '');
  const [githubUrl, setGithubUrl] = useState(userProfile?.githubUrl ?? '');
  const [linkedinUrl, setLinkedinUrl] = useState(userProfile?.linkedinUrl ?? '');
  const [isPublic, setIsPublic] = useState(userProfile?.isPublic ?? true);
  const [showSavedProjects, setShowSavedProjects] = useState(
    userProfile?.showSavedProjects ?? false,
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (isProfileComplete && !userChoseTab) {
      setTab('overview');
    }
  }, [isProfileComplete, userChoseTab]);

  useEffect(() => {
    if (userProfile) {
      setUsername(userProfile.username || '');
      setDisplayName(userProfile.displayName || user?.displayName || '');
      setBio(userProfile.bio || '');
      setLocation(userProfile.location || '');
      setSkillsInput(
        userProfile.skills.length > 0
          ? userProfile.skills.join(', ')
          : 'PCB Design, Arduino, Circuit Simulation',
      );
      setInterestsInput(userProfile.engineeringInterests.join(', '));
      setWebsite(userProfile.website || '');
      setGithubUrl(userProfile.githubUrl || '');
      setLinkedinUrl(userProfile.linkedinUrl || '');
      setIsPublic(userProfile.isPublic);
      setShowSavedProjects(userProfile.showSavedProjects);
    }
  }, [userProfile, user?.displayName]);

  if (!user) {
    return (
      <div className="max-w-[920px] mx-auto px-6 py-12">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-8 text-center space-y-4">
          <UserIcon className="w-10 h-10 mx-auto text-blue-500" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Sign In to Access Your Engineer Profile
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Create your public creator handle, manage published hardware projects, and unlock WindsCircuit Community publishing.
          </p>
          <button
            type="button"
            onClick={() => setActiveNav('account')}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
          >
            Go to Account & Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await saveUserProfile({
        username,
        displayName,
        photoURL: user.photoURL || '',
        bio,
        location,
        skills: skillsInput.split(',').map((s) => s.trim()).filter(Boolean),
        engineeringInterests: interestsInput.split(',').map((s) => s.trim()).filter(Boolean),
        website,
        githubUrl,
        linkedinUrl,
        isPublic,
        showSavedProjects,
      });
      setFeedback({
        type: 'ok',
        text: 'Profile saved. You are now eligible to publish projects and post comments in WindsCircuit Community.',
      });
      setTab('overview');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const myPublished = publishedProjects.filter((p) => p.ownerId === user.uid);
  const publishedSourceIds = new Set(myPublished.map((p) => p.sourceProjectId).filter(Boolean));
  const draftProjects = projects.filter((p) => !publishedSourceIds.has(p.id));
  const savedProjects = publishedProjects.filter((p) => savedProjectIds.includes(p.id));
  const likedProjects = publishedProjects.filter((p) => likedProjectIds.includes(p.id));

  const openWorkspaceProject = (projId: string, moduleType: typeof projects[number]['moduleType'], payload: Record<string, unknown>) => {
    setActiveProjectId(projId);
    if (moduleType === 'universe3d' && Array.isArray(payload.components)) {
      setActiveUniverseWorkspace(payload as unknown as WorkspaceState3D);
    } else if (moduleType === 'universe3d') {
      setActiveUniverseWorkspace(DEFAULT_UNIVERSE_WORKSPACES.arduino_led_motor);
    }
    setActiveNav(moduleType);
  };

  const TABS: Array<{ id: ProfileTab; label: string }> = [
    { id: 'overview', label: 'My Profile' },
    { id: 'edit', label: isProfileComplete ? 'Edit Profile' : 'Setup Profile*' },
    { id: 'projects', label: `My Projects (${projects.length})` },
    { id: 'published', label: `Published (${myPublished.length})` },
    { id: 'drafts', label: `Drafts (${draftProjects.length})` },
    { id: 'saved', label: `Saved (${savedProjects.length})` },
    { id: 'liked', label: `Liked (${likedProjects.length})` },
    { id: 'network', label: 'Followers & Following' },
    { id: 'privacy', label: 'Privacy & Security' },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-8 space-y-6">
      {/* Header summary */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={displayName || 'Engineer'}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl border border-slate-700 object-cover shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-blue-600/20 flex items-center justify-center text-blue-500 shrink-0">
              <UserIcon className="w-7 h-7" />
            </div>
          )}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                {userProfile?.displayName || user.displayName || 'WindsCircuit Engineer'}
              </h1>
              <span className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                {userProfile?.username ? `@${userProfile.username}` : 'Handle not set'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
              {userProfile?.bio || 'Add an engineering biography, skills, and location to complete your creator profile.'}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
              {userProfile?.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {userProfile.location}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                {userProfile?.isPublic !== false ? <Globe className="w-3.5 h-3.5 text-emerald-500" /> : <Lock className="w-3.5 h-3.5 text-amber-500" />}
                {userProfile?.isPublic !== false ? 'Public Profile' : 'Private Profile'}
              </span>
              <span>Followers: {followerUids.length} · Following: {followingUids.length}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveNav('universe3d')}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
          >
            Open 3D Universe
          </button>
          <button
            type="button"
            onClick={() => {
              setUserChoseTab(true);
              setTab('edit');
            }}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Edit Profile
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 dark:border-slate-800 pb-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setUserChoseTab(true);
              setTab(t.id);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              tab === t.id
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`rounded-xl border p-4 text-xs flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-500'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Engineering Skills & Specializations
              </h2>
              <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                {(userProfile?.skills?.length ?? 0) > 0
                  ? userProfile!.skills.join(' · ')
                  : 'No skills listed yet — complete Edit Profile'}
              </p>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white pt-2">
                Research & Hardware Interests
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {(userProfile?.engineeringInterests?.length ?? 0) > 0
                  ? userProfile!.engineeringInterests.join(' · ')
                  : 'Embedded firmware, analog instrumentation, 3D PCB packaging'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Published Community Projects
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveNav('community')}
                  className="text-xs text-blue-600 dark:text-cyan-400 hover:underline"
                >
                  Browse Community
                </button>
              </div>
              {myPublished.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No published community projects yet. Build a bench in the 3D Universe or open My Projects to publish.
                </p>
              ) : (
                <div className="space-y-2">
                  {myPublished.map((pub) => (
                    <div
                      key={pub.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {pub.title}
                        </p>
                        <p className="text-xs text-slate-500 font-mono">
                          {pub.category} · {pub.visibility} · {pub.likesCount} likes
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCommunityProjectId(pub.id);
                          setActiveNav('community');
                        }}
                        className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline"
                      >
                        View
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Creator Verification & Links
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Publishing Eligibility:{' '}
                <strong className={isProfileComplete ? 'text-emerald-500' : 'text-amber-500'}>
                  {isProfileComplete ? 'Unlocked' : 'Incomplete Profile'}
                </strong>
              </p>
              <div className="space-y-2 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                {userProfile?.website && (
                  <a
                    href={userProfile.website}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-blue-500 hover:underline truncate"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    {userProfile.website}
                  </a>
                )}
                {userProfile?.githubUrl && (
                  <a
                    href={userProfile.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-blue-500 hover:underline truncate"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    {userProfile.githubUrl}
                  </a>
                )}
                {userProfile?.linkedinUrl && (
                  <a
                    href={userProfile.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-blue-500 hover:underline truncate"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    {userProfile.linkedinUrl}
                  </a>
                )}
                {!userProfile?.website && !userProfile?.githubUrl && !userProfile?.linkedinUrl && (
                  <p className="text-slate-500">No external links added.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: EDIT PROFILE */}
      {tab === 'edit' && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-6 space-y-5"
        >
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Complete & Edit Engineer Profile
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Fields marked * are required before you can publish circuits to the WindsCircuit Community. Email remains strictly private.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block text-xs text-slate-600 dark:text-slate-400">
              Username Handle * (lowercase, numbers, underscores)
              <input
                type="text"
                required
                pattern="^[a-z0-9_]{3,32}$"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="e.g., tesla_circuits"
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </label>
            <label className="block text-xs text-slate-600 dark:text-slate-400">
              Display Name *
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nikola Tesla"
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block text-xs text-slate-600 dark:text-slate-400 md:col-span-2">
              Engineering Bio
              <textarea
                rows={3}
                maxLength={600}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Hardware designer building mixed-signal PCBs, Arduino motor controllers, and ESP32 telemetry nodes."
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block text-xs text-slate-600 dark:text-slate-400">
              Engineering Skills * (comma-separated)
              <input
                type="text"
                required
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="PCB Layout, Arduino, ESP32, Power Electronics"
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block text-xs text-slate-600 dark:text-slate-400">
              Engineering Interests (comma-separated)
              <input
                type="text"
                value={interestsInput}
                onChange={(e) => setInterestsInput(e.target.value)}
                placeholder="Robotics, IoT, Analog Audio"
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block text-xs text-slate-600 dark:text-slate-400">
              Location
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="San Francisco, CA"
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block text-xs text-slate-600 dark:text-slate-400">
              Personal Website
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://windscircuit.dev"
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block text-xs text-slate-600 dark:text-slate-400">
              GitHub Profile URL
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username"
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block text-xs text-slate-600 dark:text-slate-400">
              LinkedIn Profile URL
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="rounded border-slate-400"
              />
              Make creator profile visible in WindsCircuit Community
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showSavedProjects}
                onChange={(e) => setShowSavedProjects(e.target.checked)}
                className="rounded border-slate-400"
              />
              Allow others to see my bookmarked projects
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Profile...' : 'Save & Complete Profile'}
          </button>
        </form>
      )}

      {/* TAB: MY PROJECTS / DRAFTS */}
      {(tab === 'projects' || tab === 'drafts') && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(tab === 'projects' ? projects : draftProjects).map((proj) => (
            <div
              key={proj.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                <span className="uppercase text-cyan-500">{proj.moduleType}</span>
                <span>v{proj.version} · {proj.storageSource}</span>
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">{proj.name}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">{proj.description}</p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => openWorkspaceProject(proj.id, proj.moduleType, proj.payload)}
                  className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
                >
                  <FolderKanban className="w-3.5 h-3.5" />
                  Open Studio
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNav('projects')}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  Versions / Publish
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: PUBLISHED / SAVED / LIKED */}
      {(tab === 'published' || tab === 'saved' || tab === 'liked') && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(tab === 'published'
            ? myPublished
            : tab === 'saved'
            ? savedProjects
            : likedProjects
          ).map((pub) => (
            <div
              key={pub.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                <span className="text-cyan-500">{pub.category}</span>
                <span>{pub.visibility}</span>
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">{pub.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{pub.summary}</p>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="inline-flex items-center gap-3">
                  <span className="inline-flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> {pub.likesCount}</span>
                  <span className="inline-flex items-center gap-1"><Bookmark className="w-3.5 h-3.5" /> {pub.bookmarksCount}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCommunityProjectId(pub.id);
                    setActiveNav('community');
                  }}
                  className="font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
                >
                  Open Detail
                </button>
              </div>
            </div>
          ))}
          {(tab === 'published' ? myPublished : tab === 'saved' ? savedProjects : likedProjects).length === 0 && (
            <div className="col-span-full rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
              No projects in this list yet.
            </div>
          )}
        </div>
      )}

      {/* TAB: NETWORK */}
      {tab === 'network' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-500" />
              Following ({followingUids.length})
            </h2>
            {followingUids.length === 0 ? (
              <p className="text-xs text-slate-500">You are not following any creators yet. Explore the WindsCircuit Community to follow hardware engineers.</p>
            ) : (
              <ul className="space-y-1.5 text-xs font-mono text-slate-400">
                {followingUids.map((uid) => (
                  <li key={uid}>@{uid}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-500" />
              Followers ({followerUids.length})
            </h2>
            {followerUids.length === 0 ? (
              <p className="text-xs text-slate-500">Publish public 3D designs to build your engineering following.</p>
            ) : (
              <ul className="space-y-1.5 text-xs font-mono text-slate-400">
                {followerUids.map((uid) => (
                  <li key={uid}>@{uid}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB: PRIVACY & SECURITY */}
      {tab === 'privacy' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-500" />
            Account Privacy & Access Controls
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Your email ({user.email}) is stored exclusively in your private `/users/{'{uid}'}` record and is never exposed in `/publicProfiles` or community project listings.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => setTab('edit')}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Adjust Profile Visibility
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-rose-500/40 text-rose-500 hover:bg-rose-500/10"
            >
              Sign Out of Session
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
