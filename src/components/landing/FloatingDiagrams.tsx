import { type ReactNode, useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useInViewport, useMotionCapabilities } from '../../lib/motion';

function AmbientLabMotionLights() {
  const { scrollYProgress } = useScroll();

  const marigoldX = useTransform(scrollYProgress, [0, 0.5, 1], ['8%', '-12%', '4%']);
  const marigoldY = useTransform(scrollYProgress, [0, 0.5, 1], ['-8%', '16%', '34%']);
  const tealX = useTransform(scrollYProgress, [0, 0.5, 1], ['-10%', '12%', '-6%']);
  const tealY = useTransform(scrollYProgress, [0, 0.5, 1], ['18%', '2%', '-14%']);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      <motion.div
        style={{
          x: marigoldX,
          y: marigoldY,
          background:
            'radial-gradient(circle, rgba(232, 156, 23, 0.14) 0%, rgba(232, 156, 23, 0.05) 44%, transparent 72%)',
        }}
        className="absolute -top-24 right-[-8%] h-[30rem] w-[30rem] rounded-full sm:h-[38rem] sm:w-[38rem]"
      />
      <motion.div
        style={{
          x: tealX,
          y: tealY,
          background:
            'radial-gradient(circle, rgba(42, 157, 153, 0.13) 0%, rgba(0, 117, 222, 0.04) 46%, transparent 72%)',
        }}
        className="absolute bottom-[-12%] left-[-10%] h-[28rem] w-[28rem] rounded-full sm:h-[36rem] sm:w-[36rem]"
      />
    </div>
  );
}

/**
 * Scroll-linked warm marigold & drafting-teal ambient lab lighting.
 * Disabled on low-memory devices; paused (static, zero JS listeners) when tab is hidden
 * or prefers-reduced-motion is active. Opacity stays ~0.14 so text contrast is unaffected.
 */
export function AmbientLabBackground() {
  const { allowAmbientEffects, isLowEndDevice } = useMotionCapabilities();

  if (isLowEndDevice) {
    return null;
  }

  if (!allowAmbientEffects) {
    return (
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
        aria-hidden="true"
      >
        <div
          style={{
            background:
              'radial-gradient(circle, rgba(232, 156, 23, 0.11) 0%, rgba(232, 156, 23, 0.03) 44%, transparent 72%)',
          }}
          className="absolute -top-24 right-[-8%] h-[30rem] w-[30rem] rounded-full sm:h-[38rem] sm:w-[38rem]"
        />
        <div
          style={{
            background:
              'radial-gradient(circle, rgba(42, 157, 153, 0.1) 0%, rgba(0, 117, 222, 0.03) 46%, transparent 72%)',
          }}
          className="absolute bottom-[-12%] left-[-10%] h-[28rem] w-[28rem] rounded-full sm:h-[36rem] sm:w-[36rem]"
        />
      </div>
    );
  }

  return <AmbientLabMotionLights />;
}

function PageParallaxDoodleMotion({
  className,
  floatClass,
  rangeY,
  children,
}: Readonly<{
  className: string;
  floatClass: 'sketch-float-a' | 'sketch-float-b' | 'sketch-float-c';
  rangeY: readonly [number, number];
  children: (svgFloatClass: string) => ReactNode;
}>) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInViewport(ref, '140px 0px');

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [rangeY[0], rangeY[1]]);

  return (
    <motion.div
      ref={ref}
      style={inView ? { y } : undefined}
      className={className}
    >
      {children(inView ? floatClass : '')}
    </motion.div>
  );
}

function PageParallaxDoodle({
  className,
  floatClass,
  rangeY,
  allowAmbientEffects,
  children,
}: Readonly<{
  className: string;
  floatClass: 'sketch-float-a' | 'sketch-float-b' | 'sketch-float-c';
  rangeY: readonly [number, number];
  allowAmbientEffects: boolean;
  children: (svgFloatClass: string) => ReactNode;
}>) {
  if (!allowAmbientEffects) {
    return <div className={className}>{children('')}</div>;
  }

  return (
    <PageParallaxDoodleMotion
      className={className}
      floatClass={floatClass}
      rangeY={rangeY}
    >
      {children}
    </PageParallaxDoodleMotion>
  );
}

