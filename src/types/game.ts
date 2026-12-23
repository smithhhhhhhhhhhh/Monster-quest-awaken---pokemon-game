export type ElementType =
  | 'Normal'
  | 'Fire'
  | 'Water'
  | 'Grass'
  | 'Electric'
  | 'Ice'
  | 'Fighting'
  | 'Poison'
  | 'Ground'
  | 'Flying'
  | 'Psychic'
  | 'Bug'
  | 'Rock'
  | 'Ghost'
  | 'Dragon'
  | 'Dark'
  | 'Steel'
  | 'Fairy';

export type RegionName =
  | 'Kanto'
  | 'Johto'
  | 'Hoenn'
  | 'Sinnoh'
  | 'Unova'
  | 'Kalos'
  | 'Alola'
  | 'Galar'
  | 'Paldea';

export type WorldRegionId =
  | 'kanto'
  | 'johto'
  | 'hoenn'
  | 'sinnoh'
  | 'unova'
  | 'kalos'
  | 'alola'
  | 'galar'
  | 'paldea';

export interface RegionProgressData {
  badgesEarned: string[];
  gymLeadersDefeated: string[];
  eliteFourDefeated: string[];
  championDefeated: boolean;
  trophyEarned: boolean;
  lastZoneId?: ZoneId;
  lastX?: number;
  lastY?: number;
  unlockedAt?: number;
}

export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export type StatusEffect = 'None' | 'Burn' | 'Freeze' | 'Paralyze' | 'Poison' | 'Sleep';

export type MoveCategory = 'Physical' | 'Special' | 'Status';

export type SpriteSilhouette =
  | 'fox'
  | 'beast'
  | 'bird'
  | 'slime'
  | 'dragon'
  | 'plant'
  | 'golem'
  | 'spirit'
  | 'fish'
  | 'bug'
  | 'crab'
  | 'moth'
  | 'serpent'
  | 'humanoid'
  | 'turtle';

export interface MoveDef {
  id: string;
  name: string;
  element: ElementType;
  power: number;
  accuracy: number;
  category: MoveCategory;
  maxPp: number;
  priority?: number;
  isProtect?: boolean;
  critBonus?: number;
  statusEffect?: StatusEffect;
  statusChance?: number;
  healFraction?: number;
  recoil?: number;
  drain?: number;
  atkBoost?: number;
  description: string;
}

export interface MonsterStats {
  hp: number;
  atk: number;
  def: number;
  spAtk: number;
  spDef: number;
  spd: number;
}

export interface MonsterPalette {
  primary: string;
  secondary: string;
  accent: string;
  eye: string;
}

export interface EvolutionRule {
  targetId: number;
  level?: number;
  item?: string;
  friendship?: number;
  timeOfDay?: 'Day' | 'Night';
  location?: string;
  condition?: string;
}

export interface MonsterSpecies {
  id: number;
  dexNumber: string;
  name: string;
  region: RegionName;
  element: ElementType;
  secondaryElement?: ElementType;
  rarity: Rarity;
  baseStats: MonsterStats;
  ability: {
    name: string;
    description: string;
  };
  stage: 1 | 2 | 3;
  evolvesTo?: number;
  evolveLevel?: number;
  evolveItem?: string;
  evolutions?: EvolutionRule[];
  learnset: Array<{ level: number; moveId: string }>;
  palette: MonsterPalette;
  silhouette: SpriteSilhouette;
  catchRate: number; // 1..255 (higher = easier)
  description: string;
  habitats: ZoneId[];
  heightM?: number;
  weightKg?: number;
  spriteDexId?: number;
  formTag?: 'Alolan' | 'Galarian' | 'Hisuian' | 'Paldean';
  isLegendary?: boolean;
  isMythical?: boolean;
}

export interface MonsterMoveSlot {
  moveId: string;
  pp: number;
  maxPp: number;
}

export interface MonsterInstance {
  uid: string;
  speciesId: number;
  nickname?: string;
  level: number;
  exp: number;
  nextLevelExp: number;
  currentHp: number;
  maxHp: number;
  stats: MonsterStats;
  moves: MonsterMoveSlot[];
  status: StatusEffect;
  caughtZone: ZoneId;
  caughtBall: string;
  isShiny?: boolean;
  friendship?: number;
  affection?: number;
  heldItemId?: string;
}

export type ItemCategory = 'capsule' | 'healing' | 'evolution' | 'held' | 'key';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  price: number;
  description: string;
  catchMultiplier?: number;
  healAmount?: number;
  revive?: boolean;
  cureStatus?: boolean;
  specificStatus?: StatusEffect;
  isRareCandy?: boolean;
  color: string;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
}

