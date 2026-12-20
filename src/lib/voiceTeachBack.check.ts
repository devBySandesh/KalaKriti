import assert from 'node:assert/strict';
import {
  FOLLOW_UP_TEXT_SCHEMA,
  FOLLOW_UP_VOICE_SCHEMA,
  MAX_AUDIO_BYTES,
  TEXT_TEACH_BACK_SCHEMA,
  normalizeAudioMimeType,
  normalizeFollowUpTextResult,
  normalizeFollowUpVoiceResult,
  normalizeMisconception,
  normalizePrinciplesConsidered,
  normalizeTextTeachBackResult,
  normalizeVoiceTeachBackResult,
  pickSupportedAudioMimeType,
  validateFollowUpRequest,
  validateTeachBackInput,
} from './voiceTeachBack';

// 1. MediaRecorder MIME priority order
assert.equal(
  pickSupportedAudioMimeType({ isTypeSupported: (t) => t === 'audio/webm;codecs=opus' || t === 'audio/mp4' }),
  'audio/webm;codecs=opus'
);
assert.equal(
  pickSupportedAudioMimeType({ isTypeSupported: (t) => t === 'audio/webm' || t === 'audio/mp4' }),
  'audio/webm'
);
assert.equal(
  pickSupportedAudioMimeType({ isTypeSupported: (t) => t === 'audio/mp4' || t === 'audio/ogg' }),
  'audio/mp4'
);
assert.equal(
  pickSupportedAudioMimeType({ isTypeSupported: (t) => t === 'audio/ogg' }),
  'audio/ogg'
);
assert.equal(pickSupportedAudioMimeType({ isTypeSupported: () => false }), null);
assert.equal(pickSupportedAudioMimeType(null), null);

// 2. MIME normalization + allowlist (codec suffix stripped)
assert.equal(normalizeAudioMimeType('audio/webm;codecs=opus'), 'audio/webm');
assert.equal(normalizeAudioMimeType('audio/mp4; codecs=mp4a.40.2'), 'audio/mp4');
assert.equal(normalizeAudioMimeType('AUDIO/OGG;codecs=opus'), 'audio/ogg');
assert.equal(normalizeAudioMimeType('audio/mpeg'), 'audio/mpeg');
assert.equal(normalizeAudioMimeType('audio/wav'), 'audio/wav');
assert.equal(normalizeAudioMimeType('audio/flac'), null);
assert.equal(normalizeAudioMimeType('video/webm'), null);
assert.equal(normalizeAudioMimeType('text/plain'), null);

// 3. Exactly-one-input validation
const validAudioB64 = Buffer.from('test-audio-bytes').toString('base64');

const textLegacy = validateTeachBackInput({ studentExplanation: 'Switch open means zero current.' });
assert.equal(textLegacy.ok, true);
assert.equal(textLegacy.ok && textLegacy.mode, 'text');

const textAlias = validateTeachBackInput({ explanationText: 'Switch open means zero current.' });
assert.equal(textAlias.ok, true);
assert.equal(textAlias.ok && textAlias.mode, 'text');

const neither = validateTeachBackInput({ language: 'English' });
assert.equal(neither.ok, false);

const bothLegacy = validateTeachBackInput({
  studentExplanation: 'Switch is open.',
  audioBase64: validAudioB64,
  audioMimeType: 'audio/webm',
  durationSeconds: 5,
});
assert.equal(bothLegacy.ok, false);

const bothAlias = validateTeachBackInput({
  explanationText: 'Switch is open.',
  audioBase64: validAudioB64,
  audioMimeType: 'audio/webm',
  durationSeconds: 5,
});
assert.equal(bothAlias.ok, false);

// 4. Valid voice payload + caps (5 MB decoded, 60s duration)
const voiceOk = validateTeachBackInput({
  audioBase64: `data:audio/webm;codecs=opus;base64,${validAudioB64}`,
  audioMimeType: 'audio/webm;codecs=opus',
  durationSeconds: 12.5,
});
assert.equal(voiceOk.ok, true);
if (voiceOk.ok && voiceOk.mode === 'voice') {
  assert.equal(voiceOk.audioMimeType, 'audio/webm');
  assert.equal(voiceOk.durationSeconds, 12.5);
}

