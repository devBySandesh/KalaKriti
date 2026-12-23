import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import {
  FOLLOW_UP_TEXT_SCHEMA,
  FOLLOW_UP_VOICE_SCHEMA,
  TEXT_TEACH_BACK_SCHEMA,
  VOICE_TEACH_BACK_SCHEMA,
  VOICE_TEACH_BACK_TIMEOUT_MS,
  normalizeFollowUpTextResult,
  normalizeFollowUpVoiceResult,
  normalizeTextTeachBackResult,
  normalizeVoiceTeachBackResult,
  validateFollowUpRequest,
  validateTeachBackInput,
} from './src/lib/voiceTeachBack.ts';
import { MAX_PARALLEL_BRANCHES } from './src/types/kalakriti.ts';
import type { FieldSource, LanguageOption, ParallelBranchKind } from './src/types/kalakriti.ts';

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const ALLOWED_LANGUAGES = new Set(['English', 'Hindi', 'Marathi']);
const ALLOWED_DIAGRAM_TYPES = new Set([
  'inclined_plane',
  'projectile',
  'simple_pendulum',
  'electric_circuit',
  'unsupported',
  'ambiguous',
]);
const ALLOWED_SOURCES = new Set(['read_from_diagram', 'missing', 'unclear']);
const ALLOWED_BRANCH_KINDS = new Set(['resistor', 'bulb_only', 'resistor_and_bulb']);

const DEFAULT_RUBRICS: Record<string, string[]> = {
  inclined_plane: [
    'Gravity has a component parallel to the slope (mg sin θ).',
    'Normal force depends on cos(θ) (N = mg cos θ).',
    'Sliding depends on whether the parallel gravity component overcomes friction.',
  ],
  simple_pendulum: [
    'Restoring force comes from the tangential component of gravity (−mg sin θ).',
    'Period depends primarily on string length L and gravity g, not bob mass.',
    'Speed and string tension peak at the lowest point of the swing.',
  ],
  projectile: [
    'Horizontal velocity stays constant (vₓ = v₀ cos θ) when air resistance is ignored.',
    'Vertical motion is governed by constant downward gravity (9.81 m/s²).',
    'At the apex, vertical velocity is zero while horizontal velocity and gravity remain non-zero.',
  ],
  electric_circuit: [
    'Current requires a complete closed loop to flow; an open switch stops current everywhere (I = 0).',
    'By Ohm\'s law (I = V / R), increasing total resistance decreases current for a fixed voltage.',
    'Current is the same everywhere in a single-loop series circuit and is not used up by the bulb.',
  ],
  electric_circuit_parallel: [
    'Every parallel branch receives the full battery voltage (V₁ = V₂ = … = V).',
    'Total current splits across branches (I_total = I₁ + I₂ + …), with each branch obeying I = V / R independently.',
    'Parallel paths lower equivalent resistance (1/R_eq = 1/R₁ + 1/R₂ + …), and changing one branch does not change the other branches\' currents or brightness.',
  ],
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeNumber(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.min(max, Math.max(min, Number(num.toFixed(4))));
}

function sanitizeStrictNumber(
  value: unknown,
  min: number,
  max: number,
  minExclusive = false
): number | null {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return null;
  }
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : NaN;
  if (!Number.isFinite(num)) return null;
  if (minExclusive ? num <= min : num < min) return null;
  if (num > max) return null;
  const rounded = Number(num.toFixed(4));
  if (minExclusive ? rounded <= min : rounded < min) return null;
  if (rounded > max) return null;
  return rounded;
}

function sanitizeBoolean(value: unknown): boolean | null {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return null;
}

function sanitizeTopology(value: unknown): 'series' | 'parallel' | null {
  return value === 'series' || value === 'parallel' ? value : null;
}

function sanitizeSource(value: unknown): 'read_from_diagram' | 'missing' | 'unclear' {
  if (typeof value === 'string' && ALLOWED_SOURCES.has(value)) {
    return value as 'read_from_diagram' | 'missing' | 'unclear';
  }
  return 'missing';
}

function sanitizeBranchKind(value: unknown): ParallelBranchKind {
  if (typeof value === 'string' && ALLOWED_BRANCH_KINDS.has(value)) {
    return value as ParallelBranchKind;
  }
  return 'resistor_and_bulb';
}

function parseJsonResponse(raw: string): Record<string, unknown> {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error('Invalid JSON returned by model.');
  }
}

function isRateLimitError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('too_many_requests') ||
    raw.includes('Rate limit') ||
    raw.includes('429')
  );
}

