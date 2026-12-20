import { CIRCUIT_UI_COPY, PARAM_LOCAL_HINTS, VERIFY_COPY, type Lang } from './i18n';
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

export interface ConfirmedParamReadout {
  label: string;
  localHint?: string;
  value: string;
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
    gateKicker: 'शुरू करने से पहले predict करें',
    playPromptLabel: 'Play करने के लिए prediction चुनें',
    playReadyLabel: 'Play & check करें',
    pauseLabel: 'Pause करें',
    resetLabel: 'Reset करें',
    confirmedParamsTitle: 'Confirm किए गए parameters',
    confirmedParamsHint: 'आपका prediction result हमेशा इन्हीं confirmed values के हिसाब से रहता है।',
    paramsChangedNote: 'आपके prediction के बाद parameters बदल गए हैं।',
    archetypes: {
      inclined_plane: {
        question: 'इन confirmed values के साथ छोड़ने पर block क्या करेगा?',
        options: [
          {
            id: 'slide',
            label: 'Block slope से नीचे slide करेगा',
            predictedPhrase: 'block slope से नीचे slide करेगा',
          },
          {
            id: 'stay_still',
            label: 'Block slope पर रुका रहेगा',
            predictedPhrase: 'block slope पर रुका रहेगा',
          },
          {
            id: 'slide_if_friction_reduced',
            label: 'Friction कम करने पर ही slide करेगा',
            predictedPhrase: 'block सिर्फ friction कम करने पर slide करेगा',
          },
        ],
      },
      simple_pendulum: {
        question: 'अगर length L fixed रहे और bob का mass बदल दें, तो period T पर क्या असर होगा?',
        options: [
          {
            id: 'same_period',
            label: 'Period T same रहेगा (mass से कोई फर्क नहीं)',
            predictedPhrase: 'period T same रहेगा',
          },
          {
            id: 'faster_swing',
            label: 'तेज़ swing करेगा (period T कम होगा)',
            predictedPhrase: 'भारी bob तेज़ swing करेगा',
          },
          {
            id: 'slower_swing',
            label: 'धीरे swing करेगा (period T बढ़ेगा)',
            predictedPhrase: 'भारी bob धीरे swing करेगा',
          },
        ],
      },
      projectile: {
        question: 'Path के सबसे ऊंचे point (peak) पर velocity और gravity का क्या होता है?',
        options: [
          {
            id: 'vx_const_g_on',
            label: 'vₓ constant रहता है और gravity on रहती है',
            predictedPhrase: 'vₓ constant रहेगा और gravity on रहेगी',
          },
          {
            id: 'all_zero',
            label: 'Total velocity zero हो जाती है',
            predictedPhrase: 'peak पर total velocity zero हो जाएगी',
          },
          {
            id: 'gravity_off',
            label: 'Gravity पल भर के लिए off हो जाती है',
            predictedPhrase: 'peak पर gravity off हो जाएगी',
          },
        ],
      },
      electric_circuit: {
        question: 'अगर resistance double हो जाए, तो bulb ज़्यादा bright होगा, dim होगा, या same रहेगा?',
        options: [
          {
            id: 'brighter',
            label: 'ज़्यादा bright',
            predictedPhrase: 'bulb ज़्यादा bright होगा',
          },
          {
            id: 'dimmer',
            label: 'Dim होगा',
            predictedPhrase: 'bulb dim हो जाएगा',
          },
          {
            id: 'same',
            label: 'Same रहेगा',
            predictedPhrase: 'bulb की brightness same रहेगी',
          },
        ],
      },
    },
  },
  mr: {
    gateKicker: 'सुरू करण्याआधी predict करा',
    playPromptLabel: 'Play करण्यासाठी prediction निवडा',
    playReadyLabel: 'Play करून check करा',
    pauseLabel: 'Pause करा',
    resetLabel: 'Reset करा',
    confirmedParamsTitle: 'Confirm केलेले parameters',
    confirmedParamsHint: 'तुमचा prediction result नेहमी याच confirmed values वर आधारित असतो.',
    paramsChangedNote: 'तुमच्या prediction नंतर parameters बदलले आहेत.',
    archetypes: {
      inclined_plane: {
        question: 'या confirmed values सह सोडल्यावर block काय करेल?',
        options: [
          {
            id: 'slide',
            label: 'Block slope वरून खाली slide होईल',
            predictedPhrase: 'block slope वरून खाली slide होईल',
          },
          {
            id: 'stay_still',
            label: 'Block slope वर थांबून राहील',
            predictedPhrase: 'block slope वर थांबून राहील',
          },
          {
            id: 'slide_if_friction_reduced',
            label: 'फक्त friction कमी केल्यावरच slide होईल',
            predictedPhrase: 'block फक्त friction कमी केल्यावरच slide होईल',
          },
        ],
      },
      simple_pendulum: {
        question: 'जर length L fixed ठेवून bob चं mass बदललं, तर period T वर काय परिणाम होईल?',
        options: [
          {
            id: 'same_period',
            label: 'Period T same राहील (mass चा फरक पडत नाही)',
            predictedPhrase: 'period T same राहील',
          },
          {
            id: 'faster_swing',
            label: 'Fast swing होईल (period T कमी होईल)',
            predictedPhrase: 'जड bob fast swing होईल',
          },
          {
            id: 'slower_swing',
            label: 'Slow swing होईल (period T वाढेल)',
            predictedPhrase: 'जड bob slow swing होईल',
          },
        ],
      },
      projectile: {
        question: 'Path च्या सगळ्यात वरच्या point (peak) वर velocity आणि gravity चं काय होतं?',
        options: [
          {
            id: 'vx_const_g_on',
            label: 'vₓ constant राहतो आणि gravity on राहते',
            predictedPhrase: 'vₓ constant राहील आणि gravity on राहील',
          },
          {
            id: 'all_zero',
            label: 'Total velocity zero होते',
            predictedPhrase: 'peak वर total velocity zero होईल',
          },
          {
            id: 'gravity_off',
            label: 'Gravity क्षणभर off होते',
            predictedPhrase: 'peak वर gravity off होईल',
          },
        ],
      },
      electric_circuit: {
        question: 'जर resistance double केलं, तर bulb जास्त bright होईल, dim होईल, की same राहील?',
        options: [
          {
            id: 'brighter',
            label: 'जास्त bright',
            predictedPhrase: 'bulb जास्त bright होईल',
          },
          {
            id: 'dimmer',
            label: 'Dim होईल',
            predictedPhrase: 'bulb dim होईल',
          },
          {
            id: 'same',
            label: 'Same राहील',
            predictedPhrase: 'bulb ची brightness same राहील',
          },
        ],
      },
    },
  },
};

