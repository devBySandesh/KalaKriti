import { useState } from 'react';
import {
  ArrowRight,
  MessageSquareText,
  Pause,
  PenTool,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { MatterCanvas } from '../MatterCanvas';
import { HeroFloatingDiagrams } from './FloatingDiagrams';
import {
  HERO_INCLINE_PARAMS,
  HERO_PENDULUM_PARAMS,
  HERO_PROJECTILE_PARAMS,
  HERO_STAGE_CONTROLS,
  HERO_STAGE_READOUT,
  type WorkspaceCtaLabels,
} from '../../data/landingData';
import { type CopyBundle, LANG_LABELS, type Lang } from '../../lib/i18n';

const LANGUAGES: readonly Lang[] = ['en', 'mr', 'hi'];

const LOOP_STEP_META = [
  {
    Icon: PenTool,
    tileClass: 'bg-tint-teal text-accent-teal',
  },
  {
    Icon: SlidersHorizontal,
    tileClass: 'bg-tint-orange text-accent-orange',
  },
  {
    Icon: MessageSquareText,
    tileClass: 'bg-tint-purple text-accent-purple-deep',
  },
] as const;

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

  return (
    <section>
      {/* White Squared-Paper Hero Band with Floating Hand-Drawn Physics Diagrams */}
      <div className="relative overflow-hidden bg-transparent text-ink">
        <HeroFloatingDiagrams />

        <div className="relative z-10 w-full px-5 pt-8 pb-14 sm:px-8 md:pt-12 md:pb-20 lg:px-10 xl:px-12">
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-5 md:mb-12">
            <p className="font-mono text-xs font-medium text-ink-muted">
              {copy.kicker}
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs text-ink-muted whitespace-nowrap">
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
                    className={`min-h-8 rounded-sm px-3 py-1 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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
                <span className="text-primary">{copy.heroTitleAccent}</span>
                {copy.heroTitleEnd}
              </h1>

              <p className="mt-6 text-base leading-relaxed text-ink-secondary sm:text-lg">
                {copy.heroSub}
              </p>

              <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">
                <span className="font-semibold text-ink">{copy.heroGapLead}</span>{' '}
                {copy.heroGapBody}
              </p>

              <div className="mt-8 space-y-6">
                <div className="flex flex-wrap items-center gap-3.5 sm:flex-nowrap">
                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    className="btn-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-base font-medium text-on-primary transition-all duration-150 hover:bg-primary-active active:scale-95 active:bg-primary-active whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span>{ctaLabels.startFlow}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                  <a
                    href="#sandbox"
                    className="btn-secondary inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-surface px-6 py-3 text-base font-medium text-ink shadow-soft transition-all duration-150 hover:border-hairline-strong hover:bg-canvas-soft active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {ctaLabels.exploreSandbox}
                  </a>
                </div>

                <p className="font-mono text-xs leading-relaxed text-ink-muted">{copy.heroMeta}</p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col lg:col-span-6">
              <div className="flex flex-col overflow-hidden rounded-xl border border-hairline bg-surface text-ink shadow-elevated">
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
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-surface px-4 py-3 sm:flex-nowrap">
                  <span className="font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                    {HERO_STAGE_READOUT}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setHeroSketchMode((v) => !v)}
                      aria-pressed={heroSketchMode}
                      className={`btn-utility inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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
                      className="btn-utility inline-flex min-h-9 items-center gap-1.5 rounded-md border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors duration-150 hover:bg-canvas-soft whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loop Cards floating over the white squared paper */}
      <div className="bg-transparent py-10 md:py-14">
        <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
          <div className="grid gap-5 md:grid-cols-3">
            {copy.loopItems.map((item, index) => {
              const meta = LOOP_STEP_META[index] ?? LOOP_STEP_META[0];
              const Icon = meta.Icon;

              return (
                <div
                  key={item.num}
                  className="feature-card flex flex-col gap-4 rounded-lg border border-hairline bg-surface p-6 shadow-soft"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-md ${meta.tileClass}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-medium text-ink-faint tabular-nums">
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
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
