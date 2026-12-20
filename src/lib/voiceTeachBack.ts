import type {
  AudioClarity,
  DetectedLanguage,
  FollowUpTeachBackResponse,
  LanguageOption,
  RubricPrincipleEvaluation,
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

export const FOLLOW_UP_FALLBACK_EXPLANATIONS: Record<
  LanguageOption,
  {
    fixed: string;
    still_shaky: string;
    inconclusive: string;
  }
> = {
  English: {
    fixed: 'Your follow-up answer clears up the idea and matches the simulation parameters.',
    still_shaky:
      'Your reasoning is still a bit shaky — revisit the simulation sliders to see how the parameters affect the outcome.',
    inconclusive:
      'We could not hear your follow-up answer clearly enough to check it. This is not marked wrong — please record again in a quieter spot or switch to Type.',
  },
  Hindi: {
    fixed: 'आपका follow-up जवाब सही है और simulation parameters से पूरी तरह match करता है।',
    still_shaky:
      'यह concept अभी थोड़ा shaky है — simulation में sliders बदलकर दोबारा देखें कि outcome कैसे बदलता है।',
    inconclusive:
      'आपका follow-up जवाब साफ सुनाई नहीं दिया, इसलिए इसे check नहीं कर पाए। इसे गलत नहीं माना गया है — शांत जगह पर दोबारा record करें या Type करके बताएं।',
  },
  Marathi: {
    fixed: 'तुमचं follow-up उत्तर बरोबर आहे आणि simulation parameters शी नीट match करतं.',
    still_shaky:
      'हा concept अजून थोडा shaky आहे — simulation मधले sliders बदलून outcome कसं बदलतं ते पुन्हा बघा.',
    inconclusive:
      'तुमचं follow-up उत्तर नीट ऐकू आलं नाही, त्यामुळे ते check करता आलं नाही. हे चुकीचं मानलेलं नाही — शांत जागी पुन्हा record करा किंवा Type करून सांगा.',
  },
};

export const FOLLOW_UP_TEXT_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['fixed', 'still_shaky'] },
    explanation: { type: 'string' },
  },
  required: ['verdict', 'explanation'],
};

export const FOLLOW_UP_VOICE_SCHEMA = {
  type: 'object',
  properties: {
    transcript: { type: 'string' },
    audio_clarity: { type: 'string', enum: ['clear', 'partial', 'inconclusive'] },
    detected_language: { type: 'string', enum: ['en', 'hi', 'mr', 'mixed'] },
    verdict: { type: 'string', enum: ['fixed', 'still_shaky', 'inconclusive'] },
    explanation: { type: 'string' },
  },
  required: ['transcript', 'audio_clarity', 'detected_language', 'verdict', 'explanation'],
};

export const TEXT_TEACH_BACK_SCHEMA = {
  type: 'object',
  properties: {
    correct_point: { type: ['string', 'null'] },
    misconception: { type: ['string', 'null'] },
    rubric_coverage: { type: 'integer', minimum: 0, maximum: 3 },
    principles_met: { type: 'array', items: { type: 'string' }, maxItems: 3 },
    principles_considered: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          principle: { type: 'string' },
          met: { type: 'boolean' },
        },
        required: ['principle', 'met'],
      },
      maxItems: 3,
    },
    follow_up_question: { type: 'string' },
    feedback: { type: 'string' },
  },
  required: [
    'correct_point',
    'misconception',
    'rubric_coverage',
    'principles_met',
    'principles_considered',
    'follow_up_question',
    'feedback',
  ],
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
    principles_considered: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          principle: { type: 'string' },
          met: { type: 'boolean' },
        },
        required: ['principle', 'met'],
      },
      maxItems: 3,
    },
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
    'principles_considered',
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

export type ValidatedFollowUpRequest =
  | {
      ok: true;
      followUpQuestion: string;
      originalMisconception: string | null;
    }
  | { ok: false; error: string };

