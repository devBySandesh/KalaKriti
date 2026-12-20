import { CheckCircle2 } from 'lucide-react';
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
      className="scroll-mt-20 border-t border-hairline bg-canvas-soft py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="max-w-3xl">
          <span className="badge-pill inline-flex items-center rounded-full border border-hairline bg-surface px-3 py-1 type-eyebrow text-primary">
            {copy.archKicker}
          </span>
          <h2 className="mt-4 type-heading-1 text-ink [text-wrap:balance]">
            {copy.archTitle}
          </h2>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-12">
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
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary-tint font-mono text-[11px] font-semibold text-primary tabular-nums shrink-0">
                      {step.step}
                    </span>
                    <span className="pt-0.5">{step.text}</span>
                  </li>
                ))}
              </ol>
            </div>
            <p className="mt-6 border-t border-hairline pt-4 font-mono text-xs text-ink-muted">
              {LIVE_DEMO_WALKTHROUGH.caption}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 border-t border-hairline pt-6 text-sm leading-relaxed text-ink-secondary md:grid-cols-2">
          <p>
            <span className="font-semibold text-ink">{ARCHITECTURE_SCOPE_NOTES.boundaryLead}</span>{' '}
            {ARCHITECTURE_SCOPE_NOTES.boundaryBody}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-semibold text-ink">{ARCHITECTURE_SCOPE_NOTES.verifiedLead}</span>
            {ARCHITECTURE_SCOPE_NOTES.verifiedItems.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-accent-green"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>
                  <span className="font-semibold text-ink">{item.label}</span>{' '}
                  <span className="text-ink-muted">{item.detail}</span>
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
