import { ArchetypeSketchStrip } from '../SketchDiagrams';
import {
  ARCHITECTURE_SCOPE_NOTES,
  ARCHITECTURE_SPECS,
  LIVE_DEMO_WALKTHROUGH,
} from '../../data/landingData';
import type { CopyBundle } from '../../lib/i18n';

export interface ArchitectureSectionProps {
  readonly copy: CopyBundle;
}

const CELL_BORDER_CLASSES: readonly string[] = [
  'border-b border-rule sm:border-r',
  'border-b border-rule',
  'border-b border-rule sm:border-b-0 sm:border-r',
  '',
];

export function ArchitectureSection({ copy }: Readonly<ArchitectureSectionProps>) {
  return (
    <section id="architecture" className="scroll-mt-20 border-t border-rule py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="max-w-3xl">
          <p className="mb-2 font-mono text-xs text-ink-muted">{copy.archKicker}</p>
          <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] leading-[1.12] text-ink [text-wrap:balance]">
            {copy.archTitle}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="grid overflow-hidden rounded-xl border border-rule bg-paper-card sm:grid-cols-2 lg:col-span-8">
            {ARCHITECTURE_SPECS.map((spec, index) => (
              <div key={spec.num} className={`p-6 ${CELL_BORDER_CLASSES[index] ?? ''}`}>
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-ink-muted tabular-nums shrink-0">
                    {spec.num}
                  </span>
                  <h3 className="text-base font-medium text-ink">{spec.title}</h3>
                </div>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
                  {spec.items.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="flex flex-col justify-between rounded-xl bg-ink p-6 text-paper-card lg:col-span-4">
            <div>
              <ArchetypeSketchStrip />
              <h3 className="mt-6 text-lg font-medium text-paper-card">
                {LIVE_DEMO_WALKTHROUGH.title}
              </h3>
              <ol className="mt-4 space-y-3 text-sm leading-snug text-paper-card/85">
                {LIVE_DEMO_WALKTHROUGH.steps.map((step) => (
                  <li key={step.step} className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-copper-on-ink tabular-nums shrink-0">
                      {step.step}
                    </span>
                    <span>{step.text}</span>
                  </li>
                ))}
              </ol>
            </div>
            <p className="mt-6 border-t border-paper-card/15 pt-4 font-mono text-xs text-paper-card/70">
              {LIVE_DEMO_WALKTHROUGH.caption}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 border-t border-rule pt-6 text-sm leading-relaxed text-ink-soft md:grid-cols-2">
          <p>
            <span className="font-medium text-ink">{ARCHITECTURE_SCOPE_NOTES.boundaryLead}</span>{' '}
            {ARCHITECTURE_SCOPE_NOTES.boundaryBody}
          </p>
          <p>
            <span className="font-medium text-ink">{ARCHITECTURE_SCOPE_NOTES.verifiedLead}</span>{' '}
            {ARCHITECTURE_SCOPE_NOTES.verifiedItems.map((item, idx) => (
              <span key={item.label}>
                {idx > 0 && <span aria-hidden="true"> · </span>}
                <span className="font-medium text-ink">{item.label}</span> {item.detail}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