function HeroFloatingDiagramsAnimated() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inView = useInViewport(containerRef, '120px 0px');

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const pendulumY = useTransform(scrollYProgress, [0, 1], [0, -28]);
  const circuitY = useTransform(scrollYProgress, [0, 1], [0, 24]);
  const projectileY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const springY = useTransform(scrollYProgress, [0, 1], [0, 22]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Top-left: Hand-drawn Simple Pendulum */}
      <motion.div
        style={inView ? { y: pendulumY } : undefined}
        className="hidden md:block absolute left-3 top-6 w-24 text-slate-700 opacity-[0.18] xl:left-4 xl:top-16 xl:w-32 xl:opacity-[0.28] min-[1440px]:left-8 min-[1440px]:w-36"
      >
        <PendulumDoodleSvg floatClass={inView ? 'sketch-float-a' : ''} />
      </motion.div>

      {/* Bottom-left: Hand-drawn Series Circuit */}
      <motion.div
        style={inView ? { y: circuitY } : undefined}
        className="hidden lg:block absolute left-2 bottom-8 w-32 text-slate-700 opacity-[0.18] xl:left-3 xl:bottom-14 xl:w-36 xl:opacity-[0.27] min-[1440px]:left-7 min-[1440px]:w-40"
      >
        <CircuitDoodleSvg floatClass={inView ? 'sketch-float-b' : ''} />
      </motion.div>

      {/* Top-right: Hand-drawn Projectile Parabola */}
      <motion.div
        style={inView ? { y: projectileY } : undefined}
        className="hidden md:block absolute right-3 top-4 w-32 text-slate-700 opacity-[0.2] xl:right-4 xl:top-16 xl:w-40 xl:opacity-[0.29] min-[1440px]:right-7 min-[1440px]:w-44"
      >
        <ProjectileDoodleSvg floatClass={inView ? 'sketch-float-c' : ''} />
      </motion.div>

      {/* Bottom-right: Hand-drawn Spring-Mass Oscillator */}
      <motion.div
        style={inView ? { y: springY } : undefined}
        className="hidden lg:block absolute right-3 bottom-6 w-24 text-slate-700 opacity-[0.18] xl:right-6 xl:bottom-12 xl:w-28 xl:opacity-[0.27] min-[1440px]:right-10 min-[1440px]:w-32"
      >
        <SpringDoodleSvg floatClass={inView ? 'sketch-float-a' : ''} />
      </motion.div>
    </div>
  );
}

export function HeroFloatingDiagrams() {
  const { allowAmbientEffects } = useMotionCapabilities();

  if (!allowAmbientEffects) {
    return (
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden select-none"
        aria-hidden="true"
      >
        <div className="hidden md:block absolute left-3 top-6 w-24 text-slate-700 opacity-[0.18] xl:left-4 xl:top-16 xl:w-32 xl:opacity-[0.28] min-[1440px]:left-8 min-[1440px]:w-36">
          <PendulumDoodleSvg floatClass="" />
        </div>
        <div className="hidden lg:block absolute left-2 bottom-8 w-32 text-slate-700 opacity-[0.18] xl:left-3 xl:bottom-14 xl:w-36 xl:opacity-[0.27] min-[1440px]:left-7 min-[1440px]:w-40">
          <CircuitDoodleSvg floatClass="" />
        </div>
        <div className="hidden md:block absolute right-3 top-4 w-32 text-slate-700 opacity-[0.2] xl:right-4 xl:top-16 xl:w-40 xl:opacity-[0.29] min-[1440px]:right-7 min-[1440px]:w-44">
          <ProjectileDoodleSvg floatClass="" />
        </div>
        <div className="hidden lg:block absolute right-3 bottom-6 w-24 text-slate-700 opacity-[0.18] xl:right-6 xl:bottom-12 xl:w-28 xl:opacity-[0.27] min-[1440px]:right-10 min-[1440px]:w-32">
          <SpringDoodleSvg floatClass="" />
        </div>
      </div>
    );
  }

  return <HeroFloatingDiagramsAnimated />;
}

