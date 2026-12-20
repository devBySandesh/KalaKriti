import type { SandboxArchetypeId } from './physics';

export type Lang = 'en' | 'mr' | 'hi';

export const LANG_LABELS: Record<Lang, string> = {
  en: 'English',
  mr: 'Marathi + English',
  hi: 'Hindi + English',
};

export type ParamHintKey =
  | 'angle'
  | 'mass'
  | 'friction'
  | 'length'
  | 'speed'
  | 'height'
  | 'gravity'
  | 'resistance';

export const PARAM_LOCAL_HINTS: Record<Lang, Partial<Record<ParamHintKey, string>>> = {
  en: {},
  mr: {
    angle: 'कोन',
    mass: 'वस्तुमान',
    friction: 'घर्षण',
    length: 'लांबी',
    speed: 'वेग',
    height: 'उंची',
    gravity: 'गुरुत्व',
    resistance: 'रोध',
  },
  hi: {
    angle: 'कोण',
    mass: 'द्रव्यमान',
    friction: 'घर्षण',
    length: 'लंबाई',
    speed: 'वेग',
    height: 'ऊंचाई',
    gravity: 'गुरुत्व',
    resistance: 'प्रतिरोध',
  },
};

export interface CopyBundle {
  kicker: string;
  heroTitleStart: string;
  heroTitleAccent: string;
  heroTitleEnd: string;
  heroSub: string;
  heroGapLead: string;
  heroGapBody: string;
  heroMeta: string;
  heroCta: string;
  heroSecondaryCta: string;
  loopItems: Array<{ num: string; title: string; desc: string }>;
  sandboxKicker: string;
  sandboxTitle: string;
  sandboxSub: string;
  sketchModeLabel: string;
  vectorsLabel: string;
  playLabel: string;
  pauseLabel: string;
  resetLabel: string;
  verifyHint: string;
  offlineBadge: string;
  archetypes: Record<
    SandboxArchetypeId,
    {
      name: string;
      paramsLine: string;
      formula: string;
      checkPrompt: string;
      options: Array<{ id: 'correct' | 'partial' | 'misconception'; text: string }>;
    }
  >;
  pipelineKicker: string;
  pipelineTitle: string;
  pipelineSub: string;
  pipelineNote: string;
  pipelineSteps: Array<{
    step: string;
    title: string;
    body: string;
    tag: string;
    tone: 'paper' | 'copper' | 'vector';
  }>;
  verdictLabels: {
    demonstrated: string;
    partial: string;
    misconception: string;
  };
  resultLead: string;
  resultBody: string;
  compareKicker: string;
  compareTitle: string;
  compareItems: Array<{ name: string; body: string; highlight?: boolean }>;
  archKicker: string;
  archTitle: string;
  ctaTitle: string;
  ctaSub: string;
  ctaPlaceholder: string;
  ctaButton: string;
  ctaSuccess: string;
  ctaError: string;
}

const COPY_EN: CopyBundle = {
  kicker: 'Mechanics sketch-to-simulation lab',
  heroTitleStart: 'Your physics diagram should ',
  heroTitleAccent: 'move',
  heroTitleEnd: ' — and explain itself',
  heroSub:
    'KalaKritii turns a handwritten mechanics sketch into a live, vernacular-first Matter.js physics experiment',
  heroGapLead: 'The gap:',
  heroGapBody:
    'students memorize formulas, never see forces become motion, and nobody checks whether the idea landed',
  heroMeta:
    'No login · English · Marathi + English · Hindi + English · Inclined plane · Pendulum · Projectile motion · Electric circuit',
  heroCta: 'Try live sandbox',
  heroSecondaryCta: 'See how it works',
  loopItems: [
    { num: '01', title: 'Sketch', desc: 'Snap your notebook diagram with labeled angles and values' },
    { num: '02', title: 'Experiment', desc: 'Tune real physics parameters with live force vectors' },
    { num: '03', title: 'Explain', desc: 'Teach it back in your language and surface misconceptions' },
  ],
  sandboxKicker: 'Interactive physics sandbox',
  sandboxTitle: 'From pencil sketch to live physics',
  sandboxSub:
    'Switch between the four MVP physics archetypes. Toggle the notebook overlay to inspect how parsed geometry maps to deterministic Matter.js mechanics, SVG circuits, and unit-tested TypeScript equations.',
  sketchModeLabel: 'Notebook sketch',
  vectorsLabel: 'Force vectors',
  playLabel: 'Play',
  pauseLabel: 'Pause',
  resetLabel: 'Reset',
  verifyHint: 'Parsed values are always editable; missing values stay blank instead of guessed',
  offlineBadge: 'Interactive live physics · Experiment freely',
  archetypes: {
    incline: {
      name: 'Inclined plane',
      paramsLine: 'angle · mass · kinetic friction',
      formula: 'a = g (sin θ − μₖ cos θ)',
      checkPrompt: 'Why does the block accelerate down the ramp when you raise the angle?',
      options: [
        { id: 'correct', text: 'mg sin θ grows larger than kinetic friction μₖ mg cos θ, and mass cancels out.' },
        { id: 'partial', text: 'Gravity pulls it down the slope harder at steeper angles.' },
        { id: 'misconception', text: 'A heavier block always slides down faster than a lighter one.' },
      ],
    },
    pendulum: {
      name: 'Simple pendulum',
      paramsLine: 'length · angle · mass',
      formula: 'T ≈ 2π √(L / g)',
      checkPrompt: 'What controls how long one full swing takes?',
      options: [
        { id: 'correct', text: 'Primarily string length L and gravity g; bob mass cancels out.' },
        { id: 'partial', text: 'String length makes it slower, and tension peaks at the top of the swing.' },
        { id: 'misconception', text: 'Adding more mass makes the pendulum finish each swing faster.' },
      ],
    },
    projectile: {
      name: 'Projectile motion',
      paramsLine: 'velocity · angle · height',
      formula: 'x = v₀ cos θ · t,   y = h + v₀ sin θ · t − ½gt²',
      checkPrompt: 'What happens to velocity and gravity at the highest point of the arc?',
      options: [
        { id: 'correct', text: 'Vertical speed is zero, horizontal speed stays constant, and gravity keeps pulling down.' },
        { id: 'partial', text: 'Total velocity becomes zero for a moment at the top of the path.' },
        { id: 'misconception', text: 'Gravity temporarily turns off at the apex before pulling it back.' },
      ],
    },
    circuit: {
      name: 'Electric circuit',
      paramsLine: 'voltage · resistance · switch',
      formula: 'I = V / R,   P = V × I',
      checkPrompt: 'With the switch closed, what happens to current and bulb brightness when you double the resistance?',
      options: [
        {
          id: 'correct',
          text: 'By I = V / R, current and power both halve so the bulb dims, while the same current flows everywhere in series.',
        },
        {
          id: 'partial',
          text: 'Current drops after passing through the resistor and bulb because they use up some of the current.',
        },
        {
          id: 'misconception',
          text: 'The battery always sends the same current regardless of resistance, so brightness stays unchanged.',
        },
      ],
    },
  },
  pipelineKicker: 'How KalaKritii works',
  pipelineTitle: 'From notebook sketch to real understanding in five steps',
  pipelineSub: 'Snap your diagram, test how forces behave in real time, and explain the idea back in your own words.',
  pipelineNote:
    'No login required · Works in English, Marathi + English, and Hindi + English · Experiment and replay as much as you want',
  pipelineSteps: [
    {
      step: '01 · Snap',
      title: 'Upload your diagram',
      body: 'Take a photo of a handwritten diagram from your notebook and choose English, Marathi + English, or Hindi + English.',
      tag: 'Starts from your own notes',
      tone: 'paper',
    },
    {
      step: '02 · Read',
      title: 'Understand your labels',
      body: 'KalaKritii recognizes the setup, reads your written angles and numbers, and explains it simply in your language.',
      tag: 'Plain-language breakdown',
      tone: 'copper',
    },
    {
      step: '03 · Confirm',
      title: 'Review the values',
      body: 'Check or tweak any number before starting. Anything left unwritten stays blank for you to fill in—never guessed.',
      tag: 'You stay in control',
      tone: 'paper',
    },
    {
      step: '04 · Explore',
      title: 'See the physics move',
      body: 'Make a quick prediction, then press play. Adjust sliders, pause mid-motion, and watch force arrows react instantly.',
      tag: 'Interactive live lab',
      tone: 'vector',
    },
    {
      step: '05 · Reflect',
      title: 'Teach it back',
      body: 'Speak or type a quick explanation in your own words to see what clicked and spot any hidden misconceptions.',
      tag: 'Voice or text check',
      tone: 'copper',
    },
  ],
  verdictLabels: {
    demonstrated: 'Demonstrated',
    partial: 'Partially understood',
    misconception: 'Misconception',
  },
  resultLead: 'What you get',
  resultBody: '→ a clear explanation in your language plus one hands-on change to try next',
  compareKicker: 'Why build this',
  compareTitle: 'Built for learning, not handing over answers',
  compareItems: [
    {
      name: 'Simulators like PhET',
      body: 'Polished built-in demos, but never the student’s own notebook sketch—and no check that the concept actually landed.',
    },
    {
      name: 'Chatbots and photo-solvers',
      body: 'They hand over the final numerical answer in seconds. The student stays passive and the underlying misconception stays hidden.',
    },
    {
      name: 'KalaKritii',
      body: 'Your own sketch → deterministic live physics → teach-back in English, Marathi + English, or Hindi + English. Built so students test their own intuition.',
      highlight: true,
    },
  ],
  archKicker: 'System design and trust',
  archTitle: 'Gemini 4 for intelligence, deterministic code for correctness',
  ctaTitle: 'Bring KalaKritii to your classroom or study group',
  ctaSub: 'No student login required. Leave your email to request the sprint demo kit or pilot updates.',
  ctaPlaceholder: 'teacher@school.edu',
  ctaButton: 'Request demo access',
  ctaSuccess: 'Thanks — we recorded your interest for the next KalaKritii pilot cohort',
  ctaError: 'Enter a valid email address',
};

