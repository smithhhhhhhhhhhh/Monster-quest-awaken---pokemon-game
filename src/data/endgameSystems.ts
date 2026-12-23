import { SPECIES_BY_ID } from './monsters';
import { SaveData, TrainerDef, WorldRegionId } from '../types/game';

/* =========================================================
   1. BATTLE TOWER (Escalating Competitive Streaks)
   ========================================================= */
export interface BattleTowerTierInfo {
  floor: number;
  title: string;
  level: number;
  rewardGold: number;
  rewardItem?: { itemId: string; quantity: number };
}

const TOWER_POOLS: number[][] = [
  [6, 9, 3, 25, 130, 94],       // Kanto Icons
  [149, 65, 143, 59, 131, 68],  // Kanto Powerhouses
  [248, 212, 196, 197, 230, 214], // Johto Elite (fallback checked safely)
  [376, 373, 282, 257, 260, 254], // Hoenn Titans
  [445, 448, 468, 475, 461, 466], // Sinnoh Champions
  [635, 637, 609, 530, 612, 625], // Unova Legends
  [658, 681, 700, 706, 715, 663], // Kalos Masters
  [778, 784, 727, 730, 745, 748], // Alola Stars
  [887, 815, 823, 858, 861, 884], // Galar Finals
];

function safeSpecies(id: number, fallback = 6): number {
  return SPECIES_BY_ID[id] ? id : SPECIES_BY_ID[fallback] ? fallback : 1;
}

export function getBattleTowerTierInfo(floor: number): BattleTowerTierInfo {
  const safeFloor = Math.max(1, Math.floor(floor));
  const level = Math.min(100, 42 + (safeFloor - 1) * 4);
  const title =
    safeFloor >= 10
      ? 'Tower Tycoon Crown'
      : safeFloor >= 7
      ? 'Apex Frontier Floor'
      : safeFloor >= 4
      ? 'Master Class Floor'
      : 'Challenger Floor';
  const rewardGold = 900 + safeFloor * 350;
  const rewardItem =
    safeFloor % 5 === 0
      ? { itemId: 'master_capsule', quantity: 1 }
      : safeFloor % 3 === 0
      ? { itemId: 'rare_candy', quantity: 2 }
      : { itemId: 'ultra_capsule', quantity: 2 };
  return { floor: safeFloor, title, level, rewardGold, rewardItem };
}

export function buildBattleTowerTrainer(floor: number): TrainerDef {
  const info = getBattleTowerTierInfo(floor);
  const pool = TOWER_POOLS[(floor - 1) % TOWER_POOLS.length].map((id) => safeSpecies(id, 6));
  const teamSize = floor >= 6 ? 4 : floor >= 3 ? 3 : 2;
  const party = [];
  for (let i = 0; i < teamSize; i++) {
    const speciesId = pool[(i + floor) % pool.length];
    party.push({ speciesId, level: Math.min(100, info.level + (i === teamSize - 1 ? 2 : 0)) });
  }
  const names = ['Ace Vance', 'Strategist Elena', 'Frontier Kai', 'Tycoon Marcus', 'Prodigy Sora', 'Tower Master Aria'];
  const name = names[(floor - 1) % names.length];

  return {
    id: `bt_floor_${floor}`,
    name,
    title: `Battle Tower · Floor ${floor}`,
    rewardGold: info.rewardGold,
    rewardItems: info.rewardItem ? [info.rewardItem] : undefined,
    introLine: `Floor ${floor} of the Battle Tower! Show me your sharpest strategy!`,
    defeatLine: `Remarkable! Advance to Floor ${floor + 1}!`,
    party,
    isElite: floor >= 4,
    isChampion: floor >= 10,
    spritePalette: { hair: floor % 2 === 0 ? '#38BDF8' : '#F43F5E', outfit: '#1E293B', skin: '#FED7AA' },
  };
}

/* =========================================================
   2. SPECIAL TOURNAMENTS (3 Multi-Round Cups)
   ========================================================= */
export interface TournamentDef {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
  rewardGold: number;
  rewardItems: Array<{ itemId: string; quantity: number }>;
  trainers: TrainerDef[];
}

