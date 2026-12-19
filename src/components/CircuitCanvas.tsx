import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CIRCUIT_UI_COPY, type Lang } from '../lib/i18n';
import { computeCircuitMetrics } from '../lib/physics';

export interface CircuitCanvasProps {
  voltageV: number;
  resistanceOhm: number;
  switchClosed: boolean;
  isPlaying: boolean;
  revealOutcome: boolean;
  sketchMode: boolean;
  lang: Lang;
  topology?: 'series' | 'parallel';
  branchResistancesOhm?: number[];
}

const LOOP_LEFT = 140;
const LOOP_RIGHT = 660;
const LOOP_TOP = 84;
const LOOP_BOTTOM = 336;
const LOOP_WIDTH = LOOP_RIGHT - LOOP_LEFT;
const LOOP_HEIGHT = LOOP_BOTTOM - LOOP_TOP;
const LOOP_PERIMETER = 2 * (LOOP_WIDTH + LOOP_HEIGHT);
const DOT_COUNT = 16;
const DOT_SPACING = LOOP_PERIMETER / DOT_COUNT;
const BASE_SPEED_PX_PER_SEC = 58;

const BATTERY_Y = 210;
const BATTERY_PLUS_Y = 196;
const BATTERY_MINUS_Y = 220;

const RESISTOR_START_X = 334;
const RESISTOR_END_X = 466;

const BULB_CX = LOOP_RIGHT;
const BULB_CY = 210;
const BULB_R = 36;

const SWITCH_LEFT_X = 344;
const SWITCH_RIGHT_X = 456;
const SWITCH_LEN = SWITCH_RIGHT_X - SWITCH_LEFT_X;
const OPEN_ANGLE_RAD = (35 * Math.PI) / 180;
const SWITCH_OPEN_TIP_X = SWITCH_LEFT_X + Math.cos(OPEN_ANGLE_RAD) * SWITCH_LEN;
const SWITCH_OPEN_TIP_Y = LOOP_BOTTOM - Math.sin(OPEN_ANGLE_RAD) * SWITCH_LEN;

// shortcut: renders 2-5 parallel branches with one main switch; needs horizontal scroll/netlist layout for 6+ or mixed circuits
const P_LEFT = 104;
const P_TOP = 82;
const P_BOTTOM = 338;
const P_HEIGHT = P_BOTTOM - P_TOP;

const P_SW_LEFT_X = 148;
const P_SW_RIGHT_X = 224;
const P_SW_LEN = P_SW_RIGHT_X - P_SW_LEFT_X;
const P_SW_OPEN_TIP_X = P_SW_LEFT_X + Math.cos(OPEN_ANGLE_RAD) * P_SW_LEN;
const P_SW_OPEN_TIP_Y = P_BOTTOM - Math.sin(OPEN_ANGLE_RAD) * P_SW_LEN;

const P_RES_TOP = 106;
const P_RES_BOT = 178;
const P_BULB_CY = 256;

const SUBSCRIPTS = ['₁', '₂', '₃', '₄', '₅'];

interface ParallelLayout {
  xs: number[];
  bulbR: number;
  zigAmp: number;
}

const PARALLEL_LAYOUTS: Record<number, ParallelLayout> = {
  2: { xs: [400, 650], bulbR: 26, zigAmp: 13 },
  3: { xs: [320, 520, 720], bulbR: 24, zigAmp: 12 },
  4: { xs: [295, 440, 585, 730], bulbR: 21, zigAmp: 11 },
  5: { xs: [286, 398, 510, 622, 734], bulbR: 19, zigAmp: 10 },
};

interface ParallelDotSegment {
  key: string;
  length: number;
  dotCount: number;
  currentA: number;
  pointAt: (rawDistance: number) => { x: number; y: number };
}

function getParallelLayout(count: number): ParallelLayout {
  return PARALLEL_LAYOUTS[Math.min(5, Math.max(2, count))];
}

function wrapDist(rawDistance: number, len: number): number {
  return ((rawDistance % len) + len) % len;
}

function currentToSpeed(currentA: number): number {
  return currentA > 0 ? BASE_SPEED_PX_PER_SEC * Math.min(6, Math.max(0.15, currentA)) : 0;
}

function buildParallelDotSegments(
  xs: number[],
  totalCurrentA: number,
  branchCurrentsA: number[],
): ParallelDotSegment[] {
  const n = xs.length;
  if (n < 2) return [];

  const segments: ParallelDotSegment[] = [];
  const x0 = xs[0];
  const trunkW = x0 - P_LEFT;
  const trunkLen = 2 * trunkW + P_HEIGHT;
  segments.push({
    key: 'trunk',
    length: trunkLen,
    dotCount: Math.max(6, Math.round(trunkLen / 75)),
    currentA: totalCurrentA,
    pointAt: (rawDistance) => {
      const d = wrapDist(rawDistance, trunkLen);
      if (d < trunkW) {
        return { x: x0 - d, y: P_BOTTOM };
      }
      if (d < trunkW + P_HEIGHT) {
        return { x: P_LEFT, y: P_BOTTOM - (d - trunkW) };
      }
      return { x: P_LEFT + (d - trunkW - P_HEIGHT), y: P_TOP };
    },
  });

  for (let seg = 0; seg < n - 1; seg += 1) {
    const xA = xs[seg];
    const xB = xs[seg + 1];
    const w = xB - xA;
    let remCurrent = 0;
    for (let k = seg + 1; k < n; k += 1) {
      remCurrent += branchCurrentsA[k] ?? 0;
    }
    const railDots = Math.max(2, Math.round(w / 75));
    segments.push({
      key: `rail-top-${seg}`,
      length: w,
      dotCount: railDots,
      currentA: remCurrent,
      pointAt: (rawDistance) => ({ x: xA + wrapDist(rawDistance, w), y: P_TOP }),
    });
    segments.push({
      key: `rail-bot-${seg}`,
      length: w,
      dotCount: railDots,
      currentA: remCurrent,
      pointAt: (rawDistance) => ({ x: xB - wrapDist(rawDistance, w), y: P_BOTTOM }),
    });
  }

  for (let i = 0; i < n; i += 1) {
    const bx = xs[i];
    segments.push({
      key: `branch-${i}`,
      length: P_HEIGHT,
      dotCount: 3,
      currentA: branchCurrentsA[i] ?? 0,
      pointAt: (rawDistance) => ({ x: bx, y: P_TOP + wrapDist(rawDistance, P_HEIGHT) }),
    });
  }

  return segments;
}

