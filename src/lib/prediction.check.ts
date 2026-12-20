import { CIRCUIT_UI_COPY, VERIFY_COPY, type Lang } from './i18n';
import {
  buildPredictionVerdict,
  getConfirmedParamReadouts,
  getPredictionBundle,
  getPredictionCopy,
  haveParamsChangedSincePrediction,
  type LiveSimValues,
} from './prediction';
import type {
  ConfirmedCircuitParams,
  ConfirmedInclineParams,
  ConfirmedParameters,
  ConfirmedPendulumParams,
  ConfirmedProjectileParams,
} from '../types/kalakriti';

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    throw new Error(`Assertion failed: ${msg}`);
  }
}

const langs: Lang[] = ['en', 'hi', 'mr'];

// 1. Verify exact option IDs and paramsChangedNote across all locales
const expectedOptionIds = {
  inclined_plane: ['slide', 'stay_still', 'slide_if_friction_reduced'],
  simple_pendulum: ['same_period', 'faster_swing', 'slower_swing'],
  projectile: ['vx_const_g_on', 'all_zero', 'gravity_off'],
  electric_circuit: ['brighter', 'dimmer', 'same'],
} as const;

const expectedChangedNote: Record<Lang, string> = {
  en: 'Parameters changed since your prediction.',
  hi: 'आपके prediction के बाद parameters बदल गए हैं।',
  mr: 'तुमच्या prediction नंतर parameters बदलले आहेत.',
};

for (const lang of langs) {
  const copy = getPredictionCopy(lang);
  assert(
    copy.paramsChangedNote === expectedChangedNote[lang],
    `paramsChangedNote mismatch for ${lang}: got "${copy.paramsChangedNote}"`,
  );

  for (const arch of ['inclined_plane', 'simple_pendulum', 'projectile', 'electric_circuit'] as const) {
    const ids = copy.archetypes[arch].options.map((o) => o.id);
    const expected = expectedOptionIds[arch];
    assert(
      ids.length === expected.length && ids.every((id, i) => id === expected[i]),
      `option IDs mismatch for ${lang}/${arch}: got ${ids.join(', ')}`,
    );
  }
}

const baseSim: LiveSimValues = {
  angle: 30,
  mass: 2,
  friction: 0.2,
  assumedFrictionless: false,
  length: 1.8,
  velocity: 18,
  height: 4,
};

// 2. Acceptance case: inclined_plane, 30 deg, 2 kg, mu = 0.2
const slidingIncline: ConfirmedInclineParams = {
  diagram_type: 'inclined_plane',
  angle_degrees: 30,
  mass_kg: 2,
  friction_coefficient: 0.2,
  gravity_mps2: 9.81,
  assumedFrictionless: false,
};

const enSlidingVerdict = buildPredictionVerdict(slidingIncline, 'stay_still', 'en');
assert(
  enSlidingVerdict.startsWith('You predicted ') &&
    enSlidingVerdict.includes('. Observed: sliding with a = 3.21 m/s².') &&
    enSlidingVerdict.includes('At θ = 30° and μ = 0.20, mg sin θ (9.8 N) exceeds max friction (3.4 N).'),
  `Unexpected EN sliding incline verdict: ${enSlidingVerdict}`,
);

for (const lang of langs) {
  const v = buildPredictionVerdict(slidingIncline, 'slide', lang);
  assert(v.includes('3.21 m/s²'), `${lang} sliding incline missing 3.21 m/s²: ${v}`);
  assert(v.includes('30°') && v.includes('0.20'), `${lang} sliding incline missing confirmed numbers: ${v}`);
  const readouts = getConfirmedParamReadouts(slidingIncline, lang);
  assert(readouts.length === 4, `${lang} incline readouts length should be 4`);
  assert(
    readouts[0].value === '30°' &&
      readouts[1].value === '2 kg' &&
      readouts[2].value === '0.20' &&
      readouts[3].value === '9.81 m/s²',
    `${lang} incline readouts values mismatch: ${JSON.stringify(readouts)}`,
  );
}

// Prefix checks for HI and MR
assert(
  buildPredictionVerdict(slidingIncline, 'stay_still', 'hi').startsWith('आपने predict किया: ') &&
    buildPredictionVerdict(slidingIncline, 'stay_still', 'hi').includes('। Actual result: '),
  'HI verdict format mismatch',
);
assert(
  buildPredictionVerdict(slidingIncline, 'stay_still', 'mr').startsWith('तुम्ही predict केलं: ') &&
    buildPredictionVerdict(slidingIncline, 'stay_still', 'mr').includes('. Actual result: '),
  'MR verdict format mismatch',
);

