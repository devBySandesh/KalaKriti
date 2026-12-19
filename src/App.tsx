import { type FormEvent, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, PenTool, Play, Pause } from 'lucide-react';
import { MatterCanvas } from './components/MatterCanvas';
import { SandboxSection } from './components/SandboxSection';
import { ArchetypeSketchStrip } from './components/SketchDiagrams';
import { KalaKritiWorkspace } from './components/KalaKritiWorkspace';
import { COPY, LANG_LABELS, type Lang } from './lib/i18n';

const HERO_INCLINE_PARAMS = { angleDeg: 28, massKg: 2.0, muK: 0.2 };
const HERO_PENDULUM_PARAMS = { lengthM: 1.6, angleDeg: 35, massKg: 2.0 };
const HERO_PROJECTILE_PARAMS = { velocityMs: 18, angleDeg: 45, heightM: 0 };

const WORKSPACE_CTA_LABELS: Record<Lang, { startFlow: string; exploreSandbox: string }> = {
  en: { startFlow: 'Upload a Sketch', exploreSandbox: 'Try live sandbox' },
  mr: { startFlow: 'आकृती अपलोड करा', exploreSandbox: 'थेट प्रयोगशाळा पहा' },
  hi: { startFlow: 'स्केच अपलोड करें', exploreSandbox: 'लाइव सैंडबॉक्स देखें' },
};

