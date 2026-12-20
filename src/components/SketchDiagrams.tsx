import { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import {
  EASE_GRAVITY,
  EASE_PAGE_SETTLE,
  useMotionCapabilities,
} from '../lib/motion';

export interface ArchetypeSketchStripProps {
  className?: string;
}

// 22px up-right along the -33.4° inclined plane from final rest position (71, 55)
const BLOCK_SLIDE_START_X = 18.4;
const BLOCK_SLIDE_START_Y = -12.1;

export function ArchetypeSketchStrip({ className = '' }: Readonly<ArchetypeSketchStripProps> = {}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(containerRef, { once: true, amount: 0.35 });
  const { prefersReducedMotion } = useMotionCapabilities();

  const shouldDraw = !prefersReducedMotion;
  const active = prefersReducedMotion || inView;

  const drawInitial = shouldDraw ? { pathLength: 0, opacity: 0.2 } : false;
  const drawAnimate = active ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.2 };

  const dashInitial = shouldDraw ? { strokeDashoffset: 96, opacity: 0 } : false;
  const dashAnimate = active
    ? { strokeDashoffset: 0, opacity: 1 }
    : { strokeDashoffset: 96, opacity: 0 };

  const fadeInitial = shouldDraw ? { opacity: 0 } : false;
  const fadeAnimate = active ? { opacity: 1 } : { opacity: 0 };

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden rounded-md border border-hairline bg-canvas-soft p-3.5 ${className}`.trim()}
    >
      <svg
        viewBox="0 0 420 140"
        className="block h-auto w-full"
        role="img"
        aria-label="Hand-drawn style diagrams of an inclined plane, simple pendulum, and projectile motion with force arrows"
      >
        {/* 1. Inclined plane */}
        <g>
          <motion.line
            x1="16"
            y1="98"
            x2="124"
            y2="98"
            stroke="#1a1a1a"
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.56, delay: 0, ease: EASE_PAGE_SETTLE }}
          />
          <motion.path
            d="M22,98 L116,36 L116,98 Z"
            fill="rgba(13,13,13,0.04)"
            stroke="#1a1a1a"
            strokeWidth="1.5"
            strokeLinejoin="round"
            initial={shouldDraw ? { pathLength: 0, fillOpacity: 0, opacity: 0.25 } : false}
            animate={
              active
                ? { pathLength: 1, fillOpacity: 1, opacity: 1 }
                : { pathLength: 0, fillOpacity: 0, opacity: 0.25 }
            }
            transition={{
              pathLength: { duration: 0.68, delay: 0.06, ease: EASE_PAGE_SETTLE },
              fillOpacity: { duration: 0.32, delay: 0.48, ease: EASE_PAGE_SETTLE },
              opacity: { duration: 0.25, delay: 0.06 },
            }}
          />
          {/* Angle marker */}
          <motion.path
            d="M40,98 A18,18 0 0,0 37,88.2"
            fill="none"
            stroke="#0075de"
            strokeWidth="1.5"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.42, delay: 0.36, ease: EASE_PAGE_SETTLE }}
          />

          {/* Block: draws on upper slope, then slides down ONCE under EASE_GRAVITY after slope finishes */}
          <motion.g
            initial={
              shouldDraw
                ? { x: BLOCK_SLIDE_START_X, y: BLOCK_SLIDE_START_Y }
                : false
            }
            animate={
              active
                ? { x: 0, y: 0 }
                : { x: BLOCK_SLIDE_START_X, y: BLOCK_SLIDE_START_Y }
            }
            transition={{
              duration: shouldDraw ? 0.54 : 0,
              delay: shouldDraw ? 0.76 : 0,
              ease: EASE_GRAVITY,
            }}
          >
            <g transform="translate(71, 55) rotate(-33.4)">
              <motion.rect
                x="-14"
                y="-9"
                width="28"
                height="18"
                rx="2.5"
                fill="#ffffff"
                stroke="#1a1a1a"
                strokeWidth="1.5"
                initial={shouldDraw ? { pathLength: 0, fillOpacity: 0, opacity: 0 } : false}
                animate={
                  active
                    ? { pathLength: 1, fillOpacity: 1, opacity: 1 }
                    : { pathLength: 0, fillOpacity: 0, opacity: 0 }
                }
                transition={{
                  pathLength: { duration: 0.34, delay: 0.42, ease: EASE_PAGE_SETTLE },
                  fillOpacity: { duration: 0.24, delay: 0.52, ease: EASE_PAGE_SETTLE },
                  opacity: { duration: 0.2, delay: 0.42 },
                }}
              />
            </g>
          </motion.g>

          {/* Normal arrow (Sticker Teal) */}
          <motion.line
            x1="65"
            y1="45.8"
            x2="54.5"
            y2="29.8"
            stroke="#2a9d99"
            strokeWidth="2"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.36, delay: 1.22, ease: EASE_PAGE_SETTLE }}
          />
          <motion.path
            d="M53,27.5 L59,30.7 L53.6,34.3 Z"
            fill="#2a9d99"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.2, delay: 1.44, ease: EASE_PAGE_SETTLE }}
          />
          {/* mg sin theta arrow (Sticker Orange) */}
          <motion.line
            x1="57.6"
            y1="63.8"
            x2="41.5"
            y2="74.4"
            stroke="#dd5b00"
            strokeWidth="2"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.36, delay: 1.26, ease: EASE_PAGE_SETTLE }}
          />
          <motion.path
            d="M39.2,75.9 L46,75.3 L42.4,69.9 Z"
            fill="#dd5b00"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.2, delay: 1.48, ease: EASE_PAGE_SETTLE }}
          />
          {/* Weight mg arrow */}
          <motion.line
            x1="71"
            y1="68"
            x2="71"
            y2="87"
            stroke="#1a1a1a"
            strokeWidth="1.8"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.34, delay: 1.3, ease: EASE_PAGE_SETTLE }}
          />
          <motion.path
            d="M71,90 L67.8,84 L74.2,84 Z"
            fill="#1a1a1a"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.2, delay: 1.5, ease: EASE_PAGE_SETTLE }}
          />
          <text
            x="70"
            y="124"
            textAnchor="middle"
            fill="#31302e"
            fontSize="13.5"
            fontWeight="600"
            fontFamily='"Inter", -apple-system, system-ui, sans-serif'
          >
            Inclined plane
          </text>
        </g>

        {/* Divider */}
        <motion.line
          x1="140"
          y1="16"
          x2="140"
          y2="126"
          stroke="#e6e6e6"
          strokeWidth="1"
          initial={drawInitial}
          animate={drawAnimate}
          transition={{ duration: 0.55, delay: 0.14, ease: EASE_PAGE_SETTLE }}
        />

        {/* 2. Simple pendulum */}
        <g transform="translate(140, 0)">
          <motion.line
            x1="36"
            y1="22"
            x2="104"
            y2="22"
            stroke="#1a1a1a"
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.58, delay: 0.18, ease: EASE_PAGE_SETTLE }}
          />
          <motion.line
            x1="70"
            y1="22"
            x2="70"
            y2="96"
            stroke="rgba(13,13,13,0.22)"
            strokeWidth="1.4"
            strokeDasharray="3 3"
            initial={dashInitial}
            animate={dashAnimate}
            transition={{ duration: 0.62, delay: 0.28, ease: EASE_PAGE_SETTLE }}
          />
          {/* Swing arc */}
          <motion.path
            d="M39.3,71.2 A58,58 0 0,0 100.7,71.2"
            fill="none"
            stroke="rgba(13,13,13,0.25)"
            strokeWidth="1.4"
            strokeDasharray="3 3"
            initial={dashInitial}
            animate={dashAnimate}
            transition={{ duration: 0.72, delay: 0.34, ease: EASE_PAGE_SETTLE }}
          />
          {/* Rest bob ghost */}
          <motion.circle
            cx="70"
            cy="80"
            r="8"
            fill="none"
            stroke="rgba(13,13,13,0.26)"
            strokeWidth="1.4"
            strokeDasharray="2 2"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.35, delay: 0.45, ease: EASE_PAGE_SETTLE }}
          />
          {/* Displaced string + bob */}
          <motion.line
            x1="70"
            y1="22"
            x2="99"
            y2="72.2"
            stroke="#1a1a1a"
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.62, delay: 0.38, ease: EASE_PAGE_SETTLE }}
          />
          <motion.circle
            cx="70"
            cy="22"
            r="3"
            fill="#0075de"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.24, delay: 0.34, ease: EASE_PAGE_SETTLE }}
          />
          <motion.circle
            cx="99"
            cy="72.2"
            r="9"
            fill="#ffffff"
            stroke="#1a1a1a"
            strokeWidth="1.5"
            initial={shouldDraw ? { pathLength: 0, fillOpacity: 0, opacity: 0 } : false}
            animate={
              active
                ? { pathLength: 1, fillOpacity: 1, opacity: 1 }
                : { pathLength: 0, fillOpacity: 0, opacity: 0 }
            }
            transition={{
              pathLength: { duration: 0.5, delay: 0.56, ease: EASE_PAGE_SETTLE },
              fillOpacity: { duration: 0.24, delay: 0.72, ease: EASE_PAGE_SETTLE },
              opacity: { duration: 0.2, delay: 0.56 },
            }}
          />
          {/* Tension arrow (Sticker Teal) */}
          <motion.line
            x1="93.5"
            y1="62.7"
            x2="83.5"
            y2="45.4"
            stroke="#2a9d99"
            strokeWidth="2"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.42, delay: 0.82, ease: EASE_PAGE_SETTLE }}
          />
          <motion.path
            d="M82,42.8 L87.8,46.4 L82.2,49.6 Z"
            fill="#2a9d99"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.2, delay: 1.06, ease: EASE_PAGE_SETTLE }}
          />
          {/* Tangential restoring arrow (Sticker Orange) */}
          <motion.line
            x1="89.5"
            y1="77.7"
            x2="77.5"
            y2="84.6"
            stroke="#dd5b00"
            strokeWidth="2"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.42, delay: 0.88, ease: EASE_PAGE_SETTLE }}
          />
          <motion.path
            d="M75,86.1 L81.8,85.9 L78.6,80.3 Z"
            fill="#dd5b00"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.2, delay: 1.12, ease: EASE_PAGE_SETTLE }}
          />
          <text
            x="70"
            y="124"
            textAnchor="middle"
            fill="#31302e"
            fontSize="13.5"
            fontWeight="600"
            fontFamily='"Inter", -apple-system, system-ui, sans-serif'
          >
            Simple pendulum
          </text>
        </g>

        {/* Divider */}
        <motion.line
          x1="280"
          y1="16"
          x2="280"
          y2="126"
          stroke="#e6e6e6"
          strokeWidth="1"
          initial={drawInitial}
          animate={drawAnimate}
          transition={{ duration: 0.55, delay: 0.28, ease: EASE_PAGE_SETTLE }}
        />

        {/* 3. Projectile motion */}
        <g transform="translate(280, 0)">
          <motion.line
            x1="16"
            y1="98"
            x2="124"
            y2="98"
            stroke="#1a1a1a"
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.6, delay: 0.32, ease: EASE_PAGE_SETTLE }}
          />
          <motion.path
            d="M22,98 Q70,-10 118,98"
            fill="none"
            stroke="rgba(13,13,13,0.28)"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            initial={shouldDraw ? { strokeDashoffset: 165, opacity: 0 } : false}
            animate={
              active
                ? { strokeDashoffset: 0, opacity: 1 }
                : { strokeDashoffset: 165, opacity: 0 }
            }
            transition={{ duration: 0.85, delay: 0.42, ease: EASE_PAGE_SETTLE }}
          />
          {/* Launch vector (Sticker Teal) */}
          <motion.line
            x1="22"
            y1="98"
            x2="33.4"
            y2="72.4"
            stroke="#2a9d99"
            strokeWidth="2"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.46, delay: 0.68, ease: EASE_PAGE_SETTLE }}
          />
          <motion.path
            d="M34.5,70 L29.1,74.2 L34.9,76.8 Z"
            fill="#2a9d99"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.2, delay: 0.96, ease: EASE_PAGE_SETTLE }}
          />
          {/* Apex ball */}
          <motion.circle
            cx="70"
            cy="44"
            r="5.5"
            fill="#ffffff"
            stroke="#1a1a1a"
            strokeWidth="1.5"
            initial={shouldDraw ? { pathLength: 0, fillOpacity: 0, opacity: 0 } : false}
            animate={
              active
                ? { pathLength: 1, fillOpacity: 1, opacity: 1 }
                : { pathLength: 0, fillOpacity: 0, opacity: 0 }
            }
            transition={{
              pathLength: { duration: 0.44, delay: 0.78, ease: EASE_PAGE_SETTLE },
              fillOpacity: { duration: 0.22, delay: 0.92, ease: EASE_PAGE_SETTLE },
              opacity: { duration: 0.2, delay: 0.78 },
            }}
          />
          {/* Apex vx arrow (Sticker Teal) */}
          <motion.line
            x1="77.5"
            y1="44"
            x2="96"
            y2="44"
            stroke="#2a9d99"
            strokeWidth="2"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.42, delay: 0.92, ease: EASE_PAGE_SETTLE }}
          />
          <motion.path
            d="M99,44 L93,40.8 L93,47.2 Z"
            fill="#2a9d99"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.2, delay: 1.18, ease: EASE_PAGE_SETTLE }}
          />
          {/* Gravity g arrow (Sticker Orange) */}
          <motion.line
            x1="70"
            y1="51.5"
            x2="70"
            y2="70"
            stroke="#dd5b00"
            strokeWidth="2"
            strokeLinecap="round"
            initial={drawInitial}
            animate={drawAnimate}
            transition={{ duration: 0.42, delay: 0.96, ease: EASE_PAGE_SETTLE }}
          />
          <motion.path
            d="M70,73 L66.8,67 L73.2,67 Z"
            fill="#dd5b00"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.2, delay: 1.22, ease: EASE_PAGE_SETTLE }}
          />
          {/* Origin & range focal markers (Notion Blue) */}
          <motion.circle
            cx="22"
            cy="98"
            r="3"
            fill="#0075de"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.24, delay: 0.56, ease: EASE_PAGE_SETTLE }}
          />
          <motion.circle
            cx="118"
            cy="98"
            r="3"
            fill="#0075de"
            initial={fadeInitial}
            animate={fadeAnimate}
            transition={{ duration: 0.24, delay: 1.05, ease: EASE_PAGE_SETTLE }}
          />
          <text
            x="70"
            y="124"
            textAnchor="middle"
            fill="#31302e"
            fontSize="13.5"
            fontWeight="600"
            fontFamily='"Inter", -apple-system, system-ui, sans-serif'
          >
            Projectile motion
          </text>
        </g>
      </svg>
    </div>
  );
}
