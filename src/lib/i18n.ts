import type { ArchetypeId } from './physics';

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
    ArchetypeId,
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
    sandboxKicker: 'Interactive Matter.js sandbox',
    sandboxTitle: 'From pencil sketch to live physics',
    sandboxSub:
      'Switch between the three MVP mechanics archetypes. Toggle the notebook overlay to inspect how parsed geometry maps to real Matter.js bodies and unit-tested TypeScript equations.',
    sketchModeLabel: 'Notebook sketch',
    vectorsLabel: 'Force vectors',
    playLabel: 'Play',
    pauseLabel: 'Pause',
    resetLabel: 'Reset',
    verifyHint: 'Parsed values are always editable; missing values stay blank instead of guessed',
    offlineBadge: 'Offline demo mode · 0 AI calls while simulating',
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
    },
    pipelineKicker: 'The KalaKriti pipeline',
    pipelineTitle: 'Two Gemini calls, one complete learning loop',
    pipelineSub: 'Gemini 4 interprets and assesses, deterministic code calculates, and Matter.js simulates',
    pipelineNote: '2 AI calls per first-pass session · 0 extra calls for editing, simulation, and replay',
    pipelineSteps: [
      {
        step: '01 · Input',
        title: 'Notebook photo',
        body: 'Snap a handwritten mechanics diagram. Choose English, मराठी, or हिंदी.',
        tag: 'Student sketch',
        tone: 'paper',
      },
      {
        step: 'Gemini call 1 · Vision',
        title: 'Structured parse',
        body: 'Classifies the archetype, reads symbols and values, and writes a plain explanation in the chosen language.',
        tag: 'Returns validated JSON',
        tone: 'copper',
      },
      {
        step: '02 · Verify',
        title: 'Confirm values',
        body: 'Student edits parsed numbers directly. Missing values stay null and unsupported sketches are safely rejected.',
        tag: 'No AI call',
        tone: 'paper',
      },
      {
        step: '03 · Sandbox',
        title: 'Live physics',
        body: 'Matter.js bodies and unit-tested TypeScript equations. Sliders, play/pause, and real-time force vectors.',
        tag: 'No AI call',
        tone: 'vector',
      },
      {
        step: 'Gemini call 2 · Assess',
        title: 'Concept check',
        body: '10 seconds of voice or typed teach-back, evaluated on 3 criteria against the live simulation state.',
        tag: 'Retry = 1 new call',
        tone: 'copper',
      },
    ],
    verdictLabels: {
      demonstrated: 'Demonstrated',
      partial: 'Partially understood',
      misconception: 'Misconception',
    },
    resultLead: '04 · Outcome',
    resultBody: '→ clear correction in the student’s language + one concrete experiment to try next',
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
    sandboxKicker: 'थेट Matter.js प्रयोगशाळा',
    sandboxTitle: 'पेन्सिलच्या आकृतीपासून जिवंत प्रयोगापर्यंत',
    sandboxSub:
      'तीनही MVP प्रकारांपैकी कोणताही निवडा. ‘वहीतील आकृती’ बटण दाबून हाताने काढलेल्या रेषा खऱ्या Matter.js गतीशी कशा जोडल्या जातात ते पहा.',
    sketchModeLabel: 'वहीतील आकृती',
    vectorsLabel: 'बल बाण',
    playLabel: 'सुरू करा',
    pauseLabel: 'थांबवा',
    resetLabel: 'पुन्हा सेट',
    verifyHint: 'वाचलेली मूल्ये नेहमी संपादित करता येतात; नसलेली मूल्ये अंदाजाने भरली जात नाहीत',
    offlineBadge: 'ऑफलाइन डेमो मोड · प्रयोगादरम्यान 0 AI कॉल्स',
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
    },
    pipelineKicker: 'KalaKriti कार्यप्रणाली',
    pipelineTitle: 'दोन Gemini कॉल्स, एक पूर्ण शिकण्याचे चक्र',
    pipelineSub: 'Gemini 4 ओळखते आणि तपासते, निश्चित कोड गणित करतो आणि Matter.js प्रयोग दाखवते',
    pipelineNote: 'प्रति सत्र फक्त 2 AI कॉल्स · बदल, प्रयोग आणि रिप्लेसाठी 0 अतिरिक्त कॉल्स',
    pipelineSteps: [
      {
        step: '01 · इनपुट',
        title: 'वहीतील फोटो',
        body: 'हाताने काढलेल्या आकृतीचा फोटो घ्या. English, मराठी किंवा हिंदी निवडा.',
        tag: 'विद्यार्थ्याची आकृती',
        tone: 'paper',
      },
      {
        step: 'Gemini call 1 · Vision',
        title: 'रचित विश्लेषण',
        body: 'आकृतीचा प्रकार ओळखून चिन्हे व मूल्ये वाचते आणि विद्यार्थ्यांच्या भाषेत समजावून सांगते.',
        tag: 'प्रमाणित JSON',
        tone: 'copper',
      },
      {
        step: '02 · पडताळणी',
        title: 'मूल्यांची खात्री',
        body: 'विद्यार्थी आकडे बदलू शकतो. नसलेली मूल्ये null राहतात आणि असमर्थित आकृत्या सुरक्षितपणे नाकारल्या जातात.',
        tag: 'AI कॉल नाही',
        tone: 'paper',
      },
      {
        step: '03 · प्रयोगशाळा',
        title: 'थेट भौतिकशास्त्र',
        body: 'Matter.js आणि TypeScript समीकरणे. स्लायडर्स, सुरू/थांबवा आणि थेट बल बाण.',
        tag: 'AI कॉल नाही',
        tone: 'vector',
      },
      {
        step: 'Gemini call 2 · मूल्यांकन',
        title: 'संकल्पना तपासणी',
        body: '10 सेकंद आवाज किंवा मजकूर स्पष्टीकरण, थेट प्रयोगाच्या आधारे 3 निकषांवर तपासले जाते.',
        tag: 'पुन्हा प्रयत्न = 1 नवीन कॉल',
        tone: 'copper',
      },
    ],
    verdictLabels: {
      demonstrated: 'संकल्पना स्पष्ट',
      partial: 'अंशतः समजले',
      misconception: 'गैरसमज',
    },
    resultLead: '04 · निष्कर्ष',
    resultBody: '→ विद्यार्थ्यांच्या भाषेत दुरुस्ती + पुढचा एक सोपा प्रयोग',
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
    sandboxKicker: 'इंटरैक्टिव Matter.js सैंडबॉक्स',
    sandboxTitle: 'पेंसिल स्केच से लाइव भौतिकी तक',
    sandboxSub:
      'तीनों MVP मॉडल में से कोई चुनें। ‘कॉपी स्केच’ टॉगल करके देखें कि हाथ की रेखाएं वास्तविक Matter.js गति और सटीक समीकरणों से कैसे जुड़ती हैं।',
    sketchModeLabel: 'कॉपी स्केच',
    vectorsLabel: 'बल सदिश',
    playLabel: 'चलाएं',
    pauseLabel: 'रोकें',
    resetLabel: 'रीसेट',
    verifyHint: 'पढ़े गए मान हमेशा संपादनीय हैं; अनुपलब्ध मान खाली रहते हैं',
    offlineBadge: 'ऑफलाइन डेमो मोड · प्रयोग के दौरान 0 AI कॉल',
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
    },
    pipelineKicker: 'KalaKriti पाइपलाइन',
    pipelineTitle: 'दो Gemini कॉल, एक पूरा सीखने का चक्र',
    pipelineSub: 'Gemini 4 समझता और आकलन करता है, निश्चित कोड गणना करता है और Matter.js प्रयोग चलाता है',
    pipelineNote: 'प्रति सत्र केवल 2 AI कॉल · बदलाव, प्रयोग और रीप्ले के लिए 0 अतिरिक्त कॉल',
    pipelineSteps: [
      {
        step: '01 · इनपुट',
        title: 'कॉपी की फ़ोटो',
        body: 'हाथ से बने आरेख की फ़ोटो लें। English, मराठी या हिंदी चुनें।',
        tag: 'छात्र का स्केच',
        tone: 'paper',
      },
      {
        step: 'Gemini call 1 · Vision',
        title: 'संरचित पार्स',
        body: 'आरेख का प्रकार पहचानता है, चिह्न व मान पढ़ता है और छात्र की भाषा में समझाता है।',
        tag: 'मान्य JSON आउटपुट',
        tone: 'copper',
      },
      {
        step: '02 · सत्यापन',
        title: 'मान की पुष्टि',
        body: 'छात्र संख्याएं संपादित कर सकता है। अनुपलब्ध मान null रहते हैं और असमर्थित चित्र सुरक्षित रूप से अस्वीकार होते हैं।',
        tag: 'कोई AI कॉल नहीं',
        tone: 'paper',
      },
      {
        step: '03 · सैंडबॉक्स',
        title: 'लाइव भौतिकी',
        body: 'Matter.js और TypeScript समीकरण। स्लाइडर, चलाएं/रोकें और लाइव बल सदिश।',
        tag: 'कोई AI कॉल नहीं',
        tone: 'vector',
      },
      {
        step: 'Gemini call 2 · आकलन',
        title: 'अवधारणा जांच',
        body: '10 सेकंड की आवाज़ या लेखन व्याख्या, लाइव स्थिति के विरुद्ध 3 मानदंडों पर आकलित।',
        tag: 'पुनः प्रयास = 1 नई कॉल',
        tone: 'copper',
      },
    ],
    verdictLabels: {
      demonstrated: 'समझ स्पष्ट',
      partial: 'आंशिक समझ',
      misconception: 'भ्रम',
    },
    resultLead: '04 · परिणाम',
    resultBody: '→ छात्र की भाषा में स्पष्ट सुधार + अगला एक सरल प्रयोग',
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
  provenance: {
    readFromDiagram: string;
    editedByStudent: string;
    enteredByStudent: string;
    missingEnterValue: string;
    missingSelectState: string;
    unclearConfirm: string;
  };
  placeholderNotWritten: string;
  footerReady: string;
  footerBlocked: string;
  confirmButton: string;
  assumedFrictionlessLabel: string;
  assumedUnitMassLabel: string;
  assumedGroundLevelLabel: string;
  voltageLabel: string;
  resistanceLabel: string;
  switchLabel: string;
  switchOpen: string;
  switchClosed: string;
  invalidVoltage: string;
  invalidResistance: string;
  invalidSwitch: string;
}

