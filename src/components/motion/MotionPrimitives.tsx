import {
  type ButtonHTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  EASE_PAGE_SETTLE,
  PAGE_FLIP_DURATION,
  SPRING_INTERACTIVE,
  useAnimatedNumber,
  useMotionCapabilities,
} from '../../lib/motion';

/**
 * 19. Page-load ink-stroke K inclined-plane logo mark (<600ms, non-blocking).
 */
export function BrandLogoMark({
  className = 'shrink-0',
  animateOnMount = true,
}: Readonly<{ className?: string; animateOnMount?: boolean }>) {
  const { prefersReducedMotion } = useMotionCapabilities();
  const shouldDraw = animateOnMount && !prefersReducedMotion;

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <motion.rect
        x="2.25"
        y="2.25"
        width="15.5"
        height="15.5"
        rx="3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        initial={shouldDraw ? { pathLength: 0, opacity: 0.4 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={
          shouldDraw
            ? { duration: 0.44, ease: EASE_PAGE_SETTLE }
            : { duration: 0.15 }
        }
      />
      <motion.path
        d="M6.5 2.5V17.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        initial={shouldDraw ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={
          shouldDraw
            ? { duration: 0.28, delay: 0.16, ease: EASE_PAGE_SETTLE }
            : { duration: 0.15 }
        }
      />
      <motion.path
        d="M9.5 13L12.75 7.25L15 13H9.5Z"
        stroke="#0075de"
        strokeWidth="1.2"
        strokeLinejoin="round"
        fill="#0075de"
        initial={
          shouldDraw
            ? { pathLength: 0, fillOpacity: 0, opacity: 0 }
            : false
        }
        animate={{ pathLength: 1, fillOpacity: 1, opacity: 1 }}
        transition={
          shouldDraw
            ? {
                pathLength: { duration: 0.3, delay: 0.24, ease: EASE_PAGE_SETTLE },
                fillOpacity: { duration: 0.22, delay: 0.36, ease: EASE_PAGE_SETTLE },
                opacity: { duration: 0.2, delay: 0.22 },
              }
            : { duration: 0.15 }
        }
      />
    </svg>
  );
}

/**
 * Calm ink-nib drawing indicator (replaces spinning loaders everywhere).
 */
