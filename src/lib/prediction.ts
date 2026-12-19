import type { Lang } from './i18n';
import {
  computeInclineMetrics,
  computePendulumMetrics,
  computeProjectileMetrics,
} from './physics';
import type { ConfirmedParameters, SupportedArchetype } from '../types/kalakriti';

export interface PredictionOption {
  id: string;
  label: string;
  predictedPhrase: string;
}

export interface ArchetypePredictionBundle {
  question: string;
  options: PredictionOption[];
}

export interface PredictionLocaleCopy {
  gateKicker: string;
  playPromptLabel: string;
  playReadyLabel: string;
  pauseLabel: string;
  resetLabel: string;
  confirmedParamsTitle: string;
  confirmedParamsHint: string;
  paramsChangedNote: string;
  archetypes: Record<SupportedArchetype, ArchetypePredictionBundle>;
}

export interface LiveSimValues {
  angle: number;
  mass: number;
  friction: number;
  assumedFrictionless: boolean;
  length: number;
  velocity: number;
  height: number;
}

const TOLERANCE = 1e-4;

const PREDICTION_COPY: Record<Lang, PredictionLocaleCopy> = {
  en: {
    gateKicker: 'Predict before running',
    playPromptLabel: 'Pick a prediction to play',
    playReadyLabel: 'Play & check',
    pauseLabel: 'Pause',
    resetLabel: 'Reset',
    confirmedParamsTitle: 'Confirmed diagram parameters',
    confirmedParamsHint: 'Your prediction verdict is always locked to these confirmed values.',
    paramsChangedNote: 'Parameters changed since your prediction.',
    archetypes: {
      inclined_plane: {
        question: 'With these confirmed values, what will the block do when released?',
        options: [
          {
            id: 'slide',
            label: 'It will slide down the slope',
            predictedPhrase: 'it would slide down the slope',
          },
          {
            id: 'stay_still',
            label: 'It will stay still on the slope',
            predictedPhrase: 'it would stay still on the slope',
          },
          {
            id: 'slide_if_friction_reduced',
            label: 'It will slide only if friction is reduced',
            predictedPhrase: 'it would slide only if friction is reduced',
          },
        ],
      },
      simple_pendulum: {
        question: 'If the bob mass changes while length L stays fixed, what happens to the period?',
        options: [
          {
            id: 'same_period',
            label: 'Same period (unchanged by mass)',
            predictedPhrase: 'the period would stay the same',
          },
          {
            id: 'faster_swing',
            label: 'Faster swing (shorter period)',
            predictedPhrase: 'a heavier bob would swing faster',
          },
          {
            id: 'slower_swing',
            label: 'Slower swing (longer period)',
            predictedPhrase: 'a heavier bob would swing slower',
          },
        ],
      },
      projectile: {
        question: 'At the highest point of the arc, what happens to velocity and gravity?',
        options: [
          {
            id: 'vx_const_g_on',
            label: 'vₓ stays constant and gravity stays on',
            predictedPhrase: 'vₓ would stay constant with gravity still on',
          },
          {
            id: 'all_zero',
            label: 'Total velocity becomes zero',
            predictedPhrase: 'total velocity would become zero at the peak',
          },
          {
            id: 'gravity_off',
            label: 'Gravity turns off momentarily',
            predictedPhrase: 'gravity would turn off at the peak',
          },
        ],
      },
    },
  },
  hi: {
    gateKicker: 'चलाने से पहले अनुमान लगाएं',
    playPromptLabel: 'चलाने के लिए अनुमान चुनें',
    playReadyLabel: 'चलाएं और जांचें',
    pauseLabel: 'रोकें',
    resetLabel: 'रीसेट',
    confirmedParamsTitle: 'पुष्ट किए गए आरेख पैरामीटर',
    confirmedParamsHint: 'आपका अनुमान निष्कर्ष हमेशा इन पुष्ट मानों पर आधारित रहता है।',
    paramsChangedNote: 'आपके अनुमान के बाद पैरामीटर बदले गए हैं।',
    archetypes: {
      inclined_plane: {
        question: 'इन पुष्ट मानों के साथ छोड़ने पर ब्लॉक क्या करेगा?',
        options: [
          {
            id: 'slide',
            label: 'ढलान से नीचे फिसलेगा',
            predictedPhrase: 'ब्लॉक ढलान से नीचे फिसलेगा',
          },
          {
            id: 'stay_still',
            label: 'ढलान पर स्थिर रहेगा',
            predictedPhrase: 'ब्लॉक ढलान पर स्थिर रहेगा',
          },
          {
            id: 'slide_if_friction_reduced',
            label: 'केवल घर्षण कम करने पर फिसलेगा',
            predictedPhrase: 'यह केवल घर्षण कम करने पर फिसलेगा',
          },
        ],
      },
      simple_pendulum: {
        question: 'लंबाई L स्थिर रखकर गोलक का द्रव्यमान बदलें तो आवर्तकाल का क्या होगा?',
        options: [
          {
            id: 'same_period',
            label: 'आवर्तकाल समान रहेगा (द्रव्यमान का असर नहीं)',
            predictedPhrase: 'आवर्तकाल समान रहेगा',
          },
          {
            id: 'faster_swing',
            label: 'तेज़ झूलेगा (आवर्तकाल घटेगा)',
            predictedPhrase: 'भारी गोलक तेज़ झूलेगा',
          },
          {
            id: 'slower_swing',
            label: 'धीमा झूलेगा (आवर्तकाल बढ़ेगा)',
            predictedPhrase: 'भारी गोलक धीमा झूलेगा',
          },
        ],
      },
      projectile: {
        question: 'प्रक्षेप पथ के सबसे ऊंचे बिंदु पर वेग और गुरुत्व का क्या होता है?',
        options: [
          {
            id: 'vx_const_g_on',
            label: 'vₓ स्थिर रहेगा और गुरुत्व चालू रहेगा',
            predictedPhrase: 'vₓ स्थिर रहेगा और गुरुत्व चालू रहेगा',
          },
          {
            id: 'all_zero',
            label: 'कुल वेग शून्य हो जाएगा',
            predictedPhrase: 'शीर्ष पर कुल वेग शून्य हो जाएगा',
          },
          {
            id: 'gravity_off',
            label: 'गुरुत्व क्षण भर के लिए बंद हो जाएगा',
            predictedPhrase: 'शीर्ष पर गुरुत्व बंद हो जाएगा',
          },
        ],
      },
    },
  },
  mr: {
    gateKicker: 'सुरू करण्यापूर्वी अंदाज लावा',
    playPromptLabel: 'सुरू करण्यासाठी अंदाज निवडा',
    playReadyLabel: 'सुरू करा आणि तपासा',
    pauseLabel: 'थांबवा',
    resetLabel: 'पुन्हा सेट',
    confirmedParamsTitle: 'निश्चित केलेले आकृती पॅरामीटर्स',
    confirmedParamsHint: 'तुमच्या अंदाजाचा निष्कर्ष नेहमी या निश्चित मूल्यांवरच आधारित असतो.',
    paramsChangedNote: 'तुमच्या अंदाजानंतर पॅरामीटर्स बदलले आहेत.',
    archetypes: {
      inclined_plane: {
        question: 'या निश्चित मूल्यांसह सोडल्यावर ठोकळा काय करेल?',
        options: [
          {
            id: 'slide',
            label: 'उतारावरून खाली घसरेल',
            predictedPhrase: 'ठोकळा उतारावरून खाली घसरेल',
          },
          {
            id: 'stay_still',
            label: 'उतारावर स्थिर राहील',
            predictedPhrase: 'ठोकळा उतारावर स्थिर राहील',
          },
          {
            id: 'slide_if_friction_reduced',
            label: 'फक्त घर्षण कमी केल्यास घसरेल',
            predictedPhrase: 'फक्त घर्षण कमी केल्यासच तो घसरेल',
          },
        ],
      },
      simple_pendulum: {
        question: 'लांबी L स्थिर ठेवून गोलकाचे वस्तुमान बदलले तर दोलनकाळाचे काय होईल?',
        options: [
          {
            id: 'same_period',
            label: 'दोलनकाळ तोच राहील (वस्तुमानाचा परिणाम नाही)',
            predictedPhrase: 'दोलनकाळ तोच राहील',
          },
          {
            id: 'faster_swing',
            label: 'वेगाने झुलेल (दोलनकाळ कमी होईल)',
            predictedPhrase: 'जड गोलक वेगाने झुलेल',
          },
          {
            id: 'slower_swing',
            label: 'हळू झुलेल (दोलनकाळ वाढेल)',
            predictedPhrase: 'जड गोलक हळू झुलेल',
          },
        ],
      },
      projectile: {
        question: 'कंसाच्या सर्वोच्च बिंदूवर वेग आणि गुरुत्वाचे काय होते?',
        options: [
          {
            id: 'vx_const_g_on',
            label: 'vₓ स्थिर राहतो आणि गुरुत्व सुरू राहते',
            predictedPhrase: 'vₓ स्थिर राहील आणि गुरुत्व सुरू राहील',
          },
          {
            id: 'all_zero',
            label: 'एकूण वेग शून्य होतो',
            predictedPhrase: 'शिखरावर एकूण वेग शून्य होईल',
          },
          {
            id: 'gravity_off',
            label: 'गुरुत्व क्षणभर बंद होते',
            predictedPhrase: 'शिखरावर गुरुत्व बंद होईल',
          },
        ],
      },
    },
  },
};

