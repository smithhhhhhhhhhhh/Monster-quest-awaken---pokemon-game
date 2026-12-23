import { MonsterSpecies, WildSpawnEntry, WorldRegionId } from '../types/game';

export type LevelTierId =
  | 'beginner'
  | 'easy'
  | 'intermediate'
  | 'advanced'
  | 'hard'
  | 'expert'
  | 'elite'
  | 'endgame';

export interface LevelTierDef {
  id: LevelTierId;
  label: string;
  min: number;
  max: number;
}

export const LEVEL_TIERS: LevelTierDef[] = [
  { id: 'beginner', label: 'Beginner', min: 1, max: 10 },
  { id: 'easy', label: 'Easy', min: 11, max: 20 },
  { id: 'intermediate', label: 'Intermediate', min: 21, max: 35 },
  { id: 'advanced', label: 'Advanced', min: 36, max: 50 },
  { id: 'hard', label: 'Hard', min: 51, max: 65 },
  { id: 'expert', label: 'Expert', min: 66, max: 80 },
  { id: 'elite', label: 'Elite', min: 81, max: 90 },
  { id: 'endgame', label: 'Endgame', min: 91, max: 100 },
];

export interface RegionBalanceProfile {
  regionId: WorldRegionId;
  gen: number;
  wildMin: number;
  wildMax: number;
  /** Distinct [min, max] level band for each of the 8 Gym Leaders in this region */
  gymRanges: Array<[number, number]>;
  /** Distinct [min, max] level band for the 4 Elite Four members */
  eliteRange: [number, number];
  /** Distinct [min, max] level band for the Regional Champion */
  championRange: [number, number];
  /** Regional identity seed offset so each region picks a distinct encounter mix */
  regionSeed: number;
}

/**
 * Complete Independent Level 1–100 Configuration for ALL 9 Regions.
 * Every region spans Beginner (1–10) through Endgame (91–100) AND has its
 * own individually tuned 8-Gym, Elite Four, and Champion progression.
 */
export const REGION_BALANCE_CONFIG: Record<WorldRegionId, RegionBalanceProfile> = {
  kanto: {
    regionId: 'kanto',
    gen: 1,
    wildMin: 1,
    wildMax: 100,
    gymRanges: [
      [10, 14],
      [20, 25],
      [30, 35],
      [40, 45],
      [50, 55],
      [60, 65],
      [70, 78],
      [84, 92],
    ],
    eliteRange: [88, 95],
    championRange: [93, 99],
    regionSeed: 1,
  },
  johto: {
    regionId: 'johto',
    gen: 2,
    wildMin: 1,
    wildMax: 100,
    gymRanges: [
      [10, 15],
      [19, 24],
      [28, 34],
      [39, 45],
      [50, 56],
      [61, 67],
      [72, 79],
      [85, 93],
    ],
    eliteRange: [88, 95],
    championRange: [94, 99],
    regionSeed: 2,
  },
  hoenn: {
    regionId: 'hoenn',
    gen: 3,
    wildMin: 1,
    wildMax: 100,
    gymRanges: [
      [11, 15],
      [21, 26],
      [31, 36],
      [42, 47],
      [52, 57],
      [62, 68],
      [73, 80],
      [86, 93],
    ],
    eliteRange: [89, 96],
    championRange: [94, 100],
    regionSeed: 3,
  },
  sinnoh: {
    regionId: 'sinnoh',
    gen: 4,
    wildMin: 1,
    wildMax: 100,
    gymRanges: [
      [12, 16],
      [22, 27],
      [32, 38],
      [43, 49],
      [53, 59],
      [63, 69],
      [74, 81],
      [87, 94],
    ],
    eliteRange: [89, 96],
    championRange: [95, 100],
    regionSeed: 4,
  },
  unova: {
    regionId: 'unova',
    gen: 5,
    wildMin: 1,
    wildMax: 100,
    gymRanges: [
      [11, 16],
      [20, 26],
      [31, 37],
      [41, 47],
      [51, 58],
      [62, 69],
      [73, 80],
      [86, 94],
    ],
    eliteRange: [89, 96],
    championRange: [94, 100],
    regionSeed: 5,
  },
  kalos: {
    regionId: 'kalos',
    gen: 6,
    wildMin: 1,
    wildMax: 100,
    gymRanges: [
      [10, 14],
      [21, 26],
      [32, 37],
      [43, 48],
      [54, 60],
      [64, 70],
      [75, 81],
      [87, 94],
    ],
    eliteRange: [89, 96],
    championRange: [95, 100],
    regionSeed: 6,
  },
  alola: {
    regionId: 'alola',
    gen: 7,
    wildMin: 1,
    wildMax: 100,
    gymRanges: [
      [11, 16],
      [22, 28],
      [33, 39],
      [44, 50],
      [55, 61],
      [65, 71],
      [75, 82],
      [88, 95],
    ],
    eliteRange: [90, 96],
    championRange: [95, 100],
    regionSeed: 7,
  },
  galar: {
    regionId: 'galar',
    gen: 8,
    wildMin: 1,
    wildMax: 100,
    gymRanges: [
      [12, 16],
      [22, 27],
      [33, 38],
      [44, 50],
      [54, 61],
      [65, 72],
      [76, 83],
      [88, 95],
    ],
    eliteRange: [90, 97],
    championRange: [95, 100],
    regionSeed: 8,
  },
  paldea: {
    regionId: 'paldea',
    gen: 9,
    wildMin: 1,
    wildMax: 100,
    gymRanges: [
      [10, 15],
      [21, 26],
      [31, 37],
      [42, 48],
      [53, 60],
      [64, 71],
      [76, 83],
      [88, 95],
    ],
    eliteRange: [90, 97],
    championRange: [96, 100],
    regionSeed: 9,
  },
};

