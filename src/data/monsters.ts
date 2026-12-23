import {
  MonsterInstance,
  MonsterSpecies,
  MonsterStats,
  ZoneId,
} from '../types/game';
import { KANTO_RAW } from './kantoData';
import { MOVES } from './moves';
import { NATIONAL_RAW } from './nationalDexData';
import { buildSpecies } from './pokemonBuilder';
import { REGIONS_RAW } from './regionsData';

export const MONSTER_SPECIES: MonsterSpecies[] = [
  ...KANTO_RAW.map(buildSpecies),
  ...REGIONS_RAW.map(buildSpecies),
  ...NATIONAL_RAW.map(buildSpecies),
];

export const SPECIES_BY_ID: Record<number, MonsterSpecies> = Object.fromEntries(
  MONSTER_SPECIES.map((s) => [s.id, s])
);

export function calcStatsForLevel(species: MonsterSpecies, level: number): MonsterStats {
  const factor = 1 + (level - 1) * 0.115;
  return {
    hp: Math.round(species.baseStats.hp * factor + level * 2.5 + 14),
    atk: Math.round(species.baseStats.atk * factor + 5),
    def: Math.round(species.baseStats.def * factor + 5),
    spAtk: Math.round(species.baseStats.spAtk * factor + 5),
    spDef: Math.round((species.baseStats.spDef ?? species.baseStats.def) * factor + 5),
    spd: Math.round(species.baseStats.spd * factor + 5),
  };
}

export function expForNextLevel(level: number): number {
  return Math.round(24 * Math.pow(level, 1.52));
}

export function getEvolutionRuleForItem(species: MonsterSpecies, itemId: string) {
  if (species.evolutions) {
    return species.evolutions.find((e) => e.item === itemId);
  }
  if (species.evolveItem === itemId && species.evolvesTo) {
    return { targetId: species.evolvesTo, item: itemId };
  }
  return undefined;
}

export function canEvolveWithItem(mon: MonsterInstance, itemId: string): MonsterSpecies | null {
  const sp = SPECIES_BY_ID[mon.speciesId];
  if (!sp) return null;
  const rule = getEvolutionRuleForItem(sp, itemId);
  if (!rule) return null;
  return SPECIES_BY_ID[rule.targetId] ?? null;
}

export function evolveMonsterWithItem(
  mon: MonsterInstance,
  itemId: string
): {
  updated: MonsterInstance;
  evolvedFrom: MonsterSpecies;
  evolvedTo: MonsterSpecies;
  learnedMoves: string[];
} | null {
  const oldSp = SPECIES_BY_ID[mon.speciesId];
  if (!oldSp) return null;
  const newSp = canEvolveWithItem(mon, itemId);
  if (!newSp) return null;

  const oldMax = mon.maxHp;
  const newStats = calcStatsForLevel(newSp, mon.level);
  const hpGain = Math.max(1, newStats.hp - oldMax);
  const nextMoves = [...mon.moves];
  const learnedMoves: string[] = [];

  for (const entry of newSp.learnset) {
    if (entry.level <= mon.level && MOVES[entry.moveId]) {
      const already = nextMoves.some((m) => m.moveId === entry.moveId);
      if (!already) {
        const def = MOVES[entry.moveId];
        if (nextMoves.length < 4) {
          nextMoves.push({ moveId: entry.moveId, pp: def.maxPp, maxPp: def.maxPp });
          learnedMoves.push(def.name);
        }
      }
    }
  }

  const updated: MonsterInstance = {
    ...mon,
    speciesId: newSp.id,
    stats: newStats,
    maxHp: newStats.hp,
    currentHp: mon.currentHp > 0 ? Math.min(newStats.hp, mon.currentHp + hpGain) : 0,
    moves: nextMoves,
  };

  return {
    updated,
    evolvedFrom: oldSp,
    evolvedTo: newSp,
    learnedMoves,
  };
}

