import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  User as UserIcon,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { mapFirebaseAuthError, type AuthErrorDiagnosis } from '../engines/authSync';

function GoogleGMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="w-5 h-5 shrink-0">
      <path
        fill="#EA4335"
        d="M12 10.2v3.92h5.45c-.24 1.26-.96 2.33-2.04 3.04l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.48 0-.72-.06-1.41-.19-2.04H12z"
      />
      <path
        fill="#4285F4"
        d="M12 22c2.7 0 4.96-.9 6.61-2.44l-3.3-2.56c-.91.61-2.08.98-3.31.98-2.55 0-4.71-1.72-5.48-4.04H3.11v2.63A9.99 9.99 0 0 0 12 22z"
      />
      <path
        fill="#FBBC05"
        d="M6.52 13.94A5.99 5.99 0 0 1 6.2 12c0-.67.12-1.33.32-1.94V7.43H3.11A9.99 9.99 0 0 0 2 12c0 1.61.39 3.13 1.11 4.57l3.41-2.63z"
      />
      <path
        fill="#34A853"
        d="M12 6.02c1.47 0 2.78.5 3.82 1.5l2.86-2.86C16.95 3.05 14.7 2 12 2A9.99 9.99 0 0 0 3.11 7.43l3.41 2.63C7.29 7.74 9.45 6.02 12 6.02z"
      />
    </svg>
  );
}

