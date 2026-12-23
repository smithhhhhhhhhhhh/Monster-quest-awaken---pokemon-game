import { ELEMENT_META } from './elements';
import { ElementType } from '../types/game';

export type MoveAnimStyle =
  // Fire
  | 'flamethrower'
  | 'fire_blast'
  | 'ember'
  | 'fire_spin'
  | 'blast_burn'
  | 'flame_wheel'
  | 'fire_punch'
  | 'will_o_wisp'
  // Electric
  | 'thunderbolt'
  | 'thunder'
  | 'volt_tackle'
  | 'thunder_wave'
  | 'thunder_shock'
  | 'thunder_punch'
  // Water
  | 'hydro_pump'
  | 'hydro_cannon'
  | 'water_gun'
  | 'surf'
  | 'aqua_jet'
  | 'waterfall'
  | 'bubble_beam'
  // Grass
  | 'solar_beam'
  | 'razor_leaf'
  | 'vine_whip'
  | 'leaf_storm'
  | 'energy_ball'
  | 'giga_drain'
  | 'leaf_blade'
  | 'petal_dance'
  | 'sleep_powder'
  // Ice
  | 'ice_beam'
  | 'blizzard'
  | 'ice_shard'
  | 'ice_punch'
  | 'aurora_beam'
  // Ground & Rock
  | 'earthquake'
  | 'earth_power'
  | 'rock_slide'
  | 'stone_edge'
  | 'dig'
  | 'mud_shot'
  | 'rock_throw'
  // Poison
  | 'poison_sting'
  | 'sludge_bomb'
  | 'poison_jab'
  | 'toxic'
  // Psychic & Ghost & Dark
  | 'psychic'
  | 'psyshock'
  | 'psybeam'
  | 'confusion'
  | 'future_sight'
  | 'hypnosis'
  | 'calm_mind'
  | 'shadow_ball'
  | 'shadow_claw'
  | 'shadow_sneak'
  | 'night_shade'
  | 'dark_pulse'
  | 'bite'
  | 'crunch'
  // Dragon & Fighting
  | 'dragon_pulse'
  | 'dragon_breath'
  | 'draco_meteor'
  | 'dragon_claw'
  | 'outrage'
  | 'close_combat'
  | 'aura_sphere'
  | 'focus_blast'
  | 'karate_chop'
  | 'brick_break'
  // Normal & Flying & Bug & Steel & Fairy
  | 'hyper_beam'
  | 'quick_attack'
  | 'body_slam'
  | 'tackle'
  | 'scratch'
  | 'slash'
  | 'brave_bird'
  | 'air_slash'
  | 'wing_attack'
  | 'aerial_ace'
  | 'bug_bite'
  | 'x_scissor'
  | 'bug_buzz'
  | 'bullet_punch'
  | 'metal_claw'
  | 'iron_tail'
  | 'flash_cannon'
  | 'dazzling_gleam'
  | 'play_rough'
  | 'moonblast'
  // Signature & Extra Physical Moves
  | 'water_shuriken'
  | 'dragon_ascent'
  | 'psystrike'
  | 'dragon_rush'
  | 'headbutt'
  | 'fly'
  // Utility & Fallbacks
  | 'protect'
  | 'heal'
  | 'boost'
  | 'generic_physical'
  | 'generic_special'
  | 'generic_status';

export type ShakeLevel = 'none' | 'light' | 'heavy';
export type CameraMode = 'none' | 'attacker_zoom' | 'target_zoom' | 'wide_area' | 'signature_closeup' | 'legendary_pan';
export type AttackerMotion =
  | 'none'
  | 'prep'
  | 'charge'
  | 'dash'
  | 'spin'
  | 'jump_slam'
  | 'dive'
  | 'bite_lunge'
  | 'slash_sweep'
  | 'dig';
export type HitReaction =
  | 'standard'
  | 'knockback'
  | 'flinch'
  | 'levitate_throw'
  | 'electric_jolt'
  | 'burn_recoil'
  | 'freeze_shiver'
  | 'heavy_crater';

export interface MoveAnimConfig {
  style: MoveAnimStyle;
  chargeMs: number;
  travelMs: number;
  impactMs: number;
  totalMs: number;
  shake: ShakeLevel;
  screenDim: number; // 0..0.6
  screenTint?: string;
  /** [primary, secondary, core, accent] */
  colors: [string, string, string, string];
  projectileCount?: number;
  flashOnImpact?: boolean;
  recoil?: boolean;
  drain?: boolean;
  isBeam?: boolean;
  isSkyDrop?: boolean;
  isUnderground?: boolean;
  isArenaWide?: boolean;
  // Centralized Professional Battle Database fields
  cameraMode?: CameraMode;
  attackerMotion?: AttackerMotion;
  hitReaction?: HitReaction;
  impactType?: string;
  sfxCue?: string;
  isSignature?: boolean;
}