export function validateFollowUpRequest(body: Record<string, unknown>): ValidatedFollowUpRequest {
  if (body.followUpMode !== true) {
    return {
      ok: false,
      error: 'Follow-up mode must be explicitly enabled.',
    };
  }

  const followUpQuestion =
    typeof body.followUpQuestion === 'string' ? body.followUpQuestion.trim() : '';
  if (followUpQuestion.length < 3 || followUpQuestion.length > 1000) {
    return {
      ok: false,
      error: 'A valid follow-up question (3 to 1000 characters) is required.',
    };
  }

  const cleanedMisconception = normalizeMisconception(body.originalMisconception);
  const originalMisconception = cleanedMisconception
    ? cleanedMisconception.slice(0, 1000).trim() || null
    : null;

  return {
    ok: true,
    followUpQuestion,
    originalMisconception,
  };
}

const NO_MISCONCEPTION_SENTINELS = new Set([
  'null',
  'none',
  'n/a',
  'n.a',
  'na',
  'none detected',
  'none found',
  'no misconception',
  'no misconceptions',
  'no misconception detected',
  'no misconceptions detected',
  'no misconception found',
  'no misconceptions found',
  'no misconception identified',
  'no misconceptions identified',
  'no misconception stated',
  'no misconceptions stated',
  'no major misconception',
  'no major misconceptions',
  'no major misconception detected',
  'no major misconceptions detected',
  'no major misconception found',
  'no major misconceptions found',
  'no major misconception identified',
  'no major misconceptions identified',
  'no major misconception stated',
  'no major misconceptions stated',
  'no significant misconception',
  'no significant misconceptions',
  'no significant misconception detected',
  'no significant misconception found',
  'no physics misconception',
  'no physics misconceptions',
  'no physics misconception detected',
  'no physics misconceptions detected',
  'no physics misconception found',
  'no physics misconceptions found',
  // Marathi no-misconception phrases
  'कोणताही गैरसमज नाही',
  'कोणताही गैरसमज आढळला नाही',
  'कोणताही मोठा गैरसमज नाही',
  'कोणताही मोठा गैरसमज आढळला नाही',
  'मोठा गैरसमज आढळला नाही',
  'मोठा गैरसमज नाही',
  'गैरसमज नाही',
  'गैरसमज आढळला नाही',
  'कोणताही misconception नाही',
  'कोणताही misconception आढळला नाही',
  'मोठा misconception नाही',
  'मोठा misconception आढळला नाही',
  // Hindi no-misconception phrases
  'कोई गलतफहमी नहीं',
  'कोई गलतफहमी नहीं है',
  'कोई गलतफहमी नहीं मिली',
  'कोई गलतफहमी नहीं पाई गई',
  'कोई बड़ी गलतफहमी नहीं',
  'कोई बड़ी गलतफहमी नहीं है',
  'कोई बड़ी गलतफहमी नहीं मिली',
  'कोई बड़ी गलतफहमी नहीं पाई गई',
  'गलतफहमी नहीं है',
  'गलतफहमी नहीं',
  'गलतफहमी नहीं मिली',
  'कोई misconception नहीं',
  'कोई misconception नहीं है',
  'कोई misconception नहीं मिला',
  'कोई misconception नहीं मिली',
  'कोई बड़ा misconception नहीं',
  'कोई बड़ा misconception नहीं है',
  'कोई बड़ा misconception नहीं मिला',
]);

const ENGLISH_NO_MISCONCEPTION_REGEX =
  /^no\s+(?:major\s+|significant\s+|physics\s+)?misconceptions?(?:\s+(?:was|were))?\s*(?:detected|found|identified|stated|present)?$/;

