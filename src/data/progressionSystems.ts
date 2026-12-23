import { SPECIES_BY_ID } from './monsters';
import { MonsterInstance, PokemonEgg, SaveData, TrainerAccessory, TrainerBackpack, TrainerHairStyle } from '../types/game';

/* =========================================================
   1. TRAINER XP & PROGRESSION SYSTEM
   ========================================================= */
export function trainerXpForLevel(level: number): number {
  return Math.round(90 + level * level * 42);
}

export function getTrainerRankTitle(level: number): string {
  if (level >= 25) return 'Legend Master';
  if (level >= 18) return 'Champion Tier';
  if (level >= 13) return 'Elite Contender';
  if (level >= 9) return 'Gym Challenger';
  if (level >= 5) return 'Ace Trainer';
  if (level >= 3) return 'Rising Trainer';
  return 'Rookie Trainer';
}

export function grantTrainerXp(
  save: SaveData,
  amount: number
): { trainerXp: number; trainerLevel: number; leveledUp: boolean } {
  let xp = Math.max(0, (save.trainerXp ?? 0) + Math.round(amount));
  let level = Math.max(1, save.trainerLevel ?? 1);
  let leveledUp = false;
  while (xp >= trainerXpForLevel(level) && level < 99) {
    xp -= trainerXpForLevel(level);
    level += 1;
    leveledUp = true;
  }
  return { trainerXp: xp, trainerLevel: level, leveledUp };
}

/* =========================================================
   2. CHARACTER CUSTOMIZATION OPTIONS
   ========================================================= */
export const OUTFIT_PRESETS = [
  { label: 'Kanto Blue', color: '#2563EB' },
  { label: 'Crimson Ace', color: '#DC2626' },
  { label: 'Emerald Leaf', color: '#059669' },
  { label: 'Royal Violet', color: '#7C3AED' },
  { label: 'Solar Amber', color: '#D97706' },
  { label: 'Obsidian', color: '#1E293B' },
  { label: 'Johto Gold', color: '#EAB308' },
  { label: 'Alola Coral', color: '#F43F5E' },
  { label: 'Champion Pearl', color: '#F8FAFC' },
];

export const HAIR_PRESETS = [
  { label: 'Midnight', color: '#0F172A' },
  { label: 'Chestnut', color: '#78350F' },
  { label: 'Crimson', color: '#B91C1C' },
  { label: 'Blonde', color: '#EAB308' },
  { label: 'Silver', color: '#94A3B8' },
  { label: 'Azure', color: '#0284C7' },
];

export const SKIN_PRESETS = [
  { label: 'Light', color: '#FFE4C4' },
  { label: 'Warm', color: '#FED7AA' },
  { label: 'Golden', color: '#FDBA74' },
  { label: 'Bronze', color: '#C68642' },
  { label: 'Deep', color: '#8D5524' },
];

export const ACCESSORY_PRESETS: Array<{ id: TrainerAccessory; label: string; desc: string }> = [
  { id: 'cap', label: 'League Cap', desc: 'Classic trainer visor cap' },
  { id: 'crown', label: 'Champion Crown', desc: 'Golden crest of legends' },
  { id: 'bandana', label: 'Aero Bandana', desc: 'Wind-swept explorer wrap' },
  { id: 'goggles', label: 'Sky Goggles', desc: 'Ready to soar & ride' },
  { id: 'scarf', label: 'Aura Scarf', desc: 'Flowing golden battle sash' },
];

export const HAIRSTYLE_PRESETS: Array<{ id: TrainerHairStyle; label: string; desc: string }> = [
  { id: 'spiky', label: 'Spiky', desc: 'Bold anime champion spikes' },
  { id: 'sleek', label: 'Sleek', desc: 'Clean trimmed silhouette' },
  { id: 'ponytail', label: 'Ponytail', desc: 'Flowing ribboned ponytail' },
  { id: 'twin_tails', label: 'Twin Tails', desc: 'Dual energetic ribbon tails' },
  { id: 'bob', label: 'Classic Bob', desc: 'Rounded adventure bob cut' },
];

export const BACKPACK_PRESETS: Array<{ id: TrainerBackpack; label: string; desc: string }> = [
  { id: 'explorer', label: 'Explorer Pack', desc: 'Classic field pack + charm' },
  { id: 'satchel', label: 'Courier Satchel', desc: 'Cross-body leather bag' },
  { id: 'champ_pack', label: 'Champion Wings', desc: 'Gilded winged league crest' },
  { id: 'jet_pack', label: 'Sky Jet Pack', desc: 'Twin azure travel pods' },
  { id: 'minimal', label: 'Belt Pouch', desc: 'Ultra-light runner pouch' },
];

