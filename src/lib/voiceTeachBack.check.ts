import assert from 'node:assert/strict';
import {
  MAX_AUDIO_BYTES,
  normalizeAudioMimeType,
  normalizeVoiceTeachBackResult,
  pickSupportedAudioMimeType,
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

console.log('voiceTeachBack.check.ts passed: all assertions ok');
