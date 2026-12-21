import type { Lang } from '../lib/i18n';
import type { InclineParams, PendulumParams, ProjectileParams } from '../lib/physics';

export interface NavLinkItem {
  readonly label: string;
  readonly href: string;
}

export interface WorkspaceCtaLabels {
  readonly startFlow: string;
  readonly exploreSandbox: string;
}

export interface ArchitectureSpecItem {
  readonly num: string;
  readonly title: string;
  readonly items: readonly string[];
}

export interface WalkthroughStepItem {
  readonly step: string;
  readonly text: string;
}

export interface ScopeVerifiedItem {
  readonly label: string;
  readonly detail: string;
}

export const BRAND_NAME = 'KalaKritii';

export const FOOTER_META = 'By Sandesh Torkad · English · Marathi + English · Hindi + English';

export const NAV_LINKS: readonly NavLinkItem[] = [
  { label: 'Pipeline', href: '#pipeline' },
  { label: 'Sandbox', href: '#sandbox' },
  { label: 'Compare', href: '#compare' },
  { label: 'Architecture', href: '#architecture' },
];

const ENGLISH_WORKSPACE_CTA_LABELS: WorkspaceCtaLabels = {
  startFlow: 'Upload a sketch',
  exploreSandbox: 'Try live sandbox',
};

export const WORKSPACE_CTA_LABELS: Readonly<Record<Lang, WorkspaceCtaLabels>> = {
  en: ENGLISH_WORKSPACE_CTA_LABELS,
  mr: ENGLISH_WORKSPACE_CTA_LABELS,
  hi: ENGLISH_WORKSPACE_CTA_LABELS,
};

export const HERO_INCLINE_PARAMS: Readonly<InclineParams> = {
  angleDeg: 28,
  massKg: 2.0,
  muK: 0.2,
};

export const HERO_PENDULUM_PARAMS: Readonly<PendulumParams> = {
  lengthM: 1.6,
  angleDeg: 35,
  massKg: 2.0,
};

export const HERO_PROJECTILE_PARAMS: Readonly<ProjectileParams> = {
  velocityMs: 18,
  angleDeg: 45,
  heightM: 0,
};

export const HERO_STAGE_READOUT = 'θ = 28° · m = 2.0 kg · μₖ = 0.20';

export const HERO_STAGE_CONTROLS = {
  sketchOn: 'Sketch on',
  sketchOff: 'Sketch off',
  play: 'Play',
  pause: 'Pause',
  playAria: 'Play preview simulation',
  pauseAria: 'Pause preview simulation',
} as const;

const ENGLISH_COMPARISON_META_LABELS: readonly [string, string, string] = [
  '01 · Built-in demos',
  '02 · Direct answers',
  '03 · Sketch to teach-back',
];

export const COMPARISON_META_LABELS: Readonly<Record<Lang, readonly [string, string, string]>> = {
  en: ENGLISH_COMPARISON_META_LABELS,
  mr: ENGLISH_COMPARISON_META_LABELS,
  hi: ENGLISH_COMPARISON_META_LABELS,
};

export const ARCHITECTURE_SPECS: readonly ArchitectureSpecItem[] = [
  {
    num: '01',
    title: 'Built with',
    items: [
      'gemini-4-hydrogen via Gemini API (automatic fallback: gemini-3.5-flash-lite)',
      'React, Vite, TypeScript, Matter.js, and SVG',
      'Node and Express on Google Cloud Run',
    ],
  },
  {
    num: '02',
    title: 'Gemini 4 does',
    items: [
      'Reads your diagram photo and pulls out labeled values',
      'Evaluates your spoken or typed teach-back with clear feedback',
      'Every model output is schema-validated before use',
    ],
  },
  {
    num: '03',
    title: 'Deterministic code does',
    items: [
      'Physics equations written in unit-tested TypeScript',
      'Canvas force vectors simulated client-side',
      'Instant slider updates and unlimited replays right in your browser',
    ],
  },
  {
    num: '04',
    title: 'Reliability and privacy',
    items: [
      'Unsupported sketches rejected; missing values stay null',
      'API key kept server-side; uploads are not stored',
      'Clearly labeled offline demo mode',
    ],
  },
];

export const LIVE_DEMO_WALKTHROUGH: {
  readonly title: string;
  readonly steps: readonly WalkthroughStepItem[];
  readonly caption: string;
} = {
  title: 'Live demo: one inclined plane, end to end',
  steps: [
    { step: '01', text: 'Photograph an annotated incline' },
    { step: '02', text: 'Experiment: tune angle and friction' },
    { step: '03', text: 'Teach back in Marathi + English why it accelerates' },
    { step: '04', text: 'Diagnose: catch the error, give the fix' },
  ],
  caption: 'Vernacular mechanics workspace · By Sandesh Torkad',
};

export const ARCHITECTURE_SCOPE_NOTES: {
  readonly boundaryLead: string;
  readonly boundaryBody: string;
  readonly verifiedLead: string;
  readonly verifiedItems: readonly ScopeVerifiedItem[];
} = {
  boundaryLead: 'MVP boundary:',
  boundaryBody:
    '4 archetypes (inclined plane, pendulum, projectile, electric circuit) · 3 languages · no login required.',
  verifiedLead: 'Verified in live flow:',
  verifiedItems: [
    { label: 'Recognition', detail: '(safe reject, editable)' },
    { label: 'Physics', detail: '(tested vectors)' },
    { label: 'Learning', detail: '(3-language voice / text)' },
    { label: 'Resilience', detail: '(offline mode)' },
  ],
};
