import type {
  AudioClarity,
  DetectedLanguage,
  LanguageOption,
  TeachBackResponse,
} from '../types/kalakriti';

export const PREFERRED_AUDIO_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
] as const;

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/mpeg',
  'audio/wav',
]);

export const MAX_AUDIO_BYTES = 5 * 1024 * 1024;
export const MAX_AUDIO_DURATION_SECONDS = 60;
export const MIN_RECORDING_SECONDS = 3;
export const MAX_RECORDING_SECONDS = 45;
export const VOICE_TEACH_BACK_TIMEOUT_MS = 30_000;

const ALLOWED_CLARITIES = new Set<AudioClarity>(['clear', 'partial', 'inconclusive']);
const ALLOWED_DETECTED_LANGS = new Set<DetectedLanguage>(['en', 'hi', 'mr', 'mixed']);

const LANGUAGE_DEFAULT_CODE: Record<LanguageOption, DetectedLanguage> = {
  English: 'en',
  Hindi: 'hi',
  Marathi: 'mr',
};

const INCONCLUSIVE_FALLBACK_FEEDBACK: Record<LanguageOption, string> = {
  English:
    'We could not hear your explanation clearly enough to check it. This is not marked wrong — please record again in a quieter spot or type your explanation.',
  Hindi:
    'आपका explanation साफ सुनाई नहीं दिया, इसलिए इसे check नहीं कर पाए। इसे गलत नहीं माना गया है — शांत जगह पर दोबारा record करें या type करके बताएं।',
  Marathi:
    'तुमचं explanation नीट ऐकू आलं नाही, त्यामुळे ते check करता आलं नाही. हे चुकीचं मानलेलं नाही — शांत जागी पुन्हा record करा किंवा type करून सांगा.',
};

const INCONCLUSIVE_FALLBACK_FOLLOW_UP: Record<LanguageOption, string> = {
  English: 'Try recording again closer to the mic, or switch to Type to enter your explanation.',
  Hindi: 'Mic के थोड़ा पास आकर दोबारा record करें, या Type option चुनकर अपना explanation लिखें।',
  Marathi: 'Mic च्या जवळून पुन्हा record करा, किंवा Type option निवडून तुमचं explanation लिहा.',
};

export const TEACH_BACK_FALLBACK_DEFAULTS: Record<
  LanguageOption,
  {
    correct_point: string;
    follow_up_question: string;
    feedback: string;
  }
> = {
  English: {
    correct_point: 'You shared your observation of the physics simulation.',
    follow_up_question:
      'Try changing one slider in the simulation—what changes and what stays constant?',
    feedback: 'Keep experimenting with the sliders to verify how the system responds.',
  },
  Hindi: {
    correct_point: 'आपने physics simulation का अपना observation अच्छे से बताया।',
    follow_up_question:
      'Simulation में कोई एक slider बदलकर देखें — क्या बदलता है और क्या constant रहता है?',
    feedback: 'Sliders के साथ थोड़ा और try करें और देखें system कैसे respond करता है।',
  },
  Marathi: {
    correct_point: 'तुम्ही physics simulation मधलं तुमचं observation छान सांगितलं.',
    follow_up_question:
      'Simulation मधला एखादा slider बदलून बघा — काय बदलतं आणि काय constant राहतं?',
    feedback: 'Sliders बदलून अजून थोडं try करून बघा आणि system कसं respond करतं ते check करा.',
  },
};

export const VOICE_TEACH_BACK_SCHEMA = {
  type: 'object',
  properties: {
    transcript: { type: 'string' },
    audio_clarity: { type: 'string', enum: ['clear', 'partial', 'inconclusive'] },
    detected_language: { type: 'string', enum: ['en', 'hi', 'mr', 'mixed'] },
    correct_point: { type: ['string', 'null'] },
    misconception: { type: ['string', 'null'] },
    rubric_coverage: { type: ['integer', 'null'], minimum: 0, maximum: 3 },
    principles_met: { type: 'array', items: { type: 'string' }, maxItems: 3 },
    follow_up_question: { type: 'string' },
    feedback: { type: 'string' },
  },
  required: [
    'transcript',
    'audio_clarity',
    'detected_language',
    'correct_point',
    'misconception',
    'rubric_coverage',
    'principles_met',
    'follow_up_question',
    'feedback',
  ],
};