export function getPredictionCopy(lang: Lang): PredictionLocaleCopy {
  return PREDICTION_COPY[lang];
}

export function getConfirmedParamReadouts(
  confirmed: ConfirmedParameters,
  lang: Lang = 'en',
): Array<{ label: string; value: string }> {
  if (confirmed.diagram_type === 'inclined_plane') {
    const mu = confirmed.assumedFrictionless ? 0 : confirmed.friction_coefficient;
    const labels = {
      en: {
        angle: 'Angle (θ)',
        mass: 'Mass (m)',
        friction: 'Friction (μ)',
        gravity: 'Gravity (g)',
      },
      hi: {
        angle: 'कोण (θ)',
        mass: 'द्रव्यमान (m)',
        friction: 'घर्षण (μ)',
        gravity: 'गुरुत्व (g)',
      },
      mr: {
        angle: 'कोन (θ)',
        mass: 'वस्तुमान (m)',
        friction: 'घर्षण (μ)',
        gravity: 'गुरुत्व (g)',
      },
    }[lang];

    return [
      { label: labels.angle, value: `${confirmed.angle_degrees}°` },
      { label: labels.mass, value: `${confirmed.mass_kg} kg` },
      { label: labels.friction, value: mu.toFixed(2) },
      { label: labels.gravity, value: `${confirmed.gravity_mps2.toFixed(2)} m/s²` },
    ];
  }

  if (confirmed.diagram_type === 'simple_pendulum') {
    const labels = {
      en: {
        length: 'Length (L)',
        angle: 'Release angle (θ₀)',
        mass: 'Mass (m)',
        gravity: 'Gravity (g)',
      },
      hi: {
        length: 'लंबाई (L)',
        angle: 'छोड़ने का कोण (θ₀)',
        mass: 'द्रव्यमान (m)',
        gravity: 'गुरुत्व (g)',
      },
      mr: {
        length: 'लांबी (L)',
        angle: 'सोडण्याचा कोन (θ₀)',
        mass: 'वस्तुमान (m)',
        gravity: 'गुरुत्व (g)',
      },
    }[lang];

    return [
      { label: labels.length, value: `${confirmed.length_m} m` },
      { label: labels.angle, value: `${confirmed.angle_degrees}°` },
      { label: labels.mass, value: `${confirmed.mass_kg} kg` },
      { label: labels.gravity, value: `${confirmed.gravity_mps2.toFixed(2)} m/s²` },
    ];
  }

  const labels = {
    en: {
      velocity: 'Launch speed (v₀)',
      angle: 'Launch angle (θ)',
      height: 'Height (h)',
      gravity: 'Gravity (g)',
    },
    hi: {
      velocity: 'प्रक्षेपण वेग (v₀)',
      angle: 'प्रक्षेपण कोण (θ)',
      height: 'ऊंचाई (h)',
      gravity: 'गुरुत्व (g)',
    },
    mr: {
      velocity: 'प्रक्षेपण वेग (v₀)',
      angle: 'प्रक्षेपण कोन (θ)',
      height: 'उंची (h)',
      gravity: 'गुरुत्व (g)',
    },
  }[lang];

  return [
    { label: labels.velocity, value: `${confirmed.initial_velocity_mps} m/s` },
    { label: labels.angle, value: `${confirmed.angle_degrees}°` },
    { label: labels.height, value: `${confirmed.height_m} m` },
    { label: labels.gravity, value: `${confirmed.gravity_mps2.toFixed(2)} m/s²` },
  ];
}

