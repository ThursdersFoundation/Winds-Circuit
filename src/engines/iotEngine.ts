export type IotBoardType = 'ESP32-WROOM-32' | 'ESP8266-NodeMCU';

export interface IotTelemetryPoint {
  timestamp: string;
  temperatureC: number;
  humidityPct: number;
  gasPpm: number;
  lightLux: number;
  motionDetected: boolean;
  wifiRssiDbm: number;
}

export interface MqttMessage {
  id: string;
  topic: string;
  payload: string;
  qos: 0 | 1;
  timestamp: string;
}

export function matchMqttTopic(subscription: string, topic: string): boolean {
  const subParts = subscription.split('/');
  const topicParts = topic.split('/');

  for (let i = 0; i < subParts.length; i++) {
    const sub = subParts[i];
    if (sub === '#') return true;
    if (i >= topicParts.length) return false;
    if (sub !== '+' && sub !== topicParts[i]) return false;
  }
  return subParts.length === topicParts.length;
}

export function evaluateIotThresholds(point: IotTelemetryPoint, tempAlertC: number, gasAlertPpm: number): string[] {
  const alerts: string[] = [];
  if (point.temperatureC >= tempAlertC) {
    alerts.push(`Thermal alert: ${point.temperatureC.toFixed(1)} °C exceeds threshold (${tempAlertC} °C)`);
  }
  if (point.gasPpm >= gasAlertPpm) {
    alerts.push(`Gas MQ-2 alert: ${point.gasPpm} ppm exceeds threshold (${gasAlertPpm} ppm)`);
  }
  if (point.wifiRssiDbm < -85) {
    alerts.push(`Weak Wi-Fi signal: ${point.wifiRssiDbm} dBm`);
  }
  return alerts;
}

export function stepIotTelemetry(
  baseTempC: number,
  baseHumidity: number,
  gasPpm: number,
  lightLux: number,
  motionDetected: boolean,
  stepIndex: number,
): IotTelemetryPoint {
  const drift = Math.sin(stepIndex * 0.45) * 0.6;
  const humDrift = Math.cos(stepIndex * 0.35) * 1.2;
  const rssi = -54 + Math.round(Math.sin(stepIndex * 0.7) * 4);
  return {
    timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
    temperatureC: Number((baseTempC + drift).toFixed(1)),
    humidityPct: Number(Math.max(10, Math.min(99, baseHumidity + humDrift)).toFixed(1)),
    gasPpm: Math.max(50, Math.round(gasPpm + Math.sin(stepIndex) * 8)),
    lightLux: Math.max(0, Math.round(lightLux)),
    motionDetected,
    wifiRssiDbm: rssi,
  };
}
