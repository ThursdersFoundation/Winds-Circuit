import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateIotThresholds, matchMqttTopic, stepIotTelemetry } from './iotEngine';

test('matchMqttTopic handles single-level and multi-level wildcards', () => {
  assert.equal(matchMqttTopic('windscircuit/+/telemetry', 'windscircuit/esp32_01/telemetry'), true);
  assert.equal(matchMqttTopic('windscircuit/#', 'windscircuit/esp32_01/sensors/temp'), true);
  assert.equal(matchMqttTopic('windscircuit/esp8266/telemetry', 'windscircuit/esp32_01/telemetry'), false);
});

test('evaluateIotThresholds triggers alerts when gas or temperature exceeds limits', () => {
  const pt = stepIotTelemetry(48, 55, 650, 320, true, 1);
  const alerts = evaluateIotThresholds(pt, 40, 500);
  assert.equal(alerts.length, 2);
});
