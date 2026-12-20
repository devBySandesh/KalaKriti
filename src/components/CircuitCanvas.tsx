import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CIRCUIT_UI_COPY, type Lang } from '../lib/i18n';
import {
  EASE_PAGE_SETTLE,
  SPRING_SWITCH,
  useAnimatedNumber,
  useMotionCapabilities,
} from '../lib/motion';
import { computeCircuitMetrics } from '../lib/physics';
import type { ParallelBranchKind } from '../types/kalakriti';

export interface CircuitCanvasProps {
  voltageV: number;
  resistanceOhm: number;
  switchClosed: boolean;
  isPlaying: boolean;
  revealOutcome: boolean;
  sketchMode: boolean;
  lang: Lang;
  topology?: 'series' | 'parallel';
  branchResistancesOhm?: Array<number | null>;
  branchKinds?: ParallelBranchKind[];
  compact?: boolean;
}

const WIRE_INK = '#191919';
const TEXT_MUTED = '#615d59';
const FLOW_BLUE = '#0075de';
const QUALITATIVE_FLOW_AMBER = '#a05e37';
const UNKNOWN_TEXT_COLOR = '#864d2b';
const STATUS_GREEN = '#1aae39';
const RESISTOR_ORANGE = '#dd5b00';
const ORANGE_DEEP = '#793400';
const BULB_OFF_FILL = '#ffffff';
const SURFACE_SOFT = '#f6f5f4';
const BORDER_STRONG = '#d4d1cc';

const LOOP_LEFT = 140;
const LOOP_RIGHT = 660;
const LOOP_TOP = 84;
const LOOP_BOTTOM = 336;
const LOOP_WIDTH = LOOP_RIGHT - LOOP_LEFT;
const LOOP_HEIGHT = LOOP_BOTTOM - LOOP_TOP;
const LOOP_PERIMETER = 2 * (LOOP_WIDTH + LOOP_HEIGHT);
const DOT_COUNT = 16;
const DOT_SPACING = LOOP_PERIMETER / DOT_COUNT;
const DOT_TRAIL_LAG_PX = 10;
const BASE_SPEED_PX_PER_SEC = 58;
const SERIES_GLOW_BASE_R = 110;
const SPARK_PULSE_DELAY_MS = 60;
const SPARK_PULSE_DURATION_MS = 650;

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
const P_BULB_ONLY_CY = 210;
const P_RES_ONLY_TOP = 160;
const P_RES_ONLY_BOT = 260;

