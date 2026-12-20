import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import type { CopyBundle } from '../../lib/i18n';
import {
  EASE_GRAVITY,
  EASE_PAGE_SETTLE,
  useMotionCapabilities,
} from '../../lib/motion';
import { MagneticButton } from '../motion/MotionPrimitives';

gsap.registerPlugin(ScrollTrigger);

export interface PipelineSectionProps {
  readonly copy: CopyBundle;
  readonly ctaLabel: string;
  readonly onOpenWorkspace: () => void;
}

const STEP_BAR_CLASSES = [
  'bg-accent-sky',
  'bg-accent-teal',
  'bg-accent-purple',
  'bg-accent-orange',
  'bg-accent-green',
] as const;

interface MorphStageSpec {
  readonly id: string;
  readonly num: string;
  readonly shortLabel: string;
  readonly title: string;
  readonly summary: string;
  readonly formulaChip: string;
  readonly accentDotClass: string;
  readonly activePillClass: string;
  readonly scrollProgress: number;
}

const MORPH_STAGES: readonly MorphStageSpec[] = [
  {
    id: 'sketch',
    num: '01',
    shortLabel: 'Sketch',
    title: 'Handwritten notebook diagram',
    summary:
      'Snap an annotated inclined plane straight from your notebook. KalaKritii reads the slope geometry, angle θ, and labeled mass m without guessing.',
    formulaChip: 'Notebook photo → geometry',
    accentDotClass: 'bg-ink-navy',
    activePillClass: 'border-ink-navy bg-ink-navy text-white shadow-soft',
    scrollProgress: 0.02,
  },
  {
    id: 'verify',
    num: '02',
    shortLabel: 'Verify',
    title: 'Values & provenance lock on',
    summary:
      'Parsed numbers snap directly onto the diagram with editable provenance chips. Any unwritten value stays blank for you to confirm.',
    formulaChip: 'θ = 28° · m = 2.0 kg · μₖ = 0.20',
    accentDotClass: 'bg-accent-teal',
    activePillClass: 'border-accent-teal bg-accent-teal text-white shadow-soft',
    scrollProgress: 0.33,
  },
  {
    id: 'predict',
    num: '03',
    shortLabel: 'Predict',
    title: 'Force vectors ignite under gravity',
    summary:
      'Lock in a prediction, then press play. Normal force N, gravity along the ramp mg sin θ, and kinetic friction fₖ drive real acceleration down the slope.',
    formulaChip: 'a = g(sin θ − μₖ cos θ) = 2.86 m/s²',
    accentDotClass: 'bg-accent-orange',
    activePillClass: 'border-accent-orange bg-accent-orange text-white shadow-soft',
    scrollProgress: 0.68,
  },
  {
    id: 'teach-back',
    num: '04',
    shortLabel: 'Teach Back',
    title: 'Vernacular voice & 3-principle check',
    summary:
      'Explain why the block accelerated in English, Marathi + English, or Hindi + English. KalaKritii checks your reasoning against the three core principles.',
    formulaChip: '3 / 3 principles · Demonstrated',
    accentDotClass: 'bg-accent-green',
    activePillClass: 'border-accent-green bg-accent-green text-white shadow-soft',
    scrollProgress: 0.98,
  },
] as const;

/** Exact cubic-bezier evaluator so GSAP block slide matches EASE_GRAVITY ([0.55, 0, 0.85, 0.36]). */
function createCubicBezierEase(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): (t: number) => number {
  const sample = (u: number, p1: number, p2: number) =>
    3 * (1 - u) * (1 - u) * u * p1 + 3 * (1 - u) * u * u * p2 + u * u * u;

  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 12; i += 1) {
      const mid = (lo + hi) * 0.5;
      if (sample(mid, x1, x2) < t) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return sample((lo + hi) * 0.5, y1, y2);
  };
}

const GRAVITY_GSAP_EASE = createCubicBezierEase(
  EASE_GRAVITY[0],
  EASE_GRAVITY[1],
  EASE_GRAVITY[2],
  EASE_GRAVITY[3]
);

// Exact displacement along the 27.1° inclined plane (top 432,94 -> bottom 96,266)
const BLOCK_SLIDE_DX = -131.7;
const BLOCK_SLIDE_DY = 67.4;