export function clampLevel(lvl: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(lvl)));
}

/**
 * Generates coherent, region-specific Gym Leader party levels across Lv.10–95.
 * Ace Pokémon sits cleanly at the top of that Gym's configured level band.
 */
export function getBalancedGymPartyLevels(
  regionId: WorldRegionId,
  gymIndex: number,
  teamSize: number
): number[] {
  const cfg = REGION_BALANCE_CONFIG[regionId];
  const [minL, maxL] = cfg.gymRanges[Math.max(0, Math.min(cfg.gymRanges.length - 1, gymIndex))];
  const span = Math.max(0, maxL - minL);

  return Array.from({ length: Math.max(1, teamSize) }, (_, i) => {
    if (teamSize <= 1) return maxL;
    const frac = i / (teamSize - 1);
    return clampLevel(minL + span * frac, minL, maxL);
  });
}

/**
 * Generates progressive Elite Four team levels strictly inside the region's eliteRange.
 */
export function getBalancedEliteLevels(
  regionId: WorldRegionId,
  eliteIndex: number,
  teamSize: number
): number[] {
  const cfg = REGION_BALANCE_CONFIG[regionId];
  const [minL, maxL] = cfg.eliteRange;
  const span = Math.max(0, maxL - minL);
  const memberMin = clampLevel(minL + Math.floor((eliteIndex / 3) * (span * 0.45)), minL, maxL);
  const memberMax = clampLevel(minL + Math.ceil((0.55 + (eliteIndex / 3) * 0.45) * span), memberMin, maxL);
  const memberSpan = Math.max(0, memberMax - memberMin);

  return Array.from({ length: Math.max(1, teamSize) }, (_, i) => {
    if (teamSize <= 1) return memberMax;
    return clampLevel(memberMin + memberSpan * (i / (teamSize - 1)), memberMin, memberMax);
  });
}

/**
 * Generates Champion team levels anchored to the region's endgame championRange (up to Lv.100).
 */
export function getBalancedChampionLevels(regionId: WorldRegionId, teamSize: number): number[] {
  const cfg = REGION_BALANCE_CONFIG[regionId];
  const [minL, maxL] = cfg.championRange;
  const span = Math.max(0, maxL - minL);

  return Array.from({ length: Math.max(1, teamSize) }, (_, i) => {
    if (teamSize <= 1) return maxL;
    const frac = i / (teamSize - 1);
    return clampLevel(minL + span * frac, minL, maxL);
  });
}

/**
 * Builds an independent, map-wise wild encounter table covering ALL 8 difficulty tiers
 * (Beginner 1–10 through Endgame 91–100) across a region's 3 real playable sub-zones:
 *  - hub:    Beginner (1–10), Easy (11–20), Intermediate (21–35), plus rare Advanced (36–50)
 *  - wilds:  Intermediate (21–35), Advanced (36–50), Hard (51–65), Expert (66–80), plus rare Elite (81–90)
 *  - league: Hard (51–65), Expert (66–80), Elite (81–90), Endgame (91–100)
 *
 * Species identities and evolution rules are NEVER mutated based on level.
 */
