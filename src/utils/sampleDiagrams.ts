import type { SupportedArchetype } from '../types/kalakriti';

export interface SampleDiagramSpec {
  id:
    | 'missing_friction'
    | 'static_equilibrium'
    | 'pendulum_swing'
    | 'projectile_launch'
    | 'series_circuit_missing_r';
  archetype: SupportedArchetype;
  title: string;
  subtitle: string;
  tag: string;
  angleDeg?: number;
  massKg?: number;
  frictionCoeff?: number | null;
  lengthM?: number;
  velocityMs?: number;
  heightM?: number;
  voltageV?: number;
  resistanceOhm?: number | null;
  switchClosed?: boolean;
}

export const SAMPLE_DIAGRAMS: SampleDiagramSpec[] = [
  {
    id: 'missing_friction',
    archetype: 'inclined_plane',
    title: 'Inclined plane · Missing friction',
    subtitle: '30° slope · 2 kg block · μ omitted',
    tag: 'Tests missing-field check',
    angleDeg: 30,
    massKg: 2,
    frictionCoeff: null,
  },
  {
    id: 'static_equilibrium',
    archetype: 'inclined_plane',
    title: 'Inclined plane · Static hold',
    subtitle: '18° slope · 4 kg block · μ = 0.55',
    tag: 'Friction holds block still',
    angleDeg: 18,
    massKg: 4,
    frictionCoeff: 0.55,
  },
  {
    id: 'pendulum_swing',
    archetype: 'simple_pendulum',
    title: 'Simple pendulum',
    subtitle: 'L = 1.8 m · θ = 35° · m = 2 kg',
    tag: 'Period & string tension',
    angleDeg: 35,
    lengthM: 1.8,
    massKg: 2,
  },
  {
    id: 'projectile_launch',
    archetype: 'projectile',
    title: 'Projectile motion',
    subtitle: 'v₀ = 18 m/s · θ = 45° · h = 4 m',
    tag: 'Parabolic range & apex',
    angleDeg: 45,
    velocityMs: 18,
    heightM: 4,
  },
  {
    id: 'series_circuit_missing_r',
    archetype: 'electric_circuit',
    title: 'Electric circuit · Missing resistance',
    subtitle: '9 V battery · R omitted · switch open',
    tag: 'Tests missing R & open switch',
    voltageV: 9,
    resistanceOhm: null,
    switchClosed: false,
  },
];

