import { MoveAnimConfig } from '../data/moveAnimationRegistry';

export const STAGE_W = 800;
export const STAGE_H = 460;
export const PLAYER_POS = { x: 208, y: 336 };
export const ENEMY_POS = { x: 592, y: 154 };

export interface FxRenderState {
  cfg: MoveAnimConfig;
  attackerSide: 'player' | 'enemy';
  elapsedMs: number;
  effectiveness?: number;
  isHeal?: boolean;
  isBoost?: boolean;
  isProtect?: boolean;
  missed?: boolean;
  critical?: boolean;
  recoil?: number;
  drainHeal?: number;
  statusInflicted?: string;
  isMobile: boolean;
  reducedEffects?: boolean;
}

/** Deterministic pseudo-random helper so jagged bolts, leaves, and rocks never strobe erratically. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const u = 1 - t;
  return 1 - u * u * u;
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  sides: number,
  rot: number,
  jitter = 0,
  seed = 1
) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    const j = jitter > 0 ? 1 + (hash(seed + i * 7.3) - 0.5) * jitter : 1;
    const px = x + Math.cos(a) * r * j;
    const py = y + Math.sin(a) * r * j;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  points: number,
  rot: number
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i / (points * 2)) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segments: number,
  jag: number,
  seed: number,
  outerColor: string,
  coreColor: string,
  width: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const pts: Array<[number, number]> = [[x1, y1]];
  for (let i = 1; i < segments; i++) {
    const f = i / segments;
    const offset = (hash(seed + i * 13.7) - 0.5) * 2 * jag;
    pts.push([x1 + dx * f + nx * offset, y1 + dy * f + ny * offset]);
  }
  pts.push([x2, y2]);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer glow stroke
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = width * 2.1;
  ctx.globalAlpha = 0.38;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();

  // Mid bolt
  ctx.globalAlpha = 0.96;
  ctx.lineWidth = width;
  ctx.stroke();

  // Hot white core
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = Math.max(1.5, width * 0.42);
  ctx.stroke();
  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  fill: string,
  edge: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.quadraticCurveTo(0, -size * 0.58, size, 0);
  ctx.quadraticCurveTo(0, size * 0.58, -size, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.72, 0);
  ctx.lineTo(size * 0.68, 0);
  ctx.stroke();
  ctx.restore();
}

function drawSlashArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  length: number,
  angle: number,
  curve: number,
  progress: number,
  color: string,
  coreColor: string,
  thickness: number
) {
  if (progress <= 0 || progress >= 1) return;
  const alpha = progress < 0.25 ? progress / 0.25 : 1 - (progress - 0.25) / 0.75;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.globalAlpha = clamp01(alpha);
  const startX = -length * 0.5;
  const endX = lerp(startX, length * 0.5, easeOutCubic(Math.min(1, progress * 1.45)));
  const midX = (startX + endX) * 0.5;
  ctx.beginPath();
  ctx.moveTo(startX, 0);
  ctx.quadraticCurveTo(midX, -curve, endX, 0);
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness * (1 - progress * 0.45);
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(startX + 4, 0);
  ctx.quadraticCurveTo(midX, -curve * 0.9, endX - 2, 0);
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = Math.max(2, thickness * 0.4 * (1 - progress * 0.45));
  ctx.stroke();
  ctx.restore();
}

function drawRock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  seed: number,
  light: string,
  dark: string
) {
  ctx.save();
  drawPolygon(ctx, x, y, r, 7, rot, 0.34, seed);
  ctx.fillStyle = light;
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Shaded lower facet (handheld sprite look)
  ctx.beginPath();
  ctx.arc(x + r * 0.14, y + r * 0.18, r * 0.52, 0, Math.PI);
  ctx.fillStyle = dark;
  ctx.globalAlpha = 0.45;
  ctx.fill();
  ctx.restore();
}

function drawPressurizedBeam(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  chargeT: number,
  travelT: number,
  impactT: number,
  width: number,
  c1: string,
  c2: string,
  core: string,
  elapsedMs: number,
  wobble = 0,
  rings = false
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const angle = Math.atan2(dy, dx);
  const dist = Math.hypot(dx, dy);

  // Charge phase orb gathering sparks
  if (chargeT > 0 && chargeT < 1) {
    const r = lerp(8, width * 0.62, easeOutCubic(chargeT));
    ctx.save();
    ctx.translate(from.x, from.y);
    // Inward charge streaks
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + elapsedMs * 0.008;
      const d = lerp(r * 2.8, r * 0.85, chargeT);
      ctx.strokeStyle = i % 2 === 0 ? core : c1;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (d + 16), Math.sin(a) * (d + 16));
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      ctx.stroke();
    }
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Extending / active beam
  if (travelT > 0) {
    const fadeOut = impactT > 0 ? clamp01(1 - Math.max(0, impactT - 0.35) / 0.65) : 1;
    const beamLen = dist * easeOutCubic(clamp01(travelT * 1.15));
    const activeW = width * (0.85 + 0.15 * Math.sin(elapsedMs * 0.05)) * (impactT > 0.55 ? 1 - (impactT - 0.55) * 1.6 : 1);

    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(angle);
    ctx.globalAlpha = fadeOut;

    // Outer beam body
    ctx.lineCap = 'round';
    ctx.strokeStyle = c2;
    ctx.lineWidth = Math.max(2, activeW * 1.18);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    if (wobble > 0) {
      const steps = 16;
      for (let i = 1; i <= steps; i++) {
        const px = (beamLen * i) / steps;
        const py = Math.sin(i * 1.2 - elapsedMs * 0.032) * wobble * (i / steps);
        ctx.lineTo(px, py);
      }
    } else {
      ctx.lineTo(beamLen, 0);
    }
    ctx.stroke();

    // Inner bright band
    ctx.strokeStyle = c1;
    ctx.lineWidth = Math.max(2, activeW * 0.78);
    ctx.stroke();

    // Hot white center core
    ctx.strokeStyle = core;
    ctx.lineWidth = Math.max(1.5, activeW * 0.34);
    ctx.stroke();

    // Scrolling speed streaks inside the beam
    ctx.strokeStyle = core;
    ctx.lineWidth = Math.max(1.5, activeW * 0.12);
    for (let s = 0; s < 5; s++) {
      const sx = ((elapsedMs * 0.85 + s * 96) % Math.max(40, beamLen));
      const sy = (hash(s * 19.3) - 0.5) * activeW * 0.55;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(Math.min(beamLen, sx + 38), sy);
      ctx.stroke();
    }

    // Optional dragon/cannon helix rings along beam shaft
    if (rings) {
      for (let i = 0; i < 4; i++) {
        const rx = ((elapsedMs * 0.55 + i * (dist / 4)) % Math.max(40, beamLen));
        ctx.strokeStyle = i % 2 === 0 ? core : c1;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(rx, 0, activeW * 0.22, activeW * 0.78, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

/**
 * Main deterministic per-frame Canvas2D battle move animation renderer.
 * Every move renders in crisp sequence: Charge -> Travel/Sweep -> Impact -> Lingering Reaction.
 */