const OPEN_SWITCH_QUESTION: Record<Lang, string> = {
  en: 'The switch stays open and resistance doubles. Will the bulb get brighter, dimmer, or stay the same?',
  hi: 'Switch open रहता है और resistance double हो जाता है। क्या bulb ज़्यादा bright होगा, dim होगा, या same रहेगा?',
  mr: 'Switch open राहतो आणि resistance double होतं. Bulb जास्त bright होईल, dim होईल, की same राहील?',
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
          ? `अगर Branch ${doubledNum} का resistance (${rn}) double हो जाए, तो Bulb ${bulbNum} ज़्यादा bright होगा, dim होगा, या same रहेगा?`
          : lang === 'mr'
            ? `जर Branch ${doubledNum} चं resistance (${rn}) double झालं, तर Bulb ${bulbNum} जास्त bright होईल, dim होईल, की same राहील?`
            : `If Branch ${doubledNum} resistance (${rn}) doubles, will Bulb ${bulbNum} get brighter, dimmer, or stay the same?`
        : lang === 'hi'
          ? `Switch open रहता है और ${rn} double हो जाता है। क्या Bulb ${bulbNum} ज़्यादा bright होगा, dim होगा, या same रहेगा?`
          : lang === 'mr'
            ? `Switch open राहतो आणि ${rn} double होतं. Bulb ${bulbNum} जास्त bright होईल, dim होईल, की same राहील?`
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

function makeReadout(
  label: string,
  value: string,
  localHint?: string,
): ConfirmedParamReadout {
  return localHint ? { label, localHint, value } : { label, value };
}

export function getConfirmedParamReadouts(
  confirmed: ConfirmedParameters,
  lang: Lang = 'en',
): ConfirmedParamReadout[] {
  const hints = PARAM_LOCAL_HINTS[lang];

  if (confirmed.diagram_type === 'inclined_plane') {
    const mu = confirmed.assumedFrictionless ? 0 : confirmed.friction_coefficient;
    return [
      makeReadout('Angle (θ)', `${confirmed.angle_degrees}°`, hints.angle),
      makeReadout('Mass (m)', `${confirmed.mass_kg} kg`, hints.mass),
      makeReadout('Friction (μ)', mu.toFixed(2), hints.friction),
      makeReadout('Gravity (g)', `${confirmed.gravity_mps2.toFixed(2)} m/s²`, hints.gravity),
    ];
  }

  if (confirmed.diagram_type === 'simple_pendulum') {
    return [
      makeReadout('Length (L)', `${confirmed.length_m} m`, hints.length),
      makeReadout('Release angle (θ₀)', `${confirmed.angle_degrees}°`, hints.angle),
      makeReadout('Mass (m)', `${confirmed.mass_kg} kg`, hints.mass),
      makeReadout('Gravity (g)', `${confirmed.gravity_mps2.toFixed(2)} m/s²`, hints.gravity),
    ];
  }

  if (confirmed.diagram_type === 'electric_circuit') {
    const circuitCopy = CIRCUIT_UI_COPY[lang];
    if (confirmed.circuit_topology === 'parallel') {
      const verifyCopy = VERIFY_COPY[lang];
      const branches = getParallelBranches(confirmed);
      return [
        makeReadout(verifyCopy.voltageLabel, `${confirmed.battery_voltage_v} V`),
        makeReadout(
          circuitCopy.branchResistancesSummaryLabel,
          branches.map((r) => (r === null ? circuitCopy.unknownValue : `${r} Ω`)).join(' · '),
          hints.resistance,
        ),
        makeReadout(circuitCopy.loopTypeLabel, circuitCopy.loopTypeParallel(branches.length)),
        makeReadout(
          circuitCopy.switchStateLabel,
          confirmed.switch_closed ? circuitCopy.switchClosed : circuitCopy.switchOpen,
        ),
      ];
    }
    const rSeries = confirmed.total_resistance_ohm ?? 0;
    return [
      makeReadout(circuitCopy.voltageSliderLabel, `${confirmed.battery_voltage_v} V`),
      makeReadout(circuitCopy.resistanceSliderLabel, `${rSeries} Ω`, hints.resistance),
      makeReadout(
        circuitCopy.switchStateLabel,
        confirmed.switch_closed ? circuitCopy.switchClosed : circuitCopy.switchOpen,
      ),
      makeReadout(circuitCopy.loopTypeLabel, circuitCopy.loopTypeSeries),
    ];
  }

  return [
    makeReadout('Launch speed (v₀)', `${confirmed.initial_velocity_mps} m/s`, hints.speed),
    makeReadout('Launch angle (θ)', `${confirmed.angle_degrees}°`, hints.angle),
    makeReadout('Height (h)', `${confirmed.height_m} m`, hints.height),
    makeReadout('Gravity (g)', `${confirmed.gravity_mps2.toFixed(2)} m/s²`, hints.gravity),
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
    return `आपने predict किया: ${predictedPhrase}। Actual result: ${observed}। ${reason}`;
  }
  if (lang === 'mr') {
    return `तुम्ही predict केलं: ${predictedPhrase}. Actual result: ${observed}. ${reason}`;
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
              ? `सभी bulbs off रहते हैं (${rn} = ${targetR} Ω और ${doubledTargetR} Ω दोनों पर I = 0.00 A, P = 0.00 W)`
              : 'सभी bulbs off रहते हैं (main switch open होने पर I = 0.00 A, P = 0.00 W)';
          const reason = `Main switch open होने से circuit break हो जाता है और ${rn} कितना भी हो, current नहीं बहता। Switch Closed करें और देखें ${rn} बदलने पर हर branch पर क्या असर होता है।`;
          return formatVerdictLine(lang, predictedPhrase, observed, reason);
        }

        if (lang === 'mr') {
          const observed =
            targetR !== null && doubledTargetR !== null
              ? `सगळे bulbs off राहतात (${rn} = ${targetR} Ω आणि ${doubledTargetR} Ω दोन्ही वेळी I = 0.00 A, P = 0.00 W)`
              : 'सगळे bulbs off राहतात (main switch open असताना I = 0.00 A, P = 0.00 W)';
          const reason = `Main switch open असल्यामुळे circuit break होतं आणि ${rn} कितीही असलं तरी current वाहत नाही. Switch Closed करा आणि ${rn} बदलल्यावर प्रत्येक branch वर काय फरक पडतो ते बघा.`;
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
          const observed = `Bulb ${bulbNum} same रहता है (${iSub(bulbNum)} = ${bulbI} A नहीं बदलता), जबकि ${inSub} आधा हो जाता है (${baseTargetI} A → ${doubledTargetI} A) और total current कम हो जाता है (${baseTotalI} A → ${doubledTotalI} A)`;
          const reason = `हर parallel branch को सीधे पूरा ${V} V battery voltage मिलता है, इसलिए ${rn} को ${targetR} Ω से ${doubledTargetR} Ω double करने पर Branch ${bulbNum} पर कोई फर्क नहीं पड़ता।`;
          return formatVerdictLine(lang, predictedPhrase, observed, reason);
        }

        if (lang === 'mr') {
          const observed = `Bulb ${bulbNum} same राहतो (${iSub(bulbNum)} = ${bulbI} A बदलत नाही), पण ${inSub} अर्धा होतो (${baseTargetI} A → ${doubledTargetI} A) आणि total current कमी होतो (${baseTotalI} A → ${doubledTotalI} A)`;
          const reason = `प्रत्येक parallel branch ला थेट पूर्ण ${V} V battery voltage मिळतं, त्यामुळे ${rn} हे ${targetR} Ω वरून ${doubledTargetR} Ω double केलं तरी Branch ${bulbNum} वर काही फरक पडत नाही.`;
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
          const observed = `Bulb ${bulbNum} same रहता है (इसे सीधे पूरा ${V} V मिलता रहता है, भले ही इसका filament resistance और circuit totals unknown हों), जबकि ${inSub} आधा हो जाता है (${baseTargetI} A → ${doubledTargetI} A)`;
          const reason = `हर parallel branch को सीधे पूरा ${V} V battery voltage मिलता है, इसलिए ${rn} को ${targetR} Ω से ${doubledTargetR} Ω double करने पर Branch ${bulbNum} पर कोई फर्क नहीं पड़ता।`;
          return formatVerdictLine(lang, predictedPhrase, observed, reason);
        }

        if (lang === 'mr') {
          const observed = `Bulb ${bulbNum} same राहतो (त्याला थेट पूर्ण ${V} V मिळत राहतं, जरी त्याचं filament resistance आणि circuit totals unknown असले तरी), पण ${inSub} अर्धा होतो (${baseTargetI} A → ${doubledTargetI} A)`;
          const reason = `प्रत्येक parallel branch ला थेट पूर्ण ${V} V battery voltage मिळतं, त्यामुळे ${rn} हे ${targetR} Ω वरून ${doubledTargetR} Ω double केलं तरी Branch ${bulbNum} वर काही फरक पडत नाही.`;
          return formatVerdictLine(lang, predictedPhrase, observed, reason);
        }

        const observed = `Bulb ${bulbNum} stays the same (it still gets the full ${V} V independently, even though its filament resistance and circuit totals are unknown), while ${inSub} halves (${baseTargetI} A → ${doubledTargetI} A)`;
        const reason = `Each parallel branch receives the full ${V} V battery voltage independently, so doubling ${rn} from ${targetR} Ω to ${doubledTargetR} Ω leaves Branch ${bulbNum} unchanged.`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      if (lang === 'hi') {
        const observed = `Bulb ${bulbNum} same रहता है, जबकि resistance enter करने तक branch currents और circuit totals unknown रहते हैं`;
        const reason = `हर parallel branch को सीधे पूरा ${V} V battery voltage मिलता है, इसलिए ${rn} बदलने पर Branch ${bulbNum} पर कोई फर्क नहीं पड़ता।`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      if (lang === 'mr') {
        const observed = `Bulb ${bulbNum} same राहतो, आणि resistance enter करेपर्यंत branch currents आणि circuit totals unknown राहतात`;
        const reason = `प्रत्येक parallel branch ला थेट पूर्ण ${V} V battery voltage मिळतं, त्यामुळे ${rn} बदललं तरी Branch ${bulbNum} वर काही फरक पडत नाही.`;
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
        const observed = `Bulb off रहता है (${R} Ω और ${doubledR} Ω दोनों पर I = 0.00 A, P = 0.00 W)`;
        const reason = `Switch open होने से circuit break हो जाता है और resistance कितना भी हो, current नहीं बहता। Switch Closed करें और देखें resistance बदलने से current और brightness कैसे बदलती है।`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      if (lang === 'mr') {
        const observed = `Bulb off राहतो (${R} Ω आणि ${doubledR} Ω दोन्ही वेळी I = 0.00 A, P = 0.00 W)`;
        const reason = `Switch open असल्यामुळे circuit break होतं आणि resistance कितीही असलं तरी current वाहत नाही. Switch Closed करा आणि resistance बदलल्यावर current आणि brightness कशी बदलते ते बघा.`;
        return formatVerdictLine(lang, predictedPhrase, observed, reason);
      }

      const observed = `the bulb stays off (I = 0.00 A, P = 0.00 W at both ${R} Ω and ${doubledR} Ω)`;
      const reason = `An open switch breaks the circuit and blocks current regardless of resistance. Close the switch to explore how resistance changes current and brightness.`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    if (lang === 'hi') {
      const observed = `Bulb dim हो जाता है (resistance ${R} Ω से ${doubledR} Ω double होने पर current ${baseCurrentA.toFixed(2)} A से आधा होकर ${doubledCurrentA.toFixed(2)} A और power ${basePowerW.toFixed(2)} W से आधी होकर ${doubledPowerW.toFixed(2)} W हो जाती है)`;
      const reason = `Ohm's law (I = V / R) के हिसाब से V = ${V} V पर resistance double करने से current और power दोनों आधे हो जाते हैं।`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    if (lang === 'mr') {
      const observed = `Bulb dim होतो (resistance ${R} Ω वरून ${doubledR} Ω double झाल्यावर current ${baseCurrentA.toFixed(2)} A वरून अर्धा होऊन ${doubledCurrentA.toFixed(2)} A आणि power ${basePowerW.toFixed(2)} W वरून अर्धी होऊन ${doubledPowerW.toFixed(2)} W होते)`;
      const reason = `Ohm's law (I = V / R) नुसार V = ${V} V असताना resistance double केल्यावर current आणि power दोन्ही अर्धे होतात.`;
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
        ? `block a = ${m.accelMs2.toFixed(2)} m/s² से नीचे slide कर रहा है`
        : 'block रुका हुआ है (static), a = 0.00 m/s²';
      const reason = m.isSliding
        ? `θ = ${confirmed.angle_degrees}° और μ = ${mu.toFixed(2)} पर mg sin θ (${m.parallelN.toFixed(1)} N) max friction (${maxFrictionN.toFixed(1)} N) से ज़्यादा है।`
        : `θ = ${confirmed.angle_degrees}° और μ = ${mu.toFixed(2)} पर max friction (${maxFrictionN.toFixed(1)} N), mg sin θ (${m.parallelN.toFixed(1)} N) को रोक कर रखता है।`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    if (lang === 'mr') {
      const observed = m.isSliding
        ? `block a = ${m.accelMs2.toFixed(2)} m/s² ने खाली slide होतो`
        : 'block static राहतो, a = 0.00 m/s²';
      const reason = m.isSliding
        ? `θ = ${confirmed.angle_degrees}° आणि μ = ${mu.toFixed(2)} असताना mg sin θ (${m.parallelN.toFixed(1)} N) हे max friction (${maxFrictionN.toFixed(1)} N) पेक्षा जास्त आहे.`
        : `θ = ${confirmed.angle_degrees}° आणि μ = ${mu.toFixed(2)} असताना max friction (${maxFrictionN.toFixed(1)} N) हे mg sin θ (${m.parallelN.toFixed(1)} N) ला अडवून धरतं.`;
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
      const observed = `period T = ${m.periodS.toFixed(2)} s (mass से कोई फर्क नहीं)`;
      const reason = `L = ${confirmed.length_m} m और θ₀ = ${confirmed.angle_degrees}° पर gravity ${confirmed.mass_kg} kg bob को बराबर accelerate करती है, इसलिए mass cancel हो जाता है।`;
      return formatVerdictLine(lang, predictedPhrase, observed, reason);
    }

    if (lang === 'mr') {
      const observed = `period T = ${m.periodS.toFixed(2)} s (mass चा फरक पडत नाही)`;
      const reason = `L = ${confirmed.length_m} m आणि θ₀ = ${confirmed.angle_degrees}° असताना gravity ${confirmed.mass_kg} kg bob ला सारखंच accelerate करते, त्यामुळे mass cancel होतं.`;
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
    const observed = `पूरे path पर vₓ = ${m.vx0Ms.toFixed(1)} m/s constant रहता है और gravity नीचे खींचती रहती है (range R = ${m.rangeM.toFixed(1)} m)`;
    const reason = `v₀ = ${confirmed.initial_velocity_mps} m/s, θ = ${confirmed.angle_degrees}° और h = ${confirmed.height_m} m के साथ ${m.maxHeightM.toFixed(1)} m peak पर सिर्फ vᵧ zero होता है, जबकि g = 9.81 m/s² लगातार नीचे खींचती रहती है।`;
    return formatVerdictLine(lang, predictedPhrase, observed, reason);
  }

  if (lang === 'mr') {
    const observed = `पूर्ण path वर vₓ = ${m.vx0Ms.toFixed(1)} m/s constant राहतो आणि gravity खाली ओढत राहते (range R = ${m.rangeM.toFixed(1)} m)`;
    const reason = `v₀ = ${confirmed.initial_velocity_mps} m/s, θ = ${confirmed.angle_degrees}° आणि h = ${confirmed.height_m} m असताना ${m.maxHeightM.toFixed(1)} m peak वर फक्त vᵧ zero होतो, आणि g = 9.81 m/s² सतत खाली ओढत राहते.`;
    return formatVerdictLine(lang, predictedPhrase, observed, reason);
  }

  const observed = `vₓ stays ${m.vx0Ms.toFixed(1)} m/s across the arc with downward g (range R = ${m.rangeM.toFixed(1)} m)`;
  const reason = `From v₀ = ${confirmed.initial_velocity_mps} m/s, θ = ${confirmed.angle_degrees}°, and h = ${confirmed.height_m} m, only vᵧ drops to 0 at the ${m.maxHeightM.toFixed(1)} m peak while g = 9.81 m/s² keeps pulling down.`;
  return formatVerdictLine(lang, predictedPhrase, observed, reason);
}