const badMime = validateTeachBackInput({
  audioBase64: validAudioB64,
  audioMimeType: 'audio/flac',
  durationSeconds: 10,
});
assert.equal(badMime.ok, false);

const tooLong = validateTeachBackInput({
  audioBase64: validAudioB64,
  audioMimeType: 'audio/webm',
  durationSeconds: 60.1,
});
assert.equal(tooLong.ok, false);

const zeroDuration = validateTeachBackInput({
  audioBase64: validAudioB64,
  audioMimeType: 'audio/webm',
  durationSeconds: 0,
});
assert.equal(zeroDuration.ok, false);

const exact5Mb = validateTeachBackInput({
  audioBase64: Buffer.alloc(MAX_AUDIO_BYTES, 1).toString('base64'),
  audioMimeType: 'audio/mp4',
  durationSeconds: 45,
});
assert.equal(exact5Mb.ok, true);

const over5Mb = validateTeachBackInput({
  audioBase64: Buffer.alloc(MAX_AUDIO_BYTES + 1, 1).toString('base64'),
  audioMimeType: 'audio/mp4',
  durationSeconds: 45,
});
assert.equal(over5Mb.ok, false);

// 5. Inconclusive invariant & rubric clamping
const inconclusive = normalizeVoiceTeachBackResult(
  {
    transcript: '[silence]',
    audio_clarity: 'inconclusive',
    detected_language: 'en',
    correct_point: 'Should be cleared',
    misconception: 'Should be null',
    rubric_coverage: 0,
    principles_met: ['Should be empty'],
    follow_up_question: '',
    feedback: '',
  },
  'Marathi'
);
assert.equal(inconclusive.audio_clarity, 'inconclusive');
assert.equal(inconclusive.transcript, '');
assert.equal(inconclusive.rubric_coverage, null);
assert.equal(inconclusive.misconception, null);
assert.equal(inconclusive.correct_point, null);
assert.deepEqual(inconclusive.principles_met, []);
assert.ok(inconclusive.feedback.includes('चुकीचं मानलेलं नाही'));
assert.ok(inconclusive.feedback.includes('explanation'));
assert.ok(!inconclusive.feedback.includes('स्पष्टीकरण'));
assert.ok(inconclusive.follow_up_question.includes('Mic'));

const inconclusiveHindi = normalizeVoiceTeachBackResult(
  {
    transcript: '',
    audio_clarity: 'inconclusive',
    detected_language: 'hi',
    correct_point: null,
    misconception: null,
    rubric_coverage: null,
    principles_met: [],
    follow_up_question: '',
    feedback: '',
  },
  'Hindi'
);
assert.equal(inconclusiveHindi.audio_clarity, 'inconclusive');
assert.ok(inconclusiveHindi.feedback.includes('गलत नहीं माना गया'));
assert.ok(inconclusiveHindi.feedback.includes('explanation'));
assert.ok(!inconclusiveHindi.feedback.includes('व्याख्या'));
assert.ok(inconclusiveHindi.follow_up_question.includes('Mic'));

const clearLocalizedMarathi = normalizeVoiceTeachBackResult(
  {
    transcript: 'Switch open असल्यामुळे current 0 A आहे.',
    audio_clarity: 'clear',
    detected_language: 'mixed',
    correct_point: '',
    misconception: null,
    rubric_coverage: 1,
    principles_met: [],
    follow_up_question: '',
    feedback: '',
  },
  'Marathi'
);
assert.ok(clearLocalizedMarathi.correct_point?.includes('physics simulation'));
assert.ok(clearLocalizedMarathi.correct_point?.includes('तुम्ही'));
assert.ok(clearLocalizedMarathi.follow_up_question.includes('slider'));
assert.ok(clearLocalizedMarathi.follow_up_question.includes('constant'));
assert.ok(clearLocalizedMarathi.feedback.includes('Sliders'));
assert.ok(clearLocalizedMarathi.feedback.includes('check'));