const QUALITATIVE_BRANCH_SPEED = BASE_SPEED_PX_PER_SEC * 0.75;
const QUALITATIVE_TRUNK_SPEED = BASE_SPEED_PX_PER_SEC * 0.85;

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
  active: boolean;
  qualitative: boolean;
  speedPxPerSec: number;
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
  branchCurrentsA: Array<number | null>,
  voltageV: number,
): ParallelDotSegment[] {
  const n = xs.length;
  if (n < 2) return [];

  const segments: ParallelDotSegment[] = [];
  const x0 = xs[0];
  const trunkW = x0 - P_LEFT;
  const trunkLen = 2 * trunkW + P_HEIGHT;
  const trunkHasUnknown = branchCurrentsA.some((c) => c === null);
  const trunkKnownSum = trunkHasUnknown
    ? 0
    : branchCurrentsA.reduce<number>((sum, c) => sum + (c ?? 0), 0);

  segments.push({
    key: 'trunk',
    length: trunkLen,
    dotCount: Math.max(6, Math.round(trunkLen / 75)),
    active: trunkHasUnknown ? voltageV > 0 : trunkKnownSum > 0,
    qualitative: trunkHasUnknown,
    speedPxPerSec: trunkHasUnknown
      ? voltageV > 0
        ? QUALITATIVE_TRUNK_SPEED
        : 0
      : currentToSpeed(trunkKnownSum),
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
    let downstreamHasUnknown = false;
    let remCurrent = 0;
    for (let k = seg + 1; k < n; k += 1) {
      const c = k < branchCurrentsA.length ? branchCurrentsA[k] : 0;
      if (c === null) {
        downstreamHasUnknown = true;
      } else {
        remCurrent += c;
      }
    }
    const railDots = Math.max(2, Math.round(w / 75));
    const railActive = downstreamHasUnknown ? voltageV > 0 : remCurrent > 0;
    const railSpeed = downstreamHasUnknown
      ? voltageV > 0
        ? QUALITATIVE_TRUNK_SPEED
        : 0
      : currentToSpeed(remCurrent);

    segments.push({
      key: `rail-top-${seg}`,
      length: w,
      dotCount: railDots,
      active: railActive,
      qualitative: downstreamHasUnknown,
      speedPxPerSec: railSpeed,
      pointAt: (rawDistance) => ({ x: xA + wrapDist(rawDistance, w), y: P_TOP }),
    });
    segments.push({
      key: `rail-bot-${seg}`,
      length: w,
      dotCount: railDots,
      active: railActive,
      qualitative: downstreamHasUnknown,
      speedPxPerSec: railSpeed,
      pointAt: (rawDistance) => ({ x: xB - wrapDist(rawDistance, w), y: P_BOTTOM }),
    });
  }

  for (let i = 0; i < n; i += 1) {
    const bx = xs[i];
    const branchCurrent = i < branchCurrentsA.length ? branchCurrentsA[i] : 0;
    const isUnknown = branchCurrent === null;
    segments.push({
      key: `branch-${i}`,
      length: P_HEIGHT,
      dotCount: 3,
      active: isUnknown ? voltageV > 0 : branchCurrent > 0,
      qualitative: isUnknown,
      speedPxPerSec: isUnknown
        ? voltageV > 0
          ? QUALITATIVE_BRANCH_SPEED
          : 0
        : currentToSpeed(branchCurrent),
      pointAt: (rawDistance) => ({ x: bx, y: P_TOP + wrapDist(rawDistance, P_HEIGHT) }),
    });
  }

  return segments;
}

function buildVerticalResistorPath(bx: number, topY: number, botY: number, zigAmp: number): string {
  const h = botY - topY;
  const yAt = (twelfths: number) => Number((topY + (h * twelfths) / 12).toFixed(1));
  return [
    `M ${bx} ${topY}`,
    `L ${bx - zigAmp} ${yAt(1)}`,
    `L ${bx + zigAmp} ${yAt(3)}`,
    `L ${bx - zigAmp} ${yAt(5)}`,
    `L ${bx + zigAmp} ${yAt(7)}`,
    `L ${bx - zigAmp} ${yAt(9)}`,
    `L ${bx + zigAmp} ${yAt(11)}`,
    `L ${bx} ${botY}`,
  ].join(' ');
}

function buildParallelFilamentPath(bx: number, bulbCy: number, bulbR: number): string {
  const lead = Math.round(bulbR * 0.58);
  const amp = Math.round(bulbR * 0.32);
  return [
    `M ${bx} ${bulbCy - bulbR}`,
    `L ${bx} ${bulbCy - lead}`,
    `L ${bx - amp} ${(bulbCy - lead * 0.6).toFixed(1)}`,
    `L ${bx + amp} ${(bulbCy - lead * 0.2).toFixed(1)}`,
    `L ${bx - amp} ${(bulbCy + lead * 0.2).toFixed(1)}`,
    `L ${bx + amp} ${(bulbCy + lead * 0.6).toFixed(1)}`,
    `L ${bx} ${bulbCy + lead}`,
    `L ${bx} ${bulbCy + bulbR}`,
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

function getParallelOuterLoopPoint(rawDistance: number, lastBranchX: number): { x: number; y: number } {
  const w = Math.max(1, lastBranchX - P_LEFT);
  const h = P_HEIGHT;
  const perimeter = 2 * (w + h);
  const d = wrapDist(rawDistance, perimeter);
  if (d < w) {
    return { x: P_LEFT + d, y: P_TOP };
  }
  if (d < w + h) {
    return { x: lastBranchX, y: P_TOP + (d - w) };
  }
  if (d < 2 * w + h) {
    return { x: lastBranchX - (d - w - h), y: P_BOTTOM };
  }
  return { x: P_LEFT, y: P_BOTTOM - (d - 2 * w - h) };
}

function AnimatedSvgNumber({
  value,
  decimals = 2,
  suffix = '',
  fallback = '',
  disabled = false,
}: Readonly<{
  value: number | null;
  decimals?: number;
  suffix?: string;
  fallback?: string;
  disabled?: boolean;
}>) {
  const tweened = useAnimatedNumber(value, { duration: 0.38, disabled });
  if (value === null || tweened === null || !Number.isFinite(tweened)) {
    return <>{fallback}</>;
  }
  return (
    <>
      {tweened.toFixed(decimals)}
      {suffix}
    </>
  );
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
  branchKinds,
  compact = false,
}: Readonly<CircuitCanvasProps>) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const glowGradId = `circuit-bulb-glow-${safeId}`;
  const glassGradId = `circuit-bulb-glass-${safeId}`;
  const dotGlowGradId = `circuit-dot-glow-${safeId}`;
  const dotGlowAmberGradId = `circuit-dot-glow-amber-${safeId}`;
  const sparkGradId = `circuit-spark-glow-${safeId}`;

  const copy = CIRCUIT_UI_COPY[lang];
  const { prefersReducedMotion, isPageVisible } = useMotionCapabilities();
  const isParallel = topology === 'parallel';

  const metrics = useMemo(
    () =>
      computeCircuitMetrics({
        voltageV,
        resistanceOhm,
        branchResistancesOhm,
        branchKinds,
        switchClosed,
        topology,
      }),
    [voltageV, resistanceOhm, branchResistancesOhm, branchKinds, switchClosed, topology],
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
            renderedParallelBranches.map((b) => b.currentA),
            voltageV,
          )
        : [],
    [isParallel, parallelLayout.xs, renderedParallelBranches, voltageV],
  );
  const parallelSegmentVisualKey = parallelSegments
    .map((seg) => `${seg.key}:${seg.active ? 1 : 0}:${seg.qualitative ? 1 : 0}`)
    .join('|');

  const seriesCurrentA = metrics.currentA ?? 0;

  // Before revealOutcome, hide live flow and glow so we never spoil the prediction.
  // Once revealed with switchClosed === true, pausing keeps the bulb glowing and dots frozen in place.
  const hasAnyFlow =
    revealOutcome && switchClosed && (metrics.currentA === null ? voltageV > 0 : metrics.currentA > 0);
  const showFlow = isParallel ? hasAnyFlow : revealOutcome && switchClosed && seriesCurrentA > 0;
  const showGlow = revealOutcome && switchClosed && metrics.bulbOn;
  const shouldAnimate = showFlow && isPlaying && !prefersReducedMotion && isPageVisible;

  const phaseRef = useRef(0);
  const dotRefs = useRef<Array<SVGCircleElement | null>>([]);
  const trailDotRefs = useRef<Array<SVGCircleElement | null>>([]);
  const speedRef = useRef(0);
  speedRef.current = BASE_SPEED_PX_PER_SEC * Math.min(6, Math.max(0.15, seriesCurrentA));

  const parallelPhasesRef = useRef<Record<string, number>>({});
  const parallelDotRefs = useRef<Record<string, Array<SVGCircleElement | null>>>({});
  const parallelTrailDotRefs = useRef<Record<string, Array<SVGCircleElement | null>>>({});
  const parallelSegmentsRef = useRef<ParallelDotSegment[]>(parallelSegments);
  parallelSegmentsRef.current = parallelSegments;

  const prevSwitchClosedRef = useRef(switchClosed);
  const [sparkRunId, setSparkRunId] = useState(0);
  const [sparkActive, setSparkActive] = useState(false);
  const pulseBeadRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const wasClosed = prevSwitchClosedRef.current;
    prevSwitchClosedRef.current = switchClosed;

    if (!switchClosed || !revealOutcome || prefersReducedMotion || !isPageVisible) {
      setSparkActive(false);
      return;
    }

    if (!wasClosed && switchClosed) {
      setSparkRunId((id) => id + 1);
      setSparkActive(true);
    }
  }, [switchClosed, revealOutcome, prefersReducedMotion, isPageVisible]);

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
          if (!seg.active || seg.speedPxPerSec <= 0) continue;
          const nextPhase = ((phases[seg.key] ?? 0) + seg.speedPxPerSec * dt) % seg.length;
          phases[seg.key] = nextPhase;
          const spacing = seg.length / seg.dotCount;
          const refs = parallelDotRefs.current[seg.key];
          const trailRefs = parallelTrailDotRefs.current[seg.key];
          if (!refs) continue;
          for (let i = 0; i < seg.dotCount; i += 1) {
            const el = refs[i];
            if (!el) continue;
            const headDist = wrapDist(nextPhase + (i + 0.5) * spacing, seg.length);
            const pt = seg.pointAt(headDist);
            el.setAttribute('cx', pt.x.toFixed(1));
            el.setAttribute('cy', pt.y.toFixed(1));
            const trailEl = trailRefs?.[i];
            if (trailEl) {
              const trailPt = seg.pointAt(Math.max(0, headDist - DOT_TRAIL_LAG_PX));
              trailEl.setAttribute('cx', trailPt.x.toFixed(1));
              trailEl.setAttribute('cy', trailPt.y.toFixed(1));
            }
          }
        }
      } else {
        phaseRef.current = (phaseRef.current + speedRef.current * dt) % LOOP_PERIMETER;
        for (let i = 0; i < DOT_COUNT; i += 1) {
          const el = dotRefs.current[i];
          if (!el) continue;
          const headDist = phaseRef.current + i * DOT_SPACING;
          const pt = getLoopPoint(headDist);
          el.setAttribute('cx', pt.x.toFixed(1));
          el.setAttribute('cy', pt.y.toFixed(1));
          const trailEl = trailDotRefs.current[i];
          if (trailEl) {
            const trailPt = getLoopPoint(headDist - DOT_TRAIL_LAG_PX);
            trailEl.setAttribute('cx', trailPt.x.toFixed(1));
            trailEl.setAttribute('cy', trailPt.y.toFixed(1));
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [shouldAnimate, isParallel]);

  const bloomTransition = prefersReducedMotion
    ? 'none'
    : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)';
  const filamentGlowTransition = prefersReducedMotion
    ? 'none'
    : 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)';
  const seriesGlowScale = showGlow ? (46 + metrics.glowLevel * 64) / SERIES_GLOW_BASE_R : 0.3;
  const seriesGlowOpacity = showGlow ? 0.3 + metrics.glowLevel * 0.65 : 0;
  const filamentColor = showGlow ? RESISTOR_ORANGE : TEXT_MUTED;

  const statusTone = !revealOutcome
    ? 'border-accent-orange/35 bg-tint-orange/95 text-accent-orange-deep'
    : !switchClosed
      ? 'border-hairline-strong bg-surface/95 text-ink-secondary'
      : !isPlaying
        ? 'border-accent-orange/35 bg-surface/95 text-accent-orange-deep'
        : 'border-accent-green/35 bg-tint-green/95 text-ink';

  const statusDotColor = !revealOutcome
    ? RESISTOR_ORANGE
    : !switchClosed
      ? TEXT_MUTED
      : !isPlaying
        ? RESISTOR_ORANGE
        : STATUS_GREEN;

  const statusContent = !revealOutcome ? (
    copy.statusPrePlay
  ) : !switchClosed ? (
    copy.statusSwitchOpen
  ) : !isPlaying ? (
    copy.statusPaused
  ) : metrics.currentA !== null ? (
    <>
      {copy.statusCurrentFlowing} ·{' '}
      <AnimatedSvgNumber
        value={metrics.currentA}
        decimals={2}
        suffix=" A"
        fallback={copy.unknownValue}
        disabled={prefersReducedMotion}
      />
    </>
  ) : (
    copy.statusFlowingUnknownTotals
  );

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
    return Array.from({ length: DOT_COUNT }, (_, i) => {
      const headDist = base + i * DOT_SPACING;
      return {
        head: getLoopPoint(headDist),
        trail: getLoopPoint(headDist - DOT_TRAIL_LAG_PX),
      };
    });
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
        active: seg.active,
        qualitative: seg.qualitative,
        points: Array.from({ length: seg.dotCount }, (_, i) => {
          const headDist = wrapDist(base + (i + 0.5) * spacing, seg.length);
          return {
            head: seg.pointAt(headDist),
            trail: seg.pointAt(Math.max(0, headDist - DOT_TRAIL_LAG_PX)),
          };
        }),
      };
    });
    // Recompute initial positions whenever dots become visible again, branch layout changes, or segment known/unknown state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAnyFlow, isParallel, renderedParallelBranches.length, parallelSegmentVisualKey]);

  const parallelBranches = renderedParallelBranches.map((b, idx) => {
    const sub = SUBSCRIPTS[idx] ?? String(idx + 1);
    const bulbCy = b.kind === 'bulb_only' ? P_BULB_ONLY_CY : P_BULB_CY;
    return {
      key: `b${idx + 1}`,
      sub,
      x: parallelLayout.xs[idx],
      resLabel: `R${sub}`,
      resOhm: b.resistanceOhm,
      kind: b.kind,
      bulbCy,
      branchLabel: copy.branchShortLabel(idx + 1),
      currentA: b.currentA,
      bulbOn: b.bulbOn,
      glowLevel: b.glowLevel,
      glassGradId: `circuit-bulb-glass-${idx + 1}-${safeId}`,
    };
  });

  const isCompactParallel = parallelBranches.length >= 4;
  const lastBranchX = parallelLayout.xs[parallelLayout.xs.length - 1];

  useEffect(() => {
    if (!sparkActive || sparkRunId === 0 || !switchClosed || !revealOutcome || prefersReducedMotion || !isPageVisible) {
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const parallelW = Math.max(1, lastBranchX - P_LEFT);
    const parallelPerimeter = 2 * (parallelW + P_HEIGHT);
    const parallelStartDist = parallelW + P_HEIGHT + (lastBranchX - P_SW_RIGHT_X);
    const seriesStartDist = LOOP_WIDTH + LOOP_HEIGHT + (LOOP_RIGHT - SWITCH_RIGHT_X);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const beadEl = pulseBeadRef.current;

      if (elapsed < SPARK_PULSE_DELAY_MS) {
        if (beadEl) {
          beadEl.style.opacity = '0';
        }
        rafId = window.requestAnimationFrame(step);
        return;
      }

      const t = Math.min(1, (elapsed - SPARK_PULSE_DELAY_MS) / SPARK_PULSE_DURATION_MS);
      const eased = 1 - Math.pow(1 - t, 2.2);
      const pt = isParallel
        ? getParallelOuterLoopPoint(parallelStartDist + eased * parallelPerimeter, lastBranchX)
        : getLoopPoint(seriesStartDist + eased * LOOP_PERIMETER);

      const opacity =
        t < 0.08
          ? t / 0.08
          : t > 0.72
            ? Math.max(0, (1 - t) / 0.28)
            : 1;

      if (beadEl) {
        beadEl.style.transform = `translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
        beadEl.style.opacity = opacity.toFixed(3);
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        if (beadEl) {
          beadEl.style.opacity = '0';
        }
        setSparkActive(false);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [sparkActive, sparkRunId, isParallel, lastBranchX, switchClosed, revealOutcome, prefersReducedMotion, isPageVisible]);

  const ariaLabel = isParallel
    ? `${copy.batteryShortLabel} ${formatCompact(voltageV)} V, ${parallelBranches
        .map((b) =>
          b.resOhm === null
            ? `${b.branchLabel} ${copy.unknownValue}`
            : `${b.branchLabel} ${formatCompact(b.resOhm)} Ω`,
        )
        .join(', ')}, ${copy.switchShortLabel} ${switchClosed ? copy.switchClosed : copy.switchOpen}, ${copy.bulbShortLabel} ${showGlow ? copy.bulbOn : copy.bulbOff}`
    : `${copy.batteryShortLabel} ${formatCompact(voltageV)} V, ${copy.resistorShortLabel} ${formatCompact(resistanceOhm)} Ω, ${copy.switchShortLabel} ${switchClosed ? copy.switchClosed : copy.switchOpen}, ${copy.bulbShortLabel} ${showGlow ? copy.bulbOn : copy.bulbOff}`;

  const statusPill = (
    <div
      className={`pointer-events-none inline-flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-full border px-3 py-1 font-mono text-[13px] font-medium tabular-nums shadow-soft backdrop-blur-xs ${isParallel ? '' : 'absolute top-3 right-3 z-10'} ${statusTone}`}
      role="status"
      aria-live="polite"
    >
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: statusDotColor }}
        aria-hidden="true"
      />
      <span>{statusContent}</span>
    </div>
  );

  return (
    <div className="stage-surface relative w-full overflow-hidden">
      {isParallel ? <div className="flex justify-end px-3 pt-2.5">{statusPill}</div> : statusPill}

      <svg
        viewBox="0 0 800 420"
        className={`block h-auto w-full select-none ${compact ? 'max-h-[300px]' : ''}`}
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff0b8" stopOpacity="0.96" />
            <stop offset="44%" stopColor="#f5b841" stopOpacity="0.6" />
            <stop offset="74%" stopColor="#e89c17" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#e89c17" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={dotGlowGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#62aef0" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#0075de" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#0075de" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={dotGlowAmberGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e89c17" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#a05e37" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#a05e37" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={sparkGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="35%" stopColor="#ffe082" stopOpacity="0.92" />
            <stop offset="68%" stopColor="#e89c17" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#0075de" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={glassGradId} cx="42%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#fff9e6" stopOpacity={0.35 + metrics.glowLevel * 0.65} />
            <stop offset="65%" stopColor="#ffe8a3" stopOpacity={0.22 + metrics.glowLevel * 0.52} />
            <stop offset="100%" stopColor="#f5b841" stopOpacity={0.14 + metrics.glowLevel * 0.4} />
          </radialGradient>
          {isParallel &&
            parallelBranches.map((branch) =>
              branch.kind === 'resistor' ? null : (
                <radialGradient key={branch.glassGradId} id={branch.glassGradId} cx="42%" cy="38%" r="65%">
                  <stop offset="0%" stopColor="#fff9e6" stopOpacity={0.35 + branch.glowLevel * 0.65} />
                  <stop offset="65%" stopColor="#ffe8a3" stopOpacity={0.22 + branch.glowLevel * 0.52} />
                  <stop offset="100%" stopColor="#f5b841" stopOpacity={0.14 + branch.glowLevel * 0.4} />
                </radialGradient>
              ),
            )}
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
                  stroke={TEXT_MUTED}
                  strokeWidth="1"
                  strokeDasharray="6 6"
                />
                <line x1={P_LEFT} y1={42} x2={P_LEFT} y2={378} stroke={TEXT_MUTED} strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
                {parallelBranches.map((branch) => (
                  <line
                    key={`sketch-v-${branch.key}`}
                    x1={branch.x}
                    y1={42}
                    x2={branch.x}
                    y2={378}
                    stroke={TEXT_MUTED}
                    strokeWidth="0.75"
                    strokeDasharray="3 5"
                    opacity="0.55"
                  />
                ))}
                <line x1={74} y1={P_TOP} x2={Math.min(776, lastBranchX + 34)} y2={P_TOP} stroke={TEXT_MUTED} strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
                <line x1={74} y1={P_BOTTOM} x2={Math.min(776, lastBranchX + 34)} y2={P_BOTTOM} stroke={TEXT_MUTED} strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
                {[
                  [28, 24],
                  [772, 24],
                  [28, 396],
                  [772, 396],
                ].map(([cx, cy]) => (
                  <g key={`${cx}-${cy}`} stroke={TEXT_MUTED} strokeWidth="1">
                    <line x1={cx - 8} y1={cy} x2={cx + 8} y2={cy} />
                    <line x1={cx} y1={cy - 8} x2={cx} y2={cy + 8} />
                    <circle cx={cx} cy={cy} r="3" fill="none" />
                  </g>
                ))}
                <g stroke={RESISTOR_ORANGE} strokeWidth="0.9" opacity="0.32">
                  <line x1="78" y1="244" x2="92" y2="230" />
                  <line x1="90" y1="244" x2="104" y2="230" />
                  <line x1="102" y1="244" x2="116" y2="230" />
                  <line x1="114" y1="244" x2="128" y2="230" />
                </g>
              </g>
            )}

            {/* Bulb glow halos behind all parallel bulb envelopes (always mounted for smooth radial bloom) */}
            {parallelBranches.map((branch) => {
              if (branch.kind === 'resistor') return null;
              const branchShowGlow = revealOutcome && switchClosed && branch.bulbOn;
              const maxBranchGlowR = parallelLayout.bulbR + 10 + parallelLayout.bulbR * 1.5;
              const branchGlowScale = branchShowGlow
                ? (parallelLayout.bulbR + 10 + branch.glowLevel * (parallelLayout.bulbR * 1.5)) / maxBranchGlowR
                : 0.28;
              const branchGlowOpacity = branchShowGlow ? 0.3 + branch.glowLevel * 0.65 : 0;
              return (
                <circle
                  key={`glow-${branch.key}`}
                  cx={branch.x}
                  cy={branch.bulbCy}
                  r={maxBranchGlowR}
                  fill={`url(#${glowGradId})`}
                  pointerEvents="none"
                  style={{
                    transformBox: 'fill-box',
                    transformOrigin: 'center',
                    transform: `scale(${branchGlowScale.toFixed(3)})`,
                    opacity: branchGlowOpacity,
                    transition: bloomTransition,
                  }}
                />
              );
            })}

            {/* Parallel conducting rails and vertical branch wires */}
            <g fill="none" stroke={WIRE_INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points={`${P_LEFT},${BATTERY_PLUS_Y} ${P_LEFT},${P_TOP} ${lastBranchX},${P_TOP}`} />
              <polyline points={`${P_SW_LEFT_X},${P_BOTTOM} ${P_LEFT},${P_BOTTOM} ${P_LEFT},${BATTERY_MINUS_Y}`} />
              <polyline points={`${P_SW_RIGHT_X},${P_BOTTOM} ${lastBranchX},${P_BOTTOM}`} />
              {parallelBranches.map((branch) => {
                if (branch.kind === 'bulb_only') {
                  return (
                    <g key={`wire-${branch.key}`}>
                      <line x1={branch.x} y1={P_TOP} x2={branch.x} y2={branch.bulbCy - parallelLayout.bulbR} />
                      <line x1={branch.x} y1={branch.bulbCy + parallelLayout.bulbR} x2={branch.x} y2={P_BOTTOM} />
                    </g>
                  );
                }
                if (branch.kind === 'resistor') {
                  return (
                    <g key={`wire-${branch.key}`}>
                      <line x1={branch.x} y1={P_TOP} x2={branch.x} y2={P_RES_ONLY_TOP} />
                      <line x1={branch.x} y1={P_RES_ONLY_BOT} x2={branch.x} y2={P_BOTTOM} />
                    </g>
                  );
                }
                return (
                  <g key={`wire-${branch.key}`}>
                    <line x1={branch.x} y1={P_TOP} x2={branch.x} y2={P_RES_TOP} />
                    <line x1={branch.x} y1={P_RES_BOT} x2={branch.x} y2={P_BULB_CY - parallelLayout.bulbR} />
                    <line x1={branch.x} y1={P_BULB_CY + parallelLayout.bulbR} x2={branch.x} y2={P_BOTTOM} />
                  </g>
                );
              })}
            </g>

            {/* Subtle active sheen along parallel wire paths when current is flowing */}
            {hasAnyFlow && (
              <g fill="none" stroke={FLOW_BLUE} strokeWidth="1.6" strokeOpacity="0.34">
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
                stroke={WIRE_INK}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <line
                x1={P_LEFT - 14}
                y1={BATTERY_MINUS_Y}
                x2={P_LEFT + 14}
                y2={BATTERY_MINUS_Y}
                stroke={WIRE_INK}
                strokeWidth="6"
                strokeLinecap="round"
              />
              <text
                x={P_LEFT + 33}
                y={BATTERY_PLUS_Y + 5}
                fill={FLOW_BLUE}
                fontSize="17"
                fontWeight="700"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                +
              </text>
              <text
                x={P_LEFT + 22}
                y={BATTERY_MINUS_Y + 6}
                fill={TEXT_MUTED}
                fontSize="17"
                fontWeight="700"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                −
              </text>
              <text
                x={72}
                y={BATTERY_Y - 7}
                textAnchor="end"
                fill={TEXT_MUTED}
                fontSize={isCompactParallel ? 12 : 13.5}
                fontWeight="500"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                {copy.batteryShortLabel}
              </text>
              <text
                x={72}
                y={BATTERY_Y + 15}
                textAnchor="end"
                fill={WIRE_INK}
                fontSize={isCompactParallel ? 12.5 : 14.5}
                fontWeight="600"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                {formatCompact(voltageV)} V
              </text>
            </g>

            {/* Bottom trunk: Main Hinged Switch (mechanical 3D spring lever + contact spark) */}
            <g>
              <path
                d={`M ${P_SW_RIGHT_X - 8} ${P_BOTTOM - 2} A ${P_SW_LEN} ${P_SW_LEN} 0 0 0 ${P_SW_OPEN_TIP_X.toFixed(1)} ${P_SW_OPEN_TIP_Y.toFixed(1)}`}
                fill="none"
                stroke={TEXT_MUTED}
                strokeWidth="1.25"
                strokeDasharray="4 4"
                style={{
                  opacity: switchClosed ? 0 : 0.45,
                  transition: filamentGlowTransition,
                }}
              />
              <g transform={`translate(${P_SW_LEFT_X}, ${P_BOTTOM})`}>
                <motion.g
                  initial={false}
                  animate={{
                    rotate: switchClosed ? 0 : -35,
                    scaleY: switchClosed ? 1 : 0.94,
                  }}
                  transition={prefersReducedMotion ? { duration: 0 } : SPRING_SWITCH}
                  style={{
                    originX: '0px',
                    originY: '0px',
                    transformBox: 'view-box',
                  }}
                >
                  <line
                    x1={0}
                    y1={2}
                    x2={P_SW_LEN}
                    y2={2}
                    stroke="rgba(20, 33, 61, 0.16)"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                  <line
                    x1={0}
                    y1={0}
                    x2={P_SW_LEN}
                    y2={0}
                    stroke={switchClosed ? STATUS_GREEN : WIRE_INK}
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={P_SW_LEN * 0.72}
                    cy={0}
                    r="2.8"
                    fill={switchClosed ? STATUS_GREEN : WIRE_INK}
                  />
                </motion.g>
              </g>
              <circle cx={P_SW_LEFT_X} cy={P_BOTTOM} r="6.5" fill={BULB_OFF_FILL} stroke={WIRE_INK} strokeWidth="2.8" />
              <circle cx={P_SW_LEFT_X} cy={P_BOTTOM} r="2" fill={WIRE_INK} />
              <circle cx={P_SW_RIGHT_X} cy={P_BOTTOM} r="6.5" fill={BULB_OFF_FILL} stroke={WIRE_INK} strokeWidth="2.8" />
              {sparkActive && (
                <g
                  key={`p-spark-${sparkRunId}`}
                  transform={`translate(${P_SW_RIGHT_X}, ${P_BOTTOM})`}
                  pointerEvents="none"
                >
                  <motion.circle
                    cx={0}
                    cy={0}
                    r={11}
                    fill={`url(#${sparkGradId})`}
                    initial={{ scale: 0.25, opacity: 0 }}
                    animate={{ scale: [0.25, 1.5, 0.4], opacity: [0, 1, 0] }}
                    transition={{ duration: 0.34, delay: 0.06, ease: EASE_PAGE_SETTLE }}
                    style={{ originX: '0px', originY: '0px', transformBox: 'view-box' }}
                  />
                  <motion.g
                    initial={{ scale: 0.3, opacity: 0 }}
                    animate={{ scale: [0.3, 1.3], opacity: [0, 0.95, 0] }}
                    transition={{ duration: 0.32, delay: 0.06, ease: EASE_PAGE_SETTLE }}
                    style={{ originX: '0px', originY: '0px', transformBox: 'view-box' }}
                  >
                    <line x1="-10" y1="-8" x2="-4" y2="-3" stroke="#e89c17" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="10" y1="-8" x2="4" y2="-3" stroke="#62aef0" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="0" y1="-13" x2="0" y2="-6" stroke="#ffe082" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="9" y1="7" x2="4" y2="3" stroke="#e89c17" strokeWidth="1.5" strokeLinecap="round" />
                  </motion.g>
                </g>
              )}
              <text
                x={(P_SW_LEFT_X + P_SW_RIGHT_X) / 2}
                y="372"
                textAnchor="middle"
                fill={TEXT_MUTED}
                fontSize={isCompactParallel ? 12 : 13.5}
                fontWeight="500"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                {copy.switchShortLabel}
              </text>
              <text
                x={(P_SW_LEFT_X + P_SW_RIGHT_X) / 2}
                y="394"
                textAnchor="middle"
                fill={switchClosed ? STATUS_GREEN : RESISTOR_ORANGE}
                fontSize={isCompactParallel ? 12.5 : 14.5}
                fontWeight="600"
                fontFamily='"IBM Plex Mono", ui-monospace, monospace'
              >
                {switchClosed ? copy.switchClosed : copy.switchOpen}
              </text>
            </g>

            {/* Parallel vertical branches (2–5 evenly spaced branches) */}
            {parallelBranches.map((branch) => {
              const hasBulb = branch.kind !== 'resistor';
              const hasResistor = branch.kind !== 'bulb_only';
              const branchShowGlow = hasBulb && revealOutcome && switchClosed && branch.bulbOn;
              const branchFilamentColor = branchShowGlow ? RESISTOR_ORANGE : TEXT_MUTED;
              const branchFilamentPath = hasBulb
                ? buildParallelFilamentPath(branch.x, branch.bulbCy, parallelLayout.bulbR)
                : '';
              const resistorPathForBranch =
                branch.kind === 'resistor'
                  ? buildVerticalResistorPath(branch.x, P_RES_ONLY_TOP, P_RES_ONLY_BOT, parallelLayout.zigAmp)
                  : buildVerticalResistorPath(branch.x, P_RES_TOP, P_RES_BOT, parallelLayout.zigAmp);
              const labelFontSize = isCompactParallel ? 12 : 13.5;
              const valueFontSize = isCompactParallel ? 12.5 : 14.5;
              const currentTextColor =
                revealOutcome && switchClosed
                  ? branch.currentA === null
                    ? voltageV > 0
                      ? UNKNOWN_TEXT_COLOR
                      : TEXT_MUTED
                    : branch.currentA > 0
                      ? FLOW_BLUE
                      : TEXT_MUTED
                  : TEXT_MUTED;
              return (
                <g key={branch.key}>
                  {/* Branch resistance label cleanly above top rail */}
                  <text
                    x={branch.x}
                    y="46"
                    textAnchor="middle"
                    fill={TEXT_MUTED}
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
                    fill={branch.resOhm === null ? UNKNOWN_TEXT_COLOR : WIRE_INK}
                    fontSize={valueFontSize}
                    fontWeight="600"
                    fontFamily='"IBM Plex Mono", ui-monospace, monospace'
                  >
                    {branch.resOhm === null ? copy.unknownValue : `${formatCompact(branch.resOhm)} Ω`}
                  </text>

                  {/* Vertical zig-zag resistor (omitted for bulb_only branches) */}
                  {hasResistor && (
                    <path
                      d={resistorPathForBranch}
                      fill="none"
                      stroke={RESISTOR_ORANGE}
                      strokeWidth={isCompactParallel ? 2.8 : 3.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Light bulb (centered for bulb_only, lower half for resistor_and_bulb, omitted for resistor) */}
                  {hasBulb && (
                    <>
                      <circle
                        cx={branch.x}
                        cy={branch.bulbCy}
                        r={parallelLayout.bulbR}
                        fill={branchShowGlow ? `url(#${branch.glassGradId})` : BULB_OFF_FILL}
                        fillOpacity={branchShowGlow ? 1 : 0.96}
                        stroke={branchShowGlow ? RESISTOR_ORANGE : WIRE_INK}
                        strokeWidth={isCompactParallel ? 2.4 : 2.8}
                      />
                      <path
                        d={branchFilamentPath}
                        fill="none"
                        stroke="#f5b841"
                        strokeWidth={(isCompactParallel ? 3.2 : 4) + branch.glowLevel * 2.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{
                          opacity: branchShowGlow ? 0.45 + branch.glowLevel * 0.4 : 0,
                          transition: filamentGlowTransition,
                        }}
                      />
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
                        cy={branch.bulbCy - parallelLayout.bulbR}
                        r={isCompactParallel ? 3.2 : 3.8}
                        fill={BULB_OFF_FILL}
                        stroke={WIRE_INK}
                        strokeWidth="2"
                      />
                      <circle
                        cx={branch.x}
                        cy={branch.bulbCy + parallelLayout.bulbR}
                        r={isCompactParallel ? 3.2 : 3.8}
                        fill={BULB_OFF_FILL}
                        stroke={WIRE_INK}
                        strokeWidth="2"
                      />
                    </>
                  )}

                  {/* Branch label, current readout, and On/Off pill (bulb branches only) below bottom rail */}
                  <text
                    x={branch.x}
                    y="366"
                    textAnchor="middle"
                    fill={TEXT_MUTED}
                    fontSize={labelFontSize}
                    fontWeight="500"
                    fontFamily='"IBM Plex Mono", ui-monospace, monospace'
                  >
                    {branch.branchLabel}
                  </text>
                  {(revealOutcome || hasBulb) && (
                    <text
                      x={branch.x}
                      y="386"
                      textAnchor="middle"
                      fill={currentTextColor}
                      fontSize={valueFontSize}
                      fontWeight={revealOutcome ? 600 : 500}
                      fontFamily='"IBM Plex Mono", ui-monospace, monospace'
                    >
                      {revealOutcome ? (
                        branch.currentA === null ? (
                          `I${branch.sub} = ${copy.unknownValue}`
                        ) : (
                          <>
                            I{branch.sub} ={' '}
                            <AnimatedSvgNumber
                              value={branch.currentA}
                              decimals={2}
                              suffix=" A"
                              fallback={copy.unknownValue}
                              disabled={prefersReducedMotion}
                            />
                          </>
                        )
                      ) : (
                        copy.bulbOff
                      )}
                    </text>
                  )}
                  {revealOutcome && hasBulb && (
                    <g>
                      <rect
                        x={branch.x - 26}
                        y="396"
                        width="52"
                        height="19"
                        rx="9.5"
                        fill={branchShowGlow ? '#fff4ec' : SURFACE_SOFT}
                        stroke={branchShowGlow ? RESISTOR_ORANGE : BORDER_STRONG}
                        strokeWidth="1"
                      />
                      <text
                        x={branch.x}
                        y="409.5"
                        textAnchor="middle"
                        fill={branchShowGlow ? ORANGE_DEEP : TEXT_MUTED}
                        fontSize="12"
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

            {/* Animated per-segment current dots with soft radial afterglow trails */}
            {hasAnyFlow && (
              <g pointerEvents="none">
                <g>
                  {initialParallelDots.map(
                    (seg) =>
                      seg.active &&
                      seg.points.map((pt, i) => (
                        <circle
                          key={`${seg.key}-trail-${i}`}
                          ref={(el) => {
                            if (!parallelTrailDotRefs.current[seg.key]) {
                              parallelTrailDotRefs.current[seg.key] = [];
                            }
                            parallelTrailDotRefs.current[seg.key][i] = el;
                          }}
                          cx={pt.trail.x.toFixed(1)}
                          cy={pt.trail.y.toFixed(1)}
                          r={isCompactParallel ? 7 : 7.8}
                          fill={`url(#${seg.qualitative ? dotGlowAmberGradId : dotGlowGradId})`}
                          opacity="0.36"
                        />
                      )),
                  )}
                </g>
                <g>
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
                          cx={pt.head.x.toFixed(1)}
                          cy={pt.head.y.toFixed(1)}
                          r={isCompactParallel ? 4 : 4.4}
                          fill={seg.qualitative ? QUALITATIVE_FLOW_AMBER : FLOW_BLUE}
                          stroke={BULB_OFF_FILL}
                          strokeWidth="1.5"
                        />
                      )),
                  )}
                </g>
              </g>
            )}

            {/* Single glowing light bead surging around conducting loop on switch close */}
            {sparkActive && (
              <g
                ref={pulseBeadRef}
                pointerEvents="none"
                style={{
                  transform: `translate(${P_SW_RIGHT_X}px, ${P_BOTTOM}px)`,
                  opacity: 0,
                }}
              >
                <circle cx="0" cy="0" r="13" fill={`url(#${sparkGradId})`} opacity="0.88" />
                <circle cx="0" cy="0" r="4.5" fill="#ffffff" stroke="#e89c17" strokeWidth="1.5" />
              </g>
            )}

            {/* Junction nodes on top and bottom rails for each non-terminal branch */}
            {parallelBranches.slice(0, -1).map((branch) => (
              <g key={`junc-${branch.key}`}>
                <circle cx={branch.x} cy={P_TOP} r="5.5" fill={WIRE_INK} />
                <circle cx={branch.x} cy={P_BOTTOM} r="5.5" fill={WIRE_INK} />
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
              stroke={TEXT_MUTED}
              strokeWidth="1"
              strokeDasharray="6 6"
            />
            {/* Construction extension lines */}
            <line x1={LOOP_LEFT} y1={42} x2={LOOP_LEFT} y2={378} stroke={TEXT_MUTED} strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
            <line x1={LOOP_RIGHT} y1={42} x2={LOOP_RIGHT} y2={378} stroke={TEXT_MUTED} strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
            <line x1={82} y1={LOOP_TOP} x2={718} y2={LOOP_TOP} stroke={TEXT_MUTED} strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
            <line x1={82} y1={LOOP_BOTTOM} x2={718} y2={LOOP_BOTTOM} stroke={TEXT_MUTED} strokeWidth="0.75" strokeDasharray="3 5" opacity="0.55" />
            {/* Corner drafting crosshairs */}
            {[
              [42, 34],
              [758, 34],
              [42, 388],
              [758, 388],
            ].map(([cx, cy]) => (
              <g key={`${cx}-${cy}`} stroke={TEXT_MUTED} strokeWidth="1">
                <line x1={cx - 8} y1={cy} x2={cx + 8} y2={cy} />
                <line x1={cx} y1={cy - 8} x2={cx} y2={cy + 8} />
                <circle cx={cx} cy={cy} r="3" fill="none" />
              </g>
            ))}
            {/* Light pencil hatching beside battery */}
            <g stroke={RESISTOR_ORANGE} strokeWidth="0.9" opacity="0.32">
              <line x1="114" y1="244" x2="128" y2="230" />
              <line x1="126" y1="244" x2="140" y2="230" />
              <line x1="138" y1="244" x2="152" y2="230" />
              <line x1="150" y1="244" x2="164" y2="230" />
            </g>
          </g>
        )}

        {/* Bulb glow halo behind the bulb envelope (always mounted for smooth radial bloom) */}
        <circle
          cx={BULB_CX}
          cy={BULB_CY}
          r={SERIES_GLOW_BASE_R}
          fill={`url(#${glowGradId})`}
          pointerEvents="none"
          style={{
            transformBox: 'fill-box',
            transformOrigin: 'center',
            transform: `scale(${seriesGlowScale.toFixed(3)})`,
            opacity: seriesGlowOpacity,
            transition: bloomTransition,
          }}
        />

        {/* Main rectangular conducting loop wires */}
        <g fill="none" stroke={WIRE_INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Left top wire: from battery + up to top-left, then right to resistor */}
          <polyline points={`${LOOP_LEFT},${BATTERY_PLUS_Y} ${LOOP_LEFT},${LOOP_TOP} ${RESISTOR_START_X},${LOOP_TOP}`} />
          {/* Top right wire: from resistor to top-right, then down to bulb */}
          <polyline points={`${RESISTOR_END_X},${LOOP_TOP} ${LOOP_RIGHT},${LOOP_TOP} ${BULB_CX},${BULB_CY - BULB_R}`} />
          {/* Right bottom wire: from bulb down to bottom-right, then left to switch right terminal */}
          <polyline points={`${BULB_CX},${BULB_CY + BULB_R} ${LOOP_RIGHT},${LOOP_BOTTOM} ${SWITCH_RIGHT_X},${LOOP_BOTTOM}`} />
          {/* Bottom left wire: from switch left terminal to bottom-left, then up to battery - */}
          <polyline points={`${SWITCH_LEFT_X},${LOOP_BOTTOM} ${LOOP_LEFT},${LOOP_BOTTOM} ${LOOP_LEFT},${BATTERY_MINUS_Y}`} />
        </g>

        {/* Subtle active flow sheen inside conducting loop when current is flowing */}
        {showFlow && (
          <rect
            x={LOOP_LEFT}
            y={LOOP_TOP}
            width={LOOP_WIDTH}
            height={LOOP_HEIGHT}
            fill="none"
            stroke={FLOW_BLUE}
            strokeWidth="1.6"
            strokeOpacity="0.34"
          />
        )}

        {/* Top component: Zig-zag Resistor */}
        <g>
          <path
            d={resistorPath}
            fill="none"
            stroke={RESISTOR_ORANGE}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="400"
            y="32"
            textAnchor="middle"
            fill={TEXT_MUTED}
            fontSize="13.5"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {copy.resistorShortLabel}
          </text>
          <text
            x="400"
            y="54"
            textAnchor="middle"
            fill={WIRE_INK}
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
            stroke={WIRE_INK}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1={LOOP_LEFT - 18}
            y1={BATTERY_MINUS_Y}
            x2={LOOP_LEFT + 18}
            y2={BATTERY_MINUS_Y}
            stroke={WIRE_INK}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <text
            x={LOOP_LEFT + 44}
            y={BATTERY_PLUS_Y + 5}
            fill={FLOW_BLUE}
            fontSize="18"
            fontWeight="700"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            +
          </text>
          <text
            x={LOOP_LEFT + 30}
            y={BATTERY_MINUS_Y + 6}
            fill={TEXT_MUTED}
            fontSize="18"
            fontWeight="700"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            −
          </text>
          <text
            x={LOOP_LEFT - 48}
            y={BATTERY_Y - 7}
            textAnchor="end"
            fill={TEXT_MUTED}
            fontSize="13.5"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {copy.batteryShortLabel}
          </text>
          <text
            x={LOOP_LEFT - 48}
            y={BATTERY_Y + 16}
            textAnchor="end"
            fill={WIRE_INK}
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
            fill={showGlow ? `url(#${glassGradId})` : BULB_OFF_FILL}
            fillOpacity={showGlow ? 1 : 0.96}
            stroke={showGlow ? RESISTOR_ORANGE : WIRE_INK}
            strokeWidth="3"
          />
          <path
            d={filamentPath}
            fill="none"
            stroke="#f5b841"
            strokeWidth={5 + metrics.glowLevel * 3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              opacity: showGlow ? 0.45 + metrics.glowLevel * 0.4 : 0,
              transition: filamentGlowTransition,
            }}
          />
          <path
            d={filamentPath}
            fill="none"
            stroke={filamentColor}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={BULB_CX} cy={BULB_CY - BULB_R} r="4.5" fill={BULB_OFF_FILL} stroke={WIRE_INK} strokeWidth="2.4" />
          <circle cx={BULB_CX} cy={BULB_CY + BULB_R} r="4.5" fill={BULB_OFF_FILL} stroke={WIRE_INK} strokeWidth="2.4" />
          <text
            x={BULB_CX + BULB_R + 16}
            y={BULB_CY - 7}
            textAnchor="start"
            fill={TEXT_MUTED}
            fontSize="13.5"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {copy.bulbShortLabel}
          </text>
          <text
            x={BULB_CX + BULB_R + 16}
            y={BULB_CY + 16}
            textAnchor="start"
            fill={showGlow ? RESISTOR_ORANGE : TEXT_MUTED}
            fontSize="16"
            fontWeight="600"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {showGlow ? copy.bulbOn : copy.bulbOff}
          </text>
        </g>

        {/* Bottom component: Hinged Switch (mechanical 3D spring lever + contact spark) */}
        <g>
          <path
            d={`M ${SWITCH_RIGHT_X - 8} ${LOOP_BOTTOM - 2} A ${SWITCH_LEN} ${SWITCH_LEN} 0 0 0 ${SWITCH_OPEN_TIP_X.toFixed(1)} ${SWITCH_OPEN_TIP_Y.toFixed(1)}`}
            fill="none"
            stroke={TEXT_MUTED}
            strokeWidth="1.25"
            strokeDasharray="4 4"
            style={{
              opacity: switchClosed ? 0 : 0.45,
              transition: filamentGlowTransition,
            }}
          />
          <g transform={`translate(${SWITCH_LEFT_X}, ${LOOP_BOTTOM})`}>
            <motion.g
              initial={false}
              animate={{
                rotate: switchClosed ? 0 : -35,
                scaleY: switchClosed ? 1 : 0.94,
              }}
              transition={prefersReducedMotion ? { duration: 0 } : SPRING_SWITCH}
              style={{
                originX: '0px',
                originY: '0px',
                transformBox: 'view-box',
              }}
            >
              <line
                x1={0}
                y1={2.2}
                x2={SWITCH_LEN}
                y2={2.2}
                stroke="rgba(20, 33, 61, 0.16)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <line
                x1={0}
                y1={0}
                x2={SWITCH_LEN}
                y2={0}
                stroke={switchClosed ? STATUS_GREEN : WIRE_INK}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <circle
                cx={SWITCH_LEN * 0.72}
                cy={0}
                r="3.2"
                fill={switchClosed ? STATUS_GREEN : WIRE_INK}
              />
            </motion.g>
          </g>
          <circle cx={SWITCH_LEFT_X} cy={LOOP_BOTTOM} r="7" fill={BULB_OFF_FILL} stroke={WIRE_INK} strokeWidth="3" />
          <circle cx={SWITCH_LEFT_X} cy={LOOP_BOTTOM} r="2.2" fill={WIRE_INK} />
          <circle cx={SWITCH_RIGHT_X} cy={LOOP_BOTTOM} r="7" fill={BULB_OFF_FILL} stroke={WIRE_INK} strokeWidth="3" />
          {sparkActive && (
            <g
              key={`s-spark-${sparkRunId}`}
              transform={`translate(${SWITCH_RIGHT_X}, ${LOOP_BOTTOM})`}
              pointerEvents="none"
            >
              <motion.circle
                cx={0}
                cy={0}
                r={12}
                fill={`url(#${sparkGradId})`}
                initial={{ scale: 0.25, opacity: 0 }}
                animate={{ scale: [0.25, 1.55, 0.4], opacity: [0, 1, 0] }}
                transition={{ duration: 0.34, delay: 0.06, ease: EASE_PAGE_SETTLE }}
                style={{ originX: '0px', originY: '0px', transformBox: 'view-box' }}
              />
              <motion.g
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: [0.3, 1.35], opacity: [0, 0.95, 0] }}
                transition={{ duration: 0.32, delay: 0.06, ease: EASE_PAGE_SETTLE }}
                style={{ originX: '0px', originY: '0px', transformBox: 'view-box' }}
              >
                <line x1="-11" y1="-9" x2="-4.5" y2="-3.5" stroke="#e89c17" strokeWidth="1.9" strokeLinecap="round" />
                <line x1="11" y1="-9" x2="4.5" y2="-3.5" stroke="#62aef0" strokeWidth="1.9" strokeLinecap="round" />
                <line x1="0" y1="-14" x2="0" y2="-6.5" stroke="#ffe082" strokeWidth="1.9" strokeLinecap="round" />
                <line x1="10" y1="8" x2="4.5" y2="3.5" stroke="#e89c17" strokeWidth="1.6" strokeLinecap="round" />
              </motion.g>
            </g>
          )}
          <text
            x="400"
            y="373"
            textAnchor="middle"
            fill={TEXT_MUTED}
            fontSize="13.5"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {copy.switchShortLabel}
          </text>
          <text
            x="400"
            y="396"
            textAnchor="middle"
            fill={switchClosed ? STATUS_GREEN : RESISTOR_ORANGE}
            fontSize="16"
            fontWeight="600"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            {switchClosed ? copy.switchClosed : copy.switchOpen}
          </text>
        </g>

        {/* Evenly spaced conserved current dots with soft radial glow trails */}
        {showFlow && (
          <g pointerEvents="none">
            <g>
              {initialDots.map((pt, i) => (
                <circle
                  key={`trail-${i}`}
                  ref={(el) => {
                    trailDotRefs.current[i] = el;
                  }}
                  cx={pt.trail.x.toFixed(1)}
                  cy={pt.trail.y.toFixed(1)}
                  r="8.2"
                  fill={`url(#${dotGlowGradId})`}
                  opacity="0.36"
                />
              ))}
            </g>
            <g>
              {initialDots.map((pt, i) => (
                <circle
                  key={i}
                  ref={(el) => {
                    dotRefs.current[i] = el;
                  }}
                  cx={pt.head.x.toFixed(1)}
                  cy={pt.head.y.toFixed(1)}
                  r="4.5"
                  fill={FLOW_BLUE}
                  stroke={BULB_OFF_FILL}
                  strokeWidth="1.6"
                />
              ))}
            </g>
          </g>
        )}

        {/* Single glowing light bead surging around conducting loop on switch close */}
        {sparkActive && (
          <g
            ref={pulseBeadRef}
            pointerEvents="none"
            style={{
              transform: `translate(${SWITCH_RIGHT_X}px, ${LOOP_BOTTOM}px)`,
              opacity: 0,
            }}
          >
            <circle cx="0" cy="0" r="14" fill={`url(#${sparkGradId})`} opacity="0.88" />
            <circle cx="0" cy="0" r="4.8" fill="#ffffff" stroke="#e89c17" strokeWidth="1.6" />
          </g>
        )}
          </>
        )}
      </svg>
    </div>
  );
}
