import type { ParallelBranchKind } from '../types/kalakriti';

export const GRAVITY = 9.81;

export type ArchetypeId = 'incline' | 'pendulum' | 'projectile';
export type SandboxArchetypeId = ArchetypeId | 'circuit';

export interface InclineParams {
  angleDeg: number;
  massKg: number;
  muK: number;
}

export interface PendulumParams {
  lengthM: number;
  angleDeg: number;
  massKg: number;
}

export interface ProjectileParams {
  velocityMs: number;
  angleDeg: number;
  heightM: number;
}

export interface InclineMetrics {
  weightN: number;
  parallelN: number;
  normalN: number;
  frictionN: number;
  netForceN: number;
  accelMs2: number;
  isSliding: boolean;
  criticalAngleDeg: number;
}

export interface PendulumMetrics {
  periodS: number;
  frequencyHz: number;
  weightN: number;
  maxTensionN: number;
  maxSpeedMs: number;
  releaseHeightM: number;
  maxPotentialJ: number;
}

export interface ProjectileMetrics {
  vx0Ms: number;
  vy0Ms: number;
  timeOfFlightS: number;
  maxHeightM: number;
  rangeM: number;
  impactSpeedMs: number;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function computeInclineMetrics(params: InclineParams): InclineMetrics {
  const theta = degToRad(params.angleDeg);
  const weightN = params.massKg * GRAVITY;
  const parallelN = weightN * Math.sin(theta);
  const normalN = weightN * Math.cos(theta);
  const maxFrictionN = params.muK * normalN;
  const isSliding = parallelN > maxFrictionN + 0.001;
  const frictionN = isSliding ? maxFrictionN : parallelN;
  const netForceN = isSliding ? parallelN - frictionN : 0;
  const accelMs2 = isSliding ? netForceN / params.massKg : 0;
  const criticalAngleDeg = radToDeg(Math.atan(params.muK));

  return {
    weightN,
    parallelN,
    normalN,
    frictionN,
    netForceN,
    accelMs2,
    isSliding,
    criticalAngleDeg,
  };
}

export function computePendulumMetrics(params: PendulumParams): PendulumMetrics {
  const theta = degToRad(params.angleDeg);
  // First-order exact correction for larger release angles
  const k = Math.sin(theta / 2);
  const smallAnglePeriod = 2 * Math.PI * Math.sqrt(params.lengthM / GRAVITY);
  const periodS = smallAnglePeriod * (1 + 0.25 * k * k + (9 / 64) * Math.pow(k, 4));
  const releaseHeightM = params.lengthM * (1 - Math.cos(theta));
  const maxPotentialJ = params.massKg * GRAVITY * releaseHeightM;
  const maxSpeedMs = Math.sqrt(2 * GRAVITY * releaseHeightM);
  const weightN = params.massKg * GRAVITY;
  const maxTensionN = weightN + (params.massKg * maxSpeedMs * maxSpeedMs) / params.lengthM;

  return {
    periodS,
    frequencyHz: 1 / periodS,
    weightN,
    maxTensionN,
    maxSpeedMs,
    releaseHeightM,
    maxPotentialJ,
  };
}

export function computeProjectileMetrics(params: ProjectileParams): ProjectileMetrics {
  const theta = degToRad(params.angleDeg);
  const vx0Ms = params.velocityMs * Math.cos(theta);
  const vy0Ms = params.velocityMs * Math.sin(theta);
  const discriminant = vy0Ms * vy0Ms + 2 * GRAVITY * params.heightM;
  const timeOfFlightS = (vy0Ms + Math.sqrt(Math.max(0, discriminant))) / GRAVITY;
  const maxHeightM = params.heightM + (vy0Ms * vy0Ms) / (2 * GRAVITY);
  const rangeM = vx0Ms * timeOfFlightS;
  const impactVy = vy0Ms - GRAVITY * timeOfFlightS;
  const impactSpeedMs = Math.sqrt(vx0Ms * vx0Ms + impactVy * impactVy);

  return {
    vx0Ms,
    vy0Ms,
    timeOfFlightS,
    maxHeightM,
    rangeM,
    impactSpeedMs,
  };
}

export type Verdict = 'demonstrated' | 'partial' | 'misconception';

export interface ConceptEvaluation {
  verdict: Verdict;
  summary: string;
  correction: string;
  nextStep: string;
}

export function evaluateOfflineCheck(
  archetype: SandboxArchetypeId,
  optionId: 'correct' | 'partial' | 'misconception',
  lang: 'en' | 'mr' | 'hi',
  incline: InclineMetrics,
  pendulum: PendulumMetrics,
  projectile: ProjectileMetrics,
  circuit?: CircuitMetrics
): ConceptEvaluation {
  if (archetype === 'incline') {
    if (optionId === 'correct') {
      return {
        en: {
          verdict: 'demonstrated' as Verdict,
          summary: `Right: acceleration is driven by mg sin θ − μₖ mg cos θ = ${incline.netForceN.toFixed(1)} N net down-slope.`,
          correction: incline.isSliding
            ? `Mass cancels out in a = g(sin θ − μₖ cos θ) = ${incline.accelMs2.toFixed(2)} m/s².`
            : `Here the angle is below the critical angle (${incline.criticalAngleDeg.toFixed(1)}°), so friction holds the block still.`,
          nextStep: 'Try raising the angle above the critical angle and watch the friction vector cap out.',
        },
        mr: {
          verdict: 'demonstrated' as Verdict,
          summary: `बरोबर! Acceleration हे mg sin θ − μₖ mg cos θ = ${incline.netForceN.toFixed(1)} N या net down-slope force मुळे येतं.`,
          correction: incline.isSliding
            ? `a = g(sin θ − μₖ cos θ) = ${incline.accelMs2.toFixed(2)} m/s² मध्ये mass cancel होतं.`
            : `इथे angle हा critical angle (${incline.criticalAngleDeg.toFixed(1)}°) पेक्षा कमी आहे, म्हणून friction block ला जागेवर थांबवून ठेवतं.`,
          nextStep: 'Angle critical angle पेक्षा थोडा वाढवून पहा आणि friction arrow कसा cap होतो ते बघा.',
        },
        hi: {
          verdict: 'demonstrated' as Verdict,
          summary: `बिल्कुल सही! Acceleration, mg sin θ − μₖ mg cos θ = ${incline.netForceN.toFixed(1)} N के net down-slope force से आता है।`,
          correction: incline.isSliding
            ? `a = g(sin θ − μₖ cos θ) = ${incline.accelMs2.toFixed(2)} m/s² में mass cancel हो जाता है।`
            : `यहाँ angle, critical angle (${incline.criticalAngleDeg.toFixed(1)}°) से कम है, इसलिए friction block को रोककर रखता है।`,
          nextStep: 'Angle को critical angle से ऊपर बढ़ाकर देखें कि friction arrow कैसे cap हो जाता है।',
        },
      }[lang];
    }

    if (optionId === 'partial') {
      return {
        en: {
          verdict: 'partial' as Verdict,
          summary: 'You identified gravity pulling down the slope, but missed the opposing kinetic friction.',
          correction: `Gravity supplies ${incline.parallelN.toFixed(1)} N along the ramp, while friction opposes with ${incline.frictionN.toFixed(1)} N.`,
          nextStep: 'Compare the orange down-slope arrow with the teal friction arrow by adjusting μₖ.',
        },
        mr: {
          verdict: 'partial' as Verdict,
          summary: 'Gravity block ला slope वरून खाली ओढते हे तुम्ही बरोबर ओळखलं, पण समोरून विरोध करणारं kinetic friction राहून गेलं.',
          correction: `Gravity ramp च्या दिशेने ${incline.parallelN.toFixed(1)} N force लावते, आणि friction ${incline.frictionN.toFixed(1)} N ने त्याला अडवतं.`,
          nextStep: 'μₖ बदलून orange down-slope arrow आणि teal friction arrow compare करून पहा.',
        },
        hi: {
          verdict: 'partial' as Verdict,
          summary: 'Gravity block को slope के नीचे खींचती है यह आपने सही पकड़ा, लेकिन उल्टी दिशा में लगने वाला kinetic friction छूट गया।',
          correction: `Gravity ramp के साथ ${incline.parallelN.toFixed(1)} N force लगाती है, जबकि friction ${incline.frictionN.toFixed(1)} N से उसे रोकता है।`,
          nextStep: 'μₖ बदलकर orange down-slope arrow और teal friction arrow compare करें।',
        },
      }[lang];
    }

    return {
      en: {
        verdict: 'misconception' as Verdict,
        summary: 'Common misconception: making the block heavier does not automatically make it slide faster.',
        correction: `Both mg sin θ and μₖ mg cos θ scale with mass, so acceleration stays ${incline.accelMs2.toFixed(2)} m/s² when mass changes.`,
        nextStep: 'Drag the Mass slider from 1 kg to 8 kg while keeping Angle and μₖ fixed to verify.',
      },
      mr: {
        verdict: 'misconception' as Verdict,
        summary: 'हा common गैरसमज आहे: block जास्त जड केल्याने तो आपोआप fast खाली घसरत नाही.',
        correction: `mg sin θ आणि μₖ mg cos θ दोन्ही mass सोबत वाढतात, त्यामुळे mass बदललं तरी acceleration ${incline.accelMs2.toFixed(2)} m/s² च राहतं.`,
        nextStep: 'Angle आणि μₖ तसंच ठेवून Mass slider 1 kg वरून 8 kg पर्यंत हलवून check करा.',
      },
      hi: {
        verdict: 'misconception' as Verdict,
        summary: 'यह आम गलतफहमी है: block को भारी करने से वह अपने-आप ज़्यादा fast नीचे नहीं फिसलता।',
        correction: `mg sin θ और μₖ mg cos θ दोनों mass के साथ बढ़ते हैं, इसलिए mass बदलने पर भी acceleration ${incline.accelMs2.toFixed(2)} m/s² ही रहता है।`,
        nextStep: 'Angle और μₖ वही रखकर Mass slider को 1 kg से 8 kg तक ले जाकर check करें।',
      },
    }[lang];
  }

  if (archetype === 'pendulum') {
    if (optionId === 'correct') {
      return {
        en: {
          verdict: 'demonstrated' as Verdict,
          summary: `Exact: period depends on length and gravity (T ≈ ${pendulum.periodS.toFixed(2)} s), not bob mass.`,
          correction: `At the lowest point, kinetic energy peaks and speed reaches ${pendulum.maxSpeedMs.toFixed(2)} m/s.`,
          nextStep: 'Double the string length and confirm the period grows by about 1.41×.',
        },
        mr: {
          verdict: 'demonstrated' as Verdict,
          summary: `बरोबर! Period हा string length आणि gravity वर depend करतो (T ≈ ${pendulum.periodS.toFixed(2)} s), bob च्या mass वर नाही.`,
          correction: `सगळ्यात खालच्या point वर kinetic energy peak ला असते आणि speed ${pendulum.maxSpeedMs.toFixed(2)} m/s पर्यंत पोहोचते.`,
          nextStep: 'String length double करून पहा — period T साधारण 1.41× ने वाढतो का ते check करा.',
        },
        hi: {
          verdict: 'demonstrated' as Verdict,
          summary: `बिल्कुल सही! Period, string length और gravity पर depend करता है (T ≈ ${pendulum.periodS.toFixed(2)} s), bob के mass पर नहीं।`,
          correction: `सबसे निचले point पर kinetic energy peak पर होती है और speed ${pendulum.maxSpeedMs.toFixed(2)} m/s तक पहुँचती है।`,
          nextStep: 'String length double करके देखें — period T लगभग 1.41× बढ़ जाता है।',
        },
      }[lang];
    }

    if (optionId === 'partial') {
      return {
        en: {
          verdict: 'partial' as Verdict,
          summary: 'Length does increase the period, though tension is also greatest at the bottom—not the top.',
          correction: `At the bottom, tension must balance mg and provide centripetal force (${pendulum.maxTensionN.toFixed(1)} N peak).`,
          nextStep: 'Watch the teal tension vector lengthen each time the bob crosses vertical.',
        },
        mr: {
          verdict: 'partial' as Verdict,
          summary: 'Length वाढली की period वाढतो हे बरोबर आहे, पण string मधलं tension top ला नाही तर सगळ्यात खालच्या point वर जास्त असतं.',
          correction: `तळाशी tension ला mg आणि centripetal force दोन्ही सांभाळावे लागतात (peak ${pendulum.maxTensionN.toFixed(1)} N).`,
          nextStep: 'Bob मधल्या vertical line वरून जाताना teal tension arrow कसा लांब होतो ते बघा.',
        },
        hi: {
          verdict: 'partial' as Verdict,
          summary: 'Length बढ़ने से period बढ़ता है यह सही है, लेकिन string में tension top पर नहीं बल्कि सबसे नीचे ज़्यादा होता है।',
          correction: `सबसे नीचे tension को mg और centripetal force दोनों संभालने पड़ते हैं (peak ${pendulum.maxTensionN.toFixed(1)} N)।`,
          nextStep: 'जब bob बीच की vertical line से गुज़रे, तब teal tension arrow को लंबा होते देखें।',
        },
      }[lang];
    }

    return {
      en: {
        verdict: 'misconception' as Verdict,
        summary: 'Common misconception: a heavier bob does not swing back and forth faster.',
        correction: `Gravity accelerates every mass equally, so period stays ${pendulum.periodS.toFixed(2)} s when mass changes.`,
        nextStep: 'Change Mass from 0.5 kg to 5 kg and observe that the period readout does not budge.',
      },
      mr: {
        verdict: 'misconception' as Verdict,
        summary: 'हा common गैरसमज आहे: जड bob लावल्याने pendulum fast swing करत नाही.',
        correction: `Gravity सगळ्या mass ला सारखंच accelerate करते, म्हणून mass बदललं तरी period T ${pendulum.periodS.toFixed(2)} s च राहतो.`,
        nextStep: 'Mass 0.5 kg वरून 5 kg करून पहा आणि Period T चा आकडा अजिबात बदलत नाही हे बघा.',
      },
      hi: {
        verdict: 'misconception' as Verdict,
        summary: 'यह आम गलतफहमी है: भारी bob लगाने से pendulum ज़्यादा fast swing नहीं करता।',
        correction: `Gravity हर mass को बराबर accelerate करती है, इसलिए mass बदलने पर भी period T ${pendulum.periodS.toFixed(2)} s ही रहता है।`,
        nextStep: 'Mass को 0.5 kg से 5 kg करके देखें कि Period T की reading बिल्कुल नहीं बदलती।',
      },
    }[lang];
  }

  if (archetype === 'circuit') {
    const c = circuit ?? computeCircuitMetrics({ voltageV: 9, resistanceOhm: 9, switchClosed: true });
    const currentVal = c.currentA ?? 0;
    const powerVal = c.powerW ?? 0;

    if (optionId === 'correct') {
      return {
        en: {
          verdict: 'demonstrated' as Verdict,
          summary: c.bulbOn
            ? `Right: by Ohm's law (I = V / R), doubling resistance halves current and power (currently ${currentVal.toFixed(2)} A and ${powerVal.toFixed(2)} W), so the bulb dims.`
            : `Right: by Ohm's law (I = V / R), doubling resistance halves current and power in a closed loop; right now the switch is open, so ${currentVal.toFixed(2)} A and ${powerVal.toFixed(2)} W flow.`,
          correction: c.bulbOn
            ? 'In a series loop, the exact same current passes through the battery, resistor, and bulb—charge is conserved, not consumed.'
            : 'Because the switch is open, the loop is broken and the bulb stays off; closing it restores uniform series current everywhere in the loop.',
          nextStep: c.bulbOn
            ? 'Double the Resistance slider from 9 Ω to 18 Ω and verify that current and power drop by half.'
            : 'Close the circuit switch, then double the Resistance slider from 9 Ω to 18 Ω to watch current and bulb glow halve.',
        },
        mr: {
          verdict: 'demonstrated' as Verdict,
          summary: c.bulbOn
            ? `बरोबर! Ohm's law (I = V / R) नुसार resistance double केलं की current आणि power निम्मे होतात (सध्या ${currentVal.toFixed(2)} A आणि ${powerVal.toFixed(2)} W), म्हणून bulb dim होतो.`
            : `बरोबर! Ohm's law (I = V / R) नुसार closed loop मध्ये resistance double केलं की current आणि power निम्मे होतात; आत्ता switch open आहे म्हणून ${currentVal.toFixed(2)} A आणि ${powerVal.toFixed(2)} W आहे.`,
          correction: c.bulbOn
            ? 'Series loop मध्ये battery, resistor आणि bulb सगळ्यांमधून अगदी same current वाहतो — charge वापरून संपवला जात नाही.'
            : 'Switch open असल्यामुळे loop तुटला आहे आणि bulb off आहे; switch closed केल्यावर पूर्ण loop मध्ये same series current वाहू लागतो.',
          nextStep: c.bulbOn
            ? 'Resistance slider 9 Ω वरून 18 Ω करून पहा — current आणि power बरोबर निम्मे होतात का ते check करा.'
            : 'आधी switch Closed करा, मग Resistance slider 9 Ω वरून 18 Ω करून current आणि bulb glow निम्मा होताना पहा.',
        },
        hi: {
          verdict: 'demonstrated' as Verdict,
          summary: c.bulbOn
            ? `बिल्कुल सही! Ohm's law (I = V / R) के हिसाब से resistance double करने पर current और power आधे हो जाते हैं (अभी ${currentVal.toFixed(2)} A और ${powerVal.toFixed(2)} W), इसलिए bulb dim हो जाता है।`
            : `बिल्कुल सही! Ohm's law (I = V / R) से closed loop में resistance double करने पर current और power आधे हो जाते हैं; अभी switch open है इसलिए ${currentVal.toFixed(2)} A और ${powerVal.toFixed(2)} W है।`,
          correction: c.bulbOn
            ? 'Series loop में battery, resistor और bulb सबसे बिल्कुल same current बहता है — charge खत्म नहीं होता।'
            : 'Switch open होने से loop टूटा हुआ है और bulb off है; switch closed करते ही पूरे loop में same series current बहने लगता है।',
          nextStep: c.bulbOn
            ? 'Resistance slider को 9 Ω से 18 Ω करें और check करें कि current और power आधे हो जाते हैं।'
            : 'पहले switch Closed करें, फिर Resistance slider को 9 Ω से 18 Ω करके current और bulb glow आधा होते देखें।',
        },
      }[lang];
    }

    if (optionId === 'partial') {
      return {
        en: {
          verdict: 'partial' as Verdict,
          summary: 'Resistance does reduce the current, but the resistor and bulb do not use up current along the wire.',
          correction: c.bulbOn
            ? `Right now ${currentVal.toFixed(2)} A flows uniformly around the entire series loop while ${powerVal.toFixed(2)} W of electrical energy is converted into heat and light.`
            : `With the switch open, current is ${currentVal.toFixed(2)} A and power is ${powerVal.toFixed(2)} W everywhere; once closed, the same current returns to the battery while energy—not charge—is converted.`,
          nextStep: c.bulbOn
            ? 'Watch the moving blue dots on both sides of the bulb—notice their speed and spacing stay identical.'
            : 'Close the circuit switch and watch the blue charge dots move at the exact same speed before and after the bulb.',
        },
        mr: {
          verdict: 'partial' as Verdict,
          summary: 'Resistance वाढल्याने current कमी होतो हे बरोबर आहे, पण resistor किंवा bulb wire मधला current वापरून संपवत नाहीत.',
          correction: c.bulbOn
            ? `सध्या पूर्ण series loop मध्ये ${currentVal.toFixed(2)} A current एकसारखा वाहतो आहे आणि ${powerVal.toFixed(2)} W electrical energy heat व light मध्ये बदलते आहे.`
            : `Switch open असल्याने आत्ता सगळीकडे current ${currentVal.toFixed(2)} A आणि power ${powerVal.toFixed(2)} W आहे; closed केल्यावर तोच current परत battery मध्ये येतो — energy वापरली जाते, charge नाही.`,
          nextStep: c.bulbOn
            ? 'Bulb च्या दोन्ही बाजूचे फिरणारे निळे dots पहा — त्यांची speed आणि spacing दोन्हीकडे सारखीच राहते.'
            : 'Switch Closed करा आणि bulb च्या आधी व नंतरचे निळे dots अगदी same speed ने फिरताना पहा.',
        },
        hi: {
          verdict: 'partial' as Verdict,
          summary: 'Resistance बढ़ने से current कम होता है यह सही है, लेकिन resistor या bulb wire का current खर्च करके खत्म नहीं करते।',
          correction: c.bulbOn
            ? `अभी पूरे series loop में ${currentVal.toFixed(2)} A current एक जैसा बह रहा है और ${powerVal.toFixed(2)} W electrical energy heat व light में बदल रही है।`
            : `Switch open होने से अभी हर जगह current ${currentVal.toFixed(2)} A और power ${powerVal.toFixed(2)} W है; closed करने पर वही current battery में लौटता है — energy बदलती है, charge नहीं।`,
          nextStep: c.bulbOn
            ? 'Bulb के दोनों तरफ़ चल रहे नीले dots देखें — उनकी speed और spacing दोनों तरफ़ एक जैसी रहती है।'
            : 'Switch Closed करें और देखें कि bulb के पहले और बाद के नीले dots बिल्कुल same speed से चलते हैं।',
        },
      }[lang];
    }

    return {
      en: {
        verdict: 'misconception' as Verdict,
        summary: 'Common misconception: a battery fixes voltage V, not a constant current I.',
        correction: c.bulbOn
          ? `Current depends on total resistance via I = V / R (currently ${currentVal.toFixed(2)} A and ${powerVal.toFixed(2)} W); doubling R cuts both current and power in half.`
          : `With the switch open, current is ${currentVal.toFixed(2)} A and power is ${powerVal.toFixed(2)} W even though the battery still has voltage; closing the switch lets I = V / R set the flow.`,
        nextStep: c.bulbOn
          ? 'Keep Voltage fixed and drag Resistance from 9 Ω to 36 Ω to see current drop to a quarter.'
          : 'Close the switch, keep Voltage fixed, and drag Resistance upward to watch current fall as I = V / R.',
      },
      mr: {
        verdict: 'misconception' as Verdict,
        summary: 'हा common गैरसमज आहे: battery voltage V fix ठेवते, कायम same current I देत नाही.',
        correction: c.bulbOn
          ? `Current हा total resistance वर I = V / R ने depend करतो (सध्या ${currentVal.toFixed(2)} A आणि ${powerVal.toFixed(2)} W); R double केलं की current आणि power दोन्ही निम्मे होतात.`
          : `Switch open असल्याने battery ला voltage असूनही current ${currentVal.toFixed(2)} A आणि power ${powerVal.toFixed(2)} W आहे; switch closed केल्यावर I = V / R नुसार current ठरतो.`,
        nextStep: c.bulbOn
          ? 'Voltage तसंच ठेवून Resistance 9 Ω वरून 36 Ω करा आणि current 1/4 होताना पहा.'
          : 'Switch Closed करा, Voltage तसंच ठेवा आणि Resistance वाढवून I = V / R नुसार current कमी होताना पहा.',
      },
      hi: {
        verdict: 'misconception' as Verdict,
        summary: 'यह आम गलतफहमी है: battery voltage V fix रखती है, हमेशा same current I नहीं भेजती।',
        correction: c.bulbOn
          ? `Current, total resistance पर I = V / R से depend करता है (अभी ${currentVal.toFixed(2)} A और ${powerVal.toFixed(2)} W); R double करने पर current और power दोनों आधे हो जाते हैं।`
          : `Switch open होने से battery में voltage रहते हुए भी current ${currentVal.toFixed(2)} A और power ${powerVal.toFixed(2)} W है; switch closed करने पर I = V / R से current तय होता है।`,
        nextStep: c.bulbOn
          ? 'Voltage वही रखकर Resistance को 9 Ω से 36 Ω करें और देखें कि current एक-चौथाई (1/4) रह जाता है।'
          : 'Switch Closed करें, Voltage वही रखें और Resistance बढ़ाकर देखें कि I = V / R से current कैसे घटता है।',
      },
    }[lang];
  }

  // projectile
  if (optionId === 'correct') {
    return {
      en: {
        verdict: 'demonstrated' as Verdict,
        summary: `Right: horizontal velocity stays constant at ${projectile.vx0Ms.toFixed(1)} m/s while gravity pulls vertically.`,
        correction: `Flight time is ${projectile.timeOfFlightS.toFixed(2)} s, reaching peak height ${projectile.maxHeightM.toFixed(1)} m and range ${projectile.rangeM.toFixed(1)} m.`,
        nextStep: 'Keep speed fixed and compare launch angles 30° and 60° at height 0 m.',
      },
      mr: {
        verdict: 'demonstrated' as Verdict,
        summary: `बरोबर! Horizontal velocity ${projectile.vx0Ms.toFixed(1)} m/s वर constant राहते, आणि gravity फक्त vertically खाली ओढते.`,
        correction: `Flight time ${projectile.timeOfFlightS.toFixed(2)} s आहे, max height ${projectile.maxHeightM.toFixed(1)} m आणि range ${projectile.rangeM.toFixed(1)} m आहे.`,
        nextStep: 'Speed तसंच ठेवून height 0 m वर 30° आणि 60° launch angles ची range compare करा.',
      },
      hi: {
        verdict: 'demonstrated' as Verdict,
        summary: `बिल्कुल सही! Horizontal velocity ${projectile.vx0Ms.toFixed(1)} m/s पर constant रहती है, जबकि gravity सिर्फ़ vertically नीचे खींचती है।`,
        correction: `Flight time ${projectile.timeOfFlightS.toFixed(2)} s है, max height ${projectile.maxHeightM.toFixed(1)} m और range ${projectile.rangeM.toFixed(1)} m है।`,
        nextStep: 'Speed वही रखकर height 0 m पर 30° और 60° launch angles की range compare करें।',
      },
    }[lang];
  }

  if (optionId === 'partial') {
    return {
      en: {
        verdict: 'partial' as Verdict,
        summary: 'Vertical velocity is zero at the peak, but the projectile is still moving sideways.',
        correction: `At the apex vᵧ = 0 while vₓ remains ${projectile.vx0Ms.toFixed(1)} m/s, and gravity still pulls downward.`,
        nextStep: 'Turn on Force Vectors and watch vₓ stay the same length across the entire arc.',
      },
      mr: {
        verdict: 'partial' as Verdict,
        summary: 'Peak वर vertical velocity zero होते हे बरोबर, पण projectile अजूनही आडव्या दिशेने पुढे जातच असतं.',
        correction: `Top point वर vᵧ = 0 असतं, पण vₓ = ${projectile.vx0Ms.toFixed(1)} m/s चालूच राहतं आणि gravity अजूनही खाली ओढते.`,
        nextStep: 'Force vectors चालू करा आणि पूर्ण arc मध्ये vₓ arrow ची लांबी सारखीच राहते हे पहा.',
      },
      hi: {
        verdict: 'partial' as Verdict,
        summary: 'Peak पर vertical velocity zero हो जाती है यह सही है, लेकिन projectile अभी भी आगे की तरफ़ चल रहा होता है।',
        correction: `Top point पर vᵧ = 0 होता है, जबकि vₓ = ${projectile.vx0Ms.toFixed(1)} m/s बना रहता है और gravity अभी भी नीचे खींचती रहती है।`,
        nextStep: 'Force vectors चालू करें और देखें कि पूरे arc में vₓ arrow की लंबाई एक जैसी रहती है।',
      },
    }[lang];
  }

  return {
    en: {
      verdict: 'misconception' as Verdict,
      summary: 'Common misconception: gravity does not turn off at the top of the trajectory.',
      correction: `Acceleration due to gravity stays constant at 9.81 m/s² downward throughout the entire ${projectile.timeOfFlightS.toFixed(2)} s flight.`,
      nextStep: 'Pause near the peak of the arc and inspect the downward orange gravity arrow.',
    },
    mr: {
      verdict: 'misconception' as Verdict,
      summary: 'हा common गैरसमज आहे: arc च्या top वर gravity कधीही बंद होत नाही.',
      correction: `पूर्ण ${projectile.timeOfFlightS.toFixed(2)} s flight मध्ये gravity चा 9.81 m/s² downward acceleration सतत चालू राहतो.`,
      nextStep: 'Arc च्या peak जवळ Pause करा आणि खाली जाणारा orange gravity arrow पहा.',
    },
    hi: {
      verdict: 'misconception' as Verdict,
      summary: 'यह आम गलतफहमी है: arc के top पर gravity कभी बंद नहीं होती।',
      correction: `पूरी ${projectile.timeOfFlightS.toFixed(2)} s flight के दौरान gravity का 9.81 m/s² downward acceleration लगातार बना रहता है।`,
      nextStep: 'Arc के peak के पास Pause करें और नीचे की तरफ़ बना orange gravity arrow देखें।',
    },
  }[lang];
}

export interface ParallelBranchMetrics {
  resistanceOhm: number | null;
  currentA: number | null;
  powerW: number | null;
  bulbOn: boolean;
  glowLevel: number;
  kind: ParallelBranchKind;
}

export interface CircuitParams {
  voltageV: number;
  resistanceOhm: number;
  switchClosed: boolean;
  topology?: 'series' | 'parallel';
  branchResistancesOhm?: Array<number | null>;
  branchKinds?: ParallelBranchKind[];
}

export interface CircuitMetrics {
  currentA: number | null;
  powerW: number | null;
  bulbOn: boolean;
  glowLevel: number;
  closedCurrentA: number | null;
  closedPowerW: number | null;
  equivalentResistanceOhm: number | null;
  hasUnknownBranchResistance: boolean;
  branches: ParallelBranchMetrics[];
}

function powerToGlow(powerW: number): number {
  return powerW > 0 ? Math.min(1, Math.max(0.12, Math.log1p(powerW) / Math.log1p(144))) : 0;
}

export function computeCircuitMetrics(params: CircuitParams): CircuitMetrics {
  const safeV = Math.max(0, Number.isFinite(params.voltageV) ? params.voltageV : 0);
  const safeR = Math.max(0.01, Number.isFinite(params.resistanceOhm) ? params.resistanceOhm : 0.01);

  if (params.topology === 'parallel') {
    const rawList: Array<number | null> =
      params.branchResistancesOhm && params.branchResistancesOhm.length >= 2
        ? params.branchResistancesOhm
        : [params.resistanceOhm, params.resistanceOhm];
    const kinds: ParallelBranchKind[] = rawList.map(
      (_, i) => params.branchKinds?.[i] ?? 'resistor_and_bulb'
    );
    const safeList: Array<number | null> = rawList.map((r) =>
      r === null ? null : Math.max(0.01, Number.isFinite(r) ? r : 0.01)
    );
    const hasUnknown = safeList.some((r) => r === null);

    if (!hasUnknown) {
      const knownList = safeList as number[];
      const invReq = knownList.reduce((sum, r) => sum + 1 / r, 0);
      const equivalentResistanceOhm = 1 / invReq;
      const closedBranchCurrents = knownList.map((r) => safeV / r);
      const closedCurrentA = closedBranchCurrents.reduce((a, b) => a + b, 0);
      const closedPowerW = safeV * closedCurrentA;

      if (!params.switchClosed) {
        return {
          currentA: 0,
          powerW: 0,
          bulbOn: false,
          glowLevel: 0,
          closedCurrentA,
          closedPowerW,
          equivalentResistanceOhm,
          hasUnknownBranchResistance: false,
          branches: knownList.map((r, i) => ({
            resistanceOhm: r,
            currentA: 0,
            powerW: 0,
            bulbOn: false,
            glowLevel: 0,
            kind: kinds[i],
          })),
        };
      }

      const branches: ParallelBranchMetrics[] = knownList.map((r, i) => {
        const iB = closedBranchCurrents[i];
        const pB = safeV * iB;
        const bOn = iB > 0 && kinds[i] !== 'resistor';
        return {
          resistanceOhm: r,
          currentA: iB,
          powerW: pB,
          bulbOn: bOn,
          glowLevel: bOn ? powerToGlow(pB) : 0,
          kind: kinds[i],
        };
      });
      const currentA = closedCurrentA;
      const powerW = closedPowerW;
      const bulbOn = branches.some((b) => b.bulbOn);
      const glowLevel = Math.max(0, ...branches.map((b) => b.glowLevel));

      return {
        currentA,
        powerW,
        bulbOn,
        glowLevel,
        closedCurrentA,
        closedPowerW,
        equivalentResistanceOhm,
        hasUnknownBranchResistance: false,
        branches,
      };
    }

    const branches: ParallelBranchMetrics[] = safeList.map((r, i) => {
      const kind = kinds[i];
      const hasBulb = kind !== 'resistor';
      if (r !== null) {
        const iB = params.switchClosed ? safeV / r : 0;
        const pB = params.switchClosed ? safeV * iB : 0;
        const bOn = params.switchClosed && hasBulb && iB > 0;
        return {
          resistanceOhm: r,
          currentA: iB,
          powerW: pB,
          bulbOn: bOn,
          glowLevel: bOn ? powerToGlow(pB) : 0,
          kind,
        };
      }
      const bOn = params.switchClosed && hasBulb && safeV > 0;
      return {
        resistanceOhm: null,
        currentA: null,
        powerW: null,
        bulbOn: bOn,
        glowLevel: bOn ? 0.48 : 0,
        kind,
      };
    });

    return {
      currentA: null,
      powerW: null,
      bulbOn: branches.some((b) => b.bulbOn),
      glowLevel: Math.max(0, ...branches.map((b) => b.glowLevel)),
      closedCurrentA: null,
      closedPowerW: null,
      equivalentResistanceOhm: null,
      hasUnknownBranchResistance: true,
      branches,
    };
  }

  const closedCurrentA = safeV / safeR;
  const closedPowerW = safeV * closedCurrentA;

  if (!params.switchClosed) {
    return {
      currentA: 0,
      powerW: 0,
      bulbOn: false,
      glowLevel: 0,
      closedCurrentA,
      closedPowerW,
      equivalentResistanceOhm: safeR,
      hasUnknownBranchResistance: false,
      branches: [
        {
          resistanceOhm: safeR,
          currentA: 0,
          powerW: 0,
          bulbOn: false,
          glowLevel: 0,
          kind: 'resistor_and_bulb',
        },
      ],
    };
  }

  const currentA = closedCurrentA;
  const powerW = closedPowerW;
  const bulbOn = currentA > 0;
  const glowLevel = powerToGlow(powerW);

  return {
    currentA,
    powerW,
    bulbOn,
    glowLevel,
    closedCurrentA,
    closedPowerW,
    equivalentResistanceOhm: safeR,
    hasUnknownBranchResistance: false,
    branches: [
      {
        resistanceOhm: safeR,
        currentA,
        powerW,
        bulbOn,
        glowLevel,
        kind: 'resistor_and_bulb',
      },
    ],
  };
}