const clearLocalizedHindi = normalizeVoiceTeachBackResult(
  {
    transcript: 'Switch open होने से current 0 A है।',
    audio_clarity: 'clear',
    detected_language: 'mixed',
    correct_point: null,
    misconception: null,
    rubric_coverage: 1,
    principles_met: [],
    follow_up_question: '',
    feedback: '',
  },
  'Hindi'
);
assert.ok(clearLocalizedHindi.correct_point?.includes('physics simulation'));
assert.ok(clearLocalizedHindi.correct_point?.includes('आपने'));
assert.ok(clearLocalizedHindi.follow_up_question.includes('slider'));
assert.ok(clearLocalizedHindi.follow_up_question.includes('constant'));
assert.ok(clearLocalizedHindi.feedback.includes('Sliders'));
assert.ok(clearLocalizedHindi.feedback.includes('respond'));

const clearClamped = normalizeVoiceTeachBackResult(
  {
    transcript: 'Switch open असल्यामुळे current zero आहे.',
    audio_clarity: 'clear',
    detected_language: 'mixed',
    correct_point: 'Open switch stops current.',
    misconception: 'none',
    rubric_coverage: 100,
    principles_met: ['P1', 'P2'],
    follow_up_question: 'What happens if you close the switch?',
    feedback: 'Good work!',
  },
  'Marathi'
);
assert.equal(clearClamped.rubric_coverage, 3);
assert.equal(clearClamped.misconception, null);
assert.equal(clearClamped.detected_language, 'mixed');

// 6. All rubric principles considered (explicit model list + fallback matching + inconclusive)
const sampleRubric = [
  'Gravity has a component parallel to the slope (mg sin θ).',
  'Normal force depends on cos(θ) (N = mg cos θ).',
  'Sliding depends on whether the parallel gravity component overcomes friction.',
];

const withExplicitConsidered = normalizeVoiceTeachBackResult(
  {
    transcript: 'Angle वाढला की mg sin θ वाढतं आणि block slide होतो.',
    audio_clarity: 'clear',
    detected_language: 'mixed',
    correct_point: 'mg sin θ बद्दल बरोबर सांगितलं.',
    misconception: null,
    rubric_coverage: 1, // intentionally stale count; should reconcile to 2 met items
    principles_met: [],
    principles_considered: [
      { principle: 'Slope च्या दिशेने gravity चा mg sin θ component असतो.', met: true },
      { principle: 'Normal force cos(θ) वर depend करतो (N = mg cos θ).', met: false },
      { principle: 'mg sin θ friction पेक्षा जास्त झालं की block slide होतो.', met: true },
    ],
    follow_up_question: 'Angle वाढवला की normal force वर काय फरक पडतो?',
    feedback: 'छान explanation दिलं!',
  },
  'Marathi',
  sampleRubric
);
assert.equal(withExplicitConsidered.principles_considered?.length, 3);
assert.equal(withExplicitConsidered.rubric_coverage, 2);
assert.equal(withExplicitConsidered.principles_met.length, 2);
assert.equal(withExplicitConsidered.principles_considered?.[0].met, true);
assert.equal(withExplicitConsidered.principles_considered?.[1].met, false);
assert.equal(withExplicitConsidered.principles_considered?.[2].met, true);

const fallbackMatched = normalizePrinciplesConsidered(
  undefined,
  ['Gravity has a component parallel to the slope (mg sin θ).'],
  sampleRubric
);
assert.equal(fallbackMatched.length, 3);
assert.deepEqual(
  fallbackMatched.map((p) => p.met),
  [true, false, false]
);

assert.deepEqual(inconclusive.principles_considered, []);

