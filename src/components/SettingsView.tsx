import { useState } from 'react';
import { Bell, CheckCircle2, Moon, Send, ShieldAlert, Sun } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { authFetch } from '../lib/firebase';

export function SettingsView() {
  const {
    theme,
    toggleTheme,
    errorLogs,
    reportError,
    resolveError,
    notificationPrefs,
    saveNotificationPrefs,
    serverProviders,
    refreshServerHealth,
    user,
  } = useWorkspace();

  const [channel, setChannel] = useState(notificationPrefs.channel);
  const [destination, setDestination] = useState(notificationPrefs.destination);
  const [minSeverity, setMinSeverity] = useState(notificationPrefs.minSeverity);
  const [enabled, setEnabled] = useState(notificationPrefs.enabled);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [testingAlert, setTestingAlert] = useState(false);

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveNotificationPrefs({ channel, destination, minSeverity, enabled });
    setStatusMessage('Notification destination preferences saved.');
  };

  const handleTriggerSampleError = async () => {
    const res = await reportError({
      category: 'PCB Simulation',
      severity: 'CRITICAL',
      module: 'PCB Designer',
      affectedFile: 'src/engines/pcbEngine.ts',
      message: 'Simulated critical DRC clearance failure triggered from Error Monitoring test.',
    });
    setStatusMessage(
      `Error recorded. Phone notification status: ${res.notified ? 'Sent' : 'Not sent'} — ${res.detail}`,
    );
  };

  const handleTestPhoneNotification = async () => {
    if (!user) {
      setStatusMessage('Sign in with Google on the Account page to dispatch an authenticated test alert.');
      return;
    }
    setTestingAlert(true);
    try {
      const resp = await authFetch('/api/notifications/test', {
        method: 'POST',
        body: JSON.stringify({ channel, destination }),
      });
      const data = await resp.json();
      setStatusMessage(String(data.reason || 'Test finished.'));
    } catch {
      setStatusMessage('Failed to reach notification test endpoint.');
    } finally {
      setTestingAlert(false);
      void refreshServerHealth();
    }
  };

  const isSelectedProviderConfigured = serverProviders[channel];

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Settings, Error Monitoring & Phone Alerts
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Configure workspace theme, inspect structured error logs, and manage server-side phone alert channels.
        </p>
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-3.5 text-sm text-cyan-600 dark:text-cyan-300">
          {statusMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Theme + Phone Notification Config */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Interface Theme
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Current mode: {theme === 'dark' ? 'Dark Engineering Theme' : 'Light Lab Theme'}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              Switch to {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>

          <form
            onSubmit={handleSavePrefs}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-cyan-500" />
                Phone Notification Gateway
              </h2>
              <span
                className={`text-xs font-mono ${
                  isSelectedProviderConfigured ? 'text-emerald-500' : 'text-amber-500'
                }`}
              >
                {isSelectedProviderConfigured ? '● Server Configured' : '▲ Credentials Needed'}
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              API tokens and SIDs are stored strictly in server environment secrets. Only non-secret
              destination preferences are saved here.
            </p>

            <label className="block text-xs text-slate-500 dark:text-slate-400">
              Provider Channel
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as 'telegram' | 'whatsapp' | 'sms')}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="telegram">Telegram Bot API</option>
                <option value="whatsapp">WhatsApp Business Cloud API</option>
                <option value="sms">Twilio SMS Gateway</option>
              </select>
            </label>

            <label className="block text-xs text-slate-500 dark:text-slate-400">
              Recipient Chat ID or Phone Number
              <input
                type="text"
                placeholder={channel === 'telegram' ? 'e.g. 123456789' : 'e.g. +628123456789'}
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>

            <label className="block text-xs text-slate-500 dark:text-slate-400">
              Immediate Alert Threshold
              <select
                value={minSeverity}
                onChange={(e) =>
                  setMinSeverity(e.target.value as 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW')
                }
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="CRITICAL">CRITICAL only</option>
                <option value="HIGH">HIGH & CRITICAL</option>
                <option value="MEDIUM">MEDIUM and above</option>
              </select>
            </label>

            <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <span>Enable Alert Dispatch</span>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="accent-blue-500"
              />
            </label>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
              >
                Save Preferences
              </button>
              <button
                type="button"
                disabled={testingAlert}
                onClick={() => void handleTestPhoneNotification()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {testingAlert ? 'Testing...' : 'Send Test Alert'}
              </button>
            </div>
          </form>
        </div>

        {/* Error Monitoring Log */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                Automatic Error Monitoring Log ({errorLogs.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tracks frontend, backend, database, and simulation engine faults with deduplication.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleTriggerSampleError()}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
            >
              Simulate Critical Error
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {errorLogs.map((err) => (
              <div key={err.id} className="py-3 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span
                      className={
                        err.severity === 'CRITICAL'
                          ? 'text-rose-500 font-semibold'
                          : err.severity === 'HIGH'
                            ? 'text-amber-500 font-semibold'
                            : 'text-slate-400'
                      }
                    >
                      {err.severity}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">{err.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">{err.affectedFile}</span>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200">{err.message}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Status: {err.status} · Phone Alert: {err.notified ? 'Dispatched' : 'Not sent'}
                  </p>
                </div>

                {err.status !== 'resolved' ? (
                  <button
                    type="button"
                    onClick={() => void resolveError(err.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10 whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Resolve
                  </button>
                ) : (
                  <span className="text-xs font-mono text-emerald-500 whitespace-nowrap shrink-0">
                    Resolved
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
