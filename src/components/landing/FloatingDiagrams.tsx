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
  const pencilY = useTransform(scrollYProgress, [0, 1], [0, -22]);
  const eqForceY = useTransform(scrollYProgress, [0, 1], [0, 18]);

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

      {/* Top-center-right: Floating Hand-Drawn Drafting Pencil in open space above diagram card */}
      <motion.div
        style={inView ? { y: pencilY } : undefined}
        className="hidden md:block absolute left-[52%] top-16 w-24 text-slate-700 opacity-[0.24] xl:left-[53%] xl:top-16 xl:w-28 xl:opacity-[0.32]"
      >
        <PencilDoodleSvg floatClass={inView ? 'sketch-float-b' : ''} />
      </motion.div>

      {/* Lower-center: Floating Force Equation F = m·a in open gap between CTAs and card */}
      <motion.div
        style={inView ? { y: eqForceY } : undefined}
        className="hidden lg:block absolute left-[38%] bottom-6 w-32 text-slate-700 opacity-[0.22] xl:left-[39%] xl:bottom-8 xl:w-36 xl:opacity-[0.3]"
      >
        <EquationForceSvg floatClass={inView ? 'sketch-float-c' : ''} />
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
        <div className="hidden md:block absolute left-[52%] top-16 w-24 text-slate-700 opacity-[0.24] xl:left-[53%] xl:top-16 xl:w-28 xl:opacity-[0.32]">
          <PencilDoodleSvg floatClass="" />
        </div>
        <div className="hidden lg:block absolute left-[38%] bottom-6 w-32 text-slate-700 opacity-[0.22] xl:left-[39%] xl:bottom-8 xl:w-36 xl:opacity-[0.3]">
          <EquationForceSvg floatClass="" />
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
        {/* Upper-right (Sandbox band): Hand-drawn Ohm's Law equation V = I·R */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-a"
          rangeY={[-22, 24]}
          className="hidden md:block absolute right-3 top-[18%] w-32 text-slate-700 opacity-[0.2] min-[1400px]:right-6 min-[1400px]:w-40 min-[1400px]:opacity-[0.28]"
        >
          {(svgFloat) => <EquationOhmSvg floatClass={svgFloat} />}
        </PageParallaxDoodle>

        {/* Upper-left (Sandbox band): Glowing lightbulb sketch */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-c"
          rangeY={[22, -22]}
          className="hidden md:block absolute left-3 top-[24%] w-20 text-slate-700 opacity-[0.18] min-[1400px]:left-5 min-[1400px]:w-24 min-[1400px]:opacity-[0.26]"
        >
          {(svgFloat) => <LightbulbDoodleSvg floatClass={svgFloat} />}
        </PageParallaxDoodle>

        {/* Mid-page left: Hand-drawn Inclined Plane free-body diagram */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-b"
          rangeY={[32, -32]}
          className="hidden lg:block absolute left-2 top-[38%] w-32 text-slate-700 opacity-[0.16] min-[1400px]:left-4 min-[1400px]:w-40 min-[1400px]:opacity-[0.25]"
        >
          {(svgFloat) => <InclineDoodleSvg floatClass={svgFloat} />}
        </PageParallaxDoodle>

        {/* Mid-page right (Pipeline band): Drafting Protractor doodle */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-a"
          rangeY={[24, -28]}
          className="hidden md:block absolute right-4 top-[44%] w-28 text-slate-700 opacity-[0.18] min-[1400px]:right-7 min-[1400px]:w-36 min-[1400px]:opacity-[0.26]"
        >
          {(svgFloat) => <ProtractorDoodleSvg floatClass={svgFloat} />}
        </PageParallaxDoodle>

        {/* Mid-page right: Hand-drawn Pulley / Atwood sketch */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-c"
          rangeY={[-26, 30]}
          className="hidden lg:block absolute right-3 top-[59%] w-28 text-slate-700 opacity-[0.16] min-[1400px]:right-6 min-[1400px]:w-32 min-[1400px]:opacity-[0.25]"
        >
          {(svgFloat) => <PulleyDoodleSvg floatClass={svgFloat} />}
        </PageParallaxDoodle>

        {/* Lower-left (Comparison band): Floating Incline Equation */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-b"
          rangeY={[-20, 22]}
          className="hidden md:block absolute left-3 top-[68%] w-36 text-slate-700 opacity-[0.18] min-[1400px]:left-6 min-[1400px]:w-44 min-[1400px]:opacity-[0.27]"
        >
          {(svgFloat) => <EquationInclineSvg floatClass={svgFloat} />}
        </PageParallaxDoodle>

        {/* Lower-left: Hand-drawn Sine Wave / Oscillation */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-a"
          rangeY={[26, -26]}
          className="hidden lg:block absolute left-3 top-[82%] w-32 text-slate-700 opacity-[0.16] min-[1400px]:left-5 min-[1400px]:w-40 min-[1400px]:opacity-[0.25]"
        >
          {(svgFloat) => <SineWaveDoodleSvg floatClass={svgFloat} />}
        </PageParallaxDoodle>

        {/* Lower-right (Architecture band): Floating Drafting Pencil */}
        <PageParallaxDoodle
          allowAmbientEffects={allowAmbientEffects}
          floatClass="sketch-float-b"
          rangeY={[20, -24]}
          className="hidden md:block absolute right-4 top-[86%] w-24 text-slate-700 opacity-[0.2] min-[1400px]:right-8 min-[1400px]:w-32 min-[1400px]:opacity-[0.28]"
        >
          {(svgFloat) => <PencilDoodleSvg floatClass={svgFloat} />}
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
      <text x="86" y="47" fill="#dd5b00" fontSize="13" fontFamily="IBM Plex Mono, monospace">
        θ
      </text>
      <text x="116" y="142" fill="#2a9d99" fontSize="13" fontFamily="IBM Plex Mono, monospace">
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
      <text x="64" y="114" fill="#2a9d99" fontSize="13" fontFamily="IBM Plex Mono, monospace">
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
      <text x="56" y="61" fill="#2a9d99" fontSize="13" fontFamily="IBM Plex Mono, monospace">
        v₀
      </text>
      <text x="129" y="53" fill="#2a9d99" fontSize="13" fontFamily="IBM Plex Mono, monospace">
        vₓ
      </text>
      <text x="97" y="81" fill="#dd5b00" fontSize="13" fontFamily="IBM Plex Mono, monospace">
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
      <text
        x="65"
        y="117"
        textAnchor="middle"
        fill="currentColor"
        fontSize="13"
        fontFamily="IBM Plex Mono, monospace"
      >
        m
      </text>
      <path
        d="M98 96 L 98 128 M94 102 L 98 96 L 102 102 M94 122 L 98 128 L 102 122"
        stroke="#0075de"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="105" y="117" fill="#0075de" fontSize="13" fontFamily="IBM Plex Mono, monospace">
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
      <text x="58" y="29" fill="#2a9d99" fontSize="13" fontFamily="IBM Plex Mono, monospace">
        N
      </text>
      <text x="18" y="100" fill="#dd5b00" fontSize="13" fontFamily="IBM Plex Mono, monospace">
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
      <text
        x="52"
        y="111"
        textAnchor="middle"
        fill="#0075de"
        fontSize="12.5"
        fontFamily="IBM Plex Mono, monospace"
      >
        m₁
      </text>
      <text
        x="88"
        y="136"
        textAnchor="middle"
        fill="#dd5b00"
        fontSize="12.5"
        fontFamily="IBM Plex Mono, monospace"
      >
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
      <text x="58" y="34" fill="#dd5b00" fontSize="13" fontFamily="IBM Plex Mono, monospace">
        A
      </text>
      <text x="148" y="69" fill="currentColor" fontSize="12.5" fontFamily="IBM Plex Mono, monospace">
        t
      </text>
    </svg>
  );
}

function PencilDoodleSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 150 92"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      {/* Subtle graphite sketch trail behind tip */}
      <path
        d="M14 78 Q 34 68, 52 76 T 94 70"
        stroke="#0075de"
        strokeWidth="1.5"
        strokeDasharray="3 4"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Rotated drafting pencil body */}
      <g transform="translate(26, 56) rotate(-26)">
        {/* Sharpened wood cone & graphite nib */}
        <path
          d="M0 10 L 18 2 L 18 18 Z"
          fill="#fff8e6"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M0 10 L 7 7 L 7 13 Z" fill="currentColor" />
        {/* Hexagonal pencil shaft */}
        <rect
          x="18"
          y="2"
          width="74"
          height="16"
          rx="1.5"
          fill="#ffffff"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M18 7.5 H92 M18 12.5 H92"
          stroke="#e89c17"
          strokeWidth="1.35"
          opacity="0.85"
        />
        {/* Metallic ferrule */}
        <rect
          x="92"
          y="2"
          width="11"
          height="16"
          fill="#eef6fd"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path d="M95.5 2 V18 M99.5 2 V18" stroke="currentColor" strokeWidth="1" opacity="0.55" />
        {/* Eraser cap */}
        <path
          d="M103 2 H112 Q 116 2, 116 6 V14 Q 116 18, 112 18 H103 Z"
          fill="#fff4ec"
          stroke="#dd5b00"
          strokeWidth="1.6"
        />
      </g>
    </svg>
  );
}

function EquationForceSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 176 74"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      {/* Vector arrows above F and a */}
      <path
        d="M22 14 H36 M33 11 L 37 14 L 33 17"
        stroke="#dd5b00"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M102 14 H116 M113 11 L 117 14 L 113 17"
        stroke="#2a9d99"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="22"
        y="37"
        fill="currentColor"
        fontSize="21"
        fontWeight="600"
        fontFamily="IBM Plex Mono, monospace"
      >
        F = m · a
      </text>
      {/* Hand-drawn underline */}
      <path
        d="M18 46 Q 74 42, 134 46"
        stroke="#e89c17"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <text
        x="22"
        y="64"
        fill="#2a9d99"
        fontSize="13"
        fontFamily="IBM Plex Mono, monospace"
      >
        ΣF_net · N
      </text>
    </svg>
  );
}

function EquationOhmSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 178 86"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      <text
        x="18"
        y="30"
        fill="currentColor"
        fontSize="20"
        fontWeight="600"
        fontFamily="IBM Plex Mono, monospace"
      >
        V = I · R
      </text>
      {/* Mini resistor zigzag flourish */}
      <path
        d="M18 44 H42 L 47 37 L 54 51 L 61 37 L 68 51 L 75 37 L 80 44 H118"
        stroke="#dd5b00"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="18"
        y="71"
        fill="#0075de"
        fontSize="13.5"
        fontFamily="IBM Plex Mono, monospace"
      >
        P = V × I
      </text>
    </svg>
  );
}

function EquationInclineSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 218 76"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      <text
        x="12"
        y="30"
        fill="currentColor"
        fontSize="15.5"
        fontWeight="600"
        fontFamily="IBM Plex Mono, monospace"
      >
        a = g(sin θ − μ cos θ)
      </text>
      <path
        d="M12 41 Q 108 37, 204 42"
        stroke="#2a9d99"
        strokeWidth="1.6"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
      <text
        x="12"
        y="62"
        fill="#dd5b00"
        fontSize="13"
        fontFamily="IBM Plex Mono, monospace"
      >
        T = 2π √(L/g)
      </text>
    </svg>
  );
}

function ProtractorDoodleSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 160 104"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      {/* Semi-circular protractor arc */}
      <path
        d="M18 82 A 62 62 0 0 1 142 82 Z"
        fill="#ffffff"
        fillOpacity="0.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M42 82 A 38 38 0 0 1 118 82"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeDasharray="3 3"
        opacity="0.6"
      />
      {/* Degree ticks */}
      <path
        d="M80 20 V30 M49 28 L 54 36 M111 28 L 106 36 M26 51 L 34 56 M134 51 L 126 56"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Highlighted 35° angle ray */}
      <path
        d="M80 82 L 130 46"
        stroke="#dd5b00"
        strokeWidth="1.8"
        strokeDasharray="4 3"
        strokeLinecap="round"
      />
      <circle cx="80" cy="82" r="3" fill="#0075de" />
      <text
        x="96"
        y="74"
        fill="#dd5b00"
        fontSize="13"
        fontFamily="IBM Plex Mono, monospace"
      >
        θ
      </text>
    </svg>
  );
}

function LightbulbDoodleSvg({ floatClass }: Readonly<{ floatClass: string }>) {
  return (
    <svg
      viewBox="0 0 104 128"
      fill="none"
      className={`block h-auto w-full ${floatClass}`.trim()}
    >
      {/* Warm marigold rays */}
      <path
        d="M52 8 V19 M18 24 L 26 32 M86 24 L 78 32 M10 56 H21 M83 56 H94"
        stroke="#e89c17"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Glass envelope */}
      <path
        d="M52 26 C 34 26, 24 39, 24 54 C 24 66, 32 74, 37 83 H67 C 72 74, 80 66, 80 54 C 80 39, 70 26, 52 26 Z"
        fill="#fff8e6"
        fillOpacity="0.55"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Filament coil */}
      <path
        d="M44 83 V62 L 48 55 L 52 62 L 56 55 L 60 62 V83"
        stroke="#dd5b00"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Screw base */}
      <path
        d="M39 91 H65 M41 98 H63 M45 105 H59"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
