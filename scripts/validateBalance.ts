import { getTypeEffectiveness } from '../src/data/elements';
import {
  applyExpAndLevelUp,
  calcStatsForLevel,
  confirmMonsterEvolution,
  createMonsterInstance,
  findPendingEvolution,
  getEvolutionChain,
  getEvolutionRulesForSpecies,
  isLegalEvolutionTarget,
  MONSTER_SPECIES,
  SPECIES_BY_ID,
  validateMonsterInstance,
} from '../src/data/monsters';
import { MOVES } from '../src/data/moves';
import { NINE_REGIONS, REGION_ID_TO_NAME, WORLD_REGION_ORDER } from '../src/data/nineRegionsMeta';
import { LEVEL_TIERS, REGION_BALANCE_CONFIG } from '../src/data/regionBalance';
import { TRAINERS, ZONES } from '../src/data/worldData';

let failures = 0;
function assert(cond: boolean, msg: string): void {
  if (!cond) {
    failures++;
    console.error(`  [FAIL] ${msg}`);
  }
}

console.log('=========================================================================');
console.log('  MONSTER QUEST: LEGENDS AWAKEN — 9-REGION LEVEL 1–100 VALIDATION SUITE');
console.log('=========================================================================\n');

// 1. SPECIES, STATS, ABILITIES & MOVESET LEGALITY
console.log('1. Validating 1,080+ Species, Stats, Abilities & Learnsets...');
const seenIds = new Set<number>();
let duplicateIds = 0;
let badStats = 0;
let badMoves = 0;
let missingAbilities = 0;
for (const sp of MONSTER_SPECIES) {
  if (seenIds.has(sp.id)) duplicateIds++;
  seenIds.add(sp.id);
  const st = sp.baseStats;
  if (st.hp <= 0 || st.atk <= 0 || st.def <= 0 || st.spAtk <= 0 || st.spDef <= 0 || st.spd <= 0) {
    badStats++;
  }
  if (!sp.ability?.name) missingAbilities++;
  for (const entry of sp.learnset) {
    if (!MOVES[entry.moveId]) badMoves++;
  }
  const inst = createMonsterInstance(sp.id, 25);
  assert(validateMonsterInstance(inst).valid, `Invalid instance generated for ${sp.name}`);
}
assert(duplicateIds === 0 && badStats === 0 && badMoves === 0 && missingAbilities === 0, 'Species data error');
console.log(`   Species: ${MONSTER_SPECIES.length} | DupIDs: ${duplicateIds} | BadStats: ${badStats} | BadMoves: ${badMoves}\n`);

// 2. EVOLUTION CHAIN INTEGRITY (ALL SPECIES)
console.log('2. Validating All Evolution Chains & Level Independence...');
let missingTargets = 0;
let selfLoops = 0;
let badStages = 0;
let missingConditions = 0;
let cycles = 0;

for (const sp of MONSTER_SPECIES) {
  for (const r of getEvolutionRulesForSpecies(sp)) {
    if (!SPECIES_BY_ID[r.targetId]) {
      missingTargets++;
      continue;
    }
    if (r.targetId === sp.id) {
      selfLoops++;
      continue;
    }
    if (!r.level && !r.item && !r.friendship && !r.location && !r.condition) missingConditions++;
    if (SPECIES_BY_ID[r.targetId].stage <= sp.stage) badStages++;
  }
}
const state = new Map<number, number>();
function hasCycle(u: number): boolean {
  state.set(u, 1);
  const sp = SPECIES_BY_ID[u];
  if (sp) {
    for (const r of getEvolutionRulesForSpecies(sp)) {
      const v = r.targetId;
      if (!SPECIES_BY_ID[v]) continue;
      if (state.get(v) === 1) return true;
      if (!state.get(v) && hasCycle(v)) return true;
    }
  }
  state.set(u, 2);
  return false;
}
for (const sp of MONSTER_SPECIES) {
  if (!state.get(sp.id) && hasCycle(sp.id)) cycles++;
}
assert(
  missingTargets === 0 && selfLoops === 0 && badStages === 0 && missingConditions === 0 && cycles === 0,
  `Evolution error: missing=${missingTargets}, loops=${selfLoops}, stages=${badStages}, noCond=${missingConditions}, cycles=${cycles}`
);

