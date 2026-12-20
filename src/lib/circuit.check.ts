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

// 5. Parallel (2-branch): 12 V, [6, 12] Ω, closed -> R_eq=4, I=[2, 1], I_total=3, P=[24, 12], P_total=36
const parallelClosed = computeCircuitMetrics({
  voltageV: 12,
  resistanceOhm: 6,
  branchResistancesOhm: [6, 12],
  switchClosed: true,
  topology: 'parallel',
});
assert.equal(parallelClosed.equivalentResistanceOhm, 4);
assert.equal(parallelClosed.branches.length, 2);
assert.equal(parallelClosed.branches[0].currentA, 2);
assert.equal(parallelClosed.branches[1].currentA, 1);
assert.equal(parallelClosed.currentA, 3);
assert.equal(parallelClosed.branches[0].powerW, 24);
assert.equal(parallelClosed.branches[1].powerW, 12);
assert.equal(parallelClosed.powerW, 36);
assert.equal(parallelClosed.bulbOn, true);
assert.ok(
  parallelClosed.branches[0].glowLevel > parallelClosed.branches[1].glowLevel &&
    parallelClosed.branches[1].glowLevel > 0,
  `expected branch 1 glow (${parallelClosed.branches[0].glowLevel}) > branch 2 glow (${parallelClosed.branches[1].glowLevel}) > 0`
);

// 6. Parallel (2-branch): doubling R2 to 24 Ω -> branch 1 unchanged, I2 halves to 0.5, I_total drops to 2.5, branch 2 dimmer
const parallelR2Doubled = computeCircuitMetrics({
  voltageV: 12,
  resistanceOhm: 6,
  branchResistancesOhm: [6, 24],
  switchClosed: true,
  topology: 'parallel',
});
assert.equal(parallelR2Doubled.branches[0].currentA, 2);
assert.equal(parallelR2Doubled.branches[0].glowLevel, parallelClosed.branches[0].glowLevel);
assert.equal(parallelR2Doubled.branches[1].currentA, 0.5);
assert.equal(parallelR2Doubled.currentA, 2.5);
assert.ok(
  parallelR2Doubled.branches[1].glowLevel < parallelClosed.branches[1].glowLevel,
  `expected branch 2 glow (${parallelR2Doubled.branches[1].glowLevel}) < ${parallelClosed.branches[1].glowLevel}`
);

// 7. Parallel (2-branch): open switch -> all currents/powers/glows = 0, bulbOn = false, closedCurrentA = 3
const parallelOpen = computeCircuitMetrics({
  voltageV: 12,
  resistanceOhm: 6,
  branchResistancesOhm: [6, 12],
  switchClosed: false,
  topology: 'parallel',
});
assert.equal(parallelOpen.currentA, 0);
assert.equal(parallelOpen.powerW, 0);
assert.equal(parallelOpen.glowLevel, 0);
assert.equal(parallelOpen.branches.length, 2);
for (const b of parallelOpen.branches) {
  assert.equal(b.currentA, 0);
  assert.equal(b.powerW, 0);
  assert.equal(b.glowLevel, 0);
}
assert.equal(parallelOpen.bulbOn, false);
assert.equal(parallelOpen.closedCurrentA, 3);

// 8. Parallel (3-branch): 12 V, [6, 12, 12] Ω, closed -> R_eq=3, I=[2, 1, 1], I_total=4, P=48
const parallel3 = computeCircuitMetrics({
  voltageV: 12,
  resistanceOhm: 6,
  branchResistancesOhm: [6, 12, 12],
  switchClosed: true,
  topology: 'parallel',
});
assert.equal(parallel3.equivalentResistanceOhm, 3);
assert.deepEqual(
  parallel3.branches.map((b) => b.currentA),
  [2, 1, 1]
);
assert.equal(parallel3.currentA, 4);
assert.equal(parallel3.powerW, 48);
assert.equal(parallel3.bulbOn, true);

// 9. Parallel (5-branch): 10 V, [10, 10, 10, 10, 10] Ω -> R_eq=2, I_total=5; doubling R5 to 20 leaves I1..I4=1 and drops I_total to 4.5
const parallel5 = computeCircuitMetrics({
  voltageV: 10,
  resistanceOhm: 10,
  branchResistancesOhm: [10, 10, 10, 10, 10],
  switchClosed: true,
  topology: 'parallel',
});
assert.equal(parallel5.equivalentResistanceOhm, 2);
assert.deepEqual(
  parallel5.branches.map((b) => b.currentA),
  [1, 1, 1, 1, 1]
);
assert.equal(parallel5.currentA, 5);
assert.equal(parallel5.powerW, 50);

const parallel5R5Doubled = computeCircuitMetrics({
  voltageV: 10,
  resistanceOhm: 10,
  branchResistancesOhm: [10, 10, 10, 10, 20],
  switchClosed: true,
  topology: 'parallel',
});
assert.deepEqual(
  parallel5R5Doubled.branches.map((b) => b.currentA),
  [1, 1, 1, 1, 0.5]
);
assert.equal(parallel5R5Doubled.currentA, 4.5);
assert.ok(
  parallel5R5Doubled.branches[4].glowLevel < parallel5.branches[4].glowLevel,
  `expected branch 5 glow (${parallel5R5Doubled.branches[4].glowLevel}) < ${parallel5.branches[4].glowLevel}`
);
for (let i = 0; i < 4; i++) {
  assert.equal(parallel5R5Doubled.branches[i].glowLevel, parallel5.branches[i].glowLevel);
}

