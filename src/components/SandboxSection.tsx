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
import { CircuitCanvas } from './CircuitCanvas';
import { MatterCanvas } from './MatterCanvas';
import {
  type SandboxArchetypeId,
  type CircuitParams,
  type InclineParams,
  type PendulumParams,
  type ProjectileParams,
  computeCircuitMetrics,
  computeInclineMetrics,
  computePendulumMetrics,
  computeProjectileMetrics,
  evaluateOfflineCheck,
} from '../lib/physics';
import { CIRCUIT_UI_COPY, COPY, PARAM_LOCAL_HINTS, type Lang } from '../lib/i18n';

export interface SandboxSectionProps {
  readonly lang: Lang;
}

interface ParamRowProps {
  readonly id: string;
  readonly label: string;
  readonly symbol?: string;
  readonly localHint?: string;
  readonly value: number;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChange: (next: number) => void;
}

function ParamRow({
  id,
  label,
  symbol,
  localHint,
  value,
  unit,
  min,
  max,
  step,
  onChange,
}: Readonly<ParamRowProps>) {
  const displayTitle = symbol
    ? localHint
      ? `${label} ${symbol}`
      : `${label} (${symbol})`
    : label;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {displayTitle}
          {localHint ? (
            <span className="ml-1 text-[11px] font-normal text-ink-muted">({localHint})</span>
          ) : null}
        </label>
        <div
          onClick={(e) => e.currentTarget.querySelector('input')?.focus()}
          className="inline-flex w-24 cursor-text items-center justify-end gap-1 rounded-xs border border-input-border bg-surface px-2 py-1.5 transition-[border-color,box-shadow] duration-150 ease-out hover:border-hairline-strong focus-within:border-primary focus-within:shadow-soft focus-within:ring-2 focus-within:ring-primary/20"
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
            aria-label={`${displayTitle} numeric value`}
            className="w-full min-w-0 bg-transparent text-right font-mono text-xs tabular-nums text-ink focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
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
  const circuitCopy = CIRCUIT_UI_COPY[lang];
  const paramHints = PARAM_LOCAL_HINTS[lang];

  const [archetype, setArchetype] = useState<SandboxArchetypeId>('incline');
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

  const [circuitParams, setCircuitParams] = useState<CircuitParams>({
    voltageV: 9,
    resistanceOhm: 9,
    switchClosed: true,
  });

  const inclineMetrics = computeInclineMetrics(inclineParams);
  const pendulumMetrics = computePendulumMetrics(pendulumParams);
  const projectileMetrics = computeProjectileMetrics(projectileParams);
  const circuitMetrics = computeCircuitMetrics(circuitParams);

  const handleArchetypeChange = (next: SandboxArchetypeId) => {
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
    ? evaluateOfflineCheck(
        archetype,
        selectedOption,
        lang,
        inclineMetrics,
        pendulumMetrics,
        projectileMetrics,
        circuitMetrics
      )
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
        : archetype === 'projectile'
          ? [
              { label: 'Flight time', value: `${projectileMetrics.timeOfFlightS.toFixed(2)} s` },
              { label: 'Max height', value: `${projectileMetrics.maxHeightM.toFixed(1)} m` },
              { label: 'Range R', value: `${projectileMetrics.rangeM.toFixed(1)} m` },
              { label: 'Impact speed', value: `${projectileMetrics.impactSpeedMs.toFixed(1)} m/s` },
            ]
          : [
              { label: circuitCopy.currentLabel, value: `${(circuitMetrics.currentA ?? 0).toFixed(2)} A` },
              { label: circuitCopy.powerLabel, value: `${(circuitMetrics.powerW ?? 0).toFixed(2)} W` },
              {
                label: circuitCopy.bulbStateLabel,
                value: circuitMetrics.bulbOn ? circuitCopy.bulbOn : circuitCopy.bulbOff,
              },
              {
                label: circuitCopy.switchStateLabel,
                value: circuitParams.switchClosed ? circuitCopy.switchClosed : circuitCopy.switchOpen,
              },
            ];

  return (
    <section id="sandbox" className="scroll-mt-20 bg-transparent py-20 md:py-28">
      <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
        <div className="mb-10">
          <p className="type-eyebrow mb-2 text-primary">{t.sandboxKicker}</p>
          <h2 className="type-heading-1 text-ink">
            {t.sandboxTitle}
          </h2>
          <p className="type-body-md mt-3 text-ink-secondary">{t.sandboxSub}</p>
        </div>

        {/* Archetype segmented switcher + toolbar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 md:flex-nowrap">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-md border border-hairline bg-surface p-1 sm:flex-nowrap"
            role="tablist"
            aria-label="Physics archetypes"
          >
            {(['incline', 'pendulum', 'projectile', 'circuit'] as SandboxArchetypeId[]).map((id) => {
              const active = archetype === id;
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleArchetypeChange(id)}
                  className={`min-h-10 rounded-sm px-4 py-2 text-sm font-medium transition-colors duration-150 ease-out whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'text-ink-secondary hover:bg-canvas-soft hover:text-ink'
                  }`}
                >
                  {t.archetypes[id].name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <button
              type="button"
              onClick={() => setSketchMode((v) => !v)}
              aria-pressed={sketchMode}
              className={`btn-utility min-h-10 gap-2 px-3.5 py-2 text-xs whitespace-nowrap shrink-0 ${
                sketchMode
                  ? 'border-primary bg-primary-tint text-primary hover:border-primary hover:bg-primary-tint'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <PenTool className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              {t.sketchModeLabel}
            </button>

            {archetype !== 'circuit' && (
              <button
                type="button"
                onClick={() => setShowVectors((v) => !v)}
                aria-pressed={showVectors}
                className={`btn-utility min-h-10 gap-2 px-3.5 py-2 text-xs whitespace-nowrap shrink-0 ${
                  showVectors
                    ? 'border-primary bg-primary-tint text-primary hover:border-primary hover:bg-primary-tint'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                {t.vectorsLabel}
              </button>
            )}
          </div>
        </div>

        {/* Two-zone sandbox layout */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Stage (~65%) */}
          <div className="lg:col-span-8 lg:sticky lg:top-20">
            <div className="feature-card-elevated overflow-hidden">
              {archetype === 'circuit' ? (
                <CircuitCanvas
                  voltageV={circuitParams.voltageV}
                  resistanceOhm={circuitParams.resistanceOhm}
                  switchClosed={circuitParams.switchClosed}
                  isPlaying={isPlaying}
                  revealOutcome={true}
                  sketchMode={sketchMode}
                  lang={lang}
                />
              ) : (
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
              )}

              {/* Playback + formula strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline bg-surface px-5 py-3.5 md:flex-nowrap">
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="btn-primary min-h-10 px-4 py-2 text-sm shrink-0"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Play className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    )}
                    {isPlaying ? t.pauseLabel : t.playLabel}
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn-utility min-h-10 gap-2 px-3.5 py-2 text-sm shrink-0"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    {t.resetLabel}
                  </button>
                </div>

                <p className="font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">{t.archetypes[archetype].formula}</p>
              </div>

              {/* Tabular live readout strip */}
              <div className="grid grid-cols-2 divide-x divide-y divide-hairline border-t border-hairline bg-canvas-soft sm:grid-cols-4 sm:divide-y-0">
                {readouts.map((r) => (
                  <div key={r.label} className="px-4 py-3.5">
                    <p className="text-xs font-medium text-ink-muted whitespace-nowrap">{r.label}</p>
                    <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink whitespace-nowrap">{r.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Control & Concept Check Deck (~35%) */}
          <div className="space-y-6 lg:col-span-4">
            {/* Step 02: Verify & Tune */}
            <div className="feature-card p-6">
              <div className="mb-5 space-y-1">
                <h3 className="flex items-center gap-2 text-base font-semibold tracking-[-0.01em] text-ink">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-accent-teal" aria-hidden="true" />
                  <span className="font-mono text-xs font-medium text-ink-muted tabular-nums">02</span>
                  <span>Confirm and tune values</span>
                </h3>
                <p className="text-xs text-ink-muted">{t.archetypes[archetype].paramsLine}</p>
              </div>

              <div className="space-y-4">
                {archetype === 'incline' && (
                  <>
                    <ParamRow
                      id="incline-angle"
                      label="Angle"
                      symbol="θ"
                      localHint={paramHints.angle}
                      value={inclineParams.angleDeg}
                      unit="°"
                      min={10}
                      max={50}
                      step={1}
                      onChange={(angleDeg) => setInclineParams((p) => ({ ...p, angleDeg }))}
                    />
                    <ParamRow
                      id="incline-mass"
                      label="Mass"
                      symbol="m"
                      localHint={paramHints.mass}
                      value={inclineParams.massKg}
                      unit="kg"
                      min={0.5}
                      max={8}
                      step={0.5}
                      onChange={(massKg) => setInclineParams((p) => ({ ...p, massKg }))}
                    />
                    <ParamRow
                      id="incline-mu"
                      label="Kinetic friction"
                      symbol="μₖ"
                      localHint={paramHints.friction}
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
                      label="String length"
                      symbol="L"
                      localHint={paramHints.length}
                      value={pendulumParams.lengthM}
                      unit="m"
                      min={0.8}
                      max={3.0}
                      step={0.1}
                      onChange={(lengthM) => setPendulumParams((p) => ({ ...p, lengthM }))}
                    />
                    <ParamRow
                      id="pend-angle"
                      label="Release angle"
                      symbol="θ₀"
                      localHint={paramHints.angle}
                      value={pendulumParams.angleDeg}
                      unit="°"
                      min={10}
                      max={65}
                      step={1}
                      onChange={(angleDeg) => setPendulumParams((p) => ({ ...p, angleDeg }))}
                    />
                    <ParamRow
                      id="pend-mass"
                      label="Bob mass"
                      symbol="m"
                      localHint={paramHints.mass}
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
                      label="Launch speed"
                      symbol="v₀"
                      localHint={paramHints.speed}
                      value={projectileParams.velocityMs}
                      unit="m/s"
                      min={8}
                      max={28}
                      step={1}
                      onChange={(velocityMs) => setProjectileParams((p) => ({ ...p, velocityMs }))}
                    />
                    <ParamRow
                      id="proj-angle"
                      label="Launch angle"
                      symbol="θ"
                      localHint={paramHints.angle}
                      value={projectileParams.angleDeg}
                      unit="°"
                      min={15}
                      max={75}
                      step={1}
                      onChange={(angleDeg) => setProjectileParams((p) => ({ ...p, angleDeg }))}
                    />
                    <ParamRow
                      id="proj-height"
                      label="Release height"
                      symbol="h"
                      localHint={paramHints.height}
                      value={projectileParams.heightM}
                      unit="m"
                      min={0}
                      max={12}
                      step={1}
                      onChange={(heightM) => setProjectileParams((p) => ({ ...p, heightM }))}
                    />
                  </>
                )}

                {archetype === 'circuit' && (
                  <>
                    <ParamRow
                      id="circuit-voltage"
                      label={circuitCopy.voltageSliderLabel}
                      value={circuitParams.voltageV}
                      unit="V"
                      min={1}
                      max={12}
                      step={0.5}
                      onChange={(voltageV) => setCircuitParams((p) => ({ ...p, voltageV }))}
                    />
                    <ParamRow
                      id="circuit-resistance"
                      label="Total resistance"
                      symbol="R"
                      localHint={paramHints.resistance}
                      value={circuitParams.resistanceOhm}
                      unit="Ω"
                      min={1}
                      max={100}
                      step={1}
                      onChange={(resistanceOhm) => setCircuitParams((p) => ({ ...p, resistanceOhm }))}
                    />
                    <div className="space-y-2 pt-1">
                      <span className="block text-sm font-medium text-ink">
                        {circuitCopy.circuitSwitchLabel}
                      </span>
                      <div
                        className="grid grid-cols-2 gap-1 rounded-md border border-hairline bg-canvas-soft p-1"
                        role="group"
                        aria-label={circuitCopy.circuitSwitchLabel}
                      >
                        <button
                          type="button"
                          onClick={() => setCircuitParams((p) => ({ ...p, switchClosed: false }))}
                          aria-pressed={!circuitParams.switchClosed}
                          className={`min-h-10 rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            !circuitParams.switchClosed
                              ? 'bg-primary text-on-primary'
                              : 'text-ink-secondary hover:bg-surface hover:text-ink'
                          }`}
                        >
                          {circuitCopy.switchOpen}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCircuitParams((p) => ({ ...p, switchClosed: true }))}
                          aria-pressed={circuitParams.switchClosed}
                          className={`min-h-10 rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            circuitParams.switchClosed
                              ? 'bg-primary text-on-primary'
                              : 'text-ink-secondary hover:bg-surface hover:text-ink'
                          }`}
                        >
                          {circuitCopy.switchClosed}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <p className="mt-5 border-t border-hairline pt-3.5 text-xs leading-relaxed text-ink-muted">{t.verifyHint}</p>
            </div>

            {/* Step 03: Interactive Teach-Back Preview (Deterministic Offline Check) */}
            <div className="feature-card p-6">
              <div className="mb-2.5 flex items-baseline justify-between gap-2">
                <h3 className="flex items-center gap-2 text-base font-semibold tracking-[-0.01em] text-ink">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-accent-purple ring-1 ring-accent-purple-deep/30"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs font-medium text-ink-muted tabular-nums">03</span>
                  <span>Concept check</span>
                </h3>
                <span className="text-xs text-ink-muted">Teach-back preview</span>
              </div>
              <p className="mb-3.5 text-sm leading-snug text-ink-secondary">{t.archetypes[archetype].checkPrompt}</p>

              <div className="space-y-2">
                {t.archetypes[archetype].options.map((opt) => {
                  const active = selectedOption === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedOption(opt.id)}
                      className={`w-full rounded-md border px-3.5 py-3 text-left text-xs leading-relaxed transition-colors duration-150 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                        active
                          ? 'border-primary bg-primary-tint font-medium text-ink'
                          : 'border-hairline bg-surface text-ink-secondary hover:border-hairline-strong hover:bg-canvas-soft hover:text-ink'
                      }`}
                    >
                      {opt.text}
                    </button>
                  );
                })}
              </div>

              {evaluation && (
                <div
                  className={`mt-4 rounded-md border p-4 text-xs leading-relaxed ${
                    evaluation.verdict === 'demonstrated'
                      ? 'border-accent-green/35 bg-tint-green text-ink'
                      : 'border-accent-orange/35 bg-tint-orange text-ink'
                  }`}
                >
                  <div
                    className={`mb-2 flex items-center gap-2 font-semibold ${
                      evaluation.verdict === 'demonstrated' ? 'text-ink' : 'text-accent-orange-deep'
                    }`}
                  >
                    {evaluation.verdict === 'demonstrated' && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-accent-green"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    )}
                    {evaluation.verdict === 'partial' && (
                      <HelpCircle
                        className="h-4 w-4 shrink-0 text-accent-orange"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    )}
                    {evaluation.verdict === 'misconception' && (
                      <AlertTriangle
                        className="h-4 w-4 shrink-0 text-accent-orange"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    )}
                    <span>{t.verdictLabels[evaluation.verdict]}</span>
                  </div>
                  <p className="font-medium text-ink">{evaluation.summary}</p>
                  <p className="mt-1 text-ink-secondary">{evaluation.correction}</p>
                  <p className="mt-2.5 border-t border-hairline pt-2 font-medium text-ink">{evaluation.nextStep}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