function isTimeoutError(err: unknown): boolean {
  if (err instanceof Error) {
    if (err.name === 'AbortError' || err.name === 'TimeoutError' || err.name === 'RequestTimeoutError') {
      return true;
    }
    const msg = err.message.toLowerCase();
    return msg.includes('timed out') || msg.includes('timeout') || msg.includes('aborted');
  }
  return false;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  if (isTimeoutError(err)) {
    return {
      status: 504,
      message: 'Gemini request timed out. Please try again or type your explanation.',
    };
  }
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (isRateLimitError(err)) {
    return {
      status: 429,
      message:
        'Daily Free Tier rate limit reached for Gemini. Please retry later or select a billing-enabled API key in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: 'Could not complete Gemini analysis. Please try again.',
  };
}

async function createSchemaTeachBackInteraction(
  ai: GoogleGenAI,
  input: Parameters<GoogleGenAI['interactions']['create']>[0]['input'],
  schema: Record<string, unknown>,
  timeoutMs: number
) {
  const controller = new AbortController();
  const deadline = Date.now() + timeoutMs;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    try {
      return await ai.interactions.create(
        {
          model: 'gemini-4-hydrogen',
          input,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
          store: false,
        },
        {
          timeout_ms: timeoutMs,
          retries: { strategy: 'none' },
          signal: controller.signal,
        }
      );
    } catch (err) {
      if (controller.signal.aborted) {
        throw err;
      }
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 1000) {
        throw err;
      }
      console.warn('[Gemini] gemini-4-hydrogen failed, falling back to gemini-3.5-flash-lite');
      return await ai.interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
          store: false,
        },
        {
          timeout_ms: remainingMs,
          retries: { strategy: 'none' },
          signal: controller.signal,
        }
      );
    }
  } finally {
    clearTimeout(timer);
  }
}

async function createJsonInteractionWithFallback(
  ai: GoogleGenAI,
  input: Parameters<GoogleGenAI['interactions']['create']>[0]['input']
) {
  try {
    return await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
      store: false,
    });
  } catch (err) {
    console.warn('[Gemini] gemini-4-hydrogen failed, falling back to gemini-3.5-flash-lite');
    return await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
      store: false,
    });
  }
}

function getTeachBackLanguageInstruction(language: LanguageOption): string {
  if (language === 'Marathi') {
    return [
      'Language & style (Marathi + English):',
      '- Write in simple, natural everyday spoken Marathi (Devanagari script) mixed with English physics terms — the way Indian students and teachers actually talk, NOT formal textbook or word-for-word translated Marathi.',
      '- Keep ALL physics terms, parameter names, formulas, symbols, and units strictly in English (e.g., friction, gravity, mass, velocity, acceleration, period, tension, voltage, resistance, current, power, switch, open, closed, series, parallel, slope, angle, mg sin θ, I = V / R, m/s², Ω, V, A).',
      '- NEVER use stiff textbook Marathi words like प्रक्षेप्य गती, आनत तल, साधा लंबक, विद्युत परिपथ, प्रतिलेखन, or घर्षण गुणांक.',
      '- Example of the exact tone to match: "छान! Switch open असल्यामुळे current 0 A राहील हे तुम्ही बरोबर सांगितलं. आता switch closed करून resistance double केलं तर current वर काय फरक पडतो ते बघा."',
    ].join('\n');
  }

  if (language === 'Hindi') {
    return [
      'Language & style (Hindi + English):',
      '- Write in simple, natural everyday spoken Hindi (Devanagari script) mixed with English physics terms — the way Indian students and teachers actually talk, NOT formal shuddh/textbook Hindi.',
      '- Keep ALL physics terms, parameter names, formulas, symbols, and units strictly in English (e.g., friction, gravity, mass, velocity, acceleration, period, tension, voltage, resistance, current, power, switch, open, closed, series, parallel, slope, angle, mg sin θ, I = V / R, m/s², Ω, V, A).',
      '- NEVER use stiff textbook Hindi words like प्रक्षेप्य गति, आनत तल, सरल लोलक, विद्युत परिपथ, यांत्रिकी, or आवर्तकाल.',
      '- Example of the exact tone to match: "बढ़िया! Switch open होने से current 0 A रहेगा, यह आपने सही बताया। अब switch closed करके resistance double करें और देखें current पर क्या असर होता है।"',
    ].join('\n');
  }

  return [
    'Language & style (English):',
    '- Write in clear, simple, encouraging everyday English for a physics student.',
  ].join('\n');
}