// 10. Parallel unknown bulb-only indicator branch (closed): 9 V, [null, 9], kinds ['bulb_only', 'resistor']
const indicatorClosed = computeCircuitMetrics({
  voltageV: 9,
  resistanceOhm: 9,
  branchResistancesOhm: [null, 9],
  branchKinds: ['bulb_only', 'resistor'],
  switchClosed: true,
  topology: 'parallel',
});
assert.equal(indicatorClosed.hasUnknownBranchResistance, true);
assert.equal(indicatorClosed.equivalentResistanceOhm, null);
assert.equal(indicatorClosed.currentA, null);
assert.equal(indicatorClosed.powerW, null);
assert.equal(indicatorClosed.closedCurrentA, null);
assert.equal(indicatorClosed.closedPowerW, null);
assert.equal(indicatorClosed.bulbOn, true);
assert.equal(indicatorClosed.branches[0].resistanceOhm, null);
assert.equal(indicatorClosed.branches[0].currentA, null);
assert.equal(indicatorClosed.branches[0].powerW, null);
assert.equal(indicatorClosed.branches[0].bulbOn, true);
assert.ok(
  indicatorClosed.branches[0].glowLevel > 0,
  `expected indicator bulb glowLevel > 0, got ${indicatorClosed.branches[0].glowLevel}`
);
assert.equal(indicatorClosed.branches[0].kind, 'bulb_only');
assert.equal(indicatorClosed.branches[1].resistanceOhm, 9);
assert.equal(indicatorClosed.branches[1].currentA, 1);
assert.equal(indicatorClosed.branches[1].powerW, 9);
assert.equal(indicatorClosed.branches[1].bulbOn, false);
assert.equal(indicatorClosed.branches[1].glowLevel, 0);
assert.equal(indicatorClosed.branches[1].kind, 'resistor');

// 11. Parallel unknown bulb-only indicator branch (open): switch open -> bulb off, totals & bulb current remain null, known branch = 0
const indicatorOpen = computeCircuitMetrics({
  voltageV: 9,
  resistanceOhm: 9,
  branchResistancesOhm: [null, 9],
  branchKinds: ['bulb_only', 'resistor'],
  switchClosed: false,
  topology: 'parallel',
});
assert.equal(indicatorOpen.hasUnknownBranchResistance, true);
assert.equal(indicatorOpen.equivalentResistanceOhm, null);
assert.equal(indicatorOpen.currentA, null);
assert.equal(indicatorOpen.powerW, null);
assert.equal(indicatorOpen.bulbOn, false);
assert.equal(indicatorOpen.glowLevel, 0);
assert.equal(indicatorOpen.branches[0].bulbOn, false);
assert.equal(indicatorOpen.branches[0].glowLevel, 0);
assert.equal(indicatorOpen.branches[0].currentA, null);
assert.equal(indicatorOpen.branches[0].powerW, null);
assert.equal(indicatorOpen.branches[1].currentA, 0);
assert.equal(indicatorOpen.branches[1].powerW, 0);
assert.equal(indicatorOpen.branches[1].bulbOn, false);

// 12. Parallel optional student-entered R1 = 10 Ω: 9 V, [10, 9], kinds ['bulb_only', 'resistor'], closed
const indicatorEntered = computeCircuitMetrics({
  voltageV: 9,
  resistanceOhm: 9,
  branchResistancesOhm: [10, 9],
  branchKinds: ['bulb_only', 'resistor'],
  switchClosed: true,
  topology: 'parallel',
});
assert.equal(indicatorEntered.hasUnknownBranchResistance, false);
assert.ok(
  indicatorEntered.currentA !== null && Math.abs(indicatorEntered.currentA - 1.9) < 1e-12,
  `expected currentA ≈ 1.9, got ${indicatorEntered.currentA}`
);
assert.equal(indicatorEntered.branches[0].currentA, 0.9);
assert.equal(indicatorEntered.branches[0].bulbOn, true);
assert.ok(indicatorEntered.branches[0].glowLevel > 0);
assert.equal(indicatorEntered.branches[1].currentA, 1);
assert.equal(indicatorEntered.branches[1].bulbOn, false);
assert.equal(indicatorEntered.branches[1].glowLevel, 0);
assert.ok(
  indicatorEntered.equivalentResistanceOhm !== null &&
    Math.abs(indicatorEntered.equivalentResistanceOhm - 90 / 19) < 1e-12,
  `expected R_eq ≈ 90/19, got ${indicatorEntered.equivalentResistanceOhm}`
);
assert.ok(
  indicatorEntered.powerW !== null && Math.abs(indicatorEntered.powerW - 17.1) < 1e-12,
  `expected powerW ≈ 17.1, got ${indicatorEntered.powerW}`
);

console.log('circuit.check.ts passed: 12/12 assertions ok');
console.log({
  closed9,
  open9,
  closed18,
  zeroV,
  parallelClosed,
  parallelR2Doubled,
  parallelOpen,
  parallel3,
  parallel5,
  parallel5R5Doubled,
  indicatorClosed,
  indicatorOpen,
  indicatorEntered,
});