// Check haveParamsChangedSincePrediction for incline (and verdict stays locked)
assert(
  !haveParamsChangedSincePrediction(slidingIncline, baseSim),
  'incline should report unchanged at confirmed values',
);
assert(
  !haveParamsChangedSincePrediction(slidingIncline, { ...baseSim, angle: 30.00005 }),
  'incline should respect 1e-4 tolerance',
);
assert(
  haveParamsChangedSincePrediction(slidingIncline, { ...baseSim, angle: 42 }),
  'incline should detect angle change',
);
assert(
  haveParamsChangedSincePrediction(slidingIncline, { ...baseSim, mass: 5 }),
  'incline should detect mass change',
);
assert(
  haveParamsChangedSincePrediction(slidingIncline, { ...baseSim, friction: 0.45 }),
  'incline should detect friction change',
);
assert(
  haveParamsChangedSincePrediction(slidingIncline, { ...baseSim, assumedFrictionless: true }),
  'incline should detect assumedFrictionless toggle',
);
assert(
  buildPredictionVerdict(slidingIncline, 'stay_still', 'en') === enSlidingVerdict,
  'buildPredictionVerdict must stay locked to confirmed values',
);

// Frictionless confirmed incline uses effective mu = 0
const frictionlessIncline: ConfirmedInclineParams = {
  ...slidingIncline,
  friction_coefficient: 0.35,
  assumedFrictionless: true,
};
assert(
  !haveParamsChangedSincePrediction(frictionlessIncline, {
    ...baseSim,
    friction: 0.9,
    assumedFrictionless: true,
  }),
  'effective mu should be 0 when assumedFrictionless is true',
);
assert(
  getConfirmedParamReadouts(frictionlessIncline, 'en')[2].value === '0.00',
  'frictionless confirmed readout should show 0.00',
);
assert(
  buildPredictionVerdict(frictionlessIncline, 'slide', 'en').includes('a = 4.90 m/s²'),
  `frictionless incline verdict mismatch: ${buildPredictionVerdict(frictionlessIncline, 'slide', 'en')}`,
);

// 3. Static incline: 18 deg, 4 kg, mu = 0.55
const staticIncline: ConfirmedInclineParams = {
  diagram_type: 'inclined_plane',
  angle_degrees: 18,
  mass_kg: 4,
  friction_coefficient: 0.55,
  gravity_mps2: 9.81,
  assumedFrictionless: false,
};

const enStaticVerdict = buildPredictionVerdict(staticIncline, 'slide', 'en');
assert(
  enStaticVerdict.includes('. Observed: static with a = 0.00 m/s².') &&
    enStaticVerdict.includes('At θ = 18° and μ = 0.55, max friction (20.5 N) holds against mg sin θ (12.1 N).'),
  `Unexpected EN static incline verdict: ${enStaticVerdict}`,
);
for (const lang of langs) {
  const v = buildPredictionVerdict(staticIncline, 'slide_if_friction_reduced', lang);
  assert(v.includes('a = 0.00 m/s²'), `${lang} static incline missing a = 0.00 m/s²: ${v}`);
  assert(v.includes('18°') && v.includes('0.55'), `${lang} static incline missing confirmed numbers: ${v}`);
}

// 4. Simple pendulum: L = 1.8 m, theta = 35 deg, m = 2 kg
const pendulum: ConfirmedPendulumParams = {
  diagram_type: 'simple_pendulum',
  length_m: 1.8,
  angle_degrees: 35,
  mass_kg: 2,
  gravity_mps2: 9.81,
};

const enPendulumVerdict = buildPredictionVerdict(pendulum, 'faster_swing', 'en');
assert(
  enPendulumVerdict.includes('. Observed: period T = 2.76 s (unchanged by mass).') &&
    enPendulumVerdict.includes('With L = 1.8 m and θ₀ = 35°, gravity accelerates the 2 kg bob equally so mass cancels out.'),
  `Unexpected EN pendulum verdict: ${enPendulumVerdict}`,
);
for (const lang of langs) {
  const v = buildPredictionVerdict(pendulum, 'same_period', lang);
  assert(v.includes('T = 2.76 s'), `${lang} pendulum missing T = 2.76 s: ${v}`);
  assert(v.includes('1.8') && v.includes('35°') && v.includes('2 kg'), `${lang} pendulum missing confirmed numbers: ${v}`);
  const readouts = getConfirmedParamReadouts(pendulum, lang);
  assert(
    readouts.length === 4 &&
      readouts[0].value === '1.8 m' &&
      readouts[1].value === '35°' &&
      readouts[2].value === '2 kg' &&
      readouts[3].value === '9.81 m/s²',
    `${lang} pendulum readouts mismatch: ${JSON.stringify(readouts)}`,
  );
}
const pendulumSim: LiveSimValues = { ...baseSim, length: 1.8, angle: 35, mass: 2 };
assert(!haveParamsChangedSincePrediction(pendulum, pendulumSim), 'pendulum should be unchanged');
assert(haveParamsChangedSincePrediction(pendulum, { ...pendulumSim, length: 2.5 }), 'pendulum length change');
assert(haveParamsChangedSincePrediction(pendulum, { ...pendulumSim, angle: 20 }), 'pendulum angle change');
assert(haveParamsChangedSincePrediction(pendulum, { ...pendulumSim, mass: 4 }), 'pendulum mass change');

// 5. Projectile: v0 = 18 m/s, theta = 45 deg, h = 4 m
const projectile: ConfirmedProjectileParams = {
  diagram_type: 'projectile',
  initial_velocity_mps: 18,
  angle_degrees: 45,
  height_m: 4,
  gravity_mps2: 9.81,
};

