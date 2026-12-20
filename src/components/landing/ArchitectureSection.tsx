import { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { ARCHITECTURE_SPECS } from '../../data/landingData';
import type { CopyBundle } from '../../lib/i18n';
import { EASE_PAGE_SETTLE, useMotionCapabilities } from '../../lib/motion';

export interface ArchitectureSectionProps {
  readonly copy: CopyBundle;
}

const CELL_BORDER_CLASSES: readonly string[] = [
  'border-b border-hairline sm:border-r lg:border-b-0',
  'border-b border-hairline lg:border-b-0 lg:border-r',
  'border-b border-hairline sm:border-b-0 sm:border-r',
  '',
];

const SPEC_DOT_CLASSES: readonly string[] = [
  'bg-accent-sky',
  'bg-accent-purple',
  'bg-accent-teal',
  'bg-accent-green',
];

const SPEC_RULE_CLASSES: readonly string[] = [
  'bg-accent-sky/45',
  'bg-accent-purple/75',
  'bg-accent-teal/45',
  'bg-accent-green/45',
];

export function ArchitectureSection({ copy }: Readonly<ArchitectureSectionProps>) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.2 });
  const { allow3D, prefersReducedMotion } = useMotionCapabilities();

  return (
    <section
      ref={sectionRef}
      id="architecture"
      className="scroll-mt-20 bg-transparent py-10 md:py-14"
    >
      <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
        <div>
          <h2 className="type-heading-1 text-ink">
            {copy.archTitle}
          </h2>
        </div>

        <div
          style={allow3D ? { perspective: 1100 } : undefined}
          className="mt-7"
        >
          {/* Full-width architecture specification sheet: 3D paper-settle entry */}
          <motion.div
            initial={
              allow3D
                ? { opacity: 0, rotateX: 7, scale: 0.988 }
                : { opacity: 0 }
            }
            animate={
              inView
                ? allow3D
                  ? { opacity: 1, rotateX: 0, scale: 1 }
                  : { opacity: 1 }
                : undefined
            }
            style={allow3D ? { transformOrigin: 'top center' } : undefined}
            transition={{
              duration: prefersReducedMotion ? 0.2 : 0.56,
              ease: EASE_PAGE_SETTLE,
            }}
            className="feature-card grid h-full overflow-hidden rounded-lg border border-hairline bg-surface sm:grid-cols-2 lg:grid-cols-4"
          >
            {ARCHITECTURE_SPECS.map((spec, index) => (
              <div key={spec.num} className={`p-6 ${CELL_BORDER_CLASSES[index] ?? ''}`}>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ${SPEC_DOT_CLASSES[index] ?? 'bg-accent-sky'}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[13px] font-medium text-ink-muted tabular-nums shrink-0">
                    {spec.num}
                  </span>
                  <h3 className="text-base font-bold tracking-[-0.01em] text-ink">{spec.title}</h3>
                </div>

                {/* Ink-stroke ruled accent beneath each spec heading */}
                <motion.div
                  aria-hidden="true"
                  className={`mt-2.5 h-[1.5px] w-14 origin-left rounded-full ${SPEC_RULE_CLASSES[index] ?? 'bg-accent-sky/45'}`}
                  initial={prefersReducedMotion ? { opacity: 0 } : { scaleX: 0 }}
                  animate={
                    inView
                      ? prefersReducedMotion
                        ? { opacity: 1 }
                        : { scaleX: 1 }
                      : undefined
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0.16 : 0.52,
                    delay: prefersReducedMotion ? 0 : 0.14 + index * 0.08,
                    ease: EASE_PAGE_SETTLE,
                  }}
                />

                <ul className="mt-3.5 space-y-2 text-[15px] leading-relaxed text-ink-secondary">
                  {spec.items.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
