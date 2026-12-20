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
    <section className="border-t border-hairline bg-canvas-soft py-20 md:py-28">
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="feature-card-elevated mx-auto max-w-3xl rounded-lg border border-hairline bg-surface p-8 text-center shadow-soft sm:p-12">
          <h2 className="type-heading-1 text-ink [text-wrap:balance]">{copy.ctaTitle}</h2>
          <p className="mx-auto mt-4 max-w-xl type-body-md text-ink-secondary">{copy.ctaSub}</p>

          <div className="mx-auto mt-8 max-w-lg">
            {formState === 'success' ? (
              <div className="flex items-center justify-center gap-3 rounded-md border border-accent-green/30 bg-tint-green p-4 text-left text-sm font-medium text-ink">
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-accent-green"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <p>{copy.ctaSuccess}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
                <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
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
                    className="notion-input min-h-11 flex-1 rounded-xs border border-input-border bg-surface px-3.5 py-2 text-[15px] text-ink placeholder:text-ink-faint"
                  />
                  <button
                    type="submit"
                    className="btn-primary inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 py-2.5 text-base font-medium text-on-primary transition-all duration-150 hover:bg-primary-active active:scale-95 active:bg-primary-active whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {copy.ctaButton}
                  </button>
                </div>
                {formState === 'error' && (
                  <p className="text-left text-xs font-medium text-accent-orange" role="alert">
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