export function buildIndependentRegionWildPool(
  regionCandidates: MonsterSpecies[],
  regionId: WorldRegionId,
  subZone: 'hub' | 'wilds' | 'league'
): WildSpawnEntry[] {
  const cfg = REGION_BALANCE_CONFIG[regionId];
  const pool =
    regionCandidates.length > 0
      ? regionCandidates
      : [];

  if (pool.length === 0) {
    const fallbackRange: [number, number] =
      subZone === 'hub' ? [1, 10] : subZone === 'wilds' ? [36, 50] : [91, 100];
    return [{ speciesId: 25, minLevel: fallbackRange[0], maxLevel: fallbackRange[1], weight: 20 }];
  }

  // Group native species by evolutionary maturity for believable encounter placement
  const earlyPool = pool.filter((s) => s.stage === 1 && s.rarity !== 'Epic');
  const midPool = pool.filter((s) => s.stage === 2 || (s.stage === 1 && s.rarity !== 'Common'));
  const strongPool = pool.filter((s) => s.stage >= 2 || s.rarity === 'Rare' || s.rarity === 'Epic');

  const safeEarly = earlyPool.length > 0 ? earlyPool : pool;
  const safeMid = midPool.length > 0 ? midPool : pool;
  const safeStrong = strongPool.length > 0 ? strongPool : pool;

  const rotate = (list: MonsterSpecies[], offset: number) => {
    const len = list.length;
    if (len <= 1) return list;
    const shift = Math.abs(offset) % len;
    return [...list.slice(shift), ...list.slice(0, shift)];
  };

  type TierSpec = {
    range: [number, number];
    source: MonsterSpecies[];
    count: number;
    weight: number;
    shift: number;
  };

  const plan: TierSpec[] =
    subZone === 'hub'
      ? [
          { range: [1, 10], source: safeEarly, count: 10, weight: 28, shift: cfg.regionSeed * 3 },
          { range: [11, 20], source: safeEarly, count: 8, weight: 20, shift: cfg.regionSeed * 5 + 2 },
          { range: [21, 35], source: safeMid, count: 6, weight: 11, shift: cfg.regionSeed * 4 + 1 },
          { range: [36, 50], source: safeStrong, count: 3, weight: 4, shift: cfg.regionSeed * 7 },
        ]
      : subZone === 'wilds'
      ? [
          { range: [11, 20], source: safeEarly, count: 4, weight: 10, shift: cfg.regionSeed * 2 + 4 },
          { range: [21, 35], source: safeEarly, count: 7, weight: 18, shift: cfg.regionSeed * 5 + 1 },
          { range: [36, 50], source: safeMid, count: 8, weight: 20, shift: cfg.regionSeed * 3 + 3 },
          { range: [51, 65], source: safeMid, count: 7, weight: 14, shift: cfg.regionSeed * 6 + 2 },
          { range: [66, 80], source: safeStrong, count: 5, weight: 8, shift: cfg.regionSeed * 4 + 5 },
          { range: [81, 90], source: safeStrong, count: 3, weight: 3, shift: cfg.regionSeed * 7 + 1 },
        ]
      : [
          { range: [51, 65], source: safeMid, count: 4, weight: 14, shift: cfg.regionSeed * 2 + 1 },
          { range: [66, 80], source: safeStrong, count: 6, weight: 18, shift: cfg.regionSeed * 3 + 4 },
          { range: [81, 90], source: safeStrong, count: 6, weight: 14, shift: cfg.regionSeed * 5 + 3 },
          { range: [91, 100], source: safeStrong, count: 5, weight: 9, shift: cfg.regionSeed * 7 + 2 },
        ];

  const entries: WildSpawnEntry[] = [];
  for (const spec of plan) {
    const rotated = rotate(spec.source, spec.shift);
    const chosen = rotated.slice(0, Math.min(spec.count, rotated.length));
    for (const sp of chosen) {
      const rarityMult =
        sp.rarity === 'Epic' ? 0.55 : sp.rarity === 'Rare' ? 0.8 : sp.rarity === 'Uncommon' ? 1.0 : 1.15;
      entries.push({
        speciesId: sp.id,
        minLevel: spec.range[0],
        maxLevel: spec.range[1],
        weight: Math.max(2, Math.round(spec.weight * rarityMult)),
      });
    }
  }

  return entries;
}