export const app = express();
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

  app.post('/api/extract', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const rawImage = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : '';
    const language =
      typeof body.language === 'string' && ALLOWED_LANGUAGES.has(body.language)
        ? body.language
        : 'English';

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({ error: 'Unsupported image format. Please upload PNG, JPEG, or WebP.' });
      return;
    }

    const base64Data = rawImage.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    if (!base64Data || base64Data.length > 6_000_000) {
      res.status(400).json({ error: 'Image is empty or exceeds the 4.5 MB upload limit.' });
      return;
    }

    // shortcut: supports 2-5 parallel branches with one main switch; needs a nodal solver for mixed series-parallel or per-branch switches
    const extractionPrompt = `You are reading a student's hand-drawn physics diagram.
Identify the diagram type. Extract only values explicitly written or clearly labelled. Never invent a value: use null if it is missing or unreadable.
Supported diagram types are "inclined_plane", "projectile", "simple_pendulum", and "electric_circuit".
If the diagram is another type, return "unsupported". If it could reasonably be more than one supported type, return "ambiguous".
Scope rules for "electric_circuit":
- Support BOTH:
  * Single-loop series circuits (circuit_topology: "series") with a battery, 1 resistor, 1 bulb, and 1 switch.
  * Parallel circuits with 2 to ${MAX_PARALLEL_BRANCHES} branches (circuit_topology: "parallel") with a battery, 1 main switch, and 2 to ${MAX_PARALLEL_BRANCHES} parallel branches each with a resistor/bulb.
- Return "unsupported" for 6+ parallel branches, mixed series-parallel circuits, per-branch switches, or any extra components (capacitors, inductors, diodes, etc.).
- circuit_topology: "series" or "parallel" for electric_circuit, else null.
- battery_voltage_v: numeric voltage in V if explicitly written, else null with field source "missing". Never invent a value.
- For "series":
  * total_resistance_ohm:
    - If one resistor is clearly labelled and the bulb has no resistance written, use the resistor value as total_resistance_ohm ("read_from_diagram") and note in explanation that the bulb is treated as an indicator with no separate resistance.
    - If both resistor and bulb resistances are clearly labelled in series, sum them into total_resistance_ohm ("read_from_diagram") and show the exact breakdown in explanation (e.g., "6 Ω + 3 Ω = 9 Ω").
    - If resistance is omitted, or if multiple resistances are indicated (or bulb resistance is explicitly labelled) and any value is missing/unreadable, return null with "missing" or "unclear". Never return a partial sum.
  * Set branch_resistances_ohm to [] in both parameters and field_sources, and set branch_kinds to [].
- For "parallel" (2 to ${MAX_PARALLEL_BRANCHES} branches):
  * Populate parameters.branch_resistances_ohm with an array of length 2 to ${MAX_PARALLEL_BRANCHES} ordered Branch 1..N left-to-right: numeric value in Ω if explicitly written, or null if omitted/unreadable (NEVER invent a value).
  * Populate field_sources.branch_resistances_ohm with a matching-length array of "read_from_diagram" | "missing" | "unclear".
  * Populate parameters.branch_kinds with a matching-length array ("resistor" | "bulb_only" | "resistor_and_bulb") ordered Branch 1..N left-to-right:
    - Use "bulb_only" when a parallel branch contains ONLY a bulb (no separate resistor symbol). If no resistance is written on the bulb, set branch_resistances_ohm[i] = null and field_sources.branch_resistances_ohm[i] = "missing" (never invent a value).
    - Use "resistor" when a parallel branch contains ONLY a resistor (no bulb).
    - Use "resistor_and_bulb" when a parallel branch contains both a resistor and a bulb.
  * Leave total_resistance_ohm null ("missing").
- For non-circuit diagrams, set branch_kinds to [].
- switch_closed: clearly drawn closed switch symbol (or written closed/on) -> true ("read_from_diagram"); clearly drawn open switch symbol (open gap/raised lever, or written open/off) -> false ("read_from_diagram"); absent or ambiguous -> null ("missing" or "unclear").
- For "electric_circuit" with circuit_topology "series", rubric_principles must state these 3 principles in ${language}:
  1. Current requires a complete closed loop to flow; an open switch stops current everywhere (I = 0).
  2. By Ohm's law (I = V / R), increasing total resistance decreases current for a fixed voltage.
  3. Current is the same everywhere in a single-loop series circuit and is not used up by the bulb.
- For "electric_circuit" with circuit_topology "parallel", rubric_principles must state these 3 principles in ${language}:
  1. Every parallel branch receives the full battery voltage (V₁ = V₂ = … = V).
  2. Total current splits across branches (I_total = I₁ + I₂ + …), with each branch obeying I = V / R independently.
  3. Parallel paths lower equivalent resistance (1/R_eq = 1/R₁ + 1/R₂ + …), and changing one branch does not change the other branches' currents or brightness.
Return valid JSON only with this exact structure (write confirmation_note, explanation, and rubric_principles in ${language}):
{
  "diagram_type": "inclined_plane | projectile | simple_pendulum | electric_circuit | unsupported | ambiguous",
  "confidence": 0.0,
  "parameters": {
    "angle_degrees": null,
    "mass_kg": null,
    "friction_coefficient": null,
    "initial_velocity_mps": null,
    "length_m": null,
    "height_m": null,
    "gravity_mps2": 9.81,
    "battery_voltage_v": null,
    "total_resistance_ohm": null,
    "switch_closed": null,
    "circuit_topology": null,
    "branch_resistances_ohm": [],
    "branch_kinds": []
  },
  "field_sources": {
    "angle_degrees": "read_from_diagram | missing | unclear",
    "mass_kg": "read_from_diagram | missing | unclear",
    "friction_coefficient": "read_from_diagram | missing | unclear",
    "initial_velocity_mps": "read_from_diagram | missing | unclear",
    "length_m": "read_from_diagram | missing | unclear",
    "height_m": "read_from_diagram | missing | unclear",
    "battery_voltage_v": "read_from_diagram | missing | unclear",
    "total_resistance_ohm": "read_from_diagram | missing | unclear",
    "switch_closed": "read_from_diagram | missing | unclear",
    "branch_resistances_ohm": []
  },
  "unclear_fields": [],
  "confirmation_note": "Short note telling the student what to confirm.",
  "explanation": "Short plain explanation of the diagram in ${language}.",
  "rubric_principles": ["Principle 1", "Principle 2", "Principle 3"]
}`;

    try {
      const interaction = await createJsonInteractionWithFallback(ai, [
        {
          type: 'image',
          mime_type: mimeType,
          data: base64Data,
        },
        {
          type: 'text',
          text: extractionPrompt,
        },
      ]);

      const outputText = interaction.output_text?.trim();
      if (!outputText) {
        res.status(502).json({ error: 'Empty response received from Gemini vision extraction.' });
        return;
      }

      const parsed = parseJsonResponse(outputText);
      const rawType = typeof parsed.diagram_type === 'string' ? parsed.diagram_type.trim() : 'unsupported';
      let diagramType = ALLOWED_DIAGRAM_TYPES.has(rawType) ? rawType : 'unsupported';
      const rawConfidence = Number(parsed.confidence);
      const confidence = Number.isFinite(rawConfidence)
        ? Math.min(1, Math.max(0, Number(rawConfidence.toFixed(2))))
        : 0;

      const rawParams =
        parsed.parameters && typeof parsed.parameters === 'object'
          ? (parsed.parameters as Record<string, unknown>)
          : {};
      const rawSources =
        parsed.field_sources && typeof parsed.field_sources === 'object'
          ? (parsed.field_sources as Record<string, unknown>)
          : {};

      const angleDegrees = sanitizeNumber(rawParams.angle_degrees, 1, 89);
      const massKg = sanitizeNumber(rawParams.mass_kg, 0.1, 500);
      const frictionCoeff = sanitizeNumber(rawParams.friction_coefficient, 0, 2);
      const initialVelocityMps = sanitizeNumber(rawParams.initial_velocity_mps, 0.5, 500);
      const lengthM = sanitizeNumber(rawParams.length_m, 0.1, 100);
      const heightM = sanitizeNumber(rawParams.height_m, 0, 500);
      const gravityMps2 = sanitizeNumber(rawParams.gravity_mps2, 0.5, 50) ?? 9.81;
      const batteryVoltageV = sanitizeStrictNumber(rawParams.battery_voltage_v, 0, 24, true);
      const totalResistanceOhm = sanitizeStrictNumber(rawParams.total_resistance_ohm, 0.1, 1000, false);
      const switchClosed = sanitizeBoolean(rawParams.switch_closed);
      const circuitTopology = sanitizeTopology(rawParams.circuit_topology);

      const resolveSource = (
        val: number | boolean | null,
        rawSrc: unknown
      ): FieldSource => {
        const src = sanitizeSource(rawSrc);
        if (val === null && src === 'read_from_diagram') return 'missing';
        if (val !== null && src === 'missing') return 'read_from_diagram';
        return src;
      };

      const branchResistancesOhm: Array<number | null> = [];
      const branchResistanceSources: FieldSource[] = [];
      const branchKinds: ParallelBranchKind[] = [];
      if (diagramType === 'electric_circuit' && circuitTopology === 'parallel') {
        const rawBranchVals = Array.isArray(rawParams.branch_resistances_ohm)
          ? rawParams.branch_resistances_ohm
          : [];
        const rawBranchSrcs = Array.isArray(rawSources.branch_resistances_ohm)
          ? rawSources.branch_resistances_ohm
          : [];
        const rawBranchKinds = Array.isArray(rawParams.branch_kinds)
          ? rawParams.branch_kinds
          : [];
        const rawCount = Math.max(rawBranchVals.length, rawBranchSrcs.length, rawBranchKinds.length);
        if (rawCount > MAX_PARALLEL_BRANCHES) {
          diagramType = 'unsupported';
        } else {
          const branchCount = Math.max(2, rawCount);
          for (let i = 0; i < branchCount; i++) {
            const val = sanitizeStrictNumber(rawBranchVals[i], 0.1, 1000, false);
            branchResistancesOhm.push(val);
            branchResistanceSources.push(resolveSource(val, rawBranchSrcs[i]));
            branchKinds.push(sanitizeBranchKind(rawBranchKinds[i]));
          }
        }
      }

      const unclearFields = Array.isArray(parsed.unclear_fields)
        ? parsed.unclear_fields.filter((f): f is string => typeof f === 'string').slice(0, 11)
        : [];

      const rubricPrinciples = Array.isArray(parsed.rubric_principles)
        ? parsed.rubric_principles
            .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
            .slice(0, 3)
        : [];

      const defaultRubric =
        diagramType === 'electric_circuit' && circuitTopology === 'parallel'
          ? DEFAULT_RUBRICS.electric_circuit_parallel
          : (DEFAULT_RUBRICS[diagramType] ?? DEFAULT_RUBRICS.inclined_plane);

      res.json({
        diagram_type: diagramType,
        confidence,
        parameters: {
          angle_degrees: angleDegrees,
          mass_kg: massKg,
          friction_coefficient: frictionCoeff,
          initial_velocity_mps: initialVelocityMps,
          length_m: lengthM,
          height_m: heightM,
          gravity_mps2: gravityMps2,
          battery_voltage_v: batteryVoltageV,
          total_resistance_ohm: totalResistanceOhm,
          switch_closed: switchClosed,
          circuit_topology: circuitTopology,
          branch_resistances_ohm: branchResistancesOhm,
          branch_kinds: branchKinds,
        },
        field_sources: {
          angle_degrees: resolveSource(angleDegrees, rawSources.angle_degrees),
          mass_kg: resolveSource(massKg, rawSources.mass_kg),
          friction_coefficient: resolveSource(frictionCoeff, rawSources.friction_coefficient),
          initial_velocity_mps: resolveSource(initialVelocityMps, rawSources.initial_velocity_mps),
          length_m: resolveSource(lengthM, rawSources.length_m),
          height_m: resolveSource(heightM, rawSources.height_m),
          battery_voltage_v: resolveSource(batteryVoltageV, rawSources.battery_voltage_v),
          total_resistance_ohm: resolveSource(totalResistanceOhm, rawSources.total_resistance_ohm),
          switch_closed: resolveSource(switchClosed, rawSources.switch_closed),
          branch_resistances_ohm: branchResistanceSources,
        },
        unclear_fields: unclearFields,
        confirmation_note:
          typeof parsed.confirmation_note === 'string' && parsed.confirmation_note.trim()
            ? parsed.confirmation_note.trim()
            : 'Please verify the highlighted parameters before starting the simulation.',
        explanation: typeof parsed.explanation === 'string' ? parsed.explanation.trim() : '',
        rubric_principles: rubricPrinciples.length === 3 ? rubricPrinciples : defaultRubric,
      });
    } catch (err) {
      console.error('[/api/extract error]', err);
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/teach-back', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const isFollowUpMode = body.followUpMode === true;
    let followUpMeta: { followUpQuestion: string; originalMisconception: string | null } | null = null;
    if (isFollowUpMode) {
      const validatedFollowUp = validateFollowUpRequest(body);
      if (!validatedFollowUp.ok) {
        res.status(400).json({ error: validatedFollowUp.error });
        return;
      }
      followUpMeta = {
        followUpQuestion: validatedFollowUp.followUpQuestion,
        originalMisconception: validatedFollowUp.originalMisconception,
      };
    }

    const validated = validateTeachBackInput(body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const language: LanguageOption =
      typeof body.language === 'string' && ALLOWED_LANGUAGES.has(body.language)
        ? (body.language as LanguageOption)
        : 'English';
    const confirmedParams =
      body.confirmedParameters && typeof body.confirmedParameters === 'object'
        ? (body.confirmedParameters as Record<string, unknown>)
        : {};
    const diagramType =
      typeof body.diagramType === 'string' && ALLOWED_DIAGRAM_TYPES.has(body.diagramType)
        ? body.diagramType
        : typeof confirmedParams.diagram_type === 'string' &&
            ALLOWED_DIAGRAM_TYPES.has(confirmedParams.diagram_type)
          ? confirmedParams.diagram_type
          : 'inclined_plane';

    const confirmedParamsJson = JSON.stringify(confirmedParams);
    const languageInstruction = getTeachBackLanguageInstruction(language);

    if (isFollowUpMode && followUpMeta) {
      const hasSimulationOutcome =
        body.simulationOutcome !== undefined &&
        body.simulationOutcome !== null &&
        (typeof body.simulationOutcome === 'string'
          ? body.simulationOutcome.trim().length > 0
          : typeof body.simulationOutcome !== 'object' ||
            Object.keys(body.simulationOutcome as Record<string, unknown>).length > 0);
      const simulationOutcomeSection = hasSimulationOutcome
        ? `\nSimulation outcome:\n${JSON.stringify(body.simulationOutcome)}`
        : '';
      const misconceptionLine = followUpMeta.originalMisconception
        ? followUpMeta.originalMisconception
        : 'None — no misconception was detected in the student’s initial explanation. This follow-up is a stretch question; grade whether the student’s follow-up answer accurately answers it using the diagram parameters.';

      if (validated.mode === 'voice') {
        const followUpVoicePrompt = `You are doing a brief, terminal follow-up understanding check on a student's spoken physics answer for a ${diagramType.replace(/_/g, ' ')} simulation.

Diagram parameters:
${confirmedParamsJson}${simulationOutcomeSection}
Original misconception from the initial check:
${misconceptionLine}
Follow-up question asked to the student:
${followUpMeta.followUpQuestion}

${languageInstruction}
(Apply this Language & style rule to explanation — keep transcript in Step 1 strictly faithful to the exact words spoken.)

Step 1 — Listen & Transcribe Faithfully:
- First verify whether actual intelligible human speech is present in the audio.
- Produce a faithful transcript of ONLY the words actually spoken in the audio.
- NEVER invent, guess, or hallucinate unheard words or physics ideas from the diagram parameters, original misconception, or follow-up question above.
- Do not write placeholder tags like "[silence]" or "(no audio)" in transcript; use "" when no speech is heard.
- Code-switching between English, Hindi, and Marathi is completely normal: preserve English physics terms (such as voltage, resistance, current, friction, gravity, angle, pendulum, switch, series, parallel, closed loop, mg sin θ, Ohm's law) verbatim in the transcript rather than translating or rewriting them.
- Set detected_language to "en", "hi", "mr", or "mixed" (use "mixed" when the student code-switches between languages).

Step 2 — Handle Silence, Noise, or Unintelligible Audio:
- If the audio is silent, contains only background noise/static/breathing, or is too quiet or garbled to reliably tell what the student answered:
  * Set audio_clarity to "inconclusive".
  * Set verdict to "inconclusive".
  * Set transcript to "" (or only the tiny fragment genuinely heard, never guessed words).
  * Write a warm, non-judgmental retry explanation (1–2 concise sentences) following the Language & style rule above asking the student to record again in a quieter spot or switch to typing. NEVER mark inconclusive audio as wrong.

Step 3 — Grade Follow-Up Concept Only (when audio_clarity is "clear" or "partial"):
- Grade ONLY this follow-up answer against the follow-up question and the original misconception (if any) using the diagram parameters.
- Do NOT grade accent, pronunciation, grammar, script choice, or fluency. Credit valid conceptual explanations expressed in everyday English, Hindi, Marathi, or code-switched phrasing.
- Set verdict to "fixed" if the student's answer conceptually resolves the follow-up question / fixes the original misconception (if any), or "still_shaky" if the misconception persists or the reasoning is still incomplete/wrong.
- Write 1 or 2 concise sentences in explanation saying why, following the Language & style rule above.
- NEVER generate a new follow-up question and do NOT end explanation with a question. This is a terminal check with no further loop.

Return strict JSON matching the schema only.`;

        try {
          const interaction = await createSchemaTeachBackInteraction(
            ai,
            [
              {
                type: 'audio',
                mime_type: validated.audioMimeType,
                data: validated.audioBase64,
              },
              {
                type: 'text',
                text: followUpVoicePrompt,
              },
            ],
            FOLLOW_UP_VOICE_SCHEMA,
            VOICE_TEACH_BACK_TIMEOUT_MS
          );
          const outputText = interaction.output_text?.trim();
          if (!outputText) {
            res.status(502).json({ error: 'Empty response received from Gemini follow-up check.' });
            return;
          }
          const parsed = parseJsonResponse(outputText);
          res.json(normalizeFollowUpVoiceResult(parsed, language));
        } catch (err) {
          // Never log audio payloads or full SDK request objects.
          console.error(
            '[/api/teach-back follow-up voice error]',
            err instanceof Error ? err.message : 'Unknown error'
          );
          const { status, message } = formatGeminiError(err);
          res.status(status).json({ error: message });
        }
        return;
      }

      const followUpTextPrompt = `You are doing a brief, terminal follow-up understanding check on a student's written physics answer for a ${diagramType.replace(/_/g, ' ')} simulation.

Diagram parameters:
${confirmedParamsJson}${simulationOutcomeSection}
Original misconception from the initial check:
${misconceptionLine}
Follow-up question asked to the student:
${followUpMeta.followUpQuestion}
Student's follow-up answer:
${validated.explanationText}

${languageInstruction}
Apply this Language & style rule to explanation.

Rules:
- Grade ONLY this follow-up answer against the follow-up question and the original misconception (if any) using the diagram parameters.
- Do NOT grade accent, pronunciation, grammar, or fluency. Credit valid conceptual explanations expressed in everyday English, Hindi, Marathi, or code-switched phrasing.
- Set verdict to "fixed" if the student's answer conceptually resolves the follow-up question / fixes the original misconception (if any), or "still_shaky" if the misconception persists or the reasoning is still incomplete/wrong.
- Write 1 or 2 concise sentences in explanation saying why, following the Language & style rule above.
- NEVER generate a new follow-up question and do NOT end explanation with a question. This is a terminal check with no further loop.

Return strict JSON matching the schema only.`;

      try {
        const interaction = await createSchemaTeachBackInteraction(
          ai,
          followUpTextPrompt,
          FOLLOW_UP_TEXT_SCHEMA,
          VOICE_TEACH_BACK_TIMEOUT_MS
        );
        const outputText = interaction.output_text?.trim();
        if (!outputText) {
          res.status(502).json({ error: 'Empty response received from Gemini follow-up check.' });
          return;
        }
        const parsed = parseJsonResponse(outputText);
        res.json(normalizeFollowUpTextResult(parsed, language));
      } catch (err) {
        // Never log full SDK request objects.
        console.error(
          '[/api/teach-back follow-up text error]',
          err instanceof Error ? err.message : 'Unknown error'
        );
        const { status, message } = formatGeminiError(err);
        res.status(status).json({ error: message });
      }
      return;
    }

    const simulationOutcomeJson = JSON.stringify(body.simulationOutcome ?? {});
    const fallbackRubric =
      diagramType === 'electric_circuit' &&
      sanitizeTopology(confirmedParams.circuit_topology) === 'parallel'
        ? DEFAULT_RUBRICS.electric_circuit_parallel
        : (DEFAULT_RUBRICS[diagramType] ?? DEFAULT_RUBRICS.inclined_plane);
    const rubricPrinciples = Array.isArray(body.rubricPrinciples)
      ? body.rubricPrinciples.filter((p): p is string => typeof p === 'string').slice(0, 3)
      : fallbackRubric;
    const effectiveRubric = rubricPrinciples.length > 0 ? rubricPrinciples : fallbackRubric;

    if (validated.mode === 'voice') {
      const voiceTeachBackPrompt = `You are checking a student's spoken physics explanation for a ${diagramType.replace('_', ' ')} simulation.

Confirmed parameters:
${confirmedParamsJson}
Simulation outcome:
${simulationOutcomeJson}
Rubric principles (3 total):
${JSON.stringify(effectiveRubric)}

${languageInstruction}
(Apply this Language & style rule to feedback, follow_up_question, correct_point, misconception, principles_met, and principles_considered — keep transcript in Step 1 strictly faithful to the exact words spoken.)

Step 1 — Listen & Transcribe Faithfully:
- First verify whether actual intelligible human speech is present in the audio.
- Produce a faithful transcript of ONLY the words actually spoken in the audio.
- NEVER invent, guess, or hallucinate unheard words or physics ideas from the simulation parameters or rubric above.
- Do not write placeholder tags like "[silence]" or "(no audio)" in transcript; use "" when no speech is heard.
- Code-switching between English, Hindi, and Marathi is completely normal: preserve English physics terms (such as voltage, resistance, current, friction, gravity, angle, pendulum, switch, series, parallel, closed loop, mg sin θ, Ohm's law) verbatim in the transcript rather than translating or rewriting them.
- Set detected_language to "en", "hi", "mr", or "mixed" (use "mixed" when the student code-switches between languages).

Step 2 — Handle Silence, Noise, or Unintelligible Audio:
- If the audio is silent, contains only background noise/static/breathing, or is too quiet or garbled to reliably tell what the student explained:
  * Set audio_clarity to "inconclusive".
  * Set transcript to "" (or only the tiny fragment genuinely heard, never guessed words).
  * Set rubric_coverage to null.
  * Set misconception to null.
  * Set correct_point to null.
  * Set principles_met to [].
  * Set principles_considered to [].
  * Write warm, non-judgmental feedback and follow_up_question following the Language & style rule above asking the student to record again or switch to typing. NEVER mark inconclusive audio as wrong.

Step 3 — Grade Concepts Only (when audio_clarity is "clear" or "partial"):
- Grade ONLY physics concepts demonstrated against the 3 rubric principles and the simulation outcome. NEVER grade accent, pronunciation, grammar, script choice, or fluency.
- Credit valid conceptual explanations expressed in everyday English, Hindi, Marathi, or code-switched phrasing.
- For an open electric circuit (switch_closed: false), accurately explaining that the open switch breaks the loop so no current flows (I = 0) and the bulb stays off directly demonstrates the closed-loop principle and must be credited in correct_point, principles_met, and rubric_coverage.
- principles_considered MUST be an array of all 3 rubric principles in order, each as { "principle": string, "met": boolean } (phrased following the Language & style rule above), showing every principle considered and whether the student demonstrated it.
- rubric_coverage MUST be an integer 0, 1, 2, or 3 matching the exact count of items in principles_considered with met: true (NOT a percentage).
- principles_met MUST list only the rubric principles from principles_considered where met is true (0 to 3 items), phrased following the Language & style rule above.
- misconception is nullable (string | null) and MUST be populated ONLY when the student actually stated an incorrect physics idea (an active wrong claim), phrased following the Language & style rule above.
- A missing or omitted rubric principle is a gap (already tracked by met: false in principles_considered), NOT a misconception. NEVER invent, stretch, or fabricate a flaw, and NEVER report "did not mention X" or "forgot to explain Y" as a misconception.
- If everything the student stated is physically accurate (even if incomplete, e.g., 1/3 or 2/3 principles), set misconception to JSON null (NOT a sentence like "No misconception found").
- follow_up_question rules:
  * When misconception is non-null: ask a focused correction question targeting that specific misconception.
  * When misconception is null: ask a stretch question — a deeper "what if", parameter-change, or transfer question extending the concept beyond what the student already said (NOT a correction question).
- Write correct_point, misconception (when non-null), follow_up_question, feedback (2–3 encouraging sentences, without simply giving away the full answer), principles_met, and principles_considered following the Language & style rule above.

Return strict JSON matching the schema only.`;

      try {
        const interaction = await createSchemaTeachBackInteraction(
          ai,
          [
            {
              type: 'audio',
              mime_type: validated.audioMimeType,
              data: validated.audioBase64,
            },
            {
              type: 'text',
              text: voiceTeachBackPrompt,
            },
          ],
          VOICE_TEACH_BACK_SCHEMA,
          VOICE_TEACH_BACK_TIMEOUT_MS
        );
        const outputText = interaction.output_text?.trim();
        if (!outputText) {
          res.status(502).json({ error: 'Empty response received from Gemini understanding check.' });
          return;
        }
        const parsed = parseJsonResponse(outputText);
        res.json(normalizeVoiceTeachBackResult(parsed, language, effectiveRubric));
      } catch (err) {
        // Never log audio payloads or full SDK request objects.
        console.error('[/api/teach-back voice error]', err instanceof Error ? err.message : 'Unknown error');
        const { status, message } = formatGeminiError(err);
        res.status(status).json({ error: message });
      }
      return;
    }

    const studentExplanation = validated.explanationText;
    const teachBackPrompt = `You are checking a student's understanding of a ${diagramType.replace(/_/g, ' ')} physics simulation.
Confirmed parameters:
${confirmedParamsJson}
Simulation outcome:
${simulationOutcomeJson}
Rubric principles (3 total):
${JSON.stringify(effectiveRubric)}
Student explanation:
${studentExplanation}

${languageInstruction}
Apply this Language & style rule to correct_point, misconception (when non-null), follow_up_question, feedback, principles_met, and principles_considered.

Rules:
- Grade ONLY physics concepts demonstrated against the 3 rubric principles and the simulation outcome. Do not grade accent, grammar or fluency. If the explanation is too unclear to judge, say so instead of marking it wrong. Do not simply give the full answer.
- principles_considered MUST include all 3 rubric principles in order, each as { "principle": string, "met": boolean } (phrased following the Language & style rule above), indicating whether the student demonstrated each one.
- rubric_coverage MUST be an integer from 0 to 3 matching the exact count of items in principles_considered with met: true.
- principles_met MUST be an array of the principle strings from principles_considered where met is true.
- misconception is nullable (string | null) and MUST be populated ONLY when the student actually stated an incorrect physics idea (an active wrong claim), phrased following the Language & style rule above.
- A missing or omitted rubric principle is a gap (already tracked by met: false in principles_considered), NOT a misconception. NEVER invent, stretch, or fabricate a flaw, and NEVER report "did not mention X" or "forgot to explain Y" as a misconception.
- If everything the student stated is physically accurate (even if incomplete, e.g., 1/3 or 2/3 principles), set misconception to JSON null (NOT a sentence like "No misconception found").
- follow_up_question rules:
  * When misconception is non-null: ask a focused correction question targeting that specific misconception.
  * When misconception is null: ask a stretch question — a deeper "what if", parameter-change, or transfer question extending the concept beyond what the student already said (NOT a correction question).
- Write correct_point, misconception (when non-null), follow_up_question, feedback (2–3 encouraging sentences), principles_met, and principles_considered following the Language & style rule above.

Return strict JSON matching the schema only.`;

    try {
      const interaction = await createSchemaTeachBackInteraction(
        ai,
        teachBackPrompt,
        TEXT_TEACH_BACK_SCHEMA,
        VOICE_TEACH_BACK_TIMEOUT_MS
      );
      const outputText = interaction.output_text?.trim();
      if (!outputText) {
        res.status(502).json({ error: 'Empty response received from Gemini understanding check.' });
        return;
      }

      const parsed = parseJsonResponse(outputText);
      res.json(normalizeTextTeachBackResult(parsed, language, effectiveRubric));
    } catch (err) {
      console.error('[/api/teach-back error]', err instanceof Error ? err.message : 'Unknown error');
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

export default app;

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KalaKritii server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
