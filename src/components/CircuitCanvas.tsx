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
}: Readonly<CircuitCanvasProps>) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const glowGradId = `circuit-bulb-glow-${safeId}`;
  const glassGradId = `circuit-bulb-glass-${safeId}`;

  const copy = CIRCUIT_UI_COPY[lang];
  const prefersReducedMotion = usePrefersReducedMotion();

  const metrics = useMemo(
    () => computeCircuitMetrics({ voltageV, resistanceOhm, switchClosed }),
    [voltageV, resistanceOhm, switchClosed],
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

      phaseRef.current = (phaseRef.current + speedRef.current * dt) % LOOP_PERIMETER;
      for (let i = 0; i < DOT_COUNT; i += 1) {
        const el = dotRefs.current[i];
        if (!el) continue;
        const pt = getLoopPoint(phaseRef.current + i * DOT_SPACING);
        el.setAttribute('cx', pt.x.toFixed(1));
        el.setAttribute('cy', pt.y.toFixed(1));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [shouldAnimate]);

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
  }, [showFlow]);

  const ariaLabel = `${copy.batteryShortLabel} ${formatCompact(voltageV)} V, ${copy.resistorShortLabel} ${formatCompact(resistanceOhm)} Ω, ${copy.switchShortLabel} ${switchClosed ? copy.switchClosed : copy.switchOpen}, ${copy.bulbShortLabel} ${showGlow ? copy.bulbOn : copy.bulbOff}`;

  return (
    <div className="graph-surface relative w-full overflow-hidden">
      <div
        className={`pointer-events-none absolute top-3 right-3 z-10 inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-medium shadow-xs backdrop-blur-xs ${statusTone}`}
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
        </defs>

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
      </svg>
    </div>
  );
}
