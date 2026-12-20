import { ArchetypeSketchStrip } from '../SketchDiagrams';
import {
  ARCHITECTURE_SPECS,
  LIVE_DEMO_WALKTHROUGH,
} from '../../data/landingData';
import type { CopyBundle } from '../../lib/i18n';

export interface ArchitectureSectionProps {
  readonly copy: CopyBundle;
}

const CELL_BORDER_CLASSES: readonly string[] = [
  'border-b border-hairline sm:border-r',
  'border-b border-hairline',
  'border-b border-hairline sm:border-b-0 sm:border-r',
  '',
];

const SPEC_DOT_CLASSES: readonly string[] = [
  'bg-accent-sky',
  'bg-accent-purple',
  'bg-accent-teal',
  'bg-accent-green',
];

export function ArchitectureSection({ copy }: Readonly<ArchitectureSectionProps>) {
  return (
    <section
      id="architecture"
      className="scroll-mt-20 border-t border-hairline bg-transparent py-20 md:py-28"
    >
      <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
        <div>
          <h2 className="type-heading-1 text-ink">
            {copy.archTitle}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="feature-card grid overflow-hidden rounded-lg border border-hairline bg-surface sm:grid-cols-2 lg:col-span-8">
            {ARCHITECTURE_SPECS.map((spec, index) => (
              <div key={spec.num} className={`p-6 ${CELL_BORDER_CLASSES[index] ?? ''}`}>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ${SPEC_DOT_CLASSES[index] ?? 'bg-accent-sky'}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs font-medium text-ink-muted tabular-nums shrink-0">
                    {spec.num}
                  </span>
                  <h3 className="text-base font-bold tracking-[-0.01em] text-ink">{spec.title}</h3>
                </div>
                <ul className="mt-3.5 space-y-2 text-sm leading-relaxed text-ink-secondary">
                  {spec.items.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="feature-card-elevated flex flex-col justify-between rounded-lg border border-hairline bg-surface p-6 shadow-soft lg:col-span-4">
            <div>
              <ArchetypeSketchStrip />
              <h3 className="mt-6 text-lg font-bold tracking-[-0.015em] text-ink">
                {LIVE_DEMO_WALKTHROUGH.title}
              </h3>
              <ol className="mt-4 space-y-3 text-sm leading-snug text-ink-secondary">
                {LIVE_DEMO_WALKTHROUGH.steps.map((step) => (
                  <li key={step.step} className="flex items-start gap-3">
                    <span className="pt-0.5 font-mono text-xs font-semibold text-primary tabular-nums shrink-0">
                      {step.step}
                    </span>
                    <span>{step.text}</span>
                  </li>
                ))}
              </ol>
            </div>
            <p className="mt-6 border-t border-hairline pt-4 font-mono text-xs text-ink-muted">
              {LIVE_DEMO_WALKTHROUGH.caption}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
