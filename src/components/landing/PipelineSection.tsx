import { ArrowRight } from 'lucide-react';
import type { CopyBundle } from '../../lib/i18n';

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

export function PipelineSection({
  copy,
  ctaLabel,
  onOpenWorkspace,
}: Readonly<PipelineSectionProps>) {
  return (
    <section
      id="pipeline"
      className="scroll-mt-20 border-t border-hairline bg-transparent py-20 md:py-28"
    >
      <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
        <div>
          <p className="type-eyebrow text-primary">{copy.pipelineKicker}</p>
          <h2 className="mt-2.5 type-heading-1 text-ink">
            {copy.pipelineTitle}
          </h2>
          <p className="mt-3 type-body-md text-ink-secondary">{copy.pipelineSub}</p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {copy.pipelineSteps.map((s, index) => {
            const barClass = STEP_BAR_CLASSES[index] ?? STEP_BAR_CLASSES[0];

            return (
              <div
                key={s.step}
                className="feature-card flex flex-col overflow-hidden rounded-lg border border-hairline bg-surface"
              >
                <div className={`h-1.5 w-full ${barClass}`} aria-hidden="true" />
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