// 7. Follow-up schemas strictly exclude follow_up_question and rubric_coverage
assert.deepEqual(Object.keys(FOLLOW_UP_TEXT_SCHEMA.properties).sort(), ['explanation', 'verdict']);
assert.equal('follow_up_question' in FOLLOW_UP_TEXT_SCHEMA.properties, false);
assert.equal('rubric_coverage' in FOLLOW_UP_TEXT_SCHEMA.properties, false);
assert.deepEqual(Object.keys(FOLLOW_UP_VOICE_SCHEMA.properties).sort(), [
  'audio_clarity',
  'detected_language',
  'explanation',
  'transcript',
  'verdict',
]);
assert.equal('follow_up_question' in FOLLOW_UP_VOICE_SCHEMA.properties, false);
assert.equal('rubric_coverage' in FOLLOW_UP_VOICE_SCHEMA.properties, false);

// 8. validateFollowUpRequest
const followUpWithMisconception = validateFollowUpRequest({
  followUpMode: true,
  followUpQuestion: '  What happens to current if you double the resistance?  ',
  originalMisconception: '  Thought current stays constant when R doubles.  ',
});
assert.equal(followUpWithMisconception.ok, true);
if (followUpWithMisconception.ok) {
  assert.equal(
    followUpWithMisconception.followUpQuestion,
    'What happens to current if you double the resistance?'
  );
  assert.equal(
    followUpWithMisconception.originalMisconception,
    'Thought current stays constant when R doubles.'
  );
}

const followUpWithNullMisconception = validateFollowUpRequest({
  followUpMode: true,
  followUpQuestion: 'What changes if you double the string length?',
  originalMisconception: null,
});
assert.equal(followUpWithNullMisconception.ok, true);
if (followUpWithNullMisconception.ok) {
  assert.equal(followUpWithNullMisconception.originalMisconception, null);
}

const followUpWithAbsentMisconception = validateFollowUpRequest({
  followUpMode: true,
  followUpQuestion: 'What changes if you double the string length?',
});
assert.equal(followUpWithAbsentMisconception.ok, true);
if (followUpWithAbsentMisconception.ok) {
  assert.equal(followUpWithAbsentMisconception.originalMisconception, null);
}

for (const sentinel of ['', '   ', 'null', 'NULL', 'none', 'None']) {
  const sanitized = validateFollowUpRequest({
    followUpMode: true,
    followUpQuestion: 'Why does the bulb stay off when the switch is open?',
    originalMisconception: sentinel,
  });
  assert.equal(sanitized.ok, true);
  if (sanitized.ok) {
    assert.equal(sanitized.originalMisconception, null);
  }
}

const followUpLongMisconception = validateFollowUpRequest({
  followUpMode: true,
  followUpQuestion: 'Why does normal force shrink at steeper angles?',
  originalMisconception: 'x'.repeat(1200),
});
assert.equal(followUpLongMisconception.ok, true);
if (followUpLongMisconception.ok) {
  assert.equal(followUpLongMisconception.originalMisconception?.length, 1000);
}

assert.equal(
  validateFollowUpRequest({
    followUpMode: false,
    followUpQuestion: 'What happens to current if resistance doubles?',
  }).ok,
  false
);
assert.equal(
  validateFollowUpRequest({
    followUpMode: true,
  }).ok,
  false
);
assert.equal(
  validateFollowUpRequest({
    followUpMode: true,
    followUpQuestion: '   ',
  }).ok,
  false
);
assert.equal(
  validateFollowUpRequest({
    followUpMode: true,
    followUpQuestion: 'No',
  }).ok,
  false
);
assert.equal(
  validateFollowUpRequest({
    followUpMode: true,
    followUpQuestion: 'a'.repeat(1001),
  }).ok,
  false
);

// 9. normalizeFollowUpTextResult
const textFollowUpFixed = normalizeFollowUpTextResult(
  {
    verdict: 'fixed',
    explanation: 'Correct — doubling resistance halves the current because I = V / R.',
    follow_up_question: 'Should be stripped',
    rubric_coverage: 3,
  },
  'English'
);
assert.equal(textFollowUpFixed.verdict, 'fixed');
assert.equal(
  textFollowUpFixed.explanation,
  'Correct — doubling resistance halves the current because I = V / R.'
);
assert.equal('follow_up_question' in textFollowUpFixed, false);
assert.equal('rubric_coverage' in textFollowUpFixed, false);
assert.deepEqual(Object.keys(textFollowUpFixed).sort(), ['explanation', 'verdict']);

