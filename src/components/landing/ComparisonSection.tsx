import { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { COMPARISON_META_LABELS } from '../../data/landingData';
import type { CopyBundle, Lang } from '../../lib/i18n';
import { EASE_PAGE_SETTLE, useMotionCapabilities } from '../../lib/motion';
import { InkCheckmark, TiltCard } from '../motion/MotionPrimitives';

const RECOMMENDED_LABEL = 'Recommended';

export interface ComparisonSectionProps {
  readonly lang: Lang;
  readonly copy: CopyBundle;
}

export function ComparisonSection({ copy }: Readonly<ComparisonSectionProps>) {
  const metaLabels = COMPARISON_META_LABELS.en;
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.25 });
  const { allow3D, prefersReducedMotion } = useMotionCapabilities();

  return (
    <section
      ref={sectionRef}
      id="compare"
      className="scroll-mt-20 bg-transparent py-20 md:py-28"
    >
      <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
        <div>
          <h2 className="type-heading-1 text-ink">
            {copy.compareTitle}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {copy.compareItems.map((item, index) => {
            const cardBody = (
              <div
                className={`flex h-full flex-col rounded-md border border-hairline bg-surface p-6 text-ink ${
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
                      {RECOMMENDED_LABEL}
                    </span>
                  )}
                </div>

                {/* Ink-stroke micro divider accent */}
                <motion.div
                  aria-hidden="true"
                  className={`mt-3 h-px w-full origin-left ${
                    item.highlight ? 'bg-marigold/60' : 'bg-hairline'
                  }`}
                  initial={prefersReducedMotion ? { opacity: 0 } : { scaleX: 0 }}
                  animate={
                    inView
                      ? prefersReducedMotion
                        ? { opacity: 1 }
                        : { scaleX: 1 }
                      : undefined
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0.18 : 0.62,
                    delay: prefersReducedMotion ? 0 : 0.12 + index * 0.08,
                    ease: EASE_PAGE_SETTLE,
                  }}
                />

                <div className="mt-4 flex items-center gap-2">
                  {item.highlight ? (
                    inView ? (
                      <InkCheckmark
                        className="h-5 w-5 shrink-0 text-accent-green"
                        strokeWidth={2.2}
                      />
                    ) : (
                      <span
                        className="inline-block h-5 w-5 shrink-0"
                        aria-hidden="true"
                      />
                    )
                  ) : null}
                  <h3 className="type-heading-3 text-ink">{item.name}</h3>
                </div>

                <p className="mt-3 type-body-sm leading-relaxed text-ink-secondary">
                  {item.body}
                </p>
              </div>
            );

            return (
              <div
                key={item.name}
                style={allow3D ? { perspective: 1100 } : undefined}
                className="h-full"
              >
                <motion.div
                  initial={
                    allow3D
                      ? { opacity: 0, rotateX: 8, scale: 0.985 }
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
                    delay: prefersReducedMotion ? 0 : index * 0.09,
                    ease: EASE_PAGE_SETTLE,
                  }}
                  className="h-full"
                >
                  {item.highlight ? (
                    <TiltCard
                      maxTilt={4}
                      marigoldBorder={true}
                      specular={true}
                      className="rounded-md"
                    >
                      {cardBody}
                    </TiltCard>
                  ) : (
                    cardBody
                  )}
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