export const TOURNAMENTS: TournamentDef[] = [
  {
    id: 'kanto_invitational',
    name: 'Kanto Invitational Cup',
    subtitle: '3-Round Regional Championship · Lv.50–56',
    accentColor: '#38BDF8',
    rewardGold: 4500,
    rewardItems: [{ itemId: 'rare_candy', quantity: 2 }, { itemId: 'choice_band', quantity: 1 }],
    trainers: [
      {
        id: 'tour_kanto_1',
        name: 'Ace Trainer Leo',
        title: 'Kanto Cup · Round 1',
        rewardGold: 1200,
        introLine: 'Round 1 starts now! Let us make this crowd roar!',
        defeatLine: 'Well fought! Good luck in the semifinals!',
        party: [
          { speciesId: safeSpecies(59, 6), level: 50 },
          { speciesId: safeSpecies(103, 3), level: 50 },
          { speciesId: safeSpecies(134, 9), level: 52 },
        ],
        isGymLeader: true,
        spritePalette: { hair: '#B91C1C', outfit: '#1D4ED8', skin: '#FED7AA' },
      },
      {
        id: 'tour_kanto_2',
        name: 'Blaze Specialist Rin',
        title: 'Kanto Cup · Semifinals',
        rewardGold: 1500,
        introLine: 'My blazing team won’t yield an inch!',
        defeatLine: 'Your composure swept the finals spot!',
        party: [
          { speciesId: safeSpecies(126, 6), level: 53 },
          { speciesId: safeSpecies(6, 6), level: 54 },
          { speciesId: safeSpecies(136, 6), level: 53 },
        ],
        isGymLeader: true,
        spritePalette: { hair: '#F97316', outfit: '#7F1D1D', skin: '#FDBA74' },
      },
      {
        id: 'tour_kanto_3',
        name: 'Grand Rival Gary',
        title: 'Kanto Cup · Finals',
        rewardGold: 2200,
        introLine: 'Kanto Cup Finals — only one of us lifts the trophy!',
        defeatLine: 'You actually beat me again! Enjoy the Kanto Cup!',
        party: [
          { speciesId: safeSpecies(18, 6), level: 55 },
          { speciesId: safeSpecies(65, 65), level: 55 },
          { speciesId: safeSpecies(130, 130), level: 55 },
          { speciesId: safeSpecies(9, 9), level: 56 },
        ],
        isChampion: true,
        spritePalette: { hair: '#78350F', outfit: '#4C1D95', skin: '#FFE4C4' },
      },
    ],
  },
  {
    id: 'world_stars_cup',
    name: 'World Stars Grand Prix',
    subtitle: '3-Round Multi-Region Showdown · Lv.65–72',
    accentColor: '#A855F7',
    rewardGold: 8000,
    rewardItems: [{ itemId: 'rare_candy', quantity: 3 }, { itemId: 'choice_specs', quantity: 1 }],
    trainers: [
      {
        id: 'tour_world_1',
        name: 'Sky Queen Lyra',
        title: 'World Prix · Round 1',
        rewardGold: 1800,
        introLine: 'Prepare for relentless aerial mastery!',
        defeatLine: 'Incredible speed and precision!',
        party: [
          { speciesId: safeSpecies(142, 6), level: 65 },
          { speciesId: safeSpecies(149, 149), level: 66 },
          { speciesId: safeSpecies(468, 18), level: 66 },
        ],
        isElite: true,
        spritePalette: { hair: '#0284C7', outfit: '#0F172A', skin: '#FFE4C4' },
      },
      {
        id: 'tour_world_2',
        name: 'Steel Baron Victor',
        title: 'World Prix · Semifinals',
        rewardGold: 2200,
        introLine: 'Unbreakable steel vs. unstoppable spirit!',
        defeatLine: 'You cracked my toughest bastion!',
        party: [
          { speciesId: safeSpecies(212, 6), level: 68 },
          { speciesId: safeSpecies(376, 149), level: 69 },
          { speciesId: safeSpecies(823, 18), level: 68 },
        ],
        isElite: true,
        spritePalette: { hair: '#94A3B8', outfit: '#334155', skin: '#C68642' },
      },
      {
        id: 'tour_world_3',
        name: 'Empress Cynthia',
        title: 'World Prix · Finals',
        rewardGold: 3200,
        introLine: 'Let our Pokémon echo through history!',
        defeatLine: 'Magnificent. You stand among true legends.',
        party: [
          { speciesId: safeSpecies(442, 94), level: 70 },
          { speciesId: safeSpecies(448, 65), level: 71 },
          { speciesId: safeSpecies(350, 131), level: 71 },
          { speciesId: safeSpecies(445, 149), level: 72 },
        ],
        isChampion: true,
        spritePalette: { hair: '#FACC15', outfit: '#09090B', skin: '#FFE4C4' },
      },
    ],
  },
  {
    id: 'masters_eight',
    name: 'Masters Eight Summit',
    subtitle: '3-Round Ultimate League · Lv.78–86',
    accentColor: '#F59E0B',
    rewardGold: 15000,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'life_orb', quantity: 1 }, { itemId: 'rare_candy', quantity: 5 }],
    trainers: [
      {
        id: 'tour_m8_1',
        name: 'Dragon Lord Lance',
        title: 'Masters Eight · Quarterfinal',
        rewardGold: 2800,
        introLine: 'The fury of dragons awaits you!',
        defeatLine: 'Your bond rivals the ancients!',
        party: [
          { speciesId: safeSpecies(130, 130), level: 78 },
          { speciesId: safeSpecies(142, 6), level: 79 },
          { speciesId: safeSpecies(149, 149), level: 80 },
          { speciesId: safeSpecies(373, 149), level: 80 },
        ],
        isChampion: true,
        spritePalette: { hair: '#DC2626', outfit: '#1E293B', skin: '#FED7AA' },
      },
      {
        id: 'tour_m8_2',
        name: 'Monarch Leon',
        title: 'Masters Eight · Semifinal',
        rewardGold: 3500,
        introLine: 'It’s Champion time! Let’s have a champion time!',
        defeatLine: 'What a rush! You are unstoppable!',
        party: [
          { speciesId: safeSpecies(815, 6), level: 82 },
          { speciesId: safeSpecies(887, 94), level: 83 },
          { speciesId: safeSpecies(612, 149), level: 83 },
          { speciesId: safeSpecies(6, 6), level: 84 },
        ],
        isChampion: true,
        spritePalette: { hair: '#581C87', outfit: '#F97316', skin: '#8D5524' },
      },
      {
        id: 'tour_m8_3',
        name: 'World Monarch Red',
        title: 'Masters Eight · Grand Final',
        rewardGold: 6000,
        introLine: '... ... ...!',
        defeatLine: '...',
        party: [
          { speciesId: safeSpecies(25, 25), level: 86 },
          { speciesId: safeSpecies(3, 3), level: 84 },
          { speciesId: safeSpecies(6, 6), level: 85 },
          { speciesId: safeSpecies(9, 9), level: 84 },
          { speciesId: safeSpecies(143, 143), level: 85 },
        ],
        isChampion: true,
        spritePalette: { hair: '#0F172A', outfit: '#DC2626', skin: '#FFE4C4' },
      },
    ],
  },
];

