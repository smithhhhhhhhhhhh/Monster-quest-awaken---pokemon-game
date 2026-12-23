import { ElementType, RegionName, TrainerDef, WorldRegionId, ZoneDef, ZoneId } from '../types/game';
import {
  getBalancedChampionLevels,
  getBalancedEliteLevels,
  getBalancedGymPartyLevels,
} from './regionBalance';

export type TransitMode = 'Ship' | 'Ferry' | 'Airport' | 'Train Station' | 'Regional Terminal';

export interface RegionTownEntry {
  name: string;
  kind: 'Town' | 'City' | 'Island' | 'Landmark' | 'League';
  note: string;
  targetZone: 'hub' | 'wilds' | 'league';
}

export interface RegionGymSpec {
  id: string;
  name: string;
  title: string;
  town: string;
  element: ElementType;
  badgeId: string;
  badgeName: string;
  puzzleHint: string;
  levelBase: number;
  team: Array<[number, number]>; // [speciesId, levelOffset]
  introLine: string;
  defeatLine: string;
  palette: { hair: string; outfit: string; skin: string };
}

export interface RegionEliteSpec {
  id: string;
  name: string;
  title: string;
  element: ElementType;
  team: Array<[number, number]>;
  introLine: string;
  defeatLine: string;
  palette: { hair: string; outfit: string; skin: string };
}

export interface RegionChampionSpec {
  id: string;
  name: string;
  title: string;
  trophyName: string;
  trophyDesc: string;
  rewardGold: number;
  rewardItem: string;
  team: Array<[number, number]>;
  introLine: string;
  defeatLine: string;
  palette: { hair: string; outfit: string; skin: string };
  isAlolaTitleDefense?: boolean;
}

export interface RegionLegendarySpec {
  id: string;
  name: string;
  speciesId: number;
  level: number;
  locationName: string;
  element: ElementType;
  rewardGold: number;
  lore: string;
}

export interface NineRegionDef {
  id: WorldRegionId;
  gen: number;
  name: RegionName;
  tagline: string;
  identity: string;
  accentColor: string;
  mapCoords: { x: number; y: number };
  hubZoneId: ZoneId;
  wildsZoneId: ZoneId;
  leagueZoneId: ZoneId;
  nextRegionId?: WorldRegionId;
  transit: {
    mode: TransitMode;
    stationName: string;
    carrierName: string;
    officerName: string;
    departureLine: string;
  };
  biomePair: {
    hub: ZoneDef['biome'];
    wilds: ZoneDef['biome'];
    league: ZoneDef['biome'];
  };
  weather: {
    hub: ZoneDef['weather'];
    wilds: ZoneDef['weather'];
    league: ZoneDef['weather'];
  };
  visuals: NonNullable<ZoneDef['regionVisualOverride']>;
  wildsVisuals: NonNullable<ZoneDef['regionVisualOverride']>;
  leagueVisuals: NonNullable<ZoneDef['regionVisualOverride']>;
  towns: RegionTownEntry[];
  gyms: RegionGymSpec[];
  eliteFour: RegionEliteSpec[];
  champion: RegionChampionSpec;
  legendaries: RegionLegendarySpec[];
  starterHint: string;
  layoutStyle:
    | 'kanto_peninsula'
    | 'johto_shrine'
    | 'hoenn_archipelago'
    | 'sinnoh_alpine'
    | 'unova_metropolis'
    | 'kalos_boulevard'
    | 'alola_islands'
    | 'galar_stadium'
    | 'paldea_crater';
  baseLevel: number;
}

export const WORLD_REGION_ORDER: WorldRegionId[] = [
  'kanto',
  'johto',
  'hoenn',
  'sinnoh',
  'unova',
  'kalos',
  'alola',
  'galar',
  'paldea',
];

export const REGION_ID_TO_NAME: Record<WorldRegionId, RegionName> = {
  kanto: 'Kanto',
  johto: 'Johto',
  hoenn: 'Hoenn',
  sinnoh: 'Sinnoh',
  unova: 'Unova',
  kalos: 'Kalos',
  alola: 'Alola',
  galar: 'Galar',
  paldea: 'Paldea',
};

