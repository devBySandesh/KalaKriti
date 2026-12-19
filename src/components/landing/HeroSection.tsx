import { useState } from 'react';
import { ArrowRight, Pause, PenTool, Play } from 'lucide-react';
import { MatterCanvas } from '../MatterCanvas';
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
    <section className="pt-8 pb-16 md:pt-12 md:pb-24">
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <span className="font-mono text-xs text-ink-muted">{copy.kicker}</span>
          <div
            className="flex items-center gap-1 rounded-[10px] bg-paper-deep p-1"
            role="group"
            aria-label="Language"
          >
            {LANGUAGES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onLangChange(code)}
                aria-pressed={lang === code}
                className={`min-h-8 rounded-md px-3 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                  lang === code ? 'bg-ink text-paper-card' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {LANG_LABELS[code]}
              </button>
            ))}
          </div>
        </div>
        <div className="notebook-divider mb-10 md:mb-12" />

        <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="flex min-w-0 flex-col lg:col-span-6">
            <h1
              className={`font-display text-4xl sm:text-5xl lg:text-[56px] font-medium tracking-[-0.02em] text-ink [text-wrap:balance] ${
                lang === 'en' ? 'leading-[1.06]' : 'leading-[1.22]'
              }`}
            >
              {copy.heroTitleStart}
              <span className="text-copper">{copy.heroTitleAccent}</span>
              {copy.heroTitleEnd}
            </h1>

            <p className="mt-6 max-w-xl text-lg font-normal leading-relaxed text-ink">
              {copy.heroSub}
            </p>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
              <span className="font-medium text-ink">{copy.heroGapLead}</span> {copy.heroGapBody}
            </p>

            <div className="mt-8 space-y-6">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-6 py-3 text-sm font-medium text-paper-card transition-colors duration-150 hover:bg-ink/90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                >
                  <span>{ctaLabels.startFlow}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
                <a
                  href="#sandbox"
                  className="inline-flex min-h-11 items-center rounded-lg px-3 py-3 text-sm font-medium text-ink-soft underline decoration-rule-strong underline-offset-4 transition-colors duration-150 hover:text-ink hover:decoration-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-copper"
                >
                  {ctaLabels.exploreSandbox}
                </a>
              </div>

              <p className="font-mono text-xs text-ink-muted">{copy.heroMeta}</p>
            </div>
          </div>

          <div className="flex min-w-0 flex-col lg:col-span-6">
            <div className="flex flex-col overflow-hidden rounded-xl border border-rule bg-paper-card">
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
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-paper-card px-4 py-3">
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {HERO_STAGE_READOUT}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHeroSketchMode((v) => !v)}
                    aria-pressed={heroSketchMode}
                    className={`inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                      heroSketchMode
                        ? 'border-ink bg-ink text-paper-card'
                        : 'border-rule bg-paper text-ink-soft hover:text-ink'
                    }`}
                  >
                    <PenTool className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    <span>{heroSketchMode ? HERO_STAGE_CONTROLS.sketchOn : HERO_STAGE_CONTROLS.sketchOff}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroPlaying((p) => !p)}
                    aria-label={heroPlaying ? HERO_STAGE_CONTROLS.pauseAria : HERO_STAGE_CONTROLS.playAria}
                    className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-rule bg-paper px-3 py-2 text-xs font-medium text-ink transition-colors duration-150 hover:border-rule-strong whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                  >
                    {heroPlaying ? (
                      <Pause className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <Play className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span>{heroPlaying ? HERO_STAGE_CONTROLS.pause : HERO_STAGE_CONTROLS.play}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-8 border-t border-rule pt-8 md:grid-cols-3">
          {copy.loopItems.map((item) => (
            <div key={item.num} className="flex items-baseline gap-4">
              <span className="font-mono text-xs font-medium text-ink-muted tabular-nums shrink-0">
                {item.num}
              </span>
              <div>
                <h3 className="text-base font-medium text-ink">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