const enProjectileVerdict = buildPredictionVerdict(projectile, 'gravity_off', 'en');
assert(
  enProjectileVerdict.includes('. Observed: vₓ stays 12.7 m/s across the arc with downward g (range R = 36.6 m).') &&
    enProjectileVerdict.includes('From v₀ = 18 m/s, θ = 45°, and h = 4 m, only vᵧ drops to 0 at the 12.3 m peak while g = 9.81 m/s² keeps pulling down.'),
  `Unexpected EN projectile verdict: ${enProjectileVerdict}`,
);
for (const lang of langs) {
  const v = buildPredictionVerdict(projectile, 'vx_const_g_on', lang);
  assert(v.includes('12.7 m/s') && v.includes('R = 36.6 m'), `${lang} projectile missing vx/R: ${v}`);
  assert(v.includes('18 m/s') && v.includes('45°') && v.includes('4 m'), `${lang} projectile missing confirmed numbers: ${v}`);
  const readouts = getConfirmedParamReadouts(projectile, lang);
  assert(
    readouts.length === 4 &&
      readouts[0].value === '18 m/s' &&
      readouts[1].value === '45°' &&
      readouts[2].value === '4 m' &&
      readouts[3].value === '9.81 m/s²',
    `${lang} projectile readouts mismatch: ${JSON.stringify(readouts)}`,
  );
}
const projectileSim: LiveSimValues = { ...baseSim, velocity: 18, angle: 45, height: 4 };
assert(!haveParamsChangedSincePrediction(projectile, projectileSim), 'projectile should be unchanged');
assert(haveParamsChangedSincePrediction(projectile, { ...projectileSim, velocity: 22 }), 'projectile velocity change');
assert(haveParamsChangedSincePrediction(projectile, { ...projectileSim, angle: 60 }), 'projectile angle change');
assert(haveParamsChangedSincePrediction(projectile, { ...projectileSim, height: 0 }), 'projectile height change');

// 6. Electric circuit: closed switch (9 V, 9 Ω, true)
const closedCircuit: ConfirmedCircuitParams = {
  diagram_type: 'electric_circuit',
  battery_voltage_v: 9,
  total_resistance_ohm: 9,
  switch_closed: true,
};

const closedEnBundle = getPredictionBundle(closedCircuit, 'en');
assert(
  closedEnBundle.question ===
    'If resistance doubles, will the bulb get brighter, dimmer, or stay the same?',
  `Unexpected closed circuit EN question: ${closedEnBundle.question}`,
);
assert(
  closedEnBundle.options.map((o) => o.id).join(',') === 'brighter,dimmer,same',
  'closed circuit option IDs mismatch',
);

const expectedDimmerWord: Record<Lang, string> = {
  en: 'dimmer',
  hi: 'dim',
  mr: 'dim',
};

for (const lang of langs) {
  const v = buildPredictionVerdict(closedCircuit, 'brighter', lang);
  assert(
    v.includes('1.00 A') && v.includes('0.50 A') && v.includes('9.00 W') && v.includes('4.50 W'),
    `${lang} closed circuit verdict missing metrics: ${v}`,
  );
  assert(
    v.includes(expectedDimmerWord[lang]),
    `${lang} closed circuit verdict missing '${expectedDimmerWord[lang]}': ${v}`,
  );
  assert(v.includes('I = V / R'), `${lang} closed circuit verdict missing I = V / R: ${v}`);
  const readouts = getConfirmedParamReadouts(closedCircuit, lang);
  assert(readouts.length === 4, `${lang} circuit readouts length should be 4`);
  assert(
    readouts[0].value === '9 V' && readouts[1].value === '9 Ω',
    `${lang} circuit readouts values mismatch: ${JSON.stringify(readouts)}`,
  );
}

// 7. Electric circuit: open switch (9 V, 9 Ω, false)
const openCircuit: ConfirmedCircuitParams = {
  diagram_type: 'electric_circuit',
  battery_voltage_v: 9,
  total_resistance_ohm: 9,
  switch_closed: false,
};

const openEnBundle = getPredictionBundle(openCircuit, 'en');
assert(
  openEnBundle.question ===
    'The switch stays open and resistance doubles. Will the bulb get brighter, dimmer, or stay the same?',
  `Unexpected open circuit EN question: ${openEnBundle.question}`,
);
assert(
  openEnBundle.options.map((o) => o.id).join(',') === 'brighter,dimmer,same',
  'open circuit option IDs mismatch',
);

const expectedClosePrompt: Record<Lang, string> = {
  en: 'Close the switch',
  hi: 'Switch Closed करें',
  mr: 'Switch Closed करा',
};