export const NINE_REGIONS: Record<WorldRegionId, NineRegionDef> = {
  kanto: {
    id: 'kanto',
    gen: 1,
    name: 'Kanto',
    tagline: 'Classic Forests, Ports & Indigo Summit',
    identity: 'Warm sunlit meadows, cedar woods, seaside towns, and stone cave ridges.',
    accentColor: '#EF4444',
    mapCoords: { x: 14, y: 66 },
    hubZoneId: 'kanto_hub',
    wildsZoneId: 'kanto_wilds',
    leagueZoneId: 'kanto_league',
    nextRegionId: 'johto',
    baseLevel: 5,
    layoutStyle: 'kanto_peninsula',
    starterHint: 'Classic Kanto Pokémon roam the Viridian woods and coastal caves.',
    transit: {
      mode: 'Ship',
      stationName: 'Vermilion S.S. Anne Pier',
      carrierName: 'S.S. Anne',
      officerName: 'Captain Vance',
      departureLine: 'Set sail across the Indigo Bay to Vermilion Harbor in Kanto!',
    },
    biomePair: { hub: 'town', wilds: 'forest', league: 'league' },
    weather: { hub: 'leaves', wilds: 'leaves', league: 'sparkles' },
    visuals: {
      sky: 0x7dd3fc, fog: 0xbae6fd, ground: '#5ca316', groundAccent: '#86c634',
      path: '#d2b48c', water: 0x0284c7, grass: 0x22c55e, wall: 0x15803d,
      wallTop: 0x4ade80, roof: 0xdc2626, buildingWall: 0xfef3c7, accent: 0xfacc15,
      ambientSky: 0xe0f2fe, ambientGround: 0x3f6212,
    },
    wildsVisuals: {
      sky: 0x6ee7b7, fog: 0xa7f3d0, ground: '#3f6212', groundAccent: '#4d7c0f',
      path: '#b88b58', water: 0x0369a1, grass: 0x16a34a, wall: 0x14532d,
      wallTop: 0x22c55e, roof: 0x991b1b, buildingWall: 0xfef3c7, accent: 0xfacc15,
      ambientSky: 0xd1fae5, ambientGround: 0x1a2e05,
    },
    leagueVisuals: {
      sky: 0x1e293b, fog: 0x334155, ground: '#475569', groundAccent: '#64748b',
      path: '#fef3c7', water: 0x1d4ed8, grass: 0xef4444, wall: 0x1e293b,
      wallTop: 0xef4444, roof: 0xb91c1c, buildingWall: 0xf8fafc, accent: 0xfacc15,
      ambientSky: 0xfecaca, ambientGround: 0x0f172a,
    },
    towns: [
      { name: 'Pallet Town', kind: 'Town', note: 'Professor Oak’s hometown along Route 1.', targetZone: 'hub' },
      { name: 'Viridian City', kind: 'City', note: 'Gateway to Viridian Forest and the Earth Gym.', targetZone: 'hub' },
      { name: 'Pewter City', kind: 'City', note: 'Stone museum town at the foot of Mt. Moon.', targetZone: 'hub' },
      { name: 'Cerulean City', kind: 'City', note: 'Canal town near Cerulean Cave.', targetZone: 'hub' },
      { name: 'Vermilion City', kind: 'City', note: 'Harbor port of the S.S. Anne & Lightning Gym.', targetZone: 'hub' },
      { name: 'Lavender Town', kind: 'Town', note: 'Misty hill town home to Pokémon Tower.', targetZone: 'wilds' },
      { name: 'Celadon City', kind: 'City', note: 'Vibrant garden city & department plaza.', targetZone: 'wilds' },
      { name: 'Fuchsia City', kind: 'City', note: 'Safari Zone border town of toxic masters.', targetZone: 'wilds' },
      { name: 'Cinnabar Island', kind: 'Island', note: 'Volcanic south isle & research lab.', targetZone: 'wilds' },
      { name: 'Indigo Plateau', kind: 'League', note: 'Summit of the Kanto Elite Four & Champion Blue.', targetZone: 'league' },
    ],
    gyms: [
      { id: 'kanto_gym_1', name: 'Brock', title: 'Pewter Gym Leader', town: 'Pewter City', element: 'Rock', badgeId: 'k_boulder', badgeName: 'Boulder Badge', puzzleHint: 'Follow the granite pillar lane to Brock.', levelBase: 14, team: [[74, 0], [95, 2]], introLine: 'My rock-hard willpower never bends!', defeatLine: 'You earned the Boulder Badge.', palette: { hair: '#451A03', outfit: '#78716C', skin: '#FED7AA' } },
      { id: 'kanto_gym_2', name: 'Misty', title: 'Cerulean Gym Leader', town: 'Cerulean City', element: 'Water', badgeId: 'k_cascade', badgeName: 'Cascade Badge', puzzleHint: 'Cross the canal bridge tiles.', levelBase: 19, team: [[120, 0], [121, 2]], introLine: 'My policy is an all-out Water offensive!', defeatLine: 'Take the Cascade Badge with pride!', palette: { hair: '#F97316', outfit: '#0284C7', skin: '#FED7AA' } },
      { id: 'kanto_gym_3', name: 'Lt. Surge', title: 'Vermilion Gym Leader', town: 'Vermilion City', element: 'Electric', badgeId: 'k_thunder', badgeName: 'Thunder Badge', puzzleHint: 'Watch for the electric lock switch.', levelBase: 24, team: [[82, 0], [26, 3]], introLine: 'Shock and awe, kid! Electric types rule!', defeatLine: 'Whoa! That was electrifying!', palette: { hair: '#EAB308', outfit: '#365314', skin: '#FED7AA' } },
      { id: 'kanto_gym_4', name: 'Erika', title: 'Celadon Gym Leader', town: 'Celadon City', element: 'Grass', badgeId: 'k_rainbow', badgeName: 'Rainbow Badge', puzzleHint: 'Stroll through the blooming greenhouse maze.', levelBase: 29, team: [[45, 0], [103, 2]], introLine: 'My Grass Pokémon are as graceful as petals.', defeatLine: 'Splendid battling. Here is the Rainbow Badge.', palette: { hair: '#1E293B', outfit: '#16A34A', skin: '#FED7AA' } },
      { id: 'kanto_gym_5', name: 'Koga', title: 'Fuchsia Gym Leader', town: 'Fuchsia City', element: 'Poison', badgeId: 'k_soul', badgeName: 'Soul Badge', puzzleHint: 'Navigate past invisible dojo walls.', levelBase: 36, team: [[49, 0], [89, 1], [110, 3]], introLine: 'Despair to the creeping horror of my toxins!', defeatLine: 'Hmph! A worthy shinobi deserves the Soul Badge.', palette: { hair: '#312E81', outfit: '#581C87', skin: '#FED7AA' } },
      { id: 'kanto_gym_6', name: 'Sabrina', title: 'Saffron Gym Leader', town: 'Celadon City', element: 'Psychic', badgeId: 'k_marsh', badgeName: 'Marsh Badge', puzzleHint: 'Step through the warp tile sequence.', levelBase: 41, team: [[64, 0], [97, 1], [65, 3]], introLine: 'I foresaw your arrival—and your defeat.', defeatLine: 'Your bond bent even fate itself.', palette: { hair: '#0F172A', outfit: '#DC2626', skin: '#FED7AA' } },
      { id: 'kanto_gym_7', name: 'Blaine', title: 'Cinnabar Gym Leader', town: 'Cinnabar Island', element: 'Fire', badgeId: 'k_volcano', badgeName: 'Volcano Badge', puzzleHint: 'Answer the quiz gates along the lava lane.', levelBase: 46, team: [[59, 0], [136, 1], [6, 3]], introLine: 'Hah! Better bring Burn Heals!', defeatLine: 'My flames burned out—take the Volcano Badge!', palette: { hair: '#F8FAFC', outfit: '#991B1B', skin: '#FED7AA' } },
      { id: 'kanto_gym_8', name: 'Giovanni', title: 'Viridian Gym Leader', town: 'Viridian City', element: 'Ground', badgeId: 'k_earth', badgeName: 'Earth Badge', puzzleHint: 'Brace against the spinning arrow tiles.', levelBase: 50, team: [[31, 0], [34, 1], [112, 3]], introLine: 'Show me why Indigo Plateau awaits you.', defeatLine: 'Impressive. The Earth Badge is yours.', palette: { hair: '#1E293B', outfit: '#111827', skin: '#FED7AA' } },
    ],
    eliteFour: [
      { id: 'kanto_e4_1', name: 'Lorelei', title: 'Kanto Elite Four', element: 'Ice', team: [[91, 52], [80, 53], [124, 54], [131, 55]], introLine: 'No one bests my frozen sea team.', defeatLine: 'Your resolve melted my chill.', palette: { hair: '#DC2626', outfit: '#1E3A8A', skin: '#FED7AA' } },
      { id: 'kanto_e4_2', name: 'Bruno', title: 'Kanto Elite Four', element: 'Fighting', team: [[95, 53], [106, 54], [68, 56]], introLine: 'Hoo hah! Through rigorous training we prevail!', defeatLine: 'I am defeated. Proceed!', palette: { hair: '#0F172A', outfit: '#7C2D12', skin: '#FDBA74' } },
      { id: 'kanto_e4_3', name: 'Agatha', title: 'Kanto Elite Four', element: 'Ghost', team: [[94, 55], [49, 55], [94, 57]], introLine: 'Let me show you how a veteran battles!', defeatLine: 'Hmph. You remind me of Oak.', palette: { hair: '#E2E8F0', outfit: '#4C1D95', skin: '#FED7AA' } },
      { id: 'kanto_e4_4', name: 'Lance', title: 'Kanto Elite Four', element: 'Dragon', team: [[130, 56], [142, 57], [149, 60]], introLine: 'Dragons are virtually indestructible!', defeatLine: 'Only one challenger stands between you and glory.', palette: { hair: '#DC2626', outfit: '#1E293B', skin: '#FED7AA' } },
    ],
    champion: {
      id: 'kanto_champ_blue',
      name: 'Blue',
      title: 'Kanto League Champion',
      trophyName: 'Indigo Classic Trophy',
      trophyDesc: 'Awarded for defeating Champion Blue at Kanto’s Indigo Plateau.',
      rewardGold: 12000,
      rewardItem: 'master_capsule',
      team: [[18, 60], [65, 61], [112, 62], [59, 62], [103, 63], [9, 65]],
      introLine: 'Smell ya later? Not today! I am the strongest Trainer in Kanto!',
      defeatLine: 'Wait—what?! My reign is already over?! Well earned, Champion.',
      palette: { hair: '#78350F', outfit: '#1D4ED8', skin: '#FED7AA' },
    },
    legendaries: [
      { id: 'leg_k_articuno', name: 'Articuno', speciesId: 144, level: 55, locationName: 'Seafoam Ridge', element: 'Ice', rewardGold: 4000, lore: 'The legendary bird of frost glides over Kanto’s northern peaks.' },
      { id: 'leg_k_zapdos', name: 'Zapdos', speciesId: 145, level: 55, locationName: 'Power Plant Peak', element: 'Electric', rewardGold: 4000, lore: 'Crackling storm clouds herald this avian sovereign.' },
      { id: 'leg_k_moltres', name: 'Moltres', speciesId: 146, level: 55, locationName: 'Cinnabar Crater', element: 'Fire', rewardGold: 4000, lore: 'Its blazing wings ignite the twilight skies of Cinnabar.' },
      { id: 'leg_k_mewtwo', name: 'Mewtwo', speciesId: 150, level: 70, locationName: 'Cerulean Cave', element: 'Psychic', rewardGold: 7500, lore: 'The pinnacle psychic legend hidden beneath Cerulean’s currents.' },
    ],
  },

  johto: {
    id: 'johto',
    gen: 2,
    name: 'Johto',
    tagline: 'Ancient Temples, Cedar Groves & Bell Towers',
    identity: 'Autumn maple sanctuaries, pagoda roofs, lantern plazas, and misty sacred forests.',
    accentColor: '#F59E0B',
    mapCoords: { x: 26, y: 50 },
    hubZoneId: 'johto_hub',
    wildsZoneId: 'johto_wilds',
    leagueZoneId: 'johto_league',
    nextRegionId: 'hoenn',
    baseLevel: 13,
    layoutStyle: 'johto_shrine',
    starterHint: 'Johto natives roam the Ilex shrines, Goldenrod hills, and cedar groves.',
    transit: {
      mode: 'Train Station',
      stationName: 'Goldenrod Magnet Train',
      carrierName: 'Magnet Train',
      officerName: 'Conductor Hitoshi',
      departureLine: 'Board the high-speed Magnet Train bound for Goldenrod Station, Johto!',
    },
    biomePair: { hub: 'town', wilds: 'forest', league: 'league' },
    weather: { hub: 'leaves', wilds: 'sparkles', league: 'embers' },
    visuals: {
      sky: 0xfde68a, fog: 0xfef3c7, ground: '#4d7c0f', groundAccent: '#a16207',
      path: '#d6c1a3', water: 0x0369a1, grass: 0x65a30d, wall: 0x7c2d12,
      wallTop: 0xf59e0b, roof: 0xb45309, buildingWall: 0xfef3c7, accent: 0xf97316,
      ambientSky: 0xfef3c7, ambientGround: 0x451a03,
    },
    wildsVisuals: {
      sky: 0xfdba74, fog: 0xfed7aa, ground: '#3f6212', groundAccent: '#b45309',
      path: '#a8a29e', water: 0x1d4ed8, grass: 0x84cc16, wall: 0x78350f,
      wallTop: 0xf97316, roof: 0x9a3412, buildingWall: 0xffedd5, accent: 0xfacc15,
      ambientSky: 0xffedd5, ambientGround: 0x431407,
    },
    leagueVisuals: {
      sky: 0x31102a, fog: 0x4c1d24, ground: '#3f3f46', groundAccent: '#52525b',
      path: '#fde68a', water: 0x1e40af, grass: 0xf59e0b, wall: 0x27272a,
      wallTop: 0xf59e0b, roof: 0x991b1b, buildingWall: 0xfef3c7, accent: 0xfacc15,
      ambientSky: 0xfde68a, ambientGround: 0x1c1917,
    },
    towns: [
      { name: 'New Bark Town', kind: 'Town', note: 'Peaceful eastern village of Prof. Elm.', targetZone: 'hub' },
      { name: 'Cherrygrove City', kind: 'City', note: 'Blossoming bay gateway to Johto.', targetZone: 'hub' },
      { name: 'Violet City', kind: 'City', note: 'Home of the soaring Sprout Tower.', targetZone: 'hub' },
      { name: 'Azalea Town', kind: 'Town', note: 'Beside Ilex Forest & Slowpoke Well.', targetZone: 'hub' },
      { name: 'Goldenrod City', kind: 'City', note: 'Magnet Train hub & Radio Tower.', targetZone: 'hub' },
      { name: 'Ecruteak City', kind: 'City', note: 'Sacred twin Bell & Burned Towers.', targetZone: 'wilds' },
      { name: 'Olivine City', kind: 'City', note: 'Lighthouse port serving the S.S. Aqua.', targetZone: 'wilds' },
      { name: 'Cianwood City', kind: 'Island', note: 'Western cliffside martial arts haven.', targetZone: 'wilds' },
      { name: 'Mahogany Town', kind: 'Town', note: 'Gateway to Lake of Rage & ice caverns.', targetZone: 'wilds' },
      { name: 'Blackthorn City', kind: 'City', note: 'Highland home of the Dragon’s Den.', targetZone: 'wilds' },
      { name: 'Indigo Plateau (Johto)', kind: 'League', note: 'Mountaintop arena of Champion Lance.', targetZone: 'league' },
    ],
    gyms: [
      { id: 'johto_gym_1', name: 'Falkner', title: 'Violet Gym Leader', town: 'Violet City', element: 'Flying', badgeId: 'j_zephyr', badgeName: 'Zephyr Badge', puzzleHint: 'Walk the elevated wind platform.', levelBase: 26, team: [[253, 0], [18, 2]], introLine: 'I’ll show you the real power of bird Pokémon!', defeatLine: 'The Zephyr Badge belongs to you.', palette: { hair: '#1D4ED8', outfit: '#38BDF8', skin: '#FED7AA' } },
      { id: 'johto_gym_2', name: 'Bugsy', title: 'Azalea Gym Leader', town: 'Azalea Town', element: 'Bug', badgeId: 'j_hive', badgeName: 'Hive Badge', puzzleHint: 'Ride the web-cart track correctly.', levelBase: 30, team: [[292, 0], [163, 2]], introLine: 'Bug Pokémon never lose their edge!', defeatLine: 'Whoa! Take the Hive Badge!', palette: { hair: '#7C3AED', outfit: '#65A30D', skin: '#FED7AA' } },
      { id: 'johto_gym_3', name: 'Whitney', title: 'Goldenrod Gym Leader', town: 'Goldenrod City', element: 'Normal', badgeId: 'j_plain', badgeName: 'Plain Badge', puzzleHint: 'Follow the Clefairy-shaped path.', levelBase: 34, team: [[326, 0], [327, 2]], introLine: 'My Miltank is super tough and cute!', defeatLine: 'Sniff... fine! Here’s the Plain Badge!', palette: { hair: '#EC4899', outfit: '#F472B6', skin: '#FED7AA' } },
      { id: 'johto_gym_4', name: 'Morty', title: 'Ecruteak Gym Leader', town: 'Ecruteak City', element: 'Ghost', badgeId: 'j_fog', badgeName: 'Fog Badge', puzzleHint: 'Step carefully across the lantern path.', levelBase: 38, team: [[482, 0], [94, 2]], introLine: 'I have trained to see what others cannot.', defeatLine: 'You have earned the Fog Badge.', palette: { hair: '#EAB308', outfit: '#581C87', skin: '#FED7AA' } },
      { id: 'johto_gym_5', name: 'Chuck', title: 'Cianwood Gym Leader', town: 'Cianwood City', element: 'Fighting', badgeId: 'j_storm', badgeName: 'Storm Badge', puzzleHint: 'Push past the cascading falls.', levelBase: 42, team: [[164, 0], [302, 2]], introLine: 'WAHAHA! Taste our ocean-forged strength!', defeatLine: 'You shattered my guard! Take the Storm Badge!', palette: { hair: '#0F172A', outfit: '#9A3412', skin: '#FDBA74' } },
      { id: 'johto_gym_6', name: 'Jasmine', title: 'Olivine Gym Leader', town: 'Olivine City', element: 'Steel', badgeId: 'j_mineral', badgeName: 'Mineral Badge', puzzleHint: 'Unwavering steel stands straight ahead.', levelBase: 46, team: [[295, 0], [270, 2]], introLine: 'Thank you for helping Ampharos. Now battle!', defeatLine: 'You are so strong... here is the Mineral Badge.', palette: { hair: '#451A03', outfit: '#CBD5E1', skin: '#FED7AA' } },
      { id: 'johto_gym_7', name: 'Pryce', title: 'Mahogany Gym Leader', town: 'Mahogany Town', element: 'Ice', badgeId: 'j_glacier', badgeName: 'Glacier Badge', puzzleHint: 'Glide across the frozen floor panels.', levelBase: 50, team: [[306, 0], [300, 1], [315, 2]], introLine: 'Winter teaches patience and precision.', defeatLine: 'Admirable warmth. Take the Glacier Badge.', palette: { hair: '#94A3B8', outfit: '#0284C7', skin: '#FED7AA' } },
      { id: 'johto_gym_8', name: 'Clair', title: 'Blackthorn Gym Leader', town: 'Blackthorn City', element: 'Dragon', badgeId: 'j_rising', badgeName: 'Rising Badge', puzzleHint: 'Cross the lava-lit dragon bridge.', levelBase: 54, team: [[315, 0], [130, 1], [149, 2]], introLine: 'I am the world’s best Dragon-type master!', defeatLine: 'I accept it—the Rising Badge is yours!', palette: { hair: '#2563EB', outfit: '#1E293B', skin: '#FED7AA' } },
    ],
    eliteFour: [
      { id: 'johto_e4_1', name: 'Will', title: 'Johto Elite Four', element: 'Psychic', team: [[267, 56], [161, 57], [103, 58]], introLine: 'I have trained all over the world!', defeatLine: 'I am shocked by your poise.', palette: { hair: '#9333EA', outfit: '#7C3AED', skin: '#FED7AA' } },
      { id: 'johto_e4_2', name: 'Koga', title: 'Johto Elite Four', element: 'Poison', team: [[258, 57], [292, 57], [110, 58]], introLine: 'A true ninja adapts to every era!', defeatLine: 'Splendid! Continue upward.', palette: { hair: '#312E81', outfit: '#581C87', skin: '#FED7AA' } },
      { id: 'johto_e4_3', name: 'Bruno', title: 'Johto Elite Four', element: 'Fighting', team: [[164, 58], [68, 59], [317, 60]], introLine: 'Strong fists, stronger spirit!', defeatLine: 'Go—meet Karen!', palette: { hair: '#0F172A', outfit: '#7C2D12', skin: '#FDBA74' } },
      { id: 'johto_e4_4', name: 'Karen', title: 'Johto Elite Four', element: 'Dark', team: [[162, 59], [314, 60], [167, 61]], introLine: 'Strong Trainers try to win with their favorites.', defeatLine: 'Now face Champion Lance!', palette: { hair: '#38BDF8', outfit: '#0F172A', skin: '#FED7AA' } },
    ],
    champion: {
      id: 'johto_champ_lance',
      name: 'Lance',
      title: 'Johto League Champion',
      trophyName: 'Golden Pagoda Trophy',
      trophyDesc: 'Awarded for defeating Dragon Master Champion Lance in Johto.',
      rewardGold: 15000,
      rewardItem: 'master_capsule',
      team: [[130, 62], [149, 63], [6, 63], [142, 64], [167, 65], [149, 66]],
      introLine: 'Welcome, challenger! Show me the fire that drives your dragons!',
      defeatLine: 'Magnificent! You truly deserve the Golden Pagoda Trophy!',
      palette: { hair: '#DC2626', outfit: '#1E293B', skin: '#FED7AA' },
    },
    legendaries: [
      { id: 'leg_j_raikou', name: 'Raikou', speciesId: 328, level: 58, locationName: 'Burned Ruins', element: 'Electric', rewardGold: 4500, lore: 'Embodies the speed of lightning across Johto’s plains.' },
      { id: 'leg_j_entei', name: 'Entei', speciesId: 329, level: 58, locationName: 'Mt. Silver Ridge', element: 'Fire', rewardGold: 4500, lore: 'Born alongside volcanic eruptions, roaring with fierce heat.' },
      { id: 'leg_j_suicune', name: 'Suicune', speciesId: 330, level: 58, locationName: 'Bellchime Lake', element: 'Water', rewardGold: 4500, lore: 'Purifies murky springs wherever the north wind blows.' },
      { id: 'leg_j_lugia', name: 'Lugia', speciesId: 168, level: 70, locationName: 'Whirl Islands', element: 'Psychic', rewardGold: 8000, lore: 'Guardian of the silver seas sleeping beneath the whirlpools.' },
      { id: 'leg_j_hooh', name: 'Ho-Oh', speciesId: 169, level: 70, locationName: 'Bell Tower Summit', element: 'Fire', rewardGold: 8000, lore: 'Seven-colored sovereign perched atop Ecruteak’s Bell Tower.' },
    ],
  },

  hoenn: {
    id: 'hoenn',
    gen: 3,
    name: 'Hoenn',
    tagline: 'Tropical Islands, Oceans & Volcanic Peaks',
    identity: 'Turquoise coral lagoons, sandy palm islands, timber bridges, and basalt volcano ridges.',
    accentColor: '#0EA5E9',
    mapCoords: { x: 38, y: 74 },
    hubZoneId: 'hoenn_hub',
    wildsZoneId: 'hoenn_wilds',
    leagueZoneId: 'hoenn_league',
    nextRegionId: 'sinnoh',
    baseLevel: 21,
    layoutStyle: 'hoenn_archipelago',
    starterHint: 'Hoenn species inhabit the coral beaches, Mt. Chimney slopes, and jungle coves.',
    transit: {
      mode: 'Ferry',
      stationName: 'Slateport Tidal Ferry',
      carrierName: 'S.S. Tidal',
      officerName: 'Captain Stern',
      departureLine: 'Welcome aboard the S.S. Tidal bound for Slateport Bay, Hoenn!',
    },
    biomePair: { hub: 'town', wilds: 'mountain', league: 'league' },
    weather: { hub: 'sparkles', wilds: 'embers', league: 'rain' },
    visuals: {
      sky: 0x38bdf8, fog: 0xbae6fd, ground: '#22c55e', groundAccent: '#eab308',
      path: '#f5deb3', water: 0x06b6d4, grass: 0x10b981, wall: 0x0f766e,
      wallTop: 0x2dd4bf, roof: 0x0284c7, buildingWall: 0xf8fafc, accent: 0xf97316,
      ambientSky: 0xe0f2fe, ambientGround: 0x115e59,
    },
    wildsVisuals: {
      sky: 0x0284c7, fog: 0x7dd3fc, ground: '#0f766e', groundAccent: '#b45309',
      path: '#fde68a', water: 0x0891b2, grass: 0x14b8a6, wall: 0x7c2d12,
      wallTop: 0xf97316, roof: 0x0369a1, buildingWall: 0xfef3c7, accent: 0x38bdf8,
      ambientSky: 0xbae6fd, ambientGround: 0x451a03,
    },
    leagueVisuals: {
      sky: 0x0c4a6e, fog: 0x164e63, ground: '#1e3a8a', groundAccent: '#334155',
      path: '#e0f2fe', water: 0x0284c7, grass: 0x38bdf8, wall: 0x0f172a,
      wallTop: 0x38bdf8, roof: 0x0e7490, buildingWall: 0xf8fafc, accent: 0xfacc15,
      ambientSky: 0xbae6fd, ambientGround: 0x0f172a,
    },
    towns: [
      { name: 'Littleroot Town', kind: 'Town', note: 'Sunny southern village of Prof. Birch.', targetZone: 'hub' },
      { name: 'Oldale Town', kind: 'Town', note: 'Quiet floral crossroads town.', targetZone: 'hub' },
      { name: 'Petalburg City', kind: 'City', note: 'Norman’s Balancing Gym sanctuary.', targetZone: 'hub' },
      { name: 'Rustboro City', kind: 'City', note: 'Devon Corporation stone capital.', targetZone: 'hub' },
      { name: 'Dewford Town', kind: 'Island', note: 'Surfing island beside Granite Cave.', targetZone: 'hub' },
      { name: 'Slateport City', kind: 'City', note: 'Shipyard market & S.S. Tidal port.', targetZone: 'hub' },
      { name: 'Mauville City', kind: 'City', note: 'Central electric hub of Hoenn.', targetZone: 'wilds' },
      { name: 'Fallarbor Town', kind: 'Town', note: 'Ash-swept town beneath Mt. Chimney.', targetZone: 'wilds' },
      { name: 'Fortree City', kind: 'City', note: 'Canopy boardwalk town in the treetops.', targetZone: 'wilds' },
      { name: 'Lilycove City', kind: 'City', note: 'Art museum & eastern harbor bay.', targetZone: 'wilds' },
      { name: 'Mossdeep City', kind: 'Island', note: 'Space Center island of psychic masters.', targetZone: 'wilds' },
      { name: 'Sootopolis City', kind: 'Island', note: 'Crater lagoon city of ancient legends.', targetZone: 'wilds' },
      { name: 'Ever Grande City', kind: 'League', note: 'Waterfall summit of Champion Steven Stone.', targetZone: 'league' },
    ],
    gyms: [
      { id: 'hoenn_gym_1', name: 'Roxanne', title: 'Rustboro Gym Leader', town: 'Rustboro City', element: 'Rock', badgeId: 'h_stone', badgeName: 'Stone Badge', puzzleHint: 'Step through the Devon stone pillars.', levelBase: 34, team: [[524, 0], [374, 2]], introLine: 'I put my academy lessons to work in battle!', defeatLine: 'Splendid! The Stone Badge is yours.', palette: { hair: '#78350F', outfit: '#92400E', skin: '#FED7AA' } },
      { id: 'hoenn_gym_2', name: 'Brawly', title: 'Dewford Gym Leader', town: 'Dewford Town', element: 'Fighting', badgeId: 'h_knuckle', badgeName: 'Knuckle Badge', puzzleHint: 'Find the light toward the wave court.', levelBase: 37, team: [[365, 0], [354, 2]], introLine: 'Caught a huge wave today—let’s spar!', defeatLine: 'You wiped me out! Take the Knuckle Badge!', palette: { hair: '#1E3A8A', outfit: '#0F172A', skin: '#FED7AA' } },
      { id: 'hoenn_gym_3', name: 'Wattson', title: 'Mauville Gym Leader', town: 'Mauville City', element: 'Electric', badgeId: 'h_dynamo', badgeName: 'Dynamo Badge', puzzleHint: 'Switch the lightning barrier pads.', levelBase: 40, team: [[378, 0], [82, 2]], introLine: 'Wahahaha! Get charged up!', defeatLine: 'That jolted me right off my feet!', palette: { hair: '#E2E8F0', outfit: '#F59E0B', skin: '#FED7AA' } },
      { id: 'hoenn_gym_4', name: 'Flannery', title: 'Lavaridge Gym Leader', town: 'Fallarbor Town', element: 'Fire', badgeId: 'h_heat', badgeName: 'Heat Badge', puzzleHint: 'Rise through the hot-spring steam vents.', levelBase: 43, team: [[391, 0], [392, 2]], introLine: 'Feel the fiery heat of Mt. Chimney!', defeatLine: 'Whew... I got too fired up! Here’s the Heat Badge.', palette: { hair: '#DC2626', outfit: '#1E293B', skin: '#FED7AA' } },
      { id: 'hoenn_gym_5', name: 'Norman', title: 'Petalburg Gym Leader', town: 'Petalburg City', element: 'Normal', badgeId: 'h_balance', badgeName: 'Balance Badge', puzzleHint: 'Choose the room of speed or power.', levelBase: 47, team: [[363, 0], [357, 2]], introLine: 'I will face you with everything I have!', defeatLine: 'Well fought. The Balance Badge is yours.', palette: { hair: '#1E293B', outfit: '#475569', skin: '#FED7AA' } },
      { id: 'hoenn_gym_6', name: 'Winona', title: 'Fortree Gym Leader', town: 'Fortree City', element: 'Flying', badgeId: 'h_feather', badgeName: 'Feather Badge', puzzleHint: 'Rotate the canopy turnstiles.', levelBase: 50, team: [[348, 0], [312, 1], [402, 2]], introLine: 'We soar through the emerald skies as one!', defeatLine: 'Graceful victory. Take the Feather Badge.', palette: { hair: '#7C3AED', outfit: '#F8FAFC', skin: '#FED7AA' } },
      { id: 'hoenn_gym_7', name: 'Tate & Liza', title: 'Mossdeep Gym Leaders', town: 'Mossdeep City', element: 'Psychic', badgeId: 'h_mind', badgeName: 'Mind Badge', puzzleHint: 'Align the floating cosmic tiles.', levelBase: 53, team: [[412, 0], [394, 1], [181, 2]], introLine: 'Our two minds resonate in total harmony!', defeatLine: 'You broke our sync! Take the Mind Badge.', palette: { hair: '#312E81', outfit: '#A855F7', skin: '#FED7AA' } },
      { id: 'hoenn_gym_8', name: 'Wallace', title: 'Sootopolis Gym Leader', town: 'Sootopolis City', element: 'Water', badgeId: 'h_rain', badgeName: 'Rain Badge', puzzleHint: 'Crack every ice plate exactly once.', levelBase: 56, team: [[343, 0], [389, 1], [418, 2]], introLine: 'Allow me to display the elegance of water!', defeatLine: 'Bravo! Carry the Rain Badge to Ever Grande!', palette: { hair: '#0EA5E9', outfit: '#F8FAFC', skin: '#FED7AA' } },
    ],
    eliteFour: [
      { id: 'hoenn_e4_1', name: 'Sidney', title: 'Hoenn Elite Four', element: 'Dark', team: [[346, 58], [387, 59], [427, 60]], introLine: 'Let’s make this battle wild and fast!', defeatLine: 'Hah! Great offense!', palette: { hair: '#1E293B', outfit: '#991B1B', skin: '#FED7AA' } },
      { id: 'hoenn_e4_2', name: 'Phoebe', title: 'Hoenn Elite Four', element: 'Ghost', team: [[370, 59], [422, 60], [424, 61]], introLine: 'On Mt. Pyre I learned to bond with spirits!', defeatLine: 'Strong bonds indeed!', palette: { hair: '#312E81', outfit: '#EC4899', skin: '#FDBA74' } },
      { id: 'hoenn_e4_3', name: 'Glacia', title: 'Hoenn Elite Four', element: 'Ice', team: [[430, 60], [433, 61], [430, 62]], introLine: 'My ice moves burn hotter than fire!', defeatLine: 'Advance to Drake!', palette: { hair: '#94A3B8', outfit: '#0369A1', skin: '#FED7AA' } },
      { id: 'hoenn_e4_4', name: 'Drake', title: 'Hoenn Elite Four', element: 'Dragon', team: [[398, 61], [402, 62], [441, 63]], introLine: 'Show me your heart’s true courage!', defeatLine: 'Steven Stone awaits beyond these doors.', palette: { hair: '#F8FAFC', outfit: '#0F172A', skin: '#FED7AA' } },
    ],
    champion: {
      id: 'hoenn_champ_steven',
      name: 'Steven Stone',
      title: 'Hoenn League Champion',
      trophyName: 'Hoenn Meteor Trophy',
      trophyDesc: 'Awarded for defeating Steel Champion Steven Stone at Ever Grande City.',
      rewardGold: 18000,
      rewardItem: 'master_capsule',
      team: [[312, 63], [412, 64], [374, 64], [414, 65], [416, 65], [184, 67]],
      introLine: 'Ultimately, I am the strongest Trainer here in Hoenn. Show me what shines inside you!',
      defeatLine: 'Brilliant! Your bond outshines the rarest stones in Hoenn.',
      palette: { hair: '#94A3B8', outfit: '#1E293B', skin: '#FED7AA' },
    },
    legendaries: [
      { id: 'leg_h_regirock', name: 'Regirock', speciesId: 442, level: 60, locationName: 'Desert Ruins', element: 'Rock', rewardGold: 4800, lore: 'Sealed inside Hoenn’s desert monolith since ancient times.' },
      { id: 'leg_h_regice', name: 'Regice', speciesId: 443, level: 60, locationName: 'Island Cave', element: 'Ice', rewardGold: 4800, lore: 'Formed from glacial ice that never melts, even in magma.' },
      { id: 'leg_h_groudon', name: 'Groudon', speciesId: 244, level: 70, locationName: 'Terra Cave', element: 'Ground', rewardGold: 8500, lore: 'Titan of continents asleep beneath Sootopolis caldera.' },
      { id: 'leg_h_kyogre', name: 'Kyogre', speciesId: 245, level: 70, locationName: 'Marine Cave', element: 'Water', rewardGold: 8500, lore: 'Titan of the deep oceans stirring monsoon storms.' },
      { id: 'leg_h_rayquaza', name: 'Rayquaza', speciesId: 185, level: 72, locationName: 'Sky Pillar', element: 'Dragon', rewardGold: 9500, lore: 'Sovereign of the ozone layer who quells land and sea.' },
    ],
  },

  sinnoh: {
    id: 'sinnoh',
    gen: 4,
    name: 'Sinnoh',
    tagline: 'Snowy Peaks, Sacred Lakes & Ancient Ruins',
    identity: 'Crisp alpine snowfields, glacial pine ridges, sapphire lakes, and marble shrines.',
    accentColor: '#6366F1',
    mapCoords: { x: 47, y: 26 },
    hubZoneId: 'sinnoh_hub',
    wildsZoneId: 'sinnoh_wilds',
    leagueZoneId: 'sinnoh_league',
    nextRegionId: 'unova',
    baseLevel: 29,
    layoutStyle: 'sinnoh_alpine',
    starterHint: 'Sinnoh natives dwell around Mt. Coronet, the three lakes, and Snowpoint tundra.',
    transit: {
      mode: 'Ship',
      stationName: 'Canalave Harbor',
      carrierName: 'S.S. Sinnoh',
      officerName: 'Sailor Eldritch',
      departureLine: 'Next port: Canalave Harbor beneath Mt. Coronet in Sinnoh!',
    },
    biomePair: { hub: 'snow', wilds: 'ruins', league: 'league' },
    weather: { hub: 'snow', wilds: 'snow', league: 'sparkles' },
    visuals: {
      sky: 0xc7d2fe, fog: 0xe0e7ff, ground: '#cbd5e1', groundAccent: '#e2e8f0',
      path: '#94a3b8', water: 0x0369a1, grass: 0x60a5fa, wall: 0x334155,
      wallTop: 0xf8fafc, roof: 0x4338ca, buildingWall: 0xf1f5f9, accent: 0x818cf8,
      ambientSky: 0xe0e7ff, ambientGround: 0x475569,
    },
    wildsVisuals: {
      sky: 0x94a3b8, fog: 0xcbd5e1, ground: '#475569', groundAccent: '#64748b',
      path: '#e2e8f0', water: 0x1e40af, grass: 0x38bdf8, wall: 0x1e293b,
      wallTop: 0xc7d2fe, roof: 0x3730a3, buildingWall: 0xe2e8f0, accent: 0xa5b4fc,
      ambientSky: 0xe2e8f0, ambientGround: 0x1e293b,
    },
    leagueVisuals: {
      sky: 0x1e1b4b, fog: 0x312e81, ground: '#1e293b', groundAccent: '#334155',
      path: '#e0e7ff', water: 0x1d4ed8, grass: 0x818cf8, wall: 0x0f172a,
      wallTop: 0xfacc15, roof: 0x4338ca, buildingWall: 0xf8fafc, accent: 0xfacc15,
      ambientSky: 0xc7d2fe, ambientGround: 0x0f172a,
    },
    towns: [
      { name: 'Twinleaf Town', kind: 'Town', note: 'Snow-dusted lakeside hometown.', targetZone: 'hub' },
      { name: 'Sandgem Town', kind: 'Town', note: 'Coastal lab of Prof. Rowan.', targetZone: 'hub' },
      { name: 'Jubilife City', kind: 'City', note: 'Media capital & Pokétch plaza.', targetZone: 'hub' },
      { name: 'Oreburgh City', kind: 'City', note: 'Coal mining valley below Mt. Coronet.', targetZone: 'hub' },
      { name: 'Floaroma Town', kind: 'Town', note: 'Fragrant meadow oasis in the hills.', targetZone: 'hub' },
      { name: 'Eterna City', kind: 'City', note: 'Ancient statue & woodland city.', targetZone: 'hub' },
      { name: 'Hearthome City', kind: 'City', note: 'Contest Hall & Amity Square.', targetZone: 'wilds' },
      { name: 'Solaceon Town', kind: 'Town', note: 'Gateway to the Unown Ruins.', targetZone: 'wilds' },
      { name: 'Veilstone City', kind: 'City', note: 'Meteor crater city of steep cliffs.', targetZone: 'wilds' },
      { name: 'Pastoria City', kind: 'City', note: 'Great Marsh wetland town.', targetZone: 'wilds' },
      { name: 'Canalave City', kind: 'City', note: 'Harbor library town on the canal.', targetZone: 'wilds' },
      { name: 'Snowpoint City', kind: 'City', note: 'Northern blizzard sanctuary & temple.', targetZone: 'wilds' },
      { name: 'Sunyshore City', kind: 'City', note: 'Solar-panel walkway coast city.', targetZone: 'wilds' },
      { name: 'Pokémon League (Sinnoh)', kind: 'League', note: 'Summit domain of Champion Cynthia.', targetZone: 'league' },
    ],
    gyms: [
      { id: 'sinnoh_gym_1', name: 'Roark', title: 'Oreburgh Gym Leader', town: 'Oreburgh City', element: 'Rock', badgeId: 's_coal', badgeName: 'Coal Badge', puzzleHint: 'Step through the mining shaft girders.', levelBase: 40, team: [[462, 0], [464, 2]], introLine: 'Check out the strength of fossil Pokémon!', defeatLine: 'Solid as bedrock! Take the Coal Badge.', palette: { hair: '#451A03', outfit: '#DC2626', skin: '#FED7AA' } },
      { id: 'sinnoh_gym_2', name: 'Gardenia', title: 'Eterna Gym Leader', town: 'Eterna City', element: 'Grass', badgeId: 's_forest', badgeName: 'Forest Badge', puzzleHint: 'Spot the hidden Trainers inside the grove.', levelBase: 43, team: [[188, 0], [460, 2]], introLine: 'My Grass Pokémon love sunny northern air!', defeatLine: 'Awesome! Here is the Forest Badge.', palette: { hair: '#15803D', outfit: '#84CC16', skin: '#FED7AA' } },
      { id: 'sinnoh_gym_3', name: 'Maylene', title: 'Veilstone Gym Leader', town: 'Veilstone City', element: 'Fighting', badgeId: 's_cobble', badgeName: 'Cobble Badge', puzzleHint: 'Slide the heavy dojo mats aside.', levelBase: 46, team: [[502, 0], [196, 2]], introLine: 'I’ll fight barefoot and full force!', defeatLine: 'Incredible strike! Take the Cobble Badge.', palette: { hair: '#EC4899', outfit: '#F472B6', skin: '#FED7AA' } },
      { id: 'sinnoh_gym_4', name: 'Crasher Wake', title: 'Pastoria Gym Leader', town: 'Pastoria City', element: 'Water', badgeId: 's_fen', badgeName: 'Fen Badge', puzzleHint: 'Lower the floodgate water levels.', levelBase: 49, team: [[130, 0], [472, 2]], introLine: 'BOOM! Ride the tidal slam!', defeatLine: 'Hah! Great bout—take the Fen Badge!', palette: { hair: '#0284C7', outfit: '#1E3A8A', skin: '#FED7AA' } },
      { id: 'sinnoh_gym_5', name: 'Fantina', title: 'Hearthome Gym Leader', town: 'Hearthome City', element: 'Ghost', badgeId: 's_relic', badgeName: 'Relic Badge', puzzleHint: 'Match the glowing floor emblems.', levelBase: 52, team: [[482, 0], [495, 2]], introLine: 'Bonjour! Dance with my splendid spirits!', defeatLine: 'Magnifique! The Relic Badge is yours.', palette: { hair: '#9333EA', outfit: '#6D28D9', skin: '#FED7AA' } },
      { id: 'sinnoh_gym_6', name: 'Byron', title: 'Canalave Gym Leader', town: 'Canalave City', element: 'Steel', badgeId: 's_mine', badgeName: 'Mine Badge', puzzleHint: 'Ride the steel elevator platforms.', levelBase: 55, team: [[490, 0], [464, 1], [194, 2]], introLine: 'I love Defense! Break through if you can!', defeatLine: 'You hammered right through! Take the Mine Badge.', palette: { hair: '#475569', outfit: '#1E293B', skin: '#FED7AA' } },
      { id: 'sinnoh_gym_7', name: 'Candice', title: 'Snowpoint Gym Leader', town: 'Snowpoint City', element: 'Ice', badgeId: 's_icicle', badgeName: 'Icicle Badge', puzzleHint: 'Crack the snowballs down the slope.', levelBase: 58, team: [[508, 0], [509, 1], [526, 2]], introLine: 'Focus is what keeps us warm in Snowpoint!', defeatLine: 'Wow, you melted right through! Icicle Badge!', palette: { hair: '#1E3A8A', outfit: '#F8FAFC', skin: '#FED7AA' } },
      { id: 'sinnoh_gym_8', name: 'Volkner', title: 'Sunyshore Gym Leader', town: 'Sunyshore City', element: 'Electric', badgeId: 's_beacon', badgeName: 'Beacon Badge', puzzleHint: 'Rotate the giant gear walkways.', levelBase: 61, team: [[458, 0], [527, 1], [514, 2]], introLine: 'Finally, a Trainer worthy of firing me up!', defeatLine: 'That spark lit up the whole city!', palette: { hair: '#EAB308', outfit: '#0284C7', skin: '#FED7AA' } },
    ],
    eliteFour: [
      { id: 'sinnoh_e4_1', name: 'Aaron', title: 'Sinnoh Elite Four', element: 'Bug', team: [[469, 62], [500, 63], [164, 64]], introLine: 'Bug Pokémon are elegant and fierce!', defeatLine: 'What a thrilling battle!', palette: { hair: '#16A34A', outfit: '#14532D', skin: '#FED7AA' } },
      { id: 'sinnoh_e4_2', name: 'Bertha', title: 'Sinnoh Elite Four', element: 'Ground', team: [[498, 63], [317, 64], [112, 65]], introLine: 'Show me if you stand steady against sandstorms!', defeatLine: 'You stood firm! Move onward.', palette: { hair: '#94A3B8', outfit: '#78350F', skin: '#FED7AA' } },
      { id: 'sinnoh_e4_3', name: 'Flint', title: 'Sinnoh Elite Four', element: 'Fire', team: [[191, 64], [515, 65], [314, 65]], introLine: 'Feel the blazing spirit of Sunyshore!', defeatLine: 'Man, you burned hotter than me!', palette: { hair: '#DC2626', outfit: '#111827', skin: '#FED7AA' } },
      { id: 'sinnoh_e4_4', name: 'Lucian', title: 'Sinnoh Elite Four', element: 'Psychic', team: [[490, 65], [65, 66], [475, 66]], introLine: 'Strategy wins before the first move lands.', defeatLine: 'Cynthia awaits inside the grand chamber.', palette: { hair: '#7C3AED', outfit: '#4338CA', skin: '#FED7AA' } },
    ],
    champion: {
      id: 'sinnoh_champ_cynthia',
      name: 'Cynthia',
      title: 'Sinnoh League Champion',
      trophyName: 'Coronet Mythos Trophy',
      trophyDesc: 'Awarded for defeating Sinnoh Champion Cynthia in the Hall of Fame.',
      rewardGold: 22000,
      rewardItem: 'master_capsule',
      team: [[495, 65], [460, 66], [516, 66], [196, 67], [418, 68], [199, 70]],
      introLine: 'I have been waiting for you. Together, let us make this a battle Sinnoh remembers!',
      defeatLine: 'That was extraordinary! Your Pokémon truly believe in you.',
      palette: { hair: '#FACC15', outfit: '#0F172A', skin: '#FED7AA' },
    },
    legendaries: [
      { id: 'leg_s_dialga', name: 'Dialga', speciesId: 200, level: 72, locationName: 'Spear Pillar', element: 'Steel', rewardGold: 9500, lore: 'Master of time atop Mt. Coronet’s celestial altar.' },
      { id: 'leg_s_palkia', name: 'Palkia', speciesId: 201, level: 72, locationName: 'Spear Pillar', element: 'Water', rewardGold: 9500, lore: 'Master of spatial dimensions echoing through the summit.' },
      { id: 'leg_s_giratina', name: 'Giratina', speciesId: 202, level: 74, locationName: 'Distortion Spire', element: 'Ghost', rewardGold: 10000, lore: 'Banished shadow sovereign dwelling past the Turnback Gate.' },
      { id: 'leg_s_arceus', name: 'Arceus', speciesId: 248, level: 78, locationName: 'Hall of Origin', element: 'Normal', rewardGold: 14000, lore: 'The Alpha legend said to have shaped the entire cosmos.' },
    ],
  },

  unova: {
    id: 'unova',
    gen: 5,
    name: 'Unova',
    tagline: 'Skyscraper Cities, Bridges & Dragonspiral',
    identity: 'Grand urban avenues, illuminated steel suspension bridges, and dramatic twilight skylines.',
    accentColor: '#3B82F6',
    mapCoords: { x: 64, y: 36 },
    hubZoneId: 'unova_hub',
    wildsZoneId: 'unova_wilds',
    leagueZoneId: 'unova_league',
    nextRegionId: 'kalos',
    baseLevel: 39,
    layoutStyle: 'unova_metropolis',
    starterHint: 'Unova species thrive across Castelia plaza, Desert Resort, and Dragonspiral woods.',
    transit: {
      mode: 'Airport',
      stationName: 'Mistralton International',
      carrierName: 'Skyla Air',
      officerName: 'Pilot Skyla',
      departureLine: 'Cleared for takeoff! Direct flight to Mistralton Airport in Unova!',
    },
    biomePair: { hub: 'city', wilds: 'desert', league: 'league' },
    weather: { hub: 'sparks', wilds: 'sand', league: 'sparkles' },
    visuals: {
      sky: 0x0f172a, fog: 0x1e293b, ground: '#334155', groundAccent: '#475569',
      path: '#cbd5e1', water: 0x0284c7, grass: 0x38bdf8, wall: 0x0f172a,
      wallTop: 0x60a5fa, roof: 0x1d4ed8, buildingWall: 0xe2e8f0, accent: 0xfacc15,
      ambientSky: 0x93c5fd, ambientGround: 0x0f172a,
    },
    wildsVisuals: {
      sky: 0x38bdf8, fog: 0x94a3b8, ground: '#475569', groundAccent: '#b45309',
      path: '#e2e8f0', water: 0x0369a1, grass: 0x22c55e, wall: 0x1e293b,
      wallTop: 0x38bdf8, roof: 0x0369a1, buildingWall: 0xf1f5f9, accent: 0x60a5fa,
      ambientSky: 0xbae6fd, ambientGround: 0x1e293b,
    },
    leagueVisuals: {
      sky: 0x172554, fog: 0x1e3a8a, ground: '#1e293b', groundAccent: '#475569',
      path: '#fde68a', water: 0x2563eb, grass: 0x60a5fa, wall: 0x0f172a,
      wallTop: 0xf59e0b, roof: 0x1e40af, buildingWall: 0xf8fafc, accent: 0xfacc15,
      ambientSky: 0xfef08a, ambientGround: 0x0f172a,
    },
    towns: [
      { name: 'Nuvema Town', kind: 'Town', note: 'Coastal hometown of Prof. Juniper.', targetZone: 'hub' },
      { name: 'Accumula Town', kind: 'Town', note: 'Terraced lookout town above Route 1.', targetZone: 'hub' },
      { name: 'Striaton City', kind: 'City', note: 'Garden restaurant & triple Gym.', targetZone: 'hub' },
      { name: 'Nacrene City', kind: 'City', note: 'Converted brick museum town.', targetZone: 'hub' },
      { name: 'Castelia City', kind: 'City', note: 'Towering metropolis of Skyarrow Bridge.', targetZone: 'hub' },
      { name: 'Nimbasa City', kind: 'City', note: 'Bright lights, Ferris wheel & stadiums.', targetZone: 'hub' },
      { name: 'Driftveil City', kind: 'City', note: 'Bustling market port & drawbridge.', targetZone: 'wilds' },
      { name: 'Mistralton City', kind: 'City', note: 'Runway town & Unova’s cargo airport.', targetZone: 'wilds' },
      { name: 'Opelucid City', kind: 'City', note: 'Grand city of dragon legends.', targetZone: 'wilds' },
      { name: 'Icirrus City', kind: 'City', note: 'Mist-shrouded moor beside Dragonspiral.', targetZone: 'wilds' },
      { name: 'Lacunosa Town', kind: 'Town', note: 'Walled frontier town near Giant Chasm.', targetZone: 'wilds' },
      { name: 'Black City / White Forest', kind: 'Landmark', note: 'Twin dynamic plazas of trade & nature.', targetZone: 'wilds' },
      { name: 'Pokémon League (Unova)', kind: 'League', note: 'Monumental castle of Champion Alder.', targetZone: 'league' },
    ],
    gyms: [
      { id: 'unova_gym_1', name: 'Cilan', title: 'Striaton Gym Leader', town: 'Striaton City', element: 'Grass', badgeId: 'u_trio', badgeName: 'Trio Badge', puzzleHint: 'Match the serving table banners.', levelBase: 44, team: [[547, 0], [584, 2]], introLine: 'It is evaluation time for your Pokémon!', defeatLine: 'A five-star performance! Trio Badge!', palette: { hair: '#22C55E', outfit: '#1E293B', skin: '#FED7AA' } },
      { id: 'unova_gym_2', name: 'Lenora', title: 'Nacrene Gym Leader', town: 'Nacrene City', element: 'Normal', badgeId: 'u_basic', badgeName: 'Basic Badge', puzzleHint: 'Study the museum archive shelves.', levelBase: 47, team: [[543, 0], [606, 2]], introLine: 'Let’s test the fundamentals of battle!', defeatLine: 'Classic brilliance! Take the Basic Badge.', palette: { hair: '#451A03', outfit: '#F59E0B', skin: '#C2815A' } },
      { id: 'unova_gym_3', name: 'Burgh', title: 'Castelia Gym Leader', town: 'Castelia City', element: 'Bug', badgeId: 'u_insect', badgeName: 'Insect Badge', puzzleHint: 'Push past the honey-glazed silk gates.', levelBase: 50, team: [[580, 0], [622, 2]], introLine: 'Your team inspires my next masterpiece!', defeatLine: 'Artistic! The Insect Badge is yours.', palette: { hair: '#B45309', outfit: '#15803D', skin: '#FED7AA' } },
      { id: 'unova_gym_4', name: 'Elesa', title: 'Nimbasa Gym Leader', town: 'Nimbasa City', element: 'Electric', badgeId: 'u_bolt', badgeName: 'Bolt Badge', puzzleHint: 'Cross the illuminated coaster runway.', levelBase: 53, team: [[558, 0], [629, 2]], introLine: 'Ready to shine in the spotlight?', defeatLine: 'Dazzling victory! Take the Bolt Badge.', palette: { hair: '#0F172A', outfit: '#FACC15', skin: '#FED7AA' } },
      { id: 'unova_gym_5', name: 'Clay', title: 'Driftveil Gym Leader', town: 'Driftveil City', element: 'Ground', badgeId: 'u_quake', badgeName: 'Quake Badge', puzzleHint: 'Descend the timber mine lifts.', levelBase: 56, team: [[588, 0], [565, 2]], introLine: 'My quarry crews don’t back down easy!', defeatLine: 'Fair n’ square! Take the Quake Badge.', palette: { hair: '#78350F', outfit: '#92400E', skin: '#FED7AA' } },
      { id: 'unova_gym_6', name: 'Skyla', title: 'Mistralton Gym Leader', town: 'Mistralton City', element: 'Flying', badgeId: 'u_jet', badgeName: 'Jet Badge', puzzleHint: 'Follow the runway tailwind markers.', levelBase: 58, team: [[556, 0], [614, 1], [659, 2]], introLine: 'I’ll blow your team right off the runway!', defeatLine: 'Cleared for glory! Jet Badge earned.', palette: { hair: '#DC2626', outfit: '#0284C7', skin: '#FED7AA' } },
      { id: 'unova_gym_7', name: 'Brycen', title: 'Icirrus Gym Leader', town: 'Icirrus City', element: 'Ice', badgeId: 'u_freeze', badgeName: 'Freeze Badge', puzzleHint: 'Carve the right slide lane through ice.', levelBase: 60, team: [[617, 0], [645, 2]], introLine: 'Cold discipline yields sharp victories.', defeatLine: 'Remarkable technique. Freeze Badge.', palette: { hair: '#38BDF8', outfit: '#1E293B', skin: '#FED7AA' } },
      { id: 'unova_gym_8', name: 'Iris', title: 'Opelucid Gym Leader', town: 'Opelucid City', element: 'Dragon', badgeId: 'u_legend', badgeName: 'Legend Badge', puzzleHint: 'Walk the twin dragon spires.', levelBase: 62, team: [[652, 0], [215, 2]], introLine: 'Our hearts beat in sync with dragons!', defeatLine: 'Yay! You’re ready for Unova’s League!', palette: { hair: '#4C1D95', outfit: '#EC4899', skin: '#C2815A' } },
    ],
    eliteFour: [
      { id: 'unova_e4_1', name: 'Shauntal', title: 'Unova Elite Four', element: 'Ghost', team: [[598, 64], [626, 65], [642, 66]], introLine: 'You’ll make the hero of my next novel!', defeatLine: 'What an unforgettable chapter!', palette: { hair: '#6D28D9', outfit: '#312E81', skin: '#FED7AA' } },
      { id: 'unova_e4_2', name: 'Marshal', title: 'Unova Elite Four', element: 'Fighting', team: [[569, 65], [651, 66], [656, 66]], introLine: 'No holding back against Alder’s challenger!', defeatLine: 'A clean, mighty finish!', palette: { hair: '#0F172A', outfit: '#B91C1C', skin: '#9A6340' } },
      { id: 'unova_e4_3', name: 'Grimsley', title: 'Unova Elite Four', element: 'Dark', team: [[545, 65], [588, 66], [656, 67]], introLine: 'The coin is tossed—show me your odds.', defeatLine: 'You played the winning hand.', palette: { hair: '#0F172A', outfit: '#4C1D95', skin: '#FED7AA' } },
      { id: 'unova_e4_4', name: 'Caitlin', title: 'Unova Elite Four', element: 'Psychic', team: [[553, 66], [609, 66], [612, 67]], introLine: 'My mind is finally awake for you.', defeatLine: 'Alder awaits inside the grand courtyard.', palette: { hair: '#FDE047', outfit: '#EC4899', skin: '#FED7AA' } },
    ],
    champion: {
      id: 'unova_champ_alder',
      name: 'Alder',
      title: 'Unova League Champion',
      trophyName: 'Skyarrow Unity Trophy',
      trophyDesc: 'Awarded for defeating Champion Alder at the Unova Pokémon League.',
      rewardGold: 24000,
      rewardItem: 'master_capsule',
      team: [[648, 67], [657, 68], [652, 68], [617, 68], [622, 69], [217, 71]],
      introLine: 'Stand tall, friend! Show me what it means to travel alongside your Pokémon!',
      defeatLine: 'Magnificent! Walk proudly as Champion of Unova!',
      palette: { hair: '#DC2626', outfit: '#7C2D12', skin: '#FED7AA' },
    },
    legendaries: [
      { id: 'leg_u_reshiram', name: 'Reshiram', speciesId: 246, level: 74, locationName: 'Dragonspiral Spire', element: 'Fire', rewardGold: 10000, lore: 'The Vast White Dragon of truth blazing with pure flames.' },
      { id: 'leg_u_zekrom', name: 'Zekrom', speciesId: 247, level: 74, locationName: 'Dragonspiral Spire', element: 'Electric', rewardGold: 10000, lore: 'The Deep Black Dragon of ideals crackling with thunder.' },
      { id: 'leg_u_kyurem', name: 'Kyurem', speciesId: 673, level: 75, locationName: 'Giant Chasm', element: 'Ice', rewardGold: 10500, lore: 'Glacial remnant dormant within Lacunosa’s meteor crater.' },
    ],
  },

  kalos: {
    id: 'kalos',
    gen: 6,
    name: 'Kalos',
    tagline: 'Grand Boulevards, Gardens & Castles',
    identity: 'Ornate limestone boulevards, manicured lavender gardens, royal castle walls, and sunlit plazas.',
    accentColor: '#EC4899',
    mapCoords: { x: 74, y: 54 },
    hubZoneId: 'kalos_hub',
    wildsZoneId: 'kalos_wilds',
    leagueZoneId: 'kalos_league',
    nextRegionId: 'alola',
    baseLevel: 49,
    layoutStyle: 'kalos_boulevard',
    starterHint: 'Kalos species grace Lumiose gardens, Shalour cliffs, and Snowbelle woods.',
    transit: {
      mode: 'Train Station',
      stationName: 'Lumiose Grand Terminal',
      carrierName: 'Lumiose Express',
      officerName: 'Attendant Sophie',
      departureLine: 'All aboard the Lumiose Express arriving at Prism Tower Boulevard, Kalos!',
    },
    biomePair: { hub: 'meadow', wilds: 'forest', league: 'league' },
    weather: { hub: 'sparkles', wilds: 'leaves', league: 'sparkles' },
    visuals: {
      sky: 0xfbcfe8, fog: 0xfce7f3, ground: '#4d9e59', groundAccent: '#ec4899',
      path: '#e7e5e4', water: 0x0284c7, grass: 0x34d399, wall: 0x475569,
      wallTop: 0xf9a8d4, roof: 0x1e40af, buildingWall: 0xfafaf9, accent: 0xec4899,
      ambientSky: 0xfce7f3, ambientGround: 0x3f6212,
    },
    wildsVisuals: {
      sky: 0x93c5fd, fog: 0xdbeafe, ground: '#3f6212', groundAccent: '#a855f7',
      path: '#d6d3d1', water: 0x0ea5e9, grass: 0x10b981, wall: 0x334155,
      wallTop: 0xd8b4fe, roof: 0x6d28d9, buildingWall: 0xf5f5f4, accent: 0xf472b6,
      ambientSky: 0xe0e7ff, ambientGround: 0x1a2e05,
    },
    leagueVisuals: {
      sky: 0x4c1d95, fog: 0x581c87, ground: '#f1f5f9', groundAccent: '#e2e8f0',
      path: '#f5d0fe', water: 0x2563eb, grass: 0xf472b6, wall: 0x1e293b,
      wallTop: 0xfacc15, roof: 0xbe185d, buildingWall: 0xffffff, accent: 0xfacc15,
      ambientSky: 0xfce7f3, ambientGround: 0x312e81,
    },
    towns: [
      { name: 'Vaniville Town', kind: 'Town', note: 'Cobblestone garden village in southern Kalos.', targetZone: 'hub' },
      { name: 'Aquacorde Town', kind: 'Town', note: 'Riverside cafés beside the stone arch.', targetZone: 'hub' },
      { name: 'Santalune City', kind: 'City', note: 'Fountain square & Bug-type conservatory.', targetZone: 'hub' },
      { name: 'Lumiose City', kind: 'City', note: 'Radial capital surrounding Prism Tower.', targetZone: 'hub' },
      { name: 'Camphrier Town', kind: 'Town', note: 'Old chateau town of manicured hedges.', targetZone: 'hub' },
      { name: 'Ambrette Town', kind: 'Town', note: 'Coastal cliff town with Fossil Lab.', targetZone: 'hub' },
      { name: 'Cyllage City', kind: 'City', note: 'Seaside cliff road & Rock-wall Gym.', targetZone: 'hub' },
      { name: 'Geosenge Town', kind: 'Town', note: 'Standing stone ring overlooking the valley.', targetZone: 'wilds' },
      { name: 'Shalour City', kind: 'City', note: 'Home to the Tower of Mastery & Mega lore.', targetZone: 'wilds' },
      { name: 'Coumarine City', kind: 'City', note: 'Monorail town overlooking the bay.', targetZone: 'wilds' },
      { name: 'Laverre City', kind: 'City', note: 'Enchanted autumn village & Fairy Gym.', targetZone: 'wilds' },
      { name: 'Anistar City', kind: 'City', note: 'Crystal Sundial overlooking the night sky.', targetZone: 'wilds' },
      { name: 'Snowbelle City', kind: 'City', note: 'Frozen evergreens beside Pokémon Village.', targetZone: 'wilds' },
      { name: 'Pokémon League (Kalos)', kind: 'League', note: 'Grand Cathedral of Champion Diantha.', targetZone: 'league' },
    ],
    gyms: [
      { id: 'kalos_gym_1', name: 'Viola', title: 'Santalune Gym Leader', town: 'Santalune City', element: 'Bug', badgeId: 'ka_bug', badgeName: 'Bug Badge', puzzleHint: 'Walk the sunlit silk thread rings.', levelBase: 48, team: [[690, 0], [687, 2]], introLine: 'Smile! This battle will be picture-perfect!', defeatLine: 'Fantastic shot! Take the Bug Badge.', palette: { hair: '#EAB308', outfit: '#16A34A', skin: '#FED7AA' } },
      { id: 'kalos_gym_2', name: 'Grant', title: 'Cyllage Gym Leader', town: 'Cyllage City', element: 'Rock', badgeId: 'ka_cliff', badgeName: 'Cliff Badge', puzzleHint: 'Ascend the stone climbing walls.', levelBase: 50, team: [[719, 0], [721, 2]], introLine: 'Aim for the summit with steady steps!', defeatLine: 'You scaled the cliff! Cliff Badge earned.', palette: { hair: '#1E293B', outfit: '#0284C7', skin: '#9A6340' } },
      { id: 'kalos_gym_3', name: 'Korrina', title: 'Shalour Gym Leader', town: 'Shalour City', element: 'Fighting', badgeId: 'ka_rumble', badgeName: 'Rumble Badge', puzzleHint: 'Skate the golden arena oval.', levelBase: 53, team: [[722, 0], [196, 2]], introLine: 'Feel the rhythm of Mega Aura!', defeatLine: 'Whoa! That was dazzling—Rumble Badge!', palette: { hair: '#FACC15', outfit: '#DC2626', skin: '#FED7AA' } },
      { id: 'kalos_gym_4', name: 'Ramos', title: 'Coumarine Gym Leader', town: 'Coumarine City', element: 'Grass', badgeId: 'ka_plant', badgeName: 'Plant Badge', puzzleHint: 'Swing between the greenhouse vines.', levelBase: 55, team: [[697, 0], [729, 2]], introLine: 'A good garden needs patience and care!', defeatLine: 'Well tended! Take the Plant Badge.', palette: { hair: '#CBD5E1', outfit: '#15803D', skin: '#FED7AA' } },
      { id: 'kalos_gym_5', name: 'Clemont', title: 'Lumiose Gym Leader', town: 'Lumiose City', element: 'Electric', badgeId: 'ka_voltage', badgeName: 'Voltage Badge', puzzleHint: 'Answer the Prism Tower circuits.', levelBase: 57, team: [[717, 0], [723, 2]], introLine: 'The future is now—thanks to science!', defeatLine: 'My inventions couldn’t beat your bond!', palette: { hair: '#EAB308', outfit: '#1D4ED8', skin: '#FED7AA' } },
      { id: 'kalos_gym_6', name: 'Valerie', title: 'Laverre Gym Leader', town: 'Laverre City', element: 'Fairy', badgeId: 'ka_fairy', badgeName: 'Fairy Badge', puzzleHint: 'Step through the enchanted manor doors.', levelBase: 59, team: [[695, 0], [221, 2]], introLine: 'Oh, how delightful to share this graceful duel.', defeatLine: 'Take the Fairy Badge with my blessings.', palette: { hair: '#0F172A', outfit: '#EC4899', skin: '#FED7AA' } },
      { id: 'kalos_gym_7', name: 'Olympia', title: 'Anistar Gym Leader', town: 'Anistar City', element: 'Psychic', badgeId: 'ka_psychic', badgeName: 'Psychic Badge', puzzleHint: 'Traverse the starry cosmic walkway.', levelBase: 61, team: [[702, 0], [709, 2]], introLine: 'Starlight reveals the path ahead.', defeatLine: 'Your light outshines the stars.', palette: { hair: '#E2E8F0', outfit: '#4338CA', skin: '#FED7AA' } },
      { id: 'kalos_gym_8', name: 'Wulfric', title: 'Snowbelle Gym Leader', town: 'Snowbelle City', element: 'Ice', badgeId: 'ka_iceberg', badgeName: 'Iceberg Badge', puzzleHint: 'Align the crystalline ice platforms.', levelBase: 63, team: [[733, 0], [721, 2]], introLine: 'Cold air hardens the heart of a Trainer!', defeatLine: 'Heh, warm spirit! Iceberg Badge is yours.', palette: { hair: '#CBD5E1', outfit: '#0E7490', skin: '#FED7AA' } },
    ],
    eliteFour: [
      { id: 'kalos_e4_1', name: 'Malva', title: 'Kalos Elite Four', element: 'Fire', team: [[692, 66], [687, 67], [6, 68]], introLine: 'Welcome to the blazing chamber!', defeatLine: 'Good show! Move right along.', palette: { hair: '#DC2626', outfit: '#111827', skin: '#FED7AA' } },
      { id: 'kalos_e4_2', name: 'Siebold', title: 'Kalos Elite Four', element: 'Water', team: [[715, 67], [711, 67], [130, 68]], introLine: 'Is battle an art? Show me your answer!', defeatLine: 'Truly exquisite cuisine—I mean battle!', palette: { hair: '#EAB308', outfit: '#0369A1', skin: '#FED7AA' } },
      { id: 'kalos_e4_3', name: 'Wikstrom', title: 'Kalos Elite Four', element: 'Steel', team: [[727, 67], [223, 68], [163, 68]], introLine: 'En garde! Knights yield to honor alone!', defeatLine: 'Glorious chivalry! Proceed, champion-to-be!', palette: { hair: '#475569', outfit: '#94A3B8', skin: '#FED7AA' } },
      { id: 'kalos_e4_4', name: 'Drasna', title: 'Kalos Elite Four', element: 'Dragon', team: [[713, 68], [735, 68], [224, 69]], introLine: 'Oh my, how thrilling to face dragons together!', defeatLine: 'Diantha is waiting in the Radiant Chamber!', palette: { hair: '#E2E8F0', outfit: '#7C3AED', skin: '#FED7AA' } },
    ],
    champion: {
      id: 'kalos_champ_diantha',
      name: 'Diantha',
      title: 'Kalos League Champion',
      trophyName: 'Prism Crown Trophy',
      trophyDesc: 'Awarded for defeating Champion Diantha in the Kalos Grand Cathedral.',
      rewardGold: 26000,
      rewardItem: 'master_capsule',
      team: [[722, 69], [719, 70], [721, 70], [731, 70], [224, 71], [181, 73]],
      introLine: 'Let us perform a battle worthy of Kalos’s brightest stage!',
      defeatLine: 'Encore! You shine brighter than Prism Tower itself!',
      palette: { hair: '#451A03', outfit: '#F8FAFC', skin: '#FED7AA' },
    },
    legendaries: [
      { id: 'leg_ka_xerneas', name: 'Xerneas', speciesId: 736, level: 74, locationName: 'Life Sanctuary', element: 'Fairy', rewardGold: 10500, lore: 'Eternal stag radiating life energy through Kalos’s gardens.' },
      { id: 'leg_ka_yveltal', name: 'Yveltal', speciesId: 737, level: 74, locationName: 'Geosenge Hollow', element: 'Dark', rewardGold: 10500, lore: 'Winged sovereign of twilight slumbering beneath stone spires.' },
      { id: 'leg_ka_zygarde', name: 'Zygarde', speciesId: 738, level: 76, locationName: 'Terminus Cave', element: 'Dragon', rewardGold: 11500, lore: 'Guardian of ecological balance deep beneath Kalos.' },
    ],
  },

  alola: {
    id: 'alola',
    gen: 7,
    name: 'Alola',
    tagline: 'Four Tropical Islands, Beaches & Volcanoes',
    identity: 'Golden surf shores, turquoise reef lagoons, volcanic stone trails, and snowy Mount Lanakila.',
    accentColor: '#14B8A6',
    mapCoords: { x: 54, y: 80 },
    hubZoneId: 'alola_hub',
    wildsZoneId: 'alola_wilds',
    leagueZoneId: 'alola_league',
    nextRegionId: 'galar',
    baseLevel: 59,
    layoutStyle: 'alola_islands',
    starterHint: 'Alolan Pokémon and regional forms roam Melemele beaches and Akala volcano paths.',
    transit: {
      mode: 'Ferry',
      stationName: 'Hau’oli Marina',
      carrierName: 'Alola Cruiser',
      officerName: 'Captain Hapu',
      departureLine: 'Aloha! Catching the warm sea breeze straight to Hau’oli Marina, Alola!',
    },
    biomePair: { hub: 'town', wilds: 'desert', league: 'snow' },
    weather: { hub: 'sparkles', wilds: 'embers', league: 'snow' },
    visuals: {
      sky: 0x0ea5e9, fog: 0x7dd3fc, ground: '#eab308', groundAccent: '#22c55e',
      path: '#fef08a', water: 0x06b6d4, grass: 0x10b981, wall: 0x0d9488,
      wallTop: 0x2dd4bf, roof: 0xf97316, buildingWall: 0xfef3c7, accent: 0xfacc15,
      ambientSky: 0xbae6fd, ambientGround: 0x14532d,
    },
    wildsVisuals: {
      sky: 0xf97316, fog: 0xfdba74, ground: '#b45309', groundAccent: '#22c55e',
      path: '#fde68a', water: 0x0891b2, grass: 0x84cc16, wall: 0x7c2d12,
      wallTop: 0xfb923c, roof: 0xea580c, buildingWall: 0xffedd5, accent: 0x2dd4bf,
      ambientSky: 0xffedd5, ambientGround: 0x451a03,
    },
    leagueVisuals: {
      sky: 0x38bdf8, fog: 0xe0f2fe, ground: '#e2e8f0', groundAccent: '#cbd5e1',
      path: '#fef08a', water: 0x0284c7, grass: 0x2dd4bf, wall: 0x1e3a8a,
      wallTop: 0xf8fafc, roof: 0x0d9488, buildingWall: 0xffffff, accent: 0xfacc15,
      ambientSky: 0xe0f2fe, ambientGround: 0x334155,
    },
    towns: [
      { name: 'Melemele Island', kind: 'Island', note: 'Starter island of Tapu Koko & sea breezes.', targetZone: 'hub' },
      { name: 'Hau’oli City', kind: 'City', note: 'Vibrant beachside marina & malasada plaza.', targetZone: 'hub' },
      { name: 'Akala Island', kind: 'Island', note: 'Volcanic central island of lush jungles.', targetZone: 'hub' },
      { name: 'Heahea City', kind: 'City', note: 'Harbor resort & Dimensional Research Lab.', targetZone: 'hub' },
      { name: 'Konikoni City', kind: 'City', note: 'Market alley famous for rare Z-Crystals.', targetZone: 'hub' },
      { name: 'Ula’ula Island', kind: 'Island', note: 'Eastern island crowned by Mount Lanakila.', targetZone: 'wilds' },
      { name: 'Malie City', kind: 'City', note: 'Serene garden town with Johto-style roofs.', targetZone: 'wilds' },
      { name: 'Poni Island', kind: 'Island', note: 'Wild canyon island & Altar of the Sun/Moon.', targetZone: 'wilds' },
      { name: 'Seafolk Village', kind: 'Town', note: 'Floating wooden ship-house village.', targetZone: 'wilds' },
      { name: 'Mount Lanakila', kind: 'League', note: 'Alola’s first Pokémon League summit.', targetZone: 'league' },
    ],
    gyms: [
      { id: 'alola_trial_1', name: 'Ilima', title: 'Verdant Cavern Captain', town: 'Hau’oli City', element: 'Normal', badgeId: 'al_normalium', badgeName: 'Normalium Crystal', puzzleHint: 'Pass the Verdant Trial challenger.', levelBase: 50, team: [[752, 0], [143, 2]], introLine: 'Show me your island challenge spirit!', defeatLine: 'Bravo! You cleared the Normal Trial!', palette: { hair: '#F472B6', outfit: '#F8FAFC', skin: '#FED7AA' } },
      { id: 'alola_trial_2', name: 'Lana', title: 'Brooklet Hill Captain', town: 'Heahea City', element: 'Water', badgeId: 'al_waterium', badgeName: 'Waterium Crystal', puzzleHint: 'Follow the rippling brook stepping stones.', levelBase: 52, team: [[768, 0], [762, 2]], introLine: 'Something big is splashing ahead!', defeatLine: 'Oh! My Wishiwashi waves goodbye!', palette: { hair: '#0EA5E9', outfit: '#0284C7', skin: '#FED7AA' } },
      { id: 'alola_trial_3', name: 'Kiawe', title: 'Wela Volcano Captain', town: 'Akala Island', element: 'Fire', badgeId: 'al_firium', badgeName: 'Firium Crystal', puzzleHint: 'Dance beside the volcanic torches.', levelBase: 54, team: [[774, 0], [744, 2]], introLine: 'Witness the blazing dance of Wela!', defeatLine: 'Blazing victory! Firium Crystal earned.', palette: { hair: '#0F172A', outfit: '#DC2626', skin: '#9A6340' } },
      { id: 'alola_trial_4', name: 'Mallow', title: 'Lush Jungle Captain', town: 'Konikoni City', element: 'Grass', badgeId: 'al_grassium', badgeName: 'Grassium Crystal', puzzleHint: 'Gather the jungle’s bright aroma.', levelBase: 56, team: [[779, 0], [770, 2]], introLine: 'Taste the zest of Alola’s jungle!', defeatLine: 'Super tasty battle! Grassium Crystal!', palette: { hair: '#22C55E', outfit: '#F472B6', skin: '#FED7AA' } },
      { id: 'alola_trial_5', name: 'Sophocles', title: 'Mount Hokulani Captain', town: 'Malie City', element: 'Electric', badgeId: 'al_electrium', badgeName: 'Electrium Crystal', puzzleHint: 'Activate the observatory star dial.', levelBase: 58, team: [[755, 0], [793, 2]], introLine: 'My festival circuit is powered up!', defeatLine: 'Bzzzt! Awesome power!', palette: { hair: '#F97316', outfit: '#FACC15', skin: '#FED7AA' } },
      { id: 'alola_trial_6', name: 'Acerola', title: 'Thrifty Megamart Captain', town: 'Ula’ula Island', element: 'Ghost', badgeId: 'al_ghostium', badgeName: 'Ghostium Crystal', puzzleHint: 'Snap past the wandering spirits.', levelBase: 60, team: [[228, 0], [786, 2]], introLine: 'Boo! Let’s play with my spooky friends!', defeatLine: 'Yay, that was super fun!', palette: { hair: '#7C3AED', outfit: '#F472B6', skin: '#FED7AA' } },
      { id: 'alola_trial_7', name: 'Mina', title: 'Seafolk Trial Captain', town: 'Seafolk Village', element: 'Fairy', badgeId: 'al_fairium', badgeName: 'Fairium Crystal', puzzleHint: 'Collect the rainbow petal clues.', levelBase: 62, team: [[760, 0], [780, 2]], introLine: 'What color should I paint your team?', defeatLine: 'Brilliant hues! Fairium Crystal is yours.', palette: { hair: '#FACC15', outfit: '#EC4899', skin: '#FED7AA' } },
      { id: 'alola_trial_8', name: 'Kommo-o Totem', title: 'Poni Canyon Grand Trial', town: 'Poni Island', element: 'Dragon', badgeId: 'al_dragonium', badgeName: 'Dragonium Crystal', puzzleHint: 'Ring the golden scales on Poni Canyon.', levelBase: 64, team: [[799, 0], [795, 2]], introLine: 'The guardian scales echo across Poni Canyon!', defeatLine: 'All eight Island Trials complete!', palette: { hair: '#CA8A04', outfit: '#15803D', skin: '#FED7AA' } },
    ],
    eliteFour: [
      { id: 'alola_e4_1', name: 'Hala', title: 'Melemele Kahuna (E4)', element: 'Fighting', team: [[757, 66], [782, 67], [143, 68]], introLine: 'Alola’s island spirit stands tall!', defeatLine: 'Strong arms, stronger heart!', palette: { hair: '#94A3B8', outfit: '#FACC15', skin: '#9A6340' } },
      { id: 'alola_e4_2', name: 'Olivia', title: 'Akala Kahuna (E4)', element: 'Rock', team: [[229, 67], [790, 67], [711, 68]], introLine: 'Show me your sparkle, challenger!', defeatLine: 'Oh, you rocked the summit!', palette: { hair: '#1E293B', outfit: '#EC4899', skin: '#9A6340' } },
      { id: 'alola_e4_3', name: 'Acerola', title: 'Ula’ula Elite Four', element: 'Ghost', team: [[796, 67], [786, 68], [228, 69]], introLine: 'Even up on snowy Lanakila, we shine!', defeatLine: 'Next up is Kahili!', palette: { hair: '#7C3AED', outfit: '#F472B6', skin: '#FED7AA' } },
      { id: 'alola_e4_4', name: 'Kahili', title: 'Alola Elite Four', element: 'Flying', team: [[750, 68], [758, 68], [227, 69]], introLine: 'My golf swing never misses—watch out!', defeatLine: 'Claim your destiny as Alola’s first Champion!', palette: { hair: '#0284C7', outfit: '#F8FAFC', skin: '#FED7AA' } },
    ],
    champion: {
      id: 'alola_champ_title',
      name: 'Prof. Kukui (Title Defense)',
      title: 'Claim Alola Champion Seat',
      trophyName: 'Alola Sun & Moon Trophy',
      trophyDesc: 'Awarded for completing the Island Challenge and becoming Alola’s own Champion!',
      rewardGold: 28000,
      rewardItem: 'master_capsule',
      team: [[229, 70], [38, 70], [744, 71], [143, 71], [747, 72], [227, 73]],
      introLine: 'Yeah! Win this match and YOU officially become the very first Champion of Alola!',
      defeatLine: 'Woo! The seat belongs to YOU now, Champion of Alola!',
      palette: { hair: '#0F172A', outfit: '#F8FAFC', skin: '#C2815A' },
      isAlolaTitleDefense: true,
    },
    legendaries: [
      { id: 'leg_al_solgaleo', name: 'Solgaleo', speciesId: 806, level: 74, locationName: 'Altar of the Sunne', element: 'Steel', rewardGold: 11000, lore: 'The emissary of daylight blazing across Poni Island.' },
      { id: 'leg_al_lunala', name: 'Lunala', speciesId: 807, level: 74, locationName: 'Altar of the Moone', element: 'Ghost', rewardGold: 11000, lore: 'The emissary of moonbeams gliding over starry lagoons.' },
      { id: 'leg_al_necrozma', name: 'Necrozma', speciesId: 815, level: 76, locationName: 'Mount Lanakila Crater', element: 'Psychic', rewardGold: 12000, lore: 'Prismatic entity drawn to the blinding light of Alola.' },
    ],
  },

  galar: {
    id: 'galar',
    gen: 8,
    name: 'Galar',
    tagline: 'Countryside, Castles & Giant Stadiums',
    identity: 'Rolling British highlands, misty glowing fairy woods, medieval stone ramparts, and Wyndon Stadium.',
    accentColor: '#E11D48',
    mapCoords: { x: 82, y: 26 },
    hubZoneId: 'galar_hub',
    wildsZoneId: 'galar_wilds',
    leagueZoneId: 'galar_league',
    nextRegionId: 'paldea',
    baseLevel: 71,
    layoutStyle: 'galar_stadium',
    starterHint: 'Galar Pokémon roam the Wild Area rolling hills, Ballonlea woods, and Circhester snow.',
    transit: {
      mode: 'Train Station',
      stationName: 'Wyndon Grand Rail',
      carrierName: 'Galar Express',
      officerName: 'Rail Guard Arthur',
      departureLine: 'Steam rising—departing now for Motostoke & Wyndon Stadium, Galar!',
    },
    biomePair: { hub: 'meadow', wilds: 'forest', league: 'league' },
    weather: { hub: 'rain', wilds: 'sparkles', league: 'sparks' },
    visuals: {
      sky: 0x94a3b8, fog: 0xcbd5e1, ground: '#3f7c3c', groundAccent: '#65a30d',
      path: '#a8a29e', water: 0x0369a1, grass: 0x16a34a, wall: 0x44403c,
      wallTop: 0xe11d48, roof: 0x991b1b, buildingWall: 0xe7e5e4, accent: 0xfacc15,
      ambientSky: 0xe2e8f0, ambientGround: 0x1e293b,
    },
    wildsVisuals: {
      sky: 0x581c87, fog: 0x6b21a8, ground: '#14532d', groundAccent: '#9333ea',
      path: '#cbd5e1', water: 0x0e7490, grass: 0x2dd4bf, wall: 0x1e293b,
      wallTop: 0xf472b6, roof: 0x7e22ce, buildingWall: 0xf1f5f9, accent: 0xe11d48,
      ambientSky: 0xf5d0fe, ambientGround: 0x1e1b4b,
    },
    leagueVisuals: {
      sky: 0x0f172a, fog: 0x4c0519, ground: '#15803d', groundAccent: '#166534',
      path: '#f8fafc', water: 0x1d4ed8, grass: 0x22c55e, wall: 0x1e293b,
      wallTop: 0xfacc15, roof: 0xe11d48, buildingWall: 0xffffff, accent: 0xfacc15,
      ambientSky: 0xfecdd3, ambientGround: 0x0f172a,
    },
    towns: [
      { name: 'Postwick', kind: 'Town', note: 'Pastoral sheep-farming hamlet.', targetZone: 'hub' },
      { name: 'Wedgehurst', kind: 'Town', note: 'Rail station & Prof. Magnolia’s lab.', targetZone: 'hub' },
      { name: 'Motostoke', kind: 'City', note: 'Brick steamworks hub & Gym opening.', targetZone: 'hub' },
      { name: 'Turffield', kind: 'Town', note: 'Ancient geoglyph hills & Grass Stadium.', targetZone: 'hub' },
      { name: 'Hulbury', kind: 'City', note: 'Misty fishing harbor & Water Stadium.', targetZone: 'hub' },
      { name: 'Hammerlocke', kind: 'City', note: 'Medieval castle city & Energy Vault.', targetZone: 'wilds' },
      { name: 'Stow-on-Side', kind: 'Town', note: 'Canyon cliff ruins & dual stadium.', targetZone: 'wilds' },
      { name: 'Ballonlea', kind: 'Town', note: 'Bioluminescent forest village.', targetZone: 'wilds' },
      { name: 'Circhester', kind: 'City', note: 'Hot-spring alpine city & Hero’s Bath.', targetZone: 'wilds' },
      { name: 'Spikemuth', kind: 'City', note: 'Gritty neon alleyway with no Power Spot.', targetZone: 'wilds' },
      { name: 'Wyndon', kind: 'League', note: 'Colossal Champion Stadium of Leon.', targetZone: 'league' },
    ],
    gyms: [
      { id: 'galar_gym_1', name: 'Milo', title: 'Turffield Gym Leader', town: 'Turffield', element: 'Grass', badgeId: 'g_grass', badgeName: 'Grass Badge', puzzleHint: 'Herd Wooloo past the hillside fence.', levelBase: 54, team: [[843, 0], [854, 2]], introLine: 'Let’s have a rip-roaring match!', defeatLine: 'Whoa, you plowed right through!', palette: { hair: '#CA8A04', outfit: '#16A34A', skin: '#FED7AA' } },
      { id: 'galar_gym_2', name: 'Nessa', title: 'Hulbury Gym Leader', town: 'Hulbury', element: 'Water', badgeId: 'g_water', badgeName: 'Water Badge', puzzleHint: 'Toggle the harbor sluice gates.', levelBase: 56, team: [[860, 0], [847, 2]], introLine: 'I’ll overwhelm you like a raging tide!', defeatLine: 'Brilliant match! Take the Water Badge.', palette: { hair: '#0F172A', outfit: '#0284C7', skin: '#7C4F32' } },
      { id: 'galar_gym_3', name: 'Kabu', title: 'Motostoke Gym Leader', town: 'Motostoke', element: 'Fire', badgeId: 'g_fire', badgeName: 'Fire Badge', puzzleHint: 'Complete the boiler challenge.', levelBase: 58, team: [[852, 0], [863, 2]], introLine: 'I never stop improving—let’s ignite!', defeatLine: 'Magnificent heat! Fire Badge earned.', palette: { hair: '#0F172A', outfit: '#DC2626', skin: '#FED7AA' } },
      { id: 'galar_gym_4', name: 'Bea', title: 'Stow-on-Side Gym Leader', town: 'Stow-on-Side', element: 'Fighting', badgeId: 'g_fighting', badgeName: 'Fighting Badge', puzzleHint: 'Steer past the spinning ruin cups.', levelBase: 60, team: [[882, 0], [865, 2]], introLine: 'Let’s match fists with calm focus.', defeatLine: 'Clean form. The Fighting Badge is yours.', palette: { hair: '#94A3B8', outfit: '#EA580C', skin: '#FED7AA' } },
      { id: 'galar_gym_5', name: 'Opal', title: 'Ballonlea Gym Leader', town: 'Ballonlea', element: 'Fairy', badgeId: 'g_fairy', badgeName: 'Fairy Badge', puzzleHint: 'Pass Opal’s pink quiz spotlight!', levelBase: 62, team: [[881, 0], [870, 2]], introLine: 'PINK! Let’s see how dazzling you truly are!', defeatLine: 'Splendid! Take the Fairy Badge.', palette: { hair: '#E2E8F0', outfit: '#EC4899', skin: '#FED7AA' } },
      { id: 'galar_gym_6', name: 'Gordie', title: 'Circhester Gym Leader', town: 'Circhester', element: 'Rock', badgeId: 'g_rock', badgeName: 'Rock Badge', puzzleHint: 'Find the solid path with the trap detector.', levelBase: 64, team: [[886, 0], [852, 2]], introLine: 'Time to rock the whole stadium!', defeatLine: 'Whoa—huge upset! Rock Badge!', palette: { hair: '#451A03', outfit: '#D97706', skin: '#FED7AA' } },
      { id: 'galar_gym_7', name: 'Piers', title: 'Spikemuth Gym Leader', town: 'Spikemuth', element: 'Dark', badgeId: 'g_dark', badgeName: 'Dark Badge', puzzleHint: 'No Dynamax allowed in Spikemuth alley!', levelBase: 66, team: [[841, 0], [873, 2]], introLine: 'We don’t need flash—just pure talent!', defeatLine: 'Alright, nice encore. Dark Badge.', palette: { hair: '#0F172A', outfit: '#334155', skin: '#FED7AA' } },
      { id: 'galar_gym_8', name: 'Raihan', title: 'Hammerlocke Gym Leader', town: 'Hammerlocke', element: 'Dragon', badgeId: 'g_dragon', badgeName: 'Dragon Badge', puzzleHint: 'Weather shifts inside the Hammerlocke Vault.', levelBase: 68, team: [[857, 0], [896, 2]], introLine: 'Time to shatter the storm and snap a selfie!', defeatLine: 'Epic match! You’re headed to Wyndon!', palette: { hair: '#0F172A', outfit: '#F97316', skin: '#9A6340' } },
    ],
    eliteFour: [
      { id: 'galar_e4_1', name: 'Marnie', title: 'Champion Cup Semis', element: 'Dark', team: [[873, 69], [841, 70], [232, 70]], introLine: 'Spikemuth is cheering for me!', defeatLine: 'Cheering for you too now, champ!', palette: { hair: '#0F172A', outfit: '#EC4899', skin: '#FED7AA' } },
      { id: 'galar_e4_2', name: 'Bede', title: 'Champion Cup Semis', element: 'Fairy', team: [[870, 70], [881, 70], [181, 71]], introLine: 'Observe a truly elite Fairy display!', defeatLine: 'Hmph... acceptable. Go on.', palette: { hair: '#F472B6', outfit: '#EC4899', skin: '#FED7AA' } },
      { id: 'galar_e4_3', name: 'Hop', title: 'Champion Cup Finals', element: 'Normal', team: [[845, 70], [231, 71], [827, 72]], introLine: 'I’ll become the legend alongside you, mate!', defeatLine: 'You’re unbeatable—go beat my brother!', palette: { hair: '#1E293B', outfit: '#2563EB', skin: '#9A6340' } },
      { id: 'galar_e4_4', name: 'Raihan (Rematch)', title: 'Champion Cup Finalist', element: 'Dragon', team: [[857, 71], [892, 71], [896, 72]], introLine: 'One last roar before Leon steps on the pitch!', defeatLine: 'Go give Leon a real champion time!', palette: { hair: '#0F172A', outfit: '#F97316', skin: '#9A6340' } },
    ],
    champion: {
      id: 'galar_champ_leon',
      name: 'Leon',
      title: 'Galar Undefeated Champion',
      trophyName: 'Wyndon Monarch Trophy',
      trophyDesc: 'Awarded for ending Leon’s undefeated streak inside Wyndon Stadium.',
      rewardGold: 30000,
      rewardItem: 'master_capsule',
      team: [[878, 72], [233, 73], [870, 73], [830, 73], [833, 74], [6, 76]],
      introLine: 'It’s Champion Time! Let’s give all of Galar a battle they’ll never forget!',
      defeatLine: 'Brilliant! What a truly unforgettable match! You’re the new Monarch!',
      palette: { hair: '#7E22CE', outfit: '#E11D48', skin: '#9A6340' },
    },
    legendaries: [
      { id: 'leg_g_zacian', name: 'Zacian', speciesId: 899, level: 76, locationName: 'Slumbering Weald', element: 'Fairy', rewardGold: 12000, lore: 'Legendary sword hero emerging from Galar’s ancient mist.' },
      { id: 'leg_g_zamazenta', name: 'Zamazenta', speciesId: 900, level: 76, locationName: 'Slumbering Weald', element: 'Fighting', rewardGold: 12000, lore: 'Legendary shield hero guarding Hammerlocke’s crest.' },
      { id: 'leg_g_eternatus', name: 'Eternatus', speciesId: 901, level: 78, locationName: 'Energy Core Vault', element: 'Poison', rewardGold: 13500, lore: 'Cosmic source of Galar’s Dynamax phenomenon.' },
    ],
  },

  paldea: {
    id: 'paldea',
    gen: 9,
    name: 'Paldea',
    tagline: 'Open-World Mountains, Mesagoza & Area Zero',
    identity: 'Terracotta highlands, sun-drenched plazas, glowing crater rims, and icy Glaseado peaks.',
    accentColor: '#A855F7',
    mapCoords: { x: 86, y: 74 },
    hubZoneId: 'paldea_hub',
    wildsZoneId: 'paldea_wilds',
    leagueZoneId: 'paldea_league',
    baseLevel: 85,
    layoutStyle: 'paldea_crater',
    starterHint: 'Paldea species roam the plains, desert mesas, Glaseado snow, and Area Zero rim.',
    transit: {
      mode: 'Regional Terminal',
      stationName: 'Mesagoza Sky Taxi Port',
      carrierName: 'Squawkabilly Air',
      officerName: 'Director Clavell',
      departureLine: 'Charting a flight over the Great Crater to Mesagoza Plaza, Paldea!',
    },
    biomePair: { hub: 'town', wilds: 'mountain', league: 'league' },
    weather: { hub: 'leaves', wilds: 'sparkles', league: 'sparkles' },
    visuals: {
      sky: 0x38bdf8, fog: 0xfde68a, ground: '#65a30d', groundAccent: '#d97706',
      path: '#e7e5e4', water: 0x0284c7, grass: 0x84cc16, wall: 0x78350f,
      wallTop: 0xf59e0b, roof: 0x7e22ce, buildingWall: 0xfafaf9, accent: 0xa855f7,
      ambientSky: 0xfef3c7, ambientGround: 0x3f6212,
    },
    wildsVisuals: {
      sky: 0x4c1d95, fog: 0x581c87, ground: '#334155', groundAccent: '#6b21a8',
      path: '#cbd5e1', water: 0x0891b2, grass: 0x2dd4bf, wall: 0x1e293b,
      wallTop: 0xc084fc, roof: 0x6b21a8, buildingWall: 0xf5f3ff, accent: 0x38bdf8,
      ambientSky: 0xd8b4fe, ambientGround: 0x0f172a,
    },
    leagueVisuals: {
      sky: 0x1e1b4b, fog: 0x3b0764, ground: '#1e293b', groundAccent: '#334155',
      path: '#f5d0fe', water: 0x38bdf8, grass: 0xa855f7, wall: 0x0f172a,
      wallTop: 0xc084fc, roof: 0x7e22ce, buildingWall: 0xffffff, accent: 0xfacc15,
      ambientSky: 0xe9d5ff, ambientGround: 0x0f172a,
    },
    towns: [
      { name: 'Cabo Poco', kind: 'Town', note: 'Lighthouse cliffs overlooking South Sea.', targetZone: 'hub' },
      { name: 'Los Platos', kind: 'Town', note: 'Starting crossroad beside Poco Path.', targetZone: 'hub' },
      { name: 'Mesagoza', kind: 'City', note: 'Grand academy city above the Great Crater.', targetZone: 'hub' },
      { name: 'Cortondo', kind: 'Town', note: 'Olive-harvest town of sweet arenas.', targetZone: 'hub' },
      { name: 'Artazon', kind: 'Town', note: 'Sculpture garden & Sunflora plaza.', targetZone: 'hub' },
      { name: 'Levincia', kind: 'City', note: 'Illuminated coastal tech hub.', targetZone: 'hub' },
      { name: 'Cascarrafa', kind: 'City', note: 'Tiered waterfall oasis city.', targetZone: 'wilds' },
      { name: 'Porto Marinada', kind: 'Town', note: 'Desert harbor auction market.', targetZone: 'wilds' },
      { name: 'Medali', kind: 'City', note: 'Culinary downtown & Treasure Eatery.', targetZone: 'wilds' },
      { name: 'Montenevera', kind: 'Town', note: 'Alpine concert town above the clouds.', targetZone: 'wilds' },
      { name: 'Alfornada', kind: 'Town', note: 'Psychic cliff mosaic village.', targetZone: 'wilds' },
      { name: 'Glaseado Mountain', kind: 'Landmark', note: 'Snow-capped crown peak of Paldea.', targetZone: 'wilds' },
      { name: 'Area Zero', kind: 'League', note: 'Crystalline abyss & Paldea League summit.', targetZone: 'league' },
    ],
    gyms: [
      { id: 'paldea_gym_1', name: 'Katy', title: 'Cortondo Gym Leader', town: 'Cortondo', element: 'Bug', badgeId: 'p_bug', badgeName: 'Bug Badge', puzzleHint: 'Roll the giant olive into the basket.', levelBase: 58, team: [[923, 0], [925, 2]], introLine: 'Freshly baked victory coming right up!', defeatLine: 'How sweet! Take the Bug Badge.', palette: { hair: '#78350F', outfit: '#EC4899', skin: '#FED7AA' } },
      { id: 'paldea_gym_2', name: 'Brassius', title: 'Artazon Gym Leader', town: 'Artazon', element: 'Grass', badgeId: 'p_grass', badgeName: 'Grass Badge', puzzleHint: 'Gather the Sunflora across Artazon.', levelBase: 60, team: [[935, 0], [956, 2]], introLine: 'Battle is the sharpest sculpture!', defeatLine: 'A true avant-garde triumph!', palette: { hair: '#0F172A', outfit: '#15803D', skin: '#FED7AA' } },
      { id: 'paldea_gym_3', name: 'Iono', title: 'Levincia Gym Leader', town: 'Levincia', element: 'Electric', badgeId: 'p_elec', badgeName: 'Electric Badge', puzzleHint: 'Spot Clavell on stream!', levelBase: 62, team: [[928, 0], [945, 2]], introLine: 'Ello, ello, hola! You’re live!', defeatLine: 'No way! Huge view spike—Electric Badge!', palette: { hair: '#38BDF8', outfit: '#FACC15', skin: '#FED7AA' } },
      { id: 'paldea_gym_4', name: 'Kofu', title: 'Cascarrafa Gym Leader', town: 'Cascarrafa', element: 'Water', badgeId: 'p_water', badgeName: 'Water Badge', puzzleHint: 'Deliver the auction wallet in Marinada.', levelBase: 64, team: [[979, 0], [967, 2]], introLine: 'Here comes the vaulting ocean chef!', defeatLine: 'Freshly served defeat! Water Badge!', palette: { hair: '#0284C7', outfit: '#0369A1', skin: '#FED7AA' } },
      { id: 'paldea_gym_5', name: 'Larry', title: 'Medali Gym Leader', town: 'Medali', element: 'Normal', badgeId: 'p_norm', badgeName: 'Normal Badge', puzzleHint: 'Order the secret Treasure Eatery dish.', levelBase: 66, team: [[921, 0], [985, 2]], introLine: 'Just doing my job. Let’s get started.', defeatLine: 'Good work. Here is the Normal Badge.', palette: { hair: '#475569', outfit: '#1E293B', skin: '#FED7AA' } },
      { id: 'paldea_gym_6', name: 'Ryme', title: 'Montenevera Gym Leader', town: 'Montenevera', element: 'Ghost', badgeId: 'p_ghost', badgeName: 'Ghost Badge', puzzleHint: 'Warm up the snowy crowd with beats.', levelBase: 68, team: [[951, 0], [982, 2]], introLine: 'Turn up the bass on Glaseado peak!', defeatLine: 'You dropped the hardest beat! Ghost Badge!', palette: { hair: '#E2E8F0', outfit: '#6D28D9', skin: '#9A6340' } },
      { id: 'paldea_gym_7', name: 'Tulip', title: 'Alfornada Gym Leader', town: 'Alfornada', element: 'Psychic', badgeId: 'p_psy', badgeName: 'Psychic Badge', puzzleHint: 'Match the emotional pose sequence.', levelBase: 70, team: [[960, 0], [984, 2]], introLine: 'Let’s make this battle look effortless.', defeatLine: 'Absolutely radiant! Psychic Badge.', palette: { hair: '#1E293B', outfit: '#EC4899', skin: '#FED7AA' } },
      { id: 'paldea_gym_8', name: 'Grusha', title: 'Glaseado Gym Leader', town: 'Glaseado Mountain', element: 'Ice', badgeId: 'p_ice', badgeName: 'Ice Badge', puzzleHint: 'Carve the downhill snow course.', levelBase: 72, team: [[978, 0], [1001, 2]], introLine: 'Don’t underestimate sub-zero speed.', defeatLine: 'Guess you earned your spot at Area Zero.', palette: { hair: '#38BDF8', outfit: '#0284C7', skin: '#FED7AA' } },
    ],
    eliteFour: [
      { id: 'paldea_e4_1', name: 'Rika', title: 'Paldea Elite Four', element: 'Ground', team: [[983, 72], [971, 73], [980, 73]], introLine: 'Welcome to the League interview—and fight!', defeatLine: 'You passed with flying colors!', palette: { hair: '#16A34A', outfit: '#1E293B', skin: '#FED7AA' } },
      { id: 'paldea_e4_2', name: 'Poppy', title: 'Paldea Elite Four', element: 'Steel', team: [[240, 73], [969, 73], [986, 74]], introLine: 'Poppy’s super strong Steel pals are ready!', defeatLine: 'Waaah, good job! Go see Larry!', palette: { hair: '#1E293B', outfit: '#64748B', skin: '#FED7AA' } },
      { id: 'paldea_e4_3', name: 'Larry (E4)', title: 'Paldea Elite Four', element: 'Flying', team: [[936, 73], [945, 74], [970, 74]], introLine: 'Overtime again. Let’s take to the skies.', defeatLine: 'Back to my break. Hassel is next.', palette: { hair: '#475569', outfit: '#1E293B', skin: '#FED7AA' } },
      { id: 'paldea_e4_4', name: 'Hassel', title: 'Paldea Elite Four', element: 'Dragon', team: [[970, 74], [981, 74], [1001, 75]], introLine: 'Allow this old teacher one heartfelt duel!', defeatLine: 'Geeta awaits atop the crystalline dais!', palette: { hair: '#94A3B8', outfit: '#7C2D12', skin: '#FED7AA' } },
    ],
    champion: {
      id: 'paldea_champ_geeta',
      name: 'Geeta',
      title: 'Paldea Top Champion',
      trophyName: 'Area Zero Terastal Trophy',
      trophyDesc: 'Awarded for defeating Top Champion Geeta in Paldea’s Pokémon League.',
      rewardGold: 35000,
      rewardItem: 'master_capsule',
      team: [[960, 75], [697, 75], [979, 76], [733, 76], [986, 77], [973, 79]],
      introLine: 'I am wholly incapable of holding back. Show me what makes you a Champion!',
      defeatLine: 'Magnificent! You have proven yourself at the very summit of all nine regions!',
      palette: { hair: '#1E1B4B', outfit: '#312E81', skin: '#FED7AA' },
    },
    legendaries: [
      { id: 'leg_p_koraidon', name: 'Koraidon', speciesId: 242, level: 78, locationName: 'Area Zero Crater', element: 'Fighting', rewardGold: 13000, lore: 'Winged scarlet paradox titan roaring from the primal past.' },
      { id: 'leg_p_miraidon', name: 'Miraidon', speciesId: 243, level: 78, locationName: 'Area Zero Crater', element: 'Electric', rewardGold: 13000, lore: 'Violet iron serpent humming with energy from a distant era.' },
      { id: 'leg_p_chienpao', name: 'Chien-Pao', speciesId: 1005, level: 76, locationName: 'Glaseado Shrine', element: 'Ice', rewardGold: 12000, lore: 'Ancient ruinous saber-tooth sealed beneath Glaseado’s snow.' },
      { id: 'leg_p_chiyu', name: 'Chi-Yu', speciesId: 1007, level: 76, locationName: 'North Province Cave', element: 'Fire', rewardGold: 12000, lore: 'Luminous beads blazing with molten fire beside the falls.' },
    ],
  },
};