/* =========================================================
   3. MASTER TRAINER CHALLENGES
   ========================================================= */
export const MASTER_TRAINERS: TrainerDef[] = [
  {
    id: 'master_fire',
    name: 'Master Ignis',
    title: 'Grand Fire Master',
    element: 'Fire',
    rewardGold: 4200,
    rewardItems: [{ itemId: 'rare_candy', quantity: 2 }, { itemId: 'life_orb', quantity: 1 }],
    introLine: 'Stand before the blazing heart of Fire Mastery!',
    defeatLine: 'Your flame burns brighter than mine!',
    party: [
      { speciesId: safeSpecies(59, 6), level: 72 },
      { speciesId: safeSpecies(257, 6), level: 73 },
      { speciesId: safeSpecies(6, 6), level: 75 },
    ],
    isChampion: true,
    spritePalette: { hair: '#EA580C', outfit: '#7C2D12', skin: '#FDBA74' },
  },
  {
    id: 'master_water',
    name: 'Master Nerida',
    title: 'Grand Water Master',
    element: 'Water',
    rewardGold: 4200,
    rewardItems: [{ itemId: 'rare_candy', quantity: 2 }, { itemId: 'leftovers', quantity: 1 }],
    introLine: 'The deep tides obey only true mastery!',
    defeatLine: 'You surfed right past my strongest wave!',
    party: [
      { speciesId: safeSpecies(131, 9), level: 72 },
      { speciesId: safeSpecies(260, 9), level: 73 },
      { speciesId: safeSpecies(658, 9), level: 75 },
    ],
    isChampion: true,
    spritePalette: { hair: '#0284C7', outfit: '#0C4A6E', skin: '#FFE4C4' },
  },
  {
    id: 'master_dragon',
    name: 'Master Drako',
    title: 'Grand Dragon Master',
    element: 'Dragon',
    rewardGold: 5500,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'rare_candy', quantity: 3 }],
    introLine: 'Only legends dare face the Council of Dragons!',
    defeatLine: 'You carry the spirit of the Dragon Monarchs!',
    party: [
      { speciesId: safeSpecies(373, 149), level: 76 },
      { speciesId: safeSpecies(445, 149), level: 78 },
      { speciesId: safeSpecies(149, 149), level: 80 },
    ],
    isChampion: true,
    spritePalette: { hair: '#4F46E5', outfit: '#1E1B4B', skin: '#C68642' },
  },
  {
    id: 'master_psychic',
    name: 'Master Oracle',
    title: 'Grand Psychic Master',
    element: 'Psychic',
    rewardGold: 5500,
    rewardItems: [{ itemId: 'rare_candy', quantity: 3 }, { itemId: 'choice_specs', quantity: 1 }],
    introLine: 'I foresaw this clash before you opened the door!',
    defeatLine: 'You defied destiny itself!',
    party: [
      { speciesId: safeSpecies(65, 65), level: 76 },
      { speciesId: safeSpecies(282, 65), level: 77 },
      { speciesId: safeSpecies(376, 65), level: 79 },
    ],
    isChampion: true,
    spritePalette: { hair: '#C026D3', outfit: '#3B0764', skin: '#FFE4C4' },
  },
];

