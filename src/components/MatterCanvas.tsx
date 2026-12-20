import { useEffect, useRef } from 'react';
import Matter from 'matter-js';
import {
  type ArchetypeId,
  type InclineParams,
  type PendulumParams,
  type ProjectileParams,
  GRAVITY,
  computeInclineMetrics,
  computeProjectileMetrics,
  degToRad,
} from '../lib/physics';

export interface MatterCanvasProps {
  archetype: ArchetypeId;
  inclineParams: InclineParams;
  pendulumParams: PendulumParams;
  projectileParams: ProjectileParams;
  isPlaying: boolean;
  showVectors: boolean;
  sketchMode: boolean;
  resetToken: number;
  compact?: boolean;
  revealOutcome?: boolean;
  className?: string;
}

const INK = '#191919';
const INK_MUTED = '#615d59';
const PRIMARY = '#0075de';
const ORANGE = '#dd5b00';
const TEAL = '#2a9d99';

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  label: string,
  lineWidth = 2.4,
  dashed = false,
  labelOffset: { x: number; y: number } = { x: 0, y: 0 }
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 4) return;

  const angle = Math.atan2(dy, dx);
  const headLen = Math.min(11, Math.max(7, len * 0.28));

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dashed) {
    ctx.setLineDash([5, 4]);
  }

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
    const metrics = ctx.measureText(label);
    const padX = 5;
    const t = ctx.getTransform();
    const lw = ctx.canvas.width / (t.a || 1);
    const lh = ctx.canvas.height / (t.d || 1);
    const rawTx = x2 + Math.cos(angle) * 16 + labelOffset.x;
    const rawTy = y2 + Math.sin(angle) * 16 + labelOffset.y;
    const minTx = padX + metrics.width / 2 + 6;
    const maxTx = Math.max(minTx, lw - padX - metrics.width / 2 - 6);
    const tx = Math.max(minTx, Math.min(maxTx, rawTx));
    const ty = Math.max(14, Math.min(Math.max(14, lh - 12), rawTy));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.roundRect(tx - metrics.width / 2 - padX, ty - 11, metrics.width + padX * 2, 20, 4);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, tx, ty - 1);
  }
  ctx.restore();
}

function drawSketchLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = INK,
  width = 1.6
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';

  const len = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(3, Math.floor(len / 28));
  const nx = len > 0 ? -(y2 - y1) / len : 0;
  const ny = len > 0 ? (x2 - x1) / len : 0;

  // Double pencil pass for hand-drawn notebook character
  for (let pass = 0; pass < 2; pass++) {
    ctx.globalAlpha = pass === 0 ? 0.82 : 0.34;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const jitter =
        i === 0 || i === steps ? 0 : Math.sin(i * 2.7 + pass * 1.9) * (pass === 0 ? 1.1 : 1.9);
      const px = x1 + (x2 - x1) * t + nx * jitter;
      const py = y1 + (y2 - y1) * t + ny * jitter;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawHatch(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  depth = 10,
  spacing = 12
) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1) return;
  const count = Math.floor(len / spacing);
  ctx.save();
  ctx.strokeStyle = 'rgba(25, 25, 25, 0.18)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let i = 0; i <= count; i++) {
    const t = i / Math.max(1, count);
    const sx = x1 + (x2 - x1) * t;
    const sy = y1 + (y2 - y1) * t;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - depth * 0.6, sy + depth);
  }
  ctx.stroke();
  ctx.restore();
}

