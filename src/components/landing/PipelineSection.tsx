import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import type { CopyBundle } from '../../lib/i18n';
import {
  EASE_GRAVITY,
  EASE_PAGE_SETTLE,
  useMotionCapabilities,
} from '../../lib/motion';

gsap.registerPlugin(ScrollTrigger);

export interface PipelineSectionProps {
  readonly copy: CopyBundle;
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

// Exact displacement along the 27.04° inclined plane (top 456,80 -> bottom 72,276)
// Block start center: (340.3, 118.9) -> end center: (240.4, 169.8)
const BLOCK_SLIDE_DX = -99.9;
const BLOCK_SLIDE_DY = 50.9;

export function PipelineSection({ copy }: Readonly<PipelineSectionProps>) {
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
        gsap.set('[data-stage="3-vectors"]', { opacity: 0 });
        gsap.set('[data-stage="3-shaft"]', { strokeDashoffset: 80 });
        gsap.set('[data-stage="3-meta"]', { opacity: 0, y: 8 });
        gsap.set('[data-stage="3-trail"]', { opacity: 0, strokeDashoffset: 116 });
        gsap.set('[data-block-mover]', { x: 0, y: 0 });
        gsap.set('[data-stage="4"]', { opacity: 0, y: 10 });
        gsap.set('[data-stage="4-wave"]', { opacity: 0, scale: 0.86, svgOrigin: '88 78' });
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
        tl.to('[data-stage="1"]', { opacity: 0, duration: 0.42, ease: 'power1.out' }, 0.18)
          .to(
            '[data-stage="2"]',
            { opacity: 1, y: 0, scale: 1, duration: 0.62, stagger: 0.08, ease: 'power2.out' },
            0.26
          );

        // Stage 1 -> 2: Verify -> Predict + Gravity Block Slide (t = 1.12..1.98, plateau 1.98..2.15)
        tl.to('[data-stage="2"]', { opacity: 0, y: -4, duration: 0.3, ease: 'power1.out' }, 1.1)
          .to(
            '[data-stage="3-vectors"]',
            { opacity: 1, duration: 0.3, ease: 'power2.out' },
            1.2
          )
          .to(
            '[data-stage="3-shaft"]',
            { strokeDashoffset: 0, duration: 0.34, stagger: 0.04, ease: 'power2.out' },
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

        // Stage 2 -> 3: Predict -> Teach Back (t = 2.16..2.85, plateau 2.85..3.00)
        tl.to('[data-stage="3-vectors"]', { opacity: 0, duration: 0.34 }, 2.16)
          .to('[data-stage="3-meta"]', { opacity: 0, duration: 0.28 }, 2.16)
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
        opacity: activeStage === 0 ? 1 : 0,
        y: 0,
        duration: dur,
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="2"]'), {
        opacity: activeStage === 1 ? 1 : 0,
        y: activeStage === 1 ? 0 : prefersReducedMotion ? 0 : 8,
        scale: activeStage === 1 ? 1 : prefersReducedMotion ? 1 : 0.95,
        transformOrigin: '50% 50%',
        duration: dur,
        stagger: prefersReducedMotion ? 0 : 0.06,
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="3-vectors"]'), {
        opacity: activeStage === 2 ? 1 : 0,
        duration: dur,
        overwrite: 'auto',
      }),
      gsap.to(q('[data-stage="3-shaft"]'), {
        strokeDashoffset: activeStage >= 2 ? 0 : 80,
        duration: dur,
        stagger: prefersReducedMotion ? 0 : 0.04,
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
        strokeDashoffset: activeStage >= 2 ? 0 : 116,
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
        svgOrigin: '88 78',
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
      className="scroll-mt-20 bg-transparent py-10 md:py-14"
    >
      <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
        <div>
          <h2 className="type-heading-1 text-ink">
            {copy.pipelineTitle}
          </h2>
          <p className="mt-3 type-body-md text-ink-secondary">{copy.pipelineSub}</p>
        </div>

        {/* Notebook-to-Lab 4-Stage Morphing Scroll Scene (GSAP + ScrollTrigger desktop pin <= 1vh) */}
        <div ref={sceneRootRef} className="mt-7">
          <div
            ref={pinTargetRef}
            className="overflow-hidden rounded-xl border border-hairline bg-surface shadow-elevated"
          >
            {/* Stage Selector Bar + GPU ScaleX Progress Line */}
            <div className="border-b border-hairline bg-canvas-soft/75 px-4 py-3.5 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-semibold uppercase tracking-wider text-ink-navy">
                    Notebook to Lab
                  </span>
                  <span className="hidden font-mono text-[13px] text-ink-muted sm:inline">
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
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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
                    className="block h-auto max-h-[380px] w-full"
                    role="img"
                    aria-label={`Notebook to Lab diagram showing stage ${currentStage.num}: ${currentStage.shortLabel} — ${currentStage.title}`}
                  >
                    {/* Subtle squared lab paper ticks */}
                    <g opacity="0.32" stroke="#14213d" strokeWidth="0.75">
                      <path d="M40 16 V304 M520 16 V304" strokeDasharray="2 6" />
                      <path d="M36 276 H526" strokeOpacity="0.6" />
                    </g>

                    {/* Persistent Ground Baseline, Hatching & Inclined Plane */}
                    <g>
                      <path
                        d="M52 276 Q 280 274.5 508 276"
                        stroke="#14213d"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                      />
                      <path
                        d="M74 276 L66 286 M108 276 L100 286 M142 276 L134 286 M176 276 L168 286 M210 276 L202 286 M244 276 L236 286 M278 276 L270 286 M312 276 L304 286 M346 276 L338 286 M380 276 L372 286 M414 276 L406 286 M448 276 L440 286 M482 276 L474 286"
                        stroke="#14213d"
                        strokeOpacity="0.28"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                      {/* Persistent Inclined Plane Triangle (27.04°) */}
                      <path
                        d="M72 276 L456 80 L456 276 Z"
                        fill="rgba(0, 117, 222, 0.045)"
                        stroke="#14213d"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                      />
                      {/* Right-angle corner marker */}
                      <path
                        d="M440 276 V260 H456"
                        stroke="#14213d"
                        strokeOpacity="0.45"
                        strokeWidth="1.3"
                      />
                      {/* Angle theta arc & clean persistent angle label */}
                      <path
                        d="M138 276 A66 66 0 0 0 130.8 246"
                        stroke="#0075de"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                      />
                      <text
                        x="148"
                        y="266"
                        fill="#0075de"
                        fontSize="14.5"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        θ = 28°
                      </text>
                    </g>

                    {/* STAGE 1 LAYER: Hand-drawn pencil sketch guidelines & camera corner frame */}
                    <g data-stage="1">
                      {/* Notebook photo viewfinder corners */}
                      <path
                        d="M36 42 V22 H56 M524 42 V22 H504 M36 280 V300 H56 M524 280 V300 H504"
                        stroke="#615d59"
                        strokeOpacity="0.58"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {/* Sketchy pencil double-stroke along slope */}
                      <path
                        d="M74 273 Q 264 176 454 78"
                        stroke="#615d59"
                        strokeOpacity="0.45"
                        strokeWidth="1.3"
                        strokeDasharray="6 4"
                        strokeLinecap="round"
                      />
                      {/* Pencil hand-annotations */}
                      <text
                        x="380"
                        y="86"
                        fill="#31302e"
                        fontSize="15"
                        fontStyle="italic"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        m = 2 kg
                      </text>
                      <text
                        x="50"
                        y="42"
                        fill="#615d59"
                        fontSize="13"
                        fontWeight="600"
                        letterSpacing="0.4"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        RAW NOTEBOOK PHOTO
                      </text>
                    </g>

                    {/* STAGE 3 MOTION TRAIL (behind block along exact slope centerline) */}
                    <g>
                      <path
                        data-stage="3-trail"
                        d="M340.3 118.9 L240.4 169.8"
                        stroke="#e89c17"
                        strokeWidth="5.5"
                        strokeLinecap="round"
                        strokeDasharray="116"
                        strokeDashoffset="116"
                        opacity="0"
                      />
                    </g>

                    {/* PERSISTENT BLOCK + STAGE 3 FORCE VECTORS (strictly locked in one local frame at block center) */}
                    <g data-block-mover="true">
                      <g transform="translate(340.3, 118.9)">
                        {/* Block body centered at (0, 0) rotated along 27.04° ramp */}
                        <g transform="rotate(-27.04)">
                          <rect
                            x="-31"
                            y="-18"
                            width="62"
                            height="36"
                            rx="5"
                            fill="#ffffff"
                            stroke="#14213d"
                            strokeWidth="2.2"
                          />
                          <text
                            x="0"
                            y="6"
                            textAnchor="middle"
                            fill="#14213d"
                            fontSize="15"
                            fontWeight="700"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            m
                          </text>
                        </g>

                        {/* STAGE 3 VECTORS anchored strictly to block center (0, 0) */}
                        <g data-stage="3-vectors" opacity="0">
                          {/* Normal N (up-left perpendicular to slope) */}
                          <line
                            data-stage="3-shaft"
                            x1="-8.2"
                            y1="-16.0"
                            x2="-33.6"
                            y2="-65.9"
                            stroke="#2a9d99"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeDasharray="80"
                            strokeDashoffset="80"
                          />
                          <path d="M-37.3 -73.0 L-28.5 -66.3 L-37.0 -61.9 Z" fill="#2a9d99" />
                          <text
                            x="-56"
                            y="-56"
                            fill="#2a9d99"
                            fontSize="16"
                            fontWeight="700"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            N
                          </text>

                          {/* Gravity along slope mg sin θ (down-left parallel to slope) */}
                          <line
                            data-stage="3-shaft"
                            x1="-27.6"
                            y1="14.1"
                            x2="-79.3"
                            y2="40.5"
                            stroke="#dd5b00"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeDasharray="80"
                            strokeDashoffset="80"
                          />
                          <path d="M-86.4 44.1 L-79.7 35.3 L-75.3 43.8 Z" fill="#dd5b00" />
                          <text
                            x="-134"
                            y="15"
                            fill="#dd5b00"
                            fontSize="15"
                            fontWeight="700"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            mg sin θ
                          </text>

                          {/* Kinetic friction fₖ (up-right parallel to slope opposing motion) */}
                          <line
                            data-stage="3-shaft"
                            x1="27.6"
                            y1="-14.1"
                            x2="66.8"
                            y2="-34.1"
                            stroke="#0075de"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeDasharray="80"
                            strokeDashoffset="80"
                          />
                          <path d="M73.9 -37.7 L67.2 -28.9 L62.8 -37.4 Z" fill="#0075de" />
                          <text
                            x="64"
                            y="-46"
                            fill="#0075de"
                            fontSize="16"
                            fontWeight="700"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            fₖ
                          </text>

                          {/* Weight mg (straight down, safely above ground baseline y=276) */}
                          <line
                            data-stage="3-shaft"
                            x1="0"
                            y1="19"
                            x2="0"
                            y2="70"
                            stroke="#14213d"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeDasharray="80"
                            strokeDashoffset="80"
                          />
                          <path d="M0 77.5 L-4.8 68 L4.8 68 Z" fill="#14213d" />
                          <text
                            x="12"
                            y="74"
                            fill="#14213d"
                            fontSize="16"
                            fontWeight="700"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            mg
                          </text>
                        </g>
                      </g>
                    </g>

                    {/* STAGE 2 LAYER: Verified value chips & provenance badges locking onto diagram */}
                    <g>
                      {/* Chip 1: Angle */}
                      <g data-stage="2" opacity="0">
                        <path
                          d="M126 184 L132 246"
                          stroke="#2a9d99"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                        <circle cx="132" cy="246" r="4" fill="#2a9d99" />
                        <rect
                          x="36"
                          y="134"
                          width="174"
                          height="50"
                          rx="9"
                          fill="#ffffff"
                          stroke="#2a9d99"
                          strokeWidth="1.6"
                        />
                        <circle cx="52" cy="151" r="4" fill="#2a9d99" />
                        <text
                          x="64"
                          y="156"
                          fill="#14213d"
                          fontSize="14.5"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          θ = 28°
                        </text>
                        <text
                          x="64"
                          y="174"
                          fill="#2a9d99"
                          fontSize="12"
                          fontWeight="600"
                          fontFamily="Inter, system-ui, sans-serif"
                        >
                          Detected · Editable
                        </text>
                      </g>

                      {/* Chip 2: Mass */}
                      <g data-stage="2" opacity="0">
                        <path
                          d="M420 68 L366 102"
                          stroke="#2a9d99"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                        <circle cx="366" cy="102" r="4" fill="#2a9d99" />
                        <rect
                          x="352"
                          y="18"
                          width="180"
                          height="50"
                          rx="9"
                          fill="#ffffff"
                          stroke="#2a9d99"
                          strokeWidth="1.6"
                        />
                        <circle cx="368" cy="35" r="4" fill="#2a9d99" />
                        <text
                          x="380"
                          y="40"
                          fill="#14213d"
                          fontSize="14.5"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          m = 2.0 kg
                        </text>
                        <text
                          x="380"
                          y="58"
                          fill="#2a9d99"
                          fontSize="12"
                          fontWeight="600"
                          fontFamily="Inter, system-ui, sans-serif"
                        >
                          Detected · Editable
                        </text>
                      </g>

                      {/* Chip 3: Kinetic Friction */}
                      <g data-stage="2" opacity="0">
                        <path
                          d="M366 218 L312 162"
                          stroke="#e89c17"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                        <circle cx="312" cy="162" r="4" fill="#e89c17" />
                        <rect
                          x="346"
                          y="206"
                          width="190"
                          height="50"
                          rx="9"
                          fill="#ffffff"
                          stroke="#e89c17"
                          strokeWidth="1.6"
                        />
                        <circle cx="362" cy="223" r="4" fill="#e89c17" />
                        <text
                          x="374"
                          y="228"
                          fill="#14213d"
                          fontSize="14.5"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          μₖ = 0.20
                        </text>
                        <text
                          x="374"
                          y="246"
                          fill="#793400"
                          fontSize="12"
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
                        x="36"
                        y="20"
                        width="230"
                        height="54"
                        rx="9"
                        fill="#ffffff"
                        stroke="#e89c17"
                        strokeWidth="1.6"
                      />
                      <circle cx="54" cy="39" r="4.5" fill="#dd5b00" />
                      <text
                        x="68"
                        y="44"
                        fill="#14213d"
                        fontSize="15"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        a = 2.86 m/s²
                      </text>
                      <text
                        x="68"
                        y="63"
                        fill="#615d59"
                        fontSize="12.5"
                        fontWeight="500"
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
                        cy="78"
                        r="24"
                        fill="#eef6fd"
                        stroke="#0075de"
                        strokeWidth="1.9"
                      />
                      <rect
                        x="82.5"
                        y="65"
                        width="11"
                        height="17"
                        rx="5.5"
                        fill="#0075de"
                      />
                      <path
                        d="M77 79 A11 11 0 0 0 99 79 M88 90 V95"
                        stroke="#0075de"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />

                      {/* Concentric voice ripple arcs */}
                      <path
                        data-stage="4-wave"
                        d="M120 63 A24 24 0 0 1 120 93"
                        stroke="#0075de"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                      />
                      <path
                        data-stage="4-wave"
                        d="M131 54 A36 36 0 0 1 131 102"
                        stroke="#2a9d99"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                      />
                      <path
                        data-stage="4-wave"
                        d="M143 45 A48 48 0 0 1 143 111"
                        stroke="#1aae39"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />

                      <text
                        x="42"
                        y="124"
                        fill="#31302e"
                        fontSize="12.5"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        EN · मराठी · हिन्दी
                      </text>

                      {/* 3-principle green rubric card */}
                      <rect
                        x="262"
                        y="16"
                        width="278"
                        height="134"
                        rx="11"
                        fill="#ffffff"
                        stroke="#1aae39"
                        strokeWidth="1.7"
                      />
                      <text
                        x="280"
                        y="39"
                        fill="#1aae39"
                        fontSize="12"
                        fontWeight="700"
                        letterSpacing="0.5"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        RUBRIC COVERAGE · 3 / 3
                      </text>

                      {/* Principle 1 */}
                      <circle cx="289" cy="64" r="9" fill="#eef9f1" />
                      <path
                        data-stage="4-check"
                        d="M284.5 64.2 L287.8 67.5 L293.8 60.8"
                        stroke="#1aae39"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="24"
                        strokeDashoffset="24"
                      />
                      <text
                        x="306"
                        y="69"
                        fill="#14213d"
                        fontSize="13.5"
                        fontWeight="500"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        Slope gravity: mg sin θ
                      </text>

                      {/* Principle 2 */}
                      <circle cx="289" cy="95" r="9" fill="#eef9f1" />
                      <path
                        data-stage="4-check"
                        d="M284.5 95.2 L287.8 98.5 L293.8 91.8"
                        stroke="#1aae39"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="24"
                        strokeDashoffset="24"
                      />
                      <text
                        x="306"
                        y="100"
                        fill="#14213d"
                        fontSize="13.5"
                        fontWeight="500"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        Friction opposes: μₖ mg cos θ
                      </text>

                      {/* Principle 3 */}
                      <circle cx="289" cy="126" r="9" fill="#eef9f1" />
                      <path
                        data-stage="4-check"
                        d="M284.5 126.2 L287.8 129.5 L293.8 122.8"
                        stroke="#1aae39"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="24"
                        strokeDashoffset="24"
                      />
                      <text
                        x="306"
                        y="131"
                        fill="#14213d"
                        fontSize="13.5"
                        fontWeight="500"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        Mass m cancels in acceleration
                      </text>

                      {/* Verdict badge */}
                      <rect
                        x="342"
                        y="282"
                        width="196"
                        height="32"
                        rx="16"
                        fill="#eef9f1"
                        stroke="#1aae39"
                        strokeWidth="1.4"
                      />
                      <circle cx="360" cy="298" r="4.5" fill="#1aae39" />
                      <text
                        x="373"
                        y="303"
                        fill="#14213d"
                        fontSize="13"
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
              <div className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-5">
                <div className="min-h-[172px]">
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
                        <span className="font-mono text-[13px] font-semibold uppercase tracking-wide text-ink-muted tabular-nums">
                          Stage {currentStage.num} · {currentStage.shortLabel}
                        </span>
                      </div>

                      <h3 className="mt-2.5 type-heading-3 text-ink">
                        {currentStage.title}
                      </h3>

                      <p className="mt-3 text-[15.5px] leading-relaxed text-ink-secondary">
                        {currentStage.summary}
                      </p>

                      <div className="mt-4 inline-flex items-center rounded-md border border-hairline bg-canvas-soft px-3.5 py-2 font-mono text-sm font-medium text-ink">
                        {currentStage.formulaChip}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Synchronized 4-step index rail */}
                <ol className="mt-6 grid grid-cols-2 gap-2.5 border-t border-hairline pt-4 sm:grid-cols-4 lg:grid-cols-2">
                  {MORPH_STAGES.map((stage, idx) => {
                    const isCurrent = idx === activeStage;
                    const isDone = idx < activeStage;
                    return (
                      <li key={stage.id}>
                        <button
                          type="button"
                          onClick={() => handleStageSelect(idx)}
                          aria-current={isCurrent ? 'step' : undefined}
                          className={`flex min-h-11 w-full items-center gap-2 rounded-md border px-3 py-2.5 text-left text-sm transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
                    <span className="font-mono text-[13px] font-semibold text-ink-muted tabular-nums">
                      {s.step}
                    </span>
                    <h3 className="mt-3 text-[17px] font-bold tracking-[-0.015em] leading-snug text-ink">
                      {s.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{s.body}</p>
                  </div>
                  <p className="mt-6 border-t border-hairline pt-3 text-[13px] font-medium text-ink-muted">
                    {s.tag}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="feature-card-elevated mt-6 rounded-lg border border-hairline bg-surface px-6 py-5 shadow-soft">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 text-sm xl:flex-nowrap">
            <span className="text-[13px] font-semibold uppercase tracking-wide text-primary whitespace-nowrap shrink-0">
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
      </div>
    </section>
  );
}