export const COPY: Record<Lang, CopyBundle> = {
  en: COPY_EN,
  mr: {
    ...COPY_EN,
    playLabel: 'Play करा',
    pauseLabel: 'Pause करा',
    resetLabel: 'Reset करा',
    verifyHint: 'Diagram मधून वाचलेल्या values कधीही edit करता येतात; missing values रिकाम्या राहतात, guess केल्या जात नाहीत.',
    verdictLabels: {
      demonstrated: 'Concept clear आहे',
      partial: 'अर्धं बरोबर समजलं',
      misconception: 'गैरसमज आहे',
    },
    archetypes: {
      incline: {
        ...COPY_EN.archetypes.incline,
        checkPrompt: 'Ramp चा angle वाढवल्यावर block खाली accelerate का होतो?',
        options: [
          {
            id: 'correct',
            text: 'mg sin θ हा kinetic friction μₖ mg cos θ पेक्षा मोठा होतो, आणि mass cancel होतं.',
          },
          {
            id: 'partial',
            text: 'जास्त angle वर gravity block ला खाली जास्त जोरात ओढते.',
          },
          {
            id: 'misconception',
            text: 'जास्त mass असलेला block नेहमी हलक्या block पेक्षा fast खाली घसरतो.',
          },
        ],
      },
      pendulum: {
        ...COPY_EN.archetypes.pendulum,
        checkPrompt: 'Pendulum ला एक full swing पूर्ण करायला किती वेळ (period T) लागतो, ते कशावर depend करतं?',
        options: [
          {
            id: 'correct',
            text: 'मुख्यतः string length L आणि gravity g वर; bob चं mass cancel होतं.',
          },
          {
            id: 'partial',
            text: 'String length वाढली की swing slow होतो, आणि tension सर्वात वरच्या point वर जास्त असतं.',
          },
          {
            id: 'misconception',
            text: 'जास्त mass लावलं तर pendulum प्रत्येक swing जास्त fast पूर्ण करतो.',
          },
        ],
      },
      projectile: {
        ...COPY_EN.archetypes.projectile,
        checkPrompt: 'Arc च्या highest point वर velocity आणि gravity चं काय होतं?',
        options: [
          {
            id: 'correct',
            text: 'Vertical speed zero होते, horizontal speed constant राहते, आणि gravity खाली ओढतच राहते.',
          },
          {
            id: 'partial',
            text: 'Top point वर एक क्षणभर total velocity zero होते.',
          },
          {
            id: 'misconception',
            text: 'Highest point वर gravity थोड्या वेळासाठी बंद होते आणि मग परत खाली ओढते.',
          },
        ],
      },
      circuit: {
        ...COPY_EN.archetypes.circuit,
        checkPrompt: 'Switch closed असताना resistance double केलं, तर current आणि bulb च्या brightness वर काय फरक पडतो?',
        options: [
          {
            id: 'correct',
            text: 'I = V / R नुसार current आणि power दोन्ही निम्मे होतात म्हणून bulb dim होतो, आणि series loop मध्ये सगळीकडे same current वाहतो.',
          },
          {
            id: 'partial',
            text: 'Resistor आणि bulb थोडा current वापरून टाकतात, म्हणून त्यांच्यानंतर current कमी होतो.',
          },
          {
            id: 'misconception',
            text: 'Resistance कितीही असलं तरी battery नेहमी same current देते, म्हणून brightness बदलत नाही.',
          },
        ],
      },
    },
  },
  hi: {
    ...COPY_EN,
    playLabel: 'Play करें',
    pauseLabel: 'Pause करें',
    resetLabel: 'Reset करें',
    verifyHint: 'Diagram से पढ़ी गई values आप कभी भी edit कर सकते हैं; missing values खाली रहती हैं, guess नहीं की जातीं।',
    verdictLabels: {
      demonstrated: 'Concept clear है',
      partial: 'आधा सही समझा',
      misconception: 'गलतफहमी है',
    },
    archetypes: {
      incline: {
        ...COPY_EN.archetypes.incline,
        checkPrompt: 'Ramp का angle बढ़ाने पर block नीचे accelerate क्यों होता है?',
        options: [
          {
            id: 'correct',
            text: 'mg sin θ, kinetic friction μₖ mg cos θ से बड़ा हो जाता है, और mass cancel हो जाता है।',
          },
          {
            id: 'partial',
            text: 'ज़्यादा angle पर gravity block को नीचे ज़्यादा ज़ोर से खींचती है।',
          },
          {
            id: 'misconception',
            text: 'भारी block हमेशा हल्के block से ज़्यादा fast नीचे फिसलता है।',
          },
        ],
      },
      pendulum: {
        ...COPY_EN.archetypes.pendulum,
        checkPrompt: 'Pendulum को एक full swing पूरा करने में कितना समय (period T) लगता है, यह किस पर depend करता है?',
        options: [
          {
            id: 'correct',
            text: 'मुख्य रूप से string length L और gravity g पर; bob का mass cancel हो जाता है।',
          },
          {
            id: 'partial',
            text: 'String length बढ़ने से swing slow होता है, और tension सबसे ऊपरी point पर सबसे ज़्यादा होता है।',
          },
          {
            id: 'misconception',
            text: 'ज़्यादा mass लगाने से pendulum हर swing ज़्यादा fast पूरा करता है।',
          },
        ],
      },
      projectile: {
        ...COPY_EN.archetypes.projectile,
        checkPrompt: 'Arc के highest point पर velocity और gravity के साथ क्या होता है?',
        options: [
          {
            id: 'correct',
            text: 'Vertical speed zero हो जाती है, horizontal speed constant रहती है, और gravity नीचे खींचती रहती है।',
          },
          {
            id: 'partial',
            text: 'Top point पर पल भर के लिए total velocity zero हो जाती है।',
          },
          {
            id: 'misconception',
            text: 'Highest point पर gravity थोड़ी देर के लिए बंद हो जाती है और फिर वापस खींचती है।',
          },
        ],
      },
      circuit: {
        ...COPY_EN.archetypes.circuit,
        checkPrompt: 'Switch closed होने पर अगर resistance double कर दें, तो current और bulb की brightness पर क्या असर पड़ता है?',
        options: [
          {
            id: 'correct',
            text: 'I = V / R के हिसाब से current और power दोनों आधे हो जाते हैं इसलिए bulb dim हो जाता है, और series loop में हर जगह same current बहता है।',
          },
          {
            id: 'partial',
            text: 'Resistor और bulb थोड़ा current खर्च कर देते हैं, इसलिए उनके बाद current कम हो जाता है।',
          },
          {
            id: 'misconception',
            text: 'Resistance चाहे जितना हो, battery हमेशा same current भेजती है, इसलिए brightness नहीं बदलती।',
          },
        ],
      },
    },
  },
};