/**
 * Legacy / signature move aliases mapping alternate IDs to their true visual identity.
 * Note: hydro_cannon now has its own dedicated high-power concentrated cannon animation!
 */
export const MOVE_ANIM_ALIASES: Record<string, MoveAnimStyle> = {
  // Electric
  thunder_lance: 'thunderbolt',
  storm_tempest: 'thunder',
  spark_jolt: 'thunder_shock',
  volt_dash: 'volt_tackle',
  static_field: 'thunder_wave',
  // Fire
  magma_burst: 'flamethrower',
  solar_flare: 'fire_blast',
  ember_puff: 'ember',
  flame_fang: 'flame_wheel',
  will_o_spark: 'will_o_wisp',
  // Water
  aqua_splash: 'water_gun',
  abyss_maelstrom: 'hydro_cannon',
  tidal_surge: 'surf',
  // Grass
  leaf_flick: 'vine_whip',
  vine_snare: 'razor_leaf',
  emerald_bloom: 'energy_ball',
  forest_wrath: 'leaf_storm',
  // Ice
  frost_shard: 'ice_shard',
  glacier_fang: 'ice_punch',
  blizzard_crown: 'blizzard',
  // Ground & Rock
  tectonic_crush: 'earthquake',
  crystal_spike: 'stone_edge',
  pebble_toss: 'rock_throw',
  claw_swipe: 'scratch',
  // Poison
  toxic_spore: 'toxic',
  // Psychic & Ghost & Dark
  astral_ruin: 'psychic',
  shade_pulse: 'shadow_ball',
  phantom_claw: 'shadow_claw',
  eclipse_void: 'dark_pulse',
  // Flying
  gust_wing: 'wing_attack',
  sky_dive: 'brave_bird',
  cyclone_roar: 'air_slash',
  // Utility
  vital_bloom: 'heal',
  recover: 'heal',
  swords_dance: 'boost',
  battle_focus: 'boost',
};

export function normalizeMoveKey(moveId: string): string {
  const clean = moveId.toLowerCase().trim().replace(/[\s-]+/g, '_');
  return MOVE_ANIM_ALIASES[clean] ?? clean;
}

function makeCfg(
  style: MoveAnimStyle,
  chargeMs: number,
  travelMs: number,
  impactMs: number,
  shake: ShakeLevel,
  colors: [string, string, string, string],
  extras: Partial<Omit<MoveAnimConfig, 'style' | 'chargeMs' | 'travelMs' | 'impactMs' | 'totalMs' | 'shake' | 'colors'>> = {}
): MoveAnimConfig {
  return {
    style,
    chargeMs,
    travelMs,
    impactMs,
    totalMs: chargeMs + travelMs + impactMs,
    shake,
    screenDim: extras.screenDim ?? 0,
    colors,
    ...extras,
  };
}