export function MatterCanvas({
  archetype,
  inclineParams,
  pendulumParams,
  projectileParams,
  isPlaying,
  showVectors,
  sketchMode,
  resetToken,
  compact = false,
  revealOutcome = true,
  className = '',
}: Readonly<MatterCanvasProps>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isPlayingRef = useRef(isPlaying);
  const showVectorsRef = useRef(showVectors);
  const sketchModeRef = useRef(sketchMode);
  const revealOutcomeRef = useRef(revealOutcome);

  isPlayingRef.current = isPlaying;
  showVectorsRef.current = showVectors;
  sketchModeRef.current = sketchMode;
  revealOutcomeRef.current = revealOutcome;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = Math.max(260, container.clientWidth);
    let height = compact ? 310 : 390;

    // Scale constants calibrated so Matter.js motion visually aligns with real-world meters
    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 1, scale: 0.001 },
      positionIterations: 8,
      velocityIterations: 6,
    });
    const world = engine.world;

    // Archetype simulation state
    let rafId = 0;
    let lastTime = performance.now();
    let elapsedSim = 0;
    let holdTimer = 0;

    // Constant physics metrics & body dimensions
    const inclineTheta = degToRad(inclineParams.angleDeg);
    const inclineMetrics = computeInclineMetrics(inclineParams);
    const blockW = compact ? 56 : 64;
    const blockH = compact ? 34 : 38;
    const bobRadius = Math.max(22, Math.min(28, 19 + pendulumParams.massKg * 1.8));
    const projMetrics = computeProjectileMetrics(projectileParams);
    const projRadius = compact ? 9 : 11;

    // Responsive layout variables recomputed on resize
    let rampBaseLeft = 0;
    let rampBaseRight = 0;
    let rampBaseY = 0;
    let rampHeight = 0;
    let rampTopX = 0;
    let rampTopY = 0;
    let rampLen = 0;
    let rampAngle = 0;
    let pxPerMeterIncline = 1;

    let pivotX = 0;
    let pivotY = 0;
    let ropeLenPx = 100;

    let projGroundY = 0;
    let projOriginX = 0;
    let projScale = 1;
    let launchY = 0;

    const applySize = () => {
      width = Math.max(260, container.clientWidth);
      height = compact ? Math.min(320, Math.max(250, width * 0.62)) : Math.min(410, Math.max(320, width * 0.56));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = '100%';
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Recompute responsive scene coordinates for current width & height
      rampBaseLeft = width * 0.14;
      rampBaseRight = width * 0.86;
      rampBaseY = height - (compact ? 48 : 58);
      const rampSpan = rampBaseRight - rampBaseLeft;
      rampHeight = Math.min(height - (compact ? 112 : 136), Math.tan(inclineTheta) * rampSpan);
      rampTopX = rampBaseRight - rampHeight / Math.max(0.08, Math.tan(inclineTheta));
      rampTopY = rampBaseY - rampHeight;
      rampLen = Math.hypot(rampBaseRight - rampTopX, rampBaseY - rampTopY);
      rampAngle = Math.atan2(rampBaseY - rampTopY, rampBaseRight - rampTopX);
      pxPerMeterIncline = rampLen / 6.0;

      pivotX = width * 0.5;
      pivotY = compact ? 54 : 62;
      const maxRopePx = height - (compact ? 110 : 128);
      const pxPerMeterPend = Math.min(maxRopePx / 3.0, (height * 0.62) / Math.max(0.7, pendulumParams.lengthM));
      ropeLenPx = Math.max(76, Math.min(maxRopePx, pendulumParams.lengthM * pxPerMeterPend));

      projGroundY = height - (compact ? 48 : 56);
      projOriginX =
        projectileParams.heightM > 0.1
          ? compact
            ? 84
            : 96
          : compact
            ? 64
            : 80;
      const maxWorldRange = Math.max(30, projMetrics.rangeM * 1.12);
      const maxWorldHeight = Math.max(18, projMetrics.maxHeightM * 1.24);
      const pxPerMeterProjX = Math.max(1, width - projOriginX - 48) / maxWorldRange;
      const pxPerMeterProjY = Math.max(1, projGroundY - 46) / maxWorldHeight;
      projScale = Math.min(pxPerMeterProjX, pxPerMeterProjY);
      launchY = projGroundY - projectileParams.heightM * projScale;
    };

    applySize();

    // Create real Matter.js bodies for incline
    let inclineBlock: Matter.Body | null = null;
    let inclineDistM = 0.7;
    let inclineVelMs = 0;

    // Pendulum state
    let pendBob: Matter.Body | null = null;
    const trail: Array<{ x: number; y: number }> = [];

    // Projectile state
    let projBody: Matter.Body | null = null;
    let projLanded = false;
    let projTime = 0;

    const setupScene = () => {
      Matter.Composite.clear(world, false);
      trail.length = 0;
      elapsedSim = 0;
      holdTimer = 0;
      projLanded = false;
      projTime = 0;

      if (archetype === 'incline') {
        inclineDistM = 0.7;
        inclineVelMs = 0;
        const rampMidX = (rampTopX + rampBaseRight) / 2;
        const rampMidY = (rampTopY + rampBaseY) / 2;
        const normalX = Math.sin(rampAngle);
        const normalY = -Math.cos(rampAngle);
        const rampThick = 14;
        const rampBody = Matter.Bodies.rectangle(
          rampMidX - normalX * (rampThick / 2),
          rampMidY - normalY * (rampThick / 2),
          rampLen + 20,
          rampThick,
          {
            isStatic: true,
            angle: rampAngle,
            friction: inclineParams.muK,
            restitution: 0,
          }
        );

        const startX = rampTopX + Math.cos(rampAngle) * (inclineDistM * pxPerMeterIncline) + normalX * (blockH / 2);
        const startY = rampTopY + Math.sin(rampAngle) * (inclineDistM * pxPerMeterIncline) + normalY * (blockH / 2);

        inclineBlock = Matter.Bodies.rectangle(startX, startY, blockW, blockH, {
          angle: rampAngle,
          friction: inclineParams.muK,
          frictionStatic: inclineParams.muK,
          frictionAir: 0,
          restitution: 0,
          mass: inclineParams.massKg,
        });

        Matter.Composite.add(world, [rampBody, inclineBlock]);
      } else if (archetype === 'pendulum') {
        const theta0 = degToRad(pendulumParams.angleDeg);
        const bx = pivotX + Math.sin(theta0) * ropeLenPx;
        const by = pivotY + Math.cos(theta0) * ropeLenPx;
        pendBob = Matter.Bodies.circle(bx, by, bobRadius, {
          mass: pendulumParams.massKg,
          frictionAir: 0.001,
          restitution: 0,
        });
        const constraint = Matter.Constraint.create({
          pointA: { x: pivotX, y: pivotY },
          bodyB: pendBob,
          length: ropeLenPx,
          stiffness: 1,
          damping: 0,
        });
        // Calibrate Matter gravity scale so visual period matches sqrt(L/g)
        // Matter.js step delta is 16.666ms; g_px = G * pxPerMeterPend
        const effectiveLenM = Math.max(0.5, pendulumParams.lengthM);
        engine.gravity.y = 1;
        engine.gravity.scale = (GRAVITY * (ropeLenPx / effectiveLenM)) / 1000000;
        Matter.Composite.add(world, [pendBob, constraint]);
      } else {
        // Projectile uses exact Matter.js body stepped with calibrated gravity
        projBody = Matter.Bodies.circle(projOriginX, launchY, projRadius, {
          frictionAir: 0,
          restitution: 0.35,
        });
        const ground = Matter.Bodies.rectangle(width / 2, projGroundY + 20, width * 2, 40, {
          isStatic: true,
        });
        engine.gravity.y = 1;
        engine.gravity.scale = (GRAVITY * projScale) / 1000000;
        // Convert initial speed (m/s) into Matter.js px-per-tick velocity (delta = 1000/60 ms)
        const tickSec = 1 / 60;
        Matter.Body.setVelocity(projBody, {
          x: projMetrics.vx0Ms * projScale * tickSec,
          y: -projMetrics.vy0Ms * projScale * tickSec,
        });
        Matter.Composite.add(world, [projBody, ground]);
        trail.push({ x: projOriginX, y: launchY });
      }
    };

    setupScene();

    const stepPhysics = (dtSec: number) => {
      if (archetype === 'incline' && inclineBlock) {
        if (inclineMetrics.isSliding) {
          inclineVelMs += inclineMetrics.accelMs2 * dtSec;
          inclineDistM += inclineVelMs * dtSec;
          const maxDistM = Math.max(0.8, (rampLen - blockW * 1.35) / pxPerMeterIncline);
          if (inclineDistM >= maxDistM) {
            inclineDistM = maxDistM;
            inclineVelMs = 0;
            holdTimer += dtSec;
            if (holdTimer > 1.15) {
              inclineDistM = 0.7;
              inclineVelMs = 0;
              holdTimer = 0;
              trail.length = 0;
            }
          }
        }
        const normalX = Math.sin(rampAngle);
        const normalY = -Math.cos(rampAngle);
        const px = rampTopX + Math.cos(rampAngle) * (inclineDistM * pxPerMeterIncline) + normalX * (blockH / 2);
        const py = rampTopY + Math.sin(rampAngle) * (inclineDistM * pxPerMeterIncline) + normalY * (blockH / 2);
        Matter.Body.setPosition(inclineBlock, { x: px, y: py });
        Matter.Body.setAngle(inclineBlock, rampAngle);
        Matter.Body.setVelocity(inclineBlock, {
          x: Math.cos(rampAngle) * inclineVelMs * 0.16,
          y: Math.sin(rampAngle) * inclineVelMs * 0.16,
        });
      } else if (archetype === 'pendulum' && pendBob) {
        const stepMs = 1000 / 60;
        const subSteps = Math.max(1, Math.min(3, Math.round(dtSec / (1 / 60))));
        for (let s = 0; s < subSteps; s++) {
          Matter.Engine.update(engine, stepMs);
        }
        trail.push({ x: pendBob.position.x, y: pendBob.position.y });
        if (trail.length > 52) trail.shift();
      } else if (archetype === 'projectile' && projBody) {
        if (!projLanded) {
          projTime += dtSec;
          const xM = projMetrics.vx0Ms * projTime;
          const yM = projectileParams.heightM + projMetrics.vy0Ms * projTime - 0.5 * GRAVITY * projTime * projTime;
          const px = projOriginX + xM * projScale;
          const py = projGroundY - yM * projScale;
          if (py >= projGroundY - projRadius && projTime > 0.05) {
            projLanded = true;
            const landX = projOriginX + projMetrics.rangeM * projScale;
            Matter.Body.setPosition(projBody, { x: landX, y: projGroundY - projRadius });
            trail.push({ x: landX, y: projGroundY - projRadius });
          } else {
            Matter.Body.setPosition(projBody, { x: px, y: py });
            trail.push({ x: px, y: py });
          }
          if (trail.length > 160) trail.shift();
        } else {
          holdTimer += dtSec;
          if (holdTimer > 1.35) {
            setupScene();
          }
        }
      }
    };

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const useSketch = sketchModeRef.current;
      const revealed = revealOutcomeRef.current;
      const showVec = revealed && showVectorsRef.current;

      // Subtle drafting border reference lines
      ctx.save();
      ctx.fillStyle = INK_MUTED;
      ctx.font = '500 13px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(useSketch ? 'Sketch overlay' : revealed ? 'Live Matter.js stage' : 'Diagram preview', 16, 24);
      ctx.restore();

      if (archetype === 'incline' && inclineBlock) {
        // Horizontal ground reference
        if (useSketch) {
          drawSketchLine(ctx, 28, rampBaseY, width - 28, rampBaseY, INK, 1.5);
        } else {
          ctx.save();
          ctx.strokeStyle = '#a39e98';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(28, rampBaseY);
          ctx.lineTo(width - 28, rampBaseY);
          ctx.stroke();
          ctx.restore();
        }
        drawHatch(ctx, rampBaseLeft - 18, rampBaseY, rampBaseRight + 24, rampBaseY, 10, 14);

        // Ramp triangle body
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(rampTopX, rampTopY);
        ctx.lineTo(rampBaseRight, rampBaseY);
        ctx.lineTo(rampTopX, rampBaseY);
        ctx.closePath();
        ctx.fillStyle = useSketch ? 'rgba(0, 0, 0, 0.04)' : '#edeae5';
        ctx.fill();
        if (useSketch) {
          drawSketchLine(ctx, rampTopX, rampTopY, rampBaseRight, rampBaseY, INK, 2);
          drawSketchLine(ctx, rampTopX, rampTopY, rampTopX, rampBaseY, INK, 1.4);
          // Pencil cross-hatch lines along incline
          ctx.strokeStyle = 'rgba(25, 25, 25, 0.12)';
          ctx.lineWidth = 1;
          for (let h = 24; h < rampHeight; h += 20) {
            const xEnd = rampTopX + (h / Math.max(0.08, Math.tan(inclineTheta)));
            ctx.beginPath();
            ctx.moveTo(rampTopX, rampTopY + h);
            ctx.lineTo(Math.min(rampBaseRight, xEnd), rampTopY + h);
            ctx.stroke();
          }
        } else {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();

        // Angle arc at bottom-right corner
        const arcR = 46;
        ctx.save();
        ctx.strokeStyle = PRIMARY;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(rampBaseRight, rampBaseY, arcR, Math.PI, Math.PI + rampAngle, false);
        ctx.stroke();
        ctx.fillStyle = PRIMARY;
        ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`θ = ${inclineParams.angleDeg.toFixed(0)}°`, rampBaseRight - arcR - 8, rampBaseY - 10);
        ctx.restore();

        // Block body drawn at real Matter.js position & angle
        const bx = inclineBlock.position.x;
        const by = inclineBlock.position.y;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(inclineBlock.angle);
        ctx.fillStyle = useSketch ? '#ffffff' : '#191919';
        ctx.strokeStyle = INK;
        ctx.lineWidth = useSketch ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.roundRect(-blockW / 2, -blockH / 2, blockW, blockH, useSketch ? 2 : 5);
        ctx.fill();
        ctx.stroke();
        if (useSketch) {
          drawSketchLine(ctx, -blockW / 2, -blockH / 2, blockW / 2, -blockH / 2, INK, 1.5);
          drawSketchLine(ctx, -blockW / 2, blockH / 2, blockW / 2, blockH / 2, INK, 1.5);
        }
        ctx.fillStyle = useSketch ? INK : '#ffffff';
        ctx.font = compact
          ? '600 12.5px "IBM Plex Mono", ui-monospace, monospace'
          : '600 13.5px "IBM Plex Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${inclineParams.massKg.toFixed(1)} kg`, 0, 0);
        ctx.restore();

        // Force vectors starting from the rotated block's outer faces (+ 2px gap)
        if (showVec) {
          const vecScale = Math.min(1.6, Math.max(0.55, (compact ? 38 : 48) / Math.max(12, inclineMetrics.weightN)));
          const mgLen = Math.min(compact ? 54 : 64, 14 + inclineMetrics.weightN * vecScale);
          const nLen = Math.min(compact ? 48 : 58, 14 + inclineMetrics.normalN * vecScale);
          const parLen =
            inclineMetrics.parallelN > 0.1
              ? Math.min(compact ? 48 : 58, 14 + inclineMetrics.parallelN * vecScale)
              : 0;
          const fricLen =
            inclineMetrics.frictionN > 0.1
              ? Math.min(compact ? 42 : 50, 14 + inclineMetrics.frictionN * vecScale)
              : 0;

          const nx = Math.sin(rampAngle);
          const ny = -Math.cos(rampAngle);
          const tx = Math.cos(rampAngle);
          const ty = Math.sin(rampAngle);

          const topFaceGap = blockH / 2 + 2;
          const sideFaceGap = blockW / 2 + 2;
          const lowerClearance = Math.max(blockH * 0.56, (blockH / 2) / Math.max(0.5, Math.cos(rampAngle)) + 2);

          // Weight mg downward from below the block's lower clearance
          const mgStartY = by + lowerClearance;
          const safeMgLen = Math.max(14, Math.min(mgLen, height - 20 - mgStartY));
          drawArrow(ctx, bx, mgStartY, bx, mgStartY + safeMgLen, INK, 'mg', 2.4, false, { x: 16, y: -6 });

          // Normal force N perpendicular out of top face
          const nStartX = bx + nx * topFaceGap;
          const nStartY = by + ny * topFaceGap;
          const safeNLen = Math.max(14, Math.min(nLen, (nStartY - 24) / Math.max(0.2, -ny)));
          drawArrow(
            ctx,
            nStartX,
            nStartY,
            nStartX + nx * safeNLen,
            nStartY + ny * safeNLen,
            TEAL,
            'N',
            2.4,
            false,
            { x: 8, y: -2 }
          );

          // Parallel component mg sin θ from downhill face
          const parStartX = bx + tx * sideFaceGap;
          const parStartY = by + ty * sideFaceGap;
          drawArrow(
            ctx,
            parStartX,
            parStartY,
            parStartX + tx * parLen,
            parStartY + ty * parLen,
            ORANGE,
            'mg sin θ',
            2.5,
            false,
            { x: 18, y: 6 }
          );

          // Opposing friction fₖ / fₛ from uphill face (underside label + header clearance)
          const fricStartX = bx - tx * sideFaceGap;
          const fricStartY = by - ty * sideFaceGap;
          const safeFricLen =
            fricLen > 0
              ? Math.max(14, Math.min(fricLen, (fricStartY - (fricStartX < 180 ? 36 : 20)) / Math.max(0.2, ty)))
              : 0;
          drawArrow(
            ctx,
            fricStartX,
            fricStartY,
            fricStartX - tx * safeFricLen,
            fricStartY - ty * safeFricLen,
            TEAL,
            inclineMetrics.isSliding ? 'fₖ' : 'fₛ',
            2.2,
            true,
            { x: -14, y: 12 }
          );
        }

        if (!revealed) {
          ctx.save();
          ctx.fillStyle = INK_MUTED;
          ctx.font = '500 13px "IBM Plex Mono", ui-monospace, monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`μ = ${inclineParams.muK.toFixed(2)}`, 16, 44);
          ctx.restore();
        }

        // State indicator label inside canvas corner (never hue-only)
        if (revealed) {
          ctx.save();
          ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
          ctx.textAlign = 'right';
          ctx.fillStyle = inclineMetrics.isSliding ? ORANGE : TEAL;
          ctx.fillText(
            inclineMetrics.isSliding
              ? `Sliding · a = ${inclineMetrics.accelMs2.toFixed(2)} m/s²`
              : `Static · θ ≤ ${inclineMetrics.criticalAngleDeg.toFixed(1)}°`,
            width - 16,
            24
          );
          ctx.restore();
        }
      } else if (archetype === 'pendulum' && pendBob) {
        // Ceiling support beam
        const beamL = pivotX - 74;
        const beamR = pivotX + 74;
        if (useSketch) {
          drawSketchLine(ctx, beamL, pivotY, beamR, pivotY, INK, 2);
        } else {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(beamL, pivotY);
          ctx.lineTo(beamR, pivotY);
          ctx.stroke();
        }
        drawHatch(ctx, beamL, pivotY - 10, beamR, pivotY - 10, 10, 12);

        // Vertical rest reference line
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(25, 25, 25, 0.2)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(pivotX, pivotY + ropeLenPx + 24);
        ctx.stroke();
        ctx.restore();

        // Trail arc
        if (revealed && trail.length > 2) {
          ctx.save();
          ctx.beginPath();
          trail.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.strokeStyle = 'rgba(0, 117, 222, 0.38)';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }

        const bx = pendBob.position.x;
        const by = pendBob.position.y;
        const curTheta = Math.atan2(bx - pivotX, by - pivotY);

        // Angle arc
        ctx.save();
        ctx.strokeStyle = PRIMARY;
        ctx.lineWidth = 1.5;
        const arcR = 44;
        if (curTheta >= 0) {
          ctx.beginPath();
          ctx.arc(pivotX, pivotY, arcR, Math.PI / 2 - curTheta, Math.PI / 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(pivotX, pivotY, arcR, Math.PI / 2, Math.PI / 2 - curTheta);
          ctx.stroke();
        }
        ctx.fillStyle = PRIMARY;
        ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
        ctx.textAlign = curTheta >= 0 ? 'right' : 'left';
        ctx.fillText(
          `θ = ${Math.abs((curTheta * 180) / Math.PI).toFixed(0)}°`,
          curTheta >= 0 ? pivotX - 8 : pivotX + 8,
          pivotY + 52
        );
        ctx.restore();

        // String rod
        if (useSketch) {
          drawSketchLine(ctx, pivotX, pivotY, bx, by, INK, 2);
        } else {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pivotX, pivotY);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }

        // Pivot pin
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Length label near upper 28% of string on clear outer side
        ctx.save();
        ctx.fillStyle = INK_MUTED;
        ctx.font = '500 13px "IBM Plex Mono", ui-monospace, monospace';
        ctx.textAlign = curTheta >= 0 ? 'left' : 'right';
        ctx.fillText(
          `L = ${pendulumParams.lengthM.toFixed(1)} m`,
          pivotX + (bx - pivotX) * 0.28 + (curTheta >= 0 ? 14 : -14),
          pivotY + (by - pivotY) * 0.28 - 4
        );
        ctx.restore();

        // Pendulum bob
        ctx.save();
        ctx.beginPath();
        ctx.arc(bx, by, bobRadius, 0, Math.PI * 2);
        ctx.fillStyle = useSketch ? '#ffffff' : '#191919';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = useSketch ? INK : '#ffffff';
        ctx.font = '600 12px "IBM Plex Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${pendulumParams.massKg.toFixed(1)} kg`, bx, by);
        ctx.restore();

        if (showVec) {
          const rimGap = bobRadius + 2;
          const mgLen = Math.min(compact ? 48 : 58, 28 + pendulumParams.massKg * 6);
          const safeMgLen = Math.max(14, Math.min(mgLen, height - 20 - (by + rimGap)));
          // Gravity down from outer rim
          drawArrow(ctx, bx, by + rimGap, bx, by + rimGap + safeMgLen, INK, 'mg', 2.2, false, { x: 16, y: -6 });

          // Tension along string toward pivot from outer rim (label on inner side opposite L)
          const dx = pivotX - bx;
          const dy = pivotY - by;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const ux = dx / dist;
          const uy = dy / dist;
          const tLen = Math.min(
            compact ? 50 : 62,
            Math.max(18, dist - rimGap - 28),
            mgLen * (0.8 + 0.35 * Math.cos(curTheta))
          );
          drawArrow(
            ctx,
            bx + ux * rimGap,
            by + uy * rimGap,
            bx + ux * (rimGap + tLen),
            by + uy * (rimGap + tLen),
            TEAL,
            'T',
            2.3,
            false,
            { x: curTheta >= 0 ? -18 : 18, y: 0 }
          );

          // Tangential restoring force mg sin θ from outer rim
          const tangSign = curTheta >= 0 ? -1 : 1;
          const tux = Math.cos(curTheta) * tangSign;
          const tuy = -Math.sin(curTheta) * tangSign;
          const tangLen = Math.abs(Math.sin(curTheta)) * mgLen * 0.9;
          if (tangLen > 8) {
            drawArrow(
              ctx,
              bx + tux * rimGap,
              by + tuy * rimGap,
              bx + tux * (rimGap + tangLen),
              by + tuy * (rimGap + tangLen),
              ORANGE,
              'mg sin θ',
              2.3,
              false,
              {
                x: tangSign > 0 ? 22 : -22,
                y: 8,
              }
            );
          }
        }

        if (revealed) {
          ctx.save();
          ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
          ctx.textAlign = 'right';
          ctx.fillStyle = TEAL;
          ctx.fillText(`Oscillating · L = ${pendulumParams.lengthM.toFixed(1)} m`, width - 16, 24);
          ctx.restore();
        }
      } else if (archetype === 'projectile' && projBody) {
        // Ground line
        if (useSketch) {
          drawSketchLine(ctx, 24, projGroundY, width - 24, projGroundY, INK, 1.8);
        } else {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(24, projGroundY);
          ctx.lineTo(width - 24, projGroundY);
          ctx.stroke();
        }
        drawHatch(ctx, 28, projGroundY, width - 28, projGroundY, 9, 14);

        // Launch platform if height > 0
        if (projectileParams.heightM > 0.1) {
          ctx.save();
          ctx.fillStyle = useSketch ? 'rgba(0, 0, 0, 0.04)' : '#edeae5';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.5;
          ctx.fillRect(projOriginX - 24, launchY, 28, projGroundY - launchY);
          ctx.strokeRect(projOriginX - 24, launchY, 28, projGroundY - launchY);
          ctx.fillStyle = INK_MUTED;
          ctx.font = '500 13px "IBM Plex Mono", ui-monospace, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`h = ${projectileParams.heightM.toFixed(0)} m`, projOriginX - 30, (launchY + projGroundY) / 2 + 4);
          ctx.restore();
        }

        // Predicted dashed parabola path
        if (revealed) {
          ctx.save();
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = 'rgba(25, 25, 25, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const samples = 48;
          for (let i = 0; i <= samples; i++) {
            const t = (i / samples) * projMetrics.timeOfFlightS;
            const xm = projMetrics.vx0Ms * t;
            const ym = projectileParams.heightM + projMetrics.vy0Ms * t - 0.5 * GRAVITY * t * t;
            const px = projOriginX + xm * projScale;
            const py = projGroundY - ym * projScale;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Live solid trail
        if (revealed && trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = PRIMARY;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          trail.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.stroke();
          ctx.restore();
        }

        // Range marker on ground
        if (revealed) {
          const landX = projOriginX + projMetrics.rangeM * projScale;
          ctx.save();
          ctx.fillStyle = PRIMARY;
          ctx.beginPath();
          ctx.arc(landX, projGroundY, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`R = ${projMetrics.rangeM.toFixed(1)} m`, landX, projGroundY + 24);
          ctx.restore();
        }

        const bx = projBody.position.x;
        const by = projBody.position.y;

        // Launch angle indicator at origin
        ctx.save();
        const launchRad = degToRad(projectileParams.angleDeg);
        ctx.strokeStyle = PRIMARY;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(projOriginX, launchY, 30, -launchRad, 0);
        ctx.stroke();
        ctx.restore();

        // Projectile ball
        ctx.save();
        ctx.beginPath();
        ctx.arc(bx, by, projRadius, 0, Math.PI * 2);
        ctx.fillStyle = useSketch ? '#ffffff' : '#191919';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();

        // Fixed-length launch preview arrow (confirmed parameters only)
        if (!revealed) {
          const arrowLen = 42;
          const startX = projOriginX + Math.cos(launchRad) * (projRadius + 2);
          const startY = launchY - Math.sin(launchRad) * (projRadius + 2);
          drawArrow(
            ctx,
            startX,
            startY,
            startX + Math.cos(launchRad) * arrowLen,
            startY - Math.sin(launchRad) * arrowLen,
            PRIMARY,
            `v₀ = ${projectileParams.velocityMs} m/s · θ = ${projectileParams.angleDeg}°`,
            2.2,
            false,
            { x: 20, y: -4 }
          );
        }

        // Velocity & gravity vectors starting outside the projectile perimeter
        if (showVec) {
          const curVx = projMetrics.vx0Ms;
          const curVy = projMetrics.vy0Ms - GRAVITY * Math.min(projTime, projMetrics.timeOfFlightS);
          const vScale = 2.4;
          const pGap = projRadius + 2;

          drawArrow(ctx, bx + pGap, by, bx + pGap + curVx * vScale, by, TEAL, 'vₓ', 2.2, true, { x: 10, y: 0 });
          if (Math.abs(curVy) > 0.6) {
            const vySign = curVy >= 0 ? -1 : 1;
            drawArrow(
              ctx,
              bx,
              by + vySign * pGap,
              bx,
              by + vySign * (pGap + Math.abs(curVy) * vScale),
              ORANGE,
              'vᵧ',
              2.2,
              true,
              { x: 14, y: 0 }
            );
          }
          const vSpeed = Math.hypot(curVx, curVy);
          if (vSpeed > 0.5) {
            const uvx = curVx / vSpeed;
            const uvy = -curVy / vSpeed;
            drawArrow(
              ctx,
              bx + uvx * pGap,
              by + uvy * pGap,
              bx + uvx * (pGap + vSpeed * vScale),
              by + uvy * (pGap + vSpeed * vScale),
              INK,
              'v',
              2.4,
              false,
              { x: 12, y: -10 }
            );
          }
          // Constant downward gravity indicator
          drawArrow(ctx, bx, by + pGap, bx, by + pGap + 36, ORANGE, 'g', 1.8, false, { x: -12, y: 0 });
        }

        if (revealed) {
          ctx.save();
          ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
          ctx.textAlign = 'right';
          ctx.fillStyle = projLanded ? TEAL : PRIMARY;
          ctx.fillText(
            projLanded
              ? `Landed · R = ${projMetrics.rangeM.toFixed(1)} m`
              : `In flight · t = ${projTime.toFixed(2)} s`,
            width - 16,
            24
          );
          ctx.restore();
        }
      }
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.04, Math.max(0.001, rawDt));

      if (isPlayingRef.current) {
        elapsedSim += dt;
        stepPhysics(dt);
      }

      renderFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    // Draw first frame immediately with zero latency
    renderFrame();
    rafId = window.requestAnimationFrame(tick);

    const resizeObserver = new ResizeObserver(() => {
      applySize();
      setupScene();
      renderFrame();
    });
    resizeObserver.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      Matter.Composite.clear(world, false);
      Matter.Engine.clear(engine);
    };
  }, [
    archetype,
    inclineParams.angleDeg,
    inclineParams.massKg,
    inclineParams.muK,
    pendulumParams.lengthM,
    pendulumParams.angleDeg,
    pendulumParams.massKg,
    projectileParams.velocityMs,
    projectileParams.angleDeg,
    projectileParams.heightM,
    resetToken,
    compact,
  ]);

  return (
    <div ref={containerRef} className={`relative w-full overflow-hidden stage-surface ${className}`}>
      <canvas ref={canvasRef} className="block w-full" aria-label={`Interactive ${archetype} physics simulation`} />
    </div>
  );
}
