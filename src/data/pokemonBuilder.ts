import {
  ElementType,
  EvolutionRule,
  MonsterPalette,
  MonsterSpecies,
  Rarity,
  RegionName,
  SpriteSilhouette,
  ZoneId,
} from '../types/game';

import { NATIONAL_DEX_META } from './dexMeta';

export type RawPokeInput = {
  id: number;
  dex?: string;
  name: string;
  region: RegionName;
  types: [ElementType] | [ElementType, ElementType];
  stats: [number, number, number, number, number, number]; // hp, atk, def, spAtk, spDef, spd
  stage?: 1 | 2 | 3;
  rarity?: Rarity;
  ability: [string, string];
  evo?: { to: number; lvl?: number; item?: string };
  evos?: EvolutionRule[];
  moves: Array<[number, string]>;
  sil: SpriteSilhouette;
  pal: [string, string, string, string]; // primary, secondary, accent, eye
  catchRate?: number;
  desc: string;
  hab: ZoneId[];
  heightM?: number;
  weightKg?: number;
  spriteDexId?: number;
  formTag?: 'Alolan' | 'Galarian' | 'Hisuian' | 'Paldean';
  isLegendary?: boolean;
  isMythical?: boolean;
};

const TYPE_FALLBACK_MOVES: Record<ElementType, string[]> = {
  Normal: ['tackle', 'quick_attack', 'body_slam', 'hyper_beam'],
  Fire: ['ember', 'flame_wheel', 'flamethrower', 'fire_blast'],
  Water: ['water_gun', 'bubble_beam', 'surf', 'hydro_pump'],
  Grass: ['vine_whip', 'razor_leaf', 'giga_drain', 'solar_beam'],
  Electric: ['thunder_shock', 'quick_attack', 'thunderbolt', 'thunder'],
  Ice: ['ice_shard', 'ice_punch', 'ice_beam', 'blizzard'],
  Fighting: ['karate_chop', 'brick_break', 'aura_sphere', 'close_combat'],
  Poison: ['poison_sting', 'poison_jab', 'sludge_bomb', 'toxic'],
  Ground: ['mud_shot', 'dig', 'earth_power', 'earthquake'],
  Flying: ['wing_attack', 'aerial_ace', 'air_slash', 'brave_bird'],
  Psychic: ['confusion', 'psyshock', 'psychic', 'calm_mind'],
  Bug: ['bug_bite', 'x_scissor', 'bug_buzz', 'protect'],
  Rock: ['rock_throw', 'rock_slide', 'stone_edge', 'earthquake'],
  Ghost: ['shadow_sneak', 'shadow_claw', 'shadow_ball', 'hypnosis'],
  Dragon: ['dragon_breath', 'dragon_claw', 'dragon_pulse', 'outrage'],
  Dark: ['bite', 'crunch', 'dark_pulse', 'protect'],
  Steel: ['metal_claw', 'bullet_punch', 'iron_tail', 'flash_cannon'],
  Fairy: ['quick_attack', 'dazzling_gleam', 'play_rough', 'moonblast'],
};

export function buildSpecies(raw: RawPokeInput): MonsterSpecies {
  const [hp, atk, def, spAtk, spDef, spd] = raw.stats;
  const [primary, secondary, accent, eye] = raw.pal;
  const primaryType = raw.types[0];
  const secondaryType = raw.types[1];

  const evolutions: EvolutionRule[] = [];
  if (raw.evos) {
    evolutions.push(...raw.evos);
  } else if (raw.evo) {
    evolutions.push({
      targetId: raw.evo.to,
      level: raw.evo.lvl,
      item: raw.evo.item,
    });
  }

  // Ensure rich 4+ move learnset starting at level 1
  const learnsetMap = new Map<string, number>();
  for (const [lvl, moveId] of raw.moves) {
    if (!learnsetMap.has(moveId)) {
      learnsetMap.set(moveId, lvl);
    }
  }
  const defaults = TYPE_FALLBACK_MOVES[primaryType] || TYPE_FALLBACK_MOVES.Normal;
  if (learnsetMap.size < 4) {
    const starterPool = [
      ...defaults,
      ...(secondaryType ? TYPE_FALLBACK_MOVES[secondaryType] || [] : []),
      'protect',
    ];
    let idx = 0;
    for (const mId of starterPool) {
      if (learnsetMap.size >= 5) break;
      if (!learnsetMap.has(mId)) {
        learnsetMap.set(mId, idx === 0 ? 1 : idx * 8);
      }
      idx++;
    }
  }

  const learnset = Array.from(learnsetMap.entries())
    .map(([moveId, level]) => ({ level, moveId }))
    .sort((a, b) => a.level - b.level);

  const palette: MonsterPalette = { primary, secondary, accent, eye };

  const dexStr = raw.dex ?? String(raw.id).padStart(3, '0');
  const natNum = parseInt(dexStr, 10);
  const meta = Number.isFinite(natNum) ? NATIONAL_DEX_META[natNum] : undefined;
  const heightM = raw.heightM ?? meta?.[0];
  const weightKg = raw.weightKg ?? meta?.[1];
  const flags = meta?.[2] ?? 0;

  return {
    id: raw.id,
    dexNumber: dexStr,
    name: raw.name,
    region: raw.region,
    element: primaryType,
    secondaryElement: secondaryType,
    rarity: raw.rarity ?? 'Common',
    baseStats: { hp, atk, def, spAtk, spDef, spd },
    ability: { name: raw.ability[0], description: raw.ability[1] },
    stage: raw.stage ?? 1,
    evolvesTo: evolutions[0]?.targetId,
    evolveLevel: evolutions[0]?.level,
    evolveItem: evolutions[0]?.item,
    evolutions: evolutions.length > 0 ? evolutions : undefined,
    learnset,
    palette,
    silhouette: raw.sil,
    catchRate: raw.catchRate ?? (raw.rarity === 'Legendary' ? 18 : raw.rarity === 'Epic' ? 45 : raw.rarity === 'Rare' ? 85 : 175),
    description: raw.desc,
    habitats: raw.hab,
    heightM,
    weightKg,
    spriteDexId: raw.spriteDexId,
    formTag: raw.formTag,
    isLegendary: raw.isLegendary ?? ((flags & 1) === 1),
    isMythical: raw.isMythical ?? ((flags & 2) === 2),
  };
}
