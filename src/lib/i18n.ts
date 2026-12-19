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
    kicker: 'Gemini 4 Sprints Pune · Education · By Sandesh Torkad',
    heroTitleStart: 'Your physics diagram should ',
    heroTitleAccent: 'move.',
    heroTitleEnd: ' And explain itself.',
    heroSub:
      'KalaKriti turns a handwritten mechanics sketch into a live, vernacular-first Matter.js physics experiment.',
    heroGapLead: 'The gap:',
    heroGapBody:
      'students memorise formulas, never see forces become motion, and nobody checks whether the idea landed.',
    heroMeta: 'No login · English · मराठी · हिंदी · Inclined plane · Pendulum · Projectile motion',
    heroCta: 'Try Live Sandbox',
    heroSecondaryCta: 'See how it works',
    loopItems: [
      { num: '01', title: 'Sketch', desc: 'Snap your notebook diagram with labeled angles and values.' },
      { num: '02', title: 'Experiment', desc: 'Tune real physics parameters with live force vectors.' },
      { num: '03', title: 'Explain', desc: 'Teach it back in your language and surface misconceptions.' },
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
    verifyHint: 'Parsed values are always editable. Missing values stay blank instead of guessed.',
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
    pipelineTitle: 'Two Gemini calls. One complete learning loop.',
    pipelineSub: 'Gemini 4 interprets and assesses. Deterministic code calculates. Matter.js simulates.',
    pipelineNote: '2 AI calls per first-pass session · 0 extra calls for editing, simulation, and replay.',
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
    resultBody: '→ clear correction in the student’s language + one concrete experiment to try next.',
    compareKicker: 'Why build this',
    compareTitle: 'Built for learning, not just handing over answers.',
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
    archTitle: 'Gemini 4 for intelligence. Deterministic code for correctness.',
    ctaTitle: 'Bring KalaKriti to your classroom or study group.',
    ctaSub: 'No student login required. Leave your email to request the sprint demo kit or pilot updates.',
    ctaPlaceholder: 'teacher@school.edu',
    ctaButton: 'Request demo access',
    ctaSuccess: 'Thanks — we recorded your interest for the next KalaKriti pilot cohort.',
    ctaError: 'Please enter a valid email address.',
  },
  mr: {
    kicker: 'Gemini 4 Sprints Pune · शिक्षण · संदेश तोरकड',
    heroTitleStart: 'तुमची भौतिकशास्त्राची आकृती ',
    heroTitleAccent: 'हलली पाहिजे.',
    heroTitleEnd: ' आणि तिने स्वतः समजावून सांगितले पाहिजे.',
    heroSub:
      'KalaKriti तुमच्या वहीतल्या हाताने काढलेल्या यांत्रिकी आकृतीचे थेट, मातृभाषेतील Matter.js प्रयोगात रूपांतर करते.',
    heroGapLead: 'खरी अडचण:',
    heroGapBody:
      'विद्यार्थी सूत्रे पाठ करतात, बलांमुळे गती कशी निर्माण होते ते पाहत नाहीत आणि संकल्पना समजली का हे कोणीही तपासत नाही.',
    heroMeta: 'लॉगिन नाही · English · मराठी · हिंदी · उतरता पृष्ठभाग · लंबक · प्रक्षेप्य गती',
    heroCta: 'थेट प्रयोग करून पहा',
    heroSecondaryCta: 'हे कसे चालते',
    loopItems: [
      { num: '01', title: 'आकृती काढा', desc: 'कोन आणि मूल्यांसह वहीतील आकृतीचा फोटो काढा.' },
      { num: '02', title: 'प्रयोग करा', desc: 'खरी भौतिक मूल्ये बदलून बल बाण थेट पहा.' },
      { num: '03', title: 'समजावून सांगा', desc: 'स्वतःच्या भाषेत समजावा आणि गैरसमज शोधून काढा.' },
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
    verifyHint: 'वाचलेली मूल्ये नेहमी संपादित करता येतात. नसलेली मूल्ये अंदाजाने भरली जात नाहीत.',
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
    pipelineTitle: 'दोन Gemini कॉल्स. एक पूर्ण शिकण्याचे चक्र.',
    pipelineSub: 'Gemini 4 ओळखते आणि तपासते. निश्चित कोड गणित करतो. Matter.js प्रयोग दाखवते.',
    pipelineNote: 'प्रति सत्र फक्त 2 AI कॉल्स · बदल, प्रयोग आणि रिप्लेसाठी 0 अतिरिक्त कॉल्स.',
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
    resultBody: '→ विद्यार्थ्यांच्या भाषेत दुरुस्ती + पुढचा एक सोपा प्रयोग.',
    compareKicker: 'का बनवले',
    compareTitle: 'उत्तर देण्यासाठी नाही, तर समजण्यासाठी.',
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
    archTitle: 'बुद्धिमत्तेसाठी Gemini 4. अचूकतेसाठी निश्चित कोड.',
    ctaTitle: 'तुमच्या वर्गात किंवा अभ्यास गटात KalaKriti आणा.',
    ctaSub: 'विद्यार्थ्यांसाठी लॉगिनची गरज नाही. डेमो किट किंवा पायलट माहितीसाठी ईमेल नोंदवा.',
    ctaPlaceholder: 'teacher@school.edu',
    ctaButton: 'डेमो प्रवेश मागा',
    ctaSuccess: 'धन्यवाद — पुढील KalaKriti पायलटसाठी तुमची नोंद घेतली आहे.',
    ctaError: 'कृपया वैध ईमेल पत्ता प्रविष्ट करा.',
  },
  hi: {
    kicker: 'Gemini 4 Sprints Pune · शिक्षा · संदेश तोरकड',
    heroTitleStart: 'आपका फ़िज़िक्स आरेख ',
    heroTitleAccent: 'चलना चाहिए.',
    heroTitleEnd: ' और खुद को समझाना चाहिए.',
    heroSub:
      'KalaKriti आपकी कॉपी के हाथ से बने यांत्रिकी चित्र को आपकी भाषा में एक लाइव Matter.js प्रयोग में बदल देता है।',
    heroGapLead: 'असली कमी:',
    heroGapBody:
      'छात्र सूत्र रट लेते हैं, बलों को गति बनते नहीं देखते, और कोई नहीं जाँचता कि विचार सच में समझ आया या नहीं।',
    heroMeta: 'लॉगिन नहीं · English · मराठी · हिंदी · आनत तल · सरल लोलक · प्रक्षेप्य गति',
    heroCta: 'लाइव सैंडबॉक्स चलाएं',
    heroSecondaryCta: 'यह कैसे काम करता है',
    loopItems: [
      { num: '01', title: 'स्केच करें', desc: 'कोण और मानों के साथ कॉपी के चित्र की फ़ोटो लें।' },
      { num: '02', title: 'प्रयोग करें', desc: 'असली पैरामीटर बदलकर बल सदिश लाइव देखें।' },
      { num: '03', title: 'समझाएं', desc: 'अपनी भाषा में समझाकर भ्रम पहचानें।' },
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
    verifyHint: 'पढ़े गए मान हमेशा संपादनीय हैं। जो मान नहीं मिले वे खाली रहते हैं।',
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
    pipelineTitle: 'दो Gemini कॉल. एक पूरा सीखने का चक्र.',
    pipelineSub: 'Gemini 4 समझता और आकलन करता है। निश्चित कोड गणना करता है। Matter.js चलाता है।',
    pipelineNote: 'प्रति सत्र केवल 2 AI कॉल · बदलाव, प्रयोग और रीप्ले के लिए 0 अतिरिक्त कॉल।',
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
    resultBody: '→ छात्र की भाषा में स्पष्ट सुधार + अगला एक सरल प्रयोग।',
    compareKicker: 'यह क्यों ज़रूरी है',
    compareTitle: 'उत्तर देने के लिए नहीं, समझने के लिए।',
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
    archTitle: 'बुद्धिमत्ता के लिए Gemini 4. सटीकता के लिए निश्चित कोड.',
    ctaTitle: 'अपनी कक्षा या अध्ययन समूह में KalaKriti लाएं।',
    ctaSub: 'छात्र लॉगिन की आवश्यकता नहीं। डेमो किट या पायलट अपडेट के लिए ईमेल दर्ज करें।',
    ctaPlaceholder: 'teacher@school.edu',
    ctaButton: 'डेमो एक्सेस मांगें',
    ctaSuccess: 'धन्यवाद — अगले KalaKriti पायलट के लिए आपका अनुरोध दर्ज हो गया है।',
    ctaError: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
  },
};