const textFollowUpShaky = normalizeFollowUpTextResult(
  {
    verdict: 'still_shaky',
    explanation: 'Current decreases rather than increases when resistance goes up.',
  },
  'English'
);
assert.equal(textFollowUpShaky.verdict, 'still_shaky');
assert.equal(
  textFollowUpShaky.explanation,
  'Current decreases rather than increases when resistance goes up.'
);

const textFollowUpUnknownVerdict = normalizeFollowUpTextResult(
  {
    verdict: 'inconclusive',
    explanation: '',
  },
  'English'
);
assert.equal(textFollowUpUnknownVerdict.verdict, 'still_shaky');
assert.ok(textFollowUpUnknownVerdict.explanation.includes('shaky'));
assert.equal('follow_up_question' in textFollowUpUnknownVerdict, false);
assert.equal('rubric_coverage' in textFollowUpUnknownVerdict, false);

const textFollowUpFallbackEnFixed = normalizeFollowUpTextResult(
  { verdict: 'fixed', explanation: '   ' },
  'English'
);
assert.equal(textFollowUpFallbackEnFixed.verdict, 'fixed');
assert.ok(textFollowUpFallbackEnFixed.explanation.length > 10);

const textFollowUpFallbackMrFixed = normalizeFollowUpTextResult(
  { verdict: 'fixed', explanation: '' },
  'Marathi'
);
assert.equal(textFollowUpFallbackMrFixed.verdict, 'fixed');
assert.ok(textFollowUpFallbackMrFixed.explanation.includes('follow-up'));
assert.ok(textFollowUpFallbackMrFixed.explanation.includes('तुमचं'));
assert.ok(!textFollowUpFallbackMrFixed.explanation.includes('स्पष्टीकरण'));

const textFollowUpFallbackMrShaky = normalizeFollowUpTextResult(
  { verdict: 'not_a_verdict', explanation: '' },
  'Marathi'
);
assert.equal(textFollowUpFallbackMrShaky.verdict, 'still_shaky');
assert.ok(textFollowUpFallbackMrShaky.explanation.includes('shaky'));
assert.ok(textFollowUpFallbackMrShaky.explanation.includes('sliders'));

const textFollowUpFallbackHiFixed = normalizeFollowUpTextResult(
  { verdict: 'fixed', explanation: '' },
  'Hindi'
);
assert.equal(textFollowUpFallbackHiFixed.verdict, 'fixed');
assert.ok(textFollowUpFallbackHiFixed.explanation.includes('follow-up'));
assert.ok(textFollowUpFallbackHiFixed.explanation.includes('आपका'));
assert.ok(!textFollowUpFallbackHiFixed.explanation.includes('व्याख्या'));

const textFollowUpFallbackHiShaky = normalizeFollowUpTextResult(
  { verdict: 'still_shaky', explanation: '' },
  'Hindi'
);
assert.equal(textFollowUpFallbackHiShaky.verdict, 'still_shaky');
assert.ok(textFollowUpFallbackHiShaky.explanation.includes('shaky'));
assert.ok(textFollowUpFallbackHiShaky.explanation.includes('sliders'));

// 10. normalizeFollowUpVoiceResult
const voiceFollowUpFixed = normalizeFollowUpVoiceResult(
  {
    transcript: 'Resistance double केल्यावर current निम्मा होतो.',
    audio_clarity: 'clear',
    detected_language: 'mixed',
    verdict: 'fixed',
    explanation: 'बरोबर! Resistance double झाल्यावर I = V / R मुळे current निम्मा होतो.',
    follow_up_question: 'Should never survive',
    rubric_coverage: 3,
  },
  'Marathi'
);
assert.equal(voiceFollowUpFixed.verdict, 'fixed');
assert.equal(voiceFollowUpFixed.audio_clarity, 'clear');
assert.equal(voiceFollowUpFixed.detected_language, 'mixed');
assert.equal(voiceFollowUpFixed.transcript, 'Resistance double केल्यावर current निम्मा होतो.');
assert.equal('follow_up_question' in voiceFollowUpFixed, false);
assert.equal('rubric_coverage' in voiceFollowUpFixed, false);