export function InkStatusNib({ className = 'h-4 w-4' }: Readonly<{ className?: string }>) {
  const { prefersReducedMotion, isPageVisible } = useMotionCapabilities();

  if (prefersReducedMotion || !isPageVisible) {
    return (
      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={className}>
        <path
          d="M2.5 13.5 C 5.5 7, 9 7, 11.5 11.5 C 13 13.8, 14.8 11, 16 9"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={className}>
      <motion.path
        d="M2.5 13.5 C 5.5 6.5, 9 6.5, 11.5 11.5 C 13 14, 14.8 10.5, 16 8.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        initial={{ pathLength: 0.12, opacity: 0.65 }}
        animate={{ pathLength: [0.12, 1, 0.12], opacity: [0.65, 1, 0.65] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: EASE_PAGE_SETTLE }}
      />
      <motion.circle
        cx="15.5"
        cy="8.5"
        r="1.4"
        fill="currentColor"
        animate={{ opacity: [0.35, 1, 0.35] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: EASE_PAGE_SETTLE }}
      />
    </svg>
  );
}

/**
 * Hand-drawn ink underline for hero headline accent word ("move").
 */
export function HeadlineInkUnderline({ className = '' }: Readonly<{ className?: string }>) {
  const { prefersReducedMotion } = useMotionCapabilities();

  return (
    <svg
      viewBox="0 0 140 16"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none block h-[0.22em] w-full overflow-visible ${className}`}
    >
      <motion.path
        d="M3 10.5 Q 38 4.2, 74 8.5 T 137 6.8"
        stroke="var(--color-marigold)"
        strokeWidth="3.6"
        strokeLinecap="round"
        initial={prefersReducedMotion ? { opacity: 0 } : { pathLength: 0, opacity: 0.85 }}
        whileInView={prefersReducedMotion ? { opacity: 1 } : { pathLength: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{
          duration: prefersReducedMotion ? 0.25 : 0.72,
          delay: prefersReducedMotion ? 0 : 0.22,
          ease: EASE_PAGE_SETTLE,
        }}
      />
      <motion.path
        d="M14 13.8 Q 66 10.2, 126 11.4"
        stroke="var(--color-accent-teal)"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeOpacity="0.72"
        initial={prefersReducedMotion ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
        whileInView={prefersReducedMotion ? { opacity: 0.72 } : { pathLength: 1, opacity: 0.72 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{
          duration: prefersReducedMotion ? 0.25 : 0.64,
          delay: prefersReducedMotion ? 0 : 0.42,
          ease: EASE_PAGE_SETTLE,
        }}
      />
    </svg>
  );
}

/**
 * Hand-drawn ruled ink section divider that sketches itself on viewport entry.
 */
export function SectionInkDivider({ className = '' }: Readonly<{ className?: string }>) {
  const { prefersReducedMotion } = useMotionCapabilities();

  return (
    <div className={`w-full overflow-hidden ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 1200 12"
        fill="none"
        preserveAspectRatio="none"
        className="block h-3 w-full"
      >
        <motion.path
          d="M0 6.5 Q 240 4.5, 520 6.8 T 1040 5.5 L 1200 6.2"
          stroke="var(--color-ink-navy)"
          strokeOpacity="0.16"
          strokeWidth="1.25"
          strokeLinecap="round"
          initial={prefersReducedMotion ? { opacity: 0 } : { pathLength: 0, opacity: 0.5 }}
          whileInView={prefersReducedMotion ? { opacity: 1 } : { pathLength: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.78,
            ease: EASE_PAGE_SETTLE,
          }}
        />
        <motion.path
          d="M540 6.5 Q 600 4.2, 660 6.5"
          stroke="var(--color-marigold)"
          strokeOpacity="0.55"
          strokeWidth="1.8"
          strokeLinecap="round"
          initial={prefersReducedMotion ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
          whileInView={prefersReducedMotion ? { opacity: 0.55 } : { pathLength: 1, opacity: 0.55 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.55,
            delay: prefersReducedMotion ? 0 : 0.28,
            ease: EASE_PAGE_SETTLE,
          }}
        />
      </svg>
    </div>
  );
}

/**
 * SVG stroke-drawing checkmark (used for selected predictions and "No misconception detected").
 */
export function InkCheckmark({
  className = 'h-4 w-4',
  strokeColor = 'currentColor',
  strokeWidth = 2.2,
}: Readonly<{
  className?: string;
  strokeColor?: string;
  strokeWidth?: number;
}>) {
  const { prefersReducedMotion } = useMotionCapabilities();

  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
      <motion.circle
        cx="10"
        cy="10"
        r="8.25"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeOpacity="0.28"
        initial={prefersReducedMotion ? { opacity: 0 } : { pathLength: 0, opacity: 0.4 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { pathLength: 1, opacity: 1 }}
        transition={{ duration: prefersReducedMotion ? 0.16 : 0.34, ease: EASE_PAGE_SETTLE }}
      />
      <motion.path
        d="M5.75 10.35 L 8.6 13.15 L 14.35 7.2"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={prefersReducedMotion ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { pathLength: 1, opacity: 1 }}
        transition={{
          duration: prefersReducedMotion ? 0.18 : 0.38,
          delay: prefersReducedMotion ? 0 : 0.1,
          ease: EASE_PAGE_SETTLE,
        }}
      />
    </svg>
  );
}

/**
 * 9. Magnetic primary button on desktop (max 4px pull, spring return, ink-fill sweep on hover).
 * Preserves full keyboard operability, visible focus ring, and >=44px touch targets.
 */
export interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  inkSweep?: boolean;
  /** Increment to play a brief unlock ink-fill + lift pulse (e.g. Verify Confirm unlock). */
  unlockSignal?: number;
}

export function MagneticButton({
  children,
  className = '',
  inkSweep = true,
  unlockSignal = 0,
  disabled,
  onMouseMove,
  onMouseLeave,
  onClick,
  type = 'button',
  ...rest
}: Readonly<MagneticButtonProps>) {
  const { allowPointerEffects, prefersReducedMotion } = useMotionCapabilities();
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, SPRING_INTERACTIVE);
  const y = useSpring(rawY, SPRING_INTERACTIVE);
  const [unlockFlash, setUnlockFlash] = useState(false);
  const prevUnlockRef = useRef(unlockSignal);

  useEffect(() => {
    if (unlockSignal !== prevUnlockRef.current) {
      prevUnlockRef.current = unlockSignal;
      if (!prefersReducedMotion && unlockSignal > 0) {
        setUnlockFlash(true);
        rawY.set(-3);
        const settleTimer = window.setTimeout(() => rawY.set(0), 220);
        const flashTimer = window.setTimeout(() => setUnlockFlash(false), 680);
        return () => {
          window.clearTimeout(settleTimer);
          window.clearTimeout(flashTimer);
        };
      }
    }
  }, [unlockSignal, prefersReducedMotion, rawY]);

  const handleMouseMove = (e: ReactMouseEvent<HTMLButtonElement>) => {
    onMouseMove?.(e);
    if (!allowPointerEffects || disabled || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2 || 1);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2 || 1);
    const clampedX = Math.max(-1, Math.min(1, relX));
    const clampedY = Math.max(-1, Math.min(1, relY));
    rawX.set(clampedX * 4);
    rawY.set(clampedY * 4);
  };

  const handleMouseLeave = (e: ReactMouseEvent<HTMLButtonElement>) => {
    onMouseLeave?.(e);
    rawX.set(0);
    rawY.set(0);
  };

  const canMagnetize = allowPointerEffects && !disabled;

  return (
    <motion.button
      ref={btnRef}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={canMagnetize || unlockFlash ? { x, y } : undefined}
      animate={
        unlockFlash && !prefersReducedMotion
          ? { scale: [1, 1.035, 1] }
          : undefined
      }
      transition={unlockFlash ? { duration: 0.48, ease: EASE_PAGE_SETTLE } : SPRING_INTERACTIVE}
      whileTap={!prefersReducedMotion && !disabled ? { scale: 0.975 } : undefined}
      className={`${inkSweep && !disabled ? 'ink-sweep-btn' : ''} ${unlockFlash ? 'ink-unlock-pulse' : ''} ${className}`.trim()}
      {...(rest as Record<string, unknown>)}
    >
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.button>
  );
}

