import { CheckCircle2 } from 'lucide-react';
import { COMPARISON_META_LABELS } from '../../data/landingData';
import type { CopyBundle, Lang } from '../../lib/i18n';

const RECOMMENDED_LABEL: Readonly<Record<Lang, string>> = {
  en: 'Recommended',
  mr: 'शिफारस केलेले',
  hi: 'अनुशंसित',
};

export interface ComparisonSectionProps {
  readonly lang: Lang;
  readonly copy: CopyBundle;
}

export function ComparisonSection({ lang, copy }: Readonly<ComparisonSectionProps>) {
  const metaLabels = COMPARISON_META_LABELS[lang];

  return (
    <section
      id="compare"
      className="scroll-mt-20 border-t border-hairline bg-canvas-soft py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="max-w-2xl">
          <span className="badge-pill inline-flex items-center rounded-full border border-hairline bg-surface px-3 py-1 type-eyebrow text-primary">
            {copy.compareKicker}
          </span>
          <h2 className="mt-4 type-heading-1 text-ink [text-wrap:balance]">
            {copy.compareTitle}
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {copy.compareItems.map((item, index) => (
            <div
              key={item.name}
              className={`flex flex-col rounded-md border border-hairline bg-surface p-6 text-ink ${
                item.highlight
                  ? 'border-t-[3px] border-t-primary shadow-elevated'
                  : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`font-mono text-xs tabular-nums ${
                    item.highlight ? 'font-semibold text-primary' : 'text-ink-muted'
                  }`}
                >
                  {metaLabels[index] ?? `0${index + 1}`}
                </p>
                {item.highlight && (
                  <span className="badge-pill inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary-tint px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {RECOMMENDED_LABEL[lang]}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2">
                {item.highlight && (
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-accent-green"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                <h3 className="type-heading-3 text-ink">{item.name}</h3>
              </div>

              <p className="mt-3 type-body-sm leading-relaxed text-ink-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