for (const lang of langs) {
  const v = buildPredictionVerdict(openCircuit, 'dimmer', lang);
  assert(v.includes('0.00 A'), `${lang} open circuit verdict missing 0.00 A: ${v}`);
  assert(v.includes('0.00 W'), `${lang} open circuit verdict missing 0.00 W: ${v}`);
  assert(
    v.includes(expectedClosePrompt[lang]),
    `${lang} open circuit verdict missing close prompt '${expectedClosePrompt[lang]}': ${v}`,
  );
  const observedMarker = lang === 'en' ? 'Observed: ' : 'Actual result: ';
  const observedPart = v.split(observedMarker)[1] ?? '';
  assert(
    observedPart.length > 0 &&
      !observedPart.toLowerCase().includes('dim') &&
      !observedPart.includes('धीमा') &&
      !observedPart.includes('मंद'),
    `${lang} open circuit observed/reason must NOT say dimmer: ${observedPart}`,
  );
  const vSame = buildPredictionVerdict(openCircuit, 'same', lang);
  assert(
    !vSame.toLowerCase().includes('dim') && !vSame.includes('धीमा') && !vSame.includes('मंद'),
    `${lang} open circuit verdict with 'same' must NOT say dimmer: ${vSame}`,
  );
  const readouts = getConfirmedParamReadouts(openCircuit, lang);
  assert(readouts.length === 4, `${lang} open circuit readouts length should be 4`);
}

// Parameter change detection for electric_circuit
const circuitSim: LiveSimValues = {
  ...baseSim,
  voltage: 9,
  resistance: 9,
  switchClosed: true,
};
assert(
  !haveParamsChangedSincePrediction(closedCircuit, circuitSim),
  'circuit should be unchanged at confirmed values',
);
assert(
  haveParamsChangedSincePrediction(closedCircuit, { ...circuitSim, voltage: 12 }),
  'circuit should detect voltage change',
);
assert(
  haveParamsChangedSincePrediction(closedCircuit, { ...circuitSim, resistance: 18 }),
  'circuit should detect resistance change',
);
assert(
  haveParamsChangedSincePrediction(closedCircuit, { ...circuitSim, switchClosed: false }),
  'circuit should detect switchClosed change',
);

// 8. Parallel electric circuits: 2-branch, 3-branch, and 5-branch (closed & open across en/hi/mr)
const expectedParallelSamePhrase: Record<Lang, string> = {
  en: 'stays the same',
  hi: 'same रहता है',
  mr: 'same राहतो',
};

const expectedClosedSwitchLabel: Record<Lang, string> = {
  en: 'Closed',
  hi: 'Closed',
  mr: 'Closed',
};

const expectedOpenSwitchLabel: Record<Lang, string> = {
  en: 'Open',
  hi: 'Open',
  mr: 'Open',
};

interface ParallelCase {
  name: string;
  confirmed: ConfirmedCircuitParams;
  rn: string;
  inSub: string;
  expectedSummary: string;
  closedQuestions: Record<Lang, string>;
  openQuestions: Record<Lang, string>;
  closedMetricsTokens: string[];
}