export function PipelineSection({
  copy,
  ctaLabel,
  onOpenWorkspace,
}: Readonly<PipelineSectionProps>) {
  const [activeStage, setActiveStage] = useState(0);
  const [isDesktopPinned, setIsDesktopPinned] = useState(false);

  const sceneRootRef = useRef<HTMLDivElement | null>(null);
  const pinTargetRef = useRef<HTMLDivElement | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const isDesktopPinnedRef = useRef(false);

  const { prefersReducedMotion } = useMotionCapabilities();

  // Desktop-only (>= 1024px & no reduced motion) GSAP ScrollTrigger pin + scrubbed 4-stage morph
  useEffect(() => {
    const root = sceneRootRef.current;
    const pinTarget = pinTargetRef.current;
    if (!root || !pinTarget) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      isDesktopPinnedRef.current = true;
      setIsDesktopPinned(true);

      const ctx = gsap.context(() => {
        gsap.set('[data-progress-bar]', { scaleX: 0.06, transformOrigin: 'left center' });
        gsap.set('[data-stage="1"]', { opacity: 1, y: 0 });
        gsap.set('[data-stage="2"]', { opacity: 0, y: 10, scale: 0.94, transformOrigin: '50% 50%' });
        gsap.set('[data-stage="3-vectors"]', { opacity: 0, scale: 0.86, svgOrigin: '333.5 125.3' });
        gsap.set('[data-stage="3-meta"]', { opacity: 0, y: 8 });
        gsap.set('[data-stage="3-trail"]', { opacity: 0, strokeDashoffset: 154 });
        gsap.set('[data-block-mover]', { x: 0, y: 0 });
        gsap.set('[data-stage="4"]', { opacity: 0, y: 10 });
        gsap.set('[data-stage="4-wave"]', { opacity: 0, scale: 0.86, svgOrigin: '88 72' });
        gsap.set('[data-stage="4-check"]', { strokeDashoffset: 24 });

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: pinTarget,
            start: 'top 84px',
            end: () => '+=' + Math.min(window.innerHeight, 820),
            pin: true,
            pinSpacing: true,
            scrub: 0.5,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress;
              const next = p < 0.22 ? 0 : p < 0.52 ? 1 : p < 0.82 ? 2 : 3;
              setActiveStage((prev) => (prev === next ? prev : next));
            },
          },
        });

        // Continuous top progress bar across all 4 stages (t = 0..3)
        tl.to('[data-progress-bar]', { scaleX: 1, duration: 3, ease: 'none' }, 0);

        // Stage 0 -> 1: Sketch -> Verify (t = 0.15..0.85, plateau 0.85..1.12)
        tl.to('[data-stage="1"]', { opacity: 0.28, duration: 0.55, ease: 'power1.out' }, 0.18)
          .to(
            '[data-stage="2"]',
            { opacity: 1, y: 0, scale: 1, duration: 0.62, stagger: 0.08, ease: 'power2.out' },
            0.26
          );

        // Stage 1 -> 2: Verify -> Predict + Gravity Block Slide (t = 1.15..1.98, plateau 1.98..2.15)
        tl.to('[data-stage="2"]', { opacity: 0.2, y: -4, duration: 0.4, ease: 'power1.out' }, 1.14)
          .to(
            '[data-stage="3-vectors"]',
            { opacity: 1, scale: 1, duration: 0.36, ease: 'power2.out' },
            1.2
          )
          .to('[data-stage="3-meta"]', { opacity: 1, y: 0, duration: 0.36, ease: 'power2.out' }, 1.24)
          .to(
            '[data-block-mover]',
            {
              x: BLOCK_SLIDE_DX,
              y: BLOCK_SLIDE_DY,
              duration: 0.72,
              ease: GRAVITY_GSAP_EASE,
            },
            1.26
          )
          .to(
            '[data-stage="3-trail"]',
            {
              opacity: 0.85,
              strokeDashoffset: 0,
              duration: 0.72,
              ease: GRAVITY_GSAP_EASE,
            },
            1.26
          );

        // Stage 2 -> 3: Predict -> Teach Back (t = 2.18..2.85, plateau 2.85..3.00)
        tl.to('[data-stage="3-vectors"]', { opacity: 0.38, duration: 0.38 }, 2.16)
          .to('[data-stage="3-meta"]', { opacity: 0, duration: 0.3 }, 2.16)
          .to('[data-stage="4"]', { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 2.22)
          .to(
            '[data-stage="4-wave"]',
            { opacity: 1, scale: 1, duration: 0.46, stagger: 0.08, ease: 'power2.out' },
            2.28
          )
          .to(
            '[data-stage="4-check"]',
            { strokeDashoffset: 0, duration: 0.44, stagger: 0.1, ease: 'power2.out' },
            2.38
          );

        scrollTriggerRef.current = tl.scrollTrigger ?? null;
      }, root);

      return () => {
        isDesktopPinnedRef.current = false;
        scrollTriggerRef.current = null;
        ctx.revert();
        setIsDesktopPinned(false);
      };
    });

    return () => {
      isDesktopPinnedRef.current = false;
      mm.revert();
    };
  }, []);

  // Mobile (< 1024px) & prefers-reduced-motion: no pinning; tap any stage pill to morph smoothly
  useEffect(() => {
    if (isDesktopPinned || isDesktopPinnedRef.current) return;
    const root = sceneRootRef.current;
    if (!root) return;

    const q = gsap.utils.selector(root);
    const dur = prefersReducedMotion ? 0.18 : 0.44;
    const slideDur = prefersReducedMotion ? 0.18 : 0.72;

    const tweens: gsap.core.Tween[] = [
      gsap.to(q('[data-progress-bar]'), {
        scaleX: (activeStage + 1) / MORPH_STAGES.length,
        transformOrigin: 'left center',
        duration: dur,
        ease: 'power2.out',
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="1"]'), {
        opacity: activeStage === 0 ? 1 : 0.28,
        y: 0,
        duration: dur,
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="2"]'), {
        opacity: activeStage === 1 ? 1 : activeStage > 1 ? 0.2 : 0,
        y: activeStage === 1 ? 0 : prefersReducedMotion ? 0 : 8,
        scale: activeStage === 1 ? 1 : prefersReducedMotion ? 1 : 0.95,
        transformOrigin: '50% 50%',
        duration: dur,
        stagger: prefersReducedMotion ? 0 : 0.06,
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="3-vectors"]'), {
        opacity: activeStage === 2 ? 1 : activeStage === 3 ? 0.38 : 0,
        scale: activeStage >= 2 ? 1 : prefersReducedMotion ? 1 : 0.9,
        svgOrigin: '333.5 125.3',
        duration: dur,
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="3-meta"]'), {
        opacity: activeStage === 2 ? 1 : 0,
        y: activeStage === 2 ? 0 : prefersReducedMotion ? 0 : 6,
        duration: dur,
        overwrite: 'auto',
      }),
      gsap.to(q('[data-block-mover]'), {
        x: activeStage >= 2 ? BLOCK_SLIDE_DX : 0,
        y: activeStage >= 2 ? BLOCK_SLIDE_DY : 0,
        duration: slideDur,
        ease:
          activeStage >= 2 && !prefersReducedMotion
            ? GRAVITY_GSAP_EASE
            : 'power2.out',
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="3-trail"]'), {
        opacity: activeStage >= 2 ? 0.85 : 0,
        strokeDashoffset: activeStage >= 2 ? 0 : 154,
        duration: slideDur,
        ease:
          activeStage >= 2 && !prefersReducedMotion
            ? GRAVITY_GSAP_EASE
            : 'power2.out',
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="4"]'), {
        opacity: activeStage === 3 ? 1 : 0,
        y: activeStage === 3 ? 0 : prefersReducedMotion ? 0 : 8,
        duration: dur,
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="4-wave"]'), {
        opacity: activeStage === 3 ? 1 : 0,
        scale: activeStage === 3 ? 1 : prefersReducedMotion ? 1 : 0.9,
        svgOrigin: '88 72',
        duration: dur,
        stagger: prefersReducedMotion ? 0 : 0.06,
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="4-check"]'), {
        strokeDashoffset: activeStage === 3 ? 0 : 24,
        duration: dur,
        stagger: prefersReducedMotion ? 0 : 0.08,
        overwrite: 'auto',
      }),
    ];

    return () => {
      tweens.forEach((t) => t.kill());
    };
  }, [activeStage, isDesktopPinned, prefersReducedMotion]);

  const handleStageSelect = (index: number) => {
    setActiveStage(index);
    const st = scrollTriggerRef.current;
    if (isDesktopPinned && st) {
      const targetProgress = MORPH_STAGES[index]?.scrollProgress ?? 0;
      const targetY = st.start + (st.end - st.start) * targetProgress;
      window.scrollTo({
        top: targetY,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  };

  const currentStage = MORPH_STAGES[activeStage] ?? MORPH_STAGES[0];

  return (
    <section
      id="pipeline"
      className="scroll-mt-20 bg-transparent py-20 md:py-28"
    >
      <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
        <div>
          <h2 className="type-heading-1 text-ink">
            {copy.pipelineTitle}
          </h2>
          <p className="mt-3 type-body-md text-ink-secondary">{copy.pipelineSub}</p>
        </div>

        {/* Notebook-to-Lab 4-Stage Morphing Scroll Scene (GSAP + ScrollTrigger desktop pin <= 1vh) */}
        <div ref={sceneRootRef} className="mt-10">
          <div
            ref={pinTargetRef}
            className="overflow-hidden rounded-xl border border-hairline bg-surface shadow-elevated"
          >
            {/* Stage Selector Bar + GPU ScaleX Progress Line */}
            <div className="border-b border-hairline bg-canvas-soft/75 px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-navy">
                    Notebook to Lab
                  </span>
                  <span className="hidden font-mono text-xs text-ink-muted sm:inline">
                    {isDesktopPinned
                      ? '· Scroll or pick a stage'
                      : '· Tap any stage to inspect'}
                  </span>
                </div>

                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label="Notebook to Lab stages"
                >
                  {MORPH_STAGES.map((stage, idx) => {
                    const isActive = idx === activeStage;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => handleStageSelect(idx)}
                        aria-pressed={isActive}
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                          isActive
                            ? stage.activePillClass
                            : 'border-hairline bg-surface text-ink-secondary hover:border-hairline-strong hover:text-ink'
                        }`}
                      >
                        <span className="font-mono tabular-nums opacity-80">
                          {stage.num}
                        </span>
                        <span>{stage.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className="mt-3 h-1 w-full overflow-hidden rounded-full bg-hairline"
                aria-hidden="true"
              >
                <div
                  data-progress-bar="true"
                  className="h-full w-full origin-left rounded-full bg-gradient-to-r from-ink-navy via-accent-teal via-60% to-accent-green"
                  style={{ transform: 'scaleX(0.25)' }}
                />
              </div>
            </div>

            {/* Unified SVG Lab Notebook + Synchronized Narrative Panel */}
            <div className="grid items-center lg:grid-cols-12">
              {/* Unified Morphing SVG Diagram */}
              <div className="relative border-b border-hairline bg-surface p-3 sm:p-5 lg:col-span-7 lg:border-r lg:border-b-0">
                <div className="notebook-ruled-sheet overflow-hidden rounded-lg border border-hairline/90">
                  <svg
                    viewBox="0 0 560 320"
                    fill="none"
                    className="block h-auto max-h-[340px] w-full"
                    role="img"
                    aria-label={`Notebook to Lab diagram showing stage ${currentStage.num}: ${currentStage.shortLabel} — ${currentStage.title}`}
                  >
                    {/* Subtle squared lab paper ticks */}
                    <g opacity="0.35" stroke="#14213d" strokeWidth="0.75">
                      <path d="M54 20 V300 M506 20 V300" strokeDasharray="2 6" />
                      <path d="M46 266 H518" strokeOpacity="0.6" />
                    </g>

                    {/* Persistent Ground Baseline & Hatching */}
                    <g>
                      <path
                        d="M64 266 Q 280 264.5 496 266"
                        stroke="#14213d"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M84 266 L76 276 M116 266 L108 276 M148 266 L140 276 M180 266 L172 276 M212 266 L204 276 M244 266 L236 276 M276 266 L268 276 M308 266 L300 276 M340 266 L332 276 M372 266 L364 276 M404 266 L396 276 M436 266 L428 276 M468 266 L460 276"
                        stroke="#14213d"
                        strokeOpacity="0.28"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                      {/* Persistent Inclined Plane Triangle */}
                      <path
                        d="M96 266 L432 94 L432 266 Z"
                        fill="rgba(0, 117, 222, 0.045)"
                        stroke="#14213d"
                        strokeWidth="2.1"
                        strokeLinejoin="round"
                      />
                      {/* Right-angle corner marker */}
                      <path
                        d="M416 266 V250 H432"
                        stroke="#14213d"
                        strokeOpacity="0.45"
                        strokeWidth="1.3"
                      />
                      {/* Angle theta arc */}
                      <path
                        d="M152 266 A56 56 0 0 0 146 240.5"
                        stroke="#0075de"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* STAGE 1 LAYER: Hand-drawn pencil sketch guidelines & camera corner frame */}
                    <g data-stage="1">
                      {/* Notebook photo viewfinder corners */}
                      <path
                        d="M52 46 V28 H70 M508 46 V28 H490 M52 274 V292 H70 M508 274 V292 H490"
                        stroke="#615d59"
                        strokeOpacity="0.55"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {/* Sketchy pencil double-stroke along slope */}
                      <path
                        d="M98 263 Q 264 176 430 92"
                        stroke="#615d59"
                        strokeOpacity="0.45"
                        strokeWidth="1.2"
                        strokeDasharray="6 4"
                        strokeLinecap="round"
                      />
                      {/* Pencil hand-annotations */}
                      <text
                        x="162"
                        y="256"
                        fill="#31302e"
                        fontSize="14"
                        fontStyle="italic"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        θ = 28°
                      </text>
                      <text
                        x="362"
                        y="102"
                        fill="#31302e"
                        fontSize="13"
                        fontStyle="italic"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        m = 2 kg
                      </text>
                      <text
                        x="64"
                        y="44"
                        fill="#615d59"
                        fontSize="11"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        RAW NOTEBOOK PHOTO
                      </text>
                    </g>

                    {/* STAGE 3 MOTION TRAIL (behind block along slope) */}
                    <g>
                      <path
                        data-stage="3-trail"
                        d="M333.5 125.3 L201.8 192.7"
                        stroke="#e89c17"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray="154"
                        strokeDashoffset="154"
                        opacity="0"
                      />
                    </g>

                    {/* PERSISTENT BLOCK + STAGE 3 FORCE VECTORS (slide together down the slope) */}
                    <g data-block-mover="true">
                      {/* Block body */}
                      <g transform="translate(333.5, 125.3) rotate(-27.1)">
                        <rect
                          x="-29"
                          y="-17"
                          width="58"
                          height="34"
                          rx="4"
                          fill="#ffffff"
                          stroke="#14213d"
                          strokeWidth="2.1"
                        />
                        <text
                          x="0"
                          y="5"
                          textAnchor="middle"
                          fill="#14213d"
                          fontSize="13"
                          fontWeight="600"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          m
                        </text>
                      </g>

                      {/* STAGE 3 VECTORS: N (teal), mg sin θ (marigold/orange), fₖ (blue), mg (navy) */}
                      <g data-stage="3-vectors" opacity="0">
                        {/* Normal N (up-left perpendicular to slope) */}
                        <line
                          x1="325.8"
                          y1="110.2"
                          x2="297.5"
                          y2="55"
                          stroke="#2a9d99"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                        />
                        <path d="M295 50.2 L303.6 56 L295.4 60.2 Z" fill="#2a9d99" />
                        <text
                          x="280"
                          y="56"
                          fill="#2a9d99"
                          fontSize="13"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          N
                        </text>

                        {/* Gravity component mg sin θ (down-left along slope) */}
                        <line
                          x1="307.7"
                          y1="138.5"
                          x2="238.3"
                          y2="174"
                          stroke="#dd5b00"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                        />
                        <path d="M233 176.7 L243 176.8 L238.8 168.6 Z" fill="#dd5b00" />
                        <text
                          x="220"
                          y="163"
                          fill="#dd5b00"
                          fontSize="12"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          mg sin θ
                        </text>

                        {/* Kinetic friction fₖ (up-right opposing motion) */}
                        <line
                          x1="359.3"
                          y1="112.1"
                          x2="399"
                          y2="91.8"
                          stroke="#0075de"
                          strokeWidth="2.3"
                          strokeLinecap="round"
                        />
                        <path d="M404 89.2 L394.4 89 L398.6 97.2 Z" fill="#0075de" />
                        <text
                          x="408"
                          y="87"
                          fill="#0075de"
                          fontSize="12"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          fₖ
                        </text>

                        {/* Weight mg (straight down) */}
                        <line
                          x1="333.5"
                          y1="143"
                          x2="333.5"
                          y2="192"
                          stroke="#14213d"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <path d="M333.5 197.5 L329.2 189.5 L337.8 189.5 Z" fill="#14213d" />
                        <text
                          x="342"
                          y="194"
                          fill="#14213d"
                          fontSize="12"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          mg
                        </text>
                      </g>
                    </g>

                    {/* STAGE 2 LAYER: Verified value chips & provenance badges locking onto diagram */}
                    <g>
                      {/* Chip 1: Angle */}
                      <g data-stage="2" opacity="0">
                        <path
                          d="M150 184 L148 242"
                          stroke="#2a9d99"
                          strokeWidth="1.4"
                          strokeDasharray="3 3"
                        />
                        <circle cx="148" cy="242" r="3.5" fill="#2a9d99" />
                        <rect
                          x="66"
                          y="142"
                          width="148"
                          height="42"
                          rx="8"
                          fill="#ffffff"
                          stroke="#2a9d99"
                          strokeWidth="1.5"
                        />
                        <circle cx="80" cy="156" r="3.5" fill="#2a9d99" />
                        <text
                          x="90"
                          y="160"
                          fill="#14213d"
                          fontSize="12"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          θ = 28°
                        </text>
                        <text
                          x="90"
                          y="175"
                          fill="#2a9d99"
                          fontSize="10"
                          fontWeight="600"
                          fontFamily="Inter, system-ui, sans-serif"
                        >
                          Detected · Editable
                        </text>
                      </g>

                      {/* Chip 2: Mass */}
                      <g data-stage="2" opacity="0">
                        <path
                          d="M420 68 L354 110"
                          stroke="#2a9d99"
                          strokeWidth="1.4"
                          strokeDasharray="3 3"
                        />
                        <circle cx="354" cy="110" r="3.5" fill="#2a9d99" />
                        <rect
                          x="362"
                          y="26"
                          width="156"
                          height="42"
                          rx="8"
                          fill="#ffffff"
                          stroke="#2a9d99"
                          strokeWidth="1.5"
                        />
                        <circle cx="376" cy="40" r="3.5" fill="#2a9d99" />
                        <text
                          x="386"
                          y="44"
                          fill="#14213d"
                          fontSize="12"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          m = 2.0 kg
                        </text>
                        <text
                          x="386"
                          y="59"
                          fill="#2a9d99"
                          fontSize="10"
                          fontWeight="600"
                          fontFamily="Inter, system-ui, sans-serif"
                        >
                          Detected · Editable
                        </text>
                      </g>

                      {/* Chip 3: Kinetic Friction */}
                      <g data-stage="2" opacity="0">
                        <path
                          d="M380 222 L316 178"
                          stroke="#e89c17"
                          strokeWidth="1.4"
                          strokeDasharray="3 3"
                        />
                        <circle cx="316" cy="178" r="3.5" fill="#e89c17" />
                        <rect
                          x="376"
                          y="204"
                          width="156"
                          height="42"
                          rx="8"
                          fill="#ffffff"
                          stroke="#e89c17"
                          strokeWidth="1.5"
                        />
                        <circle cx="390" cy="218" r="3.5" fill="#e89c17" />
                        <text
                          x="400"
                          y="222"
                          fill="#14213d"
                          fontSize="12"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          μₖ = 0.20
                        </text>
                        <text
                          x="400"
                          y="237"
                          fill="#793400"
                          fontSize="10"
                          fontWeight="600"
                          fontFamily="Inter, system-ui, sans-serif"
                        >
                          Confirmed by student
                        </text>
                      </g>
                    </g>

                    {/* STAGE 3 LIVE ACCELERATION BADGE */}
                    <g data-stage="3-meta" opacity="0">
                      <rect
                        x="64"
                        y="28"
                        width="196"
                        height="44"
                        rx="8"
                        fill="#ffffff"
                        stroke="#e89c17"
                        strokeWidth="1.5"
                      />
                      <circle cx="80" cy="44" r="4" fill="#dd5b00" />
                      <text
                        x="92"
                        y="48"
                        fill="#14213d"
                        fontSize="12"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        a = 2.86 m/s²
                      </text>
                      <text
                        x="92"
                        y="63"
                        fill="#615d59"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        mg sin θ &gt; μₖ mg cos θ
                      </text>
                    </g>

                    {/* STAGE 4 LAYER: Voice ripple arcs + 3-principle green rubric checkmarks */}
                    <g data-stage="4" opacity="0">
                      {/* Voice mic badge */}
                      <circle
                        cx="88"
                        cy="72"
                        r="22"
                        fill="#eef6fd"
                        stroke="#0075de"
                        strokeWidth="1.8"
                      />
                      <rect
                        x="83"
                        y="60"
                        width="10"
                        height="16"
                        rx="5"
                        fill="#0075de"
                      />
                      <path
                        d="M78 73 A10 10 0 0 0 98 73 M88 83 V88"
                        stroke="#0075de"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />

                      {/* Concentric voice ripple arcs */}
                      <path
                        data-stage="4-wave"
                        d="M118 58 A22 22 0 0 1 118 86"
                        stroke="#0075de"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <path
                        data-stage="4-wave"
                        d="M128 50 A34 34 0 0 1 128 94"
                        stroke="#2a9d99"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <path
                        data-stage="4-wave"
                        d="M139 42 A46 46 0 0 1 139 102"
                        stroke="#1aae39"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />

                      <text
                        x="64"
                        y="112"
                        fill="#31302e"
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        EN · मराठी · हिन्दी
                      </text>

                      {/* 3-principle green rubric card */}
                      <rect
                        x="284"
                        y="22"
                        width="252"
                        height="118"
                        rx="10"
                        fill="#ffffff"
                        stroke="#1aae39"
                        strokeWidth="1.6"
                      />
                      <text
                        x="300"
                        y="42"
                        fill="#1aae39"
                        fontSize="10"
                        fontWeight="700"
                        letterSpacing="0.5"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        RUBRIC COVERAGE · 3 / 3
                      </text>

                      {/* Principle 1 */}
                      <circle cx="308" cy="64" r="8" fill="#eef9f1" />
                      <path
                        data-stage="4-check"
                        d="M304 64.2 L307 67.2 L312.5 61"
                        stroke="#1aae39"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="24"
                        strokeDashoffset="24"
                      />
                      <text
                        x="324"
                        y="68"
                        fill="#14213d"
                        fontSize="11.5"
                        fontWeight="500"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        Slope gravity: mg sin θ
                      </text>

                      {/* Principle 2 */}
                      <circle cx="308" cy="91" r="8" fill="#eef9f1" />
                      <path
                        data-stage="4-check"
                        d="M304 91.2 L307 94.2 L312.5 88"
                        stroke="#1aae39"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="24"
                        strokeDashoffset="24"
                      />
                      <text
                        x="324"
                        y="95"
                        fill="#14213d"
                        fontSize="11.5"
                        fontWeight="500"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        Friction opposes: μₖ mg cos θ
                      </text>

                      {/* Principle 3 */}
                      <circle cx="308" cy="118" r="8" fill="#eef9f1" />
                      <path
                        data-stage="4-check"
                        d="M304 118.2 L307 121.2 L312.5 115"
                        stroke="#1aae39"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="24"
                        strokeDashoffset="24"
                      />
                      <text
                        x="324"
                        y="122"
                        fill="#14213d"
                        fontSize="11.5"
                        fontWeight="500"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        Mass m cancels in acceleration
                      </text>

                      {/* Verdict badge */}
                      <rect
                        x="362"
                        y="278"
                        width="162"
                        height="28"
                        rx="14"
                        fill="#eef9f1"
                        stroke="#1aae39"
                        strokeWidth="1.2"
                      />
                      <circle cx="378" cy="292" r="4" fill="#1aae39" />
                      <text
                        x="390"
                        y="296"
                        fill="#14213d"
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        Verdict: Demonstrated
                      </text>
                    </g>
                  </svg>
                </div>
              </div>

              {/* Synchronized 4-Stage Narrative Panel */}
              <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
                <div className="min-h-[152px]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={currentStage.id}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: 10 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: -8 }
                      }
                      transition={{ duration: 0.24, ease: EASE_PAGE_SETTLE }}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full shrink-0 ${currentStage.accentDotClass}`}
                          aria-hidden="true"
                        />
                        <span className="font-mono text-xs font-semibold uppercase tracking-wide text-ink-muted tabular-nums">
                          Stage {currentStage.num} · {currentStage.shortLabel}
                        </span>
                      </div>

                      <h3 className="mt-2.5 type-heading-3 text-ink">
                        {currentStage.title}
                      </h3>

                      <p className="mt-2.5 type-body-sm leading-relaxed text-ink-secondary">
                        {currentStage.summary}
                      </p>

                      <div className="mt-4 inline-flex items-center rounded-md border border-hairline bg-canvas-soft px-3 py-1.5 font-mono text-xs font-medium text-ink">
                        {currentStage.formulaChip}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Synchronized 4-step index rail */}
                <ol className="mt-5 grid grid-cols-2 gap-2 border-t border-hairline pt-4 sm:grid-cols-4 lg:grid-cols-2">
                  {MORPH_STAGES.map((stage, idx) => {
                    const isCurrent = idx === activeStage;
                    const isDone = idx < activeStage;
                    return (
                      <li key={stage.id}>
                        <button
                          type="button"
                          onClick={() => handleStageSelect(idx)}
                          aria-current={isCurrent ? 'step' : undefined}
                          className={`flex min-h-11 w-full items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            isCurrent
                              ? 'border-primary/40 bg-primary-tint font-semibold text-ink'
                              : isDone
                                ? 'border-hairline bg-canvas-soft/70 text-ink-secondary hover:text-ink'
                                : 'border-hairline/70 bg-surface text-ink-muted hover:border-hairline-strong hover:text-ink'
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${
                              isCurrent || isDone
                                ? stage.accentDotClass
                                : 'bg-hairline-strong'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="font-mono tabular-nums">{stage.num}</span>
                          <span className="truncate">{stage.shortLabel}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </div>
        </div>

        {/* Existing 5-step cards (readable & scannable) with ink-bar draw accents */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {copy.pipelineSteps.map((s, index) => {
            const barClass = STEP_BAR_CLASSES[index] ?? STEP_BAR_CLASSES[0];

            return (
              <div
                key={s.step}
                className="feature-card flex flex-col overflow-hidden rounded-lg border border-hairline bg-surface"
              >
                <motion.div
                  className={`h-1.5 w-full origin-left ${barClass}`}
                  aria-hidden="true"
                  initial={prefersReducedMotion ? { opacity: 0.8 } : { scaleX: 0 }}
                  whileInView={prefersReducedMotion ? { opacity: 1 } : { scaleX: 1 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{
                    duration: prefersReducedMotion ? 0.16 : 0.58,
                    delay: prefersReducedMotion ? 0 : index * 0.06,
                    ease: EASE_PAGE_SETTLE,
                  }}
                />
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <span className="font-mono text-xs font-semibold text-ink-muted tabular-nums">
                      {s.step}
                    </span>
                    <h3 className="mt-3 text-[17px] font-bold tracking-[-0.015em] leading-snug text-ink">
                      {s.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{s.body}</p>
                  </div>
                  <p className="mt-6 border-t border-hairline pt-3 text-xs font-medium text-ink-muted">
                    {s.tag}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="feature-card-elevated mt-6 rounded-lg border border-hairline bg-surface px-6 py-5 shadow-soft">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 text-sm xl:flex-nowrap">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary whitespace-nowrap shrink-0">
              {copy.resultLead}
            </span>
            <span className="inline-flex items-center gap-2 font-semibold text-ink whitespace-nowrap shrink-0">
              <span className="h-2 w-2 rounded-full bg-accent-green shrink-0" aria-hidden="true" />
              <span>{copy.verdictLabels.demonstrated}</span>
            </span>
            <span className="text-hairline-strong shrink-0" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-2 font-semibold text-ink whitespace-nowrap shrink-0">
              <span className="h-2 w-2 rounded-full bg-accent-orange shrink-0" aria-hidden="true" />
              <span>{copy.verdictLabels.partial}</span>
            </span>
            <span className="text-hairline-strong shrink-0" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-2 font-semibold text-ink whitespace-nowrap shrink-0">
              <span className="h-2 w-2 rounded-full bg-accent-pink shrink-0" aria-hidden="true" />
              <span>{copy.verdictLabels.misconception}</span>
            </span>
            <span className="text-ink-secondary">{copy.resultBody}</span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6 md:flex-nowrap">
          <p className="text-sm text-ink-muted">{copy.pipelineNote}</p>
          <MagneticButton
            type="button"
            onClick={onOpenWorkspace}
            className="btn-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-base font-medium text-on-primary whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