const voiceFollowUpPartialShaky = normalizeFollowUpVoiceResult(
  {
    transcript: 'Current stays same maybe.',
    audio_clarity: 'partial',
    detected_language: 'en',
    verdict: 'still_shaky',
    explanation: 'With constant voltage, increasing resistance lowers current instead of keeping it the same.',
    follow_up_question: 'Should never survive',
    rubric_coverage: 1,
  },
  'English'
);
assert.equal(voiceFollowUpPartialShaky.verdict, 'still_shaky');
assert.equal(voiceFollowUpPartialShaky.audio_clarity, 'partial');
assert.equal(voiceFollowUpPartialShaky.detected_language, 'en');
assert.equal(voiceFollowUpPartialShaky.transcript, 'Current stays same maybe.');
assert.equal('follow_up_question' in voiceFollowUpPartialShaky, false);
assert.equal('rubric_coverage' in voiceFollowUpPartialShaky, false);

const voiceFollowUpClearUnknownVerdict = normalizeFollowUpVoiceResult(
  {
    transcript: 'Gravity pulls it down.',
    audio_clarity: 'clear',
    detected_language: 'en',
    verdict: 'inconclusive',
    explanation: '',
  },
  'English'
);
assert.equal(voiceFollowUpClearUnknownVerdict.verdict, 'still_shaky');
assert.equal(voiceFollowUpClearUnknownVerdict.audio_clarity, 'clear');
assert.ok(voiceFollowUpClearUnknownVerdict.explanation.includes('shaky'));

const voiceFollowUpSilenceMarathi = normalizeFollowUpVoiceResult(
  {
    transcript: '[silence]',
    audio_clarity: 'inconclusive',
    detected_language: 'mr',
    verdict: 'inconclusive',
    explanation: '',
    follow_up_question: 'Should never survive',
    rubric_coverage: 0,
  },
  'Marathi'
);
assert.equal(voiceFollowUpSilenceMarathi.verdict, 'inconclusive');
assert.equal(voiceFollowUpSilenceMarathi.audio_clarity, 'inconclusive');
assert.equal(voiceFollowUpSilenceMarathi.transcript, '');
assert.equal(voiceFollowUpSilenceMarathi.detected_language, 'mr');
assert.ok(voiceFollowUpSilenceMarathi.explanation.includes('चुकीचं मानलेलं नाही'));
assert.ok(voiceFollowUpSilenceMarathi.explanation.includes('follow-up'));
assert.ok(!voiceFollowUpSilenceMarathi.explanation.includes('स्पष्टीकरण'));
assert.equal('follow_up_question' in voiceFollowUpSilenceMarathi, false);
assert.equal('rubric_coverage' in voiceFollowUpSilenceMarathi, false);

// Silence tag mislabeled as clear/still_shaky must NEVER be marked wrong.
const voiceFollowUpMislabeledSilenceHindi = normalizeFollowUpVoiceResult(
  {
    transcript: '(no audio)',
    audio_clarity: 'clear',
    detected_language: 'hi',
    verdict: 'still_shaky',
    explanation: 'You failed to answer the question.',
  },
  'Hindi'
);
assert.equal(voiceFollowUpMislabeledSilenceHindi.verdict, 'inconclusive');
assert.equal(voiceFollowUpMislabeledSilenceHindi.audio_clarity, 'inconclusive');
assert.equal(voiceFollowUpMislabeledSilenceHindi.transcript, '');
assert.ok(voiceFollowUpMislabeledSilenceHindi.explanation.includes('गलत नहीं माना गया'));
assert.ok(!voiceFollowUpMislabeledSilenceHindi.explanation.includes('failed'));
assert.ok(!voiceFollowUpMislabeledSilenceHindi.explanation.includes('व्याख्या'));