// Verify high-level wild base-stage Pokémon do NOT auto-mutate species on spawn
const highCharmander = createMonsterInstance(4, 90, 'kanto_league');
assert(highCharmander.speciesId === 4 && highCharmander.level === 90, 'Lv.90 Charmander must keep its own speciesId');
const c15 = createMonsterInstance(4, 15);
assert(findPendingEvolution(c15, 'Day') === null, 'Charmander Lv.15 must NOT evolve early');
const c16 = applyExpAndLevelUp(c15, 0, { exactLevelUp: true });
assert(c16.pendingEvolution?.toSpeciesId === 5, 'Charmander Lv.16 evolves to Charmeleon');
assert(confirmMonsterEvolution(c15, 6) === null, 'Cannot skip Charmander straight to Charizard');
assert(!isLegalEvolutionTarget(6, 4), 'Cannot devolve Charizard to Charmander');
assert(getEvolutionChain(133).stages[1].length >= 5, 'Eevee branching chain incomplete');
console.log(
  `   Missing: ${missingTargets} | Loops: ${selfLoops} | Cycles: ${cycles} | BadStages: ${badStages} | High-Lv Identity Guard: OK\n`
);

// 3. ALL 9 REGIONS — INDEPENDENT LEVEL 1–100 TIER COVERAGE MATRIX
console.log('3. All 9 Regions — 8-Tier Level 1–100 Coverage & Independent Gym Report');
console.log('-------------------------------------------------------------------------------------------------------------');
console.log(
  'Region     | Wild Min-Max | 1-10 | 11-20 | 21-35 | 36-50 | 51-65 | 66-80 | 81-90 | 91-100 | Gyms 1->8   | Champ'
);
console.log('-------------------------------------------------------------------------------------------------------------');

const gymTeamSignatures = new Set<string>();
let duplicateGymTeams = 0;

