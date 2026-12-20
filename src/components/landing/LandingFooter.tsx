import type { NavLinkItem } from '../../data/landingData';

export interface LandingFooterProps {
  readonly brandName: string;
  readonly metaText: string;
  readonly navLinks: readonly NavLinkItem[];
}

export function LandingFooter({
  brandName,
  metaText,
  navLinks,
}: Readonly<LandingFooterProps>) {
  return (
    <footer className="relative z-10 border-t border-hairline bg-surface/85 py-12 backdrop-blur-xs">
      <div className="flex w-full flex-col items-start justify-between gap-8 px-5 sm:flex-row sm:items-center sm:px-8 lg:px-10 xl:px-12">
        <div>
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 rounded-xs text-[17px] font-bold tracking-[-0.025em] text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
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
          <p className="mt-2 type-caption text-ink-muted">{metaText}</p>
        </div>

        <nav
          className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm font-medium text-ink-secondary sm:flex-nowrap"
          aria-label="Footer"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-xs whitespace-nowrap transition-colors duration-150 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