// Empty transcript with clear clarity still coerces to inconclusive.
const voiceFollowUpEmptyTranscript = normalizeFollowUpVoiceResult(
  {
    transcript: '   ',
    audio_clarity: 'clear',
    detected_language: 'en',
    verdict: 'fixed',
    explanation: 'Great job!',
  },
  'English'
);
assert.equal(voiceFollowUpEmptyTranscript.verdict, 'inconclusive');
assert.equal(voiceFollowUpEmptyTranscript.audio_clarity, 'inconclusive');
assert.equal(voiceFollowUpEmptyTranscript.transcript, '');
assert.ok(voiceFollowUpEmptyTranscript.explanation.includes('not marked wrong'));

// Model's own warm inconclusive explanation is preserved when model recognized inconclusive.
const voiceFollowUpModelInconclusive = normalizeFollowUpVoiceResult(
  {
    transcript: '',
    audio_clarity: 'inconclusive',
    detected_language: 'en',
    verdict: 'inconclusive',
    explanation: 'Too much background noise — not marked wrong, please try recording again.',
  },
  'English'
);
assert.equal(voiceFollowUpModelInconclusive.verdict, 'inconclusive');
assert.equal(
  voiceFollowUpModelInconclusive.explanation,
  'Too much background noise — not marked wrong, please try recording again.'
);

// 11. normalizeMisconception (strictly nullable; strips English/Marathi/Hindi sentinels, keeps real wrong ideas)
assert.equal(
  normalizeMisconception('  Thought current gets used up by the bulb.  '),
  'Thought current gets used up by the bulb.'
);
assert.equal(
  normalizeMisconception('No misconception about gravity, but thought mass increases pendulum period.'),
  'No misconception about gravity, but thought mass increases pendulum period.'
);
for (const nonMisconception of [
  null,
  undefined,
  42,
  {},
  '',
  '   ',
  'null',
  'NULL',
  'none',
  'None.',
  'N/A',
  'n/a',
  'na',
  'No misconception',
  'No misconception detected.',
  'No misconceptions detected!',
  'No major misconception',
  'No major misconception found.',
  'No misconception found',
  'None detected.',
  'None found',
  'No physics misconception.',
  'No major misconceptions were detected.',
  'कोणताही गैरसमज नाही',
  'कोणताही गैरसमज आढळला नाही.',
  'मोठा गैरसमज आढळला नाही',
  'मोठा गैरसमज नाही.',
  'गैरसमज नाही',
  'कोई गलतफहमी नहीं',
  'कोई गलतफहमी नहीं मिली।',
  'कोई बड़ी गलतफहमी नहीं',
  'कोई बड़ी गलतफहमी नहीं मिली।',
  'गलतफहमी नहीं है।',
]) {
  assert.equal(
    normalizeMisconception(nonMisconception),
    null,
    `Expected null for sentinel: ${String(nonMisconception)}`
  );
}

// validateFollowUpRequest also strips sentinel no-misconception phrases to null
const followUpWithSentinelMisconception = validateFollowUpRequest({
  followUpMode: true,
  followUpQuestion: 'What happens if you double the battery voltage?',
  originalMisconception: 'No misconception detected.',
});
assert.equal(followUpWithSentinelMisconception.ok, true);
if (followUpWithSentinelMisconception.ok) {
  assert.equal(followUpWithSentinelMisconception.originalMisconception, null);
}

// 12. TEXT_TEACH_BACK_SCHEMA nullable misconception & normalizeTextTeachBackResult / normalizeVoiceTeachBackResult
assert.deepEqual(TEXT_TEACH_BACK_SCHEMA.properties.misconception, { type: ['string', 'null'] });
assert.deepEqual(TEXT_TEACH_BACK_SCHEMA.properties.correct_point, { type: ['string', 'null'] });
assert.equal(TEXT_TEACH_BACK_SCHEMA.required.includes('misconception'), true);

