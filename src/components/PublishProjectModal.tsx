import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, UploadCloud, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  COMMUNITY_CATEGORIES,
  type CommunityCategory,
  type ModuleType,
} from '../data/catalog';

interface PublishProjectModalProps {
  open: boolean;
  onClose: () => void;
  sourceProjectId?: string;
  initialTitle: string;
  initialSummary: string;
  moduleType: ModuleType;
  payload: Record<string, unknown>;
}

export function PublishProjectModal({
  open,
  onClose,
  sourceProjectId,
  initialTitle,
  initialSummary,
  moduleType,
  payload,
}: PublishProjectModalProps) {
  const {
    user,
    isProfileComplete,
    userProfile,
    publishProject,
    setActiveNav,
    setSelectedCommunityProjectId,
  } = useWorkspace();

  const [title, setTitle] = useState(initialTitle);
  const [summary, setSummary] = useState(initialSummary);
  const [instructions, setInstructions] = useState(
    '1. Review component values and color-coded wiring.\n2. Run live MNA simulation or MCU firmware.\n3. Switch between Physical 3D and Schematic modes.',
  );
  const [category, setCategory] = useState<CommunityCategory>(
    moduleType === 'pcb'
      ? 'PCB Design'
      : moduleType === 'arduino'
      ? 'Arduino'
      : moduleType === 'iot'
      ? 'IoT'
      : moduleType === 'plc'
      ? 'PLC Automation'
      : 'Circuit Design',
  );
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [visibility, setVisibility] = useState<'public' | 'unlisted' | 'private'>('public');
  const [tagsInput, setTagsInput] = useState('windscircuit, 3d-electronics, simulation');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishedId, setPublishedId] = useState<string | null>(null);

  if (!open) return null;

  const canPublish = Boolean(user && user.emailVerified && isProfileComplete);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const rec = await publishProject({
        sourceProjectId,
        title,
        summary,
        instructions,
        category,
        difficulty,
        visibility,
        tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
        moduleType,
        payload,
      });
      setPublishedId(rec.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Publishing failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Publish Project to WindsCircuit Community"
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-700 bg-white dark:bg-[#0D1322] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-blue-500" />
            <h2 className="text-base font-bold">Publish to WindsCircuit Community</h2>
          </div>
          <button
            type="button"
            aria-label="Close publish dialog"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[80vh] overflow-y-auto space-y-4">
          {!user ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 space-y-3">
              <div className="flex items-center gap-2 text-amber-500 font-semibold text-sm">
                <Lock className="w-4 h-4" />
                Authentication Required
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Sign in with Google or verified email before publishing projects to WindsCircuit Community.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setActiveNav('account');
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
              >
                Sign In Now
              </button>
            </div>
          ) : !user.emailVerified ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 space-y-3">
              <div className="flex items-center gap-2 text-amber-500 font-semibold text-sm">
                <AlertTriangle className="w-4 h-4" />
                Email Verification Required
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Please verify your email address in Account Settings before publishing.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setActiveNav('account');
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950"
              >
                Go to Account Verification
              </button>
            </div>
          ) : !isProfileComplete ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 space-y-3">
              <div className="flex items-center gap-2 text-amber-500 font-semibold text-sm">
                <Lock className="w-4 h-4" />
                Complete Engineer Profile Before Publishing
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Publishing is locked until your public creator profile has a valid `@username`, display name, and at least one engineering skill.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setActiveNav('profile');
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
              >
                Complete Profile Setup
              </button>
            </div>
          ) : publishedId ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-500 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                Published to WindsCircuit Community
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Published by @{userProfile?.username} with visibility `{visibility}`.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCommunityProjectId(publishedId);
                    onClose();
                    setActiveNav('community');
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
                >
                  Open in Community Explorer
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs rounded-lg border border-slate-600"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-500">
                  {error}
                </div>
              )}

              <div className="text-xs text-slate-500 dark:text-slate-400">
                Publishing as <strong className="text-cyan-500">@{userProfile?.username}</strong> ({userProfile?.displayName})
              </div>

              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Project Title *
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Technical Summary * (min 10 chars)
                <textarea
                  required
                  minLength={10}
                  maxLength={600}
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Category
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CommunityCategory)}
                    className="mt-1 w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {COMMUNITY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Difficulty
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')}
                    className="mt-1 w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </label>

                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Visibility
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as 'public' | 'unlisted' | 'private')}
                    className="mt-1 w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="public">Public</option>
                    <option value="unlisted">Unlisted (Link)</option>
                    <option value="private">Private</option>
                  </select>
                </label>
              </div>

              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Tags (comma-separated, max 10)
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Assembly & Testing Instructions
                <textarea
                  rows={3}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canPublish || submitting}
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {submitting ? 'Publishing...' : 'Confirm Publish'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
