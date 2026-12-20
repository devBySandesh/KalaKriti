import type { SandboxArchetypeId } from './physics';

export type Lang = 'en' | 'mr' | 'hi';

export const LANG_LABELS: Record<Lang, string> = {
  en: 'English',
  mr: 'मराठी',
  hi: 'हिंदी',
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
  pipelineSteps: Array<{ step: string; title: string; body: string; tag: string; tone: 'paper' | 'copper' | 'vector' }>;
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

export const COPY: Record<Lang, CopyBundle> = {
  en: {
    kicker: 'Mechanics sketch-to-simulation lab',
    heroTitleStart: 'Your physics diagram should ',
    heroTitleAccent: 'move',
    heroTitleEnd: ' — and explain itself',
    heroSub:
      'KalaKriti turns a handwritten mechanics sketch into a live, vernacular-first Matter.js physics experiment',
    heroGapLead: 'The gap:',
    heroGapBody:
      'students memorize formulas, never see forces become motion, and nobody checks whether the idea landed',
    heroMeta: 'No login · English · मराठी · हिंदी · Inclined plane · Pendulum · Projectile motion · Electric circuit',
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
          { id: 'correct', text: 'By I = V / R, current and power both halve so the bulb dims, while the same current flows everywhere in series.' },
          { id: 'partial', text: 'Current drops after passing through the resistor and bulb because they use up some of the current.' },
          { id: 'misconception', text: 'The battery always sends the same current regardless of resistance, so brightness stays unchanged.' },
        ],
      },
    },
    pipelineKicker: 'How KalaKriti works',
    pipelineTitle: 'From notebook sketch to real understanding in five steps',
    pipelineSub: 'Snap your diagram, test how forces behave in real time, and explain the idea back in your own words.',
    pipelineNote: 'No login required · Works in English, मराठी, and हिंदी · Experiment and replay as much as you want',
    pipelineSteps: [
      {
        step: '01 · Snap',
        title: 'Upload your diagram',
        body: 'Take a photo of a handwritten diagram from your notebook and choose English, मराठी, or हिंदी.',
        tag: 'Starts from your own notes',
        tone: 'paper',
      },
      {
        step: '02 · Read',
        title: 'Understand your labels',
        body: 'KalaKriti recognizes the setup, reads your written angles and numbers, and explains it simply in your language.',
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
        name: 'KalaKriti',
        body: 'Your own sketch → deterministic live physics → teach-back in English, मराठी, or हिंदी. Built so students test their own intuition.',
        highlight: true,
      },
    ],
    archKicker: 'System design and trust',
    archTitle: 'Gemini 4 for intelligence, deterministic code for correctness',
    ctaTitle: 'Bring KalaKriti to your classroom or study group',
    ctaSub: 'No student login required. Leave your email to request the sprint demo kit or pilot updates.',
    ctaPlaceholder: 'teacher@school.edu',
    ctaButton: 'Request demo access',
    ctaSuccess: 'Thanks — we recorded your interest for the next KalaKriti pilot cohort',
    ctaError: 'Enter a valid email address',
  },
  mr: {
    kicker: 'यांत्रिकी आकृती ते थेट प्रयोग',
    heroTitleStart: 'तुमची भौतिकशास्त्राची आकृती ',
    heroTitleAccent: 'हलली पाहिजे',
    heroTitleEnd: ' — आणि तिने स्वतः समजावून सांगितले पाहिजे',
    heroSub:
      'KalaKriti तुमच्या वहीतल्या हाताने काढलेल्या यांत्रिकी आकृतीचे थेट, मातृभाषेतील Matter.js प्रयोगात रूपांतर करते',
    heroGapLead: 'खरी अडचण:',
    heroGapBody:
      'विद्यार्थी सूत्रे पाठ करतात, बलांमुळे गती कशी निर्माण होते ते पाहत नाहीत आणि संकल्पना समजली का हे कोणीही तपासत नाही',
    heroMeta: 'लॉगिन नाही · English · मराठी · हिंदी · उतरता पृष्ठभाग · लंबक · प्रक्षेप्य गती · विद्युत परिपथ',
    heroCta: 'थेट प्रयोग करून पहा',
    heroSecondaryCta: 'हे कसे चालते',
    loopItems: [
      { num: '01', title: 'आकृती काढा', desc: 'कोन आणि मूल्यांसह वहीतील आकृतीचा फोटो काढा' },
      { num: '02', title: 'प्रयोग करा', desc: 'खरी भौतिक मूल्ये बदलून बल बाण थेट पहा' },
      { num: '03', title: 'समजावून सांगा', desc: 'स्वतःच्या भाषेत समजावा आणि गैरसमज शोधून काढा' },
    ],
    sandboxKicker: 'थेट भौतिकशास्त्र प्रयोगशाळा',
    sandboxTitle: 'पेन्सिलच्या आकृतीपासून जिवंत प्रयोगापर्यंत',
    sandboxSub:
      'चारही MVP प्रकारांपैकी कोणताही निवडा. ‘वहीतील आकृती’ बटण दाबून हाताने काढलेल्या रेषा खऱ्या Matter.js गती, SVG विद्युत परिपथ आणि अचूक समीकरणांशी कशा जोडल्या जातात ते पहा.',
    sketchModeLabel: 'वहीतील आकृती',
    vectorsLabel: 'बल बाण',
    playLabel: 'सुरू करा',
    pauseLabel: 'थांबवा',
    resetLabel: 'पुन्हा सेट',
    verifyHint: 'वाचलेली मूल्ये नेहमी संपादित करता येतात; नसलेली मूल्ये अंदाजाने भरली जात नाहीत',
    offlineBadge: 'थेट भौतिकशास्त्र प्रयोग · मनमोकळेपणाने प्रयोग करा',
    archetypes: {
      incline: {
        name: 'उतरता पृष्ठभाग',
        paramsLine: 'कोन · वस्तुमान · घर्षण',
        formula: 'a = g (sin θ − μₖ cos θ)',
        checkPrompt: 'उताराचा कोन वाढवल्यावर ठोकळा खाली का घसरतो?',
        options: [
          { id: 'correct', text: 'mg sin θ हे घर्षण बलापेक्षा (μₖ mg cos θ) मोठे होते आणि वस्तुमान रद्द होते.' },
          { id: 'partial', text: 'जास्त उतारावर गुरुत्वाकर्षण त्याला जास्त जोरात खाली ओढते.' },
          { id: 'misconception', text: 'जड ठोकळा हलक्या ठोकळ्यापेक्षा नेहमी वेगाने घसरतो.' },
        ],
      },
      pendulum: {
        name: 'साधा लंबक',
        paramsLine: 'लांबी · कोन · वस्तुमान',
        formula: 'T ≈ 2π √(L / g)',
        checkPrompt: 'एका पूर्ण दोलनाला लागणारा वेळ कशावर अवलंबून असतो?',
        options: [
          { id: 'correct', text: 'मुख्यत्वे दोरीची लांबी L आणि गुरुत्व g वर; गोलकाचे वस्तुमान रद्द होते.' },
          { id: 'partial', text: 'दोरी लांब असल्यास वेग कमी होतो आणि ताण सर्वोच्च बिंदूवर जास्त असतो.' },
          { id: 'misconception', text: 'गोलक जड केल्यास प्रत्येक दोलन लवकर पूर्ण होते.' },
        ],
      },
      projectile: {
        name: 'प्रक्षेप्य गती',
        paramsLine: 'वेग · कोन · उंची',
        formula: 'x = v₀ cos θ · t,   y = h + v₀ sin θ · t − ½gt²',
        checkPrompt: 'कंसाच्या सर्वोच्च बिंदूवर वेग आणि गुरुत्वाकर्षणाचे काय होते?',
        options: [
          { id: 'correct', text: 'उभा वेग शून्य होतो, आडवा वेग स्थिर राहतो आणि गुरुत्व खाली ओढत राहते.' },
          { id: 'partial', text: 'सर्वोच्च बिंदूवर एकूण वेग क्षणभर शून्य होतो.' },
          { id: 'misconception', text: 'सर्वोच्च बिंदूवर गुरुत्वाकर्षण काही काळ बंद होते.' },
        ],
      },
      circuit: {
        name: 'विद्युत परिपथ',
        paramsLine: 'व्होल्टेज · रोध · स्विच',
        formula: 'I = V / R,   P = V × I',
        checkPrompt: 'स्विच बंद असताना रोध दुप्पट केल्यास विद्युत प्रवाह आणि बल्बच्या प्रकाशाचे काय होते?',
        options: [
          { id: 'correct', text: 'I = V / R नुसार विद्युत प्रवाह आणि शक्ती निम्मी होते म्हणून बल्ब मंद होतो, आणि श्रेणी परिपथात सर्वत्र सारखाच प्रवाह वाहतो.' },
          { id: 'partial', text: 'रोधक आणि बल्ब विद्युत प्रवाह वापरून संपवत असल्याने त्यांच्यानंतर प्रवाह कमी होतो.' },
          { id: 'misconception', text: 'रोध कितीही असला तरी बॅटरी नेहमी सारखाच प्रवाह पाठवते, म्हणून प्रकाश बदलत नाही.' },
        ],
      },
    },
    pipelineKicker: 'KalaKriti कसे चालते',
    pipelineTitle: 'वहीतील आकृतीपासून खऱ्या समजापर्यंत पाच सोप्या टप्प्यांत',
    pipelineSub: 'तुमच्या आकृतीचा फोटो घ्या, बलांची हालचाल प्रत्यक्ष पहा आणि स्वतःच्या शब्दांत समजावून सांगा.',
    pipelineNote: 'लॉगिनची गरज नाही · English, मराठी आणि हिंदीमध्ये उपलब्ध · हवे तितके वेळा प्रयोग करा',
    pipelineSteps: [
      {
        step: '01 · फोटो घ्या',
        title: 'आकृती अपलोड करा',
        body: 'वहीतील हाताने काढलेल्या आकृतीचा फोटो घ्या आणि English, मराठी किंवा हिंदी निवडा.',
        tag: 'तुमच्या स्वतःच्या वहीतून सुरुवात',
        tone: 'paper',
      },
      {
        step: '02 · वाचन',
        title: 'आकृती समजून घ्या',
        body: 'KalaKriti आकृतीचा प्रकार आणि लिहिलेली मूल्ये ओळखते व तुमच्या भाषेत सोप्या शब्दांत समजावते.',
        tag: 'सोप्या भाषेत स्पष्टीकरण',
        tone: 'copper',
      },
      {
        step: '03 · खात्री',
        title: 'मूल्ये तपासा',
        body: 'सुरू करण्यापूर्वी कोणताही आकडा बदला. न लिहिलेली मूल्ये अंदाजाने भरली जात नाहीत—ती तुम्ही स्वतः भरू शकता.',
        tag: 'पूर्ण नियंत्रण तुमच्याकडे',
        tone: 'paper',
      },
      {
        step: '04 · प्रयोग',
        title: 'भौतिकशास्त्र हलताना पहा',
        body: 'आधी अंदाज बांधा, मग प्रयोग सुरू करा. स्लायडर्स हलवून थांबवा आणि बल बाण कसे बदलतात ते थेट पहा.',
        tag: 'जिवंत प्रयोगशाळा',
        tone: 'vector',
      },
      {
        step: '05 · समज तपासा',
        title: 'स्वतः समजावून सांगा',
        body: 'तुमच्या भाषेत बोलून किंवा लिहून सांगा—काय बरोबर समजले आणि कुठे गैरसमज आहे हे लगेच कळेल.',
        tag: 'आवाज किंवा मजकूर तपासणी',
        tone: 'copper',
      },
    ],
    verdictLabels: {
      demonstrated: 'संकल्पना स्पष्ट',
      partial: 'अंशतः समजले',
      misconception: 'गैरसमज',
    },
    resultLead: 'तुम्हाला काय मिळते',
    resultBody: '→ तुमच्या भाषेत स्पष्ट मार्गदर्शन आणि पुढे करून पाहण्यासाठी एक सोपा बदल',
    compareKicker: 'का बनवले',
    compareTitle: 'उत्तर देण्यासाठी नाही, तर समजण्यासाठी',
    compareItems: [
      {
        name: 'PhET सारखे सिम्युलेटर्स',
        body: 'तयार डेमो असतात, पण विद्यार्थ्याची स्वतःची आकृती नाही आणि समज तपासण्याची सोय नाही.',
      },
      {
        name: 'चॅटबॉट्स आणि फोटो-सॉल्व्हर्स',
        body: 'थेट उत्तर हातात देतात. विद्यार्थी निष्क्रिय राहतो आणि गैरसमज लपलेलाच राहतो.',
      },
      {
        name: 'KalaKriti',
        body: 'स्वतःची आकृती → थेट भौतिकशास्त्र → आपल्या भाषेत स्पष्टीकरण. स्वतःची अंतर्दृष्टी तपासण्यासाठी तयार.',
        highlight: true,
      },
    ],
    archKicker: 'अभियांत्रिकी आणि विश्वास',
    archTitle: 'बुद्धिमत्तेसाठी Gemini 4, अचूकतेसाठी निश्चित कोड',
    ctaTitle: 'तुमच्या वर्गात किंवा अभ्यास गटात KalaKriti आणा',
    ctaSub: 'विद्यार्थ्यांसाठी लॉगिनची गरज नाही. डेमो किट किंवा पायलट माहितीसाठी ईमेल नोंदवा.',
    ctaPlaceholder: 'teacher@school.edu',
    ctaButton: 'डेमो प्रवेश मागा',
    ctaSuccess: 'धन्यवाद — पुढील KalaKriti पायलटसाठी तुमची नोंद घेतली आहे',
    ctaError: 'वैध ईमेल पत्ता प्रविष्ट करा',
  },
  hi: {
    kicker: 'यांत्रिकी आरेख से लाइव प्रयोग',
    heroTitleStart: 'आपका फ़िज़िक्स आरेख ',
    heroTitleAccent: 'चलना चाहिए',
    heroTitleEnd: ' — और खुद को समझाना चाहिए',
    heroSub:
      'KalaKriti आपकी कॉपी के हाथ से बने यांत्रिकी चित्र को आपकी भाषा में एक लाइव Matter.js प्रयोग में बदल देता है',
    heroGapLead: 'असली कमी:',
    heroGapBody:
      'छात्र सूत्र रट लेते हैं, बलों को गति बनते नहीं देखते, और कोई नहीं जाँचता कि विचार सच में समझ आया या नहीं',
    heroMeta: 'लॉगिन नहीं · English · मराठी · हिंदी · आनत तल · सरल लोलक · प्रक्षेप्य गति · विद्युत परिपथ',
    heroCta: 'लाइव सैंडबॉक्स चलाएं',
    heroSecondaryCta: 'यह कैसे काम करता है',
    loopItems: [
      { num: '01', title: 'स्केच करें', desc: 'कोण और मानों के साथ कॉपी के चित्र की फ़ोटो लें' },
      { num: '02', title: 'प्रयोग करें', desc: 'असली पैरामीटर बदलकर बल सदिश लाइव देखें' },
      { num: '03', title: 'समझाएं', desc: 'अपनी भाषा में समझाकर भ्रम पहचानें' },
    ],
    sandboxKicker: 'इंटरैक्टिव भौतिकी सैंडबॉक्स',
    sandboxTitle: 'पेंसिल स्केच से लाइव भौतिकी तक',
    sandboxSub:
      'चारों MVP मॉडल में से कोई चुनें। ‘कॉपी स्केच’ टॉगल करके देखें कि हाथ की रेखाएं वास्तविक Matter.js गति, SVG विद्युत परिपथ और सटीक समीकरणों से कैसे जुड़ती हैं।',
    sketchModeLabel: 'कॉपी स्केच',
    vectorsLabel: 'बल सदिश',
    playLabel: 'चलाएं',
    pauseLabel: 'रोकें',
    resetLabel: 'रीसेट',
    verifyHint: 'पढ़े गए मान हमेशा संपादनीय हैं; अनुपलब्ध मान खाली रहते हैं',
    offlineBadge: 'लाइव भौतिकी प्रयोग · खुलकर प्रयोग करें',
    archetypes: {
      incline: {
        name: 'आनत तल',
        paramsLine: 'कोण · द्रव्यमान · घर्षण',
        formula: 'a = g (sin θ − μₖ cos θ)',
        checkPrompt: 'कोण बढ़ाने पर ब्लॉक ढलान से नीचे तेज़ क्यों फिसलता है?',
        options: [
          { id: 'correct', text: 'mg sin θ घर्षण μₖ mg cos θ से अधिक हो जाता है, और द्रव्यमान कट जाता है।' },
          { id: 'partial', text: 'तीखे कोण पर गुरुत्वाकर्षण उसे ज़्यादा तेज़ी से नीचे खींचता है।' },
          { id: 'misconception', text: 'भारी ब्लॉक हल्के ब्लॉक से हमेशा तेज़ फिसलता है।' },
        ],
      },
      pendulum: {
        name: 'सरल लोलक',
        paramsLine: 'लंबाई · कोण · द्रव्यमान',
        formula: 'T ≈ 2π √(L / g)',
        checkPrompt: 'एक पूरा दोलन करने का समय किस बात पर निर्भर करता है?',
        options: [
          { id: 'correct', text: 'मुख्यतः डोरी की लंबाई L और गुरुत्व g पर; द्रव्यमान कट जाता है।' },
          { id: 'partial', text: 'लंबाई बढ़ाने से गति धीमी होती है और तनाव शीर्ष पर ज़्यादा होता है।' },
          { id: 'misconception', text: 'ज़्यादा द्रव्यमान लगाने से लोलक जल्दी दोलन पूरा करता है।' },
        ],
      },
      projectile: {
        name: 'प्रक्षेप्य गति',
        paramsLine: 'वेग · कोण · ऊंचाई',
        formula: 'x = v₀ cos θ · t,   y = h + v₀ sin θ · t − ½gt²',
        checkPrompt: 'प्रक्षेप पथ के सबसे ऊंचे बिंदु पर वेग और गुरुत्व का क्या होता है?',
        options: [
          { id: 'correct', text: 'ऊर्ध्वाधर वेग शून्य होता है, क्षैतिज वेग स्थिर रहता है और गुरुत्व नीचे खींचता रहता है।' },
          { id: 'partial', text: 'शीर्ष बिंदु पर कुल वेग पल भर के लिए शून्य हो जाता है।' },
          { id: 'misconception', text: 'शीर्ष पर गुरुत्व कुछ क्षण के लिए बंद हो जाता है।' },
        ],
      },
      circuit: {
        name: 'विद्युत परिपथ',
        paramsLine: 'वोल्टेज · प्रतिरोध · स्विच',
        formula: 'I = V / R,   P = V × I',
        checkPrompt: 'स्विच बंद होने पर यदि आप प्रतिरोध दोगुना कर दें, तो धारा और बल्ब की चमक पर क्या असर होता है?',
        options: [
          { id: 'correct', text: 'I = V / R से धारा और शक्ति दोनों आधी हो जाती हैं इसलिए बल्ब धीमा हो जाता है, और श्रेणी परिपथ में हर जगह समान धारा बहती है।' },
          { id: 'partial', text: 'प्रतिरोधक और बल्ब धारा को खर्च कर देते हैं, इसलिए उनके बाद धारा कम हो जाती है।' },
          { id: 'misconception', text: 'प्रतिरोध चाहे जो हो, बैटरी हमेशा एक ही धारा भेजती है, इसलिए चमक नहीं बदलती।' },
        ],
      },
    },
    pipelineKicker: 'KalaKriti कैसे काम करता है',
    pipelineTitle: 'कॉपी के स्केच से सच्ची समझ तक, पाँच आसान चरणों में',
    pipelineSub: 'अपने आरेख की फ़ोटो लें, बलों की गति लाइव देखें और अपने शब्दों में समझाएं।',
    pipelineNote: 'लॉगिन की आवश्यकता नहीं · English, मराठी और हिंदी में उपलब्ध · जितनी बार चाहें प्रयोग करें',
    pipelineSteps: [
      {
        step: '01 · फ़ोटो लें',
        title: 'अपना आरेख अपलोड करें',
        body: 'कॉपी में हाथ से बने आरेख की फ़ोटो लें और English, मराठी या हिंदी चुनें।',
        tag: 'आपके अपने नोट्स से शुरुआत',
        tone: 'paper',
      },
      {
        step: '02 · पढ़ें',
        title: 'आपके मान समझें',
        body: 'KalaKriti आरेख का प्रकार और लिखे हुए कोण व मान पहचानता है और आपकी भाषा में सरलता से समझाता है।',
        tag: 'आसान भाषा में व्याख्या',
        tone: 'copper',
      },
      {
        step: '03 · पुष्टि करें',
        title: 'मान की जाँच करें',
        body: 'शुरू करने से पहले किसी भी संख्या को बदलें। जो मान नहीं लिखे हैं वे खाली रहते हैं—कभी अनुमान नहीं लगाया जाता।',
        tag: 'पूरा नियंत्रण आपके हाथ में',
        tone: 'paper',
      },
      {
        step: '04 · प्रयोग करें',
        title: 'भौतिकी को चलते देखें',
        body: 'पहले अनुमान लगाएं, फिर चलाएं। स्लाइडर बदलें, बीच में रोकें और बल के तीरों को तुरंत बदलते देखें।',
        tag: 'इंटरैक्टिव लाइव लैब',
        tone: 'vector',
      },
      {
        step: '05 · दोहराएं',
        title: 'अपने शब्दों में समझाएं',
        body: 'बोलकर या लिखकर संक्षेप में समझाएं—तुरंत जानें कि क्या समझ आया और कहाँ भ्रम रह गया।',
        tag: 'आवाज़ या लेखन जाँच',
        tone: 'copper',
      },
    ],
    verdictLabels: {
      demonstrated: 'समझ स्पष्ट',
      partial: 'आंशिक समझ',
      misconception: 'भ्रम',
    },
    resultLead: 'आपको क्या मिलता है',
    resultBody: '→ आपकी भाषा में स्पष्ट मार्गदर्शन और आगे आज़माने के लिए एक सरल प्रयोग',
    compareKicker: 'यह क्यों ज़रूरी है',
    compareTitle: 'उत्तर देने के लिए नहीं, समझने के लिए',
    compareItems: [
      {
        name: 'PhET जैसे सिम्युलेटर',
        body: 'बने-बनाए डेमो हैं, लेकिन छात्र का अपना स्केच नहीं और समझ की जांच भी नहीं।',
      },
      {
        name: 'चैटबॉट और फ़ोटो-सॉल्वर',
        body: 'तुरंत अंतिम उत्तर पकड़ा देते हैं। छात्र निष्क्रिय रहता है और भ्रम छिपा रहता है।',
      },
      {
        name: 'KalaKriti',
        body: 'अपना स्केच → लाइव भौतिकी → अपनी भाषा में व्याख्या। सीखने के लिए बनाया गया।',
        highlight: true,
      },
    ],
    archKicker: 'इंजीनियरिंग और भरोसा',
    archTitle: 'बुद्धिमत्ता के लिए Gemini 4, सटीकता के लिए निश्चित कोड',
    ctaTitle: 'अपनी कक्षा या अध्ययन समूह में KalaKriti लाएं',
    ctaSub: 'छात्र लॉगिन की आवश्यकता नहीं। डेमो किट या पायलट अपडेट के लिए ईमेल दर्ज करें।',
    ctaPlaceholder: 'teacher@school.edu',
    ctaButton: 'डेमो एक्सेस मांगें',
    ctaSuccess: 'धन्यवाद — अगले KalaKriti पायलट के लिए आपका अनुरोध दर्ज हो गया है',
    ctaError: 'मान्य ईमेल पता दर्ज करें',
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
  indicatorBulbUnknownSource: string;
  studentEnteredBulbSource: string;
  voltageLabel: string;
  resistanceLabel: string;
  branchResistanceLabel: (n: number) => string;
  bulbBranchLabel: (n: number) => string;
  switchLabel: string;
  switchOpen: string;
  switchClosed: string;
  invalidVoltage: string;
  invalidResistance: string;
  invalidSwitch: string;
}