export type ZoneId =
  | 'starter_town'
  | 'sunleaf_gym'
  | 'sunleaf_pokecenter'
  | 'sunleaf_mart'
  | 'sunleaf_lab'
  | 'sunleaf_house'
  | 'pokemon_meadow'
  | 'green_forest'
  | 'emerald_highway'
  | 'emerald_pokecenter'
  | 'emerald_mart'
  | 'emerald_house'
  | 'emerald_hotel'
  | 'emerald_gym'
  | 'crystal_cave'
  | 'crystal_gym'
  | 'electric_city'
  | 'electric_pokecenter'
  | 'electric_mart'
  | 'electric_gym'
  | 'waterfall_mountains'
  | 'waterfall_gym'
  | 'pine_highlands'
  | 'highlands_dojo'
  | 'desert_valley'
  | 'desert_gym'
  | 'snow_kingdom'
  | 'snow_gym'
  | 'ancient_ruins'
  | 'ruins_gym'
  | 'champion_league'
  | 'elite_four_hall'
  | 'champion_hq'
  // 9 Generations Expandable Regions (27 unique interconnected 3D zones)
  | 'kanto_hub'
  | 'kanto_wilds'
  | 'kanto_league'
  | 'johto_hub'
  | 'johto_wilds'
  | 'johto_league'
  | 'hoenn_hub'
  | 'hoenn_wilds'
  | 'hoenn_league'
  | 'sinnoh_hub'
  | 'sinnoh_wilds'
  | 'sinnoh_league'
  | 'unova_hub'
  | 'unova_wilds'
  | 'unova_league'
  | 'kalos_hub'
  | 'kalos_wilds'
  | 'kalos_league'
  | 'alola_hub'
  | 'alola_wilds'
  | 'alola_league'
  | 'galar_hub'
  | 'galar_wilds'
  | 'galar_league'
  | 'paldea_hub'
  | 'paldea_wilds'
  | 'paldea_league';

export interface PortalDef {
  x: number;
  y: number;
  w: number;
  h: number;
  targetZone: ZoneId;
  targetX: number;
  targetY: number;
  label: string;
  requiredBadges?: number;
}

export interface NpcDef {
  id: string;
  name: string;
  role: 'professor' | 'healer' | 'merchant' | 'villager' | 'rival' | 'gym_leader' | 'elite' | 'champion' | 'pc_terminal';
  x: number;
  y: number;
  dir: 'down' | 'up' | 'left' | 'right';
  spritePalette: { hair: string; outfit: string; skin: string };
  dialogue: string[];
  trainerId?: string;
  questId?: string;
  badgeId?: string;
}

export interface WorldItemDef {
  id: string;
  x: number;
  y: number;
  itemId: string;
  quantity: number;
  hidden?: boolean;
}

export interface WildSpawnEntry {
  speciesId: number;
  minLevel: number;
  maxLevel: number;
  weight: number;
}

export interface TrainerPartyMember {
  speciesId: number;
  level: number;
  moves?: string[];
}

export interface TrainerDef {
  id: string;
  name: string;
  title: string;
  element?: ElementType;
  badgeName?: string;
  badgeId?: string;
  rewardGold: number;
  rewardItems?: Array<{ itemId: string; quantity: number }>;
  introLine: string;
  defeatLine: string;
  party: TrainerPartyMember[];
  isRival?: boolean;
  isGymLeader?: boolean;
  isElite?: boolean;
  isChampion?: boolean;
  doubleBattle?: boolean;
  bossId?: string;
  regionId?: WorldRegionId;
  isRegionGymLeader?: boolean;
  isRegionElite?: boolean;
  isRegionChampion?: boolean;
  regionBadgeId?: string;
  regionBadgeName?: string;
  requiresBadgesInRegion?: number;
  requiresChampionInRegion?: boolean;
  spritePalette: { hair: string; outfit: string; skin: string };
}

export interface QuestDef {
  id: string;
  title: string;
  giverName: string;
  zoneId: ZoneId;
  description: string;
  type: 'catch_count' | 'catch_element' | 'defeat_trainer' | 'collect_badges';
  targetValue: string | number;
  rewardGold: number;
  rewardItems: Array<{ itemId: string; quantity: number }>;
}

export interface ZoneDef {
  id: ZoneId;
  name: string;
  subtitle: string;
  biome: 'town' | 'meadow' | 'forest' | 'cave' | 'city' | 'mountain' | 'desert' | 'snow' | 'ruins' | 'league';
  isInterior?: boolean;
  interiorStyle?:
    | 'gym_grass'
    | 'gym_emerald'
    | 'gym_rock'
    | 'gym_electric'
    | 'gym_water'
    | 'gym_fire'
    | 'gym_ice'
    | 'gym_flying'
    | 'gym_dark'
    | 'pokecenter'
    | 'house'
    | 'lab'
    | 'mart'
    | 'hotel'
    | 'dojo'
    | 'elite_hall'
    | 'champion_hq';
  musicTrack: 'town' | 'meadow' | 'forest' | 'cave' | 'city' | 'mountain' | 'desert' | 'snow' | 'ruins' | 'champion';
  weather: 'none' | 'leaves' | 'sparkles' | 'sparks' | 'rain' | 'sand' | 'snow' | 'embers';
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  mapCoords: { x: number; y: number }; // percentage 0..100 on World Map
  tiles: number[][]; // 0=ground, 1=tree/pillar, 2=tall_grass, 3=water, 4=dirt_path, 5=building, 6=heal_pad, 7=flowers/decor, 8=bridge/plaza, 9=sand, 10=stone_road, 11=mountain_cliff, 12=waterfall, 13=stepping_stone, 14=bush, 15=plateau, 16=cave_arch
  portals: PortalDef[];
  npcs: NpcDef[];
  worldItems: WorldItemDef[];
  wildPool: WildSpawnEntry[];
  storyHint: string;
  regionId?: WorldRegionId;
  regionLabel?: string;
  regionVisualOverride?: {
    sky: number;
    fog: number;
    ground: string;
    groundAccent: string;
    path: string;
    water: number;
    grass: number;
    wall: number;
    wallTop: number;
    roof: number;
    buildingWall: number;
    accent: number;
    ambientSky: number;
    ambientGround: number;
  };
  isRegionLeague?: boolean;
}