export function AccountView() {
  const {
    user,
    authReady,
    signIn,
    signInWithRedirectFallback,
    refreshAuthSession,
    resyncAccountData,
    signInWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    sendPasswordReset,
    signOut,
    projects,
    simulations,
    firestoreConnected,
    accountSyncStatus,
    accountSyncMessage,
    domainAuthDiagnostic,
    userProfile,
    isProfileComplete,
    setActiveNav,
  } = useWorkspace();

  const [authMode, setAuthMode] = useState<'signin' | 'register' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authDiagnosis, setAuthDiagnosis] = useState<AuthErrorDiagnosis | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const currentHostname = typeof window !== 'undefined' ? window.location.hostname : '';

  const handleGoogleSignIn = async () => {
    setAuthDiagnosis(null);
    setAuthNotice(null);
    setBusy(true);
    try {
      await signIn();
      setAuthNotice('Signed in with Google. Your account and cloud projects are synced.');
    } catch (err) {
      setAuthDiagnosis(mapFirebaseAuthError(err, currentHostname));
    } finally {
      setBusy(false);
    }
  };

  const handleRedirectFallback = async () => {
    setAuthDiagnosis(null);
    setAuthNotice(null);
    setBusy(true);
    try {
      await signInWithRedirectFallback();
    } catch (err) {
      setAuthDiagnosis(mapFirebaseAuthError(err, currentHostname));
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthDiagnosis(null);
    setAuthNotice(null);
    setBusy(true);
    try {
      if (authMode === 'signin') {
        await signInWithEmail(email, password);
        setAuthNotice('Signed in successfully.');
      } else if (authMode === 'register') {
        await registerWithEmail(email, password, displayName);
        setAuthNotice('Account created. Verification email dispatched — verify your inbox before publishing.');
      } else {
        await sendPasswordReset(email);
        setAuthNotice('Password reset instructions sent to your email if the account exists.');
      }
    } catch (err) {
      setAuthDiagnosis(mapFirebaseAuthError(err, currentHostname));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setAuthDiagnosis(null);
    setAuthNotice(null);
    try {
      await resendVerificationEmail();
      setAuthNotice('Verification email sent. Verify your inbox, then click Refresh Status.');
    } catch (err) {
      setAuthDiagnosis(mapFirebaseAuthError(err, currentHostname));
    }
  };

  const handleRefreshSession = async () => {
    setBusy(true);
    setAuthDiagnosis(null);
    try {
      await refreshAuthSession();
      setAuthNotice('Account session and cloud profile synchronized.');
    } catch (err) {
      setAuthDiagnosis(mapFirebaseAuthError(err, currentHostname));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-6 py-8 space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Engineer Account & Authentication
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Sign in with your Google Account or verified email to sync 3D benches, version snapshots, and publish to WindsCircuit Community.
          </p>
        </div>
        {user && (
          <button
            type="button"
            onClick={() => setActiveNav('profile')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
          >
            <UserCheck className="w-4 h-4" />
            {isProfileComplete ? 'Open Profile Dashboard' : 'Complete Engineer Profile'}
          </button>
        )}
      </div>

      {!user && domainAuthDiagnostic?.checked && !domainAuthDiagnostic.authorized && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300 space-y-2"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <div className="space-y-1">
              <p className="font-semibold">
                Domain preview saat ini (<span className="font-mono">{currentHostname}</span>) belum terdaftar di Firebase Authorized Domains
              </p>
              <p className="leading-relaxed opacity-90">
                Google Sign-In Firebase hanya diizinkan pada domain terdaftar (seperti URL AI Studio{' '}
                <span className="font-mono">ais-dev-*.run.app</span> / <span className="font-mono">ais-pre-*.run.app</span>).
                Jika membuka dari <span className="font-mono">{currentHostname}</span> atau domain kustom, tambahkan{' '}
                <span className="font-mono">{currentHostname}</span> di{' '}
                <strong>Firebase Console → Authentication → Settings → Authorized domains</strong>.
              </p>
            </div>
          </div>
        </div>
      )}

      {authDiagnosis && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-400 space-y-2"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-xs uppercase tracking-wider">
                {authDiagnosis.title} ({authDiagnosis.code})
              </p>
              <p className="text-xs leading-relaxed">{authDiagnosis.message}</p>
            </div>
          </div>
          {authDiagnosis.canRetryWithRedirect && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRedirectFallback()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Try Google Sign-In Redirect
            </button>
          )}
        </div>
      )}

      {authNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-600 dark:text-emerald-400 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{authNotice}</span>
        </div>
      )}

      {user && accountSyncMessage && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-600 dark:text-amber-300 flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {accountSyncMessage}
          </span>
          <button
            type="button"
            onClick={() => void resyncAccountData()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Resync Cloud Data
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-6 space-y-6">
        {!authReady ? (
          <p className="text-sm text-slate-500">Verifying authentication session...</p>
        ) : user ? (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {userProfile?.photoURL || user.photoURL ? (
                  <img
                    src={userProfile?.photoURL || user.photoURL || ''}
                    alt={userProfile?.displayName || user.displayName || 'Engineer profile'}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full border border-slate-300 dark:border-slate-700 object-cover"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-blue-600/20 flex items-center justify-center text-blue-500 dark:text-blue-400">
                    <UserIcon className="w-6 h-6" />
                  </div>
                )}
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {userProfile?.displayName || user.displayName || 'WindsCircuit Engineer'}
                  </h2>
                  <p className="text-sm font-mono text-slate-500 dark:text-slate-400">
                    {user.email} {userProfile?.username ? `· @${userProfile.username}` : ''}
                  </p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {user.emailVerified ? 'Verified Account' : 'Email Unverified'}
                    </span>
                    <span>·</span>
                    <span>
                      Firestore {firestoreConnected ? 'Connected' : 'Connecting'}
                    </span>
                    <span>·</span>
                    <span>
                      Account Sync:{' '}
                      {accountSyncStatus === 'syncing'
                        ? 'Syncing...'
                        : accountSyncStatus === 'synced'
                        ? 'Protected & Synced'
                        : accountSyncStatus === 'error'
                        ? 'Local Cache Protected'
                        : 'Ready'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!user.emailVerified && (
                  <button
                    type="button"
                    onClick={() => void handleResendVerification()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Resend Verification
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRefreshSession()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh Sync
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>

            {!isProfileComplete && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                    Profile Setup Required Before Publishing
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Set your unique `@username`, display name, and engineering skills to unlock WindsCircuit Community publishing and comments. Your existing cloud projects remain safe.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav('profile')}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 shrink-0"
                >
                  Set Up Profile
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Google Sign-In Card (official OAuth popup, zero password phishing) */}
            <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-6 space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <GoogleGMark />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
                    Sign in
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    with your Google Account to continue to <strong>WindsCircuit</strong>. Your Google password is never collected here—verification happens directly on Google&apos;s official OAuth screen.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleSignIn()}
                className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold rounded-xl bg-white text-slate-900 border border-slate-300 hover:bg-slate-100 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white shadow-sm transition-colors disabled:opacity-60"
              >
                <GoogleGMark />
                <span>{busy ? 'Opening Google Sign-In...' : 'Continue with Google'}</span>
              </button>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-3.5 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  Minimum OAuth Permissions & Account Protection
                </p>
                <p className="leading-relaxed">
                  Requests read-only <span className="font-mono">email</span> and <span className="font-mono">profile</span> identity only. Existing profiles, roles, and saved circuits are preserved on every sign-in.
                </p>
              </div>
            </div>

            {/* Email Sign-In / Registration / Recovery */}
            <div className="lg:col-span-6 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-5 lg:pt-0 lg:pl-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-medium">
                {(['signin', 'register', 'reset'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setAuthMode(m);
                      setAuthDiagnosis(null);
                      setAuthNotice(null);
                    }}
                    className={`px-3 py-1.5 rounded-md transition-colors ${
                      authMode === m
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m === 'signin'
                      ? 'Email Sign In'
                      : m === 'register'
                      ? 'Create Account'
                      : 'Password Reset'}
                  </button>
                ))}
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {authMode === 'register' && (
                  <label className="block text-xs text-slate-500 dark:text-slate-400">
                    Full Name
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ada Lovelace"
                      className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                )}
                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Email Address
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="engineer@domain.com"
                    className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
                {authMode !== 'reset' && (
                  <label className="block text-xs text-slate-500 dark:text-slate-400">
                    Password
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60"
                >
                  <KeyRound className="w-4 h-4" />
                  {authMode === 'signin'
                    ? 'Sign In with Email'
                    : authMode === 'register'
                    ? 'Register & Verify Email'
                    : 'Send Password Reset Email'}
                </button>
              </form>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Saved Workspaces</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              {projects.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Recorded Runs</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              {simulations.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Profile Status</p>
            <p className={`text-xl font-bold font-mono mt-0.5 ${isProfileComplete ? 'text-emerald-500' : 'text-amber-500'}`}>
              {isProfileComplete ? 'Complete' : 'Incomplete'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Persistence Tier</p>
            <p className="text-xl font-bold font-mono text-cyan-500 mt-0.5">
              {user ? 'Cloud + Cache' : 'Local Cache'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
