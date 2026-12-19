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
    <footer className="border-t border-rule bg-paper py-12">
      <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-6 sm:flex-row sm:items-center sm:px-8">
        <div>
          <p className="font-display text-lg font-semibold tracking-tight text-ink">{brandName}</p>
          <p className="mt-1 font-mono text-xs text-ink-muted">{metaText}</p>
        </div>
        <nav
          className="flex flex-wrap items-center gap-6 text-xs font-medium text-ink-soft"
          aria-label="Footer"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition-colors duration-150 hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
