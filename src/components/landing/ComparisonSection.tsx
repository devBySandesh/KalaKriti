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
      className="scroll-mt-20 border-t border-hairline bg-transparent py-20 md:py-28"
    >
      <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
        <div>
          <p className="type-eyebrow text-primary">{copy.compareKicker}</p>
          <h2 className="mt-2.5 type-heading-1 text-ink">
            {copy.compareTitle}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {copy.compareItems.map((item, index) => (
            <div
              key={item.name}
              className={`flex flex-col rounded-md border border-hairline bg-surface p-6 text-ink ${
                item.highlight
                  ? 'border-t-[3px] border-t-primary shadow-elevated'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                <p
                  className={`font-mono text-xs tabular-nums ${
                    item.highlight ? 'font-semibold text-primary' : 'text-ink-muted'
                  }`}
                >
                  {metaLabels[index] ?? `0${index + 1}`}
                </p>
                {item.highlight && (
                  <span className="font-mono text-xs font-semibold text-primary">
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
