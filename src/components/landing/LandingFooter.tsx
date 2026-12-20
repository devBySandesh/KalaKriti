import type { NavLinkItem } from '../../data/landingData';
import { BrandLogoMark } from '../motion/MotionPrimitives';

export interface LandingFooterProps {
  readonly brandName: string;
  readonly metaText?: string;
  readonly navLinks: readonly NavLinkItem[];
}

export function LandingFooter({
  brandName,
  navLinks,
}: Readonly<LandingFooterProps>) {
  return (
    <footer className="relative z-10 border-t border-hairline bg-surface/85 py-8 backdrop-blur-xs md:py-10">
      <div className="flex w-full flex-col items-start justify-between gap-8 px-5 sm:flex-row sm:items-center sm:px-8 lg:px-10 xl:px-12">
        <div>
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 rounded-xs text-[17px] font-bold tracking-[-0.025em] text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <BrandLogoMark animateOnMount={false} className="shrink-0" />
            <span>{brandName}</span>
          </a>
        </div>

        <nav
          className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[15px] font-medium text-ink-secondary sm:flex-nowrap"
          aria-label="Footer"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center rounded-xs whitespace-nowrap transition-colors duration-150 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