/* =========================================================
   3. BREEDING & EGG HATCHING SYSTEM
   ========================================================= */
export function createBreedingEgg(parentA: MonsterInstance, parentB: MonsterInstance): PokemonEgg {
  const spA = SPECIES_BY_ID[parentA.speciesId];
  // Prefer base-stage evolution if parentA is evolved (find stage-1 relative or same species)
  let eggSpeciesId = parentA.speciesId;
  if (spA && spA.stage > 1) {
    // Search for a species that evolves directly/indirectly into parentA
    const allIds = Object.keys(SPECIES_BY_ID).map(Number);
    const parentStage2 = allIds.find((id) => {
      const s = SPECIES_BY_ID[id];
      return s.evolvesTo === parentA.speciesId || s.evolutions?.some((e) => e.targetId === parentA.speciesId);
    });
    if (parentStage2) {
      const parentStage1 = allIds.find((id) => {
        const s = SPECIES_BY_ID[id];
        return s.evolvesTo === parentStage2 || s.evolutions?.some((e) => e.targetId === parentStage2);
      });
      eggSpeciesId = parentStage1 ?? parentStage2;
    }
  }

  const inheritedMoveIds = Array.from(
    new Set([
      ...parentA.moves.slice(0, 2).map((m) => m.moveId),
      ...parentB.moves.slice(0, 2).map((m) => m.moveId),
    ])
  ).slice(0, 4);

  const spB = SPECIES_BY_ID[parentB.speciesId];
  const isRarityHigh = spA?.rarity === 'Legendary' || spA?.rarity === 'Epic';
  const maxSteps = isRarityHigh ? 120 : 60;
  const sharedType = Boolean(
    spA &&
      spB &&
      (spA.element === spB.element ||
        (spA.secondaryElement && spA.secondaryElement === spB.element) ||
        (spB.secondaryElement && spB.secondaryElement === spA.element))
  );
  const highBond = (parentA.friendship ?? 70) >= 140 && (parentB.friendship ?? 70) >= 140;
  const ivBonus = 1 + (sharedType ? 0.06 : 0) + (highBond ? 0.06 : 0) + (parentA.isShiny || parentB.isShiny ? 0.04 : 0);
  const comboTag =
    sharedType && highBond
      ? 'Aura Bond Combo (+12% Stats)'
      : sharedType
      ? 'Element Synergy (+6% Stats)'
      : highBond
      ? 'High Friendship (+6% Stats)'
      : undefined;

  return {
    id: `egg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    speciesId: eggSpeciesId,
    parentAId: parentA.speciesId,
    parentBId: parentB.speciesId,
    stepsRemaining: maxSteps,
    maxSteps,
    inheritedMoveIds,
    shinyChance: (parentA.isShiny || parentB.isShiny ? 0.22 : 0.1) + (sharedType ? 0.04 : 0),
    createdAt: Date.now(),
    ivBonus,
    comboTag,
  };
}

/* =========================================================
   4. ACHIEVEMENTS & CLAIMABLE REWARDS
   ========================================================= */
export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  goal: number;
  getProgress: (save: SaveData) => number;
  rewardGold: number;
  rewardItems: Array<{ itemId: string; quantity: number }>;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_catch',
    title: 'First Bond',
    description: 'Catch 3 unique Pokémon species.',
    goal: 3,
    getProgress: (s) => s.caughtSpecies.length,
    rewardGold: 600,
    rewardItems: [{ itemId: 'great_capsule', quantity: 3 }],
  },
  {
    id: 'ach_dex_15',
    title: 'Rising Researcher',
    description: 'Register 15 species in your Pokédex.',
    goal: 15,
    getProgress: (s) => s.caughtSpecies.length,
    rewardGold: 1500,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 3 }, { itemId: 'rare_candy', quantity: 1 }],
  },
  {
    id: 'ach_dex_40',
    title: 'Grand Collector',
    description: 'Register 40 species in your Pokédex.',
    goal: 40,
    getProgress: (s) => s.caughtSpecies.length,
    rewardGold: 3500,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'rare_candy', quantity: 2 }],
  },
  {
    id: 'ach_shiny_hunter',
    title: 'Starlight Shiny',
    description: 'Own at least 1 Shiny Pokémon.',
    goal: 1,
    getProgress: (s) => [...s.party, ...s.storageBox].filter((m) => Boolean(m.isShiny)).length,
    rewardGold: 2200,
    rewardItems: [{ itemId: 'rare_candy', quantity: 2 }, { itemId: 'life_orb', quantity: 1 }],
  },
  {
    id: 'ach_mega_awakener',
    title: 'Mega Awakener',
    description: 'Trigger Mega Evolution in battle.',
    goal: 1,
    getProgress: (s) => s.megaEvolutionsUsed ?? 0,
    rewardGold: 1800,
    rewardItems: [{ itemId: 'choice_band', quantity: 1 }],
  },
  {
    id: 'ach_z_master',
    title: 'Z-Power Master',
    description: 'Unleash a cinematic Z-Move in battle.',
    goal: 1,
    getProgress: (s) => s.zMovesUsed ?? 0,
    rewardGold: 1800,
    rewardItems: [{ itemId: 'choice_specs', quantity: 1 }],
  },
  {
    id: 'ach_dynamax_titan',
    title: 'Stadium Giant',
    description: 'Dynamax or Gigantamax a Pokémon in battle.',
    goal: 1,
    getProgress: (s) => s.dynamaxUsed ?? 0,
    rewardGold: 1800,
    rewardItems: [{ itemId: 'leftovers', quantity: 1 }],
  },
  {
    id: 'ach_boss_1',
    title: 'Myth Slayer',
    description: 'Defeat 1 Legendary Boss.',
    goal: 1,
    getProgress: (s) => (s.defeatedBosses ?? []).length,
    rewardGold: 3000,
    rewardItems: [{ itemId: 'rare_candy', quantity: 2 }, { itemId: 'focus_sash', quantity: 1 }],
  },
  {
    id: 'ach_boss_5',
    title: 'Legend Tamer',
    description: 'Defeat 5 different Legendary Bosses.',
    goal: 5,
    getProgress: (s) => (s.defeatedBosses ?? []).length,
    rewardGold: 7500,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'rare_candy', quantity: 4 }],
  },
  {
    id: 'ach_breeder',
    title: 'Hatching Joy',
    description: 'Hatch 1 Pokémon Egg from the Day Care.',
    goal: 1,
    getProgress: (s) => s.eggsHatched ?? 0,
    rewardGold: 1600,
    rewardItems: [{ itemId: 'shell_bell', quantity: 1 }, { itemId: 'rare_candy', quantity: 1 }],
  },
  {
    id: 'ach_badges_4',
    title: 'Halfway Hero',
    description: 'Collect 4 Gym Badges.',
    goal: 4,
    getProgress: (s) => s.badges.length,
    rewardGold: 2400,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 4 }],
  },
  {
    id: 'ach_champion',
    title: 'League Champion',
    description: 'Claim victory in the Champion League.',
    goal: 1,
    getProgress: (s) => (s.isChampion ? 1 : 0),
    rewardGold: 10000,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'rare_candy', quantity: 5 }],
  },
  {
    id: 'ach_tower_5',
    title: 'Tower Climber',
    description: 'Reach Floor 5 in the Battle Tower.',
    goal: 5,
    getProgress: (s) => s.battleTowerBest ?? 0,
    rewardGold: 4000,
    rewardItems: [{ itemId: 'rare_candy', quantity: 2 }, { itemId: 'choice_band', quantity: 1 }],
  },
  {
    id: 'ach_tournament_1',
    title: 'Cup Champion',
    description: 'Win any Special Tournament Cup.',
    goal: 1,
    getProgress: (s) => (s.tournamentsWon ?? []).length,
    rewardGold: 5000,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 5 }, { itemId: 'rare_candy', quantity: 2 }],
  },
  {
    id: 'ach_secret_boss',
    title: 'Origin Conqueror',
    description: 'Defeat the Secret Final Boss, Arbiter Chronos.',
    goal: 1,
    getProgress: (s) => (s.secretBossDefeated ? 1 : 0),
    rewardGold: 25000,
    rewardItems: [{ itemId: 'master_capsule', quantity: 2 }, { itemId: 'rare_candy', quantity: 8 }],
  },
  {
    id: 'ach_ng_plus',
    title: 'Eternal Journey',
    description: 'Begin a New Game Plus adventure.',
    goal: 1,
    getProgress: (s) => s.ngPlusCount ?? 0,
    rewardGold: 6000,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'rare_candy', quantity: 3 }],
  },
];