export interface VerifyLocaleCopy {
  stepKicker: string;
  heading: string;
  uploadDifferent: string;
  ambiguousTitle: string;
  unsupportedTitle: string;
  unsupportedFallback: string;
  chooseAnother: string;
  geminiReadingPrefix: string;
  confidenceLabel: string;
  paramCol: string;
  valueCol: string;
  sourceCol: string;
  diagramTypeRow: string;
  archetypeLabels: Record<'inclined_plane' | 'simple_pendulum' | 'projectile' | 'electric_circuit', string>;
  parallelArchetypeLabel: string;
  provenance: {
    readFromDiagram: string;
    editedByStudent: string;
    enteredByStudent: string;
    missingEnterValue: string;
    missingSelectState: string;
    unclearConfirm: string;
  };
  placeholderNotWritten: string;
  placeholderOptionalUnknown: string;
  footerReady: string;
  footerBlocked: string;
  confirmButton: string;
  assumedFrictionlessLabel: string;
  assumedUnitMassLabel: string;
  assumedGroundLevelLabel: string;
  assumeFrictionlessCheckbox: string;
  assumeUnitMassCheckbox: string;
  assumeGroundLevelCheckbox: string;
  indicatorBulbUnknownSource: string;
  studentEnteredBulbSource: string;
  voltageLabel: string;
  resistanceLabel: string;
  branchResistanceLabel: (n: number) => string;
  bulbBranchLabel: (n: number) => string;
  switchLabel: string;
  switchOpen: string;
  switchClosed: string;
  invalidAngle: string;
  invalidMass: string;
  invalidFriction: string;
  invalidLength: string;
  invalidVelocity: string;
  invalidHeight: string;
  invalidVoltage: string;
  invalidResistance: string;
  invalidSwitch: string;
}

const SUB = ['₁', '₂', '₃', '₄', '₅'];
const branchR = (n: number): string => `R${SUB[n - 1] ?? n}`;

const SHARED_VERIFY_ENGLISH = {
  confidenceLabel: 'Confidence',
  paramCol: 'Parameter',
  valueCol: 'Value',
  sourceCol: 'Source',
  diagramTypeRow: 'Diagram type',
  archetypeLabels: {
    inclined_plane: 'Inclined plane',
    simple_pendulum: 'Simple pendulum',
    projectile: 'Projectile motion',
    electric_circuit: 'Electric circuit (series)',
  },
  parallelArchetypeLabel: 'Electric circuit (parallel)',
  voltageLabel: 'Battery voltage (V)',
  resistanceLabel: 'Total resistance (R)',
  branchResistanceLabel: (n: number) => `Branch ${n} resistance (${branchR(n)})`,
  bulbBranchLabel: (n: number) => `Branch ${n} bulb (${branchR(n)}, optional)`,
  switchLabel: 'Switch state',
  switchOpen: 'Open',
  switchClosed: 'Closed',
} as const;

export const VERIFY_COPY: Record<Lang, VerifyLocaleCopy> = {
  en: {
    ...SHARED_VERIFY_ENGLISH,
    stepKicker: 'Step 2 of 5 · Verify Extracted Values',
    heading: 'Confirm what Gemini read from your diagram',
    uploadDifferent: 'Upload a different image',
    ambiguousTitle: 'Diagram looks ambiguous',
    unsupportedTitle: 'Diagram type not supported in this MVP',
    unsupportedFallback:
      'KalaKritii currently supports inclined plane, simple pendulum, projectile motion, and series or parallel electric circuits (up to 5 branches). Circuits with 6+ branches, mixed series-parallel circuits, and other components are not supported yet.',
    chooseAnother: 'Choose another image',
    geminiReadingPrefix: 'Gemini reading',
    provenance: {
      readFromDiagram: 'Read from diagram',
      editedByStudent: 'Edited by student',
      enteredByStudent: 'Entered by student',
      missingEnterValue: 'Missing — enter value',
      missingSelectState: 'Missing, select state',
      unclearConfirm: 'Unclear — please confirm',
    },
    placeholderNotWritten: 'Not written',
    placeholderOptionalUnknown: 'Unknown (optional)',
    footerReady: 'All required values confirmed. You can tweak sliders and replay freely once the simulation opens.',
    footerBlocked: 'Confirm every highlighted value before opening the simulation.',
    confirmButton: 'Confirm & Open Simulation',
    assumedFrictionlessLabel: 'Assumed frictionless by student',
    assumedUnitMassLabel: 'Assumed unit mass by student',
    assumedGroundLevelLabel: 'Assumed ground level by student',
    assumeFrictionlessCheckbox: 'Assume frictionless (μ = 0)',
    assumeUnitMassCheckbox: 'Assume unit mass (m = 1 kg)',
    assumeGroundLevelCheckbox: 'Assume ground level (h = 0)',
    indicatorBulbUnknownSource: 'Indicator bulb — resistance unknown (optional)',
    studentEnteredBulbSource: 'Entered / assumed by student',
    invalidAngle: 'Needs valid angle (1–89°)',
    invalidMass: 'Needs valid mass (0.1–500 kg)',
    invalidFriction: 'Needs valid friction (0–2)',
    invalidLength: 'Needs length (0.2–50 m)',
    invalidVelocity: 'Needs speed (1–200 m/s)',
    invalidHeight: 'Needs valid height (0–200 m)',
    invalidVoltage: 'Needs voltage (> 0–24 V)',
    invalidResistance: 'Needs resistance (0.1–1000 Ω)',
    invalidSwitch: 'Select Open or Closed',
  },
  mr: {
    ...SHARED_VERIFY_ENGLISH,
    stepKicker: 'Step 2 of 5 · Values check करा',
    heading: 'Values check करा, मग Confirm दाबा',
    uploadDifferent: 'दुसरा photo upload करा',
    ambiguousTitle: 'Diagram नीट clear दिसत नाही',
    unsupportedTitle: 'हा diagram type सध्या supported नाही',
    unsupportedFallback:
      'KalaKritii मध्ये सध्या Inclined plane, Simple pendulum, Projectile motion आणि Series किंवा Parallel electric circuit (5 branches पर्यंत) supported आहेत. 6+ branches, mixed series-parallel circuits आणि इतर components सध्या supported नाहीत.',
    chooseAnother: 'दुसरा photo निवडा',
    geminiReadingPrefix: 'Gemini reading',
    provenance: {
      readFromDiagram: 'Diagram मधून वाचलं',
      editedByStudent: 'तुम्ही edit केलं',
      enteredByStudent: 'तुम्ही टाकलं',
      missingEnterValue: 'Missing — value टाका',
      missingSelectState: 'Missing — state निवडा',
      unclearConfirm: 'Clear नाही — check करा',
    },
    placeholderNotWritten: 'लिहिलेलं नाही',
    placeholderOptionalUnknown: 'Unknown (optional)',
    footerReady:
      'सगळ्या required values confirm झाल्या आहेत. Simulation सुरू झाल्यावर sliders बदलून हवं तसं try करता येईल.',
    footerBlocked: 'Simulation उघडण्याआधी highlight केलेल्या सगळ्या values check करून भरा.',
    confirmButton: 'Confirm करा आणि Simulation उघडा',
    assumedFrictionlessLabel: 'Frictionless (μ = 0) मानलं',
    assumedUnitMassLabel: 'Unit mass (m = 1 kg) मानलं',
    assumedGroundLevelLabel: 'Ground level (h = 0) मानलं',
    assumeFrictionlessCheckbox: 'Frictionless माना (μ = 0)',
    assumeUnitMassCheckbox: 'Unit mass माना (m = 1 kg)',
    assumeGroundLevelCheckbox: 'Ground level माना (h = 0)',
    indicatorBulbUnknownSource: 'Indicator bulb — resistance unknown (optional)',
    studentEnteredBulbSource: 'तुम्ही टाकलेली / मानलेली value',
    invalidAngle: 'Valid angle टाका (1–89°)',
    invalidMass: 'Valid mass टाका (0.1–500 kg)',
    invalidFriction: 'Valid friction टाका (0–2)',
    invalidLength: 'Valid length टाका (0.2–50 m)',
    invalidVelocity: 'Valid speed टाका (1–200 m/s)',
    invalidHeight: 'Valid height टाका (0–200 m)',
    invalidVoltage: 'Valid voltage टाका (> 0–24 V)',
    invalidResistance: 'Valid resistance टाका (0.1–1000 Ω)',
    invalidSwitch: 'Open किंवा Closed निवडा',
  },
  hi: {
    ...SHARED_VERIFY_ENGLISH,
    stepKicker: 'Step 2 of 5 · Values check करें',
    heading: 'Values check करें, फिर Confirm दबाएं',
    uploadDifferent: 'दूसरी photo upload करें',
    ambiguousTitle: 'Diagram साफ नहीं दिख रहा',
    unsupportedTitle: 'यह diagram type अभी supported नहीं है',
    unsupportedFallback:
      'KalaKritii अभी Inclined plane, Simple pendulum, Projectile motion और Series या Parallel electric circuit (5 branches तक) support करता है। 6+ branches, mixed series-parallel circuits और बाकी components अभी supported नहीं हैं।',
    chooseAnother: 'दूसरी photo चुनें',
    geminiReadingPrefix: 'Gemini reading',
    provenance: {
      readFromDiagram: 'Diagram से पढ़ा गया',
      editedByStudent: 'आपने edit किया',
      enteredByStudent: 'आपने भरा',
      missingEnterValue: 'Missing — value डालें',
      missingSelectState: 'Missing — state चुनें',
      unclearConfirm: 'Clear नहीं है — check करें',
    },
    placeholderNotWritten: 'लिखा नहीं है',
    placeholderOptionalUnknown: 'Unknown (optional)',
    footerReady:
      'सारी required values confirm हो गई हैं। Simulation खुलने के बाद आप sliders बदलकर जितनी बार चाहें try कर सकते हैं।',
    footerBlocked: 'Simulation खोलने से पहले highlight की गई हर value check करके भरें।',
    confirmButton: 'Confirm करें और Simulation खोलें',
    assumedFrictionlessLabel: 'Frictionless (μ = 0) माना गया',
    assumedUnitMassLabel: 'Unit mass (m = 1 kg) माना गया',
    assumedGroundLevelLabel: 'Ground level (h = 0) माना गया',
    assumeFrictionlessCheckbox: 'Frictionless मानें (μ = 0)',
    assumeUnitMassCheckbox: 'Unit mass मानें (m = 1 kg)',
    assumeGroundLevelCheckbox: 'Ground level मानें (h = 0)',
    indicatorBulbUnknownSource: 'Indicator bulb — resistance unknown (optional)',
    studentEnteredBulbSource: 'आपने भरी / मानी हुई value',
    invalidAngle: 'Valid angle डालें (1–89°)',
    invalidMass: 'Valid mass डालें (0.1–500 kg)',
    invalidFriction: 'Valid friction डालें (0–2)',
    invalidLength: 'Valid length डालें (0.2–50 m)',
    invalidVelocity: 'Valid speed डालें (1–200 m/s)',
    invalidHeight: 'Valid height डालें (0–200 m)',
    invalidVoltage: 'Valid voltage डालें (> 0–24 V)',
    invalidResistance: 'Valid resistance डालें (0.1–1000 Ω)',
    invalidSwitch: 'Open या Closed चुनें',
  },
};