export function haveParamsChangedSincePrediction(
  confirmed: ConfirmedParameters,
  sim: LiveSimValues,
): boolean {
  if (confirmed.diagram_type === 'inclined_plane') {
    const confirmedMu = confirmed.assumedFrictionless ? 0 : confirmed.friction_coefficient;
    const simMu = sim.assumedFrictionless ? 0 : sim.friction;
    return (
      Math.abs(sim.angle - confirmed.angle_degrees) > TOLERANCE ||
      Math.abs(sim.mass - confirmed.mass_kg) > TOLERANCE ||
      Math.abs(simMu - confirmedMu) > TOLERANCE
    );
  }

  if (confirmed.diagram_type === 'simple_pendulum') {
    return (
      Math.abs(sim.length - confirmed.length_m) > TOLERANCE ||
      Math.abs(sim.angle - confirmed.angle_degrees) > TOLERANCE ||
      Math.abs(sim.mass - confirmed.mass_kg) > TOLERANCE
    );
  }

  return (
    Math.abs(sim.velocity - confirmed.initial_velocity_mps) > TOLERANCE ||
    Math.abs(sim.angle - confirmed.angle_degrees) > TOLERANCE ||
    Math.abs(sim.height - confirmed.height_m) > TOLERANCE
  );
}

function formatVerdictLine(
  lang: Lang,
  predictedPhrase: string,
  observed: string,
  reason: string,
): string {
  if (lang === 'hi') {
    return `आपने अनुमान लगाया: ${predictedPhrase}। देखा गया: ${observed}। ${reason}`;
  }
  if (lang === 'mr') {
    return `तुम्ही अंदाज लावला: ${predictedPhrase}. प्रत्यक्षात दिसले: ${observed}. ${reason}`;
  }
  return `You predicted ${predictedPhrase}. Observed: ${observed}. ${reason}`;
}

