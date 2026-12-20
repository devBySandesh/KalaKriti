import { ArrowRight } from 'lucide-react';
import type { CopyBundle } from '../../lib/i18n';

export interface PipelineSectionProps {
  readonly copy: CopyBundle;
  readonly ctaLabel: string;
  readonly onOpenWorkspace: () => void;
}

const STEP_STICKER_STYLES = [
  {
    bar: 'bg-accent-sky',
    dot: 'bg-accent-sky',
    pill: 'bg-tint-sky text-secondary',
  },
  {
    bar: 'bg-accent-teal',
    dot: 'bg-accent-teal',
    pill: 'bg-tint-teal text-ink-secondary',
  },
  {
    bar: 'bg-accent-purple',
    dot: 'bg-accent-purple',
    pill: 'bg-tint-purple text-accent-purple-deep',
  },
  {
    bar: 'bg-accent-orange',
    dot: 'bg-accent-orange',
    pill: 'bg-tint-orange text-accent-orange-deep',
  },
  {
    bar: 'bg-accent-green',
    dot: 'bg-accent-green',
    pill: 'bg-tint-green text-ink-secondary',
  },
] as const;

export function PipelineSection({
  copy,
  ctaLabel,
  onOpenWorkspace,
}: Readonly<PipelineSectionProps>) {
  return (
    <section
      id="pipeline"
      className="scroll-mt-20 border-t border-hairline bg-canvas-soft py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="max-w-3xl">
          <span className="badge-pill inline-flex items-center rounded-full border border-hairline bg-surface px-3 py-1 type-eyebrow text-primary">
            {copy.pipelineKicker}
          </span>
          <h2 className="mt-4 type-heading-1 text-ink [text-wrap:balance]">
            {copy.pipelineTitle}
          </h2>
          <p className="mt-4 type-body-md text-ink-secondary">{copy.pipelineSub}</p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {copy.pipelineSteps.map((s, index) => {
            const style = STEP_STICKER_STYLES[index] ?? STEP_STICKER_STYLES[0];

            return (
              <div
                key={s.step}
                className="feature-card flex flex-col overflow-hidden rounded-lg border border-hairline bg-surface"
              >
                <div className={`h-1.5 w-full ${style.bar}`} aria-hidden="true" />
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${style.pill}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full shrink-0 ${style.dot}`}
                        aria-hidden="true"
                      />
                      <span>{s.step}</span>
                    </span>
                    <h3 className="mt-4 text-[17px] font-bold tracking-[-0.015em] leading-snug text-ink">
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
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 text-sm">
            <span className="badge-pill inline-flex items-center rounded-full border border-hairline bg-primary-tint px-2.5 py-0.5 text-xs font-semibold text-primary">
              {copy.resultLead}
            </span>
            <span className="inline-flex items-center gap-2 font-semibold text-ink">
              <span className="h-2 w-2 rounded-full bg-accent-green shrink-0" aria-hidden="true" />
              <span>{copy.verdictLabels.demonstrated}</span>
            </span>
            <span className="text-hairline-strong" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-2 font-semibold text-ink">
              <span className="h-2 w-2 rounded-full bg-accent-orange shrink-0" aria-hidden="true" />
              <span>{copy.verdictLabels.partial}</span>
            </span>
            <span className="text-hairline-strong" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-2 font-semibold text-ink">
              <span className="h-2 w-2 rounded-full bg-accent-pink shrink-0" aria-hidden="true" />
              <span>{copy.verdictLabels.misconception}</span>
            </span>
            <span className="text-ink-secondary">{copy.resultBody}</span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6">
          <p className="text-sm text-ink-muted">{copy.pipelineNote}</p>
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="btn-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-base font-medium text-on-primary transition-all duration-150 hover:bg-primary-active active:scale-95 active:bg-primary-active whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