export const MOVE_ANIM_REGISTRY: Record<string, MoveAnimConfig> = {
  // ===== FIRE =====
  ember: makeCfg('ember', 110, 290, 250, 'none', ['#F97316', '#EF4444', '#FEF08A', '#7C2D12'], {
    projectileCount: 3,
  }),
  flamethrower: makeCfg('flamethrower', 200, 390, 340, 'light', ['#F97316', '#EF4444', '#FEF9C3', '#B91C1C'], {
    screenDim: 0.14,
    isBeam: true,
    flashOnImpact: true,
  }),
  fire_blast: makeCfg('fire_blast', 240, 380, 440, 'heavy', ['#EA580C', '#DC2626', '#FEF08A', '#7F1D1D'], {
    screenDim: 0.28,
    screenTint: 'rgba(124,45,18,0.32)',
    flashOnImpact: true,
  }),
  fire_spin: makeCfg('fire_spin', 140, 360, 420, 'light', ['#F97316', '#DC2626', '#FEF08A', '#FB923C'], {
    screenDim: 0.12,
  }),
  blast_burn: makeCfg('blast_burn', 360, 340, 500, 'heavy', ['#DC2626', '#EA580C', '#FFFFFF', '#FDE047'], {
    screenDim: 0.42,
    screenTint: 'rgba(153,27,27,0.4)',
    flashOnImpact: true,
    isArenaWide: true,
  }),
  flame_wheel: makeCfg('flame_wheel', 160, 320, 280, 'light', ['#F97316', '#DC2626', '#FEF08A', '#FB923C'], {
    screenDim: 0.08,
  }),
  fire_punch: makeCfg('fire_punch', 150, 220, 300, 'light', ['#F97316', '#EF4444', '#FEF9C3', '#991B1B']),
  will_o_wisp: makeCfg('will_o_wisp', 160, 380, 300, 'none', ['#60A5FA', '#38BDF8', '#E0F2FE', '#FB923C'], {
    screenDim: 0.18,
    projectileCount: 3,
  }),

  // ===== ELECTRIC =====
  thunder_shock: makeCfg('thunder_shock', 120, 240, 260, 'none', ['#FACC15', '#EAB308', '#FFFFFF', '#713F12']),
  thunderbolt: makeCfg('thunderbolt', 210, 280, 380, 'heavy', ['#FACC15', '#38BDF8', '#FFFFFF', '#CA8A04'], {
    screenDim: 0.24,
    screenTint: 'rgba(23,37,84,0.34)',
    flashOnImpact: true,
  }),
  thunder: makeCfg('thunder', 340, 260, 440, 'heavy', ['#FDE047', '#60A5FA', '#FFFFFF', '#1E293B'], {
    screenDim: 0.46,
    screenTint: 'rgba(15,23,42,0.5)',
    flashOnImpact: true,
    isSkyDrop: true,
  }),
  volt_tackle: makeCfg('volt_tackle', 200, 320, 380, 'heavy', ['#FACC15', '#FDE047', '#FFFFFF', '#0EA5E9'], {
    screenDim: 0.24,
    flashOnImpact: true,
    recoil: true,
  }),
  thunder_wave: makeCfg('thunder_wave', 120, 380, 320, 'none', ['#FACC15', '#FEF08A', '#FFFFFF', '#A16207']),
  thunder_punch: makeCfg('thunder_punch', 140, 220, 290, 'light', ['#FACC15', '#FDE047', '#FFFFFF', '#CA8A04']),

  // ===== WATER =====
  water_gun: makeCfg('water_gun', 100, 290, 240, 'none', ['#38BDF8', '#0284C7', '#E0F2FE', '#0C4A6E'], {
    isBeam: true,
  }),
  hydro_pump: makeCfg('hydro_pump', 220, 380, 380, 'heavy', ['#0EA5E9', '#0369A1', '#E0F2FE', '#0284C7'], {
    screenDim: 0.16,
    screenTint: 'rgba(7,89,133,0.22)',
    isBeam: true,
    flashOnImpact: true,
  }),
  hydro_cannon: makeCfg('hydro_cannon', 340, 360, 460, 'heavy', ['#0284C7', '#38BDF8', '#FFFFFF', '#0C4A6E'], {
    screenDim: 0.34,
    screenTint: 'rgba(12,74,110,0.36)',
    isBeam: true,
    flashOnImpact: true,
  }),
  surf: makeCfg('surf', 200, 440, 380, 'heavy', ['#0284C7', '#38BDF8', '#E0F2FE', '#0369A1'], {
    screenDim: 0.2,
    screenTint: 'rgba(3,105,161,0.28)',
    isArenaWide: true,
  }),
  aqua_jet: makeCfg('aqua_jet', 110, 260, 250, 'light', ['#38BDF8', '#0284C7', '#FFFFFF', '#7DD3FC']),
  waterfall: makeCfg('waterfall', 180, 300, 340, 'heavy', ['#0EA5E9', '#0284C7', '#FFFFFF', '#075985'], {
    screenDim: 0.14,
  }),
  bubble_beam: makeCfg('bubble_beam', 120, 370, 270, 'none', ['#38BDF8', '#7DD3FC', '#FFFFFF', '#0284C7'], {
    projectileCount: 10,
  }),

  // ===== GRASS =====
  solar_beam: makeCfg('solar_beam', 420, 360, 400, 'heavy', ['#84CC16', '#22C55E', '#FEF9C3', '#15803D'], {
    screenDim: 0.28,
    screenTint: 'rgba(20,83,45,0.28)',
    isBeam: true,
    flashOnImpact: true,
  }),
  razor_leaf: makeCfg('razor_leaf', 110, 340, 260, 'none', ['#22C55E', '#15803D', '#BEF264', '#14532D'], {
    projectileCount: 6,
  }),
  vine_whip: makeCfg('vine_whip', 90, 270, 230, 'none', ['#16A34A', '#4ADE80', '#DCFCE7', '#14532D']),
  leaf_storm: makeCfg('leaf_storm', 180, 420, 420, 'heavy', ['#22C55E', '#15803D', '#BEF264', '#4ADE80'], {
    screenDim: 0.24,
    screenTint: 'rgba(20,83,45,0.28)',
    isArenaWide: true,
  }),
  energy_ball: makeCfg('energy_ball', 220, 330, 330, 'light', ['#4ADE80', '#16A34A', '#ECFCCB', '#14532D']),
  giga_drain: makeCfg('giga_drain', 120, 420, 340, 'none', ['#4ADE80', '#22C55E', '#FEF08A', '#15803D'], {
    drain: true,
    projectileCount: 9,
  }),
  leaf_blade: makeCfg('leaf_blade', 130, 220, 290, 'light', ['#4ADE80', '#16A34A', '#FFFFFF', '#14532D']),
  petal_dance: makeCfg('petal_dance', 150, 400, 340, 'light', ['#F472B6', '#FB7185', '#FCE7F3', '#BE185D'], {
    projectileCount: 16,
    isArenaWide: true,
  }),
  sleep_powder: makeCfg('sleep_powder', 130, 390, 300, 'none', ['#86EFAC', '#A855F7', '#F0FDF4', '#6D28D9'], {
    projectileCount: 16,
  }),

  // ===== ICE =====
  ice_beam: makeCfg('ice_beam', 210, 360, 380, 'light', ['#38BDF8', '#06B6D4', '#FFFFFF', '#0E7490'], {
    screenDim: 0.2,
    screenTint: 'rgba(14,116,144,0.24)',
    isBeam: true,
  }),
  blizzard: makeCfg('blizzard', 240, 460, 420, 'heavy', ['#7DD3FC', '#E0F2FE', '#FFFFFF', '#0284C7'], {
    screenDim: 0.34,
    screenTint: 'rgba(12,74,110,0.34)',
    isArenaWide: true,
    flashOnImpact: true,
  }),
  ice_shard: makeCfg('ice_shard', 90, 270, 240, 'none', ['#67E8F9', '#06B6D4', '#FFFFFF', '#155E75'], {
    projectileCount: 5,
  }),
  ice_punch: makeCfg('ice_punch', 150, 220, 300, 'light', ['#67E8F9', '#06B6D4', '#FFFFFF', '#0E7490']),
  aurora_beam: makeCfg('aurora_beam', 200, 360, 340, 'light', ['#38BDF8', '#E879F9', '#FFFFFF', '#4ADE80'], {
    screenDim: 0.16,
    isBeam: true,
  }),

  // ===== GROUND & ROCK =====
  earthquake: makeCfg('earthquake', 160, 380, 440, 'heavy', ['#B45309', '#78350F', '#FDE68A', '#451A03'], {
    screenDim: 0.16,
    isArenaWide: true,
    flashOnImpact: true,
  }),
  earth_power: makeCfg('earth_power', 190, 320, 380, 'heavy', ['#D97706', '#EA580C', '#FEF08A', '#78350F'], {
    screenDim: 0.16,
  }),
  rock_slide: makeCfg('rock_slide', 140, 380, 340, 'heavy', ['#A8A29E', '#78716C', '#E7E5E4', '#44403C'], {
    isSkyDrop: true,
    projectileCount: 7,
  }),
  stone_edge: makeCfg('stone_edge', 170, 300, 360, 'heavy', ['#78716C', '#38BDF8', '#E0F2FE', '#292524'], {
    flashOnImpact: true,
  }),
  dig: makeCfg('dig', 260, 320, 320, 'heavy', ['#B45309', '#92400E', '#FDE68A', '#451A03'], {
    isUnderground: true,
  }),
  mud_shot: makeCfg('mud_shot', 100, 290, 240, 'none', ['#92400E', '#78350F', '#D97706', '#451A03'], {
    projectileCount: 4,
  }),
  rock_throw: makeCfg('rock_throw', 100, 300, 240, 'none', ['#A8A29E', '#78716C', '#D6D3D1', '#44403C']),

  // ===== POISON =====
  poison_sting: makeCfg('poison_sting', 80, 260, 220, 'none', ['#A855F7', '#C084FC', '#F3E8FF', '#581C87'], {
    projectileCount: 4,
  }),
  sludge_bomb: makeCfg('sludge_bomb', 140, 340, 320, 'light', ['#9333EA', '#C026D3', '#F5D0FE', '#4C1D95']),
  poison_jab: makeCfg('poison_jab', 120, 220, 280, 'light', ['#A855F7', '#7E22CE', '#F3E8FF', '#3B0764']),
  toxic: makeCfg('toxic', 160, 360, 320, 'none', ['#7E22CE', '#D946EF', '#FAE8FF', '#3B0764'], {
    screenDim: 0.16,
    projectileCount: 8,
  }),

  // ===== PSYCHIC & GHOST & DARK =====
  psychic: makeCfg('psychic', 190, 380, 380, 'light', ['#EC4899', '#A855F7', '#FDF2F8', '#6B21A8'], {
    screenDim: 0.24,
    screenTint: 'rgba(112,26,117,0.32)',
  }),
  psyshock: makeCfg('psyshock', 170, 320, 320, 'light', ['#E879F9', '#A855F7', '#FFFFFF', '#581C87'], {
    projectileCount: 5,
  }),
  psybeam: makeCfg('psybeam', 160, 360, 280, 'none', ['#EC4899', '#38BDF8', '#FFFFFF', '#A855F7'], {
    isBeam: true,
  }),
  confusion: makeCfg('confusion', 120, 310, 260, 'none', ['#F472B6', '#C084FC', '#FDF2F8', '#6B21A8']),
  future_sight: makeCfg('future_sight', 260, 360, 380, 'heavy', ['#38BDF8', '#C084FC', '#FFFFFF', '#312E81'], {
    screenDim: 0.3,
    screenTint: 'rgba(49,46,129,0.36)',
  }),
  hypnosis: makeCfg('hypnosis', 140, 380, 280, 'none', ['#818CF8', '#E879F9', '#FFFFFF', '#312E81']),
  calm_mind: makeCfg('calm_mind', 180, 260, 300, 'none', ['#38BDF8', '#C084FC', '#FFFFFF', '#4F46E5']),
  shadow_ball: makeCfg('shadow_ball', 220, 340, 340, 'light', ['#581C87', '#9333EA', '#0F172A', '#E879F9'], {
    screenDim: 0.2,
    screenTint: 'rgba(24,12,48,0.34)',
  }),
  shadow_claw: makeCfg('shadow_claw', 120, 220, 300, 'light', ['#6B21A8', '#1E1B4B', '#F5D0FE', '#9333EA']),
  shadow_sneak: makeCfg('shadow_sneak', 110, 280, 250, 'none', ['#312E81', '#581C87', '#C084FC', '#09090B']),
  night_shade: makeCfg('night_shade', 160, 360, 340, 'light', ['#4C1D95', '#EF4444', '#1E1B4B', '#A855F7'], {
    screenDim: 0.38,
    screenTint: 'rgba(10,5,25,0.48)',
  }),
  dark_pulse: makeCfg('dark_pulse', 180, 360, 340, 'light', ['#312E81', '#7E22CE', '#09090B', '#C084FC'], {
    screenDim: 0.28,
    screenTint: 'rgba(15,10,30,0.4)',
  }),
  bite: makeCfg('bite', 90, 210, 240, 'none', ['#E2E8F0', '#94A3B8', '#FFFFFF', '#334155']),
  crunch: makeCfg('crunch', 130, 220, 300, 'light', ['#CBD5E1', '#7C3AED', '#FFFFFF', '#1E1B4B']),

  // ===== DRAGON & FIGHTING =====
  dragon_pulse: makeCfg('dragon_pulse', 200, 360, 360, 'heavy', ['#6366F1', '#8B5CF6', '#E0E7FF', '#312E81'], {
    screenDim: 0.2,
    isBeam: true,
    flashOnImpact: true,
  }),
  dragon_breath: makeCfg('dragon_breath', 150, 340, 280, 'light', ['#14B8A6', '#6366F1', '#CCFBF1', '#1E1B4B'], {
    isBeam: true,
  }),
  draco_meteor: makeCfg('draco_meteor', 320, 480, 440, 'heavy', ['#F97316', '#6366F1', '#FFFFFF', '#7C2D12'], {
    screenDim: 0.38,
    screenTint: 'rgba(15,23,42,0.46)',
    isSkyDrop: true,
    projectileCount: 6,
    flashOnImpact: true,
  }),
  dragon_claw: makeCfg('dragon_claw', 120, 220, 300, 'light', ['#10B981', '#6366F1', '#ECFEFF', '#065F46']),
  outrage: makeCfg('outrage', 160, 340, 360, 'heavy', ['#DC2626', '#7C3AED', '#FEF08A', '#450A0A'], {
    screenDim: 0.22,
  }),
  close_combat: makeCfg('close_combat', 140, 420, 320, 'heavy', ['#EF4444', '#F97316', '#FFFFFF', '#991B1B'], {
    projectileCount: 6,
    flashOnImpact: true,
  }),
  aura_sphere: makeCfg('aura_sphere', 220, 340, 340, 'light', ['#38BDF8', '#2563EB', '#FFFFFF', '#1E3A8A']),
  focus_blast: makeCfg('focus_blast', 300, 360, 420, 'heavy', ['#EA580C', '#FACC15', '#FFFFFF', '#7C2D12'], {
    screenDim: 0.26,
    flashOnImpact: true,
  }),
  karate_chop: makeCfg('karate_chop', 100, 200, 240, 'none', ['#F97316', '#EF4444', '#FFFFFF', '#9A3412']),
  brick_break: makeCfg('brick_break', 130, 220, 300, 'light', ['#F97316', '#EAB308', '#FFFFFF', '#7C2D12']),

  // ===== NORMAL & FLYING & BUG & STEEL & FAIRY =====
  hyper_beam: makeCfg('hyper_beam', 380, 380, 440, 'heavy', ['#F59E0B', '#EA580C', '#FFFFFF', '#FEF08A'], {
    screenDim: 0.34,
    screenTint: 'rgba(69,26,3,0.34)',
    isBeam: true,
    flashOnImpact: true,
  }),
  quick_attack: makeCfg('quick_attack', 60, 210, 220, 'none', ['#E2E8F0', '#CBD5E1', '#FFFFFF', '#64748B']),
  body_slam: makeCfg('body_slam', 160, 260, 300, 'light', ['#FDE68A', '#F59E0B', '#FFFFFF', '#78350F']),
  tackle: makeCfg('tackle', 80, 190, 220, 'none', ['#E2E8F0', '#94A3B8', '#FFFFFF', '#475569']),
  scratch: makeCfg('scratch', 80, 180, 220, 'none', ['#F8FAFC', '#CBD5E1', '#FFFFFF', '#475569']),
  slash: makeCfg('slash', 110, 190, 270, 'light', ['#F8FAFC', '#FCA5A5', '#FFFFFF', '#DC2626']),
  brave_bird: makeCfg('brave_bird', 240, 320, 380, 'heavy', ['#38BDF8', '#0284C7', '#FFFFFF', '#0C4A6E'], {
    screenDim: 0.24,
    flashOnImpact: true,
    recoil: true,
  }),
  air_slash: makeCfg('air_slash', 120, 310, 280, 'light', ['#E0F2FE', '#38BDF8', '#FFFFFF', '#0369A1'], {
    projectileCount: 3,
  }),
  wing_attack: makeCfg('wing_attack', 100, 240, 240, 'none', ['#E0F2FE', '#7DD3FC', '#FFFFFF', '#0284C7']),
  aerial_ace: makeCfg('aerial_ace', 110, 220, 260, 'light', ['#7DD3FC', '#38BDF8', '#FFFFFF', '#0C4A6E']),
  bug_bite: makeCfg('bug_bite', 90, 210, 230, 'none', ['#A3E635', '#65A30D', '#ECFCCB', '#365314']),
  x_scissor: makeCfg('x_scissor', 130, 210, 300, 'light', ['#84CC16', '#22C55E', '#FFFFFF', '#365314']),
  bug_buzz: makeCfg('bug_buzz', 150, 350, 320, 'light', ['#A3E635', '#4ADE80', '#ECFCCB', '#3F6212']),
  bullet_punch: makeCfg('bullet_punch', 90, 260, 240, 'light', ['#CBD5E1', '#64748B', '#FFFFFF', '#334155'], {
    projectileCount: 4,
  }),
  metal_claw: makeCfg('metal_claw', 110, 210, 260, 'light', ['#E2E8F0', '#94A3B8', '#FFFFFF', '#334155']),
  iron_tail: makeCfg('iron_tail', 150, 250, 320, 'heavy', ['#CBD5E1', '#F8FAFC', '#FFFFFF', '#475569']),
  flash_cannon: makeCfg('flash_cannon', 230, 350, 360, 'heavy', ['#94A3B8', '#E2E8F0', '#FFFFFF', '#334155'], {
    screenDim: 0.2,
    isBeam: true,
    flashOnImpact: true,
  }),
  dazzling_gleam: makeCfg('dazzling_gleam', 180, 320, 340, 'light', ['#F472B6', '#FDE047', '#FFFFFF', '#EC4899'], {
    screenDim: 0.14,
    isArenaWide: true,
    flashOnImpact: true,
  }),
  play_rough: makeCfg('play_rough', 150, 340, 320, 'light', ['#F472B6', '#FBBF24', '#FFFFFF', '#DB2777']),
  moonblast: makeCfg('moonblast', 240, 350, 380, 'heavy', ['#F472B6', '#FBCFE8', '#FFFFFF', '#9D174D'], {
    screenDim: 0.26,
    screenTint: 'rgba(80,7,36,0.28)',
    flashOnImpact: true,
    cameraMode: 'signature_closeup',
  }),

  // ===== SIGNATURE & EXTRA PHYSICAL MOVES =====
  water_shuriken: makeCfg('water_shuriken', 140, 380, 340, 'light', ['#38BDF8', '#0284C7', '#E0F2FE', '#0C4A6E'], {
    projectileCount: 3,
    cameraMode: 'signature_closeup',
    attackerMotion: 'slash_sweep',
    isSignature: true,
    sfxCue: 'water_shuriken_sfx',
  }),
  dragon_ascent: makeCfg('dragon_ascent', 360, 360, 480, 'heavy', ['#10B981', '#FACC15', '#FFFFFF', '#065F46'], {
    screenDim: 0.42,
    screenTint: 'rgba(6,78,59,0.42)',
    flashOnImpact: true,
    isSkyDrop: true,
    recoil: true,
    cameraMode: 'legendary_pan',
    attackerMotion: 'dive',
    hitReaction: 'heavy_crater',
    isSignature: true,
    sfxCue: 'dragon_ascent_sfx',
  }),
  psystrike: makeCfg('psystrike', 320, 340, 460, 'heavy', ['#C084FC', '#EC4899', '#FFFFFF', '#3B0764'], {
    screenDim: 0.4,
    screenTint: 'rgba(59,7,100,0.44)',
    flashOnImpact: true,
    cameraMode: 'legendary_pan',
    attackerMotion: 'prep',
    hitReaction: 'levitate_throw',
    isSignature: true,
    sfxCue: 'psystrike_sfx',
  }),
  dragon_rush: makeCfg('dragon_rush', 240, 320, 400, 'heavy', ['#38BDF8', '#4F46E5', '#FFFFFF', '#1E1B4B'], {
    screenDim: 0.28,
    flashOnImpact: true,
    cameraMode: 'signature_closeup',
    attackerMotion: 'charge',
    hitReaction: 'heavy_crater',
    isSignature: true,
    sfxCue: 'dragon_rush_sfx',
  }),
  headbutt: makeCfg('headbutt', 120, 210, 250, 'light', ['#E2E8F0', '#FDE68A', '#FFFFFF', '#475569'], {
    attackerMotion: 'charge',
    hitReaction: 'flinch',
  }),
  fly: makeCfg('fly', 280, 280, 340, 'heavy', ['#7DD3FC', '#0284C7', '#FFFFFF', '#0C4A6E'], {
    isSkyDrop: true,
    attackerMotion: 'dive',
    hitReaction: 'knockback',
    cameraMode: 'wide_area',
  }),

  // ===== UTILITY =====
  protect: makeCfg('protect', 80, 220, 360, 'none', ['#38BDF8', '#7DD3FC', '#FFFFFF', '#0284C7']),
  heal: makeCfg('heal', 120, 240, 380, 'none', ['#4ADE80', '#22C55E', '#ECFCCB', '#15803D']),
  boost: makeCfg('boost', 120, 240, 340, 'none', ['#FACC15', '#F97316', '#FEF9C3', '#B45309']),
};

