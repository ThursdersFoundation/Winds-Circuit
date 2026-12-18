import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialArduinoState, parseArduinoSketch, stepArduinoVm } from './arduinoInterpreter';

test('parses and executes Arduino digitalWrite and Serial.println', () => {
  const sketch = `
    const int ledPin = 13;
    void setup() {
      pinMode(ledPin, OUTPUT);
      Serial.begin(9600);
    }
    void loop() {
      digitalWrite(ledPin, HIGH);
      Serial.println("LED_ON");
      delay(500);
    }
  `;
  const program = parseArduinoSketch(sketch);
  assert.equal(program.parseErrors.length, 0);

  const init = createInitialArduinoState('uno');
  const next = stepArduinoVm(init, program, true);
  assert.equal(next.pins['D13'].mode, 'OUTPUT');
  assert.equal(next.pins['D13'].digitalValue, 1);
  assert.equal(next.lastDelayMs, 500);
  assert.ok(next.serialOutput.includes('LED_ON'));
});

test('reports missing loop() parse error cleanly', () => {
  const program = parseArduinoSketch('void setup() { pinMode(13, OUTPUT); }');
  assert.equal(program.parseErrors.length, 1);
});