const partialCorrectTextResult = normalizeTextTeachBackResult(
  {
    correct_point: 'You accurately explained that an open switch breaks the loop so current is 0 A.',
    misconception: null,
    rubric_coverage: 1,
    principles_met: ['Current requires a complete closed loop to flow; an open switch stops current everywhere (I = 0).'],
    principles_considered: [
      { principle: 'Closed loop required for current (open switch -> I = 0).', met: true },
      { principle: 'Ohm’s law (I = V / R).', met: false },
      { principle: 'Current is uniform around a series loop.', met: false },
    ],
    follow_up_question: 'If you close the switch and double the resistance, what happens to the current?',
    feedback: 'Good start! You explained the open switch clearly.',
  },
  'English'
);
assert.equal(partialCorrectTextResult.misconception, null);
assert.equal(partialCorrectTextResult.rubric_coverage, 1);
assert.equal(partialCorrectTextResult.principles_considered?.length, 3);
assert.equal(partialCorrectTextResult.principles_met.length, 1);

const sentinelTextResult = normalizeTextTeachBackResult(
  {
    correct_point: 'You explained all 3 principles accurately.',
    misconception: 'No major misconception found.',
    rubric_coverage: 3,
    principles_met: ['P1', 'P2', 'P3'],
    principles_considered: [
      { principle: 'P1', met: true },
      { principle: 'P2', met: true },
      { principle: 'P3', met: true },
    ],
    follow_up_question: 'What if the slope angle were doubled to 60 degrees?',
    feedback: 'Spot on!',
  },
  'English'
);
assert.equal(sentinelTextResult.misconception, null);
assert.equal(sentinelTextResult.rubric_coverage, 3);

const statedMisconceptionTextResult = normalizeTextTeachBackResult(
  {
    correct_point: 'You recognized the bulb glows when the switch is closed.',
    misconception: 'Thought current gets used up after passing through the bulb.',
    rubric_coverage: 1,
    principles_met: ['Closed loop required'],
    principles_considered: [
      { principle: 'Closed loop required', met: true },
      { principle: 'Ohm’s law', met: false },
      { principle: 'Uniform series current', met: false },
    ],
    follow_up_question: 'If you measure current before and after the bulb in a single loop, why do both ammeters read the same value?',
    feedback: 'You got the closed-loop idea right!',
  },
  'English'
);
assert.equal(
  statedMisconceptionTextResult.misconception,
  'Thought current gets used up after passing through the bulb.'
);

const voicePartialNoMisconception = normalizeVoiceTeachBackResult(
  {
    transcript: 'Switch open असल्यामुळे current zero आहे.',
    audio_clarity: 'clear',
    detected_language: 'mixed',
    correct_point: 'Switch open असताना current 0 A असतो हे तुम्ही बरोबर सांगितलं.',
    misconception: 'कोणताही गैरसमज आढळला नाही.',
    rubric_coverage: 1,
    principles_met: ['Closed loop'],
    principles_considered: [
      { principle: 'Closed loop', met: true },
      { principle: 'Ohm’s law', met: false },
      { principle: 'Uniform series current', met: false },
    ],
    follow_up_question: 'Switch closed केला आणि resistance double केलं तर current वर काय फरक पडेल?',
    feedback: 'छान सुरुवात केली आहे!',
  },
  'Marathi'
);
assert.equal(voicePartialNoMisconception.misconception, null);
assert.equal(voicePartialNoMisconception.rubric_coverage, 1);

const voiceHindiSentinelMisconception = normalizeVoiceTeachBackResult(
  {
    transcript: 'Switch open है तो current 0 A होगा।',
    audio_clarity: 'clear',
    detected_language: 'mixed',
    correct_point: 'Switch open होने पर current 0 A रहता है, यह बिल्कुल सही है।',
    misconception: 'कोई बड़ी गलतफहमी नहीं मिली।',
    rubric_coverage: 1,
    principles_met: ['Closed loop'],
    principles_considered: [
      { principle: 'Closed loop', met: true },
      { principle: 'Ohm’s law', met: false },
      { principle: 'Uniform series current', met: false },
    ],
    follow_up_question: 'अगर switch closed करके voltage double करें तो current कितना बदलेगा?',
    feedback: 'बढ़िया समझाया!',
  },
  'Hindi'
);
assert.equal(voiceHindiSentinelMisconception.misconception, null);
assert.equal(voiceHindiSentinelMisconception.rubric_coverage, 1);

console.log('voiceTeachBack.check.ts passed: all assertions ok');
