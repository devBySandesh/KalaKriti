import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  useRef,
  useState,
} from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  Play,
  Pause,
  RotateCcw,
  PenTool,
  ArrowUpRight,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import { CircuitCanvas } from './CircuitCanvas';
import { MatterCanvas } from './MatterCanvas';
import {
  AnimatedNumber,
  InkCheckmark,
  MagneticButton,
  TactileSlider,
  TiltCard,
} from './motion/MotionPrimitives';
import {
  EASE_GRAVITY,
  EASE_PAGE_SETTLE,
  SPRING_INTERACTIVE,
  useMotionCapabilities,
} from '../lib/motion';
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

const ARCHETYPE_IDS: readonly SandboxArchetypeId[] = [
  'incline',
  'pendulum',
  'projectile',
  'circuit',
];

type ReadoutItem =
  | { label: string; kind: 'number'; value: number; decimals: number; suffix: string }
  | { label: string; kind: 'text'; value: string };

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
        <label htmlFor={id} className="min-w-0 text-[15px] font-medium text-ink">
          {displayTitle}
          {localHint ? (
            <span className="ml-1 text-[13px] font-normal text-ink-muted">({localHint})</span>
          ) : null}
        </label>
        <div
          onClick={(e) => e.currentTarget.querySelector('input')?.focus()}
          className="inline-flex w-28 shrink-0 cursor-text items-center justify-end gap-1 rounded-xs border border-input-border bg-surface px-2.5 py-1.5 transition-[border-color,box-shadow] duration-150 ease-out hover:border-hairline-strong focus-within:border-primary focus-within:shadow-soft focus-within:ring-2 focus-within:ring-primary/20"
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
            className="w-full min-w-0 bg-transparent text-right font-mono text-sm tabular-nums text-ink focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {unit ? (
            <span className="shrink-0 select-none font-mono text-sm text-ink-muted">{unit}</span>
          ) : null}
        </div>
      </div>
      <TactileSlider
        id={id}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        formatValue={(v) => (unit ? `${v} ${unit}` : String(v))}
      />
    </div>
  );
}