const parallelCases: ParallelCase[] = [
  {
    name: '2-branch (12 V, [6, 12])',
    confirmed: {
      diagram_type: 'electric_circuit',
      circuit_topology: 'parallel',
      battery_voltage_v: 12,
      total_resistance_ohm: 4,
      branch_resistances_ohm: [6, 12],
      switch_closed: true,
    },
    rn: 'R₂',
    inSub: 'I₂',
    expectedSummary: '6 Ω · 12 Ω',
    closedQuestions: {
      en: 'If Branch 2 resistance (R₂) doubles, will Bulb 1 get brighter, dimmer, or stay the same?',
      hi: 'अगर Branch 2 का resistance (R₂) double हो जाए, तो Bulb 1 ज़्यादा bright होगा, dim होगा, या same रहेगा?',
      mr: 'जर Branch 2 चं resistance (R₂) double झालं, तर Bulb 1 जास्त bright होईल, dim होईल, की same राहील?',
    },
    openQuestions: {
      en: 'The switch stays open and R₂ doubles. Will Bulb 1 get brighter, dimmer, or stay the same?',
      hi: 'Switch open रहता है और R₂ double हो जाता है। क्या Bulb 1 ज़्यादा bright होगा, dim होगा, या same रहेगा?',
      mr: 'Switch open राहतो आणि R₂ double होतं. Bulb 1 जास्त bright होईल, dim होईल, की same राहील?',
    },
    closedMetricsTokens: ['I₁ = 2.00 A', 'I₂', '1.00 A', '0.50 A', '3.00 A', '2.50 A', '12 V', 'R₂'],
  },
  {
    name: '3-branch (12 V, [6, 12, 12])',
    confirmed: {
      diagram_type: 'electric_circuit',
      circuit_topology: 'parallel',
      battery_voltage_v: 12,
      total_resistance_ohm: 3,
      branch_resistances_ohm: [6, 12, 12],
      switch_closed: true,
    },
    rn: 'R₃',
    inSub: 'I₃',
    expectedSummary: '6 Ω · 12 Ω · 12 Ω',
    closedQuestions: {
      en: 'If Branch 3 resistance (R₃) doubles, will Bulb 1 get brighter, dimmer, or stay the same?',
      hi: 'अगर Branch 3 का resistance (R₃) double हो जाए, तो Bulb 1 ज़्यादा bright होगा, dim होगा, या same रहेगा?',
      mr: 'जर Branch 3 चं resistance (R₃) double झालं, तर Bulb 1 जास्त bright होईल, dim होईल, की same राहील?',
    },
    openQuestions: {
      en: 'The switch stays open and R₃ doubles. Will Bulb 1 get brighter, dimmer, or stay the same?',
      hi: 'Switch open रहता है और R₃ double हो जाता है। क्या Bulb 1 ज़्यादा bright होगा, dim होगा, या same रहेगा?',
      mr: 'Switch open राहतो आणि R₃ double होतं. Bulb 1 जास्त bright होईल, dim होईल, की same राहील?',
    },
    closedMetricsTokens: ['I₁ = 2.00 A', 'I₃', '1.00 A', '0.50 A', '4.00 A', '3.50 A', '12 V', 'R₃'],
  },
  {
    name: '5-branch (10 V, [10, 10, 10, 10, 10])',
    confirmed: {
      diagram_type: 'electric_circuit',
      circuit_topology: 'parallel',
      battery_voltage_v: 10,
      total_resistance_ohm: 2,
      branch_resistances_ohm: [10, 10, 10, 10, 10],
      switch_closed: true,
    },
    rn: 'R₅',
    inSub: 'I₅',
    expectedSummary: '10 Ω · 10 Ω · 10 Ω · 10 Ω · 10 Ω',
    closedQuestions: {
      en: 'If Branch 5 resistance (R₅) doubles, will Bulb 1 get brighter, dimmer, or stay the same?',
      hi: 'अगर Branch 5 का resistance (R₅) double हो जाए, तो Bulb 1 ज़्यादा bright होगा, dim होगा, या same रहेगा?',
      mr: 'जर Branch 5 चं resistance (R₅) double झालं, तर Bulb 1 जास्त bright होईल, dim होईल, की same राहील?',
    },
    openQuestions: {
      en: 'The switch stays open and R₅ doubles. Will Bulb 1 get brighter, dimmer, or stay the same?',
      hi: 'Switch open रहता है और R₅ double हो जाता है। क्या Bulb 1 ज़्यादा bright होगा, dim होगा, या same रहेगा?',
      mr: 'Switch open राहतो आणि R₅ double होतं. Bulb 1 जास्त bright होईल, dim होईल, की same राहील?',
    },
    closedMetricsTokens: ['I₁ = 1.00 A', 'I₅', '1.00 A', '0.50 A', '5.00 A', '4.50 A', '10 V', 'R₅'],
  },
];

for (const tc of parallelCases) {
  const closed = tc.confirmed;
  const open: ConfirmedCircuitParams = { ...closed, switch_closed: false };
  const branchCount = closed.branch_resistances_ohm!.length;

  for (const lang of langs) {
    const circuitCopy = CIRCUIT_UI_COPY[lang];
    const verifyCopy = VERIFY_COPY[lang];

    // Closed switch
    const closedBundle = getPredictionBundle(closed, lang);
    assert(
      closedBundle.question === tc.closedQuestions[lang],
      `${lang} ${tc.name} closed question mismatch: ${closedBundle.question}`,
    );
    assert(
      closedBundle.options.map((o) => o.id).join(',') === 'brighter,dimmer,same',
      `${lang} ${tc.name} closed option IDs mismatch`,
    );

    const vClosed = buildPredictionVerdict(closed, 'dimmer', lang);
    for (const token of tc.closedMetricsTokens) {
      assert(
        vClosed.includes(token),
        `${lang} ${tc.name} closed verdict missing '${token}': ${vClosed}`,
      );
    }
    assert(
      vClosed.includes(expectedParallelSamePhrase[lang]),
      `${lang} ${tc.name} closed verdict missing '${expectedParallelSamePhrase[lang]}': ${vClosed}`,
    );

    const closedReadouts = getConfirmedParamReadouts(closed, lang);
    assert(closedReadouts.length === 4, `${lang} ${tc.name} closed readouts length should be 4`);
    assert(
      closedReadouts[0].label === verifyCopy.voltageLabel &&
        closedReadouts[0].value === `${closed.battery_voltage_v} V` &&
        closedReadouts[1].label === circuitCopy.branchResistancesSummaryLabel &&
        closedReadouts[1].value === tc.expectedSummary &&
        closedReadouts[2].label === circuitCopy.loopTypeLabel &&
        closedReadouts[2].value === circuitCopy.loopTypeParallel(branchCount) &&
        closedReadouts[3].label === circuitCopy.switchStateLabel &&
        closedReadouts[3].value === expectedClosedSwitchLabel[lang],
      `${lang} ${tc.name} closed readouts mismatch: ${JSON.stringify(closedReadouts)}`,
    );

    // Open switch
    const openBundle = getPredictionBundle(open, lang);
    assert(
      openBundle.question === tc.openQuestions[lang],
      `${lang} ${tc.name} open question mismatch: ${openBundle.question}`,
    );
    assert(
      openBundle.options.map((o) => o.id).join(',') === 'brighter,dimmer,same',
      `${lang} ${tc.name} open option IDs mismatch`,
    );

    const vOpen = buildPredictionVerdict(open, 'dimmer', lang);
    assert(vOpen.includes('0.00 A'), `${lang} ${tc.name} open verdict missing 0.00 A: ${vOpen}`);
    assert(vOpen.includes('0.00 W'), `${lang} ${tc.name} open verdict missing 0.00 W: ${vOpen}`);
    assert(vOpen.includes(tc.rn), `${lang} ${tc.name} open verdict missing ${tc.rn}: ${vOpen}`);
    assert(
      vOpen.includes(expectedClosePrompt[lang]),
      `${lang} ${tc.name} open verdict missing close prompt '${expectedClosePrompt[lang]}': ${vOpen}`,
    );
    const observedMarker = lang === 'en' ? 'Observed: ' : 'Actual result: ';
    const observedPart = vOpen.split(observedMarker)[1] ?? '';
    assert(
      observedPart.length > 0 &&
        !observedPart.toLowerCase().includes('dim') &&
        !observedPart.includes('धीमा') &&
        !observedPart.includes('मंद'),
      `${lang} ${tc.name} open observed/reason must NOT say dimmer: ${observedPart}`,
    );

    const openReadouts = getConfirmedParamReadouts(open, lang);
    assert(
      openReadouts.length === 4 &&
        openReadouts[2].value === circuitCopy.loopTypeParallel(branchCount) &&
        openReadouts[3].value === expectedOpenSwitchLabel[lang],
      `${lang} ${tc.name} open readouts mismatch: ${JSON.stringify(openReadouts)}`,
    );
  }
}