for (const rid of WORLD_REGION_ORDER) {
  const region = NINE_REGIONS[rid];
  const cfg = REGION_BALANCE_CONFIG[rid];
  const regName = REGION_ID_TO_NAME[rid];
  const zoneIds = [region.hubZoneId, region.wildsZoneId, region.leagueZoneId];

  const allEntries = zoneIds.flatMap((zId) => {
    const z = ZONES[zId];
    assert(Boolean(z), `Missing zone ${zId}`);
    if (!z) return [];
    const weightSum = z.wildPool.reduce((s, e) => s + e.weight, 0);
    assert(weightSum > 0, `Zero weight sum in ${zId}`);
    for (const e of z.wildPool) {
      const sp = SPECIES_BY_ID[e.speciesId];
      assert(Boolean(sp), `Unknown species ${e.speciesId} in ${zId}`);
      assert(sp?.region === regName, `Cross-region filler ${sp?.name} in ${region.name}`);
      assert(e.minLevel >= 1 && e.maxLevel <= 100 && e.minLevel <= e.maxLevel, `Invalid level span in ${zId}`);
    }
    return z.wildPool;
  });

  const minWild = Math.min(...allEntries.map((e) => e.minLevel));
  const maxWild = Math.max(...allEntries.map((e) => e.maxLevel));
  assert(minWild === 1 && maxWild === 100, `${region.name} must span 1–100 (got ${minWild}–${maxWild})`);

  // Count how many spawn entries cover each of the 8 required difficulty tiers
  const tierCounts = LEVEL_TIERS.map((tier) => {
    const count = allEntries.filter((e) => e.minLevel <= tier.max && e.maxLevel >= tier.min).length;
    assert(count > 0, `${region.name} is missing tier ${tier.label} (${tier.min}-${tier.max})`);
    return count;
  });

  // Verify independent Gym 1..8 monotonic progression and uniqueness
  let prevGymAce = 0;
  let g1Min = 999;
  let g8Max = 0;
  region.gyms.forEach((g, idx) => {
    const t = TRAINERS[g.id];
    assert(Boolean(t), `Missing gym ${g.id}`);
    const sig = (t?.party ?? []).map((p) => p.speciesId).sort((a, b) => a - b).join(',');
    if (gymTeamSignatures.has(sig)) duplicateGymTeams++;
    gymTeamSignatures.add(sig);

    const lvls = (t?.party ?? []).map((p) => p.level);
    const [eMin, eMax] = cfg.gymRanges[idx];
    for (const lvl of lvls) {
      assert(lvl >= eMin && lvl <= eMax, `${g.name} Lv.${lvl} outside expected ${eMin}-${eMax}`);
    }
    const ace = Math.max(...lvls);
    assert(ace >= prevGymAce, `${region.name} Gym #${idx + 1} ace dropped below previous gym`);
    prevGymAce = ace;
    if (idx === 0) g1Min = Math.min(...lvls);
    if (idx === region.gyms.length - 1) g8Max = ace;
  });

  // Verify Elite Four & Champion
  for (const e of region.eliteFour) {
    const lvls = (TRAINERS[e.id]?.party ?? []).map((p) => p.level);
    for (const lvl of lvls) {
      assert(lvl >= cfg.eliteRange[0] && lvl <= cfg.eliteRange[1], `${e.name} Lv.${lvl} out of eliteRange`);
    }
  }
  const champLvls = (TRAINERS[region.champion.id]?.party ?? []).map((p) => p.level);
  const cMin = Math.min(...champLvls);
  const cMax = Math.max(...champLvls);
  assert(
    cMin >= cfg.championRange[0] && cMax <= cfg.championRange[1],
    `${region.champion.name} levels ${cMin}-${cMax} outside championRange`
  );

  console.log(
    `${`${region.gen}. ${region.name}`.padEnd(10)} | ` +
      `${`${minWild}-${maxWild}`.padEnd(12)} | ` +
      `${String(tierCounts[0]).padEnd(4)} | ` +
      `${String(tierCounts[1]).padEnd(5)} | ` +
      `${String(tierCounts[2]).padEnd(5)} | ` +
      `${String(tierCounts[3]).padEnd(5)} | ` +
      `${String(tierCounts[4]).padEnd(5)} | ` +
      `${String(tierCounts[5]).padEnd(5)} | ` +
      `${String(tierCounts[6]).padEnd(5)} | ` +
      `${String(tierCounts[7]).padEnd(6)} | ` +
      `${`Lv.${g1Min}→${g8Max}`.padEnd(11)} | ` +
      `${cMin}-${cMax}`
  );
}
console.log('-------------------------------------------------------------------------------------------------------------\n');
assert(duplicateGymTeams === 0, `Duplicate Gym Leader teams detected: ${duplicateGymTeams}`);

// 4. DAMAGE MULTIPLIERS & STAT SCALING
console.log('4. Verifying Type Effectiveness & Level 1–100 Stat Scaling...');
assert(getTypeEffectiveness('Water', 'Fire') === 2, 'Water vs Fire must be 2x');
assert(getTypeEffectiveness('Electric', 'Ground') === 0, 'Electric vs Ground must be 0x');
assert(getTypeEffectiveness('Ice', 'Dragon', 'Flying') === 4, 'Ice vs Dragon/Flying must be 4x');
const p1 = calcStatsForLevel(SPECIES_BY_ID[25], 1);
const p100 = calcStatsForLevel(SPECIES_BY_ID[25], 100);
assert(p1.hp < p100.hp && p100.atk > p1.atk, 'Stats must scale smoothly across Lv.1–100');
console.log(`   Pikachu scaling OK (Lv.1 HP ${p1.hp} → Lv.100 HP ${p100.hp}) | Unique Gym Teams: ${gymTeamSignatures.size}/72\n`);

if (failures > 0) {
  console.error(`VALIDATION FAILED with ${failures} error(s).`);
  process.exit(1);
}
console.log('ALL 9 REGIONS PASSED INDEPENDENT LEVEL 1–100 VALIDATION — ZERO ERRORS!');