function ArchetypeIllustration({
  id,
  active,
  index,
  inView,
  prefersReducedMotion,
}: Readonly<{
  id: SandboxArchetypeId;
  active: boolean;
  index: number;
  inView: boolean;
  prefersReducedMotion: boolean;
}>) {
  const baseDelay = prefersReducedMotion ? 0 : index * 0.08;
  const inkStroke = active ? '#14213d' : '#31302e';
  const accentStroke = active ? '#0075de' : '#2a9d99';
  const marigold = '#e89c17';
  const orange = '#dd5b00';

  const drawInitial = prefersReducedMotion ? false : { pathLength: 0, opacity: 0.25 };
  const drawAnimate =
    prefersReducedMotion || inView ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.25 };
  const drawTransition = (duration: number, extraDelay = 0) =>
    prefersReducedMotion
      ? { duration: 0.01 }
      : {
          pathLength: { duration, delay: baseDelay + extraDelay, ease: EASE_PAGE_SETTLE },
          opacity: { duration: Math.min(0.22, duration * 0.35), delay: baseDelay + extraDelay },
        };

  if (id === 'incline') {
    return (
      <svg viewBox="0 0 120 72" fill="none" aria-hidden="true" className="h-14 w-full overflow-visible">
        {/* Horizontal ground & dashed vertical height reference */}
        <motion.path
          d="M 14 58 L 106 58"
          stroke={inkStroke}
          strokeWidth="2"
          strokeLinecap="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.62, 0)}
        />
        <motion.path
          d="M 18 58 L 18 18"
          stroke={inkStroke}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="3 3"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={prefersReducedMotion || inView ? { opacity: 0.45 } : { opacity: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { duration: 0.45, delay: baseDelay + 0.15, ease: EASE_PAGE_SETTLE }
          }
        />
        {/* Inclined ramp hypotenuse (draws in ~650ms) */}
        <motion.path
          d="M 18 18 L 102 58"
          stroke={inkStroke}
          strokeWidth="2.3"
          strokeLinecap="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.65, 0)}
        />
        {/* Angle arc theta */}
        <motion.path
          d="M 83 58 A 19 19 0 0 1 84.85 49.83"
          stroke={marigold}
          strokeWidth="1.8"
          strokeLinecap="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.42, 0.34)}
        />
        {/* Block sitting flush on slope — slides down ONCE using EASE_GRAVITY after slope draws */}
        <g transform="translate(25.22, 21.44) rotate(25.4633)">
          <motion.g
            initial={prefersReducedMotion ? { x: 32, opacity: 1 } : { x: 0, opacity: 0 }}
            animate={
              prefersReducedMotion
                ? { x: 32, opacity: 1 }
                : inView
                  ? { x: 44, opacity: 1 }
                  : { x: 0, opacity: 0 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : {
                    opacity: { duration: 0.16, delay: 0.56, ease: EASE_PAGE_SETTLE },
                    x: { duration: 0.72, delay: 0.66, ease: EASE_GRAVITY },
                  }
            }
          >
            <rect
              x="0"
              y="-13"
              width="19"
              height="13"
              rx="2.2"
              fill={active ? '#eef6fd' : '#fff8e6'}
              stroke={accentStroke}
              strokeWidth="1.9"
            />
            <line
              x1="4.5"
              y1="-6.5"
              x2="14.5"
              y2="-6.5"
              stroke={marigold}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M 21 -6.5 L 30 -6.5 M 27 -9.2 L 30.2 -6.5 L 27 -3.8"
              stroke={orange}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.g>
        </g>
      </svg>
    );
  }

  if (id === 'pendulum') {
    return (
      <svg viewBox="0 0 120 72" fill="none" aria-hidden="true" className="h-14 w-full overflow-visible">
        {/* Ceiling anchor bar + hatching */}
        <motion.path
          d="M 32 12 L 88 12"
          stroke={inkStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.62, 0)}
        />
        <motion.path
          d="M 38 12 L 42 7 M 50 12 L 54 7 M 62 12 L 66 7 M 74 12 L 78 7"
          stroke={inkStroke}
          strokeWidth="1.2"
          strokeOpacity="0.45"
          strokeLinecap="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.6, 0.08)}
        />
        {/* Equilibrium dashed vertical */}
        <motion.path
          d="M 60 12 L 60 61"
          stroke={inkStroke}
          strokeWidth="1.3"
          strokeDasharray="3 3"
          strokeLinecap="round"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={prefersReducedMotion || inView ? { opacity: 0.38 } : { opacity: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { duration: 0.45, delay: baseDelay + 0.16, ease: EASE_PAGE_SETTLE }
          }
        />
        {/* Curved swing arc */}
        <motion.path
          d="M 34 46 Q 60 59 86 46"
          stroke={marigold}
          strokeWidth="1.7"
          strokeOpacity="0.82"
          strokeLinecap="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.76, 0.16)}
        />
        {/* String & angle arc */}
        <motion.path
          d="M 60 12 L 80 46"
          stroke={inkStroke}
          strokeWidth="2"
          strokeLinecap="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.66, 0.06)}
        />
        <motion.path
          d="M 60 28 A 16 16 0 0 0 68.1 25.8"
          stroke={accentStroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.6, 0.22)}
        />
        {/* Pivot & pendulum bob */}
        <circle cx="60" cy="12" r="2.4" fill={inkStroke} />
        <motion.circle
          cx="80"
          cy="46"
          r="7.5"
          fill={active ? '#eef6fd' : '#fff8e6'}
          stroke={accentStroke}
          strokeWidth="2.1"
          initial={prefersReducedMotion ? false : { pathLength: 0, fillOpacity: 0, opacity: 0.3 }}
          animate={
            prefersReducedMotion || inView
              ? { pathLength: 1, fillOpacity: 1, opacity: 1 }
              : { pathLength: 0, fillOpacity: 0, opacity: 0.3 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : {
                  pathLength: { duration: 0.64, delay: baseDelay + 0.16, ease: EASE_PAGE_SETTLE },
                  fillOpacity: { duration: 0.28, delay: baseDelay + 0.42, ease: EASE_PAGE_SETTLE },
                  opacity: { duration: 0.2, delay: baseDelay + 0.16 },
                }
          }
        />
      </svg>
    );
  }

  if (id === 'projectile') {
    return (
      <svg viewBox="0 0 120 72" fill="none" aria-hidden="true" className="h-14 w-full overflow-visible">
        {/* Ground baseline & launch ledge */}
        <motion.path
          d="M 14 58 L 106 58"
          stroke={inkStroke}
          strokeWidth="2"
          strokeLinecap="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.64, 0)}
        />
        <motion.path
          d="M 14 58 L 14 42 L 28 42 L 28 58"
          stroke={inkStroke}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.64, 0.06)}
        />
        {/* Parabolic trajectory arc */}
        <motion.path
          d="M 28 42 Q 62 0 98 58"
          stroke={accentStroke}
          strokeWidth="2.1"
          strokeLinecap="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.8, 0.1)}
        />
        {/* Tangent launch velocity vector */}
        <motion.path
          d="M 28 42 L 40.6 26.5 M 35.5 27.6 L 40.6 26.5 L 39.9 31.7"
          stroke={orange}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.62, 0.2)}
        />
        {/* Gravity arrow at exact parabolic apex */}
        <motion.path
          d="M 57 30.5 L 57 40.5 M 54.5 37.7 L 57 40.7 L 59.5 37.7"
          stroke={inkStroke}
          strokeWidth="1.4"
          strokeOpacity="0.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={drawInitial}
          animate={drawAnimate}
          transition={drawTransition(0.6, 0.28)}
        />
        {/* Projectile sphere at exact parabolic apex */}
        <motion.circle
          cx="57"
          cy="24.4"
          r="5"
          fill={marigold}
          stroke={inkStroke}
          strokeWidth="1.6"
          initial={prefersReducedMotion ? false : { scale: 0.4, opacity: 0 }}
          animate={
            prefersReducedMotion || inView ? { scale: 1, opacity: 1 } : { scale: 0.4, opacity: 0 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { duration: 0.34, delay: baseDelay + 0.36, ease: EASE_PAGE_SETTLE }
          }
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 72" fill="none" aria-hidden="true" className="h-14 w-full overflow-visible">
      {/* Main circuit loop wires */}
      <motion.path
        d="M 24 31 L 24 18 L 44 18 M 76 18 L 96 18 L 96 27 M 96 45 L 96 54 L 72 54 M 48 54 L 24 54 L 24 41"
        stroke={inkStroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={drawInitial}
        animate={drawAnimate}
        transition={drawTransition(0.84, 0)}
      />
      {/* Battery (+ long thin, - short thick) */}
      <motion.path
        d="M 15 31 L 33 31"
        stroke={accentStroke}
        strokeWidth="2"
        strokeLinecap="round"
        initial={drawInitial}
        animate={drawAnimate}
        transition={drawTransition(0.6, 0.1)}
      />
      <motion.path
        d="M 19 41 L 29 41"
        stroke={inkStroke}
        strokeWidth="3.2"
        strokeLinecap="round"
        initial={drawInitial}
        animate={drawAnimate}
        transition={drawTransition(0.6, 0.14)}
      />
      {/* Top zig-zag resistor */}
      <motion.path
        d="M 44 18 L 48 12 L 54 24 L 60 12 L 66 24 L 72 12 L 76 18"
        stroke={orange}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={drawInitial}
        animate={drawAnimate}
        transition={drawTransition(0.72, 0.14)}
      />
      {/* Right bulb envelope + filament */}
      <motion.circle
        cx="96"
        cy="36"
        r="9"
        fill="#fff8e6"
        stroke={marigold}
        strokeWidth="2"
        initial={prefersReducedMotion ? false : { pathLength: 0, fillOpacity: 0, opacity: 0.3 }}
        animate={
          prefersReducedMotion || inView
            ? { pathLength: 1, fillOpacity: 0.9, opacity: 1 }
            : { pathLength: 0, fillOpacity: 0, opacity: 0.3 }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0.01 }
            : {
                pathLength: { duration: 0.68, delay: baseDelay + 0.18, ease: EASE_PAGE_SETTLE },
                fillOpacity: { duration: 0.3, delay: baseDelay + 0.44, ease: EASE_PAGE_SETTLE },
                opacity: { duration: 0.2, delay: baseDelay + 0.18 },
              }
        }
      />
      <motion.path
        d="M 96 27 L 96 32 L 93 34.5 L 99 37.5 L 96 40 L 96 45"
        stroke={orange}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={drawInitial}
        animate={drawAnimate}
        transition={drawTransition(0.62, 0.22)}
      />
      {/* Bottom switch lever + terminals */}
      <motion.path
        d="M 48 54 L 70 46"
        stroke={active ? '#1aae39' : inkStroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={drawInitial}
        animate={drawAnimate}
        transition={drawTransition(0.6, 0.24)}
      />
      <circle cx="48" cy="54" r="2.3" fill="#ffffff" stroke={inkStroke} strokeWidth="1.6" />
      <circle cx="72" cy="54" r="2.3" fill="#ffffff" stroke={inkStroke} strokeWidth="1.6" />
    </svg>
  );
}