export function buildRegionTrainerDefs(region: NineRegionDef): Record<string, TrainerDef> {
  const out: Record<string, TrainerDef> = {};

  region.gyms.forEach((g, idx) => {
    const balancedLevels = getBalancedGymPartyLevels(region.id, idx, g.team.length);
    out[g.id] = {
      id: g.id,
      name: g.name,
      title: `${g.title} · ${g.town}`,
      element: g.element,
      badgeId: g.badgeId,
      badgeName: g.badgeName,
      regionBadgeId: g.badgeId,
      regionBadgeName: g.badgeName,
      regionId: region.id,
      isGymLeader: true,
      isRegionGymLeader: true,
      rewardGold: 900 + idx * 350 + region.gen * 180,
      rewardItems: idx === 7 ? [{ itemId: 'rare_candy', quantity: 2 }, { itemId: 'ultra_capsule', quantity: 3 }] : [{ itemId: 'great_capsule', quantity: 2 }],
      introLine: `${g.introLine} (${g.puzzleHint})`,
      defeatLine: g.defeatLine,
      party: g.team.map(([speciesId], slotIdx) => ({ speciesId, level: balancedLevels[slotIdx] })),
      spritePalette: g.palette,
    };
  });

  region.eliteFour.forEach((e, idx) => {
    const balancedLevels = getBalancedEliteLevels(region.id, idx, e.team.length);
    out[e.id] = {
      id: e.id,
      name: e.name,
      title: e.title,
      element: e.element,
      regionId: region.id,
      isElite: true,
      isRegionElite: true,
      requiresBadgesInRegion: 8,
      rewardGold: 2200 + idx * 400 + region.gen * 300,
      rewardItems: [{ itemId: 'hyper_potion', quantity: 2 }],
      introLine: e.introLine,
      defeatLine: e.defeatLine,
      party: e.team.map(([speciesId], slotIdx) => ({ speciesId, level: balancedLevels[slotIdx] })),
      spritePalette: e.palette,
    };
  });

  const c = region.champion;
  const champLevels = getBalancedChampionLevels(region.id, c.team.length);
  out[c.id] = {
    id: c.id,
    name: c.name,
    title: c.title,
    regionId: region.id,
    isChampion: true,
    isRegionChampion: true,
    requiresBadgesInRegion: 8,
    rewardGold: c.rewardGold,
    rewardItems: [
      { itemId: c.rewardItem, quantity: 1 },
      { itemId: 'rare_candy', quantity: 3 },
    ],
    introLine: c.introLine,
    defeatLine: c.defeatLine,
    party: c.team.map(([speciesId], slotIdx) => ({ speciesId, level: champLevels[slotIdx] })),
    spritePalette: c.palette,
  };

  return out;
}