export interface CircuitUiLocaleCopy {
  statusPaused: string;
  statusSwitchOpen: string;
  statusCurrentFlowing: string;
  statusPrePlay: string;
  currentLabel: string;
  powerLabel: string;
  bulbStateLabel: string;
  switchStateLabel: string;
  bulbOn: string;
  bulbOff: string;
  switchOpen: string;
  switchClosed: string;
  loopTypeLabel: string;
  loopTypeSeries: string;
  loopTypeParallel: (count: number) => string;
  voltageSliderLabel: string;
  resistanceSliderLabel: string;
  branchSliderLabel: (n: number) => string;
  branchResistancesSummaryLabel: string;
  eqResistanceLabel: string;
  branchCurrentsLabel: string;
  totalCurrentLabel: string;
  circuitSwitchLabel: string;
  switchLockedHint: string;
  teachBackPlaceholder: string;
  parallelTeachBackPlaceholder: string;
  extractFailed: string;
  teachBackFailed: string;
  batteryShortLabel: string;
  resistorShortLabel: string;
  bulbShortLabel: string;
  switchShortLabel: string;
  branchShortLabel: (n: number) => string;
  unknownValue: string;
  statusFlowingUnknownTotals: string;
  optionalBulbInputHint: string;
  optionalBulbApply: string;
  optionalBulbClear: string;
  studentAssumedBulbBadge: (branchNumbers: number[]) => string;
}

const CIRCUIT_UI_COPY_EN: CircuitUiLocaleCopy = {
  statusPaused: 'Paused',
  statusSwitchOpen: 'No current: switch open',
  statusCurrentFlowing: 'Current flowing',
  statusPrePlay: 'Predict & press Play to run',
  currentLabel: 'Current (I = V/R)',
  powerLabel: 'Power (P = V × I)',
  bulbStateLabel: 'Bulb',
  switchStateLabel: 'Switch',
  bulbOn: 'On',
  bulbOff: 'Off',
  switchOpen: 'Open',
  switchClosed: 'Closed',
  loopTypeLabel: 'Loop type',
  loopTypeSeries: 'Series loop',
  loopTypeParallel: (count) => `Parallel (${count} branches)`,
  voltageSliderLabel: 'Battery voltage (V)',
  resistanceSliderLabel: 'Total resistance (R)',
  branchSliderLabel: (n) => `Branch ${n} resistance (${branchR(n)})`,
  branchResistancesSummaryLabel: 'Branch resistances',
  eqResistanceLabel: 'Equivalent R (R_eq)',
  branchCurrentsLabel: 'Branch currents',
  totalCurrentLabel: 'Total current (I)',
  circuitSwitchLabel: 'Circuit switch',
  switchLockedHint: 'Select a prediction and press Play to operate the switch.',
  teachBackPlaceholder:
    'Explain why current needs a closed loop, how I = V/R changes current, and why the same current flows everywhere in series instead of being used up by the bulb...',
  parallelTeachBackPlaceholder:
    'Explain why all branches share the same voltage V, how I_total = I₁ + I₂ + … splits across branches, and why changing one branch resistance does not affect the other branches...',
  extractFailed: 'Could not read the diagram. Please try a clearer image.',
  teachBackFailed: 'Could not evaluate your explanation right now. Please try again.',
  batteryShortLabel: 'Battery',
  resistorShortLabel: 'Resistor',
  bulbShortLabel: 'Bulb',
  switchShortLabel: 'Switch',
  branchShortLabel: (n) => `Branch ${n}`,
  unknownValue: 'Unknown',
  statusFlowingUnknownTotals: 'Current flowing · totals unknown',
  optionalBulbInputHint: 'Optional: enter bulb R to unlock full totals',
  optionalBulbApply: 'Set',
  optionalBulbClear: 'Leave unknown',
  studentAssumedBulbBadge: (nums) =>
    nums.length === 1
      ? `Branch ${nums[0]} bulb R entered/assumed by student`
      : `Branches ${nums.join(', ')} bulb R entered/assumed by student`,
};