export const MAPPED_MOVE_FX_KEYS = new Set<string>([
  ...Object.keys(MOVE_ANIM_REGISTRY),
  ...Object.keys(MOVE_ANIM_ALIASES),
]);

function enrichMoveConfig(cfg: MoveAnimConfig, element: ElementType, category: 'Physical' | 'Special' | 'Status'): MoveAnimConfig {
  const s = cfg.style;

  // Smart camera mode defaults
  let cameraMode: CameraMode = cfg.cameraMode ?? 'none';
  if (cameraMode === 'none') {
    if (s === 'blast_burn' || s === 'hydro_cannon' || s === 'draco_meteor' || s === 'thunder' || s === 'hyper_beam' || s === 'solar_beam') {
      cameraMode = 'legendary_pan';
    } else if (cfg.isArenaWide || s === 'earthquake' || s === 'surf' || s === 'blizzard' || s === 'leaf_storm') {
      cameraMode = 'wide_area';
    } else if (s === 'fire_blast' || s === 'flamethrower' || s === 'thunderbolt' || s === 'hydro_pump' || s === 'aura_sphere' || s === 'shadow_ball' || s === 'close_combat' || s === 'focus_blast' || s === 'dragon_pulse' || s === 'stone_edge' || s === 'flash_cannon') {
      cameraMode = 'signature_closeup';
    } else if (cfg.isBeam || cfg.shake === 'heavy') {
      cameraMode = 'target_zoom';
    } else if (category === 'Physical' && s !== 'tackle' && s !== 'scratch') {
      cameraMode = 'attacker_zoom';
    }
  }

  // Smart physical attacker sprite motion defaults
  let attackerMotion: AttackerMotion = cfg.attackerMotion ?? 'none';
  if (attackerMotion === 'none') {
    if (cfg.isUnderground || s === 'dig') attackerMotion = 'dig';
    else if (s === 'flame_wheel' || s === 'volt_tackle') attackerMotion = 'spin';
    else if (s === 'brave_bird' || s === 'fly' || s === 'dragon_ascent' || s === 'aerial_ace') attackerMotion = 'dive';
    else if (s === 'body_slam' || s === 'waterfall') attackerMotion = 'jump_slam';
    else if (s === 'quick_attack' || s === 'aqua_jet' || s === 'shadow_sneak' || s === 'bullet_punch') attackerMotion = 'dash';
    else if (s === 'bite' || s === 'crunch' || s === 'bug_bite' || s === 'play_rough') attackerMotion = 'bite_lunge';
    else if (s === 'scratch' || s === 'slash' || s === 'shadow_claw' || s === 'dragon_claw' || s === 'leaf_blade' || s === 'x_scissor' || s === 'metal_claw' || s === 'iron_tail' || s === 'karate_chop' || s === 'brick_break') attackerMotion = 'slash_sweep';
    else if (category === 'Physical') attackerMotion = 'charge';
    else attackerMotion = 'prep';
  }

  // Smart defender hit reaction defaults
  let hitReaction: HitReaction = cfg.hitReaction ?? 'standard';
  if (hitReaction === 'standard') {
    if (s === 'psychic' || s === 'confusion' || s === 'future_sight' || s === 'psystrike') hitReaction = 'levitate_throw';
    else if (element === 'Electric') hitReaction = 'electric_jolt';
    else if (element === 'Ice') hitReaction = 'freeze_shiver';
    else if (element === 'Fire') hitReaction = 'burn_recoil';
    else if (s === 'earthquake' || s === 'blast_burn' || s === 'draco_meteor' || s === 'hydro_cannon' || s === 'hyper_beam' || s === 'close_combat') hitReaction = 'heavy_crater';
    else if (cfg.shake === 'heavy' || category === 'Physical') hitReaction = 'knockback';
    else hitReaction = 'flinch';
  }

  return {
    ...cfg,
    cameraMode,
    attackerMotion,
    hitReaction,
    impactType: cfg.impactType ?? `${element.toLowerCase()}_impact`,
    sfxCue: cfg.sfxCue ?? `${cfg.style}_sound`,
  };
}

