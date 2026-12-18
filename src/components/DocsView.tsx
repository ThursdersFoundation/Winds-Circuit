export function DocsView() {
  return (
    <div className="max-w-[1000px] mx-auto px-6 py-8 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          WindsCircuit Technical Documentation
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Simulation engine architecture, environment variable setup, database persistence, and alert integrations.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          1. Simulation Engines & Operating Modes
        </h2>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            All five simulation modules run deterministic software calculations locally or via
            authenticated API routes:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Electrical Circuit Simulator:</strong> Modified Nodal Analysis (MNA) linear
              system solver with piecewise-linear diode/LED conduction iterations, AC reactance
              calculation, and transient RC oscilloscope sampling.
            </li>
            <li>
              <strong>PCB Designer:</strong> Metric grid placement, dual-layer copper routing, and
              computational ERC/DRC geometry checks (board boundary, courtyard overlap, trace
              clearance, and pad-to-trace netlist connectivity).
            </li>
            <li>
              <strong>IoT Studio:</strong> Virtual ESP32/ESP8266 telemetry generator, MQTT topic
              wildcard matcher (<code className="font-mono">+</code> and <code className="font-mono">#</code>), and threshold monitoring.
            </li>
            <li>
              <strong>Arduino Lab:</strong> Deterministic Arduino C++ subset parser supporting Uno,
              Mega, and Nano pin maps, PWM duty cycles, analog A0 injection, and Serial Monitor output.
            </li>
            <li>
              <strong>PLC Studio:</strong> IEC 61131-3 Ladder Logic scan-cycle evaluator with NO/NC
              contacts, TON on-delay timers, CTU counters, and motor ramp telemetry.
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          2. Server-Side Environment Variables & Phone Alerts
        </h2>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-3 text-sm text-slate-600 dark:text-slate-300">
          <p>
            API credentials and notification tokens must remain strictly outside frontend source code
            and are configured as server environment secrets (documented in{' '}
            <code className="font-mono">.env.example</code>):
          </p>
          <pre className="p-4 rounded-lg bg-[#070B14] text-cyan-300 font-mono text-xs overflow-x-auto">
{`# Telegram Bot API
TELEGRAM_BOT_TOKEN=...
TELEGRAM_CHAT_ID=...

# WhatsApp Cloud API (Meta)
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_ADMIN_RECIPIENT=...

# Twilio SMS Gateway
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_FROM_NUMBER=...
TWILIO_TO_NUMBER=...`}
          </pre>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          3. Persistence, Security & Deployment
        </h2>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            Authenticated workspaces synchronize projects, simulation history, error logs, and
            notification preferences to Cloud Firestore protected by owner-scoped security rules and
            Google OAuth authentication. Local browser storage is used strictly as a draft and
            offline cache alongside JSON backup export/restore.
          </p>
          <p>
            Run <code className="font-mono">npm run build</code> followed by{' '}
            <code className="font-mono">npm start</code> to serve the compiled frontend and Express
            API server on port 3000.
          </p>
        </div>
      </section>
    </div>
  );
}
