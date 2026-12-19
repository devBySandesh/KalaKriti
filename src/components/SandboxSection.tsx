import { useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  PenTool,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import { MatterCanvas } from './MatterCanvas';
import {
  type ArchetypeId,
  type InclineParams,
  type PendulumParams,
  type ProjectileParams,
  computeInclineMetrics,
  computePendulumMetrics,
  computeProjectileMetrics,
  evaluateOfflineCheck,
} from '../lib/physics';
import { COPY, type Lang } from '../lib/i18n';

export interface SandboxSectionProps {
  readonly lang: Lang;
}

interface ParamRowProps {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChange: (next: number) => void;
}

function ParamRow({ id, label, value, unit, min, max, step, onChange }: Readonly<ParamRowProps>) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        <div
          onClick={(e) => e.currentTarget.querySelector('input')?.focus()}
          className="inline-flex w-24 cursor-text items-center justify-end gap-1 rounded-md border border-rule bg-paper px-2 py-1 transition-colors duration-150 ease-out hover:border-rule-strong focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-copper"
        >
          <input
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              if (!Number.isNaN(parsed)) {
                onChange(Math.min(max, Math.max(min, parsed)));
              }
            }}
            aria-label={`${label} numeric value`}
            className="w-full min-w-0 rounded-md bg-transparent text-right font-mono text-xs tabular-nums text-ink focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {unit ? (
            <span className="shrink-0 select-none font-mono text-xs text-ink-muted">{unit}</span>
          ) : null}
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="kk-slider"
      />
    </div>
  );
}

