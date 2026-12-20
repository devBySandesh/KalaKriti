import { CIRCUIT_UI_COPY, VERIFY_COPY, type Lang } from './i18n';
import {
  computeCircuitMetrics,
  computeInclineMetrics,
  computePendulumMetrics,
  computeProjectileMetrics,
} from './physics';
import type {
  ConfirmedCircuitParams,
  ConfirmedParameters,
  ParallelBranchKind,
  SupportedArchetype,
} from '../types/kalakriti';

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
  voltage?: number;
  resistance?: number;
  branchResistances?: Array<number | null>;
  switchClosed?: boolean;
}

const TOLERANCE = 1e-4;
const SUBSCRIPTS = ['₁', '₂', '₃', '₄', '₅'];

function rSub(n: number): string {
  return `R${SUBSCRIPTS[n - 1] ?? n}`;
}

function iSub(n: number): string {
  return `I${SUBSCRIPTS[n - 1] ?? n}`;
}

function getParallelBranches(confirmed: ConfirmedCircuitParams): Array<number | null> {
  return confirmed.branch_resistances_ohm && confirmed.branch_resistances_ohm.length >= 2
    ? confirmed.branch_resistances_ohm
    : [confirmed.total_resistance_ohm, confirmed.total_resistance_ohm];
}

function getParallelPredictionBranchIndex(branches: Array<number | null>): number {
  for (let i = branches.length - 1; i >= 0; i -= 1) {
    if (branches[i] !== null) {
      return i;
    }
  }
  return Math.max(0, branches.length - 1);
}