function buildVerticalResistorPath(bx: number, zigAmp: number): string {
  return [
    `M ${bx} ${P_RES_TOP}`,
    `L ${bx - zigAmp} ${P_RES_TOP + 6}`,
    `L ${bx + zigAmp} ${P_RES_TOP + 18}`,
    `L ${bx - zigAmp} ${P_RES_TOP + 30}`,
    `L ${bx + zigAmp} ${P_RES_TOP + 42}`,
    `L ${bx - zigAmp} ${P_RES_TOP + 54}`,
    `L ${bx + zigAmp} ${P_RES_TOP + 66}`,
    `L ${bx} ${P_RES_BOT}`,
  ].join(' ');
}

function buildParallelFilamentPath(bx: number, bulbR: number): string {
  const lead = Math.round(bulbR * 0.58);
  const amp = Math.round(bulbR * 0.32);
  return [
    `M ${bx} ${P_BULB_CY - bulbR}`,
    `L ${bx} ${P_BULB_CY - lead}`,
    `L ${bx - amp} ${(P_BULB_CY - lead * 0.6).toFixed(1)}`,
    `L ${bx + amp} ${(P_BULB_CY - lead * 0.2).toFixed(1)}`,
    `L ${bx - amp} ${(P_BULB_CY + lead * 0.2).toFixed(1)}`,
    `L ${bx + amp} ${(P_BULB_CY + lead * 0.6).toFixed(1)}`,
    `L ${bx} ${P_BULB_CY + lead}`,
    `L ${bx} ${P_BULB_CY + bulbR}`,
  ].join(' ');
}

function formatCompact(value: number): string {
  return value.toFixed(value % 1 === 0 ? 0 : 1);
}

