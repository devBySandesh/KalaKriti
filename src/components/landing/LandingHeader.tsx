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
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6 sm:px-8">
        <a
          href="#top"
          className="font-display text-lg font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-copper"
        >
          {brandName}
        </a>

        <nav className="hidden items-center gap-8 text-sm font-medium text-ink-soft md:flex" aria-label="Primary">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition-colors duration-150 hover:text-ink hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          onClick={onOpenWorkspace}
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-ink px-4 py-2 text-xs font-medium text-paper-card transition-colors duration-150 hover:bg-ink/90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
        >
          {ctaLabel}
        </button>
      </div>
    </header>
  );
}