/**
 * 4, 6, 12. 3D Tilt card with glossy-paper specular sheen, opposing depth shadow,
 * optional traveling marigold border-light, and spring press.
 * Completely disabled on touch devices and prefers-reduced-motion.
 */
export interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  specular?: boolean;
  marigoldBorder?: boolean;
  pressable?: boolean;
  activeHighlight?: boolean;
  disabled?: boolean;
}

export function TiltCard({
  children,
  className = '',
  maxTilt = 6,
  specular = true,
  marigoldBorder = false,
  pressable = false,
  activeHighlight = false,
  disabled = false,
}: Readonly<TiltCardProps>) {
  const { allowPointerEffects, prefersReducedMotion } = useMotionCapabilities();
  const cardRef = useRef<HTMLDivElement | null>(null);

  const targetRotateX = useMotionValue(0);
  const targetRotateY = useMotionValue(0);
  const specX = useMotionValue(50);
  const specY = useMotionValue(50);
  const [hovered, setHovered] = useState(false);

  const rotateX = useSpring(targetRotateX, SPRING_INTERACTIVE);
  const rotateY = useSpring(targetRotateY, SPRING_INTERACTIVE);
  const smoothSpecX = useSpring(specX, { stiffness: 220, damping: 28 });
  const smoothSpecY = useSpring(specY, { stiffness: 220, damping: 28 });

  const specularBg = useMotionTemplate`radial-gradient(240px circle at ${smoothSpecX}% ${smoothSpecY}%, rgba(255, 252, 244, 0.44), rgba(232, 156, 23, 0.08) 42%, transparent 72%)`;
  const shadowX = useTransform(rotateY, [-maxTilt, maxTilt], [8, -8]);
  const shadowY = useTransform(rotateX, [-maxTilt, maxTilt], [-6, 10]);
  const dynamicDropShadow = useMotionTemplate`drop-shadow(${shadowX}px ${shadowY}px 14px rgba(20, 33, 61, 0.14))`;

  const canTilt = allowPointerEffects && !disabled;

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!canTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / (rect.width || 1);
    const py = (e.clientY - rect.top) / (rect.height || 1);
    const clampedX = Math.max(0, Math.min(1, px));
    const clampedY = Math.max(0, Math.min(1, py));

    // Tilt toward cursor, strictly capped at maxTilt
    targetRotateY.set((clampedX - 0.5) * 2 * maxTilt);
    targetRotateX.set((0.5 - clampedY) * 2 * maxTilt);
    specX.set(clampedX * 100);
    specY.set(clampedY * 100);
  };

  const handleEnter = () => {
    if (!canTilt) return;
    setHovered(true);
  };

  const handleLeave = () => {
    setHovered(false);
    targetRotateX.set(0);
    targetRotateY.set(0);
    specX.set(50);
    specY.set(50);
  };

  return (
    <div style={canTilt ? { perspective: 1000 } : undefined} className="h-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMove}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        style={
          canTilt
            ? {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
                filter: hovered ? dynamicDropShadow : undefined,
                willChange: hovered ? 'transform' : 'auto',
              }
            : undefined
        }
        whileTap={pressable && !prefersReducedMotion && !disabled ? { scale: 0.98 } : undefined}
        transition={SPRING_INTERACTIVE}
        className={`relative h-full ${marigoldBorder ? 'marigold-edge-card' : ''} ${activeHighlight ? 'marigold-edge-active' : ''} ${className}`.trim()}
      >
        {children}

        {canTilt && specular ? (
          <motion.div
            aria-hidden="true"
            style={{ background: specularBg }}
            animate={{ opacity: hovered ? 1 : 0 }}
            transition={{ duration: 0.22, ease: EASE_PAGE_SETTLE }}
            className="pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
          />
        ) : null}
      </motion.div>
    </div>
  );
}

