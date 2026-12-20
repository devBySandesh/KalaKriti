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
          summary: `अचूक: प्रवेग हा mg sin θ − μₖ mg cos θ = ${incline.netForceN.toFixed(1)} N या निव्वळ बलामुळे होतो.`,
          correction: incline.isSliding
            ? `a = g(sin θ − μₖ cos θ) = ${incline.accelMs2.toFixed(2)} m/s² मध्ये वस्तुमान रद्द होते.`
            : `कोन हा क्रांतिक कोनापेक्षा (${incline.criticalAngleDeg.toFixed(1)}°) कमी असल्यामुळे घर्षण ठोकळ्याला स्थिर ठेवते.`,
          nextStep: 'कोन क्रांतिक कोनापेक्षा वाढवा आणि घर्षण बाणाची लांबी कशी स्थिर होते ते पहा.',
        },
        hi: {
          verdict: 'demonstrated' as Verdict,
          summary: `सही: त्वरण mg sin θ − μₖ mg cos θ = ${incline.netForceN.toFixed(1)} N कुल बल से बनता है।`,
          correction: incline.isSliding
            ? `a = g(sin θ − μₖ cos θ) = ${incline.accelMs2.toFixed(2)} m/s² में द्रव्यमान कट जाता है।`
            : `यहाँ कोण क्रांतिक कोण (${incline.criticalAngleDeg.toFixed(1)}°) से कम है, इसलिए घर्षण ब्लॉक को रोकता है।`,
          nextStep: 'कोण को क्रांतिक कोण से ऊपर ले जाएं और देखें कि घर्षण सदिश कैसे स्थिर हो जाता है।',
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
          summary: 'तुम्ही गुरुत्वाकर्षणाचा उताराकडील घटक ओळखला, पण विरुद्ध घर्षण बल वगळले.',
          correction: `गुरुत्वाकर्षण ${incline.parallelN.toFixed(1)} N बल लावते आणि घर्षण ${incline.frictionN.toFixed(1)} N ने विरोध करते.`,
          nextStep: 'μₖ बदलून केशरी बाण आणि निळसर-हिरवा घर्षण बाण यांची तुलना करा.',
        },
        hi: {
          verdict: 'partial' as Verdict,
          summary: 'आपने ढलान की ओर गुरुत्व घटक पकड़ा, पर विपरीत घर्षण बल छोड़ दिया।',
          correction: `ढलान के साथ गुरुत्व ${incline.parallelN.toFixed(1)} N बल लगाता है, जबकि घर्षण ${incline.frictionN.toFixed(1)} N से विरोध करता है।`,
          nextStep: 'μₖ बदलकर नारंगी तीर और नीले-हरे घर्षण तीर की तुलना करें।',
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
        summary: 'गैरसमज: ठोकळ्याचे वस्तुमान वाढवले की तो नेहमी वेगाने घसरतो असे नसते.',
        correction: `mg sin θ आणि μₖ mg cos θ दोन्ही वस्तुमानावर अवलंबून असल्याने प्रवेग ${incline.accelMs2.toFixed(2)} m/s² च राहतो.`,
        nextStep: 'कोन आणि μₖ स्थिर ठेवून वस्तुमान स्लायडर 1 kg वरून 8 kg पर्यंत सरकवून तपासा.',
      },
      hi: {
        verdict: 'misconception' as Verdict,
        summary: 'सामान्य भ्रम: ब्लॉक का द्रव्यमान बढ़ाने से वह अपने आप तेज़ नहीं फिसलता।',
        correction: `mg sin θ और μₖ mg cos θ दोनों द्रव्यमान के साथ बढ़ते हैं, इसलिए त्वरण ${incline.accelMs2.toFixed(2)} m/s² ही रहता है।`,
        nextStep: 'कोण और μₖ स्थिर रखकर द्रव्यमान स्लाइडर को 1 kg से 8 kg तक खींचकर जांचें।',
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
          summary: `अचूक: दोलनकाळ दोरीची लांबी आणि गुरुत्वाकर्षणावर (T ≈ ${pendulum.periodS.toFixed(2)} s) अवलंबून असतो, वस्तुमानावर नाही.`,
          correction: `सर्वात खालच्या बिंदूवर वेग सर्वाधिक (${pendulum.maxSpeedMs.toFixed(2)} m/s) असतो.`,
          nextStep: 'दोरीची लांबी दुप्पट करा आणि दोलनकाळ सुमारे 1.41 पटीने वाढतो का ते पहा.',
        },
        hi: {
          verdict: 'demonstrated' as Verdict,
          summary: `सही: आवर्तकाल डोरी की लंबाई और गुरुत्व (T ≈ ${pendulum.periodS.toFixed(2)} s) पर निर्भर करता है, द्रव्यमान पर नहीं।`,
          correction: `सबसे निचले बिंदु पर चाल अधिकतम (${pendulum.maxSpeedMs.toFixed(2)} m/s) होती है।`,
          nextStep: 'डोरी की लंबाई दोगुनी करें और देखें कि आवर्तकाल लगभग 1.41× हो जाता है।',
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
          summary: 'लांबी वाढल्याने दोलनकाळ वाढतो हे बरोबर, पण ताण सर्वात खालच्या बिंदूवर सर्वाधिक असतो.',
          correction: `तळाशी ताण बलाला वजन आणि केंद्रगामी बल (${pendulum.maxTensionN.toFixed(1)} N) दोन्ही सांभाळावे लागतात.`,
          nextStep: 'गोलक मध्यरेषा ओलांडताना निळसर-हिरवा ताण बाण कसा लांब होतो ते पहा.',
        },
        hi: {
          verdict: 'partial' as Verdict,
          summary: 'लंबाई बढ़ने से आवर्तकाल बढ़ता है, पर डोरी का तनाव सबसे नीचे अधिकतम होता है।',
          correction: `सबसे नीचे तनाव को भार और अभिकेंद्रीय बल (${pendulum.maxTensionN.toFixed(1)} N) दोनों संभालने पड़ते हैं।`,
          nextStep: 'जब बॉब बीच से गुज़रे तब नीले-हरे तनाव सदिश की लंबाई देखें।',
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
        summary: 'गैरसमज: जड गोलक लावल्याने दोलन लवकर पूर्ण होत नाही.',
        correction: `गुरुत्व सर्व वस्तुमानांना समान प्रवेग देते, म्हणून दोलनकाळ ${pendulum.periodS.toFixed(2)} s च राहतो.`,
        nextStep: 'वस्तुमान 0.5 kg वरून 5 kg करा आणि दोलनकाळाची संख्या बदलत नाही याची खात्री करा.',
      },
      hi: {
        verdict: 'misconception' as Verdict,
        summary: 'सामान्य भ्रम: भारी बॉब लगाने से पेंडुलम तेज़ी से नहीं झूलता।',
        correction: `गुरुत्व सभी द्रव्यमानों को समान त्वरण देता है, इसलिए आवर्तकाल ${pendulum.periodS.toFixed(2)} s ही रहता है।`,
        nextStep: 'द्रव्यमान 0.5 kg से 5 kg बदलें और देखें कि आवर्तकाल नहीं बदलता।',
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
            ? `अचूक: ओहमच्या नियमानुसार (I = V / R), रोध दुप्पट केल्यास विद्युत प्रवाह आणि शक्ती निम्मी होते (सध्या ${currentVal.toFixed(2)} A आणि ${powerVal.toFixed(2)} W), म्हणून बल्ब मंद होतो.`
            : `अचूक: ओहमच्या नियमानुसार (I = V / R), बंद परिपथात रोध दुप्पट केल्यास प्रवाह आणि शक्ती निम्मी होते; सध्या स्विच उघडा असल्याने ${currentVal.toFixed(2)} A आणि ${powerVal.toFixed(2)} W आहे.`,
          correction: c.bulbOn
            ? 'श्रेणी परिपथात बॅटरी, रोधक आणि बल्बमधून सारखाच विद्युत प्रवाह वाहतो—प्रभार संपवला जात नाही.'
            : 'स्विच उघडा असल्याने परिपथ तुटलेला आहे आणि बल्ब बंद आहे; स्विच बंद केल्यावर संपूर्ण लूपमध्ये एकसमान प्रवाह सुरू होतो.',
          nextStep: c.bulbOn
            ? 'रोध स्लायडर 9 Ω वरून 18 Ω करा आणि विद्युत प्रवाह व शक्ती निम्मी होते का ते तपासा.'
            : 'आधी परिपथ स्विच बंद करा, मग रोध 9 Ω वरून 18 Ω करून प्रवाह व बल्बचा प्रकाश निम्मा होताना पहा.',
        },
        hi: {
          verdict: 'demonstrated' as Verdict,
          summary: c.bulbOn
            ? `सही: ओम के नियम (I = V / R) से प्रतिरोध दोगुना करने पर धारा और शक्ति आधी हो जाती है (अभी ${currentVal.toFixed(2)} A और ${powerVal.toFixed(2)} W), इसलिए बल्ब धीमा हो जाता है।`
            : `सही: ओम के नियम (I = V / R) से बंद परिपथ में प्रतिरोध दोगुना करने पर धारा और शक्ति आधी हो जाती है; अभी स्विच खुला है, इसलिए ${currentVal.toFixed(2)} A और ${powerVal.toFixed(2)} W है।`,
          correction: c.bulbOn
            ? 'श्रेणी परिपथ में बैटरी, प्रतिरोधक और बल्ब सभी से एक ही धारा बहती है—आवेश खर्च नहीं होता।'
            : 'स्विच खुला होने से परिपथ टूटा हुआ है और बल्ब बंद है; स्विच बंद करते ही पूरे लूप में समान धारा बहने लगती है।',
          nextStep: c.bulbOn
            ? 'प्रतिरोध स्लाइडर को 9 Ω से 18 Ω करें और जांचें कि धारा तथा शक्ति आधी हो जाती है।'
            : 'पहले परिपथ स्विच बंद करें, फिर प्रतिरोध 9 Ω से 18 Ω करके धारा और बल्ब की चमक आधी होते देखें।',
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
          summary: 'रोध वाढल्याने प्रवाह कमी होतो हे बरोबर, पण रोधक किंवा बल्ब विद्युत प्रवाह वापरून संपवत नाहीत.',
          correction: c.bulbOn
            ? `सध्या संपूर्ण श्रेणी लूपमध्ये ${currentVal.toFixed(2)} A प्रवाह एकसमान वाहतो आणि ${powerVal.toFixed(2)} W ऊर्जा उष्णता व प्रकाशात रूपांतरित होते.`
            : `स्विच उघडा असल्याने सध्या प्रवाह ${currentVal.toFixed(2)} A आणि शक्ती ${powerVal.toFixed(2)} W आहे; स्विच बंद केल्यावर प्रवाह सर्वत्र सारखाच परत बॅटरीकडे जातो—ऊर्जा वापरली जाते, प्रभार नाही.`,
          nextStep: c.bulbOn
            ? 'बल्बच्या आधी आणि नंतरचे निळे ठिपके पहा—त्यांचा वेग आणि अंतर दोन्ही बाजूंना सारखेच राहते.'
            : 'परिपथ स्विच बंद करा आणि बल्बच्या दोन्ही बाजूंना निळे ठिपके एकाच वेगाने फिरताना पहा.',
        },
        hi: {
          verdict: 'partial' as Verdict,
          summary: 'प्रतिरोध बढ़ने से धारा कम होती है, यह सही है, लेकिन प्रतिरोधक या बल्ब धारा को खर्च करके खत्म नहीं करते।',
          correction: c.bulbOn
            ? `अभी पूरे श्रेणी लूप में ${currentVal.toFixed(2)} A धारा एक समान बह रही है और ${powerVal.toFixed(2)} W ऊर्जा ऊष्मा व प्रकाश में बदल रही है।`
            : `स्विच खुला होने के कारण अभी धारा ${currentVal.toFixed(2)} A और शक्ति ${powerVal.toFixed(2)} W है; बंद करने पर वही धारा बैटरी में लौटती है—ऊर्जा बदलती है, आवेश नहीं।`,
          nextStep: c.bulbOn
            ? 'बल्ब के पहले और बाद के नीले बिंदुओं को देखें—दोनों तरफ़ उनकी गति और दूरी एक जैसी रहती है।'
            : 'परिपथ स्विच बंद करें और देखें कि बल्ब के दोनों ओर नीले बिंदु एक ही गति से चलते हैं।',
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
        summary: 'गैरसमज: बॅटरी व्होल्टेज V स्थिर ठेवते, कायम सारखाच विद्युत प्रवाह I पाठवत नाही.',
        correction: c.bulbOn
          ? `विद्युत प्रवाह एकूण रोधावर (I = V / R) अवलंबून असतो (सध्या ${currentVal.toFixed(2)} A आणि ${powerVal.toFixed(2)} W); R दुप्पट केल्यास प्रवाह आणि शक्ती निम्मी होते.`
          : `स्विच उघडा असल्याने बॅटरीचे व्होल्टेज असूनही प्रवाह ${currentVal.toFixed(2)} A आणि शक्ती ${powerVal.toFixed(2)} W आहे; स्विच बंद केल्यावर I = V / R नुसार प्रवाह ठरतो.`,
        nextStep: c.bulbOn
          ? 'व्होल्टेज स्थिर ठेवून रोध 9 Ω वरून 36 Ω करा आणि प्रवाह एक-चतुर्थांश होतो का ते पहा.'
          : 'स्विच बंद करा, व्होल्टेज स्थिर ठेवा आणि रोध वाढवून I = V / R नुसार प्रवाह कमी होताना पहा.',
      },
      hi: {
        verdict: 'misconception' as Verdict,
        summary: 'सामान्य भ्रम: बैटरी वोल्टेज V स्थिर रखती है, हमेशा एक ही धारा I नहीं भेजती।',
        correction: c.bulbOn
          ? `धारा कुल प्रतिरोध पर I = V / R के अनुसार निर्भर करती है (अभी ${currentVal.toFixed(2)} A और ${powerVal.toFixed(2)} W); R दोगुना करने से धारा और शक्ति आधी हो जाती है।`
          : `स्विच खुला होने से बैटरी में वोल्टेज रहते हुए भी धारा ${currentVal.toFixed(2)} A और शक्ति ${powerVal.toFixed(2)} W है; स्विच बंद करने पर I = V / R धारा तय करता है।`,
        nextStep: c.bulbOn
          ? 'वोल्टेज स्थिर रखकर प्रतिरोध 9 Ω से 36 Ω तक ले जाएं और धारा को एक-चौथाई होते देखें।'
          : 'स्विच बंद करें, वोल्टेज स्थिर रखें और प्रतिरोध बढ़ाकर देखें कि I = V / R से धारा कैसे घटती है।',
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
        summary: `अचूक: क्षितिजसमांतर वेग ${projectile.vx0Ms.toFixed(1)} m/s स्थिर राहतो आणि गुरुत्व फक्त उभ्या वेगावर परिणाम करते.`,
        correction: `उड्डाण काळ ${projectile.timeOfFlightS.toFixed(2)} s, कमाल उंची ${projectile.maxHeightM.toFixed(1)} m आणि पल्ला ${projectile.rangeM.toFixed(1)} m आहे.`,
        nextStep: 'उंची 0 m ठेवून 30° आणि 60° कोनांचा पल्ला तुलना करून पहा.',
      },
      hi: {
        verdict: 'demonstrated' as Verdict,
        summary: `सही: क्षैतिज वेग ${projectile.vx0Ms.toFixed(1)} m/s स्थिर रहता है, जबकि गुरुत्व केवल ऊर्ध्वाधर वेग बदलता है।`,
        correction: `उड़ान समय ${projectile.timeOfFlightS.toFixed(2)} s, अधिकतम ऊंचाई ${projectile.maxHeightM.toFixed(1)} m और परास ${projectile.rangeM.toFixed(1)} m है।`,
        nextStep: 'ऊंचाई 0 m रखकर 30° और 60° प्रक्षेपण कोणों की परास की तुलना करें।',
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
        summary: 'सर्वोच्च बिंदूवर उभा वेग शून्य होतो, पण क्षितिजसमांतर वेग सुरूच राहतो.',
        correction: `शिखरावर vᵧ = 0 असतो, परंतु vₓ = ${projectile.vx0Ms.toFixed(1)} m/s आणि गुरुत्वाकर्षण खाली ओढत राहते.`,
        nextStep: 'बल बाण सुरू करा आणि संपूर्ण कंसात vₓ ची लांबी सारखी कशी राहते ते पहा.',
      },
      hi: {
        verdict: 'partial' as Verdict,
        summary: 'शीर्ष बिंदु पर ऊर्ध्वाधर वेग शून्य होता है, पर क्षैतिज गति जारी रहती है।',
        correction: `शीर्ष पर vᵧ = 0 होता है, जबकि vₓ = ${projectile.vx0Ms.toFixed(1)} m/s रहता है और गुरुत्व नीचे खींचता रहता है।`,
        nextStep: 'सदिश दिखाएं चालू करें और देखें कि पूरे पथ पर vₓ की लंबाई एक जैसी रहती है।',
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
      summary: 'गैरसमज: सर्वोच्च बिंदूवर गुरुत्वाकर्षण शून्य किंवा बंद होत नाही.',
      correction: `संपूर्ण ${projectile.timeOfFlightS.toFixed(2)} s उड्डाणात खालील दिशेने 9.81 m/s² प्रवेग सतत कार्य करतो.`,
      nextStep: 'कंसाच्या शिखराजवळ थांबवा आणि खाली जाणारा केशरी गुरुत्व बाण पहा.',
    },
    hi: {
      verdict: 'misconception' as Verdict,
      summary: 'सामान्य भ्रम: प्रक्षेप पथ के शीर्ष पर गुरुत्व समाप्त नहीं होता।',
      correction: `पूरी ${projectile.timeOfFlightS.toFixed(2)} s उड़ान के दौरान 9.81 m/s² नीचे की ओर त्वरण लगातार रहता है।`,
      nextStep: 'शीर्ष बिंदु के पास सिमुलेशन रोकें और नीचे की ओर नारंगी गुरुत्व तीर देखें।',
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