// 9. Parameter change detection for parallel electric_circuit (2-, 3-, and 5-branch)
const parallel2 = parallelCases[0].confirmed;
const parallel2Sim: LiveSimValues = {
  ...baseSim,
  voltage: 12,
  branchResistances: [6, 12],
  switchClosed: true,
};
assert(
  !haveParamsChangedSincePrediction(parallel2, parallel2Sim),
  '2-branch parallel circuit should be unchanged at confirmed values',
);
assert(
  !haveParamsChangedSincePrediction(parallel2, {
    ...parallel2Sim,
    branchResistances: [6, 12.00005],
  }),
  '2-branch parallel circuit should respect 1e-4 tolerance on branchResistances',
);
assert(
  haveParamsChangedSincePrediction(parallel2, { ...parallel2Sim, voltage: 9 }),
  '2-branch parallel circuit should detect voltage change',
);
assert(
  haveParamsChangedSincePrediction(parallel2, { ...parallel2Sim, branchResistances: [8, 12] }),
  '2-branch parallel circuit should detect branch 1 resistance change',
);
assert(
  haveParamsChangedSincePrediction(parallel2, { ...parallel2Sim, branchResistances: [6, 24] }),
  '2-branch parallel circuit should detect branch 2 resistance change',
);
assert(
  haveParamsChangedSincePrediction(parallel2, {
    ...parallel2Sim,
    branchResistances: [6, 12, 12],
  }),
  '2-branch parallel circuit should detect branch count mismatch',
);
assert(
  haveParamsChangedSincePrediction(parallel2, { ...parallel2Sim, switchClosed: false }),
  '2-branch parallel circuit should detect switchClosed change',
);

const parallel3 = parallelCases[1].confirmed;
const parallel3Sim: LiveSimValues = {
  ...baseSim,
  voltage: 12,
  branchResistances: [6, 12, 12],
  switchClosed: true,
};
assert(
  !haveParamsChangedSincePrediction(parallel3, parallel3Sim),
  '3-branch parallel circuit should be unchanged at confirmed values',
);
assert(
  haveParamsChangedSincePrediction(parallel3, { ...parallel3Sim, branchResistances: [6, 12, 24] }),
  '3-branch parallel circuit should detect branch 3 resistance change',
);

const parallel5 = parallelCases[2].confirmed;
const parallel5Sim: LiveSimValues = {
  ...baseSim,
  voltage: 10,
  branchResistances: [10, 10, 10, 10, 10],
  switchClosed: true,
};
assert(
  !haveParamsChangedSincePrediction(parallel5, parallel5Sim),
  '5-branch parallel circuit should be unchanged at confirmed values',
);
assert(
  haveParamsChangedSincePrediction(parallel5, {
    ...parallel5Sim,
    branchResistances: [10, 10, 10, 10, 20],
  }),
  '5-branch parallel circuit should detect branch 5 resistance change',
);

// 10. Parallel electric circuit with unknown bulb-only indicator branch (9 V, [null, 9], closed & open across en/hi/mr)
const unknownBulbClosed: ConfirmedCircuitParams = {
  diagram_type: 'electric_circuit',
  circuit_topology: 'parallel',
  battery_voltage_v: 9,
  total_resistance_ohm: null,
  branch_resistances_ohm: [null, 9],
  branch_kinds: ['bulb_only', 'resistor'],
  switch_closed: true,
};
const unknownBulbOpen: ConfirmedCircuitParams = {
  ...unknownBulbClosed,
  switch_closed: false,
};