/**
 * 13 & 15. Smoothly tweened numeric readout (counts up/down instead of snapping).
 */
export function AnimatedNumber({
  value,
  decimals = 2,
  prefix = '',
  suffix = '',
  fallback = '—',
  duration = 0.38,
  initialValue,
  className = '',
}: Readonly<{
  value: number | null;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  fallback?: string;
  duration?: number;
  initialValue?: number;
  className?: string;
}>) {
  const { prefersReducedMotion } = useMotionCapabilities();
  const tweened = useAnimatedNumber(value, {
    duration,
    disabled: prefersReducedMotion,
    initialValue,
  });

  if (tweened === null || !Number.isFinite(tweened)) {
    return <span className={className}>{fallback}</span>;
  }

  return (
    <span className={`tabular-nums ${className}`.trim()}>
      {prefix}
      {tweened.toFixed(decimals)}
      {suffix}
    </span>
  );
}

/**
 * 16. Tactile range slider with GPU scaleX gradient track fill, spring thumb scale on grab,
 * and velocity-tilted lagging value bubble during drag.
 * Preserves full native keyboard operability, ARIA, min/max/step, and disabled behavior.
 */
export interface TactileSliderProps {
  id: string;
  min: number;
  max: number;
  step: number;
  value: number;
  disabled?: boolean;
  onChange: (next: number) => void;
  formatValue?: (val: number) => string;
  ariaLabel?: string;
  className?: string;
}

