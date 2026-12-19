export interface ArchetypeSketchStripProps {
  className?: string;
}

export function ArchetypeSketchStrip({ className = '' }: Readonly<ArchetypeSketchStripProps> = {}) {
  return (
    <div className={`graph-surface overflow-hidden rounded-lg border border-rule p-4 ${className}`.trim()}>
      <svg
        viewBox="0 0 420 140"
        className="block h-auto w-full"
        role="img"
        aria-label="Hand-drawn style diagrams of an inclined plane, simple pendulum, and projectile motion with force arrows"
      >
        {/* 1. Inclined plane */}
        <g>
          <line x1="16" y1="98" x2="124" y2="98" stroke="#172a36" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M22,98 L116,36 L116,98 Z"
            fill="rgba(23,42,54,0.06)"
            stroke="#172a36"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Block */}
          <g transform="translate(71, 55) rotate(-33.4)">
            <rect x="-14" y="-9" width="28" height="18" rx="2" fill="#fbf8f1" stroke="#172a36" strokeWidth="1.5" />
          </g>
          {/* Normal arrow */}
          <line x1="65" y1="45.8" x2="54.5" y2="29.8" stroke="#3c6e52" strokeWidth="2" strokeLinecap="round" />
          <path d="M53,27.5 L59,30.7 L53.6,34.3 Z" fill="#3c6e52" />
          {/* mg sin theta arrow */}
          <line x1="57.6" y1="63.8" x2="41.5" y2="74.4" stroke="#a05e37" strokeWidth="2" strokeLinecap="round" />
          <path d="M39.2,75.9 L46,75.3 L42.4,69.9 Z" fill="#a05e37" />
          {/* Weight mg arrow */}
          <line x1="71" y1="68" x2="71" y2="87" stroke="#172a36" strokeWidth="2" strokeLinecap="round" />
          <path d="M71,90 L67.8,84 L74.2,84 Z" fill="#172a36" />
          <text
            x="70"
            y="124"
            textAnchor="middle"
            fill="#172a36"
            fontSize="11"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            Inclined plane
          </text>
        </g>

        {/* Divider */}
        <line x1="140" y1="16" x2="140" y2="126" stroke="rgba(23,42,54,0.14)" strokeWidth="1" />

        {/* 2. Simple pendulum */}
        <g transform="translate(140, 0)">
          <line x1="36" y1="22" x2="104" y2="22" stroke="#172a36" strokeWidth="1.5" strokeLinecap="round" />
          <line
            x1="70"
            y1="22"
            x2="70"
            y2="96"
            stroke="rgba(23,42,54,0.28)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          {/* Swing arc */}
          <path
            d="M39.3,71.2 A58,58 0 0,0 100.7,71.2"
            fill="none"
            stroke="rgba(23,42,54,0.28)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          {/* Rest bob ghost */}
          <circle
            cx="70"
            cy="80"
            r="8"
            fill="none"
            stroke="rgba(23,42,54,0.3)"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />
          {/* Displaced string + bob */}
          <line x1="70" y1="22" x2="99" y2="72.2" stroke="#172a36" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="70" cy="22" r="2.5" fill="#172a36" />
          <circle cx="99" cy="72.2" r="9" fill="#fbf8f1" stroke="#172a36" strokeWidth="1.5" />
          {/* Tension arrow */}
          <line x1="93.5" y1="62.7" x2="83.5" y2="45.4" stroke="#3c6e52" strokeWidth="2" strokeLinecap="round" />
          <path d="M82,42.8 L87.8,46.4 L82.2,49.6 Z" fill="#3c6e52" />
          {/* Tangential restoring arrow */}
          <line x1="89.5" y1="77.7" x2="77.5" y2="84.6" stroke="#a05e37" strokeWidth="2" strokeLinecap="round" />
          <path d="M75,86.1 L81.8,85.9 L78.6,80.3 Z" fill="#a05e37" />
          <text
            x="70"
            y="124"
            textAnchor="middle"
            fill="#172a36"
            fontSize="11"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            Simple pendulum
          </text>
        </g>

        {/* Divider */}
        <line x1="280" y1="16" x2="280" y2="126" stroke="rgba(23,42,54,0.14)" strokeWidth="1" />

        {/* 3. Projectile motion */}
        <g transform="translate(280, 0)">
          <line x1="16" y1="98" x2="124" y2="98" stroke="#172a36" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M22,98 Q70,-10 118,98"
            fill="none"
            stroke="rgba(23,42,54,0.35)"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          {/* Launch vector */}
          <line x1="22" y1="98" x2="33.4" y2="72.4" stroke="#3c6e52" strokeWidth="2" strokeLinecap="round" />
          <path d="M34.5,70 L29.1,74.2 L34.9,76.8 Z" fill="#3c6e52" />
          {/* Apex ball */}
          <circle cx="70" cy="44" r="5.5" fill="#fbf8f1" stroke="#172a36" strokeWidth="1.5" />
          {/* Apex vx arrow */}
          <line x1="77.5" y1="44" x2="96" y2="44" stroke="#3c6e52" strokeWidth="2" strokeLinecap="round" />
          <path d="M99,44 L93,40.8 L93,47.2 Z" fill="#3c6e52" />
          {/* Gravity g arrow */}
          <line x1="70" y1="51.5" x2="70" y2="70" stroke="#a05e37" strokeWidth="2" strokeLinecap="round" />
          <path d="M70,73 L66.8,67 L73.2,67 Z" fill="#a05e37" />
          {/* Origin & range markers */}
          <circle cx="22" cy="98" r="2.8" fill="#172a36" />
          <circle cx="118" cy="98" r="2.8" fill="#3c6e52" />
          <text
            x="70"
            y="124"
            textAnchor="middle"
            fill="#172a36"
            fontSize="11"
            fontWeight="500"
            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
          >
            Projectile motion
          </text>
        </g>
      </svg>
    </div>
  );
}
