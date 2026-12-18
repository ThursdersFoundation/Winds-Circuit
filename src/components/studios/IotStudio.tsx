import { useEffect, useMemo, useState } from 'react';
import { Play, Pause, Radio, Save, Send } from 'lucide-react';
import {
  evaluateIotThresholds,
  matchMqttTopic,
  stepIotTelemetry,
  type IotBoardType,
  type IotTelemetryPoint,
  type MqttMessage,
} from '../../engines/iotEngine';
import { useWorkspace } from '../../context/WorkspaceContext';

export function IotStudio() {
  const { saveProject, recordSimulation, reportError } = useWorkspace();
  const [board, setBoard] = useState<IotBoardType>('ESP32-WROOM-32');
  const [topic, setTopic] = useState('windscircuit/lab01/telemetry');
  const [subscriptionFilter, setSubscriptionFilter] = useState('windscircuit/+/telemetry');
  const [baseTemp, setBaseTemp] = useState(24.5);
  const [baseHumidity, setBaseHumidity] = useState(48);
  const [gasPpm, setGasPpm] = useState(210);
  const [lightLux, setLightLux] = useState(420);
  const [motionDetected, setMotionDetected] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [stepIdx, setStepIdx] = useState(1);

  const [history, setHistory] = useState<IotTelemetryPoint[]>(() => [
    stepIotTelemetry(24.5, 48, 210, 420, false, 0),
  ]);
  const [mqttLog, setMqttLog] = useState<MqttMessage[]>([
    {
      id: 'mq-0',
      topic: 'windscircuit/lab01/telemetry',
      payload: '{"tempC":24.5,"humidity":48.0,"gasPpm":210,"rssi":-54}',
      qos: 1,
      timestamp: '05:00:00',
    },
  ]);

  const latest = history[history.length - 1];
  const alerts = useMemo(() => evaluateIotThresholds(latest, 40, 500), [latest]);

  const publishSample = async (idx: number) => {
    const pt = stepIotTelemetry(baseTemp, baseHumidity, gasPpm, lightLux, motionDetected, idx);
    setHistory((prev) => [...prev.slice(-19), pt]);

    const payload = JSON.stringify({
      board,
      tempC: pt.temperatureC,
      humidity: pt.humidityPct,
      gasPpm: pt.gasPpm,
      lux: pt.lightLux,
      motion: pt.motionDetected,
      rssi: pt.wifiRssiDbm,
    });
    setMqttLog((prev) => [
      {
        id: `mq-${Date.now()}-${idx}`,
        topic,
        payload,
        qos: 1,
        timestamp: pt.timestamp,
      },
      ...prev.slice(0, 14),
    ]);

    const triggered = evaluateIotThresholds(pt, 40, 500);
    if (triggered.length > 0) {
      await reportError({
        category: 'IoT Communication',
        severity: 'MEDIUM',
        module: 'IoT Studio',
        affectedFile: 'src/engines/iotEngine.ts',
        message: triggered[0],
      });
    }
  };

  useEffect(() => {
    if (!streaming) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        const next = prev + 1;
        void publishSample(next);
        return next;
      });
    }, 1200);
    return () => window.clearInterval(timer);
  });

  const matchedMessages = useMemo(
    () => mqttLog.filter((m) => matchMqttTopic(subscriptionFilter, m.topic)),
    [mqttLog, subscriptionFilter],
  );

  const chartPath = useMemo(() => {
    if (history.length < 2) return '';
    const w = 520;
    const h = 130;
    return history
      .map((pt, i) => {
        const x = (i / Math.max(1, history.length - 1)) * w;
        const y = h - Math.min(1, Math.max(0, (pt.temperatureC - 10) / 50)) * (h - 20) - 10;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [history]);

  const handleManualPublish = async () => {
    const next = stepIdx + 1;
    setStepIdx(next);
    await publishSample(next);
    await recordSimulation({
      projectId: 'proj-iot-cleanroom',
      projectName: 'Cleanroom Air & Thermal Node',
      moduleType: 'iot',
      status: alerts.length > 0 ? 'warning' : 'passed',
      summary: `${board} published to ${topic} · ${latest.temperatureC}°C · ${latest.gasPpm} ppm`,
      durationMs: 5,
    });
  };

  const handleSave = async () => {
    await saveProject({
      id: 'proj-iot-cleanroom',
      name: 'Cleanroom Air & Thermal Node',
      moduleType: 'iot',
      description: `${board} MQTT virtual environment telemetry configuration.`,
      version: 2,
      payload: { board, topic, baseTemp, baseHumidity, gasPpm, lightLux },
    });
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Radio className="w-3.5 h-3.5 text-cyan-500" />
            <span>Software Simulation · Virtual Wi-Fi & MQTT Telemetry Broker</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
            IoT Studio (ESP32 / ESP8266)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="IoT Board Model"
            value={board}
            onChange={(e) => setBoard(e.target.value as IotBoardType)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322] text-slate-900 dark:text-slate-100"
          >
            <option value="ESP32-WROOM-32">ESP32-WROOM-32</option>
            <option value="ESP8266-NodeMCU">ESP8266-NodeMCU</option>
          </select>

          <button
            type="button"
            onClick={() => setStreaming((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500"
          >
            {streaming ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {streaming ? 'Pause Stream' : 'Start Telemetry Stream'}
          </button>

          <button
            type="button"
            onClick={() => void handleManualPublish()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Send className="w-4 h-4" />
            Publish MQTT
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Virtual Sensor Environment Controls */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Virtual Sensor Environment
          </h2>

          <label className="block text-xs text-slate-500 dark:text-slate-400">
            Ambient Temperature: <span className="font-mono text-slate-900 dark:text-white">{baseTemp.toFixed(1)} °C</span>
            <input
              type="range"
              min="10"
              max="65"
              step="0.5"
              value={baseTemp}
              onChange={(e) => setBaseTemp(Number(e.target.value))}
              className="mt-1 w-full accent-cyan-500"
            />
          </label>

          <label className="block text-xs text-slate-500 dark:text-slate-400">
            Relative Humidity: <span className="font-mono text-slate-900 dark:text-white">{baseHumidity}%</span>
            <input
              type="range"
              min="15"
              max="95"
              step="1"
              value={baseHumidity}
              onChange={(e) => setBaseHumidity(Number(e.target.value))}
              className="mt-1 w-full accent-blue-500"
            />
          </label>

          <label className="block text-xs text-slate-500 dark:text-slate-400">
            MQ-2 Gas Concentration: <span className="font-mono text-slate-900 dark:text-white">{gasPpm} ppm</span>
            <input
              type="range"
              min="80"
              max="900"
              step="10"
              value={gasPpm}
              onChange={(e) => setGasPpm(Number(e.target.value))}
              className="mt-1 w-full accent-amber-500"
            />
          </label>

          <label className="block text-xs text-slate-500 dark:text-slate-400">
            Ambient Light: <span className="font-mono text-slate-900 dark:text-white">{lightLux} lx</span>
            <input
              type="range"
              min="0"
              max="1200"
              step="20"
              value={lightLux}
              onChange={(e) => setLightLux(Number(e.target.value))}
              className="mt-1 w-full accent-cyan-500"
            />
          </label>

          <label className="flex items-center justify-between pt-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <span>PIR Motion Triggered</span>
            <input
              type="checkbox"
              checked={motionDetected}
              onChange={(e) => setMotionDetected(e.target.checked)}
              className="accent-cyan-500"
            />
          </label>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <label className="block text-xs text-slate-500 dark:text-slate-400">
              Publish Topic
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block text-xs text-slate-500 dark:text-slate-400">
              Subscriber Wildcard Filter (+ / #)
              <input
                type="text"
                value={subscriptionFilter}
                onChange={(e) => setSubscriptionFilter(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
          </div>
        </div>

        {/* Right Telemetry Dashboard & MQTT Broker Feed */}
        <div className="lg:col-span-8 space-y-5">
          {alerts.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs font-medium text-amber-600 dark:text-amber-300">
              {alerts.join(' · ')}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Temperature</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-cyan-500 mt-1">
                {latest.temperatureC.toFixed(1)} °C
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Humidity</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {latest.humidityPct.toFixed(1)} %
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Gas (MQ-2)</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {latest.gasPpm} ppm
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Wi-Fi RSSI</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {latest.wifiRssiDbm} dBm
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#070B14] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>Live Temperature Trend (°C)</span>
              <span>{history.length} samples</span>
            </div>
            <svg viewBox="0 0 520 130" className="w-full h-36 bg-[#050810] rounded border border-slate-800">
              <line x1="0" y1="65" x2="520" y2="65" stroke="#1E293B" strokeWidth="1" />
              {chartPath && (
                <polyline fill="none" stroke="#06B6D4" strokeWidth="2.5" points={chartPath} />
              )}
            </svg>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                MQTT Broker Message Stream
              </h3>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Matched: {matchedMessages.length}
              </span>
            </div>
            <div className="max-h-52 overflow-y-auto space-y-2 font-mono text-xs">
              {matchedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between text-cyan-600 dark:text-cyan-400">
                    <span>{msg.topic}</span>
                    <span className="text-slate-400">{msg.timestamp}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 mt-1 break-all">{msg.payload}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
