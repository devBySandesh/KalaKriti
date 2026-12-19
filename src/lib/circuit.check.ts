import assert from 'node:assert/strict';
import { computeCircuitMetrics } from './physics';

// 1. 9 V, 9 ohm, closed -> I = 1 A, P = 9 W, bulb on, glowLevel > 0
const closed9 = computeCircuitMetrics({ voltageV: 9, resistanceOhm: 9, switchClosed: true });
assert.equal(closed9.currentA, 1);
assert.equal(closed9.powerW, 9);
assert.equal(closed9.bulbOn, true);
assert.ok(closed9.glowLevel > 0, `expected glowLevel > 0, got ${closed9.glowLevel}`);
assert.equal(closed9.closedCurrentA, 1);
assert.equal(closed9.closedPowerW, 9);

// 2. 9 V, 9 ohm, open -> I = 0, P = 0, bulb off, glowLevel = 0, closed metrics preserved
const open9 = computeCircuitMetrics({ voltageV: 9, resistanceOhm: 9, switchClosed: false });
assert.equal(open9.currentA, 0);
assert.equal(open9.powerW, 0);
assert.equal(open9.bulbOn, false);
assert.equal(open9.glowLevel, 0);
assert.equal(open9.closedCurrentA, 1);
assert.equal(open9.closedPowerW, 9);

// 3. 9 V, 18 ohm, closed -> I = 0.5 A, P = 4.5 W, bulb on, dimmer than 9 ohm
const closed18 = computeCircuitMetrics({ voltageV: 9, resistanceOhm: 18, switchClosed: true });
assert.equal(closed18.currentA, 0.5);
assert.equal(closed18.powerW, 4.5);
assert.equal(closed18.bulbOn, true);
assert.ok(
  closed18.glowLevel < closed9.glowLevel,
  `expected glowLevel (${closed18.glowLevel}) < ${closed9.glowLevel}`
);

// 4. 0 V -> bulb off, glowLevel = 0
const zeroV = computeCircuitMetrics({ voltageV: 0, resistanceOhm: 9, switchClosed: true });
assert.equal(zeroV.currentA, 0);
assert.equal(zeroV.powerW, 0);
assert.equal(zeroV.bulbOn, false);
assert.equal(zeroV.glowLevel, 0);

console.log('circuit.check.ts passed: 4/4 assertions ok');
console.log({ closed9, open9, closed18, zeroV });
