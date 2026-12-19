export function ArchetypeSketchStrip() {
  return (
    <div className="graph-surface overflow-hidden rounded-lg border border-rule/40 p-3">
      <svg
        viewBox="0 0 420 128"
        className="block h-auto w-full"
        role="img"
        aria-label="Hand-drawn style diagrams of an inclined plane, simple pendulum, and projectile motion with force arrows"
      >
        {/* 1. Inclined Plane */}
        <g transform="translate(8, 12)">
          <line x1="8" y1="96" x2="118" y2="96" stroke="#172a36" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M18,96 L108,34 L108,96 Z" fill="rgba(23,42,54,0.06)" stroke="#172a36" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Block */}
          <g transform="translate(66, 56) rotate(-34.5)">
            <rect x="-15" y="-16" width="30" height="18" rx="1.5" fill="#fbf8f1" stroke="#172a36" strokeWidth="1.6" />
          </g>
          {/* mg sin theta arrow */}
          <line x1="63" y1="54" x2="36" y2="72" stroke="#a05e37" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M36,72 L44,72 L39,65 Z" fill="#a05e37" />
          {/* Normal arrow */}
          <line x1="63" y1="54" x2="49" y2="33" stroke="#3c6e52" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M49,33 L49,41 L56,37 Z" fill="#3c6e52" />
          {/* Weight mg */}
          <line x1="63" y1="54" x2="63" y2="86" stroke="#172a36" strokeWidth="1.5" strokeDasharray="3 3" />
          <text x="8" y="114" fill="#435560" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            inclined plane
          </text>
        </g>

        {/* Divider */}
        <line x1="140" y1="18" x2="140" y2="110" stroke="rgba(23,42,54,0.14)" strokeWidth="1" />

        {/* 2. Simple Pendulum */}
        <g transform="translate(150, 12)">
          <line x1="28" y1="14" x2="98" y2="14" stroke="#172a36" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="63" y1="14" x2="63" y2="92" stroke="rgba(23,42,54,0.28)" strokeWidth="1.2" strokeDasharray="3 3" />
          {/* Arc */}
          <path d="M28,68 A54,54 0 0,0 98,68" fill="none" stroke="#a05e37" strokeWidth="1.4" strokeDasharray="3 3" />
          {/* Rest bob ghost */}
          <circle cx="63" cy="70" r="8" fill="none" stroke="rgba(23,42,54,0.3)" strokeWidth="1.2" strokeDasharray="2 2" />
          {/* Displaced string + bob */}
          <line x1="63" y1="14" x2="93" y2="62" stroke="#172a36" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="93" cy="62" r="9.5" fill="#fbf8f1" stroke="#172a36" strokeWidth="1.7" />
          {/* Tension arrow */}
          <line x1="90" y1="54" x2="77" y2="33" stroke="#3c6e52" strokeWidth="2" strokeLinecap="round" />
          <path d="M77,33 L77,41 L84,37 Z" fill="#3c6e52" />
          {/* Tangent arrow */}
          <line x1="88" y1="71" x2="72" y2="81" stroke="#a05e37" strokeWidth="2" strokeLinecap="round" />
          <path d="M72,81 L80,81 L76,74 Z" fill="#a05e37" />
          <text x="14" y="114" fill="#435560" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            simple pendulum
          </text>
        </g>

        {/* Divider */}
        <line x1="278" y1="18" x2="278" y2="110" stroke="rgba(23,42,54,0.14)" strokeWidth="1" />

        {/* 3. Projectile Motion */}
        <g transform="translate(288, 12)">
          <line x1="8" y1="96" x2="118" y2="96" stroke="#172a36" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M14,96 Q62,-4 110,96" fill="none" stroke="#a05e37" strokeWidth="2" strokeDasharray="5 3" />
          {/* Launch vector */}
          <line x1="14" y1="96" x2="34" y2="54" stroke="#3c6e52" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M34,54 L27,59 L34,63 Z" fill="#3c6e52" />
          {/* Apex ball */}
          <circle cx="62" cy="46" r="5.5" fill="#fbf8f1" stroke="#172a36" strokeWidth="1.7" />
          {/* Apex vx arrow */}
          <line x1="68" y1="46" x2="90" y2="46" stroke="#3c6e52" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M90,46 L83,42 L83,50 Z" fill="#3c6e52" />
          {/* Gravity g arrow */}
          <line x1="62" y1="53" x2="62" y2="75" stroke="#a05e37" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M62,75 L58,68 L66,68 Z" fill="#a05e37" />
          {/* Origin & range markers */}
          <circle cx="14" cy="96" r="3" fill="#172a36" />
          <circle cx="110" cy="96" r="3" fill="#3c6e52" />
          <text x="6" y="114" fill="#435560" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            projectile motion
          </text>
        </g>
      </svg>
    </div>
  );
}