function getObservedBulbNumber(kinds?: ParallelBranchKind[]): number {
  if (!kinds || kinds.length === 0) {
    return 1;
  }
  for (let i = 0; i < kinds.length; i += 1) {
    if ((kinds[i] ?? 'resistor_and_bulb') !== 'resistor') {
      return i + 1;
    }
  }
  return 1;
}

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
      electric_circuit: {
        question: 'If resistance doubles, will the bulb get brighter, dimmer, or stay the same?',
        options: [
          {
            id: 'brighter',
            label: 'Brighter',
            predictedPhrase: 'the bulb would get brighter',
          },
          {
            id: 'dimmer',
            label: 'Dimmer',
            predictedPhrase: 'the bulb would get dimmer',
          },
          {
            id: 'same',
            label: 'Stay the same',
            predictedPhrase: 'the bulb brightness would stay the same',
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
      electric_circuit: {
        question: 'यदि प्रतिरोध दोगुना हो जाए, तो बल्ब ज़्यादा तेज़ जलेगा, धीमा होगा, या वैसा ही रहेगा?',
        options: [
          {
            id: 'brighter',
            label: 'ज़्यादा तेज़',
            predictedPhrase: 'बल्ब ज़्यादा तेज़ जलेगा',
          },
          {
            id: 'dimmer',
            label: 'धीमा',
            predictedPhrase: 'बल्ब धीमा हो जाएगा',
          },
          {
            id: 'same',
            label: 'वैसा ही रहेगा',
            predictedPhrase: 'बल्ब की चमक वैसी ही रहेगी',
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
      electric_circuit: {
        question: 'रोध दुप्पट झाला तर बल्ब जास्त तेजस्वी होईल, मंद होईल, की तसाच राहील?',
        options: [
          {
            id: 'brighter',
            label: 'जास्त तेजस्वी',
            predictedPhrase: 'बल्ब जास्त तेजस्वी होईल',
          },
          {
            id: 'dimmer',
            label: 'मंद',
            predictedPhrase: 'बल्ब मंद होईल',
          },
          {
            id: 'same',
            label: 'तसाच राहील',
            predictedPhrase: 'बल्बची चमक तशीच राहील',
          },
        ],
      },
    },
  },
};

const OPEN_SWITCH_QUESTION: Record<Lang, string> = {
  en: 'The switch stays open and resistance doubles. Will the bulb get brighter, dimmer, or stay the same?',
  hi: 'स्विच खुला रहता है और प्रतिरोध दोगुना हो जाता है। क्या बल्ब ज़्यादा तेज़ जलेगा, धीमा होगा, या वैसा ही रहेगा?',
  mr: 'स्विच उघडा राहतो आणि रोध दुप्पट होतो. बल्ब जास्त तेजस्वी होईल, मंद होईल, की तसाच राहील?',
};

export function getPredictionCopy(lang: Lang): PredictionLocaleCopy {
  return PREDICTION_COPY[lang];
}

export function getPredictionBundle(
  confirmed: ConfirmedParameters,
  lang: Lang,
): ArchetypePredictionBundle {
  if (confirmed.diagram_type === 'electric_circuit') {
    if (confirmed.circuit_topology === 'parallel') {
      const branches = getParallelBranches(confirmed);
      const doubledNum = getParallelPredictionBranchIndex(branches) + 1;
      const bulbNum = getObservedBulbNumber(confirmed.branch_kinds);
      const rn = rSub(doubledNum);
      const question = confirmed.switch_closed
        ? lang === 'hi'
          ? `यदि शाखा ${doubledNum} का प्रतिरोध (${rn}) दोगुना हो जाए, तो बल्ब ${bulbNum} ज़्यादा चमकेगा, धीमा होगा, या वैसा ही रहेगा?`
          : lang === 'mr'
            ? `जर शाखा ${doubledNum} चा रोध (${rn}) दुप्पट झाला, तर बल्ब ${bulbNum} जास्त उजळेल, मंद होईल, की तसाच राहील?`
            : `If Branch ${doubledNum} resistance (${rn}) doubles, will Bulb ${bulbNum} get brighter, dimmer, or stay the same?`
        : lang === 'hi'
          ? `स्विच खुला रहता है और ${rn} दोगुना हो जाता है। क्या बल्ब ${bulbNum} ज़्यादा चमकेगा, धीमा होगा, या वैसा ही रहेगा?`
          : lang === 'mr'
            ? `स्विच उघडाच राहिला आणि ${rn} दुप्पट झाला, तर बल्ब ${bulbNum} जास्त उजळेल, मंद होईल, की तसाच राहील?`
            : `The switch stays open and ${rn} doubles. Will Bulb ${bulbNum} get brighter, dimmer, or stay the same?`;
      return {
        question,
        options: PREDICTION_COPY[lang].archetypes.electric_circuit.options,
      };
    }
    if (!confirmed.switch_closed) {
      return {
        question: OPEN_SWITCH_QUESTION[lang],
        options: getPredictionCopy(lang).archetypes.electric_circuit.options,
      };
    }
  }
  return getPredictionCopy(lang).archetypes[confirmed.diagram_type];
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

  if (confirmed.diagram_type === 'electric_circuit') {
    const circuitCopy = CIRCUIT_UI_COPY[lang];
    if (confirmed.circuit_topology === 'parallel') {
      const verifyCopy = VERIFY_COPY[lang];
      const branches = getParallelBranches(confirmed);
      return [
        { label: verifyCopy.voltageLabel, value: `${confirmed.battery_voltage_v} V` },
        {
          label: circuitCopy.branchResistancesSummaryLabel,
          value: branches.map((r) => (r === null ? circuitCopy.unknownValue : `${r} Ω`)).join(' · '),
        },
        { label: circuitCopy.loopTypeLabel, value: circuitCopy.loopTypeParallel(branches.length) },
        {
          label: circuitCopy.switchStateLabel,
          value: confirmed.switch_closed ? circuitCopy.switchClosed : circuitCopy.switchOpen,
        },
      ];
    }
    const rSeries = confirmed.total_resistance_ohm ?? 0;
    return [
      { label: circuitCopy.voltageSliderLabel, value: `${confirmed.battery_voltage_v} V` },
      { label: circuitCopy.resistanceSliderLabel, value: `${rSeries} Ω` },
      {
        label: circuitCopy.switchStateLabel,
        value: confirmed.switch_closed ? circuitCopy.switchClosed : circuitCopy.switchOpen,
      },
      { label: circuitCopy.loopTypeLabel, value: circuitCopy.loopTypeSeries },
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

  if (confirmed.diagram_type === 'electric_circuit') {
    const voltageChanged =
      sim.voltage !== undefined && Math.abs(sim.voltage - confirmed.battery_voltage_v) > TOLERANCE;
    const switchChanged =
      sim.switchClosed !== undefined && sim.switchClosed !== confirmed.switch_closed;
    if (confirmed.circuit_topology === 'parallel') {
      const branches = getParallelBranches(confirmed);
      const simBranches = sim.branchResistances;
      const branchesChanged =
        simBranches !== undefined &&
        (simBranches.length !== branches.length ||
          branches.some((confirmedVal, i) => {
            const simVal = simBranches[i];
            if (confirmedVal === null || simVal === null || simVal === undefined) {
              return confirmedVal !== (simVal ?? null);
            }
            return Math.abs(simVal - confirmedVal) > TOLERANCE;
          }));
      return voltageChanged || branchesChanged || switchChanged;
    }
    const confirmedR = confirmed.total_resistance_ohm;
    const resistanceChanged =
      sim.resistance !== undefined &&
      (confirmedR === null ? true : Math.abs(sim.resistance - confirmedR) > TOLERANCE);
    return voltageChanged || resistanceChanged || switchChanged;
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
  const bundle = getPredictionBundle(confirmed, lang);
  const matchedOption = bundle.options.find((option) => option.id === predictionId);
  const predictedPhrase = matchedOption ? matchedOption.predictedPhrase : predictionId;

  if (confirmed.diagram_type === 'electric_circuit') {
    const V = confirmed.battery_voltage_v;

    if (confirmed.circuit_topology === 'parallel') {
      const branches = getParallelBranches(confirmed);
      const idx = getParallelPredictionBranchIndex(branches);
      const doubledNum = idx + 1;
      const bulbNum = getObservedBulbNumber(confirmed.branch_kinds);
      const bulbIdx = Math.min(branches.length - 1, Math.max(0, bulbNum - 1));
      const rn = rSub(doubledNum);
      const inSub = iSub(doubledNum);
      const targetR = branches[idx];
      const doubledTargetR = targetR !== null ? targetR * 2 : null;
      const doubledBranches = branches.map((r, i) => (i === idx && r !== null ? r * 2 : r));
      const fallbackR = targetR ?? 1;
      const base = computeCircuitMetrics({
        voltageV: V,
        resistanceOhm: fallbackR,
        branchResistancesOhm: branches,
        branchKinds: confirmed.branch_kinds,
        switchClosed: confirmed.switch_closed,
        topology: 'parallel',
      });
      const doubled = computeCircuitMetrics({
        voltageV: V,
        resistanceOhm: fallbackR,
        branchResistancesOhm: doubledBranches,
        branchKinds: confirmed.branch_kinds,
        switchClosed: confirmed.switch_closed,
        topology: 'parallel',
      });

      if (!confirmed.switch_closed) {
        if (lang === 'hi') {
          const observed =
            targetR !== null && doubledTargetR !== null
              ? `सभी बल्ब बंद रहते हैं (${rn} = ${targetR} Ω और ${doubledTargetR} Ω दोनों पर I = 0.00 A, P = 0.00 W)`
              : 'सभी बल्ब बंद रहते हैं (मुख्य स्विच खुला रहने पर I = 0.00 A, P = 0.00 W)';
          const reason = `खुला मुख्य स्विच परिपथ को तोड़ देता है और ${rn} चाहे जो भी हो धारा को रोकता है। स्विच बंद करें और देखें कि ${rn} बदलने पर प्रत्येक शाखा में क्या होता है।`;
          return formatVerdictLine(lang, predictedPhrase, observed, reason);
        }

        if (lang === 'mr') {
          const observed =
            targetR !== null && doubledTargetR !== null
              ? `सर्व बल्ब बंद राहतात (${rn} = ${targetR} Ω आणि ${doubledTargetR} Ω या दोन्ही वेळी I = 0.00 A, P = 0.00 W)`
              : 'सर्व बल्ब बंद राहतात (मुख्य स्विच उघडा असताना I = 0.00 A, P = 0.00 W)';
          const reason = `उघडा मुख्य स्विच परिपथ तोडतो आणि ${rn} कितीही असला तरी विद्युत प्रवाह थांबवतो. स्विच बंद करा आणि ${rn} बदलल्यास प्रत्येक शाखेवर काय परिणाम होतो ते पहा.`;
          return formatVerdictLine(lang, predictedPhrase, observed, reason);
        }

        const observed =
          targetR !== null && doubledTargetR !== null
            ? `all bulbs stay off (I = 0.00 A, P = 0.00 W at both ${rn} = ${targetR} Ω and ${doubledTargetR} Ω)`
            : 'all bulbs stay off (I = 0.00 A, P = 0.00 W while the main switch is open)';
        const reason = `An open main switch breaks the circuit and blocks current regardless of ${rn}. Close the switch to explore how changing ${rn} affects each branch.`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      if (!base.hasUnknownBranchResistance) {
        const bulbI = (base.branches[bulbIdx].currentA ?? 0).toFixed(2);
        const baseTargetI = (base.branches[idx].currentA ?? 0).toFixed(2);
        const doubledTargetI = (doubled.branches[idx].currentA ?? 0).toFixed(2);
        const baseTotalI = (base.currentA ?? 0).toFixed(2);
        const doubledTotalI = (doubled.currentA ?? 0).toFixed(2);

        if (lang === 'hi') {
          const observed = `बल्ब ${bulbNum} वैसा ही रहता है (${iSub(bulbNum)} = ${bulbI} A अपरिवर्तित), जबकि ${inSub} आधी हो जाती है (${baseTargetI} A → ${doubledTargetI} A) और कुल धारा घटती है (${baseTotalI} A → ${doubledTotalI} A)`;
          const reason = `प्रत्येक समानांतर शाखा को स्वतंत्र रूप से पूरा ${V} V बैटरी वोल्टेज मिलता है, इसलिए ${rn} को ${targetR} Ω से ${doubledTargetR} Ω दोगुना करने पर शाखा ${bulbNum} अपरिवर्तित रहती है।`;
          return formatVerdictLine(lang, predictedPhrase, observed, reason);
        }

        if (lang === 'mr') {
          const observed = `बल्ब ${bulbNum} तसाच राहतो (${iSub(bulbNum)} = ${bulbI} A अपरिवर्तित), तर ${inSub} निम्मा होतो (${baseTargetI} A → ${doubledTargetI} A) आणि एकूण प्रवाह कमी होतो (${baseTotalI} A → ${doubledTotalI} A)`;
          const reason = `प्रत्येक समांतर शाखेला स्वतंत्रपणे पूर्ण ${V} V बॅटरी व्होल्टेज मिळते, त्यामुळे ${rn} ${targetR} Ω वरून ${doubledTargetR} Ω दुप्पट केल्यास शाखा ${bulbNum} अपरिवर्तित राहते.`;
          return formatVerdictLine(lang, predictedPhrase, observed, reason);
        }

        const observed = `Bulb ${bulbNum} stays the same (${iSub(bulbNum)} = ${bulbI} A unchanged), while ${inSub} halves (${baseTargetI} A → ${doubledTargetI} A) and total current drops (${baseTotalI} A → ${doubledTotalI} A)`;
        const reason = `Each parallel branch receives the full ${V} V battery voltage independently, so doubling ${rn} from ${targetR} Ω to ${doubledTargetR} Ω leaves Branch ${bulbNum} unchanged.`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      const baseIdxCurrentA = base.branches[idx]?.currentA ?? null;
      const doubledIdxCurrentA = doubled.branches[idx]?.currentA ?? null;

      if (
        baseIdxCurrentA !== null &&
        doubledIdxCurrentA !== null &&
        targetR !== null &&
        doubledTargetR !== null
      ) {
        const baseTargetI = baseIdxCurrentA.toFixed(2);
        const doubledTargetI = doubledIdxCurrentA.toFixed(2);

        if (lang === 'hi') {
          const observed = `बल्ब ${bulbNum} वैसा ही रहता है (इसे स्वतंत्र रूप से पूरा ${V} V मिलता रहता है, भले ही इसके फ़िलामेंट का प्रतिरोध और परिपथ के कुल मान अज्ञात हों), जबकि ${inSub} आधी हो जाती है (${baseTargetI} A → ${doubledTargetI} A)`;
          const reason = `प्रत्येक समानांतर शाखा को स्वतंत्र रूप से पूरा ${V} V बैटरी वोल्टेज मिलता है, इसलिए ${rn} को ${targetR} Ω से ${doubledTargetR} Ω दोगुना करने पर शाखा ${bulbNum} अपरिवर्तित रहती है।`;
          return formatVerdictLine(lang, predictedPhrase, observed, reason);
        }

        if (lang === 'mr') {
          const observed = `बल्ब ${bulbNum} तसाच राहतो (त्याला स्वतंत्रपणे पूर्ण ${V} V मिळत राहते, जरी त्याच्या फिलामेंटचा रोध आणि परिपथाची एकूण मूल्ये अज्ञात असली तरी), तर ${inSub} निम्मा होतो (${baseTargetI} A → ${doubledTargetI} A)`;
          const reason = `प्रत्येक समांतर शाखेला स्वतंत्रपणे पूर्ण ${V} V बॅटरी व्होल्टेज मिळते, त्यामुळे ${rn} ${targetR} Ω वरून ${doubledTargetR} Ω दुप्पट केल्यास शाखा ${bulbNum} अपरिवर्तित राहते.`;
          return formatVerdictLine(lang, predictedPhrase, observed, reason);
        }

        const observed = `Bulb ${bulbNum} stays the same (it still gets the full ${V} V independently, even though its filament resistance and circuit totals are unknown), while ${inSub} halves (${baseTargetI} A → ${doubledTargetI} A)`;
        const reason = `Each parallel branch receives the full ${V} V battery voltage independently, so doubling ${rn} from ${targetR} Ω to ${doubledTargetR} Ω leaves Branch ${bulbNum} unchanged.`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      if (lang === 'hi') {
        const observed = `बल्ब ${bulbNum} वैसा ही रहता है, जबकि प्रतिरोध दर्ज किए जाने तक शाखा धाराएं और परिपथ के कुल मान अज्ञात रहते हैं`;
        const reason = `प्रत्येक समानांतर शाखा को स्वतंत्र रूप से पूरा ${V} V बैटरी वोल्टेज मिलता है, इसलिए ${rn} बदलने पर शाखा ${bulbNum} अपरिवर्तित रहती है।`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      if (lang === 'mr') {
        const observed = `बल्ब ${bulbNum} तसाच राहतो, तर रोध नोंदवेपर्यंत शाखा प्रवाह आणि परिपथाची एकूण मूल्ये अज्ञात राहतात`;
        const reason = `प्रत्येक समांतर शाखेला स्वतंत्रपणे पूर्ण ${V} V बॅटरी व्होल्टेज मिळते, त्यामुळे ${rn} बदलल्यास शाखा ${bulbNum} अपरिवर्तित राहते.`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      const observed = `Bulb ${bulbNum} stays the same, while branch currents and circuit totals remain unknown until a resistance is entered`;
      const reason = `Each parallel branch receives the full ${V} V battery voltage independently, so changing ${rn} leaves Branch ${bulbNum} unchanged.`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    const R = confirmed.total_resistance_ohm ?? 1;
    const doubledR = R * 2;
    const base = computeCircuitMetrics({
      voltageV: V,
      resistanceOhm: R,
      switchClosed: confirmed.switch_closed,
    });
    const doubled = computeCircuitMetrics({
      voltageV: V,
      resistanceOhm: doubledR,
      switchClosed: confirmed.switch_closed,
    });
    const baseCurrentA = base.currentA ?? 0;
    const doubledCurrentA = doubled.currentA ?? 0;
    const basePowerW = base.powerW ?? 0;
    const doubledPowerW = doubled.powerW ?? 0;

    if (!confirmed.switch_closed) {
      if (lang === 'hi') {
        const observed = `बल्ब बंद रहता है (${R} Ω और ${doubledR} Ω दोनों पर I = 0.00 A, P = 0.00 W)`;
        const reason = `खुला स्विच लूप को तोड़ देता है और प्रतिरोध चाहे जो भी हो धारा को रोकता है। स्विच बंद करें और देखें कि प्रतिरोध बदलने पर धारा और चमक कैसे बदलती है।`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      if (lang === 'mr') {
        const observed = `बल्ब बंद राहतो (${R} Ω आणि ${doubledR} Ω या दोन्ही वेळी I = 0.00 A, P = 0.00 W)`;
        const reason = `उघडा स्विच लूप तोडतो आणि रोध कितीही असला तरी विद्युत प्रवाह थांबवतो. स्विच बंद करा आणि रोध बदलल्याने प्रवाह व चमक कशी बदलते ते पहा.`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      const observed = `the bulb stays off (I = 0.00 A, P = 0.00 W at both ${R} Ω and ${doubledR} Ω)`;
      const reason = `An open switch breaks the circuit and blocks current regardless of resistance. Close the switch to explore how resistance changes current and brightness.`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    if (lang === 'hi') {
      const observed = `बल्ब धीमा हो जाता है (प्रतिरोध ${R} Ω से ${doubledR} Ω दोगुना होने पर धारा ${baseCurrentA.toFixed(2)} A से आधी होकर ${doubledCurrentA.toFixed(2)} A और शक्ति ${basePowerW.toFixed(2)} W से आधी होकर ${doubledPowerW.toFixed(2)} W हो जाती है)`;
      const reason = `ओम के नियम I = V / R से V = ${V} V पर प्रतिरोध दोगुना करने से धारा और शक्ति आधी हो जाती है।`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    if (lang === 'mr') {
      const observed = `बल्ब मंद होतो (रोध ${R} Ω वरून ${doubledR} Ω दुप्पट केल्यावर प्रवाह ${baseCurrentA.toFixed(2)} A वरून निम्मा होऊन ${doubledCurrentA.toFixed(2)} A आणि शक्ती ${basePowerW.toFixed(2)} W वरून निम्मी होऊन ${doubledPowerW.toFixed(2)} W होते)`;
      const reason = `ओमच्या नियमानुसार I = V / R आणि V = ${V} V असल्याने रोध दुप्पट केल्यावर प्रवाह व शक्ती निम्मी होते.`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    const observed = `the bulb gets dimmer (current halves from ${baseCurrentA.toFixed(2)} A to ${doubledCurrentA.toFixed(2)} A, power halves from ${basePowerW.toFixed(2)} W to ${doubledPowerW.toFixed(2)} W when resistance doubles from ${R} Ω to ${doubledR} Ω)`;
    const reason = `By Ohm's law, I = V / R with V = ${V} V, doubling resistance halves the current and power.`;
    return formatVerdictLine(lang, predictedPhrase, observed, reason);
  }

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