export function buildSampleDiagramSvg(spec: SampleDiagramSpec): string {
  const headerDefs = `<defs>
      <pattern id="nb-grid-${spec.id}" width="32" height="32" patternUnits="userSpaceOnUse">
        <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#E5DEC9" stroke-width="1.2"/>
      </pattern>
      <marker id="ink-arrow-${spec.id}" markerWidth="10" markerHeight="10" refX="7" refY="5" orient="auto">
        <path d="M 0 1 L 9 5 L 0 9 z" fill="#172a36"/>
      </marker>
    </defs>
    <rect width="800" height="520" fill="#FBF8F0"/>
    <rect width="800" height="520" fill="url(#nb-grid-${spec.id})"/>`;

  if (spec.archetype === 'inclined_plane') {
    const angleDeg = spec.angleDeg ?? 30;
    const rad = (angleDeg * Math.PI) / 180;
    const baseRightX = 650;
    const baseY = 425;
    const rampLen = 400;
    const topX = Math.round(baseRightX - rampLen * Math.cos(rad));
    const topY = Math.round(baseY - rampLen * Math.sin(rad));
    const tx = Math.cos(rad);
    const ty = Math.sin(rad);
    const nx = Math.sin(rad);
    const ny = -Math.cos(rad);
    const cx = Math.round(topX + 180 * tx + 32 * nx);
    const cy = Math.round(topY + 180 * ty + 32 * ny);
    const frictionNote =
      spec.frictionCoeff !== null && spec.frictionCoeff !== undefined
        ? `<text x="86" y="100" fill="#a05e37" font-size="25" font-family="Georgia, serif" font-style="italic">μ = ${spec.frictionCoeff.toFixed(2)}</text>`
        : `<text x="86" y="100" fill="#5d6d76" font-size="21" font-family="Georgia, serif" font-style="italic">(surface roughness not written)</text>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      ${headerDefs}
      <text x="86" y="60" fill="#172a36" font-size="25" font-family="Georgia, serif" font-weight="bold">Inclined Plane Diagram</text>
      ${frictionNote}
      <line x1="64" y1="${baseY}" x2="730" y2="${baseY}" stroke="#172a36" stroke-width="3.5" stroke-linecap="round"/>
      <polygon points="${topX},${topY} ${baseRightX},${baseY} ${topX},${baseY}" fill="rgba(60,110,82,0.12)" stroke="#172a36" stroke-width="3.5" stroke-linejoin="round"/>
      <polyline points="${topX},${baseY - 22} ${topX + 22},${baseY - 22} ${topX + 22},${baseY}" fill="none" stroke="#172a36" stroke-width="2"/>
      <path d="M ${baseRightX - 74} ${baseY} A 74 74 0 0 1 ${Math.round(baseRightX - 74 * Math.cos(rad))} ${Math.round(baseY - 74 * Math.sin(rad))}" fill="none" stroke="#a05e37" stroke-width="2.6"/>
      <text x="${baseRightX - 140}" y="${baseY - 18}" fill="#172a36" font-size="26" font-family="Georgia, serif" font-weight="bold">θ = ${angleDeg}°</text>
      <g transform="translate(${cx}, ${cy}) rotate(${angleDeg})">
        <rect x="-48" y="-32" width="96" height="64" rx="4" fill="#FFFFFF" stroke="#172a36" stroke-width="3.5"/>
        <text x="0" y="9" text-anchor="middle" fill="#172a36" font-size="24" font-family="Georgia, serif" font-weight="bold">m = ${spec.massKg ?? 2} kg</text>
      </g>
      <line x1="${cx}" y1="${cy + 10}" x2="${cx}" y2="${cy + 112}" stroke="#172a36" stroke-width="2.8" marker-end="url(#ink-arrow-${spec.id})"/>
      <text x="${cx + 12}" y="${cy + 108}" fill="#172a36" font-size="22" font-family="Georgia, serif" font-style="italic">mg</text>
    </svg>`;
  }

  if (spec.archetype === 'simple_pendulum') {
    const angleDeg = spec.angleDeg ?? 30;
    const rad = (angleDeg * Math.PI) / 180;
    const pivotX = 400;
    const pivotY = 104;
    const ropeLen = 285;
    const bobX = Math.round(pivotX + Math.sin(rad) * ropeLen);
    const bobY = Math.round(pivotY + Math.cos(rad) * ropeLen);
    const arcR = 76;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      ${headerDefs}
      <text x="86" y="60" fill="#172a36" font-size="25" font-family="Georgia, serif" font-weight="bold">Simple Pendulum Diagram</text>
      <line x1="250" y1="${pivotY}" x2="550" y2="${pivotY}" stroke="#172a36" stroke-width="4" stroke-linecap="round"/>
      <line x1="${pivotX}" y1="${pivotY}" x2="${pivotX}" y2="${pivotY + ropeLen + 36}" stroke="#5d6d76" stroke-width="2" stroke-dasharray="8 8"/>
      <path d="M ${pivotX} ${pivotY + arcR} A ${arcR} ${arcR} 0 0 0 ${Math.round(pivotX + Math.sin(rad) * arcR)} ${Math.round(pivotY + Math.cos(rad) * arcR)}" fill="none" stroke="#a05e37" stroke-width="2.8"/>
      <text x="${pivotX + 24}" y="${pivotY + 114}" fill="#a05e37" font-size="26" font-family="Georgia, serif" font-weight="bold">θ = ${angleDeg}°</text>
      <line x1="${pivotX}" y1="${pivotY}" x2="${bobX}" y2="${bobY}" stroke="#172a36" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="${pivotX}" cy="${pivotY}" r="6" fill="#172a36"/>
      <text x="${Math.round((pivotX + bobX) / 2 + 24)}" y="${Math.round((pivotY + bobY) / 2 - 8)}" fill="#3c6e52" font-size="25" font-family="Georgia, serif" font-weight="bold">L = ${(spec.lengthM ?? 1.8).toFixed(1)} m</text>
      <circle cx="${bobX}" cy="${bobY}" r="36" fill="#FFFFFF" stroke="#172a36" stroke-width="3.5"/>
      <text x="${bobX}" y="${bobY + 8}" text-anchor="middle" fill="#172a36" font-size="22" font-family="Georgia, serif" font-weight="bold">${spec.massKg ?? 2} kg</text>
      <line x1="${bobX}" y1="${bobY + 36}" x2="${bobX}" y2="${bobY + 112}" stroke="#172a36" stroke-width="2.6" marker-end="url(#ink-arrow-${spec.id})"/>
      <text x="${bobX + 14}" y="${bobY + 106}" fill="#172a36" font-size="22" font-family="Georgia, serif" font-style="italic">mg</text>
    </svg>`;
  }

  if (spec.archetype === 'electric_circuit') {
    const voltageV = spec.voltageV ?? 9;
    const resistanceText =
      spec.resistanceOhm !== null && spec.resistanceOhm !== undefined
        ? `R = ${spec.resistanceOhm} Ω`
        : 'R = ?';
    const resistanceNote =
      spec.resistanceOhm !== null && spec.resistanceOhm !== undefined
        ? ''
        : `<text x="86" y="98" fill="#5d6d76" font-size="21" font-family="Georgia, serif" font-style="italic">(resistance R not written)</text>`;
    const switchClosed = spec.switchClosed === true;
    const switchTipX = switchClosed ? 460 : 433;
    const switchTipY = switchClosed ? 410 : 337;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      ${headerDefs}
      <text x="86" y="60" fill="#172a36" font-size="25" font-family="Georgia, serif" font-weight="bold">Series Electric Circuit Diagram</text>
      ${resistanceNote}
      <!-- Main conducting loop segments -->
      <polyline points="170,264 170,150 328,150" fill="none" stroke="#172a36" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="472,150 630,150 630,240" fill="none" stroke="#172a36" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="630,320 630,410 460,410" fill="none" stroke="#172a36" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="340,410 170,410 170,292" fill="none" stroke="#172a36" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Left: Battery symbol (+ long thin plate, - short thick plate) -->
      <line x1="132" y1="264" x2="208" y2="264" stroke="#172a36" stroke-width="3.4" stroke-linecap="round"/>
      <line x1="150" y1="292" x2="190" y2="292" stroke="#172a36" stroke-width="6.5" stroke-linecap="round"/>
      <text x="218" y="270" fill="#3c6e52" font-size="24" font-family="Georgia, serif" font-weight="bold">+</text>
      <text x="202" y="301" fill="#5d6d76" font-size="24" font-family="Georgia, serif" font-weight="bold">−</text>
      <text x="116" y="286" text-anchor="end" fill="#172a36" font-size="24" font-family="Georgia, serif" font-weight="bold">V = ${voltageV} V</text>
      <!-- Top: Zig-zag resistor symbol -->
      <path d="M 328 150 L 340 128 L 364 172 L 388 128 L 412 172 L 436 128 L 460 172 L 472 150" fill="none" stroke="#172a36" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="400" y="108" text-anchor="middle" fill="#a05e37" font-size="25" font-family="Georgia, serif" font-weight="bold">${resistanceText}</text>
      <!-- Right: Classic bulb symbol (circle with filament cross/loop) -->
      <circle cx="630" cy="280" r="40" fill="#FFFFFF" stroke="#172a36" stroke-width="3.8"/>
      <path d="M 630 240 L 630 256 L 614 268 L 646 280 L 614 292 L 630 304 L 630 320" fill="none" stroke="#172a36" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="688" y="288" text-anchor="start" fill="#172a36" font-size="24" font-family="Georgia, serif" font-weight="bold">Bulb</text>
      <!-- Bottom: Hinged switch between two terminals -->
      <line x1="340" y1="410" x2="${switchTipX}" y2="${switchTipY}" stroke="#172a36" stroke-width="4.4" stroke-linecap="round"/>
      <circle cx="340" cy="410" r="8" fill="#FFFFFF" stroke="#172a36" stroke-width="3.4"/>
      <circle cx="460" cy="410" r="8" fill="#FFFFFF" stroke="#172a36" stroke-width="3.4"/>
      <text x="400" y="458" text-anchor="middle" fill="#172a36" font-size="24" font-family="Georgia, serif" font-weight="bold">Switch</text>
    </svg>`;
  }

  // Projectile motion diagram
  const angleDeg = spec.angleDeg ?? 30;
  const groundY = 430;
  const launchX = 160;
  const launchY = 335;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
    ${headerDefs}
    <text x="86" y="60" fill="#172a36" font-size="25" font-family="Georgia, serif" font-weight="bold">Projectile Motion Diagram</text>
    <line x1="64" y1="${groundY}" x2="736" y2="${groundY}" stroke="#172a36" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="92" y="${launchY}" width="72" height="${groundY - launchY}" fill="rgba(60,110,82,0.12)" stroke="#172a36" stroke-width="3"/>
    <text x="80" y="${Math.round((launchY + groundY) / 2 + 8)}" text-anchor="end" fill="#172a36" font-size="23" font-family="Georgia, serif" font-weight="bold">h = ${spec.heightM ?? 4} m</text>
    <path d="M ${launchX} ${launchY} Q 420 55 680 ${groundY}" fill="none" stroke="#a05e37" stroke-width="3.5" stroke-dasharray="11 8"/>
    <line x1="${launchX}" y1="${launchY}" x2="${launchX + 108}" y2="${launchY - 108}" stroke="#3c6e52" stroke-width="3.5" marker-end="url(#ink-arrow-${spec.id})"/>
    <line x1="${launchX}" y1="${launchY}" x2="${launchX + 120}" y2="${launchY}" stroke="#5d6d76" stroke-width="2" stroke-dasharray="6 6"/>
    <path d="M ${launchX + 58} ${launchY} A 58 58 0 0 0 ${launchX + 41} ${launchY - 41}" fill="none" stroke="#a05e37" stroke-width="2.6"/>
    <text x="${launchX + 74}" y="${launchY - 16}" fill="#a05e37" font-size="24" font-family="Georgia, serif" font-weight="bold">θ = ${angleDeg}°</text>
    <text x="${launchX + 86}" y="${launchY - 122}" fill="#3c6e52" font-size="25" font-family="Georgia, serif" font-weight="bold">v₀ = ${spec.velocityMs ?? 18} m/s</text>
    <circle cx="${launchX}" cy="${launchY}" r="12" fill="#FFFFFF" stroke="#172a36" stroke-width="3"/>
    <circle cx="680" cy="${groundY}" r="8" fill="#3c6e52"/>
  </svg>`;
}

export async function sampleSpecToPngDataUrl(spec: SampleDiagramSpec): Promise<string> {
  const svgMarkup = buildSampleDiagramSvg(spec);
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const objectUrl = URL.createObjectURL(svgBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to render sample diagram.'));
      image.src = objectUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 520;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable.');
    }
    ctx.drawImage(img, 0, 0, 800, 520);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