export const VERIFY_COPY: Record<Lang, VerifyLocaleCopy> = {
  en: {
    stepKicker: 'Step 2 of 5 · Verify Extracted Values',
    heading: 'Confirm what Gemini read from your diagram',
    uploadDifferent: 'Upload a different image',
    ambiguousTitle: 'Diagram looks ambiguous',
    unsupportedTitle: 'Diagram type not supported in this MVP',
    unsupportedFallback:
      'KalaKriti currently supports inclined plane, simple pendulum, projectile motion, and single-loop series electric circuit diagrams. Parallel circuits and other components are not supported yet.',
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
    provenance: {
      readFromDiagram: 'Read from diagram',
      editedByStudent: 'Edited by student',
      enteredByStudent: 'Entered by student',
      missingEnterValue: 'Missing — enter value',
      missingSelectState: 'Missing, select state',
      unclearConfirm: 'Unclear — please confirm',
    },
    placeholderNotWritten: 'Not written',
    footerReady: 'All required values confirmed. Zero AI calls are used during simulation.',
    footerBlocked: 'Confirm every highlighted value before opening the simulation.',
    confirmButton: 'Confirm & Open Simulation',
    assumedFrictionlessLabel: 'Assumed frictionless by student',
    assumedUnitMassLabel: 'Assumed unit mass by student',
    assumedGroundLevelLabel: 'Assumed ground level by student',
    voltageLabel: 'Battery voltage (V)',
    resistanceLabel: 'Total resistance (R)',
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
      'KalaKriti सध्या उतरता पृष्ठभाग, साधा लंबक, प्रक्षेप्य गती आणि एकच लूप असलेला श्रेणी (series) विद्युत परिपथ यांना समर्थन देते. समांतर (parallel) परिपथ आणि इतर घटक समर्थित नाहीत.',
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
    provenance: {
      readFromDiagram: 'आकृतीतून वाचले',
      editedByStudent: 'विद्यार्थ्याने बदलले',
      enteredByStudent: 'विद्यार्थ्याने भरले',
      missingEnterValue: 'गहाळ — मूल्य भरा',
      missingSelectState: 'गहाळ — स्थिती निवडा',
      unclearConfirm: 'अस्पष्ट — कृपया खात्री करा',
    },
    placeholderNotWritten: 'लिहिलेले नाही',
    footerReady: 'सर्व आवश्यक मूल्यांची खात्री झाली आहे. सिम्युलेशनदरम्यान शून्य AI कॉल्स वापरले जातात.',
    footerBlocked: 'सिम्युलेशन उघडण्यापूर्वी हायलाइट केलेल्या प्रत्येक मूल्याची खात्री करा.',
    confirmButton: 'खात्री करा व सिम्युलेशन उघडा',
    assumedFrictionlessLabel: 'विद्यार्थ्याने घर्षणरहित मानले',
    assumedUnitMassLabel: 'विद्यार्थ्याने एकक वस्तुमान मानले',
    assumedGroundLevelLabel: 'विद्यार्थ्याने जमिनीची पातळी मानली',
    voltageLabel: 'बॅटरी व्होल्टेज (V)',
    resistanceLabel: 'एकूण रोध (R)',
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
      'KalaKriti अभी आनत तल, सरल लोलक, प्रक्षेप्य गति और एकल-लूप श्रेणी (series) विद्युत परिपथ को समर्थन देता है। समांतर (parallel) परिपथ और अन्य घटक समर्थित नहीं हैं।',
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
    provenance: {
      readFromDiagram: 'आरेख से पढ़ा गया',
      editedByStudent: 'छात्र द्वारा संपादित',
      enteredByStudent: 'छात्र द्वारा दर्ज',
      missingEnterValue: 'अनुपस्थित — मान दर्ज करें',
      missingSelectState: 'अनुपस्थित — स्थिति चुनें',
      unclearConfirm: 'अस्पष्ट — कृपया पुष्टि करें',
    },
    placeholderNotWritten: 'लिखा नहीं गया',
    footerReady: 'सभी आवश्यक मानों की पुष्टि हो गई है। सिमुलेशन के दौरान शून्य AI कॉल होती हैं।',
    footerBlocked: 'सिमुलेशन खोलने से पहले हाइलाइट किए गए हर मान की पुष्टि करें।',
    confirmButton: 'पुष्टि करें और सिमुलेशन खोलें',
    assumedFrictionlessLabel: 'छात्र द्वारा घर्षणरहित माना गया',
    assumedUnitMassLabel: 'छात्र द्वारा इकाई द्रव्यमान माना गया',
    assumedGroundLevelLabel: 'छात्र द्वारा ज़मीन का स्तर माना गया',
    voltageLabel: 'बैटरी वोल्टेज (V)',
    resistanceLabel: 'कुल प्रतिरोध (R)',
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
  voltageSliderLabel: string;
  resistanceSliderLabel: string;
  circuitSwitchLabel: string;
  switchLockedHint: string;
  teachBackPlaceholder: string;
  extractFailed: string;
  teachBackFailed: string;
  batteryShortLabel: string;
  resistorShortLabel: string;
  bulbShortLabel: string;
  switchShortLabel: string;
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
    voltageSliderLabel: 'Battery voltage (V)',
    resistanceSliderLabel: 'Total resistance (R)',
    circuitSwitchLabel: 'Circuit switch',
    switchLockedHint: 'Select a prediction and press Play to operate the switch.',
    teachBackPlaceholder:
      'Explain why current needs a closed loop, how I = V/R changes current, and why the same current flows everywhere in series instead of being used up by the bulb...',
    extractFailed: 'Could not read the diagram. Please try a clearer image.',
    teachBackFailed: 'Could not evaluate your explanation right now. Please try again.',
    batteryShortLabel: 'Battery',
    resistorShortLabel: 'Resistor',
    bulbShortLabel: 'Bulb',
    switchShortLabel: 'Switch',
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
    voltageSliderLabel: 'बॅटरी व्होल्टेज (V)',
    resistanceSliderLabel: 'एकूण रोध (R)',
    circuitSwitchLabel: 'परिपथ स्विच',
    switchLockedHint: 'स्विच चालवण्यासाठी अंदाज निवडा आणि सुरू करा दाबा.',
    teachBackPlaceholder:
      'विद्युत प्रवाहाला बंद लूप का लागतो, I = V/R मुळे प्रवाह कसा बदलतो आणि श्रेणी परिपथात बल्ब प्रवाह वापरून संपवत नसल्याने सर्वत्र सारखाच प्रवाह का असतो ते समजावा...',
    extractFailed: 'आकृती वाचता आली नाही. कृपया अधिक स्पष्ट प्रतिमा वापरून पहा.',
    teachBackFailed: 'सध्या तुमच्या स्पष्टीकरणाचे मूल्यांकन करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
    batteryShortLabel: 'बॅटरी',
    resistorShortLabel: 'रोधक',
    bulbShortLabel: 'बल्ब',
    switchShortLabel: 'स्विच',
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
    voltageSliderLabel: 'बैटरी वोल्टेज (V)',
    resistanceSliderLabel: 'कुल प्रतिरोध (R)',
    circuitSwitchLabel: 'परिपथ स्विच',
    switchLockedHint: 'स्विच चलाने के लिए अनुमान चुनें और चलाएं दबाएं।',
    teachBackPlaceholder:
      'समझाएं कि धारा के लिए बंद लूप क्यों ज़रूरी है, I = V/R से धारा कैसे बदलती है, और श्रेणी परिपथ में बल्ब धारा को खर्च नहीं करता इसलिए हर जगह धारा समान क्यों रहती है...',
    extractFailed: 'आरेख पढ़ा नहीं जा सका। कृपया अधिक स्पष्ट छवि आज़माएं।',
    teachBackFailed: 'अभी आपकी व्याख्या का मूल्यांकन नहीं हो सका। कृपया पुनः प्रयास करें।',
    batteryShortLabel: 'बैटरी',
    resistorShortLabel: 'प्रतिरोधक',
    bulbShortLabel: 'बल्ब',
    switchShortLabel: 'स्विच',
  },
};