export function SandboxSection({ lang }: Readonly<SandboxSectionProps>) {
  const t = COPY[lang];

  const [archetype, setArchetype] = useState<ArchetypeId>('incline');
  const [isPlaying, setIsPlaying] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [sketchMode, setSketchMode] = useState(false);
  const [resetToken, setResetToken] = useState(0);
  const [selectedOption, setSelectedOption] = useState<'correct' | 'partial' | 'misconception' | null>(null);

  const [inclineParams, setInclineParams] = useState<InclineParams>({
    angleDeg: 30,
    massKg: 2.5,
    muK: 0.25,
  });

  const [pendulumParams, setPendulumParams] = useState<PendulumParams>({
    lengthM: 1.8,
    angleDeg: 38,
    massKg: 2.0,
  });

  const [projectileParams, setProjectileParams] = useState<ProjectileParams>({
    velocityMs: 18,
    angleDeg: 45,
    heightM: 4,
  });

  const inclineMetrics = computeInclineMetrics(inclineParams);
  const pendulumMetrics = computePendulumMetrics(pendulumParams);
  const projectileMetrics = computeProjectileMetrics(projectileParams);

  const handleArchetypeChange = (next: ArchetypeId) => {
    setArchetype(next);
    setSelectedOption(null);
    setIsPlaying(true);
    setResetToken((n) => n + 1);
  };

  const handleReset = () => {
    setResetToken((n) => n + 1);
    setIsPlaying(true);
  };

  const evaluation = selectedOption
    ? evaluateOfflineCheck(archetype, selectedOption, lang, inclineMetrics, pendulumMetrics, projectileMetrics)
    : null;

  const readouts =
    archetype === 'incline'
      ? [
          { label: 'mg sin θ', value: `${inclineMetrics.parallelN.toFixed(1)} N` },
          { label: 'Normal N', value: `${inclineMetrics.normalN.toFixed(1)} N` },
          { label: 'Friction', value: `${inclineMetrics.frictionN.toFixed(1)} N` },
          { label: 'Acceleration', value: `${inclineMetrics.accelMs2.toFixed(2)} m/s²` },
        ]
      : archetype === 'pendulum'
        ? [
            { label: 'Period T', value: `${pendulumMetrics.periodS.toFixed(2)} s` },
            { label: 'Peak speed', value: `${pendulumMetrics.maxSpeedMs.toFixed(2)} m/s` },
            { label: 'Max tension', value: `${pendulumMetrics.maxTensionN.toFixed(1)} N` },
            { label: 'Drop height', value: `${pendulumMetrics.releaseHeightM.toFixed(2)} m` },
          ]
        : [
            { label: 'Flight time', value: `${projectileMetrics.timeOfFlightS.toFixed(2)} s` },
            { label: 'Max height', value: `${projectileMetrics.maxHeightM.toFixed(1)} m` },
            { label: 'Range R', value: `${projectileMetrics.rangeM.toFixed(1)} m` },
            { label: 'Impact speed', value: `${projectileMetrics.impactSpeedMs.toFixed(1)} m/s` },
          ];

  return (
    <section id="sandbox" className="scroll-mt-20 py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 font-mono text-xs text-ink-muted">{t.sandboxKicker}</p>
            <h2 className="text-3xl font-medium tracking-tight text-ink sm:text-4xl [text-wrap:balance]">
              {t.sandboxTitle}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-soft">{t.sandboxSub}</p>
          </div>
          <p className="font-mono text-xs text-ink-muted tabular-nums">{t.offlineBadge}</p>
        </div>

        {/* Archetype segmented switcher + toolbar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4">
          <div
            className="flex flex-wrap items-center gap-1 rounded-[10px] bg-paper-deep p-1"
            role="tablist"
            aria-label="Physics archetypes"
          >
            {(['incline', 'pendulum', 'projectile'] as ArchetypeId[]).map((id) => {
              const active = archetype === id;
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleArchetypeChange(id)}
                  className={`min-h-10 rounded-md px-4 py-2 text-sm font-medium transition-colors duration-150 ease-out whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper ${
                    active ? 'bg-ink text-paper-card' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {t.archetypes[id].name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSketchMode((v) => !v)}
              aria-pressed={sketchMode}
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors duration-150 ease-out whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper ${
                sketchMode
                  ? 'border-ink bg-ink text-paper-card'
                  : 'border-rule bg-paper-card text-ink-soft hover:border-rule-strong hover:text-ink'
              }`}
            >
              <PenTool className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              {t.sketchModeLabel}
            </button>

            <button
              type="button"
              onClick={() => setShowVectors((v) => !v)}
              aria-pressed={showVectors}
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors duration-150 ease-out whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper ${
                showVectors
                  ? 'border-ink bg-ink text-paper-card'
                  : 'border-rule bg-paper-card text-ink-soft hover:border-rule-strong hover:text-ink'
              }`}
            >
              <ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              {t.vectorsLabel}
            </button>
          </div>
        </div>

        {/* Two-zone sandbox layout */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Stage (~65%) */}
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-xl border border-rule bg-paper-card">
              <MatterCanvas
                archetype={archetype}
                inclineParams={inclineParams}
                pendulumParams={pendulumParams}
                projectileParams={projectileParams}
                isPlaying={isPlaying}
                showVectors={showVectors}
                sketchMode={sketchMode}
                resetToken={resetToken}
              />

              {/* Playback + formula strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-rule bg-paper-card px-4 py-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-paper-card transition-colors duration-150 ease-out hover:bg-ink/90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <Play className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    )}
                    {isPlaying ? t.pauseLabel : t.playLabel}
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-rule bg-paper px-3 py-2 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:border-rule-strong whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    {t.resetLabel}
                  </button>
                </div>

                <p className="font-mono text-xs text-ink-soft tabular-nums">{t.archetypes[archetype].formula}</p>
              </div>

              {/* Tabular live readout strip */}
              <div className="grid grid-cols-2 divide-x divide-y divide-rule border-t border-rule bg-paper sm:grid-cols-4 sm:divide-y-0">
                {readouts.map((r) => (
                  <div key={r.label} className="px-4 py-3">
                    <p className="text-xs text-ink-muted">{r.label}</p>
                    <p className="mt-1 font-mono text-sm font-medium tabular-nums text-ink">{r.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Control & Concept Check Deck (~35%) */}
          <div className="space-y-6 lg:col-span-4">
            {/* Step 02: Verify & Tune */}
            <div className="rounded-xl border border-rule bg-paper-card p-5">
              <div className="mb-4 flex items-baseline justify-between gap-2">
                <h3 className="text-base font-medium text-ink">
                  <span className="mr-2 font-mono text-xs text-ink-muted tabular-nums">02</span>
                  Confirm and tune values
                </h3>
                <span className="text-xs text-ink-muted">{t.archetypes[archetype].paramsLine}</span>
              </div>

              <div className="space-y-4">
                {archetype === 'incline' && (
                  <>
                    <ParamRow
                      id="incline-angle"
                      label="Angle (θ)"
                      value={inclineParams.angleDeg}
                      unit="°"
                      min={10}
                      max={50}
                      step={1}
                      onChange={(angleDeg) => setInclineParams((p) => ({ ...p, angleDeg }))}
                    />
                    <ParamRow
                      id="incline-mass"
                      label="Mass (m)"
                      value={inclineParams.massKg}
                      unit="kg"
                      min={0.5}
                      max={8}
                      step={0.5}
                      onChange={(massKg) => setInclineParams((p) => ({ ...p, massKg }))}
                    />
                    <ParamRow
                      id="incline-mu"
                      label="Kinetic friction (μₖ)"
                      value={inclineParams.muK}
                      unit=""
                      min={0}
                      max={0.8}
                      step={0.05}
                      onChange={(muK) => setInclineParams((p) => ({ ...p, muK }))}
                    />
                  </>
                )}

                {archetype === 'pendulum' && (
                  <>
                    <ParamRow
                      id="pend-length"
                      label="String length (L)"
                      value={pendulumParams.lengthM}
                      unit="m"
                      min={0.8}
                      max={3.0}
                      step={0.1}
                      onChange={(lengthM) => setPendulumParams((p) => ({ ...p, lengthM }))}
                    />
                    <ParamRow
                      id="pend-angle"
                      label="Release angle (θ₀)"
                      value={pendulumParams.angleDeg}
                      unit="°"
                      min={10}
                      max={65}
                      step={1}
                      onChange={(angleDeg) => setPendulumParams((p) => ({ ...p, angleDeg }))}
                    />
                    <ParamRow
                      id="pend-mass"
                      label="Bob mass (m)"
                      value={pendulumParams.massKg}
                      unit="kg"
                      min={0.5}
                      max={5}
                      step={0.5}
                      onChange={(massKg) => setPendulumParams((p) => ({ ...p, massKg }))}
                    />
                  </>
                )}

                {archetype === 'projectile' && (
                  <>
                    <ParamRow
                      id="proj-vel"
                      label="Launch speed (v₀)"
                      value={projectileParams.velocityMs}
                      unit="m/s"
                      min={8}
                      max={28}
                      step={1}
                      onChange={(velocityMs) => setProjectileParams((p) => ({ ...p, velocityMs }))}
                    />
                    <ParamRow
                      id="proj-angle"
                      label="Launch angle (θ)"
                      value={projectileParams.angleDeg}
                      unit="°"
                      min={15}
                      max={75}
                      step={1}
                      onChange={(angleDeg) => setProjectileParams((p) => ({ ...p, angleDeg }))}
                    />
                    <ParamRow
                      id="proj-height"
                      label="Release height (h)"
                      value={projectileParams.heightM}
                      unit="m"
                      min={0}
                      max={12}
                      step={1}
                      onChange={(heightM) => setProjectileParams((p) => ({ ...p, heightM }))}
                    />
                  </>
                )}
              </div>

              <p className="mt-4 border-t border-rule pt-3 text-xs leading-relaxed text-ink-muted">{t.verifyHint}</p>
            </div>

            {/* Step 03: Interactive Teach-Back Preview (Deterministic Offline Check) */}
            <div className="rounded-xl border border-rule bg-paper-card p-5">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h3 className="text-base font-medium text-ink">
                  <span className="mr-2 font-mono text-xs text-ink-muted tabular-nums">03</span>
                  Concept check
                </h3>
                <span className="text-xs text-ink-muted">Teach-back preview</span>
              </div>
              <p className="mb-3 text-sm leading-snug text-ink-soft">{t.archetypes[archetype].checkPrompt}</p>

              <div className="space-y-2">
                {t.archetypes[archetype].options.map((opt) => {
                  const active = selectedOption === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOption(opt.id)}
                      className={`w-full rounded-lg border px-3 py-3 text-left text-xs leading-relaxed transition-colors duration-150 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper ${
                        active
                          ? 'border-ink bg-ink text-paper-card'
                          : 'border-rule bg-paper text-ink hover:border-rule-strong'
                      }`}
                    >
                      {opt.text}
                    </button>
                  );
                })}
              </div>

              {evaluation && (
                <div
                  className={`mt-4 rounded-lg border p-4 text-xs leading-relaxed ${
                    evaluation.verdict === 'demonstrated'
                      ? 'border-vector/40 bg-vector-tint text-ink'
                      : evaluation.verdict === 'partial'
                        ? 'border-copper/40 bg-copper-tint text-ink'
                        : 'border-copper bg-copper-tint text-ink'
                  }`}
                >
                  <div
                    className={`mb-2 flex items-center gap-2 font-medium ${
                      evaluation.verdict === 'demonstrated' ? 'text-vector-dark' : 'text-copper-dark'
                    }`}
                  >
                    {evaluation.verdict === 'demonstrated' && (
                      <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    )}
                    {evaluation.verdict === 'partial' && (
                      <HelpCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    )}
                    {evaluation.verdict === 'misconception' && (
                      <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span>{t.verdictLabels[evaluation.verdict]}</span>
                  </div>
                  <p className="font-medium text-ink">{evaluation.summary}</p>
                  <p className="mt-1 text-ink-soft">{evaluation.correction}</p>
                  <p className="mt-2 border-t border-rule/80 pt-2 font-medium text-ink">{evaluation.nextStep}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