export function drawBattleMoveFrame(ctx: CanvasRenderingContext2D, state: FxRenderState) {
  const { cfg, attackerSide, elapsedMs, missed, critical, effectiveness, isMobile, reducedEffects } = state;
  const from = attackerSide === 'player' ? PLAYER_POS : ENEMY_POS;
  const to = attackerSide === 'player' ? ENEMY_POS : PLAYER_POS;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const angle = Math.atan2(dy, dx);
  const density = (isMobile ? 0.65 : 1) * (reducedEffects ? 0.55 : 1);

  const tTotal = clamp01(elapsedMs / cfg.totalMs);
  const chargeT = cfg.chargeMs > 0 ? clamp01(elapsedMs / cfg.chargeMs) : 1;
  const travelT =
    elapsedMs <= cfg.chargeMs ? 0 : clamp01((elapsedMs - cfg.chargeMs) / Math.max(1, cfg.travelMs));
  const impactStart = cfg.chargeMs + cfg.travelMs;
  const impactT =
    elapsedMs <= impactStart ? 0 : clamp01((elapsedMs - impactStart) / Math.max(1, cfg.impactMs));

  const [c1, c2, core, accent] = cfg.colors;

  ctx.clearRect(0, 0, STAGE_W, STAGE_H);

  // Subtle ambient dim/tint strictly for cinematic signature moves (never bland generic wash)
  if (cfg.screenDim > 0 && !missed) {
    const dimCurve = tTotal < 0.15 ? tTotal / 0.15 : tTotal > 0.8 ? (1 - tTotal) / 0.2 : 1;
    const dimScale = reducedEffects ? 0.35 : 1;
    ctx.save();
    ctx.fillStyle = cfg.screenTint ?? `rgba(10,14,26,${cfg.screenDim})`;
    ctx.globalAlpha = clamp01(dimCurve * (cfg.screenTint ? 0.95 : cfg.screenDim) * dimScale);
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.restore();
  }

  // Handle pure missed / dodged whiff gracefully
  if (missed && effectiveness !== 0 && impactT > 0.05) {
    ctx.save();
    ctx.translate(to.x + (attackerSide === 'player' ? 42 : -42), to.y);
    ctx.globalAlpha = clamp01(1 - impactT);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 18 + impactT * 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-26, -10);
    ctx.lineTo(14, -10);
    ctx.moveTo(-18, 6);
    ctx.lineTo(22, 6);
    ctx.stroke();
    ctx.restore();
  }

  // Handle Immune / No Effect X-shield
  if (effectiveness === 0 && impactT > 0) {
    const alpha = impactT < 0.2 ? impactT / 0.2 : 1 - (impactT - 0.2) / 0.8;
    ctx.save();
    ctx.translate(to.x, to.y);
    ctx.globalAlpha = clamp01(alpha);
    drawPolygon(ctx, 0, 0, 48 + impactT * 10, 8, Math.PI / 8);
    ctx.fillStyle = 'rgba(148,163,184,0.22)';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-22, -22);
    ctx.lineTo(22, 22);
    ctx.moveTo(22, -22);
    ctx.lineTo(-22, 22);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Utility status moves take clean fast paths
  if (state.isProtect) {
    const s = easeOutCubic(Math.min(1, tTotal * 2));
    const fade = tTotal > 0.72 ? (1 - tTotal) / 0.28 : 1;
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.globalAlpha = clamp01(fade);
    drawPolygon(ctx, 0, 0, 58 * s, 6, 0);
    ctx.fillStyle = 'rgba(56,189,248,0.22)';
    ctx.fill();
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 5;
    ctx.stroke();
    drawPolygon(ctx, 0, 0, 42 * s, 6, Math.PI / 6);
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (state.isHeal) {
    const fade = tTotal > 0.75 ? (1 - tTotal) / 0.25 : 1;
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.globalAlpha = clamp01(fade);
    for (let i = 0; i < 3; i++) {
      const rp = clamp01(tTotal * 1.4 - i * 0.2);
      if (rp > 0 && rp < 1) {
        ctx.strokeStyle = i % 2 === 0 ? '#4ADE80' : '#BBF7D0';
        ctx.lineWidth = 4 * (1 - rp * 0.5);
        ctx.beginPath();
        ctx.ellipse(0, 26 - rp * 54, 48 + rp * 20, 14 + rp * 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    const count = Math.round(12 * density);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + elapsedMs * 0.004;
      const py = 46 - ((elapsedMs * 0.14 + i * 24) % 105);
      const px = Math.cos(a) * (30 + (i % 3) * 14);
      ctx.fillStyle = i % 2 === 0 ? '#4ADE80' : '#ECFCCB';
      ctx.fillRect(px - 3, py - 9, 6, 18);
      ctx.fillRect(px - 9, py - 3, 18, 6);
    }
    ctx.restore();
    return;
  }

  if (state.isBoost) {
    const fade = tTotal > 0.75 ? (1 - tTotal) / 0.25 : 1;
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.globalAlpha = clamp01(fade);
    const bars = Math.round(10 * density);
    for (let i = 0; i < bars; i++) {
      const x = (i - bars / 2) * 11;
      const rise = ((elapsedMs * 0.3 + i * 38) % 115);
      ctx.fillStyle = i % 2 === 0 ? '#FACC15' : '#FB923C';
      ctx.fillRect(x - 2.5, 48 - rise, 5, 28);
    }
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 28, 52 + tTotal * 18, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ===== DISPATCH SPECIFIC MOVE CHOREOGRAPHY =====
  switch (cfg.style) {
    // -----------------------------------------
    // FIRE
    // -----------------------------------------
    case 'flamethrower': {
      // Mouth charge orb + rising fire sparks
      if (chargeT < 1) {
        const r = lerp(6, 26, easeOutCubic(chargeT));
        ctx.save();
        ctx.translate(from.x, from.y - 6);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + elapsedMs * 0.015;
          const d = lerp(42, 10, chargeT);
          ctx.fillStyle = i % 2 === 0 ? '#FDE047' : '#F97316';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      // Continuous licking flame stream made of overlapping turbulent flame puffs
      if (travelT > 0) {
        const count = Math.round(28 * density);
        const fade = impactT > 0.5 ? 1 - (impactT - 0.5) / 0.5 : 1;
        ctx.save();
        ctx.globalAlpha = clamp01(fade);
        for (let i = 0; i < count; i++) {
          const u = i / count;
          if (u > travelT * 1.1) continue;
          const wave = Math.sin(u * 14 - elapsedMs * 0.03 + i * 0.6) * (8 + u * 16);
          const nx = -Math.sin(angle);
          const ny = Math.cos(angle);
          const px = lerp(from.x, to.x, u) + nx * wave;
          const py = lerp(from.y - 6, to.y, u) + ny * wave;
          const r = lerp(12, 34, u) * (0.82 + 0.25 * Math.sin(elapsedMs * 0.04 + i));
          ctx.fillStyle = u > 0.72 ? c2 : c1;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(px - Math.cos(angle) * 4, py - Math.sin(angle) * 4, r * 0.44, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      // Engulfing target flames + embers
      if (impactT > 0 && !missed) {
        const fade = clamp01(1 - Math.max(0, impactT - 0.4) / 0.6);
        const tongues = Math.round(10 * density);
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = fade;
        for (let i = 0; i < tongues; i++) {
          const x = (i - tongues / 2) * 10 + Math.sin(elapsedMs * 0.03 + i) * 6;
          const h = 44 + 28 * hash(i * 5.7) + Math.sin(elapsedMs * 0.04 + i) * 10;
          ctx.fillStyle = i % 2 === 0 ? c1 : c2;
          ctx.beginPath();
          ctx.moveTo(x - 12, 32);
          ctx.quadraticCurveTo(x - 6, -h * 0.3, x + Math.sin(elapsedMs * 0.05 + i) * 8, 32 - h);
          ctx.quadraticCurveTo(x + 8, -h * 0.25, x + 12, 32);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(x, 20 - h * 0.22, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < Math.max(4, Math.round(12 * density)); i++) {
          const ey = 28 - impactT * (80 + hash(i) * 70);
          const ex = (hash(i + 9) - 0.5) * 90;
          ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#F97316';
          ctx.beginPath();
          ctx.arc(ex, ey, 3.5 * (1 - impactT * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Trailing dark smoke plumes rising off the target as the flames dissipate
        if (impactT > 0.22) {
          const sp = (impactT - 0.22) / 0.78;
          const smokeCount = Math.max(3, Math.round(7 * density));
          ctx.save();
          ctx.translate(to.x, to.y);
          for (let i = 0; i < smokeCount; i++) {
            const sx = (hash(i * 4.1) - 0.5) * 68 + Math.sin(sp * 4 + i) * 10;
            const sy = 14 - sp * (62 + hash(i + 3) * 58);
            const sr = 12 + sp * 22 + (i % 2) * 6;
            ctx.globalAlpha = clamp01((1 - sp) * 0.52);
            ctx.fillStyle = i % 2 === 0 ? '#334155' : '#1E293B';
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      break;
    }

    case 'fire_blast': {
      // Phase 1: Blazing meteoric fireball stream
      if (travelT > 0 && travelT < 0.92) {
        const px = lerp(from.x, to.x, easeOutCubic(travelT));
        const py = lerp(from.y, to.y, easeOutCubic(travelT));
        ctx.save();
        for (let t = 0; t < 4; t++) {
          const tx = lerp(from.x, px, 1 - t * 0.14);
          const ty = lerp(from.y, py, 1 - t * 0.14);
          ctx.fillStyle = t === 0 ? core : t === 1 ? c1 : c2;
          ctx.globalAlpha = 1 - t * 0.2;
          ctx.beginPath();
          ctx.arc(tx, ty, 30 - t * 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      // Phase 2: Iconic 5-pointed Fire Blast star formation igniting over target!
      if ((travelT >= 0.45 || impactT > 0) && !missed) {
        const p = impactT > 0 ? impactT : (travelT - 0.45) * 0.45;
        const scale = lerp(0.5, 1.35, easeOutCubic(clamp01(p * 1.4)));
        const fade = impactT > 0.52 ? 1 - (impactT - 0.52) / 0.48 : 1;
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.scale(scale, scale);
        ctx.globalAlpha = clamp01(fade);

        const drawBlastStar = (stroke: string, lw: number) => {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * 68, Math.sin(a) * 68);
            ctx.stroke();
          }
          drawStar(ctx, 0, 0, 62, 22, 5, -Math.PI / 2);
          ctx.stroke();
        };

        drawBlastStar(c2, 22);
        drawBlastStar(c1, 13);
        drawBlastStar(core, 5);

        // Hot core bloom
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();

        // Explosive ember ring & curling heat smoke
        if (impactT > 0) {
          const embers = Math.max(6, Math.round(16 * density));
          for (let i = 0; i < embers; i++) {
            const a = (i / embers) * Math.PI * 2;
            const d = 18 + impactT * 94;
            ctx.fillStyle = i % 2 === 0 ? core : c1;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 9 * (1 - impactT * 0.7), 0, Math.PI * 2);
            ctx.fill();
          }
          if (impactT > 0.35) {
            const sp = (impactT - 0.35) / 0.65;
            ctx.fillStyle = '#1E293B';
            ctx.globalAlpha = clamp01((1 - sp) * 0.4 * fade);
            for (let s = 0; s < 5; s++) {
              const a = (s / 5) * Math.PI * 2 + 0.4;
              ctx.beginPath();
              ctx.arc(Math.cos(a) * (36 + sp * 42), Math.sin(a) * (28 + sp * 32) - sp * 22, 16 + sp * 14, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }
      break;
    }

    case 'ember': {
      const count = cfg.projectileCount ?? 3;
      for (let i = 0; i < count; i++) {
        const localT = clamp01((elapsedMs - cfg.chargeMs - i * 80) / Math.max(120, cfg.travelMs - 100));
        if (localT > 0 && localT < 1) {
          const px = lerp(from.x, to.x, localT);
          const py = lerp(from.y, to.y, localT) - Math.sin(localT * Math.PI) * (50 + i * 16);
          ctx.save();
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.arc(px, py, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.arc(px, py, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.3;
          const d = 12 + impactT * 42;
          ctx.fillStyle = i % 2 === 0 ? core : c1;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 6 * (1 - impactT * 0.6), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }

    case 'fire_spin': {
      const fade = impactT > 0.65 ? (1 - impactT) / 0.35 : 1;
      const cx = travelT < 0.75 ? lerp(from.x, to.x, easeOutCubic(travelT / 0.75)) : to.x;
      const cy = travelT < 0.75 ? lerp(from.y, to.y, easeOutCubic(travelT / 0.75)) : to.y;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = clamp01(fade);
      const count = Math.round(22 * density);
      for (let i = 0; i < count; i++) {
        const layer = i / count;
        const spin = elapsedMs * 0.018 + layer * Math.PI * 5;
        const rx = lerp(24, 58, layer);
        const px = Math.cos(spin) * rx;
        const py = lerp(46, -54, layer) + Math.sin(spin) * 14;
        const r = 10 + (1 - layer * 0.4) * 9;
        ctx.fillStyle = i % 3 === 0 ? core : i % 2 === 0 ? c1 : c2;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'blast_burn': {
      // Intense charged ground fire cracks beneath attacker -> eruption wave -> massive mushroom blast!
      if (chargeT > 0 && chargeT < 1) {
        ctx.save();
        ctx.translate(from.x, from.y + 18);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 26 + chargeT * 62, 10 + chargeT * 18, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (travelT > 0) {
        const pillars = Math.round(7 * density);
        for (let i = 0; i < pillars; i++) {
          const u = i / Math.max(1, pillars - 1);
          if (u > travelT * 1.15) continue;
          const px = lerp(from.x, to.x, u);
          const py = lerp(from.y + 20, to.y + 34, u);
          const h = 40 + u * 88 * (1 - impactT * 0.55);
          ctx.save();
          ctx.globalAlpha = clamp01(1 - Math.max(0, impactT - 0.5) / 0.5);
          ctx.fillStyle = c2;
          ctx.fillRect(px - 14, py - h, 28, h);
          ctx.fillStyle = c1;
          ctx.fillRect(px - 9, py - h, 18, h);
          ctx.fillStyle = core;
          ctx.fillRect(px - 4, py - h, 8, h * 0.85);
          ctx.restore();
        }
      }
      if (impactT > 0 && !missed) {
        const fade = clamp01(1 - Math.max(0, impactT - 0.35) / 0.65);
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = fade;
        const r = 24 + easeOutCubic(impactT) * 115;
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
        ctx.fill();
        // Expanding scorched shockwave ring
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 8 * (1 - impactT * 0.7);
        ctx.beginPath();
        ctx.ellipse(0, 22, r * 1.25, r * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'flame_wheel': {
      const px = lerp(from.x, to.x, easeInOutQuad(travelT));
      const py = lerp(from.y, to.y, easeInOutQuad(travelT));
      const fade = impactT > 0.5 ? 1 - (impactT - 0.5) / 0.5 : 1;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(elapsedMs * 0.025);
      ctx.globalAlpha = clamp01(fade);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? c1 : core;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 34, Math.sin(a) * 34, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = c2;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'will_o_wisp': {
      const count = cfg.projectileCount ?? 3;
      for (let i = 0; i < count; i++) {
        const u = clamp01(travelT * 1.25 - i * 0.14);
        const px = lerp(from.x, to.x, u) + Math.sin(u * Math.PI * 3 + i * 2) * 26;
        const py = lerp(from.y, to.y, u) + Math.cos(u * Math.PI * 2 + i) * 20;
        const fade = impactT > 0.5 ? 1 - (impactT - 0.5) / 0.5 : 1;
        ctx.save();
        ctx.globalAlpha = clamp01(fade);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'fire_punch': {
      drawElementalPunch(ctx, to.x, to.y, travelT, impactT, c1, c2, core, elapsedMs, 'fire');
      break;
    }

    // -----------------------------------------
    // ELECTRIC
    // -----------------------------------------
    case 'thunder_shock': {
      if (travelT > 0 && impactT < 0.8) {
        drawBolt(ctx, from.x, from.y, to.x, to.y, 7, 18, Math.floor(elapsedMs / 55), c1, core, 4);
      }
      if (impactT > 0 && !missed) {
        drawElectricSparks(ctx, to.x, to.y, impactT, 8, c1, core);
      }
      break;
    }

    case 'thunderbolt': {
      // Phase 1: Yellow static gathers around attacker
      if (chargeT < 1) {
        ctx.save();
        ctx.translate(from.x, from.y);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + elapsedMs * 0.015;
          const r = lerp(58, 22, chargeT);
          drawBolt(
            ctx,
            Math.cos(a) * r,
            Math.sin(a) * r,
            Math.cos(a + 0.55) * (r * 0.55),
            Math.sin(a + 0.55) * (r * 0.55),
            3,
            8,
            Math.floor(elapsedMs / 40) + i,
            c1,
            core,
            3.5
          );
        }
        ctx.restore();
      }
      // Phase 2: Multiple jagged lightning bolts strike target!
      if (travelT > 0 && impactT < 0.85) {
        const seed = Math.floor(elapsedMs / 50);
        drawBolt(ctx, from.x, from.y, to.x, to.y, 10, 32, seed, c1, core, 7);
        drawBolt(ctx, from.x, from.y, to.x - 14, to.y + 8, 9, 28, seed + 17, '#38BDF8', core, 4.5);
        drawBolt(ctx, to.x + 10, Math.max(20, to.y - 160), to.x, to.y, 8, 22, seed + 31, c1, core, 5.5);
      }
      // Phase 3: Crisp orbiting electric sparks + brief strobe
      if (impactT > 0 && !missed) {
        drawElectricSparks(ctx, to.x, to.y, impactT, 14, c1, core);
        if (impactT < 0.28) {
          ctx.save();
          ctx.strokeStyle = core;
          ctx.lineWidth = 4;
          ctx.globalAlpha = 1 - impactT / 0.28;
          ctx.beginPath();
          ctx.ellipse(to.x, to.y + 20, 48 + impactT * 90, 16 + impactT * 24, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'thunder': {
      // Storm clouds roll over top of arena
      const cloudAlpha = tTotal > 0.8 ? (1 - tTotal) / 0.2 : Math.min(1, tTotal * 3);
      ctx.save();
      ctx.globalAlpha = clamp01(cloudAlpha * 0.92);
      ctx.fillStyle = '#0F172A';
      for (let i = 0; i < 6; i++) {
        const cx = 80 + i * 130 + Math.sin(elapsedMs * 0.004 + i) * 18;
        ctx.beginPath();
        ctx.ellipse(cx, 26 + (i % 2) * 16, 110, 44, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Massive vertical storm bolt crashing straight down on target
      if (travelT > 0 && impactT < 0.78) {
        const seed = Math.floor(elapsedMs / 45);
        drawBolt(ctx, to.x - 16, 0, to.x, to.y + 26, 11, 34, seed, c1, core, 16);
        drawBolt(ctx, to.x + 28, 0, to.x + 6, to.y + 16, 10, 26, seed + 9, '#60A5FA', core, 6);
      }
      if (impactT > 0 && !missed) {
        if (impactT < 0.22) {
          ctx.save();
          ctx.fillStyle = '#FEF9C3';
          ctx.globalAlpha = (1 - impactT / 0.22) * 0.58;
          ctx.fillRect(0, 0, STAGE_W, STAGE_H);
          ctx.restore();
        }
        drawElectricSparks(ctx, to.x, to.y, impactT, 18, c1, core);
        ctx.save();
        ctx.strokeStyle = c1;
        ctx.lineWidth = 6 * (1 - impactT * 0.6);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.beginPath();
        ctx.ellipse(to.x, to.y + 28, 28 + impactT * 110, 12 + impactT * 28, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'volt_tackle': {
      // Electrified high-speed dash + electric explosion + subtle attacker recoil snap
      const px = lerp(from.x, to.x, easeInOutQuad(travelT));
      const py = lerp(from.y, to.y, easeInOutQuad(travelT));
      if (chargeT < 1 || (travelT > 0 && impactT < 0.25)) {
        drawBolt(ctx, from.x, from.y, px, py, 8, 22, Math.floor(elapsedMs / 45), c1, core, 8);
        ctx.save();
        ctx.translate(px, py);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        const r = 24 + easeOutCubic(impactT) * 90;
        ctx.save();
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(to.x, to.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        drawElectricSparks(ctx, to.x, to.y, impactT, 16, c1, core);
        // Visible recoil spark flash on attacker
        if (state.recoil && impactT > 0.35 && impactT < 0.85) {
          drawElectricSparks(ctx, from.x, from.y, (impactT - 0.35) / 0.5, 6, '#F97316', '#FEF08A');
        }
      }
      break;
    }

    case 'thunder_wave': {
      // Traveling electric wave arcs
      const count = 4;
      for (let i = 0; i < count; i++) {
        const u = clamp01(travelT * 1.2 - i * 0.16);
        if (u > 0 && u < 1) {
          const cx = lerp(from.x, to.x, u);
          const cy = lerp(from.y, to.y, u);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(angle);
          ctx.strokeStyle = i % 2 === 0 ? c1 : core;
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let s = -22; s <= 22; s += 6) {
            const x = Math.sin(s * 0.35) * 10;
            if (s === -22) ctx.moveTo(x, s);
            else ctx.lineTo(x, s);
          }
          ctx.stroke();
          ctx.restore();
        }
      }
      if (impactT > 0 && !missed) {
        drawElectricSparks(ctx, to.x, to.y, impactT, 10, c1, core);
      }
      break;
    }

    case 'thunder_punch': {
      drawElementalPunch(ctx, to.x, to.y, travelT, impactT, c1, c2, core, elapsedMs, 'electric');
      break;
    }

    // -----------------------------------------
    // WATER
    // -----------------------------------------
    case 'water_gun': {
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 16, c1, c2, core, elapsedMs, 4, false);
      if (impactT > 0 && !missed) {
        drawSplashDroplets(ctx, to.x, to.y, impactT, 10, c1, core);
      }
      break;
    }

    case 'hydro_pump': {
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 42, c1, c2, core, elapsedMs, 6, true);
      if (impactT > 0 && !missed) {
        drawSplashDroplets(ctx, to.x, to.y, impactT, 20, c1, core);
        ctx.save();
        ctx.strokeStyle = core;
        ctx.lineWidth = 6 * (1 - impactT * 0.7);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.beginPath();
        ctx.arc(to.x, to.y, 24 + easeOutCubic(impactT) * 76, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'hydro_cannon': {
      // Dedicated massive pressurized vortex cannon!
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 58, c2, accent, core, elapsedMs, 4, true);
      if (travelT > 0) {
        ctx.save();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 4;
        ctx.globalAlpha = clamp01(1 - impactT * 0.8);
        for (let h = -1; h <= 1; h += 2) {
          ctx.beginPath();
          const steps = 20;
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            if (u > travelT * 1.1) break;
            const px = lerp(from.x, to.x, u);
            const py = lerp(from.y, to.y, u);
            const offset = Math.sin(u * Math.PI * 6 - elapsedMs * 0.03) * 32 * h;
            const ox = px - Math.sin(angle) * offset;
            const oy = py + Math.cos(angle) * offset;
            if (i === 0) ctx.moveTo(ox, oy);
            else ctx.lineTo(ox, oy);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        drawSplashDroplets(ctx, to.x, to.y, impactT, 26, '#38BDF8', core);
        for (let rIdx = 0; rIdx < 2; rIdx++) {
          const rp = clamp01(impactT * 1.3 - rIdx * 0.2);
          ctx.save();
          ctx.strokeStyle = rIdx === 0 ? core : '#38BDF8';
          ctx.lineWidth = 8 * (1 - rp * 0.7);
          ctx.globalAlpha = clamp01(1 - rp);
          ctx.beginPath();
          ctx.ellipse(to.x, to.y, 20 + rp * 110, 14 + rp * 70, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'surf': {
      // Giant rising cresting ocean wave sweeping from attacker side across the whole arena!
      const dir = attackerSide === 'player' ? 1 : -1;
      const waveX = dir === 1 ? lerp(-220, STAGE_W + 220, tTotal) : lerp(STAGE_W + 220, -220, tTotal);
      const crestH = Math.sin(clamp01(tTotal) * Math.PI) * 190 + 110;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(waveX - dir * 320, STAGE_H);
      ctx.quadraticCurveTo(waveX - dir * 160, STAGE_H - crestH * 1.25, waveX, STAGE_H - crestH);
      ctx.quadraticCurveTo(waveX + dir * 70, STAGE_H - crestH * 0.85, waveX + dir * 90, STAGE_H);
      ctx.closePath();
      ctx.fillStyle = c1;
      ctx.globalAlpha = 0.82;
      ctx.fill();
      // White curling foam ridge
      ctx.strokeStyle = core;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(waveX - dir * 170, STAGE_H - crestH * 0.92);
      ctx.quadraticCurveTo(waveX - dir * 30, STAGE_H - crestH * 1.12, waveX + dir * 38, STAGE_H - crestH * 0.82);
      ctx.stroke();
      ctx.restore();
      if (impactT > 0 && !missed) {
        drawSplashDroplets(ctx, to.x, to.y, impactT, 18, c2, core);
      }
      break;
    }

    case 'aqua_jet': {
      const px = lerp(from.x, to.x, easeOutCubic(travelT));
      const py = lerp(from.y, to.y, easeOutCubic(travelT));
      if (travelT > 0 && impactT < 0.5) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.moveTo(36, 0);
        ctx.lineTo(-42, -22);
        ctx.lineTo(-26, 0);
        ctx.lineTo(-42, 22);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = core;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        drawSplashDroplets(ctx, to.x, to.y, impactT, 14, c1, core);
      }
      break;
    }

    case 'waterfall': {
      const fade = impactT > 0.65 ? (1 - impactT) / 0.35 : 1;
      ctx.save();
      ctx.globalAlpha = clamp01(fade * 0.9);
      const w = lerp(34, 88, clamp01(travelT));
      ctx.fillStyle = c1;
      ctx.fillRect(to.x - w / 2, 0, w, lerp(0, to.y + 42, easeOutCubic(travelT)));
      ctx.fillStyle = core;
      for (let i = 0; i < 6; i++) {
        const sx = to.x - w / 2 + 10 + i * (w / 6);
        const sy = (elapsedMs * 0.6 + i * 50) % Math.max(40, to.y + 30);
        ctx.fillRect(sx, sy, 4, 28);
      }
      ctx.restore();
      if (impactT > 0 && !missed) {
        drawSplashDroplets(ctx, to.x, to.y + 20, impactT, 16, c1, core);
      }
      break;
    }

    case 'bubble_beam': {
      const count = Math.round((cfg.projectileCount ?? 10) * density);
      for (let i = 0; i < count; i++) {
        const u = clamp01((elapsedMs - cfg.chargeMs - i * 32) / Math.max(120, cfg.travelMs));
        if (u > 0 && u < 1) {
          const px = lerp(from.x, to.x, u);
          const py = lerp(from.y, to.y, u) + Math.sin(u * Math.PI * 3 + i) * 14;
          const r = 8 + (i % 3) * 4;
          ctx.save();
          ctx.fillStyle = 'rgba(186,230,253,0.45)';
          ctx.strokeStyle = c1;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      if (impactT > 0 && !missed) {
        drawSplashDroplets(ctx, to.x, to.y, impactT, 10, c1, core);
      }
      break;
    }

    // -----------------------------------------
    // GRASS
    // -----------------------------------------
    case 'solar_beam': {
      // Extended golden sunlight charge rays + growing solar sphere
      if (chargeT < 1) {
        const r = lerp(6, 38, easeOutCubic(chargeT));
        ctx.save();
        ctx.translate(from.x, from.y);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + elapsedMs * 0.005;
          const d = lerp(110, r * 0.9, chargeT);
          ctx.strokeStyle = i % 2 === 0 ? '#FEF08A' : '#4ADE80';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (d + 28), Math.sin(a) * (d + 28));
          ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
          ctx.stroke();
        }
        ctx.fillStyle = '#84CC16';
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawPressurizedBeam(ctx, from, to, 0, travelT, impactT, 44, c1, c2, core, elapsedMs, 0, true);
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.fillStyle = '#FEF08A';
        drawStar(ctx, to.x, to.y, 76 + impactT * 30, 26, 8, elapsedMs * 0.01);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'razor_leaf': {
      const count = Math.round((cfg.projectileCount ?? 6) * density);
      for (let i = 0; i < count; i++) {
        const u = clamp01((elapsedMs - cfg.chargeMs - i * 42) / Math.max(120, cfg.travelMs - 80));
        if (u > 0 && u < 1) {
          const arc = Math.sin(u * Math.PI) * ((i % 2 === 0 ? 1 : -1) * (24 + i * 8));
          const px = lerp(from.x, to.x, u) - Math.sin(angle) * arc;
          const py = lerp(from.y, to.y, u) + Math.cos(angle) * arc;
          drawLeaf(ctx, px, py, 16, elapsedMs * 0.028 + i, c1, accent);
        }
      }
      if (impactT > 0 && !missed) {
        drawSlashArc(ctx, to.x, to.y - 10, 86, -0.5, 16, impactT, c1, core, 8);
        drawSlashArc(ctx, to.x, to.y + 12, 86, 0.5, -16, impactT, c2, core, 7);
      }
      break;
    }

    case 'vine_whip': {
      // Two animated green vines lash from attacker, snap across target, then recoil back!
      const extend = travelT < 0.72 ? easeOutCubic(travelT / 0.72) : clamp01(1 - (travelT - 0.72) / 0.28);
      const reach = impactT > 0 ? clamp01(1 - impactT * 1.4) : extend;
      for (let v = -1; v <= 1; v += 2) {
        const tipX = lerp(from.x, to.x, reach);
        const tipY = lerp(from.y, to.y + v * 12, reach);
        const ctrlX = lerp(from.x, tipX, 0.5) - Math.sin(angle) * v * 58;
        const ctrlY = lerp(from.y, tipY, 0.5) + Math.cos(angle) * v * 58;
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        ctx.stroke();
        ctx.strokeStyle = c1;
        ctx.lineWidth = 6.5;
        ctx.stroke();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        drawSlashArc(ctx, to.x, to.y, 74, -0.7, 14, impactT, c2, core, 8);
      }
      break;
    }

    case 'leaf_storm': {
      const fade = impactT > 0.6 ? (1 - impactT) / 0.4 : 1;
      const leaves = Math.round(28 * density);
      ctx.save();
      ctx.globalAlpha = clamp01(fade);
      for (let i = 0; i < leaves; i++) {
        const h = i / leaves;
        const a = elapsedMs * 0.014 + h * Math.PI * 8;
        const rad = lerp(24, 110, h);
        const px = to.x + Math.cos(a) * rad;
        const py = lerp(to.y + 62, to.y - 110, h) + Math.sin(a) * 14;
        drawLeaf(ctx, px, py, 14 + (i % 3) * 4, a + Math.PI / 2, i % 3 === 0 ? core : c1, accent);
      }
      // Wind funnel lines
      ctx.strokeStyle = 'rgba(220,252,231,0.55)';
      ctx.lineWidth = 3;
      for (let w = 0; w < 3; w++) {
        const wp = (elapsedMs * 0.008 + w / 3) % 1;
        ctx.beginPath();
        ctx.ellipse(to.x, lerp(to.y + 54, to.y - 94, wp), 26 + wp * 78, 12 + wp * 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'energy_ball': {
      if (chargeT < 1) {
        const r = lerp(8, 28, easeOutCubic(chargeT));
        ctx.save();
        ctx.translate(from.x, from.y);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (travelT > 0 && impactT < 0.15) {
        const px = lerp(from.x, to.x, easeInOutQuad(travelT));
        const py = lerp(from.y, to.y, easeInOutQuad(travelT));
        ctx.save();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(px, py, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(px, py, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(px, py, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 7 * (1 - impactT * 0.6);
        ctx.beginPath();
        ctx.arc(0, 0, 20 + impactT * 74, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + impactT;
          drawLeaf(ctx, Math.cos(a) * (20 + impactT * 64), Math.sin(a) * (20 + impactT * 64), 11, a, c1, accent);
        }
        ctx.restore();
      }
      break;
    }

    case 'giga_drain': {
      // Orbs siphon FROM target BACK TO attacker + green HP heal glow!
      const count = Math.round((cfg.projectileCount ?? 9) * density);
      for (let i = 0; i < count; i++) {
        const u = clamp01((elapsedMs - cfg.chargeMs - i * 44) / Math.max(180, cfg.travelMs));
        if (u > 0 && u < 1) {
          const px = lerp(to.x, from.x, easeInOutQuad(u));
          const py = lerp(to.y, from.y, easeInOutQuad(u)) - Math.sin(u * Math.PI) * (36 + (i % 3) * 18);
          ctx.save();
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.arc(px, py, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(from.x, from.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, 22 - impactT * 44, 48 + impactT * 20, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'leaf_blade': {
      drawSlashArc(ctx, to.x, to.y, 128, -0.65, 22, travelT > 0.3 ? clamp01(travelT + impactT * 0.5) : 0, c1, core, 15);
      if (impactT > 0 && !missed) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          drawLeaf(ctx, to.x + Math.cos(a) * impactT * 58, to.y + Math.sin(a) * impactT * 58, 12, a, c1, accent);
        }
      }
      break;
    }

    case 'petal_dance': {
      const petals = Math.round((cfg.projectileCount ?? 16) * density);
      const fade = impactT > 0.65 ? (1 - impactT) / 0.35 : 1;
      ctx.save();
      ctx.globalAlpha = clamp01(fade);
      for (let i = 0; i < petals; i++) {
        const u = clamp01(travelT + i * 0.04);
        const px = lerp(from.x, to.x, u) + Math.sin(elapsedMs * 0.012 + i * 1.4) * 52;
        const py = lerp(from.y, to.y, u) + Math.cos(elapsedMs * 0.01 + i) * 38;
        drawLeaf(ctx, px, py, 10, elapsedMs * 0.015 + i, i % 2 === 0 ? c1 : c2, accent);
      }
      ctx.restore();
      break;
    }

    case 'sleep_powder': {
      const spores = Math.round((cfg.projectileCount ?? 16) * density);
      const fade = impactT > 0.6 ? (1 - impactT) / 0.4 : 1;
      ctx.save();
      ctx.globalAlpha = clamp01(fade);
      for (let i = 0; i < spores; i++) {
        const px = to.x + (hash(i * 3.1) - 0.5) * 110 + Math.sin(elapsedMs * 0.008 + i) * 12;
        const py = to.y - 46 + (elapsedMs * 0.09 + i * 16) % 95;
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    // -----------------------------------------
    // ICE
    // -----------------------------------------
    case 'ice_beam': {
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 28, c1, c2, core, elapsedMs, 10, false);
      // Frost crystals spreading over target
      if (impactT > 0 && !missed) {
        const crystals = Math.round(7 * density);
        const fade = clamp01(1 - Math.max(0, impactT - 0.45) / 0.55);
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = fade;
        for (let i = 0; i < crystals; i++) {
          const a = (i / crystals) * Math.PI * 2 - Math.PI / 2;
          const s = easeOutCubic(Math.min(1, impactT * 1.8)) * (26 + (i % 2) * 18);
          ctx.save();
          ctx.rotate(a);
          ctx.fillStyle = i % 2 === 0 ? '#7DD3FC' : '#E0F2FE';
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(s + 14, 0);
          ctx.lineTo(0, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
      break;
    }

    case 'blizzard': {
      const fade = impactT > 0.68 ? (1 - impactT) / 0.32 : 1;
      const flakes = Math.round(42 * density);
      ctx.save();
      ctx.globalAlpha = clamp01(fade);
      // Sweeping howling snow streaks across entire stage
      ctx.strokeStyle = 'rgba(224,242,254,0.68)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < Math.round(16 * density); i++) {
        const sy = (i * 34 + elapsedMs * 0.25) % STAGE_H;
        const sx = (STAGE_W - ((elapsedMs * 1.1 + i * 97) % (STAGE_W + 240))) + 120;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 92, sy + 28);
        ctx.stroke();
      }
      for (let i = 0; i < flakes; i++) {
        const px = STAGE_W - ((elapsedMs * (0.45 + hash(i) * 0.5) + hash(i + 2) * STAGE_W) % STAGE_W);
        const py = (elapsedMs * 0.22 + hash(i + 7) * STAGE_H) % STAGE_H;
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : c1;
        ctx.beginPath();
        ctx.arc(px, py, 2.5 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      // Ice shards striking target
      if (impactT > 0 && !missed) {
        for (let i = 0; i < 6; i++) {
          const sp = clamp01(impactT * 1.5 - i * 0.08);
          if (sp > 0 && sp < 1) {
            ctx.save();
            ctx.translate(to.x + (i - 2.5) * 20, to.y + (hash(i) - 0.5) * 44);
            ctx.rotate(-0.45);
            ctx.fillStyle = c2;
            ctx.strokeStyle = accent;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-18, 0);
            ctx.lineTo(0, -6);
            ctx.lineTo(18, 0);
            ctx.lineTo(0, 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      ctx.restore();
      break;
    }

    case 'ice_shard': {
      const count = cfg.projectileCount ?? 5;
      for (let i = 0; i < count; i++) {
        const u = clamp01((elapsedMs - cfg.chargeMs - i * 38) / Math.max(110, cfg.travelMs - 60));
        if (u > 0 && u < 1) {
          const px = lerp(from.x, to.x, u);
          const py = lerp(from.y, to.y, u) + (i - 2) * 14 * (1 - u * 0.5);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angle);
          ctx.fillStyle = c1;
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(22, 0);
          ctx.lineTo(-14, -7);
          ctx.lineTo(-8, 0);
          ctx.lineTo(-14, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'ice_punch': {
      drawElementalPunch(ctx, to.x, to.y, travelT, impactT, c1, c2, core, elapsedMs, 'ice');
      break;
    }

    case 'aurora_beam': {
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 26, '#E879F9', '#38BDF8', '#FFFFFF', elapsedMs, 8, false);
      break;
    }

    // -----------------------------------------
    // GROUND & ROCK
    // -----------------------------------------
    case 'earthquake': {
      const fade = impactT > 0.65 ? (1 - impactT) / 0.35 : 1;
      const spread = easeOutCubic(clamp01(tTotal * 1.4));
      ctx.save();
      ctx.globalAlpha = clamp01(fade);
      // Spreading jagged ground fault cracks across the entire floor!
      ctx.strokeStyle = accent;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(60, 315);
      ctx.lineTo(220, 295);
      ctx.lineTo(380, 326);
      ctx.lineTo(560, 250);
      ctx.lineTo(760, 210);
      ctx.stroke();

      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 3.5;
      for (let i = 0; i < 6; i++) {
        const cx = lerp(110, 690, i / 5);
        const cy = lerp(338, 198, i / 5);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + (hash(i) - 0.5) * 90 * spread, cy + (hash(i + 5) - 0.5) * 65 * spread);
        ctx.stroke();
      }
      // Rising & bouncing rock debris + dust puffs
      const rocks = Math.round(10 * density);
      for (let i = 0; i < rocks; i++) {
        const bx = lerp(140, 680, i / Math.max(1, rocks - 1));
        const baseY = lerp(342, 200, i / Math.max(1, rocks - 1));
        const bounce = Math.abs(Math.sin(tTotal * Math.PI * 2.4 + i * 0.9)) * (48 + hash(i) * 44);
        drawRock(ctx, bx, baseY - bounce, 11 + (i % 3) * 6, elapsedMs * 0.01 + i, i * 11, c1, accent);
      }
      ctx.restore();
      break;
    }

    case 'earth_power': {
      if (impactT > 0 || travelT > 0.35) {
        const p = impactT > 0 ? impactT : (travelT - 0.35) * 0.5;
        ctx.save();
        ctx.translate(to.x, to.y + 30);
        ctx.globalAlpha = clamp01(1 - Math.max(0, impactT - 0.45) / 0.55);
        for (let i = -2; i <= 2; i++) {
          const h = (70 + (2 - Math.abs(i)) * 55) * easeOutCubic(Math.min(1, p * 1.8));
          ctx.fillStyle = i === 0 ? core : c2;
          ctx.fillRect(i * 22 - 11, -h, 22, h);
          ctx.fillStyle = c1;
          ctx.fillRect(i * 22 - 6, -h, 12, h * 0.8);
        }
        ctx.restore();
      }
      break;
    }

    case 'rock_slide': {
      const rocks = Math.round((cfg.projectileCount ?? 7) * density);
      for (let i = 0; i < rocks; i++) {
        const localT = clamp01((elapsedMs - cfg.chargeMs - i * 48) / Math.max(160, cfg.travelMs));
        if (localT > 0 && localT < 1) {
          const rx = to.x + (i - rocks / 2) * 26;
          const ry = lerp(-40, to.y + 32, localT * localT);
          drawRock(ctx, rx, ry, 18 + (i % 3) * 8, localT * 5 + i, i * 13, c1, accent);
        }
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.globalAlpha = clamp01(1 - impactT) * 0.55;
        ctx.fillStyle = '#D6D3D1';
        ctx.beginPath();
        ctx.ellipse(to.x, to.y + 32, 34 + impactT * 58, 16 + impactT * 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'stone_edge': {
      const fade = impactT > 0.6 ? (1 - impactT) / 0.4 : 1;
      const spikes = 7;
      ctx.save();
      ctx.translate(to.x, to.y + 38);
      ctx.globalAlpha = clamp01(fade);
      for (let i = 0; i < spikes; i++) {
        const sp = clamp01((travelT * 1.4) - i * 0.08);
        if (sp <= 0) continue;
        const x = (i - 3) * 22;
        const h = (76 + (3 - Math.abs(i - 3)) * 22) * easeOutCubic(sp);
        ctx.fillStyle = c1;
        ctx.strokeStyle = c2;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x - 14, 0);
        ctx.lineTo(x, -h);
        ctx.lineTo(x + 14, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.moveTo(x - 3, -4);
        ctx.lineTo(x, -h + 4);
        ctx.lineTo(x + 3, -4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'dig': {
      // Phase 1: Dark burrow hole at attacker; Phase 2: moving dirt mound; Phase 3: erupts beneath target!
      if (chargeT < 1) {
        ctx.save();
        ctx.fillStyle = '#292524';
        ctx.beginPath();
        ctx.ellipse(from.x, from.y + 28, 38 * chargeT, 12 * chargeT, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (travelT > 0 && travelT < 1) {
        const mx = lerp(from.x, to.x, travelT);
        const my = lerp(from.y + 28, to.y + 30, travelT);
        drawRock(ctx, mx - 12, my - 6, 12, elapsedMs * 0.02, 4, c1, accent);
        drawRock(ctx, mx + 12, my - 4, 10, -elapsedMs * 0.02, 9, c1, accent);
        ctx.save();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.ellipse(mx, my + 2, 26, 11, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        const fade = clamp01(1 - impactT);
        ctx.save();
        ctx.globalAlpha = fade;
        for (let i = 0; i < 8; i++) {
          const rx = to.x + (i - 3.5) * 16;
          const ry = to.y + 26 - impactT * (78 + hash(i) * 58);
          drawRock(ctx, rx, ry, 10 + (i % 3) * 5, impactT * 6 + i, i * 7, c1, accent);
        }
        ctx.restore();
      }
      break;
    }

    case 'mud_shot': {
      const count = cfg.projectileCount ?? 4;
      for (let i = 0; i < count; i++) {
        const u = clamp01((elapsedMs - cfg.chargeMs - i * 45) / Math.max(120, cfg.travelMs));
        if (u > 0 && u < 1) {
          const px = lerp(from.x, to.x, u);
          const py = lerp(from.y, to.y, u) - Math.sin(u * Math.PI) * 34;
          drawRock(ctx, px, py, 12, u * 4, i + 3, c1, accent);
        }
      }
      break;
    }

    case 'rock_throw': {
      const px = lerp(from.x, to.x, easeInOutQuad(travelT));
      const py = lerp(from.y, to.y, easeInOutQuad(travelT)) - Math.sin(travelT * Math.PI) * 72;
      if (travelT > 0 && impactT < 0.2) {
        drawRock(ctx, px, py, 24, travelT * 5, 11, c1, accent);
      }
      if (impactT > 0 && !missed) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          drawRock(ctx, to.x + Math.cos(a) * impactT * 48, to.y + Math.sin(a) * impactT * 42, 8, a, i, c1, accent);
        }
      }
      break;
    }

    // -----------------------------------------
    // POISON
    // -----------------------------------------
    case 'poison_sting': {
      const count = cfg.projectileCount ?? 4;
      for (let i = 0; i < count; i++) {
        const u = clamp01((elapsedMs - cfg.chargeMs - i * 40) / Math.max(100, cfg.travelMs));
        if (u > 0 && u < 1) {
          const px = lerp(from.x, to.x, u);
          const py = lerp(from.y, to.y, u) + (i - 1.5) * 10;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angle);
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(16, 0);
          ctx.lineTo(-10, -4);
          ctx.lineTo(-10, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      break;
    }

    case 'sludge_bomb': {
      if (travelT > 0 && impactT < 0.15) {
        const px = lerp(from.x, to.x, travelT);
        const py = lerp(from.y, to.y, travelT) - Math.sin(travelT * Math.PI) * 90;
        ctx.save();
        ctx.fillStyle = c1;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(px - 6, py - 6, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const d = 14 + impactT * 58;
          ctx.fillStyle = i % 2 === 0 ? c1 : c2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * d, Math.sin(a) * d + impactT * 22, 9 * (1 - impactT * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }

    case 'poison_jab': {
      drawElementalPunch(ctx, to.x, to.y, travelT, impactT, c1, c2, core, elapsedMs, 'poison');
      break;
    }

    case 'toxic': {
      const fade = impactT > 0.65 ? (1 - impactT) / 0.35 : 1;
      ctx.save();
      ctx.translate(to.x, to.y);
      ctx.globalAlpha = clamp01(fade);
      for (let i = 0; i < 8; i++) {
        const bx = (hash(i * 4.3) - 0.5) * 90;
        const by = 40 - ((elapsedMs * 0.14 + i * 26) % 92);
        const r = 7 + (i % 3) * 5;
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.strokeStyle = core;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    // -----------------------------------------
    // PSYCHIC, GHOST, DARK
    // -----------------------------------------
    case 'psychic':
    case 'confusion': {
      const rings = cfg.style === 'psychic' ? 5 : 3;
      const fade = impactT > 0.65 ? (1 - impactT) / 0.35 : 1;
      ctx.save();
      ctx.translate(to.x, to.y);
      ctx.globalAlpha = clamp01(fade);
      for (let i = 0; i < rings; i++) {
        const p = (elapsedMs * 0.004 + i / rings) % 1;
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.lineWidth = 6 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.ellipse(0, 0, 22 + p * 92, 16 + p * 74, Math.sin(elapsedMs * 0.01 + i) * 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'psyshock': {
      const count = cfg.projectileCount ?? 5;
      for (let i = 0; i < count; i++) {
        const u = clamp01((elapsedMs - cfg.chargeMs - i * 42) / Math.max(120, cfg.travelMs - 40));
        if (u > 0 && u < 1) {
          const px = lerp(from.x, to.x, u);
          const py = lerp(from.y, to.y, u) + (i - 2) * 16;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angle);
          ctx.fillStyle = c1;
          ctx.strokeStyle = core;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(20, 0);
          ctx.lineTo(0, -7);
          ctx.lineTo(-16, 0);
          ctx.lineTo(0, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'psybeam': {
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 22, c1, c2, core, elapsedMs, 14, false);
      break;
    }

    case 'future_sight': {
      ctx.save();
      ctx.translate(to.x, to.y);
      ctx.globalAlpha = clamp01(1 - Math.max(0, impactT - 0.5) / 0.5);
      for (let i = 0; i < 3; i++) {
        const r = 34 + i * 24 + Math.sin(elapsedMs * 0.02 + i) * 8;
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'hypnosis': {
      const rings = 4;
      for (let i = 0; i < rings; i++) {
        const u = clamp01((elapsedMs * 0.0028 + i / rings) % 1);
        const px = lerp(from.x, to.x, u);
        const py = lerp(from.y, to.y, u);
        ctx.save();
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 1 - Math.abs(u - 0.5) * 1.4;
        ctx.beginPath();
        ctx.arc(px, py, 16 + u * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'calm_mind': {
      ctx.save();
      ctx.translate(from.x, from.y);
      ctx.globalAlpha = clamp01(1 - Math.max(0, tTotal - 0.7) / 0.3);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, 38 + i * 16, 18 + i * 10, elapsedMs * 0.006 + i, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'shadow_ball': {
      // Dark violet orb charges, rockets across, detonates in dark rings
      if (chargeT < 1) {
        const r = lerp(8, 28, easeOutCubic(chargeT));
        ctx.save();
        ctx.translate(from.x, from.y);
        ctx.fillStyle = core;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (travelT > 0 && impactT < 0.2) {
        const px = lerp(from.x, to.x, easeInOutQuad(travelT));
        const py = lerp(from.y, to.y, easeInOutQuad(travelT));
        ctx.save();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(px, py, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(px, py, 32 + Math.sin(elapsedMs * 0.04) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, 20 + easeOutCubic(impactT) * 72, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 8 * (1 - impactT * 0.6);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'shadow_claw': {
      for (let i = -1; i <= 1; i++) {
        drawSlashArc(
          ctx,
          to.x + i * 20,
          to.y + i * 16,
          118,
          -0.75,
          20,
          travelT > 0.25 ? clamp01(travelT + impactT * 0.5) : 0,
          c1,
          core,
          14
        );
      }
      break;
    }

    case 'shadow_sneak': {
      ctx.save();
      ctx.fillStyle = core;
      ctx.globalAlpha = clamp01(1 - impactT);
      const px = lerp(from.x, to.x, easeOutCubic(travelT));
      const py = lerp(from.y + 30, to.y + 26, easeOutCubic(travelT));
      ctx.beginPath();
      ctx.ellipse(px, py, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (impactT > 0 && !missed) {
        drawSlashArc(ctx, to.x, to.y, 92, 0.4, 16, impactT, c2, accent, 12);
      }
      break;
    }

    case 'night_shade': {
      if (impactT > 0 || travelT > 0.3) {
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - Math.max(0, impactT - 0.45) / 0.55);
        ctx.fillStyle = '#09090B';
        ctx.beginPath();
        ctx.arc(0, 0, 62, 0, Math.PI * 2);
        ctx.fill();
        // Glowing crimson eyes inside darkness
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.ellipse(-20, -10, 12, 6, 0.3, 0, Math.PI * 2);
        ctx.ellipse(20, -10, 12, 6, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'dark_pulse': {
      const rings = 4;
      for (let i = 0; i < rings; i++) {
        const rp = clamp01((elapsedMs - cfg.chargeMs - i * 80) / Math.max(200, cfg.travelMs + cfg.impactMs * 0.5));
        if (rp > 0 && rp < 1) {
          ctx.save();
          ctx.translate(from.x, from.y);
          ctx.globalAlpha = (1 - rp) * 0.9;
          ctx.strokeStyle = i % 2 === 0 ? c2 : accent;
          ctx.lineWidth = 10 * (1 - rp * 0.5);
          ctx.beginPath();
          ctx.arc(0, 0, 20 + rp * 540, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'bite':
    case 'crunch': {
      const snap = impactT > 0 ? clamp01(impactT * 2.1) : easeOutCubic(travelT);
      const jawGap = lerp(58, 4, snap > 0.7 ? 1 : snap);
      const fade = impactT > 0.5 ? (1 - impactT) / 0.5 : 1;
      const toothCount = cfg.style === 'crunch' ? 6 : 4;
      const jawW = cfg.style === 'crunch' ? 116 : 86;
      ctx.save();
      ctx.translate(to.x, to.y);
      ctx.globalAlpha = clamp01(fade);
      // Upper fangs
      ctx.fillStyle = c1;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < toothCount; i++) {
        const x = lerp(-jawW / 2, jawW / 2, i / (toothCount - 1));
        ctx.beginPath();
        ctx.moveTo(x - 10, -jawGap - 18);
        ctx.lineTo(x, -jawGap + 14);
        ctx.lineTo(x + 10, -jawGap - 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Lower fangs
      for (let i = 0; i < toothCount; i++) {
        const x = lerp(-jawW / 2, jawW / 2, i / (toothCount - 1));
        ctx.beginPath();
        ctx.moveTo(x - 10, jawGap + 18);
        ctx.lineTo(x, jawGap - 14);
        ctx.lineTo(x + 10, jawGap + 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    // -----------------------------------------
    // DRAGON & FIGHTING
    // -----------------------------------------
    case 'dragon_pulse': {
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 34, c1, c2, core, elapsedMs, 6, true);
      break;
    }

    case 'dragon_breath': {
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 24, c1, c2, core, elapsedMs, 10, false);
      break;
    }

    case 'draco_meteor': {
      // Rain of blazing indigo-orange meteors from the upper sky!
      const count = Math.round((cfg.projectileCount ?? 6) * density);
      for (let i = 0; i < count; i++) {
        const localT = clamp01((elapsedMs - cfg.chargeMs - i * 68) / 260);
        if (localT > 0 && localT < 1) {
          const tx = to.x + (i - count / 2) * 28;
          const ty = to.y + (hash(i * 5) - 0.5) * 44;
          const sx = tx + 160;
          const sy = -60;
          const mx = lerp(sx, tx, localT);
          const my = lerp(sy, ty, localT);
          ctx.save();
          // Comet tail
          ctx.strokeStyle = c1;
          ctx.lineWidth = 18;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(mx + 64, my - 88);
          ctx.lineTo(mx, my);
          ctx.stroke();
          // Meteor rock core
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(mx, my, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        const hitT = clamp01((elapsedMs - cfg.chargeMs - i * 68 - 220) / 220);
        if (hitT > 0 && hitT < 1 && !missed) {
          const tx = to.x + (i - count / 2) * 28;
          const ty = to.y + (hash(i * 5) - 0.5) * 44;
          ctx.save();
          ctx.globalAlpha = 1 - hitT;
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.arc(tx, ty, 12 + hitT * 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      break;
    }

    case 'dragon_claw': {
      for (let i = -1; i <= 1; i++) {
        drawSlashArc(
          ctx,
          to.x + i * 22,
          to.y + i * 16,
          126,
          -0.68,
          20,
          travelT > 0.25 ? clamp01(travelT + impactT * 0.5) : 0,
          c1,
          core,
          14
        );
      }
      break;
    }

    case 'outrage': {
      const fade = impactT > 0.65 ? (1 - impactT) / 0.35 : 1;
      ctx.save();
      ctx.globalAlpha = clamp01(fade);
      for (let i = 0; i < 4; i++) {
        drawSlashArc(
          ctx,
          to.x + (hash(i + 2) - 0.5) * 48,
          to.y + (hash(i + 7) - 0.5) * 40,
          110,
          (i * 0.85) - 1.2,
          18,
          clamp01(travelT * 1.4 - i * 0.14),
          i % 2 === 0 ? c1 : c2,
          core,
          14
        );
      }
      ctx.restore();
      break;
    }

    case 'close_combat': {
      // Blistering flurry of punches, kicks, and impact speed rings!
      const hits = cfg.projectileCount ?? 6;
      for (let i = 0; i < hits; i++) {
        const localT = clamp01((elapsedMs - cfg.chargeMs - i * 68) / 170);
        if (localT > 0 && localT < 1) {
          const ox = (hash(i * 11.7) - 0.5) * 90;
          const oy = (hash(i * 17.3) - 0.5) * 70;
          ctx.save();
          ctx.translate(to.x + ox, to.y + oy);
          ctx.globalAlpha = 1 - localT;
          // Star impact burst
          ctx.fillStyle = i % 2 === 0 ? c1 : c2;
          drawStar(ctx, 0, 0, 14 + localT * 34, 6 + localT * 10, 7, i);
          ctx.fill();
          // Punch fist circle
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(0, 0, 14 * (1 - localT * 0.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      break;
    }

    case 'aura_sphere': {
      if (chargeT < 1) {
        const r = lerp(8, 28, easeOutCubic(chargeT));
        ctx.save();
        ctx.translate(from.x, from.y);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (travelT > 0 && impactT < 0.15) {
        const px = lerp(from.x, to.x, easeInOutQuad(travelT));
        const py = lerp(from.y, to.y, easeInOutQuad(travelT));
        ctx.save();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(px, py, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(px, py, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 8 * (1 - impactT * 0.6);
        ctx.beginPath();
        ctx.arc(0, 0, 18 + easeOutCubic(impactT) * 78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'focus_blast': {
      // High-intensity condensed orange-gold energy sphere + crater ring
      if (chargeT < 1) {
        const r = lerp(8, 36, easeOutCubic(chargeT));
        ctx.save();
        ctx.translate(from.x, from.y);
        ctx.strokeStyle = c2;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (travelT > 0 && impactT < 0.12) {
        const px = lerp(from.x, to.x, easeInOutQuad(travelT));
        const py = lerp(from.y, to.y, easeInOutQuad(travelT));
        ctx.save();
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(px, py, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(px, py, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        const r = 20 + easeOutCubic(impactT) * 102;
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c2;
        ctx.lineWidth = 10 * (1 - impactT * 0.6);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'karate_chop':
    case 'brick_break': {
      drawSlashArc(ctx, to.x, to.y, 120, Math.PI / 2, 0, travelT > 0.2 ? clamp01(travelT + impactT * 0.5) : 0, c1, core, 16);
      if (cfg.style === 'brick_break' && impactT > 0 && !missed) {
        // Shattering barrier fragments
        for (let i = 0; i < 6; i++) {
          const sx = to.x + (i % 2 === 0 ? -1 : 1) * (10 + impactT * 62);
          const sy = to.y + (i - 2.5) * 16 + impactT * 24;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(impactT * 3 + i);
          ctx.globalAlpha = 1 - impactT;
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(-8, -8, 16, 16);
          ctx.restore();
        }
      }
      break;
    }

    // -----------------------------------------
    // NORMAL, FLYING, BUG, STEEL, FAIRY
    // -----------------------------------------
    case 'hyper_beam': {
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 52, c1, c2, core, elapsedMs, 4, true);
      if (impactT > 0 && !missed) {
        const r = 24 + easeOutCubic(impactT) * 108;
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'quick_attack': {
      ctx.save();
      ctx.globalAlpha = clamp01(1 - impactT);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(from.x, from.y + i * 16);
        ctx.lineTo(lerp(from.x, to.x, easeOutCubic(travelT)), lerp(from.y, to.y, easeOutCubic(travelT)) + i * 16);
        ctx.stroke();
      }
      ctx.restore();
      if (impactT > 0 && !missed) {
        drawHitBurst(ctx, to.x, to.y, impactT, '#F8FAFC', '#94A3B8', 42);
      }
      break;
    }

    case 'body_slam': {
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(to.x, to.y + 26);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 8 * (1 - impactT * 0.6);
        ctx.beginPath();
        ctx.ellipse(0, 0, 26 + easeOutCubic(impactT) * 96, 12 + impactT * 24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'tackle': {
      if (impactT > 0 && !missed) {
        drawHitBurst(ctx, to.x, to.y, impactT, '#FFFFFF', '#94A3B8', 48);
      }
      break;
    }

    case 'scratch':
    case 'metal_claw': {
      for (let i = -1; i <= 1; i++) {
        drawSlashArc(ctx, to.x + i * 16, to.y + i * 14, 94, -0.75, 14, travelT > 0.25 ? clamp01(travelT + impactT * 0.5) : 0, c1, core, 8);
      }
      break;
    }

    case 'slash': {
      drawSlashArc(ctx, to.x, to.y, 134, -0.72, 18, travelT > 0.2 ? clamp01(travelT + impactT * 0.5) : 0, c2, core, 12);
      break;
    }

    case 'brave_bird': {
      // Blue feathered aura dive across stage + impact explosion + subtle recoil glint
      const px = lerp(from.x, to.x, easeInOutQuad(travelT));
      const py = lerp(from.y, to.y, easeInOutQuad(travelT)) - Math.sin(travelT * Math.PI) * 58;
      if (travelT > 0 && impactT < 0.25) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.moveTo(52, 0);
        ctx.lineTo(-42, -32);
        ctx.lineTo(-24, 0);
        ctx.lineTo(-42, 32);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.moveTo(32, 0);
        ctx.lineTo(-20, -14);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-20, 14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        drawHitBurst(ctx, to.x, to.y, impactT, '#FFFFFF', c1, 88);
        if (state.recoil && impactT > 0.35 && impactT < 0.85) {
          drawHitBurst(ctx, from.x, from.y, (impactT - 0.35) / 0.5, '#FEF08A', '#F97316', 32);
        }
      }
      break;
    }

    case 'air_slash': {
      // Visible glowing crescent wind blades flying cleanly to target!
      const count = cfg.projectileCount ?? 3;
      for (let i = 0; i < count; i++) {
        const u = clamp01((elapsedMs - cfg.chargeMs - i * 70) / Math.max(120, cfg.travelMs - 60));
        if (u > 0 && u < 1) {
          const px = lerp(from.x, to.x, u);
          const py = lerp(from.y, to.y, u) + (i - 1) * 20;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angle);
          ctx.strokeStyle = c2;
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-8, 0, 28, -Math.PI * 0.42, Math.PI * 0.42);
          ctx.stroke();
          ctx.strokeStyle = core;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'wing_attack':
    case 'aerial_ace': {
      drawSlashArc(ctx, to.x, to.y - 12, 114, -0.45, 22, travelT > 0.2 ? clamp01(travelT + impactT * 0.5) : 0, c2, core, 11);
      drawSlashArc(ctx, to.x, to.y + 12, 114, 0.45, -22, travelT > 0.2 ? clamp01(travelT + impactT * 0.5) : 0, c1, core, 10);
      break;
    }

    case 'bug_bite': {
      drawSlashArc(ctx, to.x - 16, to.y, 70, 0.9, 14, clamp01(travelT + impactT), c1, core, 9);
      drawSlashArc(ctx, to.x + 16, to.y, 70, -0.9, -14, clamp01(travelT + impactT), c2, core, 9);
      break;
    }

    case 'x_scissor': {
      const p = travelT > 0.2 ? clamp01(travelT + impactT * 0.5) : 0;
      drawSlashArc(ctx, to.x, to.y, 134, -0.78, 0, p, c1, core, 16);
      drawSlashArc(ctx, to.x, to.y, 134, 0.78, 0, p, c2, core, 16);
      break;
    }

    case 'bug_buzz': {
      for (let i = 0; i < 4; i++) {
        const rp = clamp01((elapsedMs - cfg.chargeMs - i * 65) / 280);
        if (rp > 0 && rp < 1) {
          ctx.save();
          ctx.translate(to.x, to.y);
          ctx.globalAlpha = 1 - rp;
          ctx.strokeStyle = i % 2 === 0 ? c1 : core;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 18 + rp * 82, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'bullet_punch': {
      const count = cfg.projectileCount ?? 4;
      for (let i = 0; i < count; i++) {
        const lp = clamp01((elapsedMs - cfg.chargeMs - i * 55) / 140);
        if (lp > 0 && lp < 1) {
          drawHitBurst(ctx, to.x + (i - 1.5) * 20, to.y + (hash(i) - 0.5) * 32, lp, core, c1, 32);
        }
      }
      break;
    }

    case 'iron_tail': {
      drawSlashArc(ctx, to.x, to.y, 146, -0.25, 28, travelT > 0.2 ? clamp01(travelT + impactT * 0.5) : 0, c1, core, 18);
      if (impactT > 0 && !missed) {
        drawHitBurst(ctx, to.x, to.y, impactT, '#FFFFFF', c1, 66);
      }
      break;
    }

    case 'flash_cannon': {
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 34, c2, c1, core, elapsedMs, 0, true);
      break;
    }

    case 'dazzling_gleam': {
      const fade = impactT > 0.6 ? (1 - impactT) / 0.4 : 1;
      ctx.save();
      ctx.globalAlpha = clamp01(fade * 0.85);
      drawStar(ctx, to.x, to.y, 50 + tTotal * 90, 20 + tTotal * 25, 8, elapsedMs * 0.008);
      ctx.fillStyle = core;
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'play_rough': {
      if (impactT > 0 || travelT > 0.25) {
        ctx.save();
        ctx.globalAlpha = clamp01(1 - Math.max(0, impactT - 0.5) / 0.5);
        for (let i = 0; i < 6; i++) {
          const ox = (hash(i * 5) - 0.5) * 86;
          const oy = (hash(i * 9) - 0.5) * 66;
          drawStar(ctx, to.x + ox, to.y + oy, 18, 8, 5, elapsedMs * 0.02 + i);
          ctx.fillStyle = i % 2 === 0 ? c1 : c2;
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }

    case 'moonblast': {
      if (chargeT < 1) {
        ctx.save();
        ctx.translate(from.x, from.y - 38);
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(0, 0, lerp(10, 34, easeOutCubic(chargeT)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (travelT > 0 && impactT < 0.2) {
        const px = lerp(from.x, to.x, easeInOutQuad(travelT));
        const py = lerp(from.y - 38, to.y, easeInOutQuad(travelT));
        ctx.save();
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(px, py, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(px, py, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 10 * (1 - impactT * 0.6);
        ctx.beginPath();
        ctx.arc(0, 0, 22 + easeOutCubic(impactT) * 90, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    // -----------------------------------------
    // SIGNATURE & CLASSIC UPGRADES (v2)
    // -----------------------------------------
    case 'water_shuriken': {
      // Three rapid spinning giant translucent aqua 4-point star shurikens with water-ring trails
      const count = 3;
      for (let i = 0; i < count; i++) {
        const localTravel = clamp01((elapsedMs - cfg.chargeMs - i * 85) / Math.max(120, cfg.travelMs - 60));
        if (localTravel > 0 && localTravel < 1) {
          const px = lerp(from.x, to.x, easeOutCubic(localTravel));
          const py = lerp(from.y, to.y, easeOutCubic(localTravel)) + (i - 1) * 18 * (1 - localTravel * 0.6);
          ctx.save();
          ctx.translate(px, py);
          // Trailing aqua ring
          ctx.strokeStyle = 'rgba(186,230,253,0.72)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(-Math.cos(angle) * 20, -Math.sin(angle) * 20, 14 + i * 2, 0, Math.PI * 2);
          ctx.stroke();

          ctx.rotate(elapsedMs * 0.042 + i * 1.1);
          drawStar(ctx, 0, 0, 28, 8, 4, 0);
          ctx.fillStyle = 'rgba(56,189,248,0.88)';
          ctx.fill();
          ctx.strokeStyle = core;
          ctx.lineWidth = 3;
          ctx.stroke();
          drawStar(ctx, 0, 0, 18, 5, 4, Math.PI / 4);
          ctx.fillStyle = c2;
          ctx.fill();
          ctx.restore();
        }
        const hitP = clamp01((elapsedMs - cfg.chargeMs - i * 85 - 190) / 220);
        if (hitP > 0 && hitP < 1 && !missed) {
          drawSplashDroplets(ctx, to.x + (i - 1) * 16, to.y + (i - 1) * 8, hitP, Math.max(5, Math.round(10 * density)), c1, core);
        }
      }
      break;
    }

    case 'dragon_ascent': {
      // Phase 1: Emerald-gold spiraling upward launch streak from attacker
      if (chargeT < 1) {
        ctx.save();
        ctx.globalAlpha = clamp01(1 - Math.max(0, chargeT - 0.7) / 0.3);
        const h = lerp(30, 290, easeOutCubic(chargeT));
        ctx.strokeStyle = c1;
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(from.x, from.y - h);
        ctx.stroke();
        ctx.strokeStyle = c2;
        ctx.lineWidth = 9;
        ctx.stroke();
        // Golden spiral bands
        ctx.strokeStyle = core;
        ctx.lineWidth = 3;
        for (let b = 0; b < 3; b++) {
          const by = from.y - ((elapsedMs * 0.65 + b * 68) % Math.max(40, h));
          ctx.beginPath();
          ctx.ellipse(from.x, by, 38, 12, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      // Phase 2: Stratospheric blazing meteoric dive straight into target!
      if (travelT > 0 && impactT < 0.25) {
        const sx = to.x + (attackerSide === 'player' ? -160 : 160);
        const sy = -40;
        const px = lerp(sx, to.x, easeInOutQuad(travelT));
        const py = lerp(sy, to.y, easeInOutQuad(travelT));
        const diveAngle = Math.atan2(to.y - sy, to.x - sx);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(diveAngle);
        // Emerald-gold plasma cone
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.moveTo(64, 0);
        ctx.lineTo(-96, -34);
        ctx.lineTo(-68, 0);
        ctx.lineTo(-96, 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.moveTo(46, 0);
        ctx.lineTo(-64, -18);
        ctx.lineTo(-42, 0);
        ctx.lineTo(-64, 18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(16, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Phase 3: Cataclysmic shockwave pillars & rings
      if (impactT > 0 && !missed) {
        const fade = clamp01(1 - impactT);
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = fade;
        // Expanding golden-emerald shockwave rings
        for (let rIdx = 0; rIdx < 2; rIdx++) {
          const rp = clamp01(impactT * 1.25 - rIdx * 0.2);
          ctx.strokeStyle = rIdx === 0 ? c2 : c1;
          ctx.lineWidth = (10 - rIdx * 3) * (1 - rp * 0.65);
          ctx.beginPath();
          ctx.ellipse(0, 22, 24 + rp * 138, 12 + rp * 44, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Rising emerald-gold energy pillars
        const pillars = Math.max(3, Math.round(5 * density));
        for (let i = 0; i < pillars; i++) {
          const px = (i - (pillars - 1) / 2) * 34;
          const ph = (96 + (1 - Math.abs(i - (pillars - 1) / 2) * 0.2) * 84) * (1 - impactT * 0.45);
          ctx.fillStyle = i % 2 === 0 ? c1 : c2;
          ctx.fillRect(px - 8, 28 - ph, 16, ph);
          ctx.fillStyle = core;
          ctx.fillRect(px - 3, 28 - ph, 6, ph * 0.9);
        }
        ctx.restore();
      }
      break;
    }

    case 'psystrike': {
      // Phase 1: Reality warp ring + 3 orbiting magenta kinetic spheres around target
      if (impactT === 0 && tTotal > 0) {
        const orbitR = lerp(110, 48, easeOutCubic(clamp01(chargeT * 0.7 + travelT * 0.5)));
        ctx.save();
        ctx.translate(to.x, to.y);
        // Distorted psychic grid ring
        ctx.strokeStyle = 'rgba(192,132,252,0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, orbitR * 1.15, orbitR * 0.52, elapsedMs * 0.004, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const a = elapsedMs * 0.012 + (i / 3) * Math.PI * 2;
          const sx = Math.cos(a) * orbitR;
          const sy = Math.sin(a) * orbitR * 0.62;
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.arc(sx, sy, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.arc(sx, sy, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(sx, sy, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      // Phase 2: All spheres converge & shatter in geometric magenta shards!
      if (impactT > 0 && !missed) {
        const fade = clamp01(1 - impactT);
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = fade;
        // Converging shock ring
        ctx.strokeStyle = core;
        ctx.lineWidth = 8 * (1 - impactT * 0.7);
        ctx.beginPath();
        ctx.arc(0, 0, 18 + easeOutCubic(impactT) * 98, 0, Math.PI * 2);
        ctx.stroke();
        // Shattering geometric crystal shards
        const shards = Math.max(6, Math.round(12 * density));
        for (let i = 0; i < shards; i++) {
          const a = (i / shards) * Math.PI * 2 + 0.2;
          const d = 14 + easeOutCubic(impactT) * 92;
          ctx.save();
          ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
          ctx.rotate(a + impactT * 3.5);
          ctx.fillStyle = i % 3 === 0 ? core : i % 2 === 0 ? c2 : c1;
          drawPolygon(ctx, 0, 0, 12 * (1 - impactT * 0.45), 3, 0);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      break;
    }

    case 'dragon_rush': {
      // Roaring cyan-indigo dragon energy comet charging from attacker to target
      const px = lerp(from.x, to.x, easeInOutQuad(travelT));
      const py = lerp(from.y, to.y, easeInOutQuad(travelT));
      if (travelT > 0 && impactT < 0.25) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        // Trailing dragon energy mane
        for (let t = 0; t < 4; t++) {
          ctx.fillStyle = t % 2 === 0 ? c1 : c2;
          ctx.globalAlpha = 0.85 - t * 0.18;
          ctx.beginPath();
          ctx.ellipse(-t * 28, Math.sin(elapsedMs * 0.03 + t) * 5, 36 - t * 6, 26 - t * 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Stylized roaring dragon head crest silhouette
        ctx.globalAlpha = 1;
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.moveTo(56, 0);
        ctx.lineTo(14, -30);
        ctx.lineTo(-28, -22);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-28, 22);
        ctx.lineTo(14, 30);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = c1;
        ctx.lineWidth = 4;
        ctx.stroke();
        // Glowing white eyes
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.ellipse(22, -10, 7, 3.5, 0.3, 0, Math.PI * 2);
        ctx.ellipse(22, 10, 7, 3.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 12 * (1 - impactT * 0.7);
        ctx.beginPath();
        ctx.arc(0, 0, 22 + easeOutCubic(impactT) * 104, 0, Math.PI * 2);
        ctx.stroke();
        drawHitBurst(ctx, 0, 0, impactT, core, c2, 82);
        ctx.restore();
      }
      break;
    }

    case 'headbutt': {
      // Snappy horizontal kinetic shockwave arc & double dust rings
      if (travelT > 0 && impactT < 0.35) {
        const px = lerp(from.x, to.x, easeOutCubic(travelT));
        const py = lerp(from.y, to.y, easeOutCubic(travelT));
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.strokeStyle = core;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(-6, 0, 26, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.globalAlpha = clamp01(1 - impactT);
        for (let r = 0; r < 2; r++) {
          const rp = clamp01(impactT * 1.35 - r * 0.22);
          ctx.strokeStyle = r === 0 ? core : c2;
          ctx.lineWidth = 6 * (1 - rp * 0.65);
          ctx.beginPath();
          ctx.arc(0, 0, 16 + rp * 58, 0, Math.PI * 2);
          ctx.stroke();
        }
        drawHitBurst(ctx, 0, 0, impactT, core, '#CBD5E1', 50);
        ctx.restore();
      }
      break;
    }

    case 'fly': {
      // Upward wind streak -> sky shadow -> high-speed diagonal dive slash & landing impact ring
      if (chargeT < 1) {
        ctx.save();
        ctx.globalAlpha = clamp01(1 - chargeT * 0.4);
        ctx.strokeStyle = core;
        ctx.lineWidth = 5;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(from.x + i * 18, from.y + 20);
          ctx.lineTo(from.x + i * 18, from.y - chargeT * 220);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (travelT > 0 && impactT < 0.25) {
        // Expanding sky shadow under target before dive hits
        ctx.save();
        ctx.fillStyle = 'rgba(15,23,42,0.38)';
        ctx.beginPath();
        ctx.ellipse(to.x, to.y + 28, 18 + travelT * 36, 8 + travelT * 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const sx = to.x + (attackerSide === 'player' ? -150 : 150);
        const sy = -30;
        const px = lerp(sx, to.x, easeInOutQuad(travelT));
        const py = lerp(sy, to.y, easeInOutQuad(travelT));
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.atan2(to.y - sy, to.x - sx));
        ctx.strokeStyle = c1;
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-64, 0);
        ctx.lineTo(36, 0);
        ctx.stroke();
        ctx.strokeStyle = core;
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.restore();
      }
      if (impactT > 0 && !missed) {
        ctx.save();
        ctx.translate(to.x, to.y + 24);
        ctx.globalAlpha = clamp01(1 - impactT);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 8 * (1 - impactT * 0.65);
        ctx.beginPath();
        ctx.ellipse(0, 0, 22 + impactT * 88, 10 + impactT * 26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    // -----------------------------------------
    // CLEAN FALLBACKS (never generic blob spam!)
    // -----------------------------------------
    case 'generic_physical': {
      drawSlashArc(ctx, to.x, to.y, 108, -0.65, 14, clamp01(travelT + impactT * 0.5), c1, core, 11);
      if (impactT > 0 && !missed) {
        drawHitBurst(ctx, to.x, to.y, impactT, core, c1, 52);
      }
      break;
    }

    case 'generic_special': {
      drawPressurizedBeam(ctx, from, to, chargeT, travelT, impactT, 22, c1, c2, core, elapsedMs, 4, false);
      break;
    }

    case 'generic_status':
    default: {
      ctx.save();
      ctx.translate(to.x, to.y);
      ctx.globalAlpha = clamp01(1 - impactT);
      ctx.strokeStyle = c1;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 28 + tTotal * 44, 18 + tTotal * 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
  }

  // ===== SUBTLE 18-TYPE IMPACT IDENTITY ACCENTS =====
  if (!missed && impactT > 0 && cfg.impactType && !state.isHeal && !state.isBoost && !state.isProtect) {
    drawTypeAccent(ctx, to.x, to.y, impactT, cfg.impactType, Boolean(reducedEffects));
  }

  // ===== SUBTLE, CRISP COMBAT CALLOUT ACCENTS (NEVER generic anime clutter!) =====
  if (!missed && impactT > 0) {
    // Not very effective: small muted dampening ring
    if (effectiveness !== undefined && effectiveness > 0 && effectiveness <= 0.6) {
      ctx.save();
      ctx.translate(to.x, to.y);
      ctx.globalAlpha = clamp01((1 - impactT) * 0.55);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 32 + impactT * 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Super effective: crisp 8-point elemental starburst ring right at impact point
    if (effectiveness !== undefined && effectiveness >= 1.5 && impactT < 0.72) {
      const p = impactT / 0.72;
      ctx.save();
      ctx.translate(to.x, to.y);
      ctx.globalAlpha = clamp01(1 - p);
      ctx.strokeStyle = c1;
      ctx.lineWidth = 5 * (1 - p * 0.6);
      drawStar(ctx, 0, 0, 38 + p * 68, 20 + p * 26, 8, 0.2);
      ctx.stroke();
      ctx.restore();
    }

    // Critical hit: razor-sharp diagonal cut-flash across impact point (GBA/DS classic!)
    if (critical && impactT < 0.42 && !reducedEffects) {
      const p = impactT / 0.42;
      ctx.save();
      ctx.translate(to.x, to.y);
      ctx.rotate(-0.42);
      ctx.globalAlpha = clamp01(1 - p);
      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(-130, -4 * (1 - p), 260, 8 * (1 - p));
      ctx.restore();
    }
  }
}

function drawTypeAccent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  element: string,
  reduced: boolean
) {
  if (progress <= 0 || progress >= 1) return;
  const fade = clamp01(1 - progress);
  const n = reduced ? 3 : 6;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = fade * (reduced ? 0.65 : 0.85);

  switch (element) {
    case 'Bug':
      // Fluttering bright lime specks & subtle silk web lines
      ctx.strokeStyle = '#D9F99D';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + progress * 0.8;
        const d = 22 + progress * 48;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
        ctx.stroke();
        ctx.fillStyle = '#A3E635';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'Fairy':
      // Pastel star sparkles drifting gently outward
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.4;
        const d = 18 + progress * 54;
        drawStar(ctx, Math.cos(a) * d, Math.sin(a) * d - progress * 12, 8 * (1 - progress * 0.35), 3.5, 4, progress * 2 + i);
        ctx.fillStyle = i % 2 === 0 ? '#F9A8D4' : '#FDF2F8';
        ctx.fill();
      }
      break;
    case 'Steel':
      // Crisp metallic cross-glint
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3 * fade;
      ctx.beginPath();
      ctx.moveTo(-42 * (0.5 + progress * 0.6), 0);
      ctx.lineTo(42 * (0.5 + progress * 0.6), 0);
      ctx.moveTo(0, -42 * (0.5 + progress * 0.6));
      ctx.lineTo(0, 42 * (0.5 + progress * 0.6));
      ctx.stroke();
      break;
    case 'Poison':
      // Rising toxic vapor bubbles
      for (let i = 0; i < n; i++) {
        const bx = (hash(i * 6.3) - 0.5) * 76;
        const by = 18 - progress * (38 + hash(i + 2) * 32);
        ctx.fillStyle = i % 2 === 0 ? '#A855F7' : '#C084FC';
        ctx.beginPath();
        ctx.arc(bx, by, 4.5 + (i % 2) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'Ghost':
      // Drifting spectral wisps
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - progress * 1.4;
        const d = 24 + progress * 44;
        ctx.fillStyle = i % 2 === 0 ? '#7C3AED' : '#DDD6FE';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, 8, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'Dark':
      // Jagged dark crescent shadows
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 5 * fade;
      for (let i = -1; i <= 1; i += 2) {
        ctx.beginPath();
        ctx.arc(i * progress * 24, 0, 34, i > 0 ? -0.9 : Math.PI - 0.9, i > 0 ? 0.9 : Math.PI + 0.9);
        ctx.stroke();
      }
      break;
    case 'Flying':
      // Scattered curved feathers
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const d = 18 + progress * 60;
        ctx.save();
        ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
        ctx.rotate(a + progress * 1.8);
        ctx.fillStyle = i % 2 === 0 ? '#F8FAFC' : '#BAE6FD';
        ctx.beginPath();
        ctx.ellipse(0, 0, 9, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    case 'Rock':
    case 'Ground':
      // Angular stone chips & dust puffs
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - 0.3;
        const d = 18 + progress * 52;
        drawPolygon(ctx, Math.cos(a) * d, Math.sin(a) * d + progress * progress * 22, 6, 5, progress * 3 + i);
        ctx.fillStyle = element === 'Rock' ? '#A8A29E' : '#D97706';
        ctx.fill();
      }
      break;
    case 'Fighting':
      // Crisp outward shock dashes
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 3 * fade;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (24 + progress * 20), Math.sin(a) * (24 + progress * 20));
        ctx.lineTo(Math.cos(a) * (40 + progress * 44), Math.sin(a) * (40 + progress * 44));
        ctx.stroke();
      }
      break;
    default:
      break;
  }
  ctx.restore();
}

function drawElectricSparks(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  count: number,
  outer: string,
  core: string
) {
  const fade = clamp01(1 - Math.max(0, progress - 0.35) / 0.65);
  ctx.save();
  ctx.globalAlpha = fade;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.3;
    const d1 = 18 + progress * 22;
    const d2 = 34 + progress * 56;
    drawBolt(
      ctx,
      cx + Math.cos(a) * d1,
      cy + Math.sin(a) * d1,
      cx + Math.cos(a) * d2,
      cy + Math.sin(a) * d2,
      3,
      9,
      i * 19.3,
      outer,
      core,
      3
    );
  }
  ctx.restore();
}

function drawSplashDroplets(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  count: number,
  color: string,
  core: string
) {
  const fade = clamp01(1 - progress);
  ctx.save();
  ctx.globalAlpha = fade;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const speed = 42 + hash(i * 4.7) * 58;
    const x = cx + Math.cos(a) * speed * progress;
    const y = cy + Math.sin(a) * speed * progress + progress * progress * 38;
    ctx.fillStyle = i % 3 === 0 ? core : color;
    ctx.beginPath();
    ctx.arc(x, y, 4.5 + (i % 3) * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawElementalPunch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  travelT: number,
  impactT: number,
  c1: string,
  c2: string,
  core: string,
  elapsedMs: number,
  kind: 'fire' | 'ice' | 'electric' | 'poison'
) {
  if (travelT <= 0) return;
  const fade = impactT > 0.55 ? (1 - impactT) / 0.45 : 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = clamp01(fade);
  const s = easeOutCubic(Math.min(1, travelT * 1.4)) * (1 + impactT * 0.25);
  ctx.scale(s, s);
  // Crisp stylized fist silhouette
  ctx.fillStyle = c1;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-24, -22, 48, 44, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.roundRect(-14, -12, 28, 12, 6);
  ctx.fill();
  ctx.restore();

  if (impactT > 0) {
    if (kind === 'electric') drawElectricSparks(ctx, cx, cy, impactT, 10, c1, core);
    else if (kind === 'ice') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 1 - impactT;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        drawPolygon(ctx, Math.cos(a) * impactT * 62, Math.sin(a) * impactT * 62, 10, 4, a);
        ctx.fillStyle = core;
        ctx.fill();
      }
      ctx.restore();
    } else if (kind === 'fire') {
      drawHitBurst(ctx, cx, cy, impactT, core, c2, 68);
    } else {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 1 - impactT;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + elapsedMs * 0.005;
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * impactT * 52, Math.sin(a) * impactT * 52, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function drawHitBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  core: string,
  outer: string,
  radius: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = clamp01(1 - progress);
  drawStar(ctx, 0, 0, radius * (0.45 + progress * 0.75), radius * 0.25, 8, 0.35);
  ctx.fillStyle = outer;
  ctx.fill();
  drawStar(ctx, 0, 0, radius * (0.28 + progress * 0.42), radius * 0.14, 8, 0.35);
  ctx.fillStyle = core;
  ctx.fill();
  ctx.restore();
}
