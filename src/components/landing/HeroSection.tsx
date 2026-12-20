import { type MouseEvent as ReactMouseEvent, useRef, useState } from 'react';
import { ArrowRight, Pause, PenTool, Play } from 'lucide-react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { MatterCanvas } from '../MatterCanvas';
import { HeroFloatingDiagrams } from './FloatingDiagrams';
import {
  BrandLogoMark,
  HeadlineInkUnderline,
  MagneticButton,
  TiltCard,
} from '../motion/MotionPrimitives';
import {
  HERO_INCLINE_PARAMS,
  HERO_PENDULUM_PARAMS,
  HERO_PROJECTILE_PARAMS,
  HERO_STAGE_CONTROLS,
  HERO_STAGE_READOUT,
  type WorkspaceCtaLabels,
} from '../../data/landingData';
import { type CopyBundle, LANG_LABELS, type Lang } from '../../lib/i18n';
import {
  EASE_PAGE_SETTLE,
  SPRING_INTERACTIVE,
  useMotionCapabilities,
} from '../../lib/motion';

const LANGUAGES: readonly Lang[] = ['en', 'mr', 'hi'];

const LOOP_TILE_CLASSES = [
  'bg-tint-teal text-accent-teal',
  'bg-tint-orange text-accent-orange',
  'bg-tint-purple text-accent-purple-deep',
] as const;

function LoopInkIcon({
  index,
  prefersReducedMotion,
}: Readonly<{ index: number; prefersReducedMotion: boolean }>) {
  const baseDelay = prefersReducedMotion ? 0 : index * 0.12;
  const strokeInitial = prefersReducedMotion
    ? { opacity: 0 }
    : { pathLength: 0, opacity: 0.25 };
  const strokeInView = prefersReducedMotion
    ? { opacity: 1 }
    : { pathLength: 1, opacity: 1 };
  const viewport = { once: true, amount: 0.6 } as const;

  if (index === 0) {
    // 01 Sketch: inclined plane slope + block + drafting pen nib
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <motion.path
          d="M3.5 18.5 H20.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          initial={strokeInitial}
          whileInView={strokeInView}
          viewport={viewport}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.62,
            delay: baseDelay,
            ease: EASE_PAGE_SETTLE,
          }}
        />
        <motion.path
          d="M5 18.5 L18.5 10.2 V18.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={strokeInitial}
          whileInView={strokeInView}
          viewport={viewport}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.72,
            delay: baseDelay + (prefersReducedMotion ? 0 : 0.08),
            ease: EASE_PAGE_SETTLE,
          }}
        />
        <motion.path
          d="M9.8 15.5 L13.4 13.3 L14.9 15.7 L11.3 17.9 Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          initial={strokeInitial}
          whileInView={strokeInView}
          viewport={viewport}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.64,
            delay: baseDelay + (prefersReducedMotion ? 0 : 0.2),
            ease: EASE_PAGE_SETTLE,
          }}
        />
        <motion.path
          d="M14.5 5.2 L18.8 9.5 M16.4 3.5 L20.4 7.5 L18.8 9.5 L14.5 5.2 Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={strokeInitial}
          whileInView={strokeInView}
          viewport={viewport}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.68,
            delay: baseDelay + (prefersReducedMotion ? 0 : 0.28),
            ease: EASE_PAGE_SETTLE,
          }}
        />
      </svg>
    );
  }

  if (index === 1) {
    // 02 Experiment: tactile slider rails + live force vector arrow
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <motion.path
          d="M4 7 H14.5 M18.5 7 H20.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          initial={strokeInitial}
          whileInView={strokeInView}
          viewport={viewport}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.62,
            delay: baseDelay,
            ease: EASE_PAGE_SETTLE,
          }}
        />
        <motion.circle
          cx="16.5"
          cy="7"
          r="2"
          stroke="currentColor"
          strokeWidth="1.75"
          initial={strokeInitial}
          whileInView={strokeInView}
          viewport={viewport}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.6,
            delay: baseDelay + (prefersReducedMotion ? 0 : 0.1),
            ease: EASE_PAGE_SETTLE,
          }}
        />
        <motion.path
          d="M4 17 H7.5 M11.5 17 H20.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          initial={strokeInitial}
          whileInView={strokeInView}
          viewport={viewport}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.66,
            delay: baseDelay + (prefersReducedMotion ? 0 : 0.14),
            ease: EASE_PAGE_SETTLE,
          }}
        />
        <motion.circle
          cx="9.5"
          cy="17"
          r="2"
          stroke="currentColor"
          strokeWidth="1.75"
          initial={strokeInitial}
          whileInView={strokeInView}
          viewport={viewport}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.6,
            delay: baseDelay + (prefersReducedMotion ? 0 : 0.22),
            ease: EASE_PAGE_SETTLE,
          }}
        />
        <motion.path
          d="M7 12.2 L16.5 12.2 M13.8 9.8 L16.8 12.2 L13.8 14.6"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={strokeInitial}
          whileInView={strokeInView}
          viewport={viewport}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.72,
            delay: baseDelay + (prefersReducedMotion ? 0 : 0.26),
            ease: EASE_PAGE_SETTLE,
          }}
        />
      </svg>
    );
  }

  // 03 Explain: speech bubble + ink checkmark inside
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <motion.path
        d="M4.5 6.8 C4.5 5.25 5.75 4 7.3 4 H16.7 C18.25 4 19.5 5.25 19.5 6.8 V13.7 C19.5 15.25 18.25 16.5 16.7 16.5 H10.6 L6.4 20 V16.5 H7.3 C5.75 16.5 4.5 15.25 4.5 13.7 Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={strokeInitial}
        whileInView={strokeInView}
        viewport={viewport}
        transition={{
          duration: prefersReducedMotion ? 0.2 : 0.78,
          delay: baseDelay,
          ease: EASE_PAGE_SETTLE,
        }}
      />
      <motion.path
        d="M8.7 10.5 L11.1 12.8 L15.6 8.2"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={strokeInitial}
        whileInView={strokeInView}
        viewport={viewport}
        transition={{
          duration: prefersReducedMotion ? 0.2 : 0.65,
          delay: baseDelay + (prefersReducedMotion ? 0 : 0.24),
          ease: EASE_PAGE_SETTLE,
        }}
      />
    </svg>
  );
}