export default function App() {
  const [view, setView] = useState<'landing' | 'workspace'>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/workspace'
      ? 'workspace'
      : 'landing'
  );
  const [lang, setLang] = useState<Lang>('en');
  const [heroSketchMode, setHeroSketchMode] = useState(true);
  const [heroPlaying, setHeroPlaying] = useState(true);
  const [email, setEmail] = useState('');
  const [formState, setFormState] = useState<'idle' | 'error' | 'success'>('idle');

  const t = COPY[lang];
  const ctaLabels = WORKSPACE_CTA_LABELS[lang];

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

  if (view === 'workspace') {
    return (
      <KalaKritiWorkspace
        lang={lang}
        onLangChange={setLang}
        onBackToLanding={backToLanding}
      />
    );
  }

  return (
    <div className="min-h-screen text-ink">
      {/* Top Bar Contract: exactly 3 zones (Wordmark — 4 nav links — 1 primary CTA) */}
      <header className="sticky top-0 z-40 border-b border-rule/80 bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-5 sm:px-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-copper"
          >
            KalaKriti
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-ink-soft md:flex" aria-label="Primary">
            <a
              href="#sandbox"
              className="transition-colors hover:text-ink hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Sandbox
            </a>
            <a
              href="#pipeline"
              className="transition-colors hover:text-ink hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Pipeline
            </a>
            <a
              href="#compare"
              className="transition-colors hover:text-ink hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Compare
            </a>
            <a
              href="#architecture"
              className="transition-colors hover:text-ink hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
          </nav>

          <button
            type="button"
            onClick={openWorkspace}
            className="inline-flex min-h-10 items-center justify-center rounded-md bg-ink px-4 py-2 text-xs font-medium text-paper-card transition-colors hover:bg-copper whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
          >
            {ctaLabels.startFlow}
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="pt-8 pb-14 md:pt-12 md:pb-20">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            {/* Pitch-deck-inspired drafting header line */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-ink-muted">
              <span>{t.kicker}</span>
              <div className="flex items-center gap-1 rounded-md bg-paper-deep p-0.5" role="group" aria-label="Language">
                {(['en', 'mr', 'hi'] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    aria-pressed={lang === code}
                    className={`min-h-8 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                      lang === code ? 'bg-ink text-paper-card' : 'text-ink-soft hover:text-ink'
                    }`}
                  >
                    {LANG_LABELS[code]}
                  </button>
                ))}
              </div>
            </div>
            <div className="notebook-divider mb-10 md:mb-12" />

            {/* Two-column balanced hero split */}
            <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
              <div className="flex flex-col justify-between lg:col-span-6">
                <div>
                  <h1 className="font-display text-[clamp(2.25rem,4.1vw,3.65rem)] font-bold leading-[1.08] tracking-tight text-ink [text-wrap:balance]">
                    {t.heroTitleStart}
                    <span className="text-copper">{t.heroTitleAccent}</span>
                    {t.heroTitleEnd}
                  </h1>

                  <p className="mt-6 max-w-xl text-lg font-medium leading-relaxed text-ink">
                    {t.heroSub}
                  </p>

                  <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
                    <span className="font-semibold text-ink">{t.heroGapLead}</span> {t.heroGapBody}
                  </p>
                </div>

                <div className="mt-8 space-y-5">
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={openWorkspace}
                      className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-6 py-2.5 text-sm font-medium text-paper-card transition-colors hover:bg-copper whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                    >
                      {ctaLabels.startFlow}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <a
                      href="#sandbox"
                      className="inline-flex min-h-11 items-center px-2 py-2.5 text-sm font-medium text-ink-soft underline decoration-rule-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-ink whitespace-nowrap shrink-0"
                    >
                      {ctaLabels.exploreSandbox}
                    </a>
                  </div>

                  <p className="text-xs font-medium text-copper">{t.heroMeta}</p>
                </div>
              </div>

              {/* Right focal anchor: Live Matter.js inclined plane transitioning from sketch to simulation */}
              <div className="flex flex-col lg:col-span-6">
                <div className="flex h-full flex-col overflow-hidden rounded-xl border border-rule bg-paper-card">
                  <MatterCanvas
                    archetype="incline"
                    inclineParams={HERO_INCLINE_PARAMS}
                    pendulumParams={HERO_PENDULUM_PARAMS}
                    projectileParams={HERO_PROJECTILE_PARAMS}
                    isPlaying={heroPlaying}
                    showVectors={true}
                    sketchMode={heroSketchMode}
                    resetToken={0}
                    compact={true}
                    className="flex-1"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-paper-card px-4 py-3">
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                      θ = 28° · m = 2.0 kg · μₖ = 0.20
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setHeroSketchMode((v) => !v)}
                        aria-pressed={heroSketchMode}
                        className={`inline-flex min-h-9 items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper ${
                          heroSketchMode
                            ? 'border-copper bg-copper-tint text-copper-dark'
                            : 'border-rule bg-paper text-ink-soft hover:text-ink'
                        }`}
                      >
                        <PenTool className="h-3 w-3" aria-hidden="true" />
                        {heroSketchMode ? 'Sketch on' : 'Sketch off'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroPlaying((p) => !p)}
                        aria-label={heroPlaying ? 'Pause preview simulation' : 'Play preview simulation'}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded border border-rule bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-rule-strong whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                      >
                        {heroPlaying ? (
                          <Pause className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Play className="h-3 w-3" aria-hidden="true" />
                        )}
                        {heroPlaying ? 'Pause' : 'Play'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width 3-step loop row directly below the hero split */}
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {t.loopItems.map((item) => (
                <div key={item.num} className="flex items-start gap-4 rounded-xl border border-rule bg-paper-card p-5">
                  <span className="font-display text-2xl font-bold leading-none tabular-nums text-copper">
                    {item.num}
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-ink">{item.title}</h2>
                    <p className="mt-1 text-sm leading-snug text-ink-soft">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Live Interactive Matter.js Sandbox */}
        <div className="border-t border-rule/80 bg-paper-deep/40">
          <SandboxSection lang={lang} />
        </div>

        {/* Pipeline Section — Two Gemini calls, one complete learning loop */}
        <section id="pipeline" className="scroll-mt-20 border-t border-rule/80 py-16 md:py-24">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-3xl">
              <p className="mb-2 text-xs font-medium tracking-wide text-copper">{t.pipelineKicker}</p>
              <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl [text-wrap:balance]">
                {t.pipelineTitle}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-soft">{t.pipelineSub}</p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              {t.pipelineSteps.map((s) => {
                const surfaceClass =
                  s.tone === 'copper'
                    ? 'border-copper/60 bg-copper-tint/80'
                    : s.tone === 'vector'
                      ? 'border-vector/60 bg-vector-tint/85'
                      : 'border-rule bg-paper-card';
                const kickerClass =
                  s.tone === 'copper'
                    ? 'text-copper-dark'
                    : s.tone === 'vector'
                      ? 'text-vector-dark'
                      : 'text-ink-muted';
                return (
                  <div
                    key={s.step}
                    className={`flex flex-col justify-between rounded-xl border p-5 ${surfaceClass}`}
                  >
                    <div>
                      <p className={`font-mono text-[11px] font-medium ${kickerClass}`}>{s.step}</p>
                      <h3 className="mt-2.5 text-lg font-bold text-ink">{s.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.body}</p>
                    </div>
                    <p className={`mt-5 pt-3 border-t border-rule/70 text-xs font-semibold ${kickerClass}`}>{s.tag}</p>
                  </div>
                );
              })}
            </div>

            {/* Dark slate outcome bar */}
            <div className="mt-5 rounded-xl bg-ink px-6 py-5 text-paper-card">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <span className="font-mono text-xs font-medium text-[#e09f74]">{t.resultLead}</span>
                <span className="font-semibold text-[#89c4a1]">{t.verdictLabels.demonstrated}</span>
                <span className="text-paper-card/40" aria-hidden="true">·</span>
                <span className="font-semibold text-[#e6bd98]">{t.verdictLabels.partial}</span>
                <span className="text-paper-card/40" aria-hidden="true">·</span>
                <span className="font-semibold text-[#e09f74]">{t.verdictLabels.misconception}</span>
                <span className="text-paper-card/85">{t.resultBody}</span>
              </div>
            </div>

            {/* 3 MVP Archetype parameter summaries */}
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {(['incline', 'pendulum', 'projectile'] as const).map((id) => (
                <div key={id} className="rounded-xl border border-rule bg-paper-card px-5 py-4">
                  <p className="text-base font-bold text-ink">{t.archetypes[id].name}</p>
                  <p className="mt-0.5 text-sm font-medium text-vector">{t.archetypes[id].paramsLine}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs font-medium text-copper">{t.pipelineNote}</p>
              <button
                type="button"
                onClick={openWorkspace}
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-vector px-5 py-2.5 text-xs font-semibold text-paper-card transition-colors hover:bg-vector-dark whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
              >
                <span>{ctaLabels.startFlow}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Comparison Section */}
        <section id="compare" className="scroll-mt-20 border-t border-rule/80 bg-paper-deep/35 py-16 md:py-24">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="mb-2 text-xs font-medium tracking-wide text-copper">{t.compareKicker}</p>
              <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl [text-wrap:balance]">
                {t.compareTitle}
              </h2>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {t.compareItems.map((item) => (
                <div
                  key={item.name}
                  className={`rounded-xl border p-6 ${
                    item.highlight
                      ? 'border-ink bg-ink text-paper-card'
                      : 'border-rule bg-paper-card text-ink'
                  }`}
                >
                  <h3
                    className={`text-lg font-bold ${
                      item.highlight ? 'text-[#e09f74]' : 'text-ink'
                    }`}
                  >
                    {item.name}
                  </h3>
                  <p
                    className={`mt-2.5 text-sm leading-relaxed ${
                      item.highlight ? 'text-paper-card/90' : 'text-ink-soft'
                    }`}
                  >
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* System Design & Trust Section (Page 3 of pitch deck) */}
        <section id="architecture" className="scroll-mt-20 border-t border-rule/80 py-16 md:py-24">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-3xl">
              <p className="mb-2 text-xs font-medium tracking-wide text-copper">{t.archKicker}</p>
              <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl [text-wrap:balance]">
                {t.archTitle}
              </h2>
            </div>

            <div className="mt-10 grid gap-5 lg:grid-cols-12">
              {/* Left 2x2 engineering grid */}
              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
                <div className="rounded-xl border border-rule bg-paper-card p-6">
                  <h3 className="text-base font-bold text-ink">
                    <span className="mr-2 font-mono text-sm text-copper">01.</span>
                    Built with
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
                    <li>Google AI Studio and Antigravity for the sprint</li>
                    <li>Gemini 4 Hydrogen via the Gemini API</li>
                    <li>React, Vite, TypeScript, and Matter.js</li>
                    <li>Node and Express on Google Cloud Run</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-rule bg-paper-card p-6">
                  <h3 className="text-base font-bold text-ink">
                    <span className="mr-2 font-mono text-sm text-copper">02.</span>
                    Gemini 4 does
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
                    <li>Call 1: sketch photo to structured JSON</li>
                    <li>Call 2: spoken or typed teach-back to feedback</li>
                    <li>Every model output is schema-validated before use</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-rule bg-paper-card p-6">
                  <h3 className="text-base font-bold text-ink">
                    <span className="mr-2 font-mono text-sm text-copper">03.</span>
                    Deterministic code does
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
                    <li>Physics equations written in unit-tested TypeScript</li>
                    <li>Canvas force vectors simulated client-side</li>
                    <li>Zero AI calls while tuning parameters or replaying</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-rule bg-paper-card p-6">
                  <h3 className="text-base font-bold text-ink">
                    <span className="mr-2 font-mono text-sm text-copper">04.</span>
                    Reliability and privacy
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
                    <li>Unsupported sketches rejected; gaps stay null</li>
                    <li>API key kept server-side; uploads are not stored</li>
                    <li>Clearly labelled offline demo mode</li>
                  </ul>
                </div>
              </div>

              {/* Right dark slate walkthrough card */}
              <div className="flex flex-col justify-between rounded-xl bg-ink p-6 text-paper-card lg:col-span-4">
                <div>
                  <ArchetypeSketchStrip />
                  <h3 className="mt-5 text-lg font-bold text-paper-card">
                    Live demo: one inclined plane, end to end
                  </h3>
                  <ol className="mt-4 space-y-2.5 text-sm leading-snug text-paper-card/85">
                    <li>
                      <span className="mr-2 font-mono text-xs text-[#e09f74]">1.</span>
                      Photograph an annotated incline
                    </li>
                    <li>
                      <span className="mr-2 font-mono text-xs text-[#e09f74]">2.</span>
                      Experiment: tune angle and friction
                    </li>
                    <li>
                      <span className="mr-2 font-mono text-xs text-[#e09f74]">3.</span>
                      Teach back in मराठी why it accelerates
                    </li>
                    <li>
                      <span className="mr-2 font-mono text-xs text-[#e09f74]">4.</span>
                      Diagnose: catch the error, give the fix
                    </li>
                  </ol>
                </div>
                <p className="mt-6 border-t border-paper-card/15 pt-4 text-xs text-paper-card/70">
                  Built for Gemini 4 Sprints Pune · Sandesh Torkad
                </p>
              </div>
            </div>

            {/* Bottom MVP boundary row */}
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-rule bg-paper-card px-6 py-4 text-sm leading-relaxed text-ink-soft">
                <span className="font-bold text-ink">MVP boundary:</span> 3 archetypes · 3 languages · 2 AI calls · no login.{' '}
                <span>Out of scope: universal recognition, AI-written physics code, accounts.</span>
              </div>
              <div className="rounded-xl border border-rule bg-paper-card px-6 py-4 text-sm leading-relaxed text-ink-soft">
                <span className="font-bold text-ink">Demonstrated on stage:</span>{' '}
                <span className="text-vector-dark">Recognition</span> (safe reject, editable) ·{' '}
                <span className="text-vector-dark">Physics</span> (tested vectors) ·{' '}
                <span className="text-vector-dark">Learning</span> (3-language voice / text) ·{' '}
                <span className="text-vector-dark">Resilience</span> (offline mode).
              </div>
            </div>
          </div>
        </section>

        {/* Classroom Pilot / Early Access Form */}
        <section className="border-t border-rule/80 bg-paper-deep/45 py-16 md:py-20">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="grid gap-8 rounded-xl border border-rule bg-paper-card p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl [text-wrap:balance]">
                  {t.ctaTitle}
                </h2>
                <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">{t.ctaSub}</p>
              </div>

              <div className="lg:col-span-5">
                {formState === 'success' ? (
                  <div className="flex items-start gap-3 rounded-lg border border-vector/40 bg-vector-tint p-4 text-sm text-ink">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-vector" aria-hidden="true" />
                    <p>{t.ctaSuccess}</p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
                    <div className="flex flex-col gap-2.5 sm:flex-row">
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
                        placeholder={t.ctaPlaceholder}
                        className="min-h-11 flex-1 rounded-md border border-rule bg-paper px-3.5 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-copper"
                      />
                      <button
                        type="submit"
                        className="inline-flex min-h-11 items-center justify-center rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-paper-card transition-colors hover:bg-copper whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-copper"
                      >
                        {t.ctaButton}
                      </button>
                    </div>
                    {formState === 'error' && (
                      <p className="text-xs font-medium text-copper-dark" role="alert">
                        {t.ctaError}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-rule bg-paper py-10">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="font-display text-lg font-bold text-ink">KalaKriti</p>
            <p className="mt-1 text-xs text-ink-muted">
              By Sandesh Torkad · Gemini 4 Sprints Pune · English · मराठी · हिंदी
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-6 text-xs font-medium text-ink-soft" aria-label="Footer">
            <a href="#sandbox" className="hover:text-ink">
              Sandbox
            </a>
            <a href="#pipeline" className="hover:text-ink">
              Pipeline
            </a>
            <a href="#compare" className="hover:text-ink">
              Compare
            </a>
            <a href="#architecture" className="hover:text-ink">
              Architecture
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