export function createMonsterInstance(
  speciesId: number,
  level: number,
  caughtZone: ZoneId = 'starter_town',
  caughtBall = 'capsule_ball'
): MonsterInstance {
  const species = SPECIES_BY_ID[speciesId] ?? SPECIES_BY_ID[1];
  const stats = calcStatsForLevel(species, level);

  // Pick up to 4 most recent moves learned at or below current level; fallback to full learnset if low level
  const eligibleMoves = species.learnset
    .filter((entry) => entry.level <= level && MOVES[entry.moveId])
    .map((entry) => entry.moveId);

  const fallbackPool = species.learnset
    .filter((entry) => MOVES[entry.moveId])
    .map((entry) => entry.moveId);

  const combined = Array.from(new Set([...eligibleMoves, ...fallbackPool.slice(0, 4)]));
  const selectedIds = eligibleMoves.length >= 4 ? Array.from(new Set(eligibleMoves)).slice(-4) : combined.slice(0, 4);
  if (selectedIds.length === 0) selectedIds.push('tackle');

  const moves = selectedIds.map((moveId) => {
    const def = MOVES[moveId];
    return { moveId, pp: def.maxPp, maxPp: def.maxPp };
  });

  const isShiny = Math.random() < 0.03;

  return {
    uid: `${speciesId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    speciesId: species.id,
    level,
    exp: 0,
    nextLevelExp: expForNextLevel(level),
    currentHp: stats.hp,
    maxHp: stats.hp,
    stats,
    moves,
    status: 'None',
    caughtZone,
    caughtBall,
    isShiny,
    friendship: 70,
  };
}

export function calculateBattleExpGain(
  defeated: MonsterInstance,
  isTrainer: boolean,
  recipientLevel: number
): number {
  const sp = SPECIES_BY_ID[defeated.speciesId];
  const stage = sp?.stage ?? 1;
  const rarityBonus = sp?.rarity === 'Legendary' ? 1.55 : sp?.rarity === 'Epic' ? 1.25 : 1.0;
  const trainerMult = isTrainer ? 1.45 : 1.0;
  const underdogBonus =
    defeated.level > recipientLevel
      ? Math.min(1.5, 1 + (defeated.level - recipientLevel) * 0.08)
      : 1.0;
  return Math.max(16, Math.round((defeated.level * 36 + stage * 28) * rarityBonus * trainerMult * underdogBonus));
}

export function normalizeTimeOfDay(label?: string): 'Day' | 'Night' {
  if (!label) return 'Day';
  return label === 'Night' || label === 'Sunset' ? 'Night' : 'Day';
}

export function getEvolutionRulesForSpecies(species: MonsterSpecies) {
  if (species.evolutions && species.evolutions.length > 0) {
    return species.evolutions;
  }
  if (species.evolvesTo) {
    return [{ targetId: species.evolvesTo, level: species.evolveLevel, item: species.evolveItem }];
  }
  return [];
}

// Precomputed reverse index for instant O(1) pre-evolution lookups across all 1,080+ species
const PRE_EVO_MAP: Record<number, number[]> = (() => {
  const map: Record<number, number[]> = {};
  for (const sp of MONSTER_SPECIES) {
    for (const rule of getEvolutionRulesForSpecies(sp)) {
      if (rule.targetId === sp.id || !SPECIES_BY_ID[rule.targetId]) continue;
      if (!map[rule.targetId]) map[rule.targetId] = [];
      if (!map[rule.targetId].includes(sp.id)) map[rule.targetId].push(sp.id);
    }
  }
  return map;
})();

export function getPreEvolutions(speciesId: number): number[] {
  return PRE_EVO_MAP[speciesId] ?? [];
}

/**
 * Returns the full evolution lineage for a species starting from its root base form.
 * Protected against cycles via a visited set.
 */
export function getEvolutionChain(speciesId: number): {
  rootId: number;
  stages: Array<Array<{ speciesId: number; rule?: { level?: number; item?: string; friendship?: number; timeOfDay?: 'Day' | 'Night'; location?: string; condition?: string } }>>;
} {
  let rootId = speciesId;
  const climbVisited = new Set<number>([rootId]);
  while (getPreEvolutions(rootId).length > 0) {
    const prev = getPreEvolutions(rootId)[0];
    if (climbVisited.has(prev)) break;
    climbVisited.add(prev);
    rootId = prev;
  }

  const stages: Array<
    Array<{
      speciesId: number;
      rule?: { level?: number; item?: string; friendship?: number; timeOfDay?: 'Day' | 'Night'; location?: string; condition?: string };
    }>
  > = [[{ speciesId: rootId }]];

  const seen = new Set<number>([rootId]);
  for (let depth = 0; depth < 4; depth++) {
    const curLayer = stages[depth];
    const nextLayer: Array<{
      speciesId: number;
      rule?: { level?: number; item?: string; friendship?: number; timeOfDay?: 'Day' | 'Night'; location?: string; condition?: string };
    }> = [];
    for (const node of curLayer) {
      const sp = SPECIES_BY_ID[node.speciesId];
      if (!sp) continue;
      for (const rule of getEvolutionRulesForSpecies(sp)) {
        if (!SPECIES_BY_ID[rule.targetId] || seen.has(rule.targetId)) continue;
        seen.add(rule.targetId);
        nextLayer.push({
          speciesId: rule.targetId,
          rule: {
            level: rule.level,
            item: rule.item,
            friendship: rule.friendship,
            timeOfDay: rule.timeOfDay,
            location: rule.location,
            condition: rule.condition,
          },
        });
      }
    }
    if (nextLayer.length === 0) break;
    stages.push(nextLayer);
  }

  return { rootId, stages };
}

export function isLegalEvolutionTarget(fromSpeciesId: number, toSpeciesId: number): boolean {
  if (fromSpeciesId === toSpeciesId) return false;
  const sp = SPECIES_BY_ID[fromSpeciesId];
  if (!sp || !SPECIES_BY_ID[toSpeciesId]) return false;
  const rules = getEvolutionRulesForSpecies(sp);
  if (rules.some((r) => r.targetId === toSpeciesId)) return true;
  // Special iconic rule: Riolu -> Lucario
  if (fromSpeciesId === 195 && toSpeciesId === 196) return true;
  return false;
}

export function validateMonsterInstance(mon: MonsterInstance): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  const sp = SPECIES_BY_ID[mon.speciesId];
  if (!sp) {
    issues.push(`Unknown species ID: ${mon.speciesId}`);
    return { valid: false, issues };
  }
  if (!Number.isFinite(mon.level) || mon.level < 1 || mon.level > 100) {
    issues.push(`Invalid level ${mon.level} for ${sp.name}`);
  }
  if (!mon.moves || mon.moves.length === 0) {
    issues.push(`${sp.name} has no moves`);
  } else {
    for (const m of mon.moves) {
      if (!MOVES[m.moveId]) issues.push(`Invalid move '${m.moveId}' on ${sp.name}`);
    }
  }
  const expected = calcStatsForLevel(sp, Math.max(1, Math.min(100, mon.level)));
  if (Math.abs(mon.maxHp - expected.hp) > 2 && mon.level >= 1 && mon.level <= 100) {
    issues.push(`${sp.name} maxHp (${mon.maxHp}) drifts from expected (${expected.hp})`);
  }
  return { valid: issues.length === 0, issues };
}

export function findPendingEvolution(
  mon: MonsterInstance,
  timeOfDay: 'Day' | 'Night' = 'Day',
  locationZoneId?: string
): { fromSpeciesId: number; toSpeciesId: number; reason: string } | null {
  const sp = SPECIES_BY_ID[mon.speciesId];
  if (!sp) return null;

  const rules = getEvolutionRulesForSpecies(sp);
  if (rules.length === 0) return null; // Final evolution stage guard

  const friendship = mon.friendship ?? 70;

  for (const rule of rules) {
    if (rule.item) continue; // Item/stone evolutions must be triggered manually via Bag
    if (rule.targetId === sp.id || !SPECIES_BY_ID[rule.targetId]) continue; // Self-loop & target guard

    const meetsLevel = rule.level ? mon.level >= rule.level : true;
    const meetsFriendship = rule.friendship ? friendship >= rule.friendship : true;
    const meetsTime = rule.timeOfDay ? rule.timeOfDay === timeOfDay : true;
    const meetsLocation = rule.location ? Boolean(locationZoneId && locationZoneId === rule.location) : true;

    if ((rule.level || rule.friendship || rule.location) && meetsLevel && meetsFriendship && meetsTime && meetsLocation) {
      // Special iconic rule: Riolu evolves with Friendship >= 115 during Day, OR at Lv.24 fallback (avoid night premature evo)
      if (sp.id === 195 && timeOfDay === 'Night' && mon.level < 28) {
        continue;
      }
      const reason =
        rule.condition ??
        (rule.location
          ? `Evolved at ${rule.location}!`
          : rule.level
          ? `Reached Lv.${mon.level}!`
          : `High Friendship during ${timeOfDay}!`);
      return { fromSpeciesId: sp.id, toSpeciesId: rule.targetId, reason };
    }
  }

  // Riolu early friendship daytime evolution
  if (sp.id === 195 && timeOfDay === 'Day' && friendship >= 115 && mon.level >= 16) {
    return {
      fromSpeciesId: 195,
      toSpeciesId: 196,
      reason: 'High Friendship in Daylight!',
    };
  }

  return null;
}

export function confirmMonsterEvolution(
  mon: MonsterInstance,
  targetSpeciesId: number
): {
  updated: MonsterInstance;
  evolvedFrom: MonsterSpecies;
  evolvedTo: MonsterSpecies;
  learnedMoves: string[];
} | null {
  const oldSp = SPECIES_BY_ID[mon.speciesId];
  const newSp = SPECIES_BY_ID[targetSpeciesId];
  if (!oldSp || !newSp) return null;
  if (!isLegalEvolutionTarget(oldSp.id, newSp.id)) return null; // Prevent illegal/looped evolutions

  const oldMax = mon.maxHp;
  const newStats = calcStatsForLevel(newSp, mon.level);
  const hpGain = Math.max(1, newStats.hp - oldMax);
  const nextMoves = [...mon.moves];
  const learnedMoves: string[] = [];

  for (const entry of newSp.learnset) {
    if (entry.level <= mon.level && MOVES[entry.moveId]) {
      const already = nextMoves.some((m) => m.moveId === entry.moveId);
      if (!already) {
        const def = MOVES[entry.moveId];
        if (nextMoves.length < 4) {
          nextMoves.push({ moveId: entry.moveId, pp: def.maxPp, maxPp: def.maxPp });
        } else {
          nextMoves[0] = { moveId: entry.moveId, pp: def.maxPp, maxPp: def.maxPp };
        }
        learnedMoves.push(def.name);
      }
    }
  }

  const updated: MonsterInstance = {
    ...mon,
    speciesId: newSp.id,
    stats: newStats,
    maxHp: newStats.hp,
    currentHp: mon.currentHp > 0 ? Math.min(newStats.hp, mon.currentHp + hpGain) : 0,
    moves: nextMoves,
    friendship: Math.min(255, (mon.friendship ?? 70) + 10),
  };

  return {
    updated,
    evolvedFrom: oldSp,
    evolvedTo: newSp,
    learnedMoves,
  };
}

export function applyExpAndLevelUp(
  mon: MonsterInstance,
  gainedExp: number,
  options?: { timeOfDay?: 'Day' | 'Night'; locationZoneId?: string; exactLevelUp?: boolean }
): {
  updated: MonsterInstance;
  leveledUp: boolean;
  newLevel: number;
  pendingEvolution?: { fromSpeciesId: number; toSpeciesId: number; reason: string };
  evolvedFrom?: string;
  evolvedTo?: string;
  evolvedFromId?: number;
  evolvedToId?: number;
  learnedMoves: string[];
} {
  if (mon.level >= 100) {
    return {
      updated: { ...mon, exp: 0 },
      leveledUp: false,
      newLevel: mon.level,
      learnedMoves: [],
    };
  }

  const current: MonsterInstance = {
    ...mon,
    exp: options?.exactLevelUp ? 0 : mon.exp + Math.max(0, Math.round(gainedExp)),
    moves: [...mon.moves],
    friendship: Math.min(255, (mon.friendship ?? 70) + (options?.exactLevelUp ? 5 : 2)),
  };

  let leveledUp = false;
  const learnedMoves: string[] = [];

  const advanceOneLevel = () => {
    current.level = Math.min(100, current.level + 1);
    current.nextLevelExp = expForNextLevel(current.level);
    current.friendship = Math.min(255, (current.friendship ?? 70) + 3);
    leveledUp = true;

    const sp = SPECIES_BY_ID[current.speciesId];
    const oldMax = current.maxHp;
    const newStats = calcStatsForLevel(sp, current.level);
    const hpGain = Math.max(1, newStats.hp - oldMax);
    current.stats = newStats;
    current.maxHp = newStats.hp;
    current.currentHp = current.currentHp > 0 ? Math.min(newStats.hp, current.currentHp + hpGain) : 0;

    for (const entry of sp.learnset) {
      if (entry.level === current.level && MOVES[entry.moveId]) {
        const already = current.moves.some((m) => m.moveId === entry.moveId);
        if (!already) {
          const def = MOVES[entry.moveId];
          if (current.moves.length < 4) {
            current.moves.push({ moveId: entry.moveId, pp: def.maxPp, maxPp: def.maxPp });
          } else {
            current.moves[0] = { moveId: entry.moveId, pp: def.maxPp, maxPp: def.maxPp };
          }
          learnedMoves.push(def.name);
        }
      }
    }
  };

  if (options?.exactLevelUp) {
    advanceOneLevel();
    current.exp = 0;
  } else {
    while (current.exp >= current.nextLevelExp && current.level < 100) {
      current.exp -= current.nextLevelExp;
      advanceOneLevel();
    }
  }

  const pendingEvo = leveledUp
    ? findPendingEvolution(current, options?.timeOfDay ?? 'Day', options?.locationZoneId)
    : null;

  return {
    updated: current,
    leveledUp,
    newLevel: current.level,
    pendingEvolution: pendingEvo ?? undefined,
    evolvedFromId: pendingEvo?.fromSpeciesId,
    evolvedToId: pendingEvo?.toSpeciesId,
    evolvedFrom: pendingEvo ? SPECIES_BY_ID[pendingEvo.fromSpeciesId]?.name : undefined,
    evolvedTo: pendingEvo ? SPECIES_BY_ID[pendingEvo.toSpeciesId]?.name : undefined,
    learnedMoves,
  };
}