export const CIRCUIT_UI_COPY: Record<Lang, CircuitUiLocaleCopy> = {
  en: CIRCUIT_UI_COPY_EN,
  mr: {
    ...CIRCUIT_UI_COPY_EN,
    statusPaused: 'Pause आहे',
    statusSwitchOpen: 'Current नाही: switch open आहे',
    statusCurrentFlowing: 'Current वाहत आहे',
    statusPrePlay: 'Predict करा आणि Play दाबा',
    statusFlowingUnknownTotals: 'Current सुरू · totals unknown',
    switchLockedHint: 'Switch चालवण्यासाठी आधी prediction निवडा आणि Play दाबा.',
    teachBackPlaceholder:
      'Current साठी closed loop का लागतो, I = V/R ने current कसा बदलतो आणि series मध्ये bulb current संपवत नसल्याने सगळीकडे same current का असतो ते सांगा...',
    parallelTeachBackPlaceholder:
      'सगळ्या branches वर same voltage V का असतं, I_total = I₁ + I₂ + … कसा split होतो आणि एका branch चं resistance बदलल्यावर बाकी branches वर फरक का पडत नाही ते सांगा...',
    extractFailed: 'Diagram नीट वाचता आला नाही. कृपया जरा clear photo वापरून पहा.',
    teachBackFailed: 'आत्ता तुमचं explanation check करता आलं नाही. कृपया पुन्हा try करा.',
    optionalBulbInputHint: 'Optional: full totals पाहण्यासाठी bulb चं R टाका',
    optionalBulbApply: 'Set करा',
    optionalBulbClear: 'Unknown ठेवा',
    studentAssumedBulbBadge: (nums) =>
      nums.length === 1
        ? `Branch ${nums[0]} bulb R तुम्ही टाकलं आहे`
        : `Branches ${nums.join(', ')} bulb R तुम्ही टाकलं आहे`,
  },
  hi: {
    ...CIRCUIT_UI_COPY_EN,
    statusPaused: 'Pause है',
    statusSwitchOpen: 'Current नहीं है: switch open है',
    statusCurrentFlowing: 'Current बह रहा है',
    statusPrePlay: 'Predict करें और Play दबाएं',
    statusFlowingUnknownTotals: 'Current चालू · totals unknown',
    switchLockedHint: 'Switch चलाने के लिए पहले prediction चुनें और Play दबाएं।',
    teachBackPlaceholder:
      'समझाएं कि current के लिए closed loop क्यों ज़रूरी है, I = V/R से current कैसे बदलता है, और series में bulb current खत्म नहीं करता इसलिए हर जगह same current क्यों रहता है...',
    parallelTeachBackPlaceholder:
      'समझाएं कि सभी branches पर same voltage V क्यों होता है, I_total = I₁ + I₂ + … कैसे split होता है, और एक branch का resistance बदलने से दूसरी branches पर असर क्यों नहीं पड़ता...',
    extractFailed: 'Diagram साफ पढ़ा नहीं जा सका। कृपया थोड़ा और clear photo try करें।',
    teachBackFailed: 'अभी आपका explanation check नहीं हो सका। कृपया फिर से try करें।',
    optionalBulbInputHint: 'Optional: full totals देखने के लिए bulb का R डालें',
    optionalBulbApply: 'Set करें',
    optionalBulbClear: 'Unknown रखें',
    studentAssumedBulbBadge: (nums) =>
      nums.length === 1
        ? `Branch ${nums[0]} bulb R आपने डाला है`
        : `Branches ${nums.join(', ')} bulb R आपने डाला है`,
  },
};

export interface VoiceTeachBackCopy {
  typeTab: string;
  speakTab: string;
  privacyLine: string;
  startRecording: string;
  stopRecording: string;
  recordingNow: string;
  listeningStatus: string;
  voiceActiveCue: string;
  readyToListenHint: string;
  recordingReadyBadge: string;
  preferTypingLink: string;
  timerHint: string;
  autoStoppedNotice: (submitLabel: string) => string;
  tooShortNotice: string;
  fileTooLargeNotice: string;
  previewLabel: string;
  reRecord: string;
  checkMyExplanation: string;
  checkingExplanation: string;
  unsupportedBrowser: string;
  permissionDenied: string;
  micUnavailable: string;
  tryMicAgain: string;
  typedFallbackHeading: string;
  switchToType: string;
  weHeardLabel: string;
  editTranscriptAndRecheck: string;
  partialClarityBadge: string;
  detectedLanguageLabels: Record<'en' | 'hi' | 'mr' | 'mixed', string>;
  inconclusiveBadge: string;
  inconclusiveTitle: string;
  inconclusiveNoSpeech: string;
  recordAgain: string;
  typeInstead: string;
}

const DETECTED_LANGUAGE_LABELS: Record<'en' | 'hi' | 'mr' | 'mixed', string> = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  mixed: 'Mixed',
};

export const VOICE_TEACH_BACK_COPY: Record<Lang, VoiceTeachBackCopy> = {
  en: {
    typeTab: 'Type',
    speakTab: 'Speak',
    privacyLine:
      'Your voice is sent to Google Gemini to transcribe and check your explanation. KalaKritii does not store your recording.',
    startRecording: 'Start recording',
    stopRecording: 'Stop recording',
    recordingNow: 'Recording…',
    listeningStatus: 'Listening…',
    voiceActiveCue: 'Hearing you',
    readyToListenHint: 'Tap to explain in your own words — waveform reacts live as you speak',
    recordingReadyBadge: 'Recording ready',
    preferTypingLink: 'Prefer typing?',
    timerHint: '3s minimum · 45s auto-stop',
    autoStoppedNotice: (submitLabel) =>
      `Stopped automatically at 45 seconds. Listen to your preview, then click "${submitLabel}".`,
    tooShortNotice: 'Please speak for at least 3 seconds so we can hear your explanation clearly.',
    fileTooLargeNotice:
      'This recording exceeds the 5 MB limit. Please record a shorter explanation or switch to Type.',
    previewLabel: 'Playback preview',
    reRecord: 'Re-record',
    checkMyExplanation: 'Check my explanation',
    checkingExplanation: 'Checking your explanation…',
    unsupportedBrowser:
      'Voice recording is not supported in this browser. You can type your explanation below instead.',
    permissionDenied:
      'Microphone permission was denied. Allow microphone access in your browser settings to speak, or type your explanation below.',
    micUnavailable:
      'Could not access your microphone right now. You can type your explanation below instead.',
    tryMicAgain: 'Try microphone again',
    typedFallbackHeading: 'Type your explanation instead',
    switchToType: 'Switch to Type instead',
    weHeardLabel: 'We heard:',
    editTranscriptAndRecheck: 'Edit transcript and recheck',
    partialClarityBadge: 'Some words may be unclear — edit and recheck if needed',
    detectedLanguageLabels: DETECTED_LANGUAGE_LABELS,
    inconclusiveBadge: 'No score recorded · Not marked wrong',
    inconclusiveTitle: "We couldn't hear your explanation clearly",
    inconclusiveNoSpeech: 'No intelligible speech was detected in this recording.',
    recordAgain: 'Record again',
    typeInstead: 'Type your explanation',
  },
  mr: {
    typeTab: 'Type करा',
    speakTab: 'बोला',
    privacyLine:
      'तुमचा आवाज transcribe करून तुमचं explanation check करण्यासाठी Google Gemini ला पाठवला जातो. KalaKritii तुमची recording save करत नाही.',
    startRecording: 'Record सुरू करा',
    stopRecording: 'Record थांबवा',
    recordingNow: 'Record होत आहे…',
    listeningStatus: 'ऐकत आहे…',
    voiceActiveCue: 'आवाज येतोय',
    readyToListenHint: 'तुमच्या शब्दांत सांगण्यासाठी tap करा — बोलताना waveform live दिसेल',
    recordingReadyBadge: 'Recording तयार आहे',
    preferTypingLink: 'Type करायचंय का?',
    timerHint: 'किमान 3s · 45s ला auto-stop',
    autoStoppedNotice: (submitLabel) =>
      `45 seconds ला recording आपोआप थांबली. Preview ऐका, मग "${submitLabel}" दाबा.`,
    tooShortNotice: 'कृपया किमान 3 seconds तरी बोला म्हणजे तुमचं explanation नीट ऐकू येईल.',
    fileTooLargeNotice:
      'ही recording 5 MB limit पेक्षा मोठी आहे. कृपया जरा short बोला किंवा Type करा.',
    previewLabel: 'Playback preview',
    reRecord: 'पुन्हा record करा',
    checkMyExplanation: 'माझं explanation check करा',
    checkingExplanation: 'तुमचं explanation check करत आहे…',
    unsupportedBrowser:
      'या browser मध्ये voice recording supported नाही. त्याऐवजी तुम्ही खाली type करून सांगू शकता.',
    permissionDenied:
      'Mic permission deny झाली आहे. बोलण्यासाठी browser settings मध्ये mic allow करा, किंवा खाली type करा.',
    micUnavailable:
      'आत्ता mic access होत नाहीये. त्याऐवजी तुम्ही खाली type करून सांगू शकता.',
    tryMicAgain: 'Mic पुन्हा try करा',
    typedFallbackHeading: 'त्याऐवजी खाली type करून सांगा',
    switchToType: 'त्याऐवजी Type करा',
    weHeardLabel: 'आम्हाला ऐकू आलं:',
    editTranscriptAndRecheck: 'Transcript edit करून पुन्हा check करा',
    partialClarityBadge: 'काही शब्द नीट ऐकू आले नाहीत — गरज वाटल्यास edit करून पुन्हा check करा',
    detectedLanguageLabels: DETECTED_LANGUAGE_LABELS,
    inconclusiveBadge: 'Score नाही · चुकीचं मानलेलं नाही',
    inconclusiveTitle: 'तुमचं explanation नीट ऐकू आलं नाही',
    inconclusiveNoSpeech: 'या recording मध्ये clear आवाज ऐकू आला नाही.',
    recordAgain: 'पुन्हा record करा',
    typeInstead: 'Explanation type करा',
  },
  hi: {
    typeTab: 'Type करें',
    speakTab: 'बोलें',
    privacyLine:
      'आपकी आवाज़ transcribe करके आपका explanation check करने के लिए Google Gemini को भेजी जाती है। KalaKritii आपकी recording save नहीं करता।',
    startRecording: 'Record शुरू करें',
    stopRecording: 'Record रोकें',
    recordingNow: 'Record हो रहा है…',
    listeningStatus: 'सुन रहे हैं…',
    voiceActiveCue: 'आवाज़ आ रही है',
    readyToListenHint: 'अपने शब्दों में समझाने के लिए tap करें — बोलते समय waveform live चलेगा',
    recordingReadyBadge: 'Recording तैयार है',
    preferTypingLink: 'Type करना चाहते हैं?',
    timerHint: 'कम से कम 3s · 45s पर auto-stop',
    autoStoppedNotice: (submitLabel) =>
      `45 seconds पर recording अपने-आप रुक गई। Preview सुनें, फिर "${submitLabel}" दबाएं।`,
    tooShortNotice: 'कृपया कम से कम 3 seconds बोलें ताकि आपका explanation साफ सुन सकें।',
    fileTooLargeNotice:
      'यह recording 5 MB limit से बड़ी है। कृपया थोड़ा short बोलें या Type करें।',
    previewLabel: 'Playback preview',
    reRecord: 'फिर से record करें',
    checkMyExplanation: 'मेरा explanation check करें',
    checkingExplanation: 'आपका explanation check हो रहा है…',
    unsupportedBrowser:
      'इस browser में voice recording supported नहीं है। इसके बजाय आप नीचे type करके समझा सकते हैं।',
    permissionDenied:
      'Mic permission deny हो गई है। बोलने के लिए browser settings में mic allow करें, या नीचे type करें।',
    micUnavailable:
      'अभी mic access नहीं हो पा रहा। इसके बजाय आप नीचे type करके समझा सकते हैं।',
    tryMicAgain: 'Mic फिर से try करें',
    typedFallbackHeading: 'इसके बजाय नीचे type करके समझाएं',
    switchToType: 'इसके बजाय Type करें',
    weHeardLabel: 'हमने सुना:',
    editTranscriptAndRecheck: 'Transcript edit करके फिर से check करें',
    partialClarityBadge: 'कुछ शब्द साफ नहीं सुने गए — ज़रूरत हो तो edit करके फिर से check करें',
    detectedLanguageLabels: DETECTED_LANGUAGE_LABELS,
    inconclusiveBadge: 'Score नहीं · गलत नहीं माना गया',
    inconclusiveTitle: 'आपका explanation साफ सुनाई नहीं दिया',
    inconclusiveNoSpeech: 'इस recording में साफ आवाज़ नहीं मिली।',
    recordAgain: 'फिर से record करें',
    typeInstead: 'Explanation type करें',
  },
};