export function buildPredictionVerdict(
  confirmed: ConfirmedParameters,
  predictionId: string,
  lang: Lang,
): string {
  const bundle = getPredictionCopy(lang).archetypes[confirmed.diagram_type];
  const matchedOption = bundle.options.find((option) => option.id === predictionId);
  const predictedPhrase = matchedOption ? matchedOption.predictedPhrase : predictionId;

  if (confirmed.diagram_type === 'inclined_plane') {
    const mu = confirmed.assumedFrictionless ? 0 : confirmed.friction_coefficient;
    const m = computeInclineMetrics({
      angleDeg: confirmed.angle_degrees,
      massKg: confirmed.mass_kg,
      muK: mu,
    });
    const maxFrictionN = mu * m.normalN;

    if (lang === 'hi') {
      const observed = m.isSliding
        ? `ब्लॉक a = ${m.accelMs2.toFixed(2)} m/s² से फिसल रहा है`
        : 'ब्लॉक स्थिर है, a = 0.00 m/s²';
      const reason = m.isSliding
        ? `θ = ${confirmed.angle_degrees}° और μ = ${mu.toFixed(2)} पर mg sin θ (${m.parallelN.toFixed(1)} N) अधिकतम घर्षण (${maxFrictionN.toFixed(1)} N) से अधिक है।`
        : `θ = ${confirmed.angle_degrees}° और μ = ${mu.toFixed(2)} पर अधिकतम घर्षण (${maxFrictionN.toFixed(1)} N), mg sin θ (${m.parallelN.toFixed(1)} N) को रोके रखता है।`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    if (lang === 'mr') {
      const observed = m.isSliding
        ? `ठोकळा a = ${m.accelMs2.toFixed(2)} m/s² ने घसरत आहे`
        : 'ठोकळा स्थिर आहे, a = 0.00 m/s²';
      const reason = m.isSliding
        ? `θ = ${confirmed.angle_degrees}° आणि μ = ${mu.toFixed(2)} असताना mg sin θ (${m.parallelN.toFixed(1)} N) हे कमाल घर्षणापेक्षा (${maxFrictionN.toFixed(1)} N) जास्त आहे.`
        : `θ = ${confirmed.angle_degrees}° आणि μ = ${mu.toFixed(2)} असताना कमाल घर्षण (${maxFrictionN.toFixed(1)} N) हे mg sin θ (${m.parallelN.toFixed(1)} N) ला रोखून धरते.`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    const observed = m.isSliding
      ? `sliding with a = ${m.accelMs2.toFixed(2)} m/s²`
      : 'static with a = 0.00 m/s²';
    const reason = m.isSliding
      ? `At θ = ${confirmed.angle_degrees}° and μ = ${mu.toFixed(2)}, mg sin θ (${m.parallelN.toFixed(1)} N) exceeds max friction (${maxFrictionN.toFixed(1)} N).`
      : `At θ = ${confirmed.angle_degrees}° and μ = ${mu.toFixed(2)}, max friction (${maxFrictionN.toFixed(1)} N) holds against mg sin θ (${m.parallelN.toFixed(1)} N).`;
    return formatVerdictLine(lang, predictedPhrase, observed, reason);
  }

  if (confirmed.diagram_type === 'simple_pendulum') {
    const m = computePendulumMetrics({
      lengthM: confirmed.length_m,
      angleDeg: confirmed.angle_degrees,
      massKg: confirmed.mass_kg,
    });

    if (lang === 'hi') {
      const observed = `आवर्तकाल T = ${m.periodS.toFixed(2)} s (द्रव्यमान से अपरिवर्तित)`;
      const reason = `L = ${confirmed.length_m} m और θ₀ = ${confirmed.angle_degrees}° के साथ गुरुत्व ${confirmed.mass_kg} kg गोलक को समान त्वरण देता है, इसलिए द्रव्यमान कट जाता है।`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    if (lang === 'mr') {
      const observed = `दोलनकाळ T = ${m.periodS.toFixed(2)} s (वस्तुमानावर अवलंबून नाही)`;
      const reason = `L = ${confirmed.length_m} m आणि θ₀ = ${confirmed.angle_degrees}° असताना गुरुत्व ${confirmed.mass_kg} kg गोलकाला समान प्रवेग देते, त्यामुळे वस्तुमान रद्द होते.`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    const observed = `period T = ${m.periodS.toFixed(2)} s (unchanged by mass)`;
    const reason = `With L = ${confirmed.length_m} m and θ₀ = ${confirmed.angle_degrees}°, gravity accelerates the ${confirmed.mass_kg} kg bob equally so mass cancels out.`;
    return formatVerdictLine(lang, predictedPhrase, observed, reason);
  }

  const m = computeProjectileMetrics({
    velocityMs: confirmed.initial_velocity_mps,
    angleDeg: confirmed.angle_degrees,
    heightM: confirmed.height_m,
  });

  if (lang === 'hi') {
    const observed = `पूरे पथ पर vₓ = ${m.vx0Ms.toFixed(1)} m/s और नीचे की ओर g बना रहता है (परास R = ${m.rangeM.toFixed(1)} m)`;
    const reason = `v₀ = ${confirmed.initial_velocity_mps} m/s, θ = ${confirmed.angle_degrees}° और h = ${confirmed.height_m} m से ${m.maxHeightM.toFixed(1)} m शीर्ष पर केवल vᵧ शून्य होता है, जबकि g = 9.81 m/s² लगातार नीचे खींचता रहता है।`;
    return formatVerdictLine(lang, predictedPhrase, observed, reason);
  }

  if (lang === 'mr') {
    const observed = `संपूर्ण कंसात vₓ = ${m.vx0Ms.toFixed(1)} m/s आणि खालील दिशेने g स्थिर राहते (पल्ला R = ${m.rangeM.toFixed(1)} m)`;
    const reason = `v₀ = ${confirmed.initial_velocity_mps} m/s, θ = ${confirmed.angle_degrees}° आणि h = ${confirmed.height_m} m असताना ${m.maxHeightM.toFixed(1)} m शिखरावर फक्त vᵧ शून्य होतो, आणि g = 9.81 m/s² सतत खाली ओढत राहते.`;
    return formatVerdictLine(lang, predictedPhrase, observed, reason);
  }

  const observed = `vₓ stays ${m.vx0Ms.toFixed(1)} m/s across the arc with downward g (range R = ${m.rangeM.toFixed(1)} m)`;
  const reason = `From v₀ = ${confirmed.initial_velocity_mps} m/s, θ = ${confirmed.angle_degrees}°, and h = ${confirmed.height_m} m, only vᵧ drops to 0 at the ${m.maxHeightM.toFixed(1)} m peak while g = 9.81 m/s² keeps pulling down.`;
  return formatVerdictLine(lang, predictedPhrase, observed, reason);
}