/**
 * Resolves any move ID (including legacy aliases, spaces, uppercase, or custom future moves)
 * into a guaranteed, complete MoveAnimConfig with valid positive timings, camera, motion & hit reactions.
 */
export function getMoveAnimConfig(
  moveId: string,
  element: ElementType,
  category: 'Physical' | 'Special' | 'Status'
): MoveAnimConfig {
  const key = normalizeMoveKey(moveId);
  const exact = MOVE_ANIM_REGISTRY[key];
  if (exact) return enrichMoveConfig(exact, element, category);

  const baseColor = ELEMENT_META[element]?.color ?? '#38BDF8';
  if (category === 'Status') {
    return enrichMoveConfig(
      makeCfg('generic_status', 130, 260, 280, 'none', [baseColor, '#94A3B8', '#FFFFFF', '#1E293B']),
      element,
      category
    );
  }
  if (category === 'Physical') {
    return enrichMoveConfig(
      makeCfg('generic_physical', 110, 220, 260, 'light', [baseColor, '#F8FAFC', '#FFFFFF', '#0F172A']),
      element,
      category
    );
  }
  return enrichMoveConfig(
    makeCfg('generic_special', 180, 320, 300, 'light', [baseColor, '#E2E8F0', '#FFFFFF', '#0F172A'], {
      isBeam: true,
    }),
    element,
    category
  );
}
