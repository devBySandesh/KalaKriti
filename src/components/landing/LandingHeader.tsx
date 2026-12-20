import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { NavLinkItem } from '../../data/landingData';

export interface LandingHeaderProps {
  readonly brandName: string;
  readonly navLinks: readonly NavLinkItem[];
  readonly ctaLabel: string;
  readonly onOpenWorkspace: () => void;
}

export function LandingHeader({
  brandName,
  navLinks,
  ctaLabel,
  onOpenWorkspace,
}: Readonly<LandingHeaderProps>) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur-sm">
      <div className="flex h-16 w-full items-center justify-between gap-6 px-5 sm:px-8 lg:px-10 xl:px-12">
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 rounded-xs text-[17px] font-bold tracking-[-0.025em] text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="2.25"
              y="2.25"
              width="15.5"
              height="15.5"
              rx="3.5"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path d="M6.5 2.5V17.5" stroke="currentColor" strokeWidth="1.4" />
            <path d="M9.5 13L12.75 7.25L15 13H9.5Z" fill="#0075de" />
          </svg>
          <span>{brandName}</span>
        </a>

        <nav
          className="hidden items-center gap-7 text-[15px] font-normal text-ink-secondary md:flex"
          aria-label="Primary"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-xs transition-colors duration-150 hover:text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          <a
            href="#sandbox"
            className="rounded-xs text-[15px] font-medium text-ink-secondary transition-colors duration-150 hover:text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Live sandbox
          </a>
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="btn-utility inline-flex min-h-9 items-center justify-center rounded-md border border-hairline bg-surface px-3.5 py-1.5 text-[15px] font-medium text-ink transition-colors duration-150 hover:bg-canvas-soft whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {ctaLabel}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-expanded={mobileMenuOpen}
          aria-controls="landing-mobile-nav"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-hairline bg-surface text-ink transition-colors duration-150 hover:bg-canvas-soft cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:hidden"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          id="landing-mobile-nav"
          className="border-t border-hairline bg-canvas px-6 py-4 shadow-soft md:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center rounded-sm px-3 text-[15px] font-medium text-ink-secondary transition-colors duration-150 hover:bg-canvas-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="mt-3 flex flex-col gap-2 border-t border-hairline pt-3">
            <a
              href="#sandbox"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-11 items-center justify-center rounded-md px-3 text-[15px] font-medium text-ink-secondary transition-colors duration-150 hover:bg-canvas-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
            >
              Live sandbox
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenWorkspace();
              }}
              className="btn-utility inline-flex min-h-11 w-full items-center justify-center rounded-md border border-hairline bg-surface px-4 py-2.5 text-[15px] font-medium text-ink transition-colors duration-150 hover:bg-canvas-soft cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {ctaLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