for (const lang of langs) {
  const circuitCopy = CIRCUIT_UI_COPY[lang];
  const verifyCopy = VERIFY_COPY[lang];
  const expectedUnknownSummary = `${circuitCopy.unknownValue} · 9 Ω`;

  // Closed switch
  const closedBundle = getPredictionBundle(unknownBulbClosed, lang);
  assert(
    closedBundle.question.includes('R₂'),
    `${lang} unknown-bulb closed question should ask about R₂: ${closedBundle.question}`,
  );
  assert(
    closedBundle.options.map((o) => o.id).join(',') === 'brighter,dimmer,same',
    `${lang} unknown-bulb closed option IDs mismatch`,
  );

  const closedReadouts = getConfirmedParamReadouts(unknownBulbClosed, lang);
  assert(
    closedReadouts.length === 4 &&
      closedReadouts[0].label === verifyCopy.voltageLabel &&
      closedReadouts[0].value === '9 V' &&
      closedReadouts[1].label === circuitCopy.branchResistancesSummaryLabel &&
      closedReadouts[1].value === expectedUnknownSummary &&
      !closedReadouts[1].value.includes('null') &&
      !closedReadouts[1].value.includes('NaN') &&
      closedReadouts[2].value === circuitCopy.loopTypeParallel(2) &&
      closedReadouts[3].value === expectedClosedSwitchLabel[lang],
    `${lang} unknown-bulb closed readouts mismatch: ${JSON.stringify(closedReadouts)}`,
  );

  const vClosed = buildPredictionVerdict(unknownBulbClosed, 'dimmer', lang);
  assert(
    !vClosed.includes('NaN') &&
      !vClosed.includes('null') &&
      !vClosed.includes('undefined') &&
      !vClosed.includes('0.00 A'),
    `${lang} unknown-bulb closed verdict must not contain NaN/null/undefined/0.00 A: ${vClosed}`,
  );
  assert(
    vClosed.includes('1.00 A') &&
      vClosed.includes('0.50 A') &&
      vClosed.includes('I₂') &&
      vClosed.includes('R₂') &&
      vClosed.includes('9 V') &&
      vClosed.includes(expectedParallelSamePhrase[lang]),
    `${lang} unknown-bulb closed verdict missing expected tokens: ${vClosed}`,
  );

  // Open switch
  const openBundle = getPredictionBundle(unknownBulbOpen, lang);
  assert(
    openBundle.question.includes('R₂'),
    `${lang} unknown-bulb open question should ask about R₂: ${openBundle.question}`,
  );

  const openReadouts = getConfirmedParamReadouts(unknownBulbOpen, lang);
  assert(
    openReadouts.length === 4 &&
      openReadouts[1].value === expectedUnknownSummary &&
      openReadouts[3].value === expectedOpenSwitchLabel[lang],
    `${lang} unknown-bulb open readouts mismatch: ${JSON.stringify(openReadouts)}`,
  );

  const vOpen = buildPredictionVerdict(unknownBulbOpen, 'dimmer', lang);
  assert(
    !vOpen.includes('NaN') && !vOpen.includes('null') && !vOpen.includes('undefined'),
    `${lang} unknown-bulb open verdict must not contain NaN/null/undefined: ${vOpen}`,
  );
  assert(
    vOpen.includes('0.00 A') &&
      vOpen.includes('0.00 W') &&
      vOpen.includes('R₂') &&
      vOpen.includes(expectedClosePrompt[lang]),
    `${lang} unknown-bulb open verdict missing expected tokens: ${vOpen}`,
  );
  const observedMarker = lang === 'en' ? 'Observed: ' : 'Actual result: ';
  const observedPart = vOpen.split(observedMarker)[1] ?? '';
  assert(
    observedPart.length > 0 &&
      !observedPart.toLowerCase().includes('dim') &&
      !observedPart.includes('धीमा') &&
      !observedPart.includes('मंद'),
    `${lang} unknown-bulb open observed/reason must NOT say dimmer: ${observedPart}`,
  );
}

// All-unknown branches ([null, null]) closed & open safety checks across en/hi/mr
const allUnknownClosed: ConfirmedCircuitParams = {
  diagram_type: 'electric_circuit',
  circuit_topology: 'parallel',
  battery_voltage_v: 9,
  total_resistance_ohm: null,
  branch_resistances_ohm: [null, null],
  branch_kinds: ['bulb_only', 'bulb_only'],
  switch_closed: true,
};
const allUnknownOpen: ConfirmedCircuitParams = {
  ...allUnknownClosed,
  switch_closed: false,
};
for (const lang of langs) {
  const vClosedAll = buildPredictionVerdict(allUnknownClosed, 'same', lang);
  assert(
    !vClosedAll.includes('NaN') &&
      !vClosedAll.includes('null') &&
      !vClosedAll.includes('0.00 A') &&
      vClosedAll.includes(expectedParallelSamePhrase[lang]) &&
      vClosedAll.includes('9 V'),
    `${lang} all-unknown closed verdict mismatch: ${vClosedAll}`,
  );
  const vOpenAll = buildPredictionVerdict(allUnknownOpen, 'same', lang);
  assert(
    !vOpenAll.includes('NaN') &&
      !vOpenAll.includes('null') &&
      vOpenAll.includes('0.00 A') &&
      vOpenAll.includes(expectedClosePrompt[lang]),
    `${lang} all-unknown open verdict mismatch: ${vOpenAll}`,
  );
}