export interface HeroSectionProps {
  readonly lang: Lang;
  readonly copy: CopyBundle;
  readonly ctaLabels: WorkspaceCtaLabels;
  readonly onLangChange: (next: Lang) => void;
  readonly onOpenWorkspace: () => void;
}

export function HeroSection({
  lang,
  copy,
  ctaLabels,
  onLangChange,
  onOpenWorkspace,
}: Readonly<HeroSectionProps>) {
  const [heroSketchMode, setHeroSketchMode] = useState(true);
  const [heroPlaying, setHeroPlaying] = useState(true);
  const [stackHovered, setStackHovered] = useState(false);

  const heroRef = useRef<HTMLDivElement | null>(null);
  const stackRef = useRef<HTMLDivElement | null>(null);

  const { allowPointerEffects, allow3D, prefersReducedMotion, isTouchDevice } =
    useMotionCapabilities();
  const allowScrollParallax = !prefersReducedMotion && !isTouchDevice;

  // Scroll-linked multi-speed parallax on GPU y only
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const frontParallaxY = useTransform(scrollYProgress, [0, 1], [0, -16]);
  const layer1ParallaxY = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const layer2ParallaxY = useTransform(scrollYProgress, [0, 1], [0, -54]);

  // Cursor-following 3D depth tilt capped strictly at ±6deg + specular paper highlight
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const specX = useMotionValue(50);
  const specY = useMotionValue(50);

  const rotateX = useSpring(rawRotateX, SPRING_INTERACTIVE);
  const rotateY = useSpring(rawRotateY, SPRING_INTERACTIVE);
  const smoothSpecX = useSpring(specX, { stiffness: 220, damping: 28 });
  const smoothSpecY = useSpring(specY, { stiffness: 220, damping: 28 });

  const specularBg = useMotionTemplate`radial-gradient(300px circle at ${smoothSpecX}% ${smoothSpecY}%, rgba(255, 252, 244, 0.46), rgba(232, 156, 23, 0.08) 44%, transparent 74%)`;

  const handleStackMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!allowPointerEffects || !stackRef.current) return;
    const rect = stackRef.current.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1)));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / (rect.height || 1)));
    // Strictly capped at ±6deg
    rawRotateY.set((px - 0.5) * 12);
    rawRotateX.set((0.5 - py) * 12);
    specX.set(px * 100);
    specY.set(py * 100);
  };

  const handleStackEnter = () => {
    if (!allowPointerEffects) return;
    setStackHovered(true);
  };

  const handleStackLeave = () => {
    setStackHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
    specX.set(50);
    specY.set(50);
  };

  return (
    <section>
      {/* White Squared-Paper Hero Band with Floating Hand-Drawn Physics Diagrams */}
      <div
        ref={heroRef}
        className="relative overflow-x-clip bg-transparent text-ink"
      >
        <HeroFloatingDiagrams />

        <div className="relative z-10 w-full px-5 pt-6 pb-8 sm:px-8 md:pt-8 md:pb-10 lg:px-10 xl:px-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-4 md:mb-7">
            <div className="inline-flex items-center gap-3">
              <BrandLogoMark
                animateOnMount={false}
                className="h-9 w-9 shrink-0 text-ink sm:h-10 sm:w-10"
              />
              <span className="font-display text-3xl font-extrabold leading-none tracking-[-0.04em] text-ink sm:text-4xl">
                KalaKritii
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[13px] text-ink-muted whitespace-nowrap">
                Study mode:
              </span>
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-md border border-hairline bg-surface p-1 shadow-soft"
                role="group"
                aria-label="Study mode"
              >
                {LANGUAGES.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onLangChange(code)}
                    aria-pressed={lang === code}
                    className={`min-h-11 rounded-sm px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      lang === code
                        ? 'bg-primary text-on-primary'
                        : 'text-ink-secondary hover:bg-canvas-soft hover:text-ink'
                    }`}
                  >
                    {LANG_LABELS[code]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 lg:items-center xl:gap-12">
            <div className="flex min-w-0 flex-col lg:col-span-6">
              <h1 className="type-display-1 font-bold text-ink">
                {copy.heroTitleStart}
                <span className="relative inline-block text-primary">
                  {copy.heroTitleAccent}
                  <HeadlineInkUnderline className="absolute -bottom-1 left-0" />
                </span>
                {copy.heroTitleEnd}
              </h1>

              <p className="mt-6 text-base leading-relaxed text-ink-secondary sm:text-lg">
                {copy.heroSub}
              </p>

              <p className="mt-4 text-[15.5px] leading-relaxed text-ink-muted">
                <span className="font-semibold text-ink">{copy.heroGapLead}</span>{' '}
                {copy.heroGapBody}
              </p>

              <div className="mt-8 space-y-6">
                <div className="flex flex-wrap items-center gap-3.5 sm:flex-nowrap">
                  <MagneticButton
                    type="button"
                    onClick={onOpenWorkspace}
                    className="btn-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-base font-medium text-on-primary whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span>{ctaLabels.startFlow}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </MagneticButton>
                  <a
                    href="#sandbox"
                    className="btn-secondary inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-surface px-6 py-3 text-base font-medium text-ink shadow-soft transition-all duration-150 hover:border-hairline-strong hover:bg-canvas-soft active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {ctaLabels.exploreSandbox}
                  </a>
                </div>

                <p className="font-mono text-[13px] leading-relaxed text-ink-muted">{copy.heroMeta}</p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col lg:col-span-6">
              {/* 3D Depth Stack: Blueprint sheet (-80px) -> Ruled notebook sheet (-40px) -> Live MatterCanvas (0px) */}
              <div
                ref={stackRef}
                onMouseMove={handleStackMove}
                onMouseEnter={handleStackEnter}
                onMouseLeave={handleStackLeave}
                style={
                  allow3D
                    ? { perspective: 1200, transformStyle: 'preserve-3d' }
                    : undefined
                }
                className="relative pr-5 pb-5 sm:pr-7 sm:pb-7"
              >
                <motion.div
                  style={
                    allowPointerEffects
                      ? {
                          rotateX,
                          rotateY,
                          transformStyle: 'preserve-3d',
                          willChange: stackHovered ? 'transform' : 'auto',
                        }
                      : allow3D
                        ? { transformStyle: 'preserve-3d' }
                        : undefined
                  }
                  className="relative"
                >
                  {/* Ghost Layer 2: Drafting Blueprint Sheet at translateZ(-80px) */}
                  <motion.div
                    aria-hidden="true"
                    style={
                      allow3D
                        ? {
                            z: -80,
                            scale: 1.064,
                            y: allowScrollParallax ? layer2ParallaxY : 0,
                          }
                        : undefined
                    }
                    className="blueprint-grid-sheet pointer-events-none absolute inset-0 translate-x-5 translate-y-5 rounded-xl border border-accent-teal/20 sm:translate-x-6 sm:translate-y-6"
                  >
                    <span className="absolute right-3 bottom-0.5 font-mono text-[13px] leading-none tracking-wider text-accent-teal/65 sm:bottom-1">
                      LAB GRID · 01
                    </span>
                  </motion.div>

                  {/* Ghost Layer 1: Ruled Notebook Sheet at translateZ(-40px) */}
                  <motion.div
                    aria-hidden="true"
                    style={
                      allow3D
                        ? {
                            z: -40,
                            scale: 1.032,
                            y: allowScrollParallax ? layer1ParallaxY : 0,
                          }
                        : undefined
                    }
                    className="notebook-ruled-sheet pointer-events-none absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-xl border border-hairline/80 shadow-soft sm:translate-x-3 sm:translate-y-3"
                  />

                  {/* Front Interactive Lab Card */}
                  <motion.div
                    style={
                      allowScrollParallax
                        ? { y: frontParallaxY, z: 0 }
                        : allow3D
                          ? { z: 0 }
                          : undefined
                    }
                    className="relative z-10 flex flex-col overflow-hidden rounded-xl border border-hairline bg-surface text-ink shadow-elevated"
                  >
                    <MatterCanvas
                      archetype="incline"
                      inclineParams={HERO_INCLINE_PARAMS}
                      pendulumParams={HERO_PENDULUM_PARAMS}
                      projectileParams={HERO_PROJECTILE_PARAMS}
                      isPlaying={heroPlaying}
                      showVectors={true}
                      sketchMode={heroSketchMode}
                      resetToken={0}
                      compact={true}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-surface px-4 py-3 xl:flex-nowrap">
                      <span className="font-mono text-[13px] text-ink-muted tabular-nums">
                        {HERO_STAGE_READOUT}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setHeroSketchMode((v) => !v)}
                          aria-pressed={heroSketchMode}
                          className={`btn-utility inline-flex min-h-11 items-center gap-1.5 rounded-md px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            heroSketchMode
                              ? 'border-primary bg-primary-tint text-primary hover:border-primary hover:bg-primary-tint'
                              : 'border-hairline bg-surface text-ink-secondary hover:bg-canvas-soft hover:text-ink'
                          }`}
                        >
                          <PenTool className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          <span>
                            {heroSketchMode ? HERO_STAGE_CONTROLS.sketchOn : HERO_STAGE_CONTROLS.sketchOff}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setHeroPlaying((p) => !p)}
                          aria-label={
                            heroPlaying ? HERO_STAGE_CONTROLS.pauseAria : HERO_STAGE_CONTROLS.playAria
                          }
                          className="btn-utility inline-flex min-h-11 items-center gap-1.5 rounded-md border border-hairline bg-surface px-3.5 py-2 text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-canvas-soft whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          {heroPlaying ? (
                            <Pause className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <Play className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          )}
                          <span>
                            {heroPlaying ? HERO_STAGE_CONTROLS.pause : HERO_STAGE_CONTROLS.play}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Glossy-paper specular highlight tracking cursor (desktop pointer only) */}
                    {allowPointerEffects ? (
                      <motion.div
                        aria-hidden="true"
                        style={{ background: specularBg }}
                        animate={{ opacity: stackHovered ? 1 : 0 }}
                        transition={{ duration: 0.24, ease: EASE_PAGE_SETTLE }}
                        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
                      />
                    ) : null}
                  </motion.div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loop Cards floating over the white squared paper */}
      <div className="bg-transparent pt-2 pb-10 md:pt-3 md:pb-12">
        <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
          <div className="grid gap-5 md:grid-cols-3">
            {copy.loopItems.map((item, index) => {
              const tileClass = LOOP_TILE_CLASSES[index] ?? LOOP_TILE_CLASSES[0];

              return (
                <TiltCard
                  key={item.num}
                  maxTilt={4}
                  marigoldBorder={false}
                  specular={true}
                  className="rounded-lg"
                >
                  <div className="feature-card flex h-full flex-col gap-4 rounded-lg border border-hairline bg-surface p-6 shadow-soft">
                    <div className="flex items-center justify-between">
                      <div
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-md ${tileClass}`}
                      >
                        <LoopInkIcon
                          index={index}
                          prefersReducedMotion={prefersReducedMotion}
                        />
                      </div>
                      <span className="font-mono text-[13px] font-medium text-ink-faint tabular-nums">
                        {item.num}
                      </span>
                    </div>
                    <div>
                      <h3 className="type-title text-ink">{item.title}</h3>
                      <p className="mt-1.5 type-body-sm leading-relaxed text-ink-secondary">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