/* =========================================================
   4. SECRET FINAL BOSS (Unlocks after Champion League)
   ========================================================= */
export const SECRET_FINAL_BOSS: TrainerDef = {
  id: 'secret_final_arbiter',
  name: 'Origin Arbiter Chronos',
  title: 'Secret Final Boss · Eternal Apex',
  rewardGold: 30000,
  rewardItems: [
    { itemId: 'master_capsule', quantity: 3 },
    { itemId: 'rare_candy', quantity: 8 },
    { itemId: 'focus_sash', quantity: 1 },
  ],
  introLine: 'All nine regions tremble. You have awakened the final arbiter of Legends!',
  defeatLine: 'Impossible... Humanity and Pokémon truly surpass eternity itself!',
  party: [
    { speciesId: safeSpecies(445, 149), level: 86 },
    { speciesId: safeSpecies(150, 150), level: 88 },
    { speciesId: safeSpecies(384, 149), level: 88 },
    { speciesId: safeSpecies(493, 150), level: 92 },
  ],
  isChampion: true,
  spritePalette: { hair: '#FEF08A', outfit: '#09090B', skin: '#E2E8F0' },
};

/* =========================================================
   5. COLLECTION MILESTONES (National / Shiny / Legendary / Regional)
   ========================================================= */
export interface CollectionMilestoneDef {
  id: string;
  label: string;
  category: 'national' | 'shiny' | 'legendary' | 'regions';
  goal: number;
  getValue: (save: SaveData) => number;
  rewardGold: number;
  rewardItems: Array<{ itemId: string; quantity: number }>;
}

export const COLLECTION_MILESTONES: CollectionMilestoneDef[] = [
  {
    id: 'col_nat_25',
    label: 'National Dex: 25 Species',
    category: 'national',
    goal: 25,
    getValue: (s) => s.caughtSpecies.length,
    rewardGold: 2000,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 5 }],
  },
  {
    id: 'col_nat_100',
    label: 'National Dex: 100 Species',
    category: 'national',
    goal: 100,
    getValue: (s) => s.caughtSpecies.length,
    rewardGold: 7500,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'rare_candy', quantity: 4 }],
  },
  {
    id: 'col_shiny_3',
    label: 'Shiny Vault: 3 Shinies',
    category: 'shiny',
    goal: 3,
    getValue: (s) => [...s.party, ...s.storageBox].filter((m) => m.isShiny).length,
    rewardGold: 5000,
    rewardItems: [{ itemId: 'rare_candy', quantity: 4 }, { itemId: 'life_orb', quantity: 1 }],
  },
  {
    id: 'col_legend_3',
    label: 'Mythic Collector: 3 Legendaries',
    category: 'legendary',
    goal: 3,
    getValue: (s) =>
      s.caughtSpecies.filter((id) => Boolean(SPECIES_BY_ID[id]?.isLegendary || SPECIES_BY_ID[id]?.isMythical)).length,
    rewardGold: 8000,
    rewardItems: [{ itemId: 'master_capsule', quantity: 2 }],
  },
  {
    id: 'col_regions_9',
    label: 'World Explorer: All 9 Regions',
    category: 'regions',
    goal: 9,
    getValue: (s) => {
      const regions: WorldRegionId[] = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos', 'alola', 'galar', 'paldea'];
      return regions.filter((r) => (s.unlockedRegions ?? ['kanto']).includes(r)).length;
    },
    rewardGold: 12000,
    rewardItems: [{ itemId: 'master_capsule', quantity: 2 }, { itemId: 'rare_candy', quantity: 6 }],
  },
];
