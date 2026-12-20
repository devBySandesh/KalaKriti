import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { KalaKritiWorkspace } from './components/KalaKritiWorkspace';
import { SandboxSection } from './components/SandboxSection';
import { ArchitectureSection } from './components/landing/ArchitectureSection';
import { ComparisonSection } from './components/landing/ComparisonSection';
import { PageFloatingDiagrams } from './components/landing/FloatingDiagrams';
import { HeroSection } from './components/landing/HeroSection';
import { LandingFooter } from './components/landing/LandingFooter';
import { LandingHeader } from './components/landing/LandingHeader';
import { PipelineSection } from './components/landing/PipelineSection';
import { SectionInkDivider } from './components/motion/MotionPrimitives';
import {
  BRAND_NAME,
  FOOTER_META,
  NAV_LINKS,
  WORKSPACE_CTA_LABELS,
} from './data/landingData';
import { COPY, type Lang } from './lib/i18n';

export default function App() {
  const [view, setView] = useState<'landing' | 'workspace'>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/workspace'
      ? 'workspace'
      : 'landing'
  );
  const [lang, setLang] = useState<Lang>('en');

  const landingCopy = COPY.en;
  const ctaLabels = WORKSPACE_CTA_LABELS.en;

  useEffect(() => {
    const onPopState = () => {
      setView(window.location.pathname === '/workspace' ? 'workspace' : 'landing');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openWorkspace = () => {
    if (window.location.pathname !== '/workspace') {
      window.history.pushState({}, '', '/workspace');
    }
    setView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToLanding = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'workspace') {
    return (
      <MotionConfig reducedMotion="user">
        <KalaKritiWorkspace
          lang={lang}
          onLangChange={setLang}
          onBackToLanding={backToLanding}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen paper-grid-bg text-ink">
        <PageFloatingDiagrams />

        <LandingHeader
          brandName={BRAND_NAME}
          navLinks={NAV_LINKS}
          ctaLabel={ctaLabels.startFlow}
          onOpenWorkspace={openWorkspace}
        />

        <main id="top" className="relative z-10">
          <HeroSection
            lang={lang}
            copy={landingCopy}
            ctaLabels={ctaLabels}
            onLangChange={setLang}
            onOpenWorkspace={openWorkspace}
          />

          <SectionInkDivider />

          <div className="bg-transparent">
            <SandboxSection lang={lang} />
          </div>

          <SectionInkDivider />

          <PipelineSection
            copy={landingCopy}
            ctaLabel={ctaLabels.startFlow}
            onOpenWorkspace={openWorkspace}
          />

          <SectionInkDivider />

          <ComparisonSection lang={lang} copy={landingCopy} />

          <SectionInkDivider />

          <ArchitectureSection copy={landingCopy} />
        </main>

        <LandingFooter
          brandName={BRAND_NAME}
          metaText={FOOTER_META}
          navLinks={NAV_LINKS}
        />
      </div>
    </MotionConfig>
  );
}