export function TactileSlider({
  id,
  min,
  max,
  step,
  value,
  disabled = false,
  onChange,
  formatValue,
  ariaLabel,
  className = '',
}: Readonly<TactileSliderProps>) {
  const { prefersReducedMotion } = useMotionCapabilities();
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);
  const trackWrapRef = useRef<HTMLDivElement | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);

  useEffect(() => {
    const el = trackWrapRef.current;
    if (!el) return;
    const measure = () => setTrackWidth(el.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const range = max - min;
  const ratio = range > 0 ? Math.max(0, Math.min(1, (value - min) / range)) : 0;
  // Center the 16px thumb cleanly inside [8px, trackWidth - 8px] so it never overflows the track or viewport.
  const thumbCenterPx = trackWidth > 16 ? 8 + ratio * (trackWidth - 16) : 8;

  const bubbleXRaw = useMotionValue(thumbCenterPx);
  const bubbleX = useSpring(bubbleXRaw, { stiffness: 230, damping: 24 });

  const tiltRaw = useMotionValue(0);
  const bubbleTilt = useSpring(tiltRaw, { stiffness: 260, damping: 20 });
  const lastSampleRef = useRef<{ val: number; time: number }>({ val: value, time: 0 });
  const tiltDecayRef = useRef<number | null>(null);

  useEffect(() => {
    bubbleXRaw.set(thumbCenterPx);
  }, [thumbCenterPx, bubbleXRaw]);

  useEffect(() => {
    return () => {
      if (tiltDecayRef.current !== null) {
        window.clearTimeout(tiltDecayRef.current);
      }
    };
  }, []);

  const handleChange = useCallback(
    (nextVal: number) => {
      const now = performance.now();
      const dt = Math.max(12, now - lastSampleRef.current.time);
      const deltaNorm = range > 0 ? (nextVal - lastSampleRef.current.val) / range : 0;
      const velocity = (deltaNorm / dt) * 1000;
      lastSampleRef.current = { val: nextVal, time: now };

      if (!prefersReducedMotion && dragging) {
        const tilt = Math.max(-10, Math.min(10, -velocity * 7.5));
        tiltRaw.set(tilt);
        if (tiltDecayRef.current !== null) {
          window.clearTimeout(tiltDecayRef.current);
        }
        tiltDecayRef.current = window.setTimeout(() => tiltRaw.set(0), 110);
      }

      onChange(nextVal);
    },
    [dragging, onChange, prefersReducedMotion, range, tiltRaw]
  );

  const handlePointerDown = (_e: ReactPointerEvent<HTMLInputElement>) => {
    if (disabled) return;
    lastSampleRef.current = { val: value, time: performance.now() };
    setDragging(true);
  };

  const handlePointerUp = () => {
    setDragging(false);
    tiltRaw.set(0);
  };

  const showBubble = (dragging || focused) && !disabled && !prefersReducedMotion;
  const formatted = formatValue ? formatValue(value) : String(value);

  return (
    <div ref={trackWrapRef} className={`relative flex items-center py-1 ${className}`.trim()}>
      {/* Track background + GPU gradient sheen fill */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-hairline"
      >
        <div
          className="h-full w-full origin-left rounded-full bg-gradient-to-r from-accent-teal via-primary to-marigold transition-transform duration-100 ease-out"
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>

      {/* Spring-scaled visual thumb overlay positioned strictly via GPU translate3d in px */}
      {!disabled && trackWidth > 0 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/2"
          style={{ transform: `translate3d(${thumbCenterPx - 8}px, -50%, 0)` }}
        >
          <motion.div
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    scale: dragging ? 1.24 : 1,
                  }
            }
            transition={SPRING_INTERACTIVE}
            className="h-4 w-4 rounded-full border-2 border-primary bg-surface shadow-soft"
          />
        </div>
      ) : null}

      {/* Lagging velocity-tilted floating value bubble positioned strictly via GPU translateX in px */}
      <AnimatePresence>
        {showBubble && trackWidth > 0 ? (
          <motion.div
            aria-hidden="true"
            style={{ x: bubbleX }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE_PAGE_SETTLE }}
            className="pointer-events-none absolute left-0 -top-7 z-20"
          >
            <motion.div
              style={{ rotate: bubbleTilt }}
              initial={{ y: 4, scale: 0.9 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 3, scale: 0.92 }}
              transition={{ duration: 0.16, ease: EASE_PAGE_SETTLE }}
              className="inline-block -translate-x-1/2 rounded-sm border border-hairline bg-ink-navy px-2.5 py-0.5 font-mono text-[13px] font-semibold tabular-nums text-white shadow-soft whitespace-nowrap"
            >
              {formatted}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Native accessible range input (44px vertical tap comfort via py / height, invisible native thumb when visual thumb active) */}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setDragging(false);
          tiltRaw.set(0);
        }}
        onChange={(e) => handleChange(Number(e.target.value))}
        className="kk-slider kk-slider-tactile relative z-10 min-h-8 disabled:cursor-not-allowed disabled:opacity-50"
      />
    </div>
  );
}

/**
 * 18. Paper-card flip alert for toasts and inline errors.
 * Never shakes aggressively; optional gentle 4px single nudge via nudgeKey.
 */
