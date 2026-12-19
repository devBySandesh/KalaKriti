import { type FormEvent, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { CopyBundle } from '../../lib/i18n';

export interface PilotSectionProps {
  readonly copy: CopyBundle;
}

export function PilotSection({ copy }: Readonly<PilotSectionProps>) {
  const [email, setEmail] = useState('');
  const [formState, setFormState] = useState<'idle' | 'error' | 'success'>('idle');

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!isValid) {
      setFormState('error');
      return;
    }
    setFormState('success');
    setEmail('');
  };

  return (
    <section className="border-t border-rule bg-paper-deep/45 py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="grid gap-8 rounded-xl border border-rule bg-paper-card p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] leading-[1.12] text-ink [text-wrap:balance]">
              {copy.ctaTitle}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
              {copy.ctaSub}
            </p>
          </div>

          <div className="lg:col-span-5">
            {formState === 'success' ? (
              <div className="flex items-center gap-3 rounded-lg border border-vector/40 bg-vector-tint p-4 text-sm text-ink">
                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <p>{copy.ctaSuccess}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-2">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label htmlFor="pilot-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="pilot-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formState === 'error') setFormState('idle');
                    }}
                    placeholder={copy.ctaPlaceholder}
                    className="min-h-11 flex-1 rounded-lg border border-rule bg-paper px-4 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-copper"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-ink px-5 py-3 text-sm font-medium text-paper-card transition-colors duration-150 hover:bg-ink/90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                  >
                    {copy.ctaButton}
                  </button>
                </div>
                {formState === 'error' && (
                  <p className="text-xs font-medium text-copper-dark" role="alert">
                    {copy.ctaError}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