interface ArchetypeCardProps {
  readonly id: SandboxArchetypeId;
  readonly index: number;
  readonly name: string;
  readonly paramsLine: string;
  readonly active: boolean;
  readonly inView: boolean;
  readonly buttonRef: (el: HTMLButtonElement | null) => void;
  readonly onSelect: () => void;
  readonly onKeyDown: (e: ReactKeyboardEvent<HTMLButtonElement>) => void;
}

function ArchetypeCard({
  id,
  index,
  name,
  paramsLine,
  active,
  inView,
  buttonRef,
  onSelect,
  onKeyDown,
}: Readonly<ArchetypeCardProps>) {
  const { allowPointerEffects, prefersReducedMotion } = useMotionCapabilities();

  const rawDx = useMotionValue(0);
  const rawDy = useMotionValue(0);
  const rawBlur = useMotionValue(4);
  const rawAlpha = useMotionValue(0.08);

  const smoothDx = useSpring(rawDx, SPRING_INTERACTIVE);
  const smoothDy = useSpring(rawDy, SPRING_INTERACTIVE);
  const smoothBlur = useSpring(rawBlur, SPRING_INTERACTIVE);
  const smoothAlpha = useSpring(rawAlpha, SPRING_INTERACTIVE);

  const shadowX = useTransform(smoothDx, [-1, 1], [6, -6]);
  const shadowY = useTransform(smoothDy, [-1, 1], [8, 2]);
  const liftedDropShadow = useMotionTemplate`drop-shadow(${shadowX}px ${shadowY}px ${smoothBlur}px rgba(20, 33, 61, ${smoothAlpha}))`;

  const handleMouseMove = (e: ReactMouseEvent<HTMLButtonElement>) => {
    if (!allowPointerEffects) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / (rect.width || 1) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / (rect.height || 1) - 0.5) * 2;
    rawDx.set(Math.max(-1, Math.min(1, nx)));
    rawDy.set(Math.max(-1, Math.min(1, ny)));
  };

  const handleMouseEnter = () => {
    if (!allowPointerEffects) return;
    rawBlur.set(11);
    rawAlpha.set(0.2);
  };

  const handleMouseLeave = () => {
    rawDx.set(0);
    rawDy.set(0);
    rawBlur.set(4);
    rawAlpha.set(0.08);
  };

  return (
    <TiltCard
      maxTilt={6}
      marigoldBorder={true}
      pressable={true}
      activeHighlight={active}
      className="rounded-lg"
    >
      <button
        ref={buttonRef}
        type="button"
        role="tab"
        aria-selected={active}
        onClick={onSelect}
        onKeyDown={onKeyDown}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={allowPointerEffects ? { transformStyle: 'preserve-3d' } : undefined}
        className={`group flex h-full min-h-11 w-full cursor-pointer flex-col justify-between rounded-lg border p-3.5 text-left transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          active
            ? 'border-primary bg-primary-tint/55 shadow-soft'
            : 'border-hairline bg-surface hover:border-hairline-strong hover:bg-canvas-soft/60'
        }`}
      >
        {/* Lifted 3D ink-draw illustration container (translateZ(30px) + opposing drop shadow) */}
        <motion.div
          style={
            allowPointerEffects
              ? {
                  transform: 'translateZ(30px)',
                  transformStyle: 'preserve-3d',
                  filter: liftedDropShadow,
                }
              : undefined
          }
          className={`mb-3 flex items-center justify-center rounded-md border px-2 py-2 transition-colors duration-150 ${
            active
              ? 'border-primary/20 bg-surface/95'
              : 'border-hairline/80 bg-canvas-soft/75 group-hover:bg-surface/90'
          }`}
        >
          <ArchetypeIllustration
            id={id}
            active={active}
            index={index}
            inView={inView}
            prefersReducedMotion={prefersReducedMotion}
          />
        </motion.div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[15px] font-semibold leading-snug tracking-[-0.01em] ${
                active ? 'text-primary' : 'text-ink'
              }`}
            >
              {name}
            </span>
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full transition-colors duration-150 ${
                active ? 'bg-marigold ring-2 ring-marigold/30' : 'bg-hairline-strong'
              }`}
            />
          </div>
          <p className="text-[13px] leading-snug text-ink-muted">{paramsLine}</p>
        </div>
      </button>
    </TiltCard>
  );
}

