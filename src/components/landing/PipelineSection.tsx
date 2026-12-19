import { ArrowRight } from 'lucide-react';
import type { CopyBundle } from '../../lib/i18n';

export interface PipelineSectionProps {
  readonly copy: CopyBundle;
  readonly ctaLabel: string;
  readonly onOpenWorkspace: () => void;
}

export function PipelineSection({
  copy,
  ctaLabel,
  onOpenWorkspace,
}: Readonly<PipelineSectionProps>) {
  return (
    <section id="pipeline" className="scroll-mt-20 border-t border-rule py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="max-w-3xl">
          <p className="mb-2 font-mono text-xs text-ink-muted">{copy.pipelineKicker}</p>
          <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] leading-[1.12] text-ink [text-wrap:balance]">
            {copy.pipelineTitle}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink-soft">{copy.pipelineSub}</p>
        </div>

        <div className="mt-10 overflow-hidden rounded-xl border border-rule bg-paper-card divide-y divide-rule lg:grid lg:grid-cols-5 lg:divide-y-0 lg:divide-x">
          {copy.pipelineSteps.map((s) => {
            const indicatorBorderClass =
              s.tone === 'copper'
                ? 'border-l-copper lg:border-t-copper'
                : s.tone === 'vector'
                  ? 'border-l-vector lg:border-t-vector'
                  : 'border-l-transparent lg:border-t-transparent';
            const stepTagClass =
              s.tone === 'copper'
                ? 'text-copper'
                : s.tone === 'vector'
                  ? 'text-vector'
                  : 'text-ink-muted';

            return (
              <div key={s.step} className="flex flex-col bg-paper-card">
                <div
                  className={`flex flex-1 flex-col justify-between border-l-2 p-5 lg:border-l-0 lg:border-t-2 ${indicatorBorderClass}`}
                >
                  <div>
                    <p className={`font-mono text-xs font-medium tabular-nums ${stepTagClass}`}>
                      {s.step}
                    </p>
                    <h3 className="mt-3 text-base font-medium text-ink">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.body}</p>
                  </div>
                  <p className="mt-6 border-t border-rule pt-3 font-mono text-xs text-ink-muted tabular-nums">
                    {s.tag}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-xl bg-ink px-6 py-5 text-paper-card">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="font-mono text-xs font-medium text-copper-on-ink tabular-nums">
              {copy.resultLead}
            </span>
            <span className="font-medium text-verdict-ok">{copy.verdictLabels.demonstrated}</span>
            <span className="text-paper-card/40" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-verdict-partial">{copy.verdictLabels.partial}</span>
            <span className="text-paper-card/40" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-copper-on-ink">{copy.verdictLabels.misconception}</span>
            <span className="text-paper-card/85">{copy.resultBody}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6">
          <p className="font-mono text-xs text-ink-muted tabular-nums">{copy.pipelineNote}</p>
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-medium text-paper-card transition-colors duration-150 hover:bg-ink/90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