export function normalizeMisconception(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const canonical = trimmed
    .toLowerCase()
    .replace(/^[\s"'`(\[]+|[\s"'`)\].!?,;:।—-]+$/g, '')
    .replace(/\s+/g, ' ');
  if (
    !canonical ||
    NO_MISCONCEPTION_SENTINELS.has(canonical) ||
    ENGLISH_NO_MISCONCEPTION_REGEX.test(canonical)
  ) {
    return null;
  }
  return trimmed;
}

function cleanNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === 'null' || lower === 'none') return null;
  return trimmed;
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function principleMatches(rubricItem: string, metItem: string): boolean {
  const a = normalizeForMatch(rubricItem);
  const b = normalizeForMatch(metItem);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;

  const tokensA = new Set(a.split(' ').filter((w) => w.length >= 3));
  const tokensB = new Set(b.split(' ').filter((w) => w.length >= 3));
  if (tokensA.size === 0 || tokensB.size === 0) return false;

  let overlap = 0;
  for (const tok of tokensA) {
    if (tokensB.has(tok)) overlap += 1;
  }
  return overlap / Math.min(tokensA.size, tokensB.size) >= 0.5;
}

export function parseRawPrinciplesConsidered(raw: unknown): RubricPrincipleEvaluation[] {
  if (!Array.isArray(raw)) return [];
  const out: RubricPrincipleEvaluation[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const principle = typeof record.principle === 'string' ? record.principle.trim() : '';
    if (!principle) continue;
    const met = record.met === true || record.met === 'true';
    out.push({ principle, met });
    if (out.length >= 3) break;
  }
  return out;
}

export function normalizePrinciplesConsidered(
  rawConsidered: unknown,
  principlesMet: readonly string[],
  rubricPrinciples?: readonly string[]
): RubricPrincipleEvaluation[] {
  const parsed = parseRawPrinciplesConsidered(rawConsidered);
  const cleanRubric = Array.isArray(rubricPrinciples)
    ? rubricPrinciples
        .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
        .map((p) => p.trim())
        .slice(0, 3)
    : [];

  if (parsed.length >= 3 || (parsed.length > 0 && parsed.length >= cleanRubric.length)) {
    return parsed.slice(0, 3);
  }

  if (parsed.length > 0) {
    const combined: RubricPrincipleEvaluation[] = [...parsed];
    for (let i = parsed.length; i < cleanRubric.length && combined.length < 3; i += 1) {
      const candidate = cleanRubric[i];
      const alreadyIncluded = combined.some((c) => principleMatches(c.principle, candidate));
      if (!alreadyIncluded) {
        combined.push({
          principle: candidate,
          met: principlesMet.some((m) => principleMatches(candidate, m)),
        });
      }
    }
    return combined;
  }

  if (cleanRubric.length > 0) {
    const usedMetIndices = new Set<number>();
    return cleanRubric.map((principle) => {
      const matchIdx = principlesMet.findIndex(
        (m, idx) => !usedMetIndices.has(idx) && principleMatches(principle, m)
      );
      if (matchIdx >= 0) {
        usedMetIndices.add(matchIdx);
        return { principle, met: true };
      }
      return { principle, met: false };
    });
  }

  return principlesMet
    .filter((p) => p.trim().length > 0)
    .slice(0, 3)
    .map((principle) => ({ principle: principle.trim(), met: true }));
}

const SILENCE_TAG_REGEX =
  /^[\[(]?\s*(silence|no speech|no audio|background noise|noise only|inaudible|unintelligible)\s*[\])]?$/i;

function extractVoiceAudioMetadata(
  parsed: Record<string, unknown>,
  language: LanguageOption
): {
  transcript: string;
  cleanedTranscript: string;
  clarity: AudioClarity;
  detectedLanguage: DetectedLanguage;
  isInconclusive: boolean;
} {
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

  const isSilenceTag = SILENCE_TAG_REGEX.test(transcript);
  const cleanedTranscript = isSilenceTag ? '' : transcript;
  const isInconclusive = clarity === 'inconclusive' || cleanedTranscript.length === 0;

  return {
    transcript,
    cleanedTranscript,
    clarity,
    detectedLanguage,
    isInconclusive,
  };
}

function normalizeGradedFollowUpVerdict(raw: unknown): 'fixed' | 'still_shaky' {
  if (typeof raw === 'string') {
    const normalized = raw.trim().toLowerCase();
    if (normalized === 'fixed') return 'fixed';
    if (normalized === 'still_shaky') return 'still_shaky';
  }
  return 'still_shaky';
}

export function normalizeFollowUpTextResult(
  parsed: Record<string, unknown>,
  language: LanguageOption
): FollowUpTeachBackResponse {
  const verdict = normalizeGradedFollowUpVerdict(parsed.verdict);
  const explanation =
    typeof parsed.explanation === 'string' && parsed.explanation.trim()
      ? parsed.explanation.trim()
      : FOLLOW_UP_FALLBACK_EXPLANATIONS[language][verdict];

  return {
    verdict,
    explanation,
  };
}

export function normalizeFollowUpVoiceResult(
  parsed: Record<string, unknown>,
  language: LanguageOption
): FollowUpTeachBackResponse {
  const { cleanedTranscript, clarity, detectedLanguage, isInconclusive } =
    extractVoiceAudioMetadata(parsed, language);

  if (isInconclusive) {
    const rawVerdict =
      typeof parsed.verdict === 'string' ? parsed.verdict.trim().toLowerCase() : '';
    const modelRecognizedInconclusive =
      clarity === 'inconclusive' && (rawVerdict === 'inconclusive' || rawVerdict === '');
    const explanation =
      modelRecognizedInconclusive &&
      typeof parsed.explanation === 'string' &&
      parsed.explanation.trim()
        ? parsed.explanation.trim()
        : FOLLOW_UP_FALLBACK_EXPLANATIONS[language].inconclusive;

    return {
      verdict: 'inconclusive',
      explanation,
      transcript: cleanedTranscript,
      audio_clarity: 'inconclusive',
      detected_language: detectedLanguage,
    };
  }

  const verdict = normalizeGradedFollowUpVerdict(parsed.verdict);
  const explanation =
    typeof parsed.explanation === 'string' && parsed.explanation.trim()
      ? parsed.explanation.trim()
      : FOLLOW_UP_FALLBACK_EXPLANATIONS[language][verdict];

  return {
    verdict,
    explanation,
    transcript: cleanedTranscript,
    audio_clarity: clarity,
    detected_language: detectedLanguage,
  };
}

export function normalizeTextTeachBackResult(
  parsed: Record<string, unknown>,
  language: LanguageOption,
  rubricPrinciples?: readonly string[]
): TeachBackResponse {
  const rawPrinciplesMet = Array.isArray(parsed.principles_met)
    ? parsed.principles_met
        .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
        .map((p) => p.trim())
        .slice(0, 3)
    : [];

  const parsedConsidered = parseRawPrinciplesConsidered(parsed.principles_considered);
  const principlesConsidered = normalizePrinciplesConsidered(
    parsed.principles_considered,
    rawPrinciplesMet,
    rubricPrinciples
  );
  const hasExplicitConsidered = parsedConsidered.length > 0;
  const principlesMet = hasExplicitConsidered
    ? principlesConsidered.filter((p) => p.met).map((p) => p.principle)
    : rawPrinciplesMet;

  const rawCoverage =
    parsed.rubric_coverage === null || parsed.rubric_coverage === undefined
      ? NaN
      : Number(parsed.rubric_coverage);
  const rubricCoverage = hasExplicitConsidered
    ? principlesConsidered.filter((p) => p.met).length
    : Number.isFinite(rawCoverage)
      ? Math.min(3, Math.max(0, Math.round(rawCoverage)))
      : principlesMet.length;

  const defaults = TEACH_BACK_FALLBACK_DEFAULTS[language];

  return {
    correct_point: cleanNullableString(parsed.correct_point) ?? defaults.correct_point,
    misconception: normalizeMisconception(parsed.misconception),
    rubric_coverage: rubricCoverage,
    principles_met: principlesMet,
    principles_considered: principlesConsidered,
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

export function normalizeVoiceTeachBackResult(
  parsed: Record<string, unknown>,
  language: LanguageOption,
  rubricPrinciples?: readonly string[]
): TeachBackResponse {
  const { transcript, cleanedTranscript, clarity, detectedLanguage, isInconclusive } =
    extractVoiceAudioMetadata(parsed, language);

  // Silence, noise, or empty transcript is always inconclusive with no score and no misconception.
  if (isInconclusive) {
    return {
      transcript: cleanedTranscript,
      audio_clarity: 'inconclusive',
      detected_language: detectedLanguage,
      correct_point: null,
      misconception: null,
      rubric_coverage: null,
      principles_met: [],
      principles_considered: [],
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

  return {
    transcript,
    audio_clarity: clarity,
    detected_language: detectedLanguage,
    ...normalizeTextTeachBackResult(parsed, language, rubricPrinciples),
  };
}

export function formatRecordingTime(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