export function SandboxSection({ lang }: Readonly<SandboxSectionProps>) {
  const t = COPY[lang];
  const circuitCopy = CIRCUIT_UI_COPY[lang];
  const paramHints = PARAM_LOCAL_HINTS[lang];
  const { allow3D, prefersReducedMotion } = useMotionCapabilities();

  const archetypeGridRef = useRef<HTMLDivElement | null>(null);
  const archetypeGridInView = useInView(archetypeGridRef, { once: true, amount: 0.25 });
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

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

  const handleTabKeyDown = (index: number, e: ReactKeyboardEvent<HTMLButtonElement>) => {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % ARCHETYPE_IDS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + ARCHETYPE_IDS.length) % ARCHETYPE_IDS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = ARCHETYPE_IDS.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      handleArchetypeChange(ARCHETYPE_IDS[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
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

  const readouts: ReadoutItem[] =
    archetype === 'incline'
      ? [
          { label: 'mg sin θ', kind: 'number', value: inclineMetrics.parallelN, decimals: 1, suffix: ' N' },
          { label: 'Normal N', kind: 'number', value: inclineMetrics.normalN, decimals: 1, suffix: ' N' },
          { label: 'Friction', kind: 'number', value: inclineMetrics.frictionN, decimals: 1, suffix: ' N' },
          { label: 'Acceleration', kind: 'number', value: inclineMetrics.accelMs2, decimals: 2, suffix: ' m/s²' },
        ]
      : archetype === 'pendulum'
        ? [
            { label: 'Period T', kind: 'number', value: pendulumMetrics.periodS, decimals: 2, suffix: ' s' },
            { label: 'Peak speed', kind: 'number', value: pendulumMetrics.maxSpeedMs, decimals: 2, suffix: ' m/s' },
            { label: 'Max tension', kind: 'number', value: pendulumMetrics.maxTensionN, decimals: 1, suffix: ' N' },
            { label: 'Drop height', kind: 'number', value: pendulumMetrics.releaseHeightM, decimals: 2, suffix: ' m' },
          ]
        : archetype === 'projectile'
          ? [
              { label: 'Flight time', kind: 'number', value: projectileMetrics.timeOfFlightS, decimals: 2, suffix: ' s' },
              { label: 'Max height', kind: 'number', value: projectileMetrics.maxHeightM, decimals: 1, suffix: ' m' },
              { label: 'Range R', kind: 'number', value: projectileMetrics.rangeM, decimals: 1, suffix: ' m' },
              { label: 'Impact speed', kind: 'number', value: projectileMetrics.impactSpeedMs, decimals: 1, suffix: ' m/s' },
            ]
          : [
              {
                label: circuitCopy.currentLabel,
                kind: 'number',
                value: circuitMetrics.currentA ?? 0,
                decimals: 2,
                suffix: ' A',
              },
              {
                label: circuitCopy.powerLabel,
                kind: 'number',
                value: circuitMetrics.powerW ?? 0,
                decimals: 2,
                suffix: ' W',
              },
              {
                label: circuitCopy.bulbStateLabel,
                kind: 'text',
                value: circuitMetrics.bulbOn ? circuitCopy.bulbOn : circuitCopy.bulbOff,
              },
              {
                label: circuitCopy.switchStateLabel,
                kind: 'text',
                value: circuitParams.switchClosed ? circuitCopy.switchClosed : circuitCopy.switchOpen,
              },
            ];

  return (
    <section id="sandbox" className="scroll-mt-20 bg-transparent py-10 md:py-14">
      <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12">
        <div className="mb-7">
          <h2 className="type-heading-1 text-ink">
            {t.sandboxTitle}
          </h2>
          <p className="type-body-md mt-3 text-ink-secondary">{t.sandboxSub}</p>
        </div>

        {/* 4 Interactive Archetype Cards (role="tablist") + canvas overlay toolbar */}
        <div className="mb-5 space-y-3">
          <div
            ref={archetypeGridRef}
            className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
            role="tablist"
            aria-label="Physics archetypes"
          >
            {ARCHETYPE_IDS.map((id, idx) => (
              <ArchetypeCard
                key={id}
                id={id}
                index={idx}
                name={t.archetypes[id].name}
                paramsLine={t.archetypes[id].paramsLine}
                active={archetype === id}
                inView={archetypeGridInView}
                buttonRef={(el) => {
                  tabRefs.current[idx] = el;
                }}
                onSelect={() => handleArchetypeChange(id)}
                onKeyDown={(e) => handleTabKeyDown(idx, e)}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 sm:flex-nowrap">
            <button
              type="button"
              onClick={() => setSketchMode((v) => !v)}
              aria-pressed={sketchMode}
              className={`btn-utility min-h-11 gap-2 px-3.5 py-2 text-sm whitespace-nowrap shrink-0 ${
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
                className={`btn-utility min-h-11 gap-2 px-3.5 py-2 text-sm whitespace-nowrap shrink-0 ${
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
                  <MagneticButton
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="btn-primary min-h-11 px-4 py-2 text-sm shrink-0"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Play className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    )}
                    {isPlaying ? t.pauseLabel : t.playLabel}
                  </MagneticButton>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn-utility min-h-11 gap-2 px-3.5 py-2 text-sm shrink-0"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    {t.resetLabel}
                  </button>
                </div>

                <p className="min-w-0 font-mono text-sm text-ink-muted tabular-nums break-words sm:whitespace-nowrap">
                  {t.archetypes[archetype].formula}
                </p>
              </div>

              {/* Tabular live readout strip */}
              <div className="grid grid-cols-2 divide-x divide-y divide-hairline border-t border-hairline bg-canvas-soft sm:grid-cols-4 sm:divide-y-0">
                {readouts.map((r) => (
                  <div key={`${archetype}-${r.label}`} className="min-w-0 px-4 py-3.5">
                    <p className="text-[13px] font-medium leading-snug text-ink-muted">{r.label}</p>
                    <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-ink whitespace-nowrap">
                      {r.kind === 'number' ? (
                        <AnimatedNumber
                          key={`${archetype}-${r.label}`}
                          value={r.value}
                          decimals={r.decimals}
                          suffix={r.suffix}
                        />
                      ) : (
                        r.value
                      )}
                    </p>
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
                <h3 className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.015em] text-ink">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-accent-teal" aria-hidden="true" />
                  <span className="font-mono text-[13px] font-medium text-ink-muted tabular-nums">02</span>
                  <span>Confirm and tune values</span>
                </h3>
                <p className="text-[13px] text-ink-muted">{t.archetypes[archetype].paramsLine}</p>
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
                      <span className="block text-[15px] font-medium text-ink">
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
                          className={`min-h-11 rounded-sm px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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
                          className={`min-h-11 rounded-sm px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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

              <p className="mt-5 border-t border-hairline pt-3.5 text-[13px] leading-relaxed text-ink-muted">{t.verifyHint}</p>
            </div>

            {/* Step 03: Interactive Teach-Back Preview (Deterministic Offline Check) */}
            <div className="feature-card p-6">
              <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.015em] text-ink">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-accent-purple ring-1 ring-accent-purple-deep/30"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[13px] font-medium text-ink-muted tabular-nums">03</span>
                  <span>Concept check</span>
                </h3>
                <span className="text-[13px] text-ink-muted">Teach-back preview</span>
              </div>
              <p className="mb-3.5 text-[15px] leading-relaxed text-ink-secondary">{t.archetypes[archetype].checkPrompt}</p>

              <div className="space-y-2">
                {t.archetypes[archetype].options.map((opt) => {
                  const active = selectedOption === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedOption(opt.id)}
                      className={`min-h-11 w-full rounded-md border px-3.5 py-3 text-left text-sm leading-relaxed transition-colors duration-150 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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

              <div style={allow3D ? { perspective: 950 } : undefined}>
                <AnimatePresence mode="wait">
                  {evaluation && (
                    <motion.div
                      key={`${archetype}-${selectedOption}`}
                      initial={
                        allow3D
                          ? { opacity: 0, rotateX: -18, y: -6, transformOrigin: 'top center' }
                          : { opacity: 0 }
                      }
                      animate={allow3D ? { opacity: 1, rotateX: 0, y: 0 } : { opacity: 1 }}
                      exit={allow3D ? { opacity: 0, rotateX: 10, y: -4 } : { opacity: 0 }}
                      transition={{
                        duration: prefersReducedMotion ? 0.16 : 0.36,
                        ease: EASE_PAGE_SETTLE,
                      }}
                      className={`mt-4 rounded-md border p-4 text-[15px] leading-relaxed ${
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
                          <InkCheckmark className="h-4 w-4 shrink-0 text-accent-green" />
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
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