export function pickSupportedAudioMimeType(
  mediaRecorder?: { isTypeSupported?: (mimeType: string) => boolean } | null
): string | null {
  if (!mediaRecorder || typeof mediaRecorder.isTypeSupported !== 'function') {
    return null;
  }
  for (const candidate of PREFERRED_AUDIO_MIME_TYPES) {
    if (mediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function normalizeAudioMimeType(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const base = raw.split(';')[0]?.trim().toLowerCase() ?? '';
  return ALLOWED_AUDIO_MIME_TYPES.has(base) ? base : null;
}

export function decodeAndValidateAudioBase64(
  raw: unknown
): { ok: true; base64: string; byteLength: number } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Audio recording data is required.' };
  }
  const stripped = raw
    .trim()
    .replace(/^data:audio\/[a-z0-9.+-]+(?:;[^,]+)*;base64,/i, '')
    .replace(/\s+/g, '');

  if (!stripped) {
    return { ok: false, error: 'Audio recording is empty.' };
  }

  // Reject oversized strings before computing or decoding further.
  const maxBase64Len = Math.ceil(MAX_AUDIO_BYTES / 3) * 4;
  if (stripped.length > maxBase64Len) {
    return { ok: false, error: 'Audio recording exceeds the 5 MB limit.' };
  }

  if (stripped.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(stripped)) {
    return { ok: false, error: 'Audio recording must be valid base64 data.' };
  }

  const padding = stripped.endsWith('==') ? 2 : stripped.endsWith('=') ? 1 : 0;
  const byteLength = (stripped.length / 4) * 3 - padding;
  if (byteLength <= 0) {
    return { ok: false, error: 'Audio recording is empty.' };
  }
  if (byteLength > MAX_AUDIO_BYTES) {
    return { ok: false, error: 'Audio recording exceeds the 5 MB limit.' };
  }

  return { ok: true, base64: stripped, byteLength };
}

export type ValidatedTeachBackInput =
  | { ok: true; mode: 'text'; explanationText: string }
  | {
      ok: true;
      mode: 'voice';
      audioBase64: string;
      audioMimeType: string;
      durationSeconds: number;
      byteLength: number;
    }
  | { ok: false; error: string };

function isPresent(value: unknown): boolean {
  return value !== undefined && value !== null;
}

export function validateTeachBackInput(body: Record<string, unknown>): ValidatedTeachBackInput {
  const hasStudentExplanation = isPresent(body.studentExplanation);
  const hasExplanationText = isPresent(body.explanationText);
  const hasText = hasStudentExplanation || hasExplanationText;
  const hasAudio =
    isPresent(body.audioBase64) || isPresent(body.audioMimeType) || isPresent(body.durationSeconds);

  if (hasText && hasAudio) {
    return {
      ok: false,
      error: 'Provide either a text explanation or an audio recording, not both.',
    };
  }
  if (!hasText && !hasAudio) {
    return {
      ok: false,
      error: 'Provide either a text explanation or an audio recording.',
    };
  }

  if (hasText) {
    if (hasStudentExplanation && hasExplanationText) {
      return {
        ok: false,
        error: 'Provide only one text explanation field.',
      };
    }
    const rawText = hasStudentExplanation ? body.studentExplanation : body.explanationText;
    const explanationText = typeof rawText === 'string' ? rawText.trim() : '';
    if (explanationText.length < 3 || explanationText.length > 2000) {
      return {
        ok: false,
        error:
          'Please write at least a short sentence (up to 2000 characters) explaining your reasoning.',
      };
    }
    return { ok: true, mode: 'text', explanationText };
  }

  const audioMimeType = normalizeAudioMimeType(body.audioMimeType);
  if (!audioMimeType) {
    return {
      ok: false,
      error: 'Unsupported audio format. Supported formats: webm, mp4, ogg, mpeg, wav.',
    };
  }

  const rawDuration = body.durationSeconds;
  const durationSeconds =
    typeof rawDuration === 'number'
      ? rawDuration
      : typeof rawDuration === 'string' && rawDuration.trim() !== ''
        ? Number(rawDuration)
        : NaN;
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0 || durationSeconds > MAX_AUDIO_DURATION_SECONDS) {
    return {
      ok: false,
      error: `Audio duration must be greater than 0 and at most ${MAX_AUDIO_DURATION_SECONDS} seconds.`,
    };
  }

  const decoded = decodeAndValidateAudioBase64(body.audioBase64);
  if (!decoded.ok) {
    return decoded;
  }

  return {
    ok: true,
    mode: 'voice',
    audioBase64: decoded.base64,
    audioMimeType,
    durationSeconds: Number(durationSeconds.toFixed(2)),
    byteLength: decoded.byteLength,
  };
}

function cleanNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === 'null' || lower === 'none') return null;
  return trimmed;
}

export function normalizeVoiceTeachBackResult(
  parsed: Record<string, unknown>,
  language: LanguageOption
): TeachBackResponse {
  const transcript = typeof parsed.transcript === 'string' ? parsed.transcript.trim() : '';
  const rawClarity = typeof parsed.audio_clarity === 'string' ? parsed.audio_clarity.trim() : '';
  const clarity: AudioClarity = ALLOWED_CLARITIES.has(rawClarity as AudioClarity)
    ? (rawClarity as AudioClarity)
    : 'inconclusive';

  const rawDetectedLang =
    typeof parsed.detected_language === 'string' ? parsed.detected_language.trim() : '';
  const detectedLanguage: DetectedLanguage = ALLOWED_DETECTED_LANGS.has(
    rawDetectedLang as DetectedLanguage
  )
    ? (rawDetectedLang as DetectedLanguage)
    : LANGUAGE_DEFAULT_CODE[language];

  // Silence, noise, or empty transcript is always inconclusive with no score and no misconception.
  const isSilenceTag =
    /^[\[(]?\s*(silence|no speech|no audio|background noise|noise only|inaudible|unintelligible)\s*[\])]?$/i.test(
      transcript
    );
  const cleanedTranscript = isSilenceTag ? '' : transcript;
  if (clarity === 'inconclusive' || cleanedTranscript.length === 0) {
    return {
      transcript: cleanedTranscript,
      audio_clarity: 'inconclusive',
      detected_language: detectedLanguage,
      correct_point: null,
      misconception: null,
      rubric_coverage: null,
      principles_met: [],
      follow_up_question:
        typeof parsed.follow_up_question === 'string' && parsed.follow_up_question.trim()
          ? parsed.follow_up_question.trim()
          : INCONCLUSIVE_FALLBACK_FOLLOW_UP[language],
      feedback:
        typeof parsed.feedback === 'string' && parsed.feedback.trim()
          ? parsed.feedback.trim()
          : INCONCLUSIVE_FALLBACK_FEEDBACK[language],
    };
  }

  const principlesMet = Array.isArray(parsed.principles_met)
    ? parsed.principles_met
        .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
        .map((p) => p.trim())
        .slice(0, 3)
    : [];

  const rawCoverage =
    parsed.rubric_coverage === null || parsed.rubric_coverage === undefined
      ? NaN
      : Number(parsed.rubric_coverage);
  const rubricCoverage = Number.isFinite(rawCoverage)
    ? Math.min(3, Math.max(0, Math.round(rawCoverage)))
    : principlesMet.length;

  const defaults = TEACH_BACK_FALLBACK_DEFAULTS[language];

  return {
    transcript,
    audio_clarity: clarity,
    detected_language: detectedLanguage,
    correct_point: cleanNullableString(parsed.correct_point) ?? defaults.correct_point,
    misconception: cleanNullableString(parsed.misconception),
    rubric_coverage: rubricCoverage,
    principles_met: principlesMet,
    follow_up_question:
      typeof parsed.follow_up_question === 'string' && parsed.follow_up_question.trim()
        ? parsed.follow_up_question.trim()
        : defaults.follow_up_question,
    feedback:
      typeof parsed.feedback === 'string' && parsed.feedback.trim()
        ? parsed.feedback.trim()
        : defaults.feedback,
  };
}

export function formatRecordingTime(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
