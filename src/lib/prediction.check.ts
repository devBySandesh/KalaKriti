import type { Lang } from './i18n';
import {
  buildPredictionVerdict,
  getConfirmedParamReadouts,
  getPredictionCopy,
  haveParamsChangedSincePrediction,
  type LiveSimValues,
} from './prediction';
import type {
  ConfirmedInclineParams,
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
} as const;

const expectedChangedNote: Record<Lang, string> = {
  en: 'Parameters changed since your prediction.',
  hi: 'आपके अनुमान के बाद पैरामीटर बदले गए हैं।',
  mr: 'तुमच्या अंदाजानंतर पॅरामीटर्स बदलले आहेत.',
};

for (const lang of langs) {
  const copy = getPredictionCopy(lang);
  assert(
    copy.paramsChangedNote === expectedChangedNote[lang],
    `paramsChangedNote mismatch for ${lang}: got "${copy.paramsChangedNote}"`,
  );

  for (const arch of ['inclined_plane', 'simple_pendulum', 'projectile'] as const) {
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
  buildPredictionVerdict(slidingIncline, 'stay_still', 'hi').startsWith('आपने अनुमान लगाया: ') &&
    buildPredictionVerdict(slidingIncline, 'stay_still', 'hi').includes('। देखा गया: '),
  'HI verdict format mismatch',
);
assert(
  buildPredictionVerdict(slidingIncline, 'stay_still', 'mr').startsWith('तुम्ही अंदाज लावला: ') &&
    buildPredictionVerdict(slidingIncline, 'stay_still', 'mr').includes('. प्रत्यक्षात दिसले: '),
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

console.log('prediction.check passed: all assertions succeeded.');