const SUB = ['₁', '₂', '₃', '₄', '₅'];
const branchR = (n: number): string => `R${SUB[n - 1] ?? n}`;

export const VERIFY_COPY: Record<Lang, VerifyLocaleCopy> = {
  en: {
    stepKicker: 'Step 2 of 5 · Verify Extracted Values',
    heading: 'Confirm what Gemini read from your diagram',
    uploadDifferent: 'Upload a different image',
    ambiguousTitle: 'Diagram looks ambiguous',
    unsupportedTitle: 'Diagram type not supported in this MVP',
    unsupportedFallback:
      'KalaKriti currently supports inclined plane, simple pendulum, projectile motion, and series or parallel electric circuits (up to 5 branches). Circuits with 6+ branches, mixed series-parallel circuits, and other components are not supported yet.',
    chooseAnother: 'Choose another image',
    geminiReadingPrefix: 'Gemini reading',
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
    provenance: {
      readFromDiagram: 'Read from diagram',
      editedByStudent: 'Edited by student',
      enteredByStudent: 'Entered by student',
      missingEnterValue: 'Missing — enter value',
      missingSelectState: 'Missing, select state',
      unclearConfirm: 'Unclear — please confirm',
    },
    placeholderNotWritten: 'Not written',
<<<<<<< HEAD
    footerReady: 'All required values confirmed. You can tweak sliders and replay freely once the simulation opens.',
=======
    placeholderOptionalUnknown: 'Unknown (optional)',
    footerReady: 'All required values confirmed. Zero AI calls are used during simulation.',
>>>>>>> 478f9d3 (UI Refresh and Circuits Improvement)
    footerBlocked: 'Confirm every highlighted value before opening the simulation.',
    confirmButton: 'Confirm & Open Simulation',
    assumedFrictionlessLabel: 'Assumed frictionless by student',
    assumedUnitMassLabel: 'Assumed unit mass by student',
    assumedGroundLevelLabel: 'Assumed ground level by student',
    indicatorBulbUnknownSource: 'Indicator bulb — resistance unknown (optional)',
    studentEnteredBulbSource: 'Entered / assumed by student',
    voltageLabel: 'Battery voltage (V)',
    resistanceLabel: 'Total resistance (R)',
    branchResistanceLabel: (n) => `Branch ${n} resistance (${branchR(n)})`,
    bulbBranchLabel: (n) => `Branch ${n} bulb (${branchR(n)}, optional)`,
    switchLabel: 'Switch state',
    switchOpen: 'Open',
    switchClosed: 'Closed',
    invalidVoltage: 'Needs voltage (> 0–24 V)',
    invalidResistance: 'Needs resistance (0.1–1000 Ω)',
    invalidSwitch: 'Select Open or Closed',
  },
  mr: {
    stepKicker: 'टप्पा 2 पैकी 5 · वाचलेल्या मूल्यांची पडताळणी',
    heading: 'Gemini ने तुमच्या आकृतीतून काय वाचले ते तपासा',
    uploadDifferent: 'दुसरी आकृती अपलोड करा',
    ambiguousTitle: 'आकृती अस्पष्ट वाटत आहे',
    unsupportedTitle: 'या MVP मध्ये हा आकृती प्रकार समर्थित नाही',
    unsupportedFallback:
      'KalaKriti सध्या उतरता पृष्ठभाग, साधा लंबक, प्रक्षेप्य गती आणि श्रेणी (series) किंवा समांतर (parallel, कमाल 5 शाखांपर्यंत) विद्युत परिपथ यांना समर्थन देते. 6 किंवा अधिक शाखांचे परिपथ, मिश्र श्रेणी-समांतर परिपथ आणि इतर घटक समर्थित नाहीत.',
    chooseAnother: 'दुसरी प्रतिमा निवडा',
    geminiReadingPrefix: 'Gemini वाचन',
    confidenceLabel: 'खात्री',
    paramCol: 'घटक',
    valueCol: 'मूल्य',
    sourceCol: 'स्रोत',
    diagramTypeRow: 'आकृतीचा प्रकार',
    archetypeLabels: {
      inclined_plane: 'उतरता पृष्ठभाग',
      simple_pendulum: 'साधा लंबक',
      projectile: 'प्रक्षेप्य गती',
      electric_circuit: 'विद्युत परिपथ (श्रेणी)',
    },
    parallelArchetypeLabel: 'विद्युत परिपथ (समांतर)',
    provenance: {
      readFromDiagram: 'आकृतीतून वाचले',
      editedByStudent: 'विद्यार्थ्याने बदलले',
      enteredByStudent: 'विद्यार्थ्याने भरले',
      missingEnterValue: 'गहाळ — मूल्य भरा',
      missingSelectState: 'गहाळ — स्थिती निवडा',
      unclearConfirm: 'अस्पष्ट — कृपया खात्री करा',
    },
    placeholderNotWritten: 'लिहिलेले नाही',
<<<<<<< HEAD
    footerReady: 'सर्व आवश्यक मूल्यांची खात्री झाली आहे. सिम्युलेशन सुरू झाल्यावर तुम्ही स्लायडर्स बदलून हवे तितके वेळा प्रयोग करू शकता.',
=======
    placeholderOptionalUnknown: 'अज्ञात (ऐच्छिक)',
    footerReady: 'सर्व आवश्यक मूल्यांची खात्री झाली आहे. सिम्युलेशनदरम्यान शून्य AI कॉल्स वापरले जातात.',
>>>>>>> 478f9d3 (UI Refresh and Circuits Improvement)
    footerBlocked: 'सिम्युलेशन उघडण्यापूर्वी हायलाइट केलेल्या प्रत्येक मूल्याची खात्री करा.',
    confirmButton: 'खात्री करा व सिम्युलेशन उघडा',
    assumedFrictionlessLabel: 'विद्यार्थ्याने घर्षणरहित मानले',
    assumedUnitMassLabel: 'विद्यार्थ्याने एकक वस्तुमान मानले',
    assumedGroundLevelLabel: 'विद्यार्थ्याने जमिनीची पातळी मानली',
    indicatorBulbUnknownSource: 'दर्शक बल्ब — रोध अज्ञात (ऐच्छिक)',
    studentEnteredBulbSource: 'विद्यार्थ्याने नोंदवलेले / गृहीत',
    voltageLabel: 'बॅटरी व्होल्टेज (V)',
    resistanceLabel: 'एकूण रोध (R)',
    branchResistanceLabel: (n) => `शाखा ${n} रोध (${branchR(n)})`,
    bulbBranchLabel: (n) => `शाखा ${n} बल्ब (${branchR(n)}, ऐच्छिक)`,
    switchLabel: 'स्विच स्थिती',
    switchOpen: 'उघडा',
    switchClosed: 'बंद',
    invalidVoltage: 'व्होल्टेज आवश्यक (> 0–24 V)',
    invalidResistance: 'रोध आवश्यक (0.1–1000 Ω)',
    invalidSwitch: 'उघडा किंवा बंद निवडा',
  },
  hi: {
    stepKicker: 'चरण 2 / 5 · पढ़े गए मानों का सत्यापन',
    heading: 'पुष्टि करें कि Gemini ने आपके आरेख से क्या पढ़ा',
    uploadDifferent: 'दूसरी छवि अपलोड करें',
    ambiguousTitle: 'आरेख अस्पष्ट लग रहा है',
    unsupportedTitle: 'इस MVP में यह आरेख प्रकार समर्थित नहीं है',
    unsupportedFallback:
      'KalaKriti अभी आनत तल, सरल लोलक, प्रक्षेप्य गति और श्रेणी (series) या समानांतर (parallel, अधिकतम 5 शाखाओं तक) विद्युत परिपथ को समर्थन देता है। 6 या अधिक शाखाओं वाले परिपथ, मिश्रित श्रेणी-समानांतर परिपथ और अन्य घटक समर्थित नहीं हैं।',
    chooseAnother: 'दूसरी छवि चुनें',
    geminiReadingPrefix: 'Gemini पठन',
    confidenceLabel: 'विश्वसनीयता',
    paramCol: 'पैरामीटर',
    valueCol: 'मान',
    sourceCol: 'स्रोत',
    diagramTypeRow: 'आरेख का प्रकार',
    archetypeLabels: {
      inclined_plane: 'आनत तल',
      simple_pendulum: 'सरल लोलक',
      projectile: 'प्रक्षेप्य गति',
      electric_circuit: 'विद्युत परिपथ (श्रेणी)',
    },
    parallelArchetypeLabel: 'विद्युत परिपथ (समानांतर)',
    provenance: {
      readFromDiagram: 'आरेख से पढ़ा गया',
      editedByStudent: 'छात्र द्वारा संपादित',
      enteredByStudent: 'छात्र द्वारा दर्ज',
      missingEnterValue: 'अनुपस्थित — मान दर्ज करें',
      missingSelectState: 'अनुपस्थित — स्थिति चुनें',
      unclearConfirm: 'अस्पष्ट — कृपया पुष्टि करें',
    },
    placeholderNotWritten: 'लिखा नहीं गया',
<<<<<<< HEAD
    footerReady: 'सभी आवश्यक मानों की पुष्टि हो गई है। सिमुलेशन खुलने पर आप स्लाइडर बदलकर जितनी बार चाहें प्रयोग कर सकते हैं।',
=======
    placeholderOptionalUnknown: 'अज्ञात (वैकल्पिक)',
    footerReady: 'सभी आवश्यक मानों की पुष्टि हो गई है। सिमुलेशन के दौरान शून्य AI कॉल होती हैं।',
>>>>>>> 478f9d3 (UI Refresh and Circuits Improvement)
    footerBlocked: 'सिमुलेशन खोलने से पहले हाइलाइट किए गए हर मान की पुष्टि करें।',
    confirmButton: 'पुष्टि करें और सिमुलेशन खोलें',
    assumedFrictionlessLabel: 'छात्र द्वारा घर्षणरहित माना गया',
    assumedUnitMassLabel: 'छात्र द्वारा इकाई द्रव्यमान माना गया',
    assumedGroundLevelLabel: 'छात्र द्वारा ज़मीन का स्तर माना गया',
    indicatorBulbUnknownSource: 'संकेतक बल्ब — प्रतिरोध अज्ञात (वैकल्पिक)',
    studentEnteredBulbSource: 'छात्र द्वारा दर्ज / माना गया',
    voltageLabel: 'बैटरी वोल्टेज (V)',
    resistanceLabel: 'कुल प्रतिरोध (R)',
    branchResistanceLabel: (n) => `शाखा ${n} प्रतिरोध (${branchR(n)})`,
    bulbBranchLabel: (n) => `शाखा ${n} बल्ब (${branchR(n)}, वैकल्पिक)`,
    switchLabel: 'स्विच की स्थिति',
    switchOpen: 'खुला',
    switchClosed: 'बंद',
    invalidVoltage: 'वोल्टेज आवश्यक (> 0–24 V)',
    invalidResistance: 'प्रतिरोध आवश्यक (0.1–1000 Ω)',
    invalidSwitch: 'खुला या बंद चुनें',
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

export const CIRCUIT_UI_COPY: Record<Lang, CircuitUiLocaleCopy> = {
  en: {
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
  },
  mr: {
    statusPaused: 'थांबवले',
    statusSwitchOpen: 'विद्युत प्रवाह नाही: स्विच उघडा आहे',
    statusCurrentFlowing: 'विद्युत प्रवाह सुरू आहे',
    statusPrePlay: 'अंदाज निवडा आणि सुरू करा दाबा',
    currentLabel: 'विद्युत प्रवाह (I = V/R)',
    powerLabel: 'शक्ती (P = V × I)',
    bulbStateLabel: 'बल्ब',
    switchStateLabel: 'स्विच',
    bulbOn: 'चालू',
    bulbOff: 'बंद',
    switchOpen: 'उघडा',
    switchClosed: 'बंद',
    loopTypeLabel: 'लूपचा प्रकार',
    loopTypeSeries: 'श्रेणी लूप',
    loopTypeParallel: (count) => `समांतर (${count} शाखा)`,
    voltageSliderLabel: 'बॅटरी व्होल्टेज (V)',
    resistanceSliderLabel: 'एकूण रोध (R)',
    branchSliderLabel: (n) => `शाखा ${n} रोध (${branchR(n)})`,
    branchResistancesSummaryLabel: 'शाखा रोध',
    eqResistanceLabel: 'समतुल्य रोध (R_eq)',
    branchCurrentsLabel: 'शाखा प्रवाह',
    totalCurrentLabel: 'एकूण प्रवाह (I)',
    circuitSwitchLabel: 'परिपथ स्विच',
    switchLockedHint: 'स्विच चालवण्यासाठी अंदाज निवडा आणि सुरू करा दाबा.',
    teachBackPlaceholder:
      'विद्युत प्रवाहाला बंद लूप का लागतो, I = V/R मुळे प्रवाह कसा बदलतो आणि श्रेणी परिपथात बल्ब प्रवाह वापरून संपवत नसल्याने सर्वत्र सारखाच प्रवाह का असतो ते समजावा...',
    parallelTeachBackPlaceholder:
      'सर्व शाखांवर समान व्होल्टेज V का असते, एकूण प्रवाह I_total = I₁ + I₂ + … असा कसा विभागला जातो आणि एका शाखेचा रोध बदलल्यास इतर शाखांवर परिणाम का होत नाही ते समजावा...',
    extractFailed: 'आकृती वाचता आली नाही. कृपया अधिक स्पष्ट प्रतिमा वापरून पहा.',
    teachBackFailed: 'सध्या तुमच्या स्पष्टीकरणाचे मूल्यांकन करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
    batteryShortLabel: 'बॅटरी',
    resistorShortLabel: 'रोधक',
    bulbShortLabel: 'बल्ब',
    switchShortLabel: 'स्विच',
    branchShortLabel: (n) => `शाखा ${n}`,
    unknownValue: 'अज्ञात',
    statusFlowingUnknownTotals: 'प्रवाह सुरू · एकूण मान अज्ञात',
    optionalBulbInputHint: 'ऐच्छिक: एकूण मान पाहण्यासाठी बल्ब R नोंदवा',
    optionalBulbApply: 'लागू करा',
    optionalBulbClear: 'अज्ञात ठेवा',
    studentAssumedBulbBadge: (nums) =>
      nums.length === 1
        ? `शाखा ${nums[0]} बल्ब R विद्यार्थ्याने नोंदवले/गृहीत`
        : `शाखा ${nums.join(', ')} बल्ब R विद्यार्थ्याने नोंदवले/गृहीत`,
  },
  hi: {
    statusPaused: 'रुका हुआ',
    statusSwitchOpen: 'कोई धारा नहीं: स्विच खुला है',
    statusCurrentFlowing: 'धारा प्रवाहित हो रही है',
    statusPrePlay: 'अनुमान लगाएं और चलाएं दबाएं',
    currentLabel: 'धारा (I = V/R)',
    powerLabel: 'शक्ति (P = V × I)',
    bulbStateLabel: 'बल्ब',
    switchStateLabel: 'स्विच',
    bulbOn: 'चालू',
    bulbOff: 'बंद',
    switchOpen: 'खुला',
    switchClosed: 'बंद',
    loopTypeLabel: 'लूप का प्रकार',
    loopTypeSeries: 'श्रेणी लूप',
    loopTypeParallel: (count) => `समानांतर (${count} शाखाएं)`,
    voltageSliderLabel: 'बैटरी वोल्टेज (V)',
    resistanceSliderLabel: 'कुल प्रतिरोध (R)',
    branchSliderLabel: (n) => `शाखा ${n} प्रतिरोध (${branchR(n)})`,
    branchResistancesSummaryLabel: 'शाखा प्रतिरोध',
    eqResistanceLabel: 'समतुल्य प्रतिरोध (R_eq)',
    branchCurrentsLabel: 'शाखा धाराएं',
    totalCurrentLabel: 'कुल धारा (I)',
    circuitSwitchLabel: 'परिपथ स्विच',
    switchLockedHint: 'स्विच चलाने के लिए अनुमान चुनें और चलाएं दबाएं।',
    teachBackPlaceholder:
      'समझाएं कि धारा के लिए बंद लूप क्यों ज़रूरी है, I = V/R से धारा कैसे बदलती है, और श्रेणी परिपथ में बल्ब धारा को खर्च नहीं करता इसलिए हर जगह धारा समान क्यों रहती है...',
    parallelTeachBackPlaceholder:
      'समझाएं कि सभी शाखाओं पर समान वोल्टेज V क्यों होता है, कुल धारा I_total = I₁ + I₂ + … शाखाओं में कैसे बँटती है, और एक शाखा का प्रतिरोध बदलने पर अन्य शाखाओं पर असर क्यों नहीं पड़ता...',
    extractFailed: 'आरेख पढ़ा नहीं जा सका। कृपया अधिक स्पष्ट छवि आज़माएं।',
    teachBackFailed: 'अभी आपकी व्याख्या का मूल्यांकन नहीं हो सका। कृपया पुनः प्रयास करें।',
    batteryShortLabel: 'बैटरी',
    resistorShortLabel: 'प्रतिरोधक',
    bulbShortLabel: 'बल्ब',
    switchShortLabel: 'स्विच',
    branchShortLabel: (n) => `शाखा ${n}`,
    unknownValue: 'अज्ञात',
    statusFlowingUnknownTotals: 'धारा प्रवाहित · कुल मान अज्ञात',
    optionalBulbInputHint: 'वैकल्पिक: कुल मान देखने के लिए बल्ब R दर्ज करें',
    optionalBulbApply: 'लागू करें',
    optionalBulbClear: 'अज्ञात रखें',
    studentAssumedBulbBadge: (nums) =>
      nums.length === 1
        ? `शाखा ${nums[0]} बल्ब R छात्र द्वारा दर्ज/माना गया`
        : `शाखाएं ${nums.join(', ')} बल्ब R छात्र द्वारा दर्ज/माना गया`,
  },
};

export interface VoiceTeachBackCopy {
  typeTab: string;
  speakTab: string;
  privacyLine: string;
  startRecording: string;
  stopRecording: string;
  recordingNow: string;
  timerHint: string;
  autoStoppedNotice: string;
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

export const VOICE_TEACH_BACK_COPY: Record<Lang, VoiceTeachBackCopy> = {
  en: {
    typeTab: 'Type',
    speakTab: 'Speak',
    privacyLine:
      'Your voice is sent to Google Gemini to transcribe and check your explanation. KalaKriti does not store your recording.',
    startRecording: 'Start recording',
    stopRecording: 'Stop recording',
    recordingNow: 'Recording…',
    timerHint: '3s minimum · 45s auto-stop',
    autoStoppedNotice:
      'Stopped automatically at 45 seconds. Listen to your preview, then click "Check my explanation".',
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
    detectedLanguageLabels: {
      en: 'English',
      hi: 'Hindi',
      mr: 'Marathi',
      mixed: 'Mixed language',
    },
    inconclusiveBadge: 'No score recorded · Not marked wrong',
    inconclusiveTitle: "We couldn't hear your explanation clearly",
    inconclusiveNoSpeech: 'No intelligible speech was detected in this recording.',
    recordAgain: 'Record again',
    typeInstead: 'Type your explanation',
  },
  mr: {
    typeTab: 'टाइप करा',
    speakTab: 'बोला',
    privacyLine:
      'तुमचा आवाज प्रतिलेखन करण्यासाठी आणि तुमचे स्पष्टीकरण तपासण्यासाठी Google Gemini कडे पाठवला जातो. KalaKriti तुमचे रेकॉर्डिंग साठवत नाही.',
    startRecording: 'रेकॉर्डिंग सुरू करा',
    stopRecording: 'रेकॉर्डिंग थांबवा',
    recordingNow: 'रेकॉर्ड होत आहे…',
    timerHint: 'किमान 3 सेकंद · 45 सेकंदांवर आपोआप थांबेल',
    autoStoppedNotice:
      '45 सेकंदांवर रेकॉर्डिंग आपोआप थांबले. प्रीव्ह्यू ऐका आणि तयार झाल्यावर "माझे स्पष्टीकरण तपासा" दाबा.',
    tooShortNotice: 'कृपया किमान 3 सेकंद बोला जेणेकरून तुमचे स्पष्टीकरण नीट ऐकू येईल.',
    fileTooLargeNotice:
      'हे रेकॉर्डिंग 5 MB मर्यादेपेक्षा मोठे आहे. कृपया लहान स्पष्टीकरण रेकॉर्ड करा किंवा टाइप करा.',
    previewLabel: 'रेकॉर्डिंग प्रीव्ह्यू',
    reRecord: 'पुन्हा रेकॉर्ड करा',
    checkMyExplanation: 'माझे स्पष्टीकरण तपासा',
    checkingExplanation: 'तुमचे स्पष्टीकरण तपासत आहे…',
    unsupportedBrowser:
      'या ब्राउझरमध्ये व्हॉइस रेकॉर्डिंग समर्थित नाही. तुम्ही तुमचे स्पष्टीकरण खाली टाइप करू शकता.',
    permissionDenied:
      'मायक्रोफोनची परवानगी नाकारली गेली आहे. बोलण्यासाठी ब्राउझर सेटिंग्जमध्ये माइकला परवानगी द्या, किंवा तुमचे स्पष्टीकरण खाली टाइप करा.',
    micUnavailable:
      'सध्या मायक्रोफोन उपलब्ध झाला नाही. तुम्ही तुमचे स्पष्टीकरण खाली टाइप करू शकता.',
    tryMicAgain: 'मायक्रोफोन पुन्हा तपासा',
    typedFallbackHeading: 'त्याऐवजी तुमचे स्पष्टीकरण टाइप करा',
    switchToType: 'त्याऐवजी टाइप करा',
    weHeardLabel: 'आम्हाला ऐकू आले:',
    editTranscriptAndRecheck: 'मजकूर संपादित करून पुन्हा तपासा',
    partialClarityBadge: 'काही शब्द अस्पष्ट असू शकतात — गरज असल्यास संपादित करून पुन्हा तपासा',
    detectedLanguageLabels: {
      en: 'English',
      hi: 'हिंदी',
      mr: 'मराठी',
      mixed: 'मिश्र भाषा',
    },
    inconclusiveBadge: 'गुण नोंदवलेले नाहीत · चुकीचे मानलेले नाही',
    inconclusiveTitle: 'तुमचे स्पष्टीकरण स्पष्टपणे ऐकू आले नाही',
    inconclusiveNoSpeech: 'या रेकॉर्डिंगमध्ये स्पष्ट आवाज आढळला नाही.',
    recordAgain: 'पुन्हा रेकॉर्ड करा',
    typeInstead: 'तुमचे स्पष्टीकरण टाइप करा',
  },
  hi: {
    typeTab: 'टाइप करें',
    speakTab: 'बोलें',
    privacyLine:
      'आपकी आवाज़ को ट्रांसक्राइब करने और आपकी व्याख्या जाँचने के लिए Google Gemini को भेजा जाता है। KalaKriti आपकी रिकॉर्डिंग स्टोर नहीं करता।',
    startRecording: 'रिकॉर्डिंग शुरू करें',
    stopRecording: 'रिकॉर्डिंग रोकें',
    recordingNow: 'रिकॉर्ड हो रहा है…',
    timerHint: 'कम से कम 3 सेकंड · 45 सेकंड पर ऑटो-स्टॉप',
    autoStoppedNotice:
      '45 सेकंड पर रिकॉर्डिंग अपने-आप रुक गई। प्रीव्यू सुनें और तैयार होने पर "मेरी व्याख्या जाँचें" दबाएं।',
    tooShortNotice: 'कृपया कम से कम 3 सेकंड बोलें ताकि हम आपकी व्याख्या साफ सुन सकें।',
    fileTooLargeNotice:
      'यह रिकॉर्डिंग 5 MB सीमा से बड़ी है। कृपया छोटी व्याख्या रिकॉर्ड करें या टाइप करें।',
    previewLabel: 'प्लेबैक प्रीव्यू',
    reRecord: 'दोबारा रिकॉर्ड करें',
    checkMyExplanation: 'मेरी व्याख्या जाँचें',
    checkingExplanation: 'आपकी व्याख्या जाँच रहे हैं…',
    unsupportedBrowser:
      'इस ब्राउज़र में वॉइस रिकॉर्डिंग समर्थित नहीं है। आप इसके बजाय अपनी व्याख्या नीचे टाइप कर सकते हैं।',
    permissionDenied:
      'माइक्रोफ़ोन की अनुमति अस्वीकार की गई। बोलकर समझाने के लिए ब्राउज़र सेटिंग्स में माइक की अनुमति दें, या नीचे टाइप करें।',
    micUnavailable:
      'अभी माइक्रोफ़ोन उपलब्ध नहीं हो सका। आप इसके बजाय अपनी व्याख्या नीचे टाइप कर सकते हैं।',
    tryMicAgain: 'माइक्रोफ़ोन फिर से आज़माएं',
    typedFallbackHeading: 'इसके बजाय अपनी व्याख्या टाइप करें',
    switchToType: 'इसके बजाय टाइप करें',
    weHeardLabel: 'हमने सुना:',
    editTranscriptAndRecheck: 'ट्रांसक्रिप्ट संपादित कर फिर से जाँचें',
    partialClarityBadge: 'कुछ शब्द अस्पष्ट हो सकते हैं — ज़रूरत हो तो संपादित कर फिर से जाँचें',
    detectedLanguageLabels: {
      en: 'English',
      hi: 'हिंदी',
      mr: 'मराठी',
      mixed: 'मिश्रित भाषा',
    },
    inconclusiveBadge: 'कोई स्कोर दर्ज नहीं · गलत नहीं माना गया',
    inconclusiveTitle: 'हम आपकी व्याख्या साफ नहीं सुन सके',
    inconclusiveNoSpeech: 'इस रिकॉर्डिंग में स्पष्ट आवाज़ नहीं मिली।',
    recordAgain: 'फिर से रिकॉर्ड करें',
    typeInstead: 'अपनी व्याख्या टाइप करें',
  },
};