export interface WorkspaceLocaleCopy {
  backToOverview: string;
  modeLabel: string;
  step1Badge: string;
  step1Heading: string;
  step1Sub: string;
  languageSelectorLabel: string;
  uploadPhotoButton: string;
  readingDiagramButton: string;
  captureCameraButton: string;
  privacyNote: string;
  sessionKicker: string;
  sessionSteps: Array<{ lead: string; body: string }>;
  samplesHeading: string;
  samplesSub: string;
  analyzeSampleCta: string;
  decodeImageError: string;
  readImageError: string;
  readAudioError: string;
  loadSampleError: string;
  step3Heading: string;
  tryAnotherDiagram: string;
  assumedFrictionZeroBadge: string;
  assumedMassOneBadge: string;
  assumedHeightZeroBadge: string;
  teachItBackButton: string;
  liveParamsTitle: string;
  liveParamsHint: string;
  readyToCheckTitle: string;
  readyToCheckBodyPrefix: string;
  readyToCheckBodySuffix: string;
  step4Heading: string;
  step4Sub: string;
  yourExplanationLabel: string;
  inclineTeachBackPlaceholder: string;
  pendulumTeachBackPlaceholder: string;
  projectileTeachBackPlaceholder: string;
  backToSimulation: string;
  submitExplanation: string;
  checkingUnderstanding: string;
  shortExplanationError: string;
  genericGradeError: string;
  genericSubmitError: string;
  rubricCoverageTitle: string;
  principlesCountLabel: (count: number) => string;
  gotRightBadge: string;
  gotRightFallback: string;
  misconceptionBadge: string;
  noMisconceptionFallback: string;
  feedbackLabel: string;
  principlesDemonstratedLabel: string;
  principlesConsideredLabel: string;
  principleCoveredBadge: string;
  principleNotCoveredBadge: string;
  followUpQuestionLabel: string;
  stretchQuestionLabel: string;
  changeSliderTryAgain: string;
  answerFollowUpButton: string;
  followUpAnswerLabel: string;
  followUpPlaceholder: string;
  followUpSubmitLabel: string;
  followUpSubmittingLabel: string;
  followUpHideButton: string;
  followUpVerdictFixed: string;
  followUpVerdictShaky: string;
  followUpErrorSaved: string;
  followUpBackToSimulation: string;
}

