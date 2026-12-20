import { type RefObject, useEffect, useState } from 'react';
import { animate } from 'motion/react';

/**
 * Shared KalaKritii motion tokens ("a notebook page coming alive in a physics lab").
 * Animate only GPU-friendly properties: transform, opacity, filter, and stroke-dashoffset.
 */
export const EASE_PAGE_SETTLE = [0.22, 1, 0.36, 1] as const;

export const EASE_GRAVITY = [0.55, 0, 0.85, 0.36] as const;

export const SPRING_INTERACTIVE = {
  type: 'spring' as const,
  stiffness: 260,
  damping: 24,
} as const;

export const SPRING_SWITCH = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 18,
  mass: 0.9,
} as const;

export const PAGE_FLIP_DURATION = 0.42;

export interface MotionCapabilities {
  prefersReducedMotion: boolean;
  isTouchDevice: boolean;
  isLowEndDevice: boolean;
  isPageVisible: boolean;
  /** Cursor-following tilt, magnetic pull, and specular sweep: desktop fine-pointer only. */
  allowPointerEffects: boolean;
  /** Ambient background light & drifting doodles: disabled on reduced motion, low-memory, or hidden tab. */
  allowAmbientEffects: boolean;
  /** 3D flips and depth effects: replaced by calm opacity fades when reduced motion is preferred. */
  allow3D: boolean;
}

function detectReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const noHover = window.matchMedia('(hover: none)').matches;
    if (coarse || noHover) return true;
    const hasFine = window.matchMedia('(pointer: fine)').matches;
    if (hasFine) return false;
  }
  return typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
}

function detectLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) {
    return true;
  }
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4) {
    return true;
  }
  if (nav.connection?.saveData === true) {
    return true;
  }
  return false;
}

export function useMotionCapabilities(): MotionCapabilities {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(detectReducedMotion);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(detectTouchDevice);
  const [isLowEndDevice] = useState<boolean>(detectLowEndDevice);
  const [isPageVisible, setIsPageVisible] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden'
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerMq = window.matchMedia('(pointer: coarse)');
    const hoverMq = window.matchMedia('(hover: none)');

    const onReducedChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    const onPointerChange = () => setIsTouchDevice(detectTouchDevice());

    reducedMq.addEventListener('change', onReducedChange);
    pointerMq.addEventListener('change', onPointerChange);
    hoverMq.addEventListener('change', onPointerChange);

    const onVisibility = () => {
      setIsPageVisible(document.visibilityState !== 'hidden');
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      reducedMq.removeEventListener('change', onReducedChange);
      pointerMq.removeEventListener('change', onPointerChange);
      hoverMq.removeEventListener('change', onPointerChange);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const allow3D = !prefersReducedMotion;
  const allowPointerEffects = !prefersReducedMotion && !isTouchDevice;
  const allowAmbientEffects = !prefersReducedMotion && !isLowEndDevice && isPageVisible;

  return {
    prefersReducedMotion,
    isTouchDevice,
    isLowEndDevice,
    isPageVisible,
    allowPointerEffects,
    allowAmbientEffects,
    allow3D,
  };
}

export function useInViewport(
  ref: RefObject<Element | null>,
  rootMargin = '120px 0px'
): boolean {
  const [inView, setInView] = useState<boolean>(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return inView;
}

/**
 * Smoothly tweens numeric readouts (current, power, R_eq, score) without snapping.
 * Immediately snaps when prefers-reduced-motion is active or target transitions from/to null.
 */
export function useAnimatedNumber(
  target: number | null,
  options?: { duration?: number; disabled?: boolean; initialValue?: number }
): number | null {
  const duration = options?.duration ?? 0.4;
  const disabled = options?.disabled ?? false;
  const initialStart =
    !disabled && options?.initialValue !== undefined && target !== null
      ? options.initialValue
      : target;
  const [display, setDisplay] = useState<number | null>(initialStart);

  useEffect(() => {
    if (target === null || !Number.isFinite(target)) {
      setDisplay(target);
      return;
    }
    if (disabled || display === null || !Number.isFinite(display)) {
      setDisplay(target);
      return;
    }
    if (Math.abs(display - target) < 1e-4) {
      setDisplay(target);
      return;
    }
    const controls = animate(display, target, {
      duration,
      ease: EASE_PAGE_SETTLE,
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => {
      controls.stop();
    };
    // We intentionally animate from the current rendered value whenever target changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration, disabled]);

  return display;
}
