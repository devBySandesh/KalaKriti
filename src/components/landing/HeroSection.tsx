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
      {/* Signature Dark "Night" Hero Band */}
      <div className="relative overflow-hidden bg-secondary text-on-primary">
        {/* Decorative Night-Sky Constellation & Notion Physics Stickers */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <svg
            className="h-full w-full opacity-50"
            viewBox="0 0 1440 720"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
          >
            <circle cx="88" cy="96" r="1.5" fill="#ffffff" fillOpacity="0.45" />
            <circle cx="212" cy="54" r="1" fill="#62aef0" fillOpacity="0.55" />
            <circle cx="430" cy="40" r="1.2" fill="#ffffff" fillOpacity="0.35" />
            <circle cx="676" cy="84" r="1.5" fill="#d6b6f6" fillOpacity="0.45" />
            <circle cx="924" cy="46" r="1.2" fill="#ffffff" fillOpacity="0.35" />
            <circle cx="1180" cy="68" r="1.5" fill="#62aef0" fillOpacity="0.5" />
            <circle cx="1358" cy="112" r="1.5" fill="#ffffff" fillOpacity="0.4" />
            <circle cx="1392" cy="340" r="1.2" fill="#ff64c8" fillOpacity="0.4" />
            <circle cx="52" cy="410" r="1.5" fill="#2a9d99" fillOpacity="0.5" />
            <circle cx="116" cy="636" r="1.2" fill="#ffffff" fillOpacity="0.35" />
            <circle cx="712" cy="672" r="1.5" fill="#ffffff" fillOpacity="0.3" />
            <circle cx="1328" cy="648" r="1.5" fill="#d6b6f6" fillOpacity="0.45" />
            <path
              d="M620 44L622 49L627 51L622 53L620 58L618 53L613 51L618 49L620 44Z"
              fill="#ffffff"
              fillOpacity="0.35"
            />
            <path
              d="M1288 156L1290 160L1294 162L1290 164L1288 168L1286 164L1282 162L1286 160L1288 156Z"
              fill="#62aef0"
              fillOpacity="0.45"
            />
            <path
              d="M164 568L165.5 571.5L169 573L165.5 574.5L164 578L162.5 574.5L159 573L162.5 571.5L164 568Z"
              fill="#ffffff"
              fillOpacity="0.3"
            />
          </svg>

          {/* Floating multi-color decorative physics sticker tiles in wide outer gutters */}
          <div className="hidden min-[1380px]:flex absolute left-6 top-28 h-9 w-9 -rotate-6 items-center justify-center rounded-md bg-accent-purple shadow-soft">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M3 14L15 5V14H3Z"
                stroke="#391c57"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="hidden min-[1380px]:flex absolute left-8 bottom-16 h-9 w-9 rotate-6 items-center justify-center rounded-md bg-accent-teal shadow-soft">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M4 13L13 4M13 4H7.5M13 4V9.5"
                stroke="#ffffff"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="hidden min-[1380px]:flex absolute right-6 top-24 h-9 w-9 rotate-6 items-center justify-center rounded-md bg-accent-sky shadow-soft">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M9 3V11" stroke="#213183" strokeWidth="1.75" strokeLinecap="round" />
              <circle cx="9" cy="13" r="2.25" fill="#213183" />
            </svg>
          </div>
          <div className="hidden min-[1380px]:flex absolute right-8 bottom-16 h-9 w-9 -rotate-6 items-center justify-center rounded-md bg-accent-pink shadow-soft">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M3.5 13.5Q9 3 14.5 13.5"
                stroke="#ffffff"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeDasharray="2.5 2"
              />
            </svg>
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-[1200px] px-6 pt-8 pb-16 sm:px-8 md:pt-12 md:pb-24">
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-5 md:mb-14">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.125px] text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-sky shrink-0" aria-hidden="true" />
              <span>{copy.kicker}</span>
            </span>

            <div
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 p-1"
              role="group"
              aria-label="Language"
            >
              {LANGUAGES.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLangChange(code)}
                  aria-pressed={lang === code}
                  className={`min-h-8 rounded-sm px-3 py-1 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-sky ${
                    lang === code
                      ? 'bg-surface text-secondary shadow-soft'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {LANG_LABELS[code]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="flex min-w-0 flex-col lg:col-span-6">
              <h1
                className="type-display-1 font-bold text-white [text-wrap:balance]"
                style={
                  lang !== 'en'
                    ? { lineHeight: 1.16, letterSpacing: '-0.01em' }
                    : undefined
                }
              >
                {copy.heroTitleStart}
                <span className="text-accent-sky">{copy.heroTitleAccent}</span>
                {copy.heroTitleEnd}
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-white/88 sm:text-lg">
                {copy.heroSub}
              </p>

              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/70">
                <span className="font-semibold text-white">{copy.heroGapLead}</span>{' '}
                {copy.heroGapBody}
              </p>

              <div className="mt-8 space-y-6">
                <div className="flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    className="btn-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-base font-medium text-on-primary transition-all duration-150 hover:bg-primary-active active:scale-95 active:bg-primary-active whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span>{ctaLabels.startFlow}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                  <a
                    href="#sandbox"
                    className="btn-secondary inline-flex min-h-12 items-center justify-center rounded-full border-transparent bg-surface px-6 py-3 text-base font-medium text-ink shadow-elevated transition-all duration-150 hover:bg-canvas-soft active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {ctaLabels.exploreSandbox}
                  </a>
                </div>

                <p className="font-mono text-xs leading-relaxed text-white/70">{copy.heroMeta}</p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col lg:col-span-6">
              <div className="flex flex-col overflow-hidden rounded-xl border border-white/20 bg-surface text-ink shadow-elevated">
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
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-surface px-4 py-3">
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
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

      {/* Daylight Loop Cards on Warm Paper Canvas */}
      <div className="bg-canvas-soft py-12 md:py-16">
        <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {copy.loopItems.map((item, index) => {
              const meta = LOOP_STEP_META[index] ?? LOOP_STEP_META[0];
              const Icon = meta.Icon;

              return (
                <div
                  key={item.num}
                  className="feature-card flex flex-col gap-4 rounded-lg border border-hairline bg-surface p-6"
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