// Parameter change detection for nullable branch resistances
const unknownBulbSim: LiveSimValues = {
  ...baseSim,
  voltage: 9,
  branchResistances: [null, 9],
  switchClosed: true,
};
assert(
  !haveParamsChangedSincePrediction(unknownBulbClosed, unknownBulbSim),
  'unknown-bulb parallel circuit should be unchanged when branch 1 stays null',
);
assert(
  !haveParamsChangedSincePrediction(unknownBulbClosed, {
    ...unknownBulbSim,
    branchResistances: [null, 9.00005],
  }),
  'unknown-bulb parallel circuit should respect 1e-4 tolerance on known branch',
);
assert(
  haveParamsChangedSincePrediction(unknownBulbClosed, {
    ...unknownBulbSim,
    branchResistances: [10, 9],
  }),
  'unknown-bulb parallel circuit should detect entering 10 for null branch',
);
assert(
  haveParamsChangedSincePrediction(unknownBulbClosed, {
    ...unknownBulbSim,
    branchResistances: [null, 18],
  }),
  'unknown-bulb parallel circuit should detect changing known branch resistance',
);
assert(
  haveParamsChangedSincePrediction(
    { ...unknownBulbClosed, branch_resistances_ohm: [10, 9], total_resistance_ohm: 90 / 19 },
    { ...unknownBulbSim, branchResistances: [null, 9] },
  ),
  'parallel circuit should detect clearing a known branch back to null',
);

// 11. Smart-translate readout checks: English labels across all langs + localHint in mr/hi only where expected
const expectedReadoutSpecs: Array<{
  name: string;
  confirmed: ConfirmedParameters;
  labels: string[];
  hints: Record<Lang, Array<string | undefined>>;
}> = [
  {
    name: 'inclined_plane',
    confirmed: slidingIncline,
    labels: ['Angle (θ)', 'Mass (m)', 'Friction (μ)', 'Gravity (g)'],
    hints: {
      en: [undefined, undefined, undefined, undefined],
      mr: ['कोन', 'वस्तुमान', 'घर्षण', 'गुरुत्व'],
      hi: ['कोण', 'द्रव्यमान', 'घर्षण', 'गुरुत्व'],
    },
  },
  {
    name: 'simple_pendulum',
    confirmed: pendulum,
    labels: ['Length (L)', 'Release angle (θ₀)', 'Mass (m)', 'Gravity (g)'],
    hints: {
      en: [undefined, undefined, undefined, undefined],
      mr: ['लांबी', 'कोन', 'वस्तुमान', 'गुरुत्व'],
      hi: ['लंबाई', 'कोण', 'द्रव्यमान', 'गुरुत्व'],
    },
  },
  {
    name: 'projectile',
    confirmed: projectile,
    labels: ['Launch speed (v₀)', 'Launch angle (θ)', 'Height (h)', 'Gravity (g)'],
    hints: {
      en: [undefined, undefined, undefined, undefined],
      mr: ['वेग', 'कोन', 'उंची', 'गुरुत्व'],
      hi: ['वेग', 'कोण', 'ऊंचाई', 'गुरुत्व'],
    },
  },
  {
    name: 'series_circuit',
    confirmed: closedCircuit,
    labels: ['Battery voltage (V)', 'Total resistance (R)', 'Switch', 'Loop type'],
    hints: {
      en: [undefined, undefined, undefined, undefined],
      mr: [undefined, 'रोध', undefined, undefined],
      hi: [undefined, 'प्रतिरोध', undefined, undefined],
    },
  },
  {
    name: 'parallel_circuit',
    confirmed: parallel2,
    labels: ['Battery voltage (V)', 'Branch resistances', 'Loop type', 'Switch'],
    hints: {
      en: [undefined, undefined, undefined, undefined],
      mr: [undefined, 'रोध', undefined, undefined],
      hi: [undefined, 'प्रतिरोध', undefined, undefined],
    },
  },
];

for (const spec of expectedReadoutSpecs) {
  for (const lang of langs) {
    const readouts = getConfirmedParamReadouts(spec.confirmed, lang);
    assert(
      readouts.length === spec.labels.length,
      `${lang} ${spec.name} readout length mismatch`,
    );
    readouts.forEach((r, idx) => {
      assert(
        r.label === spec.labels[idx],
        `${lang} ${spec.name} readout[${idx}] label should stay English '${spec.labels[idx]}', got '${r.label}'`,
      );
      assert(
        r.localHint === spec.hints[lang][idx],
        `${lang} ${spec.name} readout[${idx}] localHint expected '${spec.hints[lang][idx]}', got '${r.localHint}'`,
      );
      if (lang === 'en') {
        assert(
          !('localHint' in r),
          `en ${spec.name} readout[${idx}] should omit localHint property`,
        );
      }
    });
  }
}

console.log('prediction.check passed: all assertions succeeded.');