export function PageFloatingDiagrams() {
  const { allowAmbientEffects } = useMotionCapabilities();

  return (
    <>
      <AmbientLabBackground />

      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
        aria-hidden="true"
      >
        {/* Mid-page left: Hand-drawn Inclined Plane free-body diagram */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-b"
          rangeY={[32, -32]}
          className="hidden lg:block absolute left-2 top-[34%] w-32 text-slate-700 opacity-[0.16] min-[1400px]:left-4 min-[1400px]:w-40 min-[1400px]:opacity-[0.25]"
        >
          {(svgFloat) => <InclineDoodleSvg floatClass={svgFloat} />}
        </PageParallaxDoodle>

        {/* Mid-page right: Hand-drawn Pulley / Atwood sketch */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-c"
          rangeY={[-26, 30]}
          className="hidden lg:block absolute right-3 top-[55%] w-28 text-slate-700 opacity-[0.16] min-[1400px]:right-6 min-[1400px]:w-32 min-[1400px]:opacity-[0.25]"
        >
          {(svgFloat) => <PulleyDoodleSvg floatClass={svgFloat} />}
        </PageParallaxDoodle>

        {/* Lower-left: Hand-drawn Sine Wave / Oscillation */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-a"
          rangeY={[26, -26]}
          className="hidden lg:block absolute left-3 top-[78%] w-32 text-slate-700 opacity-[0.16] min-[1400px]:left-5 min-[1400px]:w-40 min-[1400px]:opacity-[0.25]"
        >
          {(svgFloat) => <SineWaveDoodleSvg floatClass={svgFloat} />}
        </PageParallaxDoodle>
      </div>
    </>
  );
}

function PendulumDoodleSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 150 155"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      <path
        d="M28 18 Q 72 16 118 19"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M36 17 L 30 9 M52 17 L 46 9 M68 17 L 62 9 M84 17 L 78 9 M100 17 L 94 9"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path
        d="M73 19 L 73 128"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="4 4"
        opacity="0.55"
      />
      <path
        d="M35 103 Q 74 134 116 98"
        stroke="#0075de"
        strokeWidth="1.4"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
      <path
        d="M73 19 Q 88 58 106 96"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M73 58 A 38 38 0 0 0 90 54"
        stroke="#dd5b00"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle
        cx="109"
        cy="104"
        r="13"
        fill="#ffffff"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M109 117 L 109 144 M109 144 L 104 137 M109 144 L 114 137"
        stroke="#2a9d99"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="86" y="47" fill="#dd5b00" fontSize="12" fontFamily="IBM Plex Mono, monospace">
        θ
      </text>
      <text x="116" y="142" fill="#2a9d99" fontSize="11" fontFamily="IBM Plex Mono, monospace">
        mg
      </text>
    </svg>
  );
}

function CircuitDoodleSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 170 120"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      <path
        d="M24 28 Q 84 26 144 28 L 145 50 M145 86 L 144 96 Q 86 98 24 96 L 23 70 M23 50 L 24 28"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13 50 L 34 50 M18 60 L 29 60 M13 69 L 34 69"
        stroke="#0075de"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M54 27 L 60 18 L 68 35 L 76 18 L 84 35 L 92 18 L 98 27"
        fill="#ffffff"
        stroke="#dd5b00"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="145"
        cy="68"
        r="15"
        fill="#ffffff"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M139 68 Q 145 59 151 68 M145 56 L 145 52 M157 60 L 161 57 M157 76 L 161 79"
        stroke="#dd5b00"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M66 96 L 92 96 M86 91 L 93 96 L 86 101"
        stroke="#2a9d99"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="69" y="114" fill="#2a9d99" fontSize="11" fontFamily="IBM Plex Mono, monospace">
        I = V/R
      </text>
    </svg>
  );
}

function ProjectileDoodleSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 185 130"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      <path
        d="M14 106 Q 94 104 172 106"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M24 105 Q 92 -8 158 105"
        stroke="#0075de"
        strokeWidth="1.9"
        strokeDasharray="5 4"
        strokeLinecap="round"
      />
      <path
        d="M24 105 L 54 62 M46 64 L 54 62 L 54 70"
        stroke="#2a9d99"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="91"
        cy="49"
        r="6.5"
        fill="#ffffff"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M98 49 L 126 49 M120 45 L 126 49 L 120 53"
        stroke="#2a9d99"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M91 56 L 91 80 M87 74 L 91 80 L 95 74"
        stroke="#dd5b00"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="56" y="61" fill="#2a9d99" fontSize="11" fontFamily="IBM Plex Mono, monospace">
        v₀
      </text>
      <text x="129" y="53" fill="#2a9d99" fontSize="11" fontFamily="IBM Plex Mono, monospace">
        vₓ
      </text>
      <text x="97" y="81" fill="#dd5b00" fontSize="11" fontFamily="IBM Plex Mono, monospace">
        g
      </text>
    </svg>
  );
}

function SpringDoodleSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 130 150"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      <path
        d="M26 16 Q 64 14 104 16"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M65 16 L 65 28 L 51 35 L 79 44 L 51 53 L 79 62 L 51 71 L 79 80 L 65 87 L 65 96"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="45"
        y="96"
        width="40"
        height="32"
        rx="3"
        fill="#ffffff"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <text x="59" y="116" fill="currentColor" fontSize="12" fontFamily="IBM Plex Mono, monospace">
        m
      </text>
      <path
        d="M98 96 L 98 128 M94 102 L 98 96 L 102 102 M94 122 L 98 128 L 102 122"
        stroke="#0075de"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="105" y="116" fill="#0075de" fontSize="11" fontFamily="IBM Plex Mono, monospace">
        k
      </text>
    </svg>
  );
}

function InclineDoodleSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 180 130"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      <path
        d="M14 106 Q 92 104 166 106"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M28 105 L 146 34 L 146 105 Z"
        fill="rgba(0, 117, 222, 0.04)"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <g transform="translate(92, 62) rotate(-31)">
        <rect
          x="-19"
          y="-21"
          width="38"
          height="24"
          rx="2"
          fill="#ffffff"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      </g>
      <path
        d="M87 58 L 69 29 M69 37 L 69 29 L 76 32"
        stroke="#2a9d99"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M87 58 L 52 79 M60 79 L 52 79 L 56 72"
        stroke="#dd5b00"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="58" y="29" fill="#2a9d99" fontSize="11" fontFamily="IBM Plex Mono, monospace">
        N
      </text>
      <text x="20" y="99" fill="#dd5b00" fontSize="11" fontFamily="IBM Plex Mono, monospace">
        θ
      </text>
    </svg>
  );
}

function PulleyDoodleSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 140 160"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      <path
        d="M42 16 L 98 16 M70 16 L 70 40"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle
        cx="70"
        cy="48"
        r="18"
        fill="#ffffff"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle cx="70" cy="48" r="3" fill="currentColor" />
      <path
        d="M52 48 L 52 94 M88 48 L 88 118"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <rect
        x="39"
        y="94"
        width="26"
        height="24"
        rx="2.5"
        fill="#ffffff"
        stroke="#0075de"
        strokeWidth="1.8"
      />
      <rect
        x="74"
        y="118"
        width="28"
        height="26"
        rx="2.5"
        fill="#ffffff"
        stroke="#dd5b00"
        strokeWidth="1.8"
      />
      <text x="45" y="110" fill="#0075de" fontSize="10" fontFamily="IBM Plex Mono, monospace">
        m₁
      </text>
      <text x="81" y="135" fill="#dd5b00" fontSize="10" fontFamily="IBM Plex Mono, monospace">
        m₂
      </text>
    </svg>
  );
}

function SineWaveDoodleSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 180 96"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      <path
        d="M12 52 L 168 52 M24 14 L 24 88"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path
        d="M24 52 C 42 12, 66 12, 84 52 C 102 92, 126 92, 144 52 C 152 34, 158 28, 166 28"
        stroke="#0075de"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M54 22 L 54 52"
        stroke="#dd5b00"
        strokeWidth="1.4"
        strokeDasharray="3 3"
      />
      <text x="58" y="34" fill="#dd5b00" fontSize="11" fontFamily="IBM Plex Mono, monospace">
        A
      </text>
      <text x="148" y="68" fill="currentColor" fontSize="10" fontFamily="IBM Plex Mono, monospace">
        t
      </text>
    </svg>
  );
}