export const WORKSPACE_COPY: Record<Lang, WorkspaceLocaleCopy> = {
  en: {
    backToOverview: 'Back to overview',
    modeLabel: 'Study mode',
    step1Badge: 'Step 1 of 5 · Upload Diagram',
    step1Heading: 'Upload a hand-drawn physics diagram',
    step1Sub:
      'Gemini reads your labeled values from mechanics and electric circuit sketches without guessing missing numbers. Then you verify, predict, run a live simulation, and teach the physics back in your language.',
    languageSelectorLabel: 'Explanation & feedback mode',
    uploadPhotoButton: 'Upload Diagram Photo',
    readingDiagramButton: 'Reading diagram…',
    captureCameraButton: 'Capture with Camera',
    privacyNote:
      'The image is sent to Google Gemini for structured extraction and is not stored by KalaKritii.',
    sessionKicker: 'How your session works · 5 quick steps',
    sessionSteps: [
      {
        lead: '1. Read:',
        body: 'KalaKritii reads mechanics values (angles, mass, length, velocity, friction) and electric circuit values (voltage, resistance, switch state) without inventing missing numbers.',
      },
      {
        lead: '2. Verify:',
        body: 'You edit extracted numbers or explicitly choose “Assume frictionless”.',
      },
      {
        lead: '3. Predict & Simulate:',
        body: 'Make a prediction, then press play to see the physics react live.',
      },
      {
        lead: '4. Teach Back:',
        body: 'Type or speak your reasoning in English, Marathi + English, or Hindi + English.',
      },
      {
        lead: '5. Understanding Check:',
        body: 'See 3-principle rubric coverage, any misconception to fix, and a follow-up experiment.',
      },
    ],
    samplesHeading: 'Or start with a sample notebook diagram',
    samplesSub:
      'Each sample runs through the real Gemini vision extraction step so you can inspect how missing or labeled values behave.',
    analyzeSampleCta: 'Analyze this sample',
    decodeImageError: 'Could not decode the selected image. Please try PNG, JPEG, or WebP.',
    readImageError: 'Could not read the selected image file.',
    readAudioError: 'Could not read audio recording.',
    loadSampleError: 'Could not load sample diagram.',
    step3Heading: 'Predict first, then explore the forces',
    tryAnotherDiagram: 'Try another diagram',
    assumedFrictionZeroBadge: 'Friction assumed to be 0',
    assumedMassOneBadge: 'Mass assumed to be 1 kg',
    assumedHeightZeroBadge: 'Height assumed to be 0 m',
    teachItBackButton: 'Teach It Back',
    liveParamsTitle: 'Live parameters',
    liveParamsHint:
      'Adjust any slider to test your intuition — updates happen instantaneously as you explore.',
    readyToCheckTitle: 'Ready to check your understanding?',
    readyToCheckBodyPrefix: 'Click',
    readyToCheckBodySuffix: 'to explain in your own words why the system behaves this way.',
    step4Heading: 'Explain what happened in your own words',
    step4Sub:
      'Write or speak a short explanation in English. Grammar and accent are never graded — Gemini checks the physics ideas against your live simulation.',
    yourExplanationLabel: 'Your explanation',
    inclineTeachBackPlaceholder:
      'For example: As the angle increases, the gravity component down the slope (mg sin θ) grows larger while normal force and friction decrease, so the block slides once down-slope gravity beats friction.',
    pendulumTeachBackPlaceholder:
      'For example: Gravity provides a restoring force along the arc, and the swing period depends on string length L and g rather than bob mass.',
    projectileTeachBackPlaceholder:
      'For example: Horizontal velocity stays constant across the arc while gravity continuously accelerates the object downward, even at the peak.',
    backToSimulation: 'Back to Simulation',
    submitExplanation: 'Submit Explanation',
    checkingUnderstanding: 'Checking understanding…',
    shortExplanationError: 'Please write a short explanation before checking your understanding.',
    genericGradeError: 'Could not grade your explanation.',
    genericSubmitError: 'Could not submit explanation.',
    rubricCoverageTitle: 'Rubric coverage',
    principlesCountLabel: (count) => `${count} of 3 principles`,
    gotRightBadge: 'One thing you got right',
    gotRightFallback: 'You shared your observation of the physics simulation.',
    misconceptionBadge: 'Biggest misconception',
    noMisconceptionFallback: 'No misconception detected',
    feedbackLabel: 'Feedback',
    principlesDemonstratedLabel: 'Principles demonstrated',
    principlesConsideredLabel: 'Principles considered',
    principleCoveredBadge: 'Covered',
    principleNotCoveredBadge: 'Not covered',
    followUpQuestionLabel: 'Follow-up question',
    stretchQuestionLabel: 'Stretch question',
    changeSliderTryAgain: 'Change a slider & try again',
    answerFollowUpButton: 'Answer this follow-up (optional)',
    followUpAnswerLabel: 'Your follow-up answer',
    followUpPlaceholder: 'Answer the follow-up question in 1–2 sentences...',
    followUpSubmitLabel: 'Check follow-up answer',
    followUpSubmittingLabel: 'Checking follow-up…',
    followUpHideButton: 'Hide',
    followUpVerdictFixed: 'That fixes it',
    followUpVerdictShaky: 'Still shaky',
    followUpErrorSaved: 'Could not check that, your answer is saved here',
    followUpBackToSimulation: 'Back to simulation',
  },
  mr: {
    backToOverview: 'Overview वर परत जा',
    modeLabel: 'भाषा mode',
    step1Badge: 'Step 1 of 5 · Diagram upload करा',
    step1Heading: 'तुमच्या वहीतला physics diagram upload करा',
    step1Sub:
      'Gemini तुमच्या mechanics आणि electric circuit sketch मधल्या labeled values वाचतो — missing numbers guess करत नाही. मग तुम्ही values check करा, predict करा, live simulation चालवा आणि स्वतःच्या शब्दांत समजावून सांगा.',
    languageSelectorLabel: 'Explanation आणि feedback mode',
    uploadPhotoButton: 'Diagram Photo upload करा',
    readingDiagramButton: 'Diagram वाचत आहे…',
    captureCameraButton: 'Camera ने photo घ्या',
    privacyNote:
      'हा photo values वाचण्यासाठी Google Gemini ला पाठवला जातो; KalaKritii तुमचा photo save करत नाही.',
    sessionKicker: 'Session कसं चालतं · 5 सोपे steps',
    sessionSteps: [
      {
        lead: '1. Read:',
        body: 'KalaKritii तुमच्या diagram मधले mechanics values (angle, mass, length, velocity, friction) आणि circuit values (voltage, resistance, switch state) वाचतो — missing numbers guess करत नाही.',
      },
      {
        lead: '2. Verify:',
        body: 'तुम्ही values edit करू शकता किंवा स्वतः “Frictionless माना (μ = 0)” निवडू शकता.',
      },
      {
        lead: '3. Predict & Simulate:',
        body: 'आधी prediction करा, मग Play दाबून live physics होताना पहा.',
      },
      {
        lead: '4. Teach Back:',
        body: 'English, Marathi + English किंवा Hindi + English मध्ये बोलून किंवा type करून समजावून सांगा.',
      },
      {
        lead: '5. Understanding Check:',
        body: '3 key physics ideas पैकी काय cover झालं, असल्यास कोणता गैरसमज सुधारता येईल आणि पुढे काय try करायचं ते पहा.',
      },
    ],
    samplesHeading: 'किंवा sample notebook diagram ने सुरू करा',
    samplesSub:
      'प्रत्येक sample खऱ्या Gemini vision extraction मधून जातो, त्यामुळे labeled आणि missing values कशा दिसतात ते लगेच कळेल.',
    analyzeSampleCta: 'हा sample try करा',
    decodeImageError: 'हा photo open झाला नाही. कृपया PNG, JPEG किंवा WebP photo निवडा.',
    readImageError: 'निवडलेला photo वाचता आला नाही. कृपया पुन्हा try करा.',
    readAudioError: 'Audio recording वाचता आलं नाही. कृपया पुन्हा try करा.',
    loadSampleError: 'Sample diagram load झाला नाही. कृपया पुन्हा try करा.',
    step3Heading: 'आधी predict करा, मग simulation पहा',
    tryAnotherDiagram: 'दुसरा diagram try करा',
    assumedFrictionZeroBadge: 'Friction = 0 मानलं आहे',
    assumedMassOneBadge: 'Mass = 1 kg मानलं आहे',
    assumedHeightZeroBadge: 'Height = 0 m मानलं आहे',
    teachItBackButton: 'समजावून सांगा',
    liveParamsTitle: 'Live parameters',
    liveParamsHint: 'कोणताही slider हलवून पहा — simulation मध्ये लगेच बदल दिसेल.',
    readyToCheckTitle: 'समजलं का ते check करायला तयार?',
    readyToCheckBodyPrefix: 'आता',
    readyToCheckBodySuffix: 'वर click करा आणि हे असं का झालं ते तुमच्या शब्दांत सांगा.',
    step4Heading: 'काय झालं ते तुमच्या शब्दांत सांगा',
    step4Sub:
      'Marathi + English मध्ये थोडक्यात लिहा किंवा बोला. Grammar किंवा accent चे marks नाहीत — Gemini फक्त तुमचे physics ideas live simulation शी match करून पाहतो.',
    yourExplanationLabel: 'तुमचं explanation',
    inclineTeachBackPlaceholder:
      'उदाहरण: Angle वाढवला की slope खालचा gravity force (mg sin θ) वाढतो आणि normal force व friction कमी होतं, त्यामुळे mg sin θ friction पेक्षा मोठं झाल्यावर block खाली घसरतो.',
    pendulumTeachBackPlaceholder:
      'उदाहरण: Gravity मुळे bob परत center कडे येतो, आणि swing चा period T हा string length L आणि g वर depend करतो — bob च्या mass वर नाही.',
    projectileTeachBackPlaceholder:
      'उदाहरण: संपूर्ण arc मध्ये horizontal velocity (vₓ) constant राहते, आणि gravity सतत खाली खेचत राहते — highest point वर सुद्धा.',
    backToSimulation: 'Simulation वर परत जा',
    submitExplanation: 'Explanation check करा',
    checkingUnderstanding: 'तुमचं explanation check करत आहे…',
    shortExplanationError: 'कृपया check करण्याआधी थोडक्यात explanation लिहा.',
    genericGradeError: 'तुमचं explanation आत्ता check करता आलं नाही. कृपया पुन्हा try करा.',
    genericSubmitError: 'Explanation पाठवता आलं नाही. कृपया पुन्हा try करा.',
    rubricCoverageTitle: 'Rubric coverage',
    principlesCountLabel: (count) => `3 पैकी ${count} principles cover झाले`,
    gotRightBadge: 'एक गोष्ट तुम्ही बरोबर सांगितली',
    gotRightFallback: 'तुम्ही simulation मध्ये जे पाहिलं ते नीट सांगितलं.',
    misconceptionBadge: 'सुधारण्यासारखा गैरसमज',
    noMisconceptionFallback: 'कोणताही गैरसमज आढळला नाही',
    feedbackLabel: 'Feedback',
    principlesDemonstratedLabel: 'बरोबर आलेले physics ideas',
    principlesConsideredLabel: 'Check केलेले 3 principles',
    principleCoveredBadge: 'Cover झालं',
    principleNotCoveredBadge: 'राहून गेलं',
    followUpQuestionLabel: 'पुढे करून पहा (Follow-up)',
    stretchQuestionLabel: 'अजून पुढे विचार करा (Stretch question)',
    changeSliderTryAgain: 'Slider बदलून पुन्हा try करा',
    answerFollowUpButton: 'हा follow-up answer करा (optional)',
    followUpAnswerLabel: 'तुमचं follow-up उत्तर',
    followUpPlaceholder: 'Follow-up प्रश्नाचं उत्तर 1–2 वाक्यांत लिहा...',
    followUpSubmitLabel: 'Follow-up उत्तर check करा',
    followUpSubmittingLabel: 'Follow-up check करत आहे…',
    followUpHideButton: 'लपवा',
    followUpVerdictFixed: 'आता concept clear झाला',
    followUpVerdictShaky: 'अजून थोडं shaky आहे',
    followUpErrorSaved: 'हे आत्ता check करता आलं नाही, तुमचं उत्तर इथेच save आहे',
    followUpBackToSimulation: 'Simulation वर परत जा',
  },
  hi: {
    backToOverview: 'Overview पर वापस जाएं',
    modeLabel: 'भाषा mode',
    step1Badge: 'Step 1 of 5 · Diagram upload करें',
    step1Heading: 'अपनी कॉपी का physics diagram upload करें',
    step1Sub:
      'Gemini आपके mechanics और electric circuit sketch की labeled values पढ़ता है — missing numbers guess नहीं करता। फिर आप values check करें, predict करें, live simulation चलाएं और अपने शब्दों में समझाएं।',
    languageSelectorLabel: 'Explanation और feedback mode',
    uploadPhotoButton: 'Diagram Photo upload करें',
    readingDiagramButton: 'Diagram पढ़ रहे हैं…',
    captureCameraButton: 'Camera से photo लें',
    privacyNote:
      'यह photo values पढ़ने के लिए Google Gemini को भेजी जाती है; KalaKritii आपकी photo save नहीं करता।',
    sessionKicker: 'Session कैसे चलता है · 5 आसान steps',
    sessionSteps: [
      {
        lead: '1. Read:',
        body: 'KalaKritii आपके diagram से mechanics values (angle, mass, length, velocity, friction) और circuit values (voltage, resistance, switch state) पढ़ता है — missing numbers guess नहीं करता।',
      },
      {
        lead: '2. Verify:',
        body: 'आप values edit कर सकते हैं या खुद “Frictionless मानें (μ = 0)” चुन सकते हैं।',
      },
      {
        lead: '3. Predict & Simulate:',
        body: 'पहले prediction करें, फिर Play दबाकर live physics चलते हुए देखें।',
      },
      {
        lead: '4. Teach Back:',
        body: 'English, Marathi + English या Hindi + English में बोलकर या type करके समझाएं।',
      },
      {
        lead: '5. Understanding Check:',
        body: 'देखें 3 key physics ideas में से क्या cover हुआ, अगर कोई गलतफहमी हो तो उसे सुधारें और आगे क्या try करना है।',
      },
    ],
    samplesHeading: 'या sample notebook diagram से शुरू करें',
    samplesSub:
      'हर sample असली Gemini vision extraction से गुज़रता है, जिससे आप देख सकते हैं कि labeled और missing values कैसे काम करती हैं।',
    analyzeSampleCta: 'यह sample try करें',
    decodeImageError: 'यह photo खुल नहीं सकी। कृपया PNG, JPEG या WebP photo चुनें।',
    readImageError: 'चुनी हुई photo पढ़ी नहीं जा सकी। कृपया फिर से try करें।',
    readAudioError: 'Audio recording पढ़ी नहीं जा सकी। कृपया फिर से try करें।',
    loadSampleError: 'Sample diagram load नहीं हो सका। कृपया फिर से try करें।',
    step3Heading: 'पहले predict करें, फिर simulation देखें',
    tryAnotherDiagram: 'दूसरा diagram try करें',
    assumedFrictionZeroBadge: 'Friction = 0 माना गया',
    assumedMassOneBadge: 'Mass = 1 kg माना गया',
    assumedHeightZeroBadge: 'Height = 0 m माना गया',
    teachItBackButton: 'समझाकर बताएं',
    liveParamsTitle: 'Live parameters',
    liveParamsHint: 'कोई भी slider बदलकर देखें — simulation तुरंत update होता है।',
    readyToCheckTitle: 'अपनी समझ check करने के लिए तैयार?',
    readyToCheckBodyPrefix: 'अब',
    readyToCheckBodySuffix: 'पर click करें और अपने शब्दों में बताएं कि ऐसा क्यों हुआ।',
    step4Heading: 'जो हुआ उसे अपने शब्दों में समझाएं',
    step4Sub:
      'Hindi + English में छोटा सा explanation लिखें या बोलें। Grammar या accent के marks नहीं हैं — Gemini सिर्फ आपके physics ideas को live simulation से match करता है।',
    yourExplanationLabel: 'आपका explanation',
    inclineTeachBackPlaceholder:
      'उदाहरण: Angle बढ़ाने पर slope के नीचे वाला gravity force (mg sin θ) बढ़ता है और normal force व friction कम होता है, इसलिए जब mg sin θ friction से बड़ा हो जाता है तब block नीचे फिसलता है।',
    pendulumTeachBackPlaceholder:
      'उदाहरण: Gravity bob को वापस center की तरफ खींचती है, और swing का period T string length L और g पर depend करता है — bob के mass पर नहीं।',
    projectileTeachBackPlaceholder:
      'उदाहरण: पूरे arc में horizontal velocity (vₓ) constant रहती है, और gravity लगातार नीचे खींचती रहती है — highest point पर भी।',
    backToSimulation: 'Simulation पर वापस जाएं',
    submitExplanation: 'Explanation check करें',
    checkingUnderstanding: 'आपका explanation check हो रहा है…',
    shortExplanationError: 'कृपया check करने से पहले छोटा सा explanation लिखें।',
    genericGradeError: 'अभी आपका explanation check नहीं हो सका। कृपया फिर से try करें।',
    genericSubmitError: 'Explanation भेजा नहीं जा सका। कृपया फिर से try करें।',
    rubricCoverageTitle: 'Rubric coverage',
    principlesCountLabel: (count) => `3 में से ${count} principles cover हुए`,
    gotRightBadge: 'एक बात जो आपने सही बताई',
    gotRightFallback: 'आपने simulation में जो देखा उसे अच्छे से बताया।',
    misconceptionBadge: 'सुधारने लायक गलतफहमी',
    noMisconceptionFallback: 'कोई गलतफहमी नहीं मिली',
    feedbackLabel: 'Feedback',
    principlesDemonstratedLabel: 'सही बताए गए physics ideas',
    principlesConsideredLabel: 'Check किए गए 3 principles',
    principleCoveredBadge: 'Cover हुआ',
    principleNotCoveredBadge: 'छूट गया',
    followUpQuestionLabel: 'आगे try करें (Follow-up)',
    stretchQuestionLabel: 'थोड़ा आगे सोचें (Stretch question)',
    changeSliderTryAgain: 'Slider बदलकर फिर से try करें',
    answerFollowUpButton: 'इस follow-up का जवाब दें (optional)',
    followUpAnswerLabel: 'आपका follow-up जवाब',
    followUpPlaceholder: 'Follow-up सवाल का जवाब 1–2 वाक्यों में लिखें...',
    followUpSubmitLabel: 'Follow-up जवाब check करें',
    followUpSubmittingLabel: 'Follow-up check हो रहा है…',
    followUpHideButton: 'छुपाएं',
    followUpVerdictFixed: 'अब concept clear है',
    followUpVerdictShaky: 'अभी थोड़ा shaky है',
    followUpErrorSaved: 'यह अभी check नहीं हो सका, आपका जवाब यहीं save है',
    followUpBackToSimulation: 'Simulation पर वापस जाएं',
  },
};
