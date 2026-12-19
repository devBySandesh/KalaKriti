import { COMPARISON_META_LABELS } from '../../data/landingData';
import type { CopyBundle, Lang } from '../../lib/i18n';

export interface ComparisonSectionProps {
  readonly lang: Lang;
  readonly copy: CopyBundle;
}

export function ComparisonSection({ lang, copy }: Readonly<ComparisonSectionProps>) {
  const metaLabels = COMPARISON_META_LABELS[lang];

  return (
    <section id="compare" className="scroll-mt-20 border-t border-rule bg-paper-deep/35 py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="max-w-2xl">
          <p className="mb-2 font-mono text-xs text-ink-muted">{copy.compareKicker}</p>
          <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] leading-[1.12] text-ink [text-wrap:balance]">
            {copy.compareTitle}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {copy.compareItems.map((item, index) => (
            <div
              key={item.name}
              className={`rounded-xl border p-6 ${
                item.highlight
                  ? 'border-ink bg-ink text-paper-card'
                  : 'border-rule bg-paper-card text-ink'
              }`}
            >
              <p
                className={`font-mono text-xs tabular-nums ${
                  item.highlight ? 'text-copper-on-ink' : 'text-ink-muted'
                }`}
              >
                {metaLabels[index] ?? `0${index + 1}`}
              </p>
              <h3
                className={`mt-3 text-lg font-medium ${
                  item.highlight ? 'text-paper-card' : 'text-ink'
                }`}
              >
                {item.name}
              </h3>
              <p
                className={`mt-2 text-sm leading-relaxed ${
                  item.highlight ? 'text-paper-card/85' : 'text-ink-soft'
                }`}
              >
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