function getLoopPoint(rawDistance: number): { x: number; y: number } {
  const d = ((rawDistance % LOOP_PERIMETER) + LOOP_PERIMETER) % LOOP_PERIMETER;
  if (d < LOOP_WIDTH) {
    return { x: LOOP_LEFT + d, y: LOOP_TOP };
  }
  if (d < LOOP_WIDTH + LOOP_HEIGHT) {
    return { x: LOOP_RIGHT, y: LOOP_TOP + (d - LOOP_WIDTH) };
  }
  if (d < 2 * LOOP_WIDTH + LOOP_HEIGHT) {
    return { x: LOOP_RIGHT - (d - LOOP_WIDTH - LOOP_HEIGHT), y: LOOP_BOTTOM };
  }
  return { x: LOOP_LEFT, y: LOOP_BOTTOM - (d - 2 * LOOP_WIDTH - LOOP_HEIGHT) };
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function CircuitCanvas({
  voltageV,
  resistanceOhm,
  switchClosed,
  isPlaying,
  revealOutcome,
  sketchMode,
  lang,
  topology,
  branchResistancesOhm,
}: Readonly<CircuitCanvasProps>) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const glowGradId = `circuit-bulb-glow-${safeId}`;
  const glassGradId = `circuit-bulb-glass-${safeId}`;

  const copy = CIRCUIT_UI_COPY[lang];
  const prefersReducedMotion = usePrefersReducedMotion();
  const isParallel = topology === 'parallel';

  const metrics = useMemo(
    () =>
      computeCircuitMetrics({
        voltageV,
        resistanceOhm,
        branchResistancesOhm,
        switchClosed,
        topology,
      }),
    [voltageV, resistanceOhm, branchResistancesOhm, switchClosed, topology],
  );

  const renderedParallelBranches = useMemo(
    () => (isParallel ? metrics.branches.slice(0, 5) : []),
    [isParallel, metrics.branches],
  );
  const parallelLayout = getParallelLayout(renderedParallelBranches.length || 2);
  const parallelSegments = useMemo(
    () =>
      isParallel
        ? buildParallelDotSegments(
            parallelLayout.xs,
            metrics.currentA,
            renderedParallelBranches.map((b) => b.currentA),
          )
        : [],
    [isParallel, parallelLayout.xs, metrics.currentA, renderedParallelBranches],
  );

  // Before revealOutcome, hide live flow and glow so we never spoil the prediction.
  // Once revealed with switchClosed === true, pausing keeps the bulb glowing and dots frozen in place.
  const showFlow = revealOutcome && switchClosed && metrics.currentA > 0;
  const showGlow = revealOutcome && switchClosed && metrics.bulbOn;
  const shouldAnimate = showFlow && isPlaying && !prefersReducedMotion;

  const phaseRef = useRef(0);
  const dotRefs = useRef<Array<SVGCircleElement | null>>([]);
  const speedRef = useRef(0);
  speedRef.current = BASE_SPEED_PX_PER_SEC * Math.min(6, Math.max(0.15, metrics.currentA));

  const parallelPhasesRef = useRef<Record<string, number>>({});
  const parallelDotRefs = useRef<Record<string, Array<SVGCircleElement | null>>>({});
  const parallelSegmentsRef = useRef<ParallelDotSegment[]>(parallelSegments);
  parallelSegmentsRef.current = parallelSegments;

  useEffect(() => {
    if (!shouldAnimate) {
      return;
    }
    let rafId = 0;
    let lastTime: number | null = null;

    const tick = (now: number) => {
      if (lastTime === null) {
        lastTime = now;
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (isParallel) {
        const phases = parallelPhasesRef.current;
        for (const seg of parallelSegmentsRef.current) {
          const speed = currentToSpeed(seg.currentA);
          const nextPhase = ((phases[seg.key] ?? 0) + speed * dt) % seg.length;
          phases[seg.key] = nextPhase;
          const spacing = seg.length / seg.dotCount;
          const refs = parallelDotRefs.current[seg.key];
          if (!refs) continue;
          for (let i = 0; i < seg.dotCount; i += 1) {
            const el = refs[i];
            if (!el) continue;
            const pt = seg.pointAt(nextPhase + (i + 0.5) * spacing);
            el.setAttribute('cx', pt.x.toFixed(1));
            el.setAttribute('cy', pt.y.toFixed(1));
          }
        }
      } else {
        phaseRef.current = (phaseRef.current + speedRef.current * dt) % LOOP_PERIMETER;
        for (let i = 0; i < DOT_COUNT; i += 1) {
          const el = dotRefs.current[i];
          if (!el) continue;
          const pt = getLoopPoint(phaseRef.current + i * DOT_SPACING);
          el.setAttribute('cx', pt.x.toFixed(1));
          el.setAttribute('cy', pt.y.toFixed(1));
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [shouldAnimate, isParallel]);

  const glowRadius = showGlow ? 46 + metrics.glowLevel * 64 : 0;
  const glowOpacity = showGlow ? 0.3 + metrics.glowLevel * 0.65 : 0;
  const filamentColor = showGlow ? '#c26912' : '#435560';

  const statusTone = !revealOutcome
    ? 'border-copper/35 bg-copper-tint/95 text-copper-dark'
    : !switchClosed
      ? 'border-rule-strong bg-paper-card/95 text-ink-soft'
      : !isPlaying
        ? 'border-copper/40 bg-paper-card/95 text-copper-dark'
        : 'border-vector/40 bg-vector-tint/95 text-vector-dark';

  const statusDotColor = !revealOutcome
    ? '#a05e37'
    : !switchClosed
      ? '#5d6d76'
      : !isPlaying
        ? '#a05e37'
        : '#3c6e52';

  const statusText = !revealOutcome
    ? copy.statusPrePlay
    : !switchClosed
      ? copy.statusSwitchOpen
      : !isPlaying
        ? copy.statusPaused
        : `${copy.statusCurrentFlowing} · ${metrics.currentA.toFixed(2)} A`;

  const resistorPath = [
    `M ${RESISTOR_START_X} ${LOOP_TOP}`,
    `L ${RESISTOR_START_X + 11} ${LOOP_TOP - 18}`,
    `L ${RESISTOR_START_X + 33} ${LOOP_TOP + 18}`,
    `L ${RESISTOR_START_X + 55} ${LOOP_TOP - 18}`,
    `L ${RESISTOR_START_X + 77} ${LOOP_TOP + 18}`,
    `L ${RESISTOR_START_X + 99} ${LOOP_TOP - 18}`,
    `L ${RESISTOR_START_X + 121} ${LOOP_TOP + 18}`,
    `L ${RESISTOR_END_X} ${LOOP_TOP}`,
  ].join(' ');

  const filamentPath = [
    `M ${BULB_CX} ${BULB_CY - BULB_R}`,
    `L ${BULB_CX} ${BULB_CY - 21}`,
    `L ${BULB_CX - 12} ${BULB_CY - 13}`,
    `L ${BULB_CX + 12} ${BULB_CY - 4}`,
    `L ${BULB_CX - 12} ${BULB_CY + 5}`,
    `L ${BULB_CX + 12} ${BULB_CY + 14}`,
    `L ${BULB_CX} ${BULB_CY + 21}`,
    `L ${BULB_CX} ${BULB_CY + BULB_R}`,
  ].join(' ');

  const initialDots = useMemo(() => {
    const base = phaseRef.current;
    return Array.from({ length: DOT_COUNT }, (_, i) => getLoopPoint(base + i * DOT_SPACING));
    // Recompute initial positions whenever dots become visible again so they start cleanly at phaseRef.current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showFlow, isParallel]);

  const initialParallelDots = useMemo(() => {
    const phases = parallelPhasesRef.current;
    return parallelSegments.map((seg) => {
      const base = phases[seg.key] ?? 0;
      const spacing = seg.length / seg.dotCount;
      return {
        key: seg.key,
        active: seg.currentA > 0,
        points: Array.from({ length: seg.dotCount }, (_, i) =>
          seg.pointAt(base + (i + 0.5) * spacing),
        ),
      };
    });
    // Recompute initial positions whenever dots become visible again or branch layout changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showFlow, isParallel, renderedParallelBranches.length]);

  const parallelBranches = renderedParallelBranches.map((b, idx) => {
    const sub = SUBSCRIPTS[idx] ?? String(idx + 1);
    return {
      key: `b${idx + 1}`,
      x: parallelLayout.xs[idx],
      resLabel: `R${sub}`,
      resOhm: b.resistanceOhm,
      branchLabel: copy.branchShortLabel(idx + 1),
      currentLabel: `I${sub} = ${b.currentA.toFixed(2)} A`,
      currentA: b.currentA,
      glowLevel: b.glowLevel,
      glassGradId: `circuit-bulb-glass-${idx + 1}-${safeId}`,
    };
  });

  const isCompactParallel = parallelBranches.length >= 4;
  const lastBranchX = parallelLayout.xs[parallelLayout.xs.length - 1];

  const ariaLabel = isParallel
    ? `${copy.batteryShortLabel} ${formatCompact(voltageV)} V, ${parallelBranches.map((b) => `${b.branchLabel} ${formatCompact(b.resOhm)} Ω`).join(', ')}, ${copy.switchShortLabel} ${switchClosed ? copy.switchClosed : copy.switchOpen}, ${copy.bulbShortLabel} ${showGlow ? copy.bulbOn : copy.bulbOff}`
    : `${copy.batteryShortLabel} ${formatCompact(voltageV)} V, ${copy.resistorShortLabel} ${formatCompact(resistanceOhm)} Ω, ${copy.switchShortLabel} ${switchClosed ? copy.switchClosed : copy.switchOpen}, ${copy.bulbShortLabel} ${showGlow ? copy.bulbOn : copy.bulbOff}`;

  const statusPill = (
    <div
      className={`pointer-events-none inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-medium shadow-xs backdrop-blur-xs ${isParallel ? '' : 'absolute top-3 right-3 z-10'} ${statusTone}`}
      role="status"
      aria-live="polite"
    >
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: statusDotColor }}
        aria-hidden="true"
      />
      <span>{statusText}</span>
    </div>
  );

  return (
    <div className="graph-surface relative w-full overflow-hidden">
      {isParallel ? <div className="flex justify-end px-3 pt-2.5">{statusPill}</div> : statusPill}

      <svg
        viewBox="0 0 800 420"
        className="block h-auto w-full select-none"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffe49e" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#f5b841" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#f5b841" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={glassGradId} cx="42%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#fff8dc" stopOpacity={0.35 + metrics.glowLevel * 0.65} />
            <stop offset="65%" stopColor="#ffe49e" stopOpacity={0.22 + metrics.glowLevel * 0.52} />
            <stop offset="100%" stopColor="#f5b841" stopOpacity={0.14 + metrics.glowLevel * 0.4} />
          </radialGradient>
          {isParallel &&
            parallelBranches.map((branch) => (
              <radialGradient key={branch.glassGradId} id={branch.glassGradId} cx="42%" cy="38%" r="65%">
                <stop offset="0%" stopColor="#fff8dc" stopOpacity={0.35 + branch.glowLevel * 0.65} />
                <stop offset="65%" stopColor="#ffe49e" stopOpacity={0.22 + branch.glowLevel * 0.52} />
                <stop offset="100%" stopColor="#f5b841" stopOpacity={0.14 + branch.glowLevel * 0.4} />
              </radialGradient>
            ))}
        </defs>

        {isParallel ? (
          <>
            {/* Optional notebook drafting sketch overlay for parallel circuit */}
            {sketchMode && (
              <g pointerEvents="none" opacity="0.48">
                <rect
                  x={P_LEFT - 18}
                  y={P_TOP - 16}
                  width={lastBranchX - P_LEFT + 36}
                  height={P_HEIGHT + 32}
                  rx="4"
                  fill="none"
                  stroke="#5d6d76"
                  strokeWidth="1"
                  strokeDasharray="6 6"
                />
                <line x1={P_LEFT} y1={42} x2={P_LEFT} y2={378} stroke="#5d6d76" strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
                {parallelBranches.map((branch) => (
                  <line
                    key={`sketch-v-${branch.key}`}
                    x1={branch.x}
                    y1={42}
                    x2={branch.x}
                    y2={378}
                    stroke="#5d6d76"
                    strokeWidth="0.75"
                    strokeDasharray="3 5"
                    opacity="0.55"
                  />
                ))}
                <line x1={74} y1={P_TOP} x2={Math.min(776, lastBranchX + 34)} y2={P_TOP} stroke="#5d6d76" strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
                <line x1={74} y1={P_BOTTOM} x2={Math.min(776, lastBranchX + 34)} y2={P_BOTTOM} stroke="#5d6d76" strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
                {[
                  [28, 24],
                  [772, 24],
                  [28, 396],
                  [772, 396],
                ].map(([cx, cy]) => (
                  <g key={`${cx}-${cy}`} stroke="#435560" strokeWidth="1">
                    <line x1={cx - 8} y1={cy} x2={cx + 8} y2={cy} />
                    <line x1={cx} y1={cy - 8} x2={cx} y2={cy + 8} />
                    <circle cx={cx} cy={cy} r="3" fill="none" />
                  </g>
                ))}
                <g stroke="#a05e37" strokeWidth="0.9" opacity="0.35">
                  <line x1="78" y1="244" x2="92" y2="230" />
                  <line x1="90" y1="244" x2="104" y2="230" />
                  <line x1="102" y1="244" x2="116" y2="230" />
                  <line x1="114" y1="244" x2="128" y2="230" />
                </g>
              </g>
            )}

            {/* Bulb glow halos behind all parallel bulb envelopes */}
            {parallelBranches.map((branch) => {
              const branchShowGlow = showGlow && branch.glowLevel > 0;
              if (!branchShowGlow) return null;
              return (
                <circle
                  key={`glow-${branch.key}`}
                  cx={branch.x}
                  cy={P_BULB_CY}
                  r={parallelLayout.bulbR + 10 + branch.glowLevel * (parallelLayout.bulbR * 1.5)}
                  fill={`url(#${glowGradId})`}
                  opacity={0.3 + branch.glowLevel * 0.65}
                />
              );
            })}

            {/* Parallel conducting rails and vertical branch wires */}
            <g fill="none" stroke="#172a36" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points={`${P_LEFT},${BATTERY_PLUS_Y} ${P_LEFT},${P_TOP} ${lastBranchX},${P_TOP} ${lastBranchX},${P_RES_TOP}`} />
              <polyline points={`${P_SW_LEFT_X},${P_BOTTOM} ${P_LEFT},${P_BOTTOM} ${P_LEFT},${BATTERY_MINUS_Y}`} />
              <polyline points={`${P_SW_RIGHT_X},${P_BOTTOM} ${lastBranchX},${P_BOTTOM} ${lastBranchX},${P_BULB_CY + parallelLayout.bulbR}`} />
              {parallelBranches.map((branch, idx) => (
                <g key={`wire-${branch.key}`}>
                  {idx < parallelBranches.length - 1 && (
                    <>
                      <line x1={branch.x} y1={P_TOP} x2={branch.x} y2={P_RES_TOP} />
                      <line x1={branch.x} y1={P_BULB_CY + parallelLayout.bulbR} x2={branch.x} y2={P_BOTTOM} />
                    </>
                  )}
                  <line x1={branch.x} y1={P_RES_BOT} x2={branch.x} y2={P_BULB_CY - parallelLayout.bulbR} />
                </g>
              ))}
            </g>

            {/* Subtle active sheen along parallel wire paths when current is flowing */}
            {showFlow && (
              <g fill="none" stroke="#3c6e52" strokeWidth="1.5" strokeOpacity="0.28">
                <polyline points={`${P_LEFT},${BATTERY_PLUS_Y} ${P_LEFT},${P_TOP} ${lastBranchX},${P_TOP} ${lastBranchX},${P_BOTTOM} ${P_LEFT},${P_BOTTOM} ${P_LEFT},${BATTERY_MINUS_Y}`} />
                {parallelBranches.slice(0, -1).map((branch) => (
                  <line key={`sheen-${branch.key}`} x1={branch.x} y1={P_TOP} x2={branch.x} y2={P_BOTTOM} />
                ))}
              </g>
            )}

            {/* Left trunk: Battery (+ long thin plate, - short thick plate) */}
            <g>
              <line
                x1={P_LEFT - 26}
                y1={BATTERY_PLUS_Y}
                x2={P_LEFT + 26}
                y2={BATTERY_PLUS_Y}
                stroke="#172a36"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <line
                x1={P_LEFT - 14}
                y1={BATTERY_MINUS_Y}
                x2={P_LEFT + 14}
                y2={BATTERY_MINUS_Y}
                stroke="#172a36"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <text
                x={P_LEFT + 33}
                y={BATTERY_PLUS_Y + 5}
                fill="#3c6e52"
                fontSize="17"
                fontWeight="700"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                +
              </text>
              <text
                x={P_LEFT + 22}
                y={BATTERY_MINUS_Y + 6}
                fill="#5d6d76"
                fontSize="17"
                fontWeight="700"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                −
              </text>
              <text
                x={68}
                y={BATTERY_Y - 6}
                textAnchor="end"
                fill="#5d6d76"
                fontSize="11"
                fontWeight="500"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                {copy.batteryShortLabel}
              </text>
              <text
                x={68}
                y={BATTERY_Y + 14}
                textAnchor="end"
                fill="#172a36"
                fontSize="14"
                fontWeight="600"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                {formatCompact(voltageV)} V
              </text>
            </g>

            {/* Bottom trunk: Main Hinged Switch */}
            <g>
              {!switchClosed && (
                <path
                  d={`M ${P_SW_RIGHT_X - 8} ${P_BOTTOM - 2} A ${P_SW_LEN} ${P_SW_LEN} 0 0 0 ${P_SW_OPEN_TIP_X.toFixed(1)} ${P_SW_OPEN_TIP_Y.toFixed(1)}`}
                  fill="none"
                  stroke="#5d6d76"
                  strokeWidth="1.25"
                  strokeDasharray="4 4"
                  opacity="0.45"
                />
              )}
              <line
                x1={P_SW_LEFT_X}
                y1={P_BOTTOM}
                x2={switchClosed ? P_SW_RIGHT_X : P_SW_OPEN_TIP_X}
                y2={switchClosed ? P_BOTTOM : P_SW_OPEN_TIP_Y}
                stroke={switchClosed ? '#3c6e52' : '#172a36'}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <circle cx={P_SW_LEFT_X} cy={P_BOTTOM} r="6.5" fill="#fbf8f1" stroke="#172a36" strokeWidth="2.8" />
              <circle cx={P_SW_LEFT_X} cy={P_BOTTOM} r="2" fill="#172a36" />
              <circle cx={P_SW_RIGHT_X} cy={P_BOTTOM} r="6.5" fill="#fbf8f1" stroke="#172a36" strokeWidth="2.8" />
              <text
                x={(P_SW_LEFT_X + P_SW_RIGHT_X) / 2}
                y="374"
                textAnchor="middle"
                fill="#5d6d76"
                fontSize="12"
                fontWeight="500"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                {copy.switchShortLabel}
              </text>
              <text
                x={(P_SW_LEFT_X + P_SW_RIGHT_X) / 2}
                y="394"
                textAnchor="middle"
                fill={switchClosed ? '#3c6e52' : '#a05e37'}
                fontSize="14"
                fontWeight="600"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                {switchClosed ? copy.switchClosed : copy.switchOpen}
              </text>
            </g>

            {/* Parallel vertical branches (2–5 evenly spaced branches) */}
            {parallelBranches.map((branch) => {
              const branchShowGlow = showGlow && branch.glowLevel > 0;
              const branchFilamentColor = branchShowGlow ? '#c26912' : '#435560';
              const branchFilamentPath = buildParallelFilamentPath(branch.x, parallelLayout.bulbR);
              const labelFontSize = isCompactParallel ? 11 : 12;
              const valueFontSize = isCompactParallel ? 11.5 : 13;
              return (
                <g key={branch.key}>
                  {/* Resistor label cleanly above top rail */}
                  <text
                    x={branch.x}
                    y="48"
                    textAnchor="middle"
                    fill="#5d6d76"
                    fontSize={labelFontSize}
                    fontWeight="500"
                    fontFamily='"IBM Plex Mono", ui-monospace, monospace'
                  >
                    {branch.resLabel}
                  </text>
                  <text
                    x={branch.x}
                    y="66"
                    textAnchor="middle"
                    fill="#172a36"
                    fontSize={valueFontSize}
                    fontWeight="600"
                    fontFamily='"IBM Plex Mono", ui-monospace, monospace'
                  >
                    {formatCompact(branch.resOhm)} Ω
                  </text>

                  {/* Vertical zig-zag resistor on upper half */}
                  <path
                    d={buildVerticalResistorPath(branch.x, parallelLayout.zigAmp)}
                    fill="none"
                    stroke="#a05e37"
                    strokeWidth={isCompactParallel ? 2.8 : 3.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Light bulb on lower half */}
                  <circle
                    cx={branch.x}
                    cy={P_BULB_CY}
                    r={parallelLayout.bulbR}
                    fill={branchShowGlow ? `url(#${branch.glassGradId})` : '#fbf8f1'}
                    fillOpacity={branchShowGlow ? 1 : 0.92}
                    stroke={branchShowGlow ? '#a05e37' : '#172a36'}
                    strokeWidth={isCompactParallel ? 2.4 : 2.8}
                  />
                  {branchShowGlow && (
                    <path
                      d={branchFilamentPath}
                      fill="none"
                      stroke="#f5b841"
                      strokeWidth={(isCompactParallel ? 3.2 : 4) + branch.glowLevel * 2.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.45 + branch.glowLevel * 0.4}
                    />
                  )}
                  <path
                    d={branchFilamentPath}
                    fill="none"
                    stroke={branchFilamentColor}
                    strokeWidth={isCompactParallel ? 2 : 2.3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={branch.x}
                    cy={P_BULB_CY - parallelLayout.bulbR}
                    r={isCompactParallel ? 3.2 : 3.8}
                    fill="#fbf8f1"
                    stroke="#172a36"
                    strokeWidth="2"
                  />
                  <circle
                    cx={branch.x}
                    cy={P_BULB_CY + parallelLayout.bulbR}
                    r={isCompactParallel ? 3.2 : 3.8}
                    fill="#fbf8f1"
                    stroke="#172a36"
                    strokeWidth="2"
                  />

                  {/* Branch label, current readout, and On/Off pill below bottom rail */}
                  <text
                    x={branch.x}
                    y="368"
                    textAnchor="middle"
                    fill="#5d6d76"
                    fontSize={labelFontSize}
                    fontWeight="500"
                    fontFamily='"IBM Plex Mono", ui-monospace, monospace'
                  >
                    {branch.branchLabel}
                  </text>
                  <text
                    x={branch.x}
                    y="388"
                    textAnchor="middle"
                    fill={revealOutcome && switchClosed && branch.currentA > 0 ? '#3c6e52' : '#5d6d76'}
                    fontSize={isCompactParallel ? 11 : 12.5}
                    fontWeight={revealOutcome ? 600 : 500}
                    fontFamily='"IBM Plex Mono", ui-monospace, monospace'
                  >
                    {revealOutcome ? branch.currentLabel : copy.bulbOff}
                  </text>
                  {revealOutcome && (
                    <g>
                      <rect
                        x={branch.x - 22}
                        y="397"
                        width="44"
                        height="16"
                        rx="8"
                        fill={branchShowGlow ? '#fff8dc' : '#f3efe6'}
                        stroke={branchShowGlow ? '#a05e37' : '#8c99a0'}
                        strokeWidth="1"
                      />
                      <text
                        x={branch.x}
                        y="408.5"
                        textAnchor="middle"
                        fill={branchShowGlow ? '#a05e37' : '#5d6d76'}
                        fontSize="10"
                        fontWeight="600"
                        fontFamily='"IBM Plex Mono", ui-monospace, monospace'
                      >
                        {branchShowGlow ? copy.bulbOn : copy.bulbOff}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Animated per-segment current dots: trunk (I_total), inter-junction rails (remaining I), and each branch (I_i) */}
            {showFlow && (
              <g pointerEvents="none">
                {initialParallelDots.map(
                  (seg) =>
                    seg.active &&
                    seg.points.map((pt, i) => (
                      <circle
                        key={`${seg.key}-${i}`}
                        ref={(el) => {
                          if (!parallelDotRefs.current[seg.key]) {
                            parallelDotRefs.current[seg.key] = [];
                          }
                          parallelDotRefs.current[seg.key][i] = el;
                        }}
                        cx={pt.x.toFixed(1)}
                        cy={pt.y.toFixed(1)}
                        r={isCompactParallel ? 4 : 4.4}
                        fill="#3c6e52"
                        stroke="#fbf8f1"
                        strokeWidth="1.5"
                      />
                    )),
                )}
              </g>
            )}

            {/* Junction nodes on top and bottom rails for each non-terminal branch */}
            {parallelBranches.slice(0, -1).map((branch) => (
              <g key={`junc-${branch.key}`}>
                <circle cx={branch.x} cy={P_TOP} r="5.5" fill="#172a36" />
                <circle cx={branch.x} cy={P_BOTTOM} r="5.5" fill="#172a36" />
              </g>
            ))}
          </>
        ) : (
          <>

        {/* Optional notebook drafting sketch overlay */}
        {sketchMode && (
          <g pointerEvents="none" opacity="0.48">
            <rect
              x={LOOP_LEFT - 18}
              y={LOOP_TOP - 16}
              width={LOOP_WIDTH + 36}
              height={LOOP_HEIGHT + 32}
              rx="4"
              fill="none"
              stroke="#5d6d76"
              strokeWidth="1"
              strokeDasharray="6 6"
            />
            {/* Construction extension lines */}
            <line x1={LOOP_LEFT} y1={42} x2={LOOP_LEFT} y2={378} stroke="#5d6d76" strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
            <line x1={LOOP_RIGHT} y1={42} x2={LOOP_RIGHT} y2={378} stroke="#5d6d76" strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
            <line x1={82} y1={LOOP_TOP} x2={718} y2={LOOP_TOP} stroke="#5d6d76" strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
            <line x1={82} y1={LOOP_BOTTOM} x2={718} y2={LOOP_BOTTOM} stroke="#5d6d76" strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
            {/* Corner drafting crosshairs */}
            {[
              [42, 34],
              [758, 34],
              [42, 388],
              [758, 388],
            ].map(([cx, cy]) => (
              <g key={`${cx}-${cy}`} stroke="#435560" strokeWidth="1">
                <line x1={cx - 8} y1={cy} x2={cx + 8} y2={cy} />
                <line x1={cx} y1={cy - 8} x2={cx} y2={cy + 8} />
                <circle cx={cx} cy={cy} r="3" fill="none" />
              </g>
            ))}
            {/* Light pencil hatching beside battery */}
            <g stroke="#a05e37" strokeWidth="0.9" opacity="0.35">
              <line x1="114" y1="244" x2="128" y2="230" />
              <line x1="126" y1="244" x2="140" y2="230" />
              <line x1="138" y1="244" x2="152" y2="230" />
              <line x1="150" y1="244" x2="164" y2="230" />
            </g>
          </g>
        )}

        {/* Bulb glow halo behind the bulb envelope */}
        {showGlow && (
          <circle
            cx={BULB_CX}
            cy={BULB_CY}
            r={glowRadius}
            fill={`url(#${glowGradId})`}
            opacity={glowOpacity}
          />
        )}

        {/* Main rectangular conducting loop wires */}
        <g fill="none" stroke="#172a36" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Left top wire: from battery + up to top-left, then right to resistor */}
          <polyline points={`${LOOP_LEFT},${BATTERY_PLUS_Y} ${LOOP_LEFT},${LOOP_TOP} ${RESISTOR_START_X},${LOOP_TOP}`} />
          {/* Top right wire: from resistor to top-right, then down to bulb */}
          <polyline points={`${RESISTOR_END_X},${LOOP_TOP} ${LOOP_RIGHT},${LOOP_TOP} ${BULB_CX},${BULB_CY - BULB_R}`} />
          {/* Right bottom wire: from bulb down to bottom-right, then left to switch right terminal */}
          <polyline points={`${BULB_CX},${BULB_CY + BULB_R} ${LOOP_RIGHT},${LOOP_BOTTOM} ${SWITCH_RIGHT_X},${LOOP_BOTTOM}`} />
          {/* Bottom left wire: from switch left terminal to bottom-left, then up to battery - */}
          <polyline points={`${SWITCH_LEFT_X},${LOOP_BOTTOM} ${LOOP_LEFT},${LOOP_BOTTOM} ${LOOP_LEFT},${BATTERY_MINUS_Y}`} />
        </g>

        {/* Subtle copper sheen inside active wire path when current is flowing */}
        {showFlow && (
          <rect
            x={LOOP_LEFT}
            y={LOOP_TOP}
            width={LOOP_WIDTH}
            height={LOOP_HEIGHT}
            fill="none"
            stroke="#3c6e52"
            strokeWidth="1.5"
            strokeOpacity="0.28"
          />
        )}

        {/* Top component: Zig-zag Resistor */}
        <g>
          <path
            d={resistorPath}
            fill="none"
            stroke="#a05e37"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="400"
            y="34"
            textAnchor="middle"
            fill="#5d6d76"
            fontSize="12"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {copy.resistorShortLabel}
          </text>
          <text
            x="400"
            y="54"
            textAnchor="middle"
            fill="#172a36"
            fontSize="16"
            fontWeight="600"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {formatCompact(resistanceOhm)} Ω
          </text>
        </g>

        {/* Left component: Battery (+ long thin plate, - short thick plate) */}
        <g>
          <line
            x1={LOOP_LEFT - 34}
            y1={BATTERY_PLUS_Y}
            x2={LOOP_LEFT + 34}
            y2={BATTERY_PLUS_Y}
            stroke="#172a36"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1={LOOP_LEFT - 18}
            y1={BATTERY_MINUS_Y}
            x2={LOOP_LEFT + 18}
            y2={BATTERY_MINUS_Y}
            stroke="#172a36"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <text
            x={LOOP_LEFT + 44}
            y={BATTERY_PLUS_Y + 5}
            fill="#3c6e52"
            fontSize="18"
            fontWeight="700"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            +
          </text>
          <text
            x={LOOP_LEFT + 30}
            y={BATTERY_MINUS_Y + 6}
            fill="#5d6d76"
            fontSize="18"
            fontWeight="700"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            −
          </text>
          <text
            x={LOOP_LEFT - 48}
            y={BATTERY_Y - 6}
            textAnchor="end"
            fill="#5d6d76"
            fontSize="12"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {copy.batteryShortLabel}
          </text>
          <text
            x={LOOP_LEFT - 48}
            y={BATTERY_Y + 16}
            textAnchor="end"
            fill="#172a36"
            fontSize="16"
            fontWeight="600"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {formatCompact(voltageV)} V
          </text>
        </g>

        {/* Right component: Light Bulb */}
        <g>
          <circle
            cx={BULB_CX}
            cy={BULB_CY}
            r={BULB_R}
            fill={showGlow ? `url(#${glassGradId})` : '#fbf8f1'}
            fillOpacity={showGlow ? 1 : 0.92}
            stroke={showGlow ? '#a05e37' : '#172a36'}
            strokeWidth="3"
          />
          {showGlow && (
            <path
              d={filamentPath}
              fill="none"
              stroke="#f5b841"
              strokeWidth={5 + metrics.glowLevel * 3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.45 + metrics.glowLevel * 0.4}
            />
          )}
          <path
            d={filamentPath}
            fill="none"
            stroke={filamentColor}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={BULB_CX} cy={BULB_CY - BULB_R} r="4.5" fill="#fbf8f1" stroke="#172a36" strokeWidth="2.4" />
          <circle cx={BULB_CX} cy={BULB_CY + BULB_R} r="4.5" fill="#fbf8f1" stroke="#172a36" strokeWidth="2.4" />
          <text
            x={BULB_CX + BULB_R + 16}
            y={BULB_CY - 6}
            textAnchor="start"
            fill="#5d6d76"
            fontSize="12"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {copy.bulbShortLabel}
          </text>
          <text
            x={BULB_CX + BULB_R + 16}
            y={BULB_CY + 16}
            textAnchor="start"
            fill={showGlow ? '#a05e37' : '#435560'}
            fontSize="15"
            fontWeight="600"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {showGlow ? copy.bulbOn : copy.bulbOff}
          </text>
        </g>

        {/* Bottom component: Hinged Switch */}
        <g>
          {!switchClosed && (
            <path
              d={`M ${SWITCH_RIGHT_X - 8} ${LOOP_BOTTOM - 2} A ${SWITCH_LEN} ${SWITCH_LEN} 0 0 0 ${SWITCH_OPEN_TIP_X.toFixed(1)} ${SWITCH_OPEN_TIP_Y.toFixed(1)}`}
              fill="none"
              stroke="#5d6d76"
              strokeWidth="1.25"
              strokeDasharray="4 4"
              opacity="0.45"
            />
          )}
          <line
            x1={SWITCH_LEFT_X}
            y1={LOOP_BOTTOM}
            x2={switchClosed ? SWITCH_RIGHT_X : SWITCH_OPEN_TIP_X}
            y2={switchClosed ? LOOP_BOTTOM : SWITCH_OPEN_TIP_Y}
            stroke={switchClosed ? '#3c6e52' : '#172a36'}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <circle cx={SWITCH_LEFT_X} cy={LOOP_BOTTOM} r="7" fill="#fbf8f1" stroke="#172a36" strokeWidth="3" />
          <circle cx={SWITCH_LEFT_X} cy={LOOP_BOTTOM} r="2.2" fill="#172a36" />
          <circle cx={SWITCH_RIGHT_X} cy={LOOP_BOTTOM} r="7" fill="#fbf8f1" stroke="#172a36" strokeWidth="3" />
          <text
            x="400"
            y="374"
            textAnchor="middle"
            fill="#5d6d76"
            fontSize="12"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {copy.switchShortLabel}
          </text>
          <text
            x="400"
            y="396"
            textAnchor="middle"
            fill={switchClosed ? '#3c6e52' : '#a05e37'}
            fontSize="15"
            fontWeight="600"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {switchClosed ? copy.switchClosed : copy.switchOpen}
          </text>
        </g>

        {/* Evenly spaced conserved current dots (hidden when !revealOutcome or !switchClosed) */}
        {showFlow && (
          <g pointerEvents="none">
            {initialDots.map((pt, i) => (
              <circle
                key={i}
                ref={(el) => {
                  dotRefs.current[i] = el;
                }}
                cx={pt.x.toFixed(1)}
                cy={pt.y.toFixed(1)}
                r="4.5"
                fill="#3c6e52"
                stroke="#fbf8f1"
                strokeWidth="1.6"
              />
            ))}
          </g>
        )}
          </>
        )}
      </svg>
    </div>
  );
}
