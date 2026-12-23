import { useEffect, useRef } from 'react';
import {
  getMoveAnimConfig,
  MAPPED_MOVE_FX_KEYS,
  MOVE_ANIM_ALIASES,
  normalizeMoveKey,
} from '../data/moveAnimationRegistry';
import { ElementType, StatusEffect } from '../types/game';
import { drawBattleMoveFrame, STAGE_H, STAGE_W } from './battleFxDrawers';

export interface ActiveBattleFX {
  id: number;
  moveId: string;
  element: ElementType;
  category: 'Physical' | 'Special' | 'Status';
  attackerSide: 'player' | 'enemy';
  effectiveness?: number;
  isHeal?: boolean;
  isBoost?: boolean;
  isProtect?: boolean;
  missed?: boolean;
  critical?: boolean;
  recoil?: number;
  drainHeal?: number;
  statusInflicted?: StatusEffect;
}

const IS_MOBILE =
  typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

// Re-export registry helpers so existing callers keep working seamlessly
export const MOVE_FX_ALIASES = MOVE_ANIM_ALIASES;
export { normalizeMoveKey, MAPPED_MOVE_FX_KEYS };

/**
 * 60fps Canvas2D GBA/DS/3DS-style attack animation overlay.
 * Driven strictly by performance.now() with zero per-frame React re-renders
 * and deterministic cleanup so animations never overlap or freeze.
 */
export function BattleAttackFX({
  fx,
  reducedEffects = false,
}: {
  fx: ActiveBattleFX | null;
  reducedEffects?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!fx) {
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);
      return;
    }

    const cfg = getMoveAnimConfig(fx.moveId, fx.element, fx.category);
    const startMs = performance.now();
    let rafId = 0;
    let active = true;

    const tick = (now: number) => {
      if (!active) return;
      const elapsedMs = Math.max(0, now - startMs);
      drawBattleMoveFrame(ctx, {
        cfg,
        attackerSide: fx.attackerSide,
        elapsedMs,
        effectiveness: fx.effectiveness,
        isHeal: fx.isHeal,
        isBoost: fx.isBoost,
        isProtect: fx.isProtect,
        missed: fx.missed,
        critical: fx.critical,
        recoil: fx.recoil,
        drainHeal: fx.drainHeal,
        statusInflicted: fx.statusInflicted,
        isMobile: IS_MOBILE,
        reducedEffects,
      });

      if (elapsedMs < cfg.totalMs + 140) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, STAGE_W, STAGE_H);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);
    };
  }, [fx, reducedEffects]);

  return (
    <canvas
      ref={canvasRef}
      width={STAGE_W}
      height={STAGE_H}
      className="pointer-events-none absolute inset-0 w-full h-full z-30"
    />
  );
}

/**
 * Crisp handheld-style lingering status indicators overlaid on affected Pokémon sprites.
 */
export function StatusFXOverlay({
  status,
  reducedEffects = false,
}: {
  status: StatusEffect;
  reducedEffects?: boolean;
}) {
  if (status === 'None') return null;

  if (status === 'Burn') {
    return (
      <div className="absolute inset-0 pointer-events-none flex items-end justify-center gap-2.5 pb-3">
        <span className="w-2.5 h-4 rounded-t-full bg-orange-500 border border-yellow-200 animate-fx-float-up" />
        <span
          className="w-2 h-3 rounded-t-full bg-amber-300 border border-orange-500 animate-fx-float-up"
          style={{ animationDelay: '0.32s' }}
        />
        <span
          className="w-2.5 h-4 rounded-t-full bg-red-500 border border-amber-200 animate-fx-float-up"
          style={{ animationDelay: '0.64s' }}
        />
      </div>
    );
  }

  if (status === 'Poison') {
    return (
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center gap-3">
        <span className="w-3 h-3 rounded-full bg-purple-600/90 border border-fuchsia-200 animate-fx-float-up" />
        <span
          className="w-2 h-2 rounded-full bg-fuchsia-500/90 border border-purple-100 animate-fx-float-up"
          style={{ animationDelay: '0.45s' }}
        />
        <span
          className="w-2.5 h-2.5 rounded-full bg-violet-600/90 border border-fuchsia-200 animate-fx-float-up"
          style={{ animationDelay: '0.85s' }}
        />
      </div>
    );
  }

  if (status === 'Paralyze') {
    return (
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
        <path
          d="M22,20 L12,42 L26,42 L15,66"
          stroke="#FACC15"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={reducedEffects ? undefined : 'animate-pulse'}
        />
        <path
          d="M84,26 L74,46 L88,46 L76,70"
          stroke="#FEF08A"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={reducedEffects ? undefined : 'animate-pulse'}
          style={{ animationDelay: '0.2s' }}
        />
      </svg>
    );
  }

  if (status === 'Sleep') {
    return (
      <div className="absolute -top-2 right-2 pointer-events-none flex flex-col items-end font-display font-extrabold text-indigo-100 drop-shadow-[0_2px_3px_rgba(15,23,42,0.85)]">
        <span className="text-sm leading-none animate-fx-float-up">Z</span>
        <span
          className="text-[11px] leading-none animate-fx-float-up"
          style={{ animationDelay: '0.45s' }}
        >
          z
        </span>
        <span
          className="text-[9px] leading-none animate-fx-float-up"
          style={{ animationDelay: '0.9s' }}
        >
          z
        </span>
      </div>
    );
  }

  if (status === 'Freeze') {
    return (
      <div className="absolute inset-2 rounded-lg border-2 border-cyan-100/90 bg-cyan-300/22 pointer-events-none">
        <svg viewBox="0 0 100 100" className="w-full h-full opacity-75">
          <polygon points="18,12 34,26 12,38" fill="#E0F2FE" />
          <polygon points="84,18 68,36 90,46" fill="#BAE6FD" />
          <polygon points="22,88 38,68 48,90" fill="#7DD3FC" />
          <polygon points="82,86 64,70 88,60" fill="#E0F2FE" />
        </svg>
      </div>
    );
  }

  return null;
}