export type TrainerAccessory = 'cap' | 'crown' | 'bandana' | 'goggles' | 'scarf';
export type TrainerHairStyle = 'spiky' | 'sleek' | 'ponytail' | 'twin_tails' | 'bob';
export type TrainerBackpack = 'explorer' | 'satchel' | 'champ_pack' | 'jet_pack' | 'minimal';

export interface PokemonEgg {
  id: string;
  speciesId: number;
  parentAId: number;
  parentBId: number;
  stepsRemaining: number;
  maxSteps: number;
  inheritedMoveIds: string[];
  shinyChance: number;
  createdAt: number;
  ivBonus?: number;
  comboTag?: string;
}

export interface PlayerCustomization {
  name: string;
  gender: 'boy' | 'girl';
  hairColor: string;
  outfitColor: string;
  skinColor?: string;
  accessory?: TrainerAccessory;
  hairStyle?: TrainerHairStyle;
  backpack?: TrainerBackpack;
  starterId: number;
}

export type GraphicsQualitySetting = 'auto' | 'low' | 'medium' | 'high' | 'ultra';

export interface GameSettings {
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
  showTouchControls: boolean;
  textSpeed: 'normal' | 'fast';
  expShareEnabled: boolean;
  catchDestination: 'party_first' | 'always_box';
  showFollower?: boolean;
  dynamicDayNight?: boolean;
  reduceBattleEffects?: boolean;
  graphicsQuality?: GraphicsQualitySetting;
}

export interface SaveData {
  version: number;
  player: PlayerCustomization;
  zoneId: ZoneId;
  x: number;
  y: number;
  gold: number;
  party: MonsterInstance[];
  storageBox: MonsterInstance[];
  inventory: InventorySlot[];
  seenSpecies: number[];
  caughtSpecies: number[];
  badges: string[];
  defeatedTrainers: string[];
  collectedWorldItems: string[];
  completedQuests: string[];
  activeQuests: string[];
  discoveredZones: ZoneId[];
  storyStep: number;
  playTimeSeconds: number;
  isChampion: boolean;
  savedAt: number;
  trainerXp?: number;
  trainerLevel?: number;
  eggs?: PokemonEgg[];
  claimedAchievements?: string[];
  defeatedBosses?: string[];
  megaEvolutionsUsed?: number;
  zMovesUsed?: number;
  dynamaxUsed?: number;
  eggsHatched?: number;
  currentRegion?: WorldRegionId;
  unlockedRegions?: WorldRegionId[];
  regionProgress?: Partial<Record<WorldRegionId, RegionProgressData>>;
  // Master Upgrade Endgame & Progression fields (all optional for full backward compatibility)
  ngPlusCount?: number;
  battleTowerStreak?: number;
  battleTowerBest?: number;
  tournamentsWon?: string[];
  masterTrainersDefeated?: string[];
  secretBossDefeated?: boolean;
  secretsFound?: string[];
  dayCareComboCount?: number;
  claimedCollectionRewards?: string[];
}

export type AppScreen = 'TITLE' | 'NEW_GAME' | 'PLAYING';

export type ActiveOverlay =
  | null
  | { type: 'DIALOGUE'; npcId?: string; speaker: string; lines: string[]; actions?: DialogueAction[] }
  | {
      type: 'BATTLE';
      kind: 'wild' | 'trainer';
      enemyMonsters: MonsterInstance[];
      trainer?: TrainerDef;
      canRun: boolean;
      doubleBattle?: boolean;
      bossId?: string;
    }
  | { type: 'CATCH'; wildMonster: MonsterInstance; overworldEntityId?: string }
  | { type: 'MENU'; tab: 'team' | 'dex' | 'bag' | 'map' | 'quests' | 'daycare' | 'box' | 'settings' }
  | { type: 'SHOP'; merchantName: string }
  | { type: 'LEGENDS_HUB' }
  | { type: 'WORLD_ATLAS'; initialRegion?: WorldRegionId; focusTab?: 'main_map' | 'map' | 'submap' | 'transit' | 'league' | 'towns' }
  | { type: 'CHAMPION_VICTORY' };

export interface DialogueAction {
  label: string;
  action: 'heal' | 'shop' | 'box' | 'battle_trainer' | 'legends_hub' | 'accept_quest' | 'enter_zone' | 'open_atlas' | 'close';
  payload?: string;
}