export function PaperAlert({
  children,
  className = '',
  nudgeKey = 0,
  role = 'alert',
}: Readonly<{
  children: ReactNode;
  className?: string;
  nudgeKey?: number;
  role?: 'alert' | 'status';
}>) {
  const { prefersReducedMotion } = useMotionCapabilities();
  const [nudging, setNudging] = useState(false);
  const prevKeyRef = useRef(nudgeKey);

  useEffect(() => {
    if (nudgeKey !== prevKeyRef.current) {
      prevKeyRef.current = nudgeKey;
      if (!prefersReducedMotion && nudgeKey > 0) {
        setNudging(true);
        const timer = window.setTimeout(() => setNudging(false), 320);
        return () => window.clearTimeout(timer);
      }
    }
  }, [nudgeKey, prefersReducedMotion]);

  return (
    <div style={prefersReducedMotion ? undefined : { perspective: 900 }}>
      <motion.div
        role={role}
        initial={
          prefersReducedMotion
            ? { opacity: 0 }
            : { opacity: 0, rotateX: -14, y: -6, transformOrigin: 'top center' }
        }
        animate={
          prefersReducedMotion
            ? { opacity: 1 }
            : nudging
              ? { opacity: 1, rotateX: 0, y: 0, x: [0, 4, 0] }
              : { opacity: 1, rotateX: 0, y: 0, x: 0 }
        }
        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotateX: 8, y: -4 }}
        transition={
          nudging
            ? { duration: 0.26, ease: EASE_PAGE_SETTLE }
            : { duration: prefersReducedMotion ? 0.16 : 0.3, ease: EASE_PAGE_SETTLE }
        }
        className={className}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * 2. Direction-aware 3D page-flip for the 5-step workspace.
 * Incoming starts at rotateX ±7deg, translateY ±24px, scale 0.985, opacity 0,
 * transform-origin top edge, parent perspective 1200px, settling flat in 420ms
 * with a soft light/shadow sweep across the page.
 * Under prefers-reduced-motion: calm opacity fade only.
 */
export function WorkspacePageFlip({
  stepKey,
  direction,
  children,
}: Readonly<{
  stepKey: string;
  direction: number;
  children: ReactNode;
}>) {
  const { prefersReducedMotion } = useMotionCapabilities();
  const [animating, setAnimating] = useState(false);

  return (
    <div
      style={prefersReducedMotion ? undefined : { perspective: 1200 }}
      className="relative"
    >
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.div
          key={stepKey}
          custom={direction}
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : {
                  rotateX: direction >= 0 ? 7 : -7,
                  y: direction >= 0 ? 24 : -24,
                  scale: 0.985,
                  opacity: 0,
                }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : {
                  rotateX: 0,
                  y: 0,
                  scale: 1,
                  opacity: 1,
                }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : {
                  rotateX: direction >= 0 ? -5 : 5,
                  y: direction >= 0 ? -16 : 16,
                  scale: 0.99,
                  opacity: 0,
                }
          }
          transition={{
            duration: prefersReducedMotion ? 0.2 : PAGE_FLIP_DURATION,
            ease: EASE_PAGE_SETTLE,
          }}
          onAnimationStart={() => setAnimating(true)}
          onAnimationComplete={() => setAnimating(false)}
          style={
            prefersReducedMotion
              ? undefined
              : {
                  transformOrigin: 'top center',
                  willChange: animating ? 'transform, opacity' : 'auto',
                }
          }
          className="relative"
        >
          {/* Soft sweeping page-turn shadow under light during the 420ms flip */}
          {!prefersReducedMotion ? (
            <motion.div
              aria-hidden="true"
              initial={{
                opacity: 0.28,
                y: direction >= 0 ? '-18%' : '18%',
              }}
              animate={{
                opacity: 0,
                y: direction >= 0 ? '42%' : '-42%',
              }}
              transition={{ duration: PAGE_FLIP_DURATION, ease: EASE_PAGE_SETTLE }}
              className="pointer-events-none absolute inset-x-0 top-0 z-30 h-56 rounded-xl"
              style={{
                background:
                  'linear-gradient(180deg, rgba(20, 33, 61, 0.14) 0%, rgba(232, 156, 23, 0.05) 45%, rgba(255, 255, 255, 0) 100%)',
              }}
            />
          ) : null}
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
