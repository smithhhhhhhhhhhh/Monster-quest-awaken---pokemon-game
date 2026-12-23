import { QuestDef, TrainerDef, ZoneDef, ZoneId } from '../types/game';
import { EXTRA_INTERIOR_ZONES, EXTRA_TRAINERS } from './interiorsData';
import { buildAllNineRegions } from './nineRegionsBuilder';

const { zones: NINE_REGION_ZONES, trainers: NINE_REGION_TRAINERS } = buildAllNineRegions();

/**
 * Tile Legend for ASCII Maps (36 cols x 26 rows):
 * '.' = 0  (Ground)
 * '#' = 1  (Tree / Pine / Palm / Ruin Pillar)
 * 'g' = 2  (Tall Grass / Wild Habitat)
 * '~' = 3  (Deep Water / River / Lake / Sea)
 * '=' = 4  (Brown Dirt Path / Forest Trail)
 * 'B' = 5  (Building / Gym / Shrine Wall)
 * 'H' = 6  (Healing Pad / Center)
 * 'f' = 7  (Flowers / Crystals / Decorative Plants)
 * 'b' = 8  (Wooden Bridge / Plaza Deck)
 * 's' = 9  (Sandy Beach / Dunes)
 * 'r' = 10 (Grey Stone Road / Sidewalk / Mountain Path)
 * 'm' = 11 (Rocky Mountain / Steep Cliff Wall)
 * 'w' = 12 (Waterfall / Flowing Rapids)
 * 't' = 13 (Stepping Stones over Water)
 * 'u' = 14 (Bushes / Berry Shrubs / Hedges)
 * 'p' = 15 (Elevated Hilltop / Stone Terrace)
 * 'c' = 16 (Cave Arch / Secret Pass Marker)
 */
function parseMap(rows: string[]): number[][] {
  const charMap: Record<string, number> = {
    '.': 0,
    '#': 1,
    g: 2,
    '~': 3,
    '=': 4,
    B: 5,
    H: 6,
    f: 7,
    b: 8,
    s: 9,
    r: 10,
    m: 11,
    w: 12,
    t: 13,
    u: 14,
    p: 15,
    c: 16,
  };
  return rows.map((row) =>
    row.split('').map((ch) => (ch in charMap ? charMap[ch] : 0))
  );
}

export const TRAINERS: Record<string, TrainerDef> = {
  // RIVAL BATTLES (3 stages)
  rival_1: {
    id: 'rival_1',
    name: 'Rival Kael',
    title: 'Childhood Rival',
    rewardGold: 450,
    rewardItems: [{ itemId: 'capsule_ball', quantity: 5 }],
    introLine: 'Hey! Before you wander into Green Forest, let’s test our new Pokémon in a real battle!',
    defeatLine: 'Whoa, your bond with your partner is already glowing! Take these extra Poké Balls—see you up north!',
    isRival: true,
    spritePalette: { hair: '#EF4444', outfit: '#1E293B', skin: '#FDBA74' },
    party: [
      { speciesId: 16, level: 5 }, // Pidgey
      { speciesId: 4, level: 6 },  // Charmander
    ],
  },
  rival_2: {
    id: 'rival_2',
    name: 'Rival Kael',
    title: 'Rising Challenger',
    rewardGold: 1100,
    rewardItems: [{ itemId: 'great_capsule', quantity: 3 }],
    introLine: 'Electric City is buzzing! Let’s see how many badges you’ve earned since Sunleaf Town!',
    defeatLine: 'Still ahead of me! Keep pushing toward the Crystal and Waterfall regions—I won’t lose next time!',
    isRival: true,
    spritePalette: { hair: '#EF4444', outfit: '#1E293B', skin: '#FDBA74' },
    party: [
      { speciesId: 17, level: 16 },  // Pidgeotto
      { speciesId: 135, level: 17 }, // Jolteon
      { speciesId: 5, level: 18 },   // Charmeleon
    ],
  },
  rival_3: {
    id: 'rival_3',
    name: 'Rival Kael',
    title: 'Apex Rival',
    rewardGold: 2200,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 3 }],
    introLine: 'At the threshold of the Ancient Ruins... Only the strongest trainers earn passage to the League!',
    defeatLine: 'Unbelievable. You really are destined to awaken the Legends. Go claim the Championship!',
    isRival: true,
    spritePalette: { hair: '#EF4444', outfit: '#1E293B', skin: '#FDBA74' },
    party: [
      { speciesId: 18, level: 29 },  // Pidgeot
      { speciesId: 196, level: 30 }, // Lucario
      { speciesId: 6, level: 31 },   // Charizard
      { speciesId: 131, level: 31 }, // Lapras
    ],
  },

  // OPTIONAL MEADOW CHALLENGER
  meadow_ace: {
    id: 'meadow_ace',
    name: 'Ranger Pippa',
    title: 'Meadow Breeder',
    element: 'Fairy',
    rewardGold: 520,
    rewardItems: [{ itemId: 'sitrus_berry', quantity: 2 }],
    introLine: 'The breezes in Pokémon Meadow make our partners sparkle! Care for a friendly meadow spar?',
    defeatLine: 'What harmony between you and your Pokémon! Enjoy exploring the secret berry groves!',
    spritePalette: { hair: '#F472B6', outfit: '#16A34A', skin: '#FED7AA' },
    party: [
      { speciesId: 39, level: 6 },  // Jigglypuff
      { speciesId: 133, level: 7 }, // Eevee
    ],
  },

  // 8 ELEMENTAL GYM LEADERS (+ Emerald City Gym)
  sunleaf_junior: {
    id: 'sunleaf_junior',
    name: 'Sprout Milo',
    title: 'Sunleaf Gym Trainer',
    element: 'Grass',
    rewardGold: 280,
    rewardItems: [{ itemId: 'potion', quantity: 2 }],
    introLine: 'Want to challenge Leader Rowan for your 1st Badge? First get past my sprouting squad!',
    defeatLine: 'Nice battle! Leader Rowan is waiting up on the north dais—good luck!',
    spritePalette: { hair: '#22C55E', outfit: '#166534', skin: '#FED7AA' },
    party: [
      { speciesId: 43, level: 6 }, // Oddish
      { speciesId: 69, level: 7 }, // Bellsprout
    ],
  },
  gym_1: {
    id: 'gym_1',
    name: 'Leader Rowan',
    title: 'Sunleaf Gym Leader · 1st Badge',
    element: 'Grass',
    badgeId: 'badge_canopy',
    badgeName: 'Sunleaf Badge',
    rewardGold: 800,
    rewardItems: [{ itemId: 'potion', quantity: 3 }, { itemId: 'leaf_stone', quantity: 1 }],
    introLine: 'Welcome to Sunleaf Gym! Show me if your team can weather the living roots of our village!',
    defeatLine: 'Magnificent! Like sunlight piercing the leaves, your bond shines bright. Take the Sunleaf Badge—your 1st Gym Badge!',
    isGymLeader: true,
    spritePalette: { hair: '#15803D', outfit: '#166534', skin: '#FED7AA' },
    party: [
      { speciesId: 1, level: 9 },  // Bulbasaur
      { speciesId: 44, level: 10 }, // Gloom
      { speciesId: 2, level: 11 }, // Ivysaur
    ],
  },
  emerald_junior: {
    id: 'emerald_junior',
    name: 'Ace Jade',
    title: 'Emerald Gym Trainer',
    element: 'Grass',
    rewardGold: 480,
    rewardItems: [{ itemId: 'super_potion', quantity: 1 }],
    introLine: 'Emerald City shines brightest inside this arena! Let’s see how polished your battle tactics are!',
    defeatLine: 'Dazzling footwork! Head north to face Leader Vera for the Emerald Badge!',
    spritePalette: { hair: '#10B981', outfit: '#065F46', skin: '#FED7AA' },
    party: [
      { speciesId: 179, level: 10 }, // Ralts
      { speciesId: 152, level: 11 }, // Chikorita
    ],
  },
  emerald_leader: {
    id: 'emerald_leader',
    name: 'Leader Vera',
    title: 'Emerald Gym Leader',
    element: 'Grass',
    badgeId: 'badge_emerald',
    badgeName: 'Emerald Badge',
    rewardGold: 1250,
    rewardItems: [{ itemId: 'great_capsule', quantity: 3 }, { itemId: 'rare_candy', quantity: 1 }],
    introLine: 'Welcome to the Emerald City Gym! My Pokémon gleam like cut gemstones—let’s begin!',
    defeatLine: 'Brilliantly battled! Your resolve shines like a true Emerald. Accept the Emerald Badge!',
    isGymLeader: true,
    spritePalette: { hair: '#34D399', outfit: '#047857', skin: '#FED7AA' },
    party: [
      { speciesId: 234, level: 12 }, // Sprigatito
      { speciesId: 170, level: 13 }, // Treecko
      { speciesId: 181, level: 14 }, // Gardevoir
    ],
  },
  gym_2: {
    id: 'gym_2',
    name: 'Leader Petra',
    title: 'Crystal Gym Leader',
    element: 'Rock',
    badgeId: 'badge_crystal',
    badgeName: 'Prism Badge',
    rewardGold: 1100,
    rewardItems: [{ itemId: 'great_capsule', quantity: 2 }],
    introLine: 'Deep inside Crystal Cave, pressure turns stone into brilliance. Ready to clash against bedrock?',
    defeatLine: 'You shattered my defenses like fine quartz! The Prism Badge is rightfully yours!',
    isGymLeader: true,
    spritePalette: { hair: '#7C3AED', outfit: '#4C1D95', skin: '#FDBA74' },
    party: [
      { speciesId: 74, level: 13 },  // Geodude
      { speciesId: 165, level: 14 }, // Larvitar
      { speciesId: 95, level: 15 },  // Onix
    ],
  },
  gym_3: {
    id: 'gym_3',
    name: 'Leader Voltina',
    title: 'Dynamo Gym Leader',
    element: 'Electric',
    badgeId: 'badge_dynamo',
    badgeName: 'Dynamo Badge',
    rewardGold: 1450,
    rewardItems: [{ itemId: 'super_potion', quantity: 2 }, { itemId: 'thunder_stone', quantity: 1 }],
    introLine: 'Feel the surge of Electric City! My squad moves at full voltage—can you keep pace?',
    defeatLine: 'What a thrilling discharge! You outsparked even our city turbines. Here’s the Dynamo Badge!',
    isGymLeader: true,
    spritePalette: { hair: '#FACC15', outfit: '#0284C7', skin: '#FED7AA' },
    party: [
      { speciesId: 81, level: 17 }, // Magnemite
      { speciesId: 25, level: 18 }, // Pikachu
      { speciesId: 26, level: 19 }, // Raichu
    ],
  },
  gym_4: {
    id: 'gym_4',
    name: 'Leader Marina',
    title: 'Cascade Gym Leader',
    element: 'Water',
    badgeId: 'badge_cascade',
    badgeName: 'Cascade Badge',
    rewardGold: 1800,
    rewardItems: [{ itemId: 'super_potion', quantity: 3 }, { itemId: 'water_stone', quantity: 1 }],
    introLine: 'Listen to the roar of Waterfall Mountains! Strike like a wave or be swept away!',
    defeatLine: 'Graceful and relentless as a mountain river. Accept the Cascade Badge with pride!',
    isGymLeader: true,
    spritePalette: { hair: '#0EA5E9', outfit: '#0369A1', skin: '#FDE68A' },
    party: [
      { speciesId: 120, level: 21 }, // Staryu
      { speciesId: 130, level: 22 }, // Gyarados
      { speciesId: 9, level: 23 },   // Blastoise
    ],
  },
  gym_5: {
    id: 'gym_5',
    name: 'Leader Blaze',
    title: 'Solar Gym Leader',
    element: 'Fire',
    badgeId: 'badge_solar',
    badgeName: 'Solar Badge',
    rewardGold: 2200,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 2 }, { itemId: 'fire_stone', quantity: 1 }],
    introLine: 'Desert Valley tests every trainer’s resolve! Bring your best heat against my blazing squad!',
    defeatLine: 'You burned brighter than the midday sun! Take the Solar Badge!',
    isGymLeader: true,
    spritePalette: { hair: '#F97316', outfit: '#9A3412', skin: '#D97706' },
    party: [
      { speciesId: 38, level: 24 }, // Ninetales
      { speciesId: 59, level: 25 }, // Arcanine
      { speciesId: 6, level: 26 },  // Charizard
    ],
  },
  gym_6: {
    id: 'gym_6',
    name: 'Leader Freya',
    title: 'Glacier Gym Leader',
    element: 'Ice',
    badgeId: 'badge_glacier',
    badgeName: 'Glacier Badge',
    rewardGold: 2600,
    rewardItems: [{ itemId: 'hyper_potion', quantity: 2 }],
    introLine: 'Snow Kingdom’s stillness hides razor frost. Let us see if your spirit stays warm!',
    defeatLine: 'Your courage melted even my ancient glacier wall. Wear the Glacier Badge proudly!',
    isGymLeader: true,
    spritePalette: { hair: '#E0F2FE', outfit: '#0E7490', skin: '#FED7AA' },
    party: [
      { speciesId: 87, level: 27 },  // Dewgong
      { speciesId: 91, level: 28 },  // Cloyster
      { speciesId: 131, level: 29 }, // Lapras
    ],
  },
  gym_7: {
    id: 'gym_7',
    name: 'Leader Zephyr',
    title: 'Sky Spire Gym Leader',
    element: 'Flying',
    badgeId: 'badge_sky',
    badgeName: 'Tempest Badge',
    rewardGold: 3000,
    rewardItems: [{ itemId: 'sun_shard', quantity: 1 }],
    introLine: 'High above the Ancient Ruins, winds whisper to those who listen. Dare to dance with the gale?',
    defeatLine: 'You soared past every gust! The Tempest Badge belongs in your case!',
    isGymLeader: true,
    spritePalette: { hair: '#67E8F9', outfit: '#1E3A8A', skin: '#FDBA74' },
    party: [
      { speciesId: 18, level: 30 },  // Pidgeot
      { speciesId: 142, level: 31 }, // Aerodactyl
      { speciesId: 231, level: 32 }, // Corviknight
    ],
  },
  gym_8: {
    id: 'gym_8',
    name: 'Leader Nyx',
    title: 'Eclipse Gym Leader',
    element: 'Dark',
    badgeId: 'badge_eclipse',
    badgeName: 'Eclipse Badge',
    rewardGold: 3600,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'moon_stone', quantity: 1 }],
    introLine: 'The eighth seal guards the Champion League. Face the stars and shadows of the Eclipse Sanctum!',
    defeatLine: 'All eight badges gleam in your hands! Take this Master Ball and ascend to the Champion League!',
    isGymLeader: true,
    spritePalette: { hair: '#A855F7', outfit: '#1E1B4B', skin: '#E2E8F0' },
    party: [
      { speciesId: 162, level: 33 }, // Umbreon
      { speciesId: 213, level: 34 }, // Zoroark
      { speciesId: 167, level: 35 }, // Tyranitar
    ],
  },

  // ELITE FOUR & GRAND CHAMPION
  elite_1: {
    id: 'elite_1',
    name: 'Elite Solis',
    title: 'Elite Four · Forge Master',
    element: 'Fire',
    rewardGold: 3800,
    introLine: 'First trial of the Champion League! Can your team endure molten earth and solar fire?',
    defeatLine: 'Tempered like fine steel! Proceed to the Frost Sanctum ahead.',
    isElite: true,
    spritePalette: { hair: '#F59E0B', outfit: '#7C2D12', skin: '#FDBA74' },
    party: [
      { speciesId: 157, level: 36 }, // Typhlosion
      { speciesId: 217, level: 37 }, // Volcarona
      { speciesId: 241, level: 37 }, // Ceruledge
    ],
  },
  elite_2: {
    id: 'elite_2',
    name: 'Elite Cryo',
    title: 'Elite Four · Tidal Sage',
    element: 'Ice',
    rewardGold: 4100,
    introLine: 'Second trial! Glacial torrents never hesitate—show me your clarity under pressure!',
    defeatLine: 'Crystal clear and unstoppable. Only two trials remain!',
    isElite: true,
    spritePalette: { hair: '#38BDF8', outfit: '#0C4A6E', skin: '#FED7AA' },
    party: [
      { speciesId: 134, level: 37 }, // Vaporeon
      { speciesId: 194, level: 38 }, // Empoleon
      { speciesId: 144, level: 39 }, // Articuno
    ],
  },
  elite_3: {
    id: 'elite_3',
    name: 'Elite Aero',
    title: 'Elite Four · Storm Sovereign',
    element: 'Electric',
    rewardGold: 4500,
    introLine: 'Third trial! Lightning and cyclone strike as one—brace yourself!',
    defeatLine: 'You rode out the storm itself! Face Oracle Umbra next.',
    isElite: true,
    spritePalette: { hair: '#FDE047', outfit: '#1E293B', skin: '#FDBA74' },
    party: [
      { speciesId: 125, level: 38 }, // Electabuzz
      { speciesId: 232, level: 39 }, // Toxtricity
      { speciesId: 145, level: 40 }, // Zapdos
    ],
  },
  elite_4: {
    id: 'elite_4',
    name: 'Elite Umbra',
    title: 'Elite Four · Starlight Oracle',
    element: 'Ghost',
    rewardGold: 5000,
    introLine: 'Fourth trial before the throne! Shadow reveals the true strength of a trainer’s heart.',
    defeatLine: 'Your light shines unbroken. Grand Champion Aurelia awaits on the Summit Dais!',
    isElite: true,
    spritePalette: { hair: '#C084FC', outfit: '#312E81', skin: '#F1F5F9' },
    party: [
      { speciesId: 94, level: 39 },  // Gengar
      { speciesId: 223, level: 40 }, // Aegislash
      { speciesId: 228, level: 40 }, // Mimikyu
    ],
  },
  champion_aurelia: {
    id: 'champion_aurelia',
    name: 'Champion Aurelia',
    title: 'Grand Pokémon Champion',
    rewardGold: 10000,
    rewardItems: [{ itemId: 'master_capsule', quantity: 2 }],
    introLine: 'At last you stand before the Legends’ Dais! Show me every bond you forged across all ten regions!',
    defeatLine: 'History remembers this moment! You are the new Monster Quest Grand Champion!',
    isChampion: true,
    spritePalette: { hair: '#FACC15', outfit: '#7C3AED', skin: '#FED7AA' },
    party: [
      { speciesId: 181, level: 41 }, // Gardevoir
      { speciesId: 149, level: 42 }, // Dragonite
      { speciesId: 184, level: 42 }, // Metagross
      { speciesId: 199, level: 43 }, // Garchomp
      { speciesId: 150, level: 45 }, // Mewtwo
    ],
  },

  // RIVAL GARY OAK STORY BATTLES
  gary_1: {
    id: 'gary_1',
    name: 'Gary Oak',
    title: 'Pallet Town Prodigy',
    element: 'Normal',
    rewardGold: 750,
    rewardItems: [
      { itemId: 'great_capsule', quantity: 3 },
      { itemId: 'rare_candy', quantity: 1 },
    ],
    introLine: 'Ash! Think you’re already ready to explore the 10 regions? Let’s see what your partner can do!',
    defeatLine: 'Hmph… not bad, Ash! Just don’t fall behind—I’m aiming for the Champion League first!',
    isRival: true,
    spritePalette: { hair: '#78350F', outfit: '#7C3AED', skin: '#FED7AA' },
    party: [
      { speciesId: 133, level: 7, moves: ['quick_attack', 'bite', 'iron_tail', 'tackle'] },
      { speciesId: 7, level: 6 },
    ],
  },
  gary_master: {
    id: 'gary_master',
    name: 'Gary Oak',
    title: 'Grand Research Champion',
    element: 'Water',
    rewardGold: 4500,
    rewardItems: [
      { itemId: 'rare_candy', quantity: 2 },
      { itemId: 'full_restore', quantity: 2 },
    ],
    introLine: 'Long time no see, Ash! My research squad in Electric City is way stronger than before—let’s settle our rivalry!',
    defeatLine: 'Whoa… you really pushed past every limit, Ash! Guess you’re more than ready for the Champion League!',
    isRival: true,
    spritePalette: { hair: '#78350F', outfit: '#1E293B', skin: '#FED7AA' },
    party: [
      { speciesId: 9, level: 34 },   // Blastoise
      { speciesId: 162, level: 33 }, // Umbreon
      { speciesId: 59, level: 34 },  // Arcanine
      { speciesId: 65, level: 34 },  // Alakazam
      { speciesId: 94, level: 34 },  // Gengar
      { speciesId: 149, level: 35 }, // Dragonite
    ],
  },
  ...EXTRA_TRAINERS,
  ...NINE_REGION_TRAINERS,
};

export const QUESTS: QuestDef[] = [
  {
    id: 'q_starter_catch',
    title: 'First Steps of a Legend',
    giverName: 'Prof. Cedar',
    zoneId: 'starter_town',
    description: 'Catch at least 3 different Pokémon species using Poké Balls.',
    type: 'catch_count',
    targetValue: 3,
    rewardGold: 500,
    rewardItems: [{ itemId: 'great_capsule', quantity: 3 }],
  },
  {
    id: 'q_gary_intro',
    title: 'Pallet Town Rivalry',
    giverName: 'Gary Oak',
    zoneId: 'starter_town',
    description: 'Challenge Rival Gary Oak and his Eevee in Sunleaf Town Square.',
    type: 'defeat_trainer',
    targetValue: 'gary_1',
    rewardGold: 600,
    rewardItems: [{ itemId: 'thunder_stone', quantity: 1 }],
  },
  {
    id: 'q_forest_rival',
    title: 'Sunleaf Gym Challenge',
    giverName: 'Prof. Cedar',
    zoneId: 'starter_town',
    description: 'Enter Sunleaf Gym in Sunleaf Town and defeat Leader Rowan for your 1st Badge!',
    type: 'defeat_trainer',
    targetValue: 'gym_1',
    rewardGold: 800,
    rewardItems: [{ itemId: 'super_potion', quantity: 3 }],
  },
  {
    id: 'q_dex_collector',
    title: 'Pokédex Researcher',
    giverName: 'Prof. Cedar',
    zoneId: 'starter_town',
    description: 'Register 15 unique Pokémon species in your Pokédex.',
    type: 'catch_count',
    targetValue: 15,
    rewardGold: 2000,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 4 }],
  },
  {
    id: 'q_eight_badges',
    title: 'Road to the League',
    giverName: 'League Herald',
    zoneId: 'electric_city',
    description: 'Collect all 8 Elemental Gym Badges to unlock the Champion League.',
    type: 'collect_badges',
    targetValue: 8,
    rewardGold: 5000,
    rewardItems: [{ itemId: 'hyper_potion', quantity: 4 }],
  },
  {
    id: 'q_gary_master',
    title: 'Grand Rival Rematch',
    giverName: 'Gary Oak',
    zoneId: 'electric_city',
    description: 'Defeat Grand Research Rival Gary Oak and his elite squad in Voltspark Electric City.',
    type: 'defeat_trainer',
    targetValue: 'gary_master',
    rewardGold: 3500,
    rewardItems: [{ itemId: 'rare_candy', quantity: 2 }],
  },
  {
    id: 'q_champion',
    title: 'Legends Awaken',
    giverName: 'League Herald',
    zoneId: 'champion_league',
    description: 'Defeat Grand Champion Aurelia atop the Champion League Dais.',
    type: 'defeat_trainer',
    targetValue: 'champion_aurelia',
    rewardGold: 10000,
    rewardItems: [{ itemId: 'master_capsule', quantity: 2 }],
  },
  {
    id: 'q_region_johto',
    title: 'Johto Horizon',
    giverName: 'Prof. Elm',
    zoneId: 'johto_hub',
    description: 'Defeat Champion Lance in the Johto Indigo Plateau League.',
    type: 'defeat_trainer',
    targetValue: 'johto_champ_lance',
    rewardGold: 9000,
    rewardItems: [{ itemId: 'rare_candy', quantity: 2 }],
  },
  {
    id: 'q_region_hoenn',
    title: 'Hoenn Sky & Sea',
    giverName: 'Prof. Birch',
    zoneId: 'hoenn_hub',
    description: 'Defeat Champion Steven Stone at Hoenn Ever Grande City.',
    type: 'defeat_trainer',
    targetValue: 'hoenn_champ_steven',
    rewardGold: 10000,
    rewardItems: [{ itemId: 'rare_candy', quantity: 2 }],
  },
  {
    id: 'q_region_sinnoh',
    title: 'Sinnoh Mythos',
    giverName: 'Prof. Rowan',
    zoneId: 'sinnoh_hub',
    description: 'Defeat Champion Cynthia at the Sinnoh Pokémon League.',
    type: 'defeat_trainer',
    targetValue: 'sinnoh_champ_cynthia',
    rewardGold: 11000,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 5 }],
  },
  {
    id: 'q_region_unova',
    title: 'Unova Ideals',
    giverName: 'Prof. Juniper',
    zoneId: 'unova_hub',
    description: 'Defeat Champion Alder at the Unova Pokémon League.',
    type: 'defeat_trainer',
    targetValue: 'unova_champ_alder',
    rewardGold: 11500,
    rewardItems: [{ itemId: 'rare_candy', quantity: 2 }],
  },
  {
    id: 'q_region_kalos',
    title: 'Kalos Radiance',
    giverName: 'Prof. Sycamore',
    zoneId: 'kalos_hub',
    description: 'Defeat Champion Diantha in the Kalos League Hall.',
    type: 'defeat_trainer',
    targetValue: 'kalos_champ_diantha',
    rewardGold: 12000,
    rewardItems: [{ itemId: 'rare_candy', quantity: 3 }],
  },
  {
    id: 'q_region_alola',
    title: 'Alola Sun & Moon',
    giverName: 'Prof. Kukui',
    zoneId: 'alola_hub',
    description: 'Win the Alola Title Defense at Mount Lanakila.',
    type: 'defeat_trainer',
    targetValue: 'alola_champ_title',
    rewardGold: 12500,
    rewardItems: [{ itemId: 'rare_candy', quantity: 3 }],
  },
  {
    id: 'q_region_galar',
    title: 'Galar Champion Cup',
    giverName: 'Prof. Magnolia',
    zoneId: 'galar_hub',
    description: 'Defeat Monarch Leon in the Galar Stadium Finals.',
    type: 'defeat_trainer',
    targetValue: 'galar_champ_leon',
    rewardGold: 13500,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }],
  },
  {
    id: 'q_region_paldea',
    title: 'Paldea Treasure Hunt',
    giverName: 'Director Clavell',
    zoneId: 'paldea_hub',
    description: 'Defeat Top Champion Geeta in Paldea.',
    type: 'defeat_trainer',
    targetValue: 'paldea_champ_geeta',
    rewardGold: 15000,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'rare_candy', quantity: 4 }],
  },
  {
    id: 'q_legend_slayer',
    title: 'Sanctum of Legends',
    giverName: 'Arena Herald',
    zoneId: 'champion_league',
    description: 'Register 40 unique Pokémon species and master every region.',
    type: 'catch_count',
    targetValue: 40,
    rewardGold: 8000,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'life_orb', quantity: 1 }],
  },
  {
    id: 'q_battle_tower',
    title: 'Grand Frontier Ascent',
    giverName: 'Tower Tycoon',
    zoneId: 'champion_league',
    description: 'Register 75 unique Pokémon species to prove World Champion mastery.',
    type: 'catch_count',
    targetValue: 75,
    rewardGold: 15000,
    rewardItems: [{ itemId: 'rare_candy', quantity: 5 }, { itemId: 'master_capsule', quantity: 1 }],
  },
];

// Expanded 36 cols x 26 rows per region
export const ZONES: Record<ZoneId, ZoneDef> = {
  starter_town: {
    id: 'starter_town',
    name: 'Sunleaf Town',
    subtitle: 'Region 1 · Seaside Town & Secret Coastal Trail',
    biome: 'town',
    musicTrack: 'town',
    weather: 'leaves',
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 12,
    mapCoords: { x: 14, y: 82 },
    storyHint: 'Challenge Sunleaf Gym (northwest) for your 1st Badge, head west to Emerald City, or north to Green Forest!',
    tiles: parseMap([
      '################rrrr################',
      '#ffff..BBBB.....rrrr.....BBBB..uuff#',
      '#u.....BBBB.....rrrr.....BBBB....uf#',
      '#......B..B.....rrrr.....B..B......#',
      '#...rrrrrrrrrrrr====rrrrHrrrr......#',
      '#...rr..ff................rr...u...#',
      '#...rr..BBBB......BBBB....rr..gggg.#',
      '#...rr..BBBB......BBBB....rr..gggg.#',
      '#...rr..B..B......B..B....rr.......#',
      '#...rrrrrrrrrrrrrrrrrrrrrrrr.......#',
      '#...rr....................rr...~~..#',
      '#...rr......bbbbbbbb......rr..~~~..#',
      'rrrrrr......bbppppbb......rrrrrrrrrr',
      'rrrrrr......bbppppbb......rrrrrrrrrr',
      '#...rr......bbbbbbbb......rr======rr',
      '#...rrrrrrrrrrrrrrrrrrrrrrrr.......#',
      '#gggg..rr.......rrrr.......u..gggg.#',
      '#gggg..rr..ff...rrrr..ff......gggg.#',
      '#..ff..====.....rrrr.....====......#',
      '#u......===.....rrrr.....===....uu.#',
      '#sssssss====ssssrrrrsssss====ssssss#',
      '#ssssssssssssssssssssssssssssssssss#',
      '#~~~~~bbb~~~~~~~ttt~~~~~~~~bbb~~~~~#',
      '#~~~~~bbb~~~~~~~ttt~~~~~~~~bbb~~~~~#',
      '#~~~~~~~~~~~~~~~sss~~~~~~~~~~~~~~~~#',
      '################mmm#################',
    ]),
    portals: [
      { x: 16, y: 0, w: 4, h: 1, targetZone: 'green_forest', targetX: 17, targetY: 23, label: 'Green Forest' },
      { x: 35, y: 12, w: 1, h: 3, targetZone: 'pokemon_meadow', targetX: 2, targetY: 13, label: 'Pokémon Meadow' },
      { x: 0, y: 12, w: 1, h: 2, targetZone: 'emerald_highway', targetX: 35, targetY: 13, label: 'Emerald City' },
      { x: 8, y: 3, w: 2, h: 1, targetZone: 'sunleaf_gym', targetX: 7, targetY: 14, label: 'Sunleaf Gym (1st Badge)' },
      { x: 26, y: 3, w: 2, h: 1, targetZone: 'sunleaf_pokecenter', targetX: 6, targetY: 8, label: 'Pokémon Center' },
      { x: 9, y: 8, w: 2, h: 1, targetZone: 'sunleaf_lab', targetX: 6, targetY: 9, label: "Prof. Cedar's Lab" },
      { x: 19, y: 8, w: 2, h: 1, targetZone: 'sunleaf_house', targetX: 5, targetY: 7, label: 'Sunleaf House' },
    ],
    npcs: [
      {
        id: 'prof_cedar',
        name: 'Prof. Cedar',
        role: 'professor',
        x: 10,
        y: 9,
        dir: 'down',
        spritePalette: { hair: '#94A3B8', outfit: '#F8FAFC', skin: '#FED7AA' },
        dialogue: [
          'Welcome to Sunleaf Town! Head into Sunleaf Gym in the northwest corner to challenge Leader Rowan for your 1st Badge!',
          'West leads straight to Emerald City where you can enter the Pokémon Center, House, and Emerald Gym!',
        ],
        questId: 'q_starter_catch',
      },
      {
        id: 'starter_healer',
        name: 'Healer Aria',
        role: 'healer',
        x: 24,
        y: 3,
        dir: 'down',
        spritePalette: { hair: '#F472B6', outfit: '#FFFFFF', skin: '#FED7AA' },
        dialogue: ['Welcome to the Sunleaf Healing Center! Shall I restore your Pokémon team to 100%?'],
      },
      {
        id: 'starter_merchant',
        name: 'Merchant Pip',
        role: 'merchant',
        x: 10,
        y: 15,
        dir: 'right',
        spritePalette: { hair: '#0EA5E9', outfit: '#1E3A8A', skin: '#FDBA74' },
        dialogue: ['Poké Balls, Fresh Oran Berries, and Potions right here! Stock up for your journey!'],
      },
      {
        id: 'starter_pc',
        name: 'Storage Terminal',
        role: 'pc_terminal',
        x: 26,
        y: 9,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#334155', skin: '#94A3B8' },
        dialogue: ['Monster Storage PC linked! Organize your Party and PC Boxes anytime.'],
      },
      {
        id: 'npc_rival_1',
        name: 'Rival Kael',
        role: 'rival',
        x: 17,
        y: 2,
        dir: 'down',
        spritePalette: { hair: '#EF4444', outfit: '#1E293B', skin: '#FDBA74' },
        dialogue: ['Ready for our first official match before Green Forest? Let’s battle!'],
        trainerId: 'rival_1',
      },
      {
        id: 'npc_gary_starter',
        name: 'Gary Oak',
        role: 'rival',
        x: 20,
        y: 11,
        dir: 'left',
        spritePalette: { hair: '#78350F', outfit: '#7C3AED', skin: '#FED7AA' },
        dialogue: [
          'Hey, Ash! Just heading out from Pallet Town too, huh?',
          'My Eevee and I are aiming to complete the entire Pokédex—care for a quick warm-up match?',
        ],
        trainerId: 'gary_1',
        questId: 'q_gary_intro',
      },
      {
        id: 'world_transit_officer',
        name: 'Captain Atlas',
        role: 'villager',
        x: 15,
        y: 20,
        dir: 'down',
        spritePalette: { hair: '#0F172A', outfit: '#0284C7', skin: '#FED7AA' },
        dialogue: [
          'Welcome to Sunleaf International Harbor! Ships, Ferries, Trains, and Sky Taxis depart here for all 9 Regions.',
          'Set sail to Kanto first, defeat Champion Blue, and unlock Johto, Hoenn, Sinnoh, Unova, Kalos, Alola, Galar, and Paldea!',
        ],
      },
    ],
    worldItems: [
      { id: 'st_item_1', x: 3, y: 18, itemId: 'potion', quantity: 3 },
      { id: 'st_item_2', x: 32, y: 8, itemId: 'oran_berry', quantity: 3 },
      { id: 'st_item_3', x: 17, y: 24, itemId: 'capsule_ball', quantity: 5, hidden: true },
    ],
    wildPool: [
      { speciesId: 16, minLevel: 2, maxLevel: 4, weight: 20 },  // Pidgey
      { speciesId: 19, minLevel: 2, maxLevel: 4, weight: 18 },  // Rattata
      { speciesId: 10, minLevel: 2, maxLevel: 4, weight: 12 },  // Caterpie
      { speciesId: 13, minLevel: 2, maxLevel: 4, weight: 10 },  // Weedle
      { speciesId: 25, minLevel: 3, maxLevel: 5, weight: 10 },  // Pikachu
      { speciesId: 133, minLevel: 3, maxLevel: 5, weight: 8 },  // Eevee
      { speciesId: 129, minLevel: 3, maxLevel: 5, weight: 8 },  // Magikarp (waterside)
      { speciesId: 1, minLevel: 3, maxLevel: 5, weight: 4 },   // Bulbasaur
      { speciesId: 4, minLevel: 3, maxLevel: 5, weight: 4 },   // Charmander
      { speciesId: 7, minLevel: 3, maxLevel: 5, weight: 4 },   // Squirtle
      { speciesId: 234, minLevel: 3, maxLevel: 5, weight: 2 }, // Sprigatito
    ],
  },

  pokemon_meadow: {
    id: 'pokemon_meadow',
    name: 'Pokémon Meadow',
    subtitle: 'Region 2A · Sunlit Wildflowers, Streams & Berry Groves',
    biome: 'meadow',
    musicTrack: 'meadow',
    weather: 'leaves',
    width: 36,
    height: 26,
    spawnX: 4,
    spawnY: 13,
    mapCoords: { x: 38, y: 80 },
    storyHint: 'Stroll across winding river bridges, gather fresh Berries, battle Ranger Pippa, or explore the secret north grove!',
    tiles: parseMap([
      '################rrrr################',
      '#uuffff..ggggg..rrrr..ggggg..ffuuuu#',
      '#u..s....ggggg..====..ggggg....pppu#',
      '#..mm...u.......====.......u...ppuu#',
      '#..m.ggggg...========...ggggg..u...#',
      '#....ggggg...==....==...ggggg......#',
      '#~~~~b~~~~~~~~~..H.~~~~~~~~~~~~~~w~#',
      '#~~~~b~~~~~~~ttt...~~~ttt~~~~~~~~~~#',
      '#..ff......====.....====.......ff..#',
      '#....u..=======..f..=======..u.....#',
      '#...====..ggggg.....ggggg..====....#',
      '#...==....ggggg..b..ggggg....==....#',
      'rrrrrrrr=========b=========rrrrrrrrr',
      'rrrrrrrr===================rrrrrrrrr',
      'rrr.==....fffff..b..fffff....==..rrr',
      '#...==..ggggg....b....ggggg..==....#',
      '#...==..ggggg.........ggggg..==....#',
      '#...======.......u.......======....#',
      '#.......====...ggggg...====........#',
      '#..ff.....===..ggggg..===....ff....#',
      '#..uBBBB....===========....BBBB.u..#',
      '#...BBBB...................BBBB....#',
      '#...B..B...fff.......fff...B..B....#',
      '#uu..........sssssssss...........uu#',
      '#mmm......~~~~~~~~~~~~~~~.......mmm#',
      '####################################',
    ]),
    portals: [
      { x: 0, y: 12, w: 1, h: 3, targetZone: 'starter_town', targetX: 33, targetY: 13, label: 'Sunleaf Town' },
      { x: 16, y: 0, w: 4, h: 1, targetZone: 'green_forest', targetX: 28, targetY: 23, label: 'Green Forest' },
      { x: 35, y: 12, w: 1, h: 3, targetZone: 'electric_city', targetX: 2, targetY: 16, label: 'Electric City' },
    ],
    npcs: [
      {
        id: 'pm_healer',
        name: 'Picnic Nurse Clover',
        role: 'healer',
        x: 17,
        y: 5,
        dir: 'down',
        spritePalette: { hair: '#4ADE80', outfit: '#FFFFFF', skin: '#FED7AA' },
        dialogue: ['The riverside breeze heals both heart and body! Want me to refresh your Pokémon?'],
      },
      {
        id: 'pm_ranger',
        name: 'Ranger Pippa',
        role: 'villager',
        x: 17,
        y: 11,
        dir: 'down',
        spritePalette: { hair: '#F472B6', outfit: '#16A34A', skin: '#FED7AA' },
        dialogue: ['Wildflowers and tall grass draw rare Fairy and Electric Pokémon here! Want a friendly battle?'],
        trainerId: 'meadow_ace',
      },
      {
        id: 'pm_guide',
        name: 'Botanist Fern',
        role: 'villager',
        x: 9,
        y: 22,
        dir: 'up',
        spritePalette: { hair: '#22C55E', outfit: '#15803D', skin: '#FDBA74' },
        dialogue: ['Check near the northeast hilltops and riverside bushes—sweet Oran, Sitrus, and Lum Berries grow all across the meadow!'],
      },
      {
        id: 'pm_merchant',
        name: 'Meadow Poké Mart',
        role: 'merchant',
        x: 28,
        y: 23,
        dir: 'down',
        spritePalette: { hair: '#0EA5E9', outfit: '#0284C7', skin: '#FED7AA' },
        dialogue: ['Welcome to the Meadow Poké Mart! Poké Balls, Berries & Potions fresh for your adventure!'],
      },
    ],
    worldItems: [
      { id: 'pm_item_1', x: 3, y: 2, itemId: 'oran_berry', quantity: 4 },
      { id: 'pm_item_2', x: 32, y: 2, itemId: 'sitrus_berry', quantity: 2, hidden: true },
      { id: 'pm_item_3', x: 27, y: 19, itemId: 'lum_berry', quantity: 2 },
      { id: 'pm_item_4', x: 17, y: 23, itemId: 'great_capsule', quantity: 2 },
    ],
    wildPool: [
      { speciesId: 25, minLevel: 4, maxLevel: 7, weight: 16 },  // Pikachu
      { speciesId: 39, minLevel: 4, maxLevel: 7, weight: 14 },  // Jigglypuff
      { speciesId: 133, minLevel: 5, maxLevel: 8, weight: 12 }, // Eevee
      { speciesId: 16, minLevel: 4, maxLevel: 6, weight: 12 },  // Pidgey
      { speciesId: 12, minLevel: 6, maxLevel: 8, weight: 10 },  // Butterfree
      { speciesId: 179, minLevel: 5, maxLevel: 8, weight: 10 }, // Ralts
      { speciesId: 152, minLevel: 4, maxLevel: 7, weight: 8 },  // Chikorita
      { speciesId: 234, minLevel: 5, maxLevel: 7, weight: 7 },  // Sprigatito
      { speciesId: 230, minLevel: 4, maxLevel: 7, weight: 6 },  // Rookidee
      { speciesId: 7, minLevel: 5, maxLevel: 8, weight: 3 },   // Squirtle (streamside)
      { speciesId: 221, minLevel: 8, maxLevel: 10, weight: 2 }, // Sylveon (rare bloom!)
    ],
  },

  green_forest: {
    id: 'green_forest',
    name: 'Emerald Green Forest',
    subtitle: 'Region 2B · Lush Canopy Trails & Woodland Sanctuary',
    biome: 'forest',
    musicTrack: 'forest',
    weather: 'leaves',
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 23,
    mapCoords: { x: 22, y: 58 },
    storyHint: 'Follow mossy trails through berry thickets! Sunleaf Gym (1st Badge) is back south in Sunleaf Town.',
    tiles: parseMap([
      '################rrrr################',
      '#uupppp.####....rrrr....####.gggguu#',
      '#gggggg.###.u...rrrr...u.###.gggggg#',
      '#gggggg....======rr======....gggggg#',
      '#..=======.==BBBBrr..==..=======...#',
      '#..==......==BBBBrr..==.......==...#',
      '#..==..u...==B..Brr..H........==...#',
      '#..==..==================.....==...#',
      '#..==....~~~~b~~~ttt~~~.......==...#',
      '#..==....~~~~b~~~~~~~~~..gggg.==...#',
      '#..====..~~~~~~~~~~~~~~..gggg.==...#',
      '#.....==.....u................==...#',
      'rrrrr.====...fffff...=============rr',
      'rrrrr.====...fffff...==...........rr',
      '#.....====...........==..ggggg....rr',
      '#..======================ggggg..===#',
      '#..==..........====.............==.#',
      '#..==..ggggg...====..fffff..uu..==.#',
      '#..==..ggggg...====.............==.#',
      '#..==..........====.....ggggg...==.#',
      '#..=====.......====.....ggggg..===.#',
      '#......======..rrrr..=============.#',
      '#uu.........====rr==========.....uu#',
      '#...........rrrr........====.......#',
      '#...........rrrr........====.......#',
      '################rrrr######====######',
    ]),
    portals: [
      { x: 16, y: 25, w: 4, h: 1, targetZone: 'starter_town', targetX: 17, targetY: 4, label: 'Sunleaf Town' },
      { x: 26, y: 25, w: 4, h: 1, targetZone: 'pokemon_meadow', targetX: 17, targetY: 2, label: 'Pokémon Meadow' },
      { x: 16, y: 0, w: 4, h: 1, targetZone: 'crystal_cave', targetX: 17, targetY: 23, label: 'Crystal Cave' },
      { x: 35, y: 12, w: 1, h: 3, targetZone: 'electric_city', targetX: 2, targetY: 11, label: 'Electric City' },
      { x: 0, y: 12, w: 1, h: 2, targetZone: 'pine_highlands', targetX: 41, targetY: 19, label: 'Pine Highlands' },
    ],
    npcs: [
      {
        id: 'gf_healer',
        name: 'Ranger Botan',
        role: 'healer',
        x: 21,
        y: 5,
        dir: 'down',
        spritePalette: { hair: '#22C55E', outfit: '#14532D', skin: '#FED7AA' },
        dialogue: ['Forest rangers keep a soothing camp here. Want us to heal your party?'],
      },
      {
        id: 'gf_guide',
        name: 'Ranger Alder',
        role: 'villager',
        x: 14,
        y: 7,
        dir: 'down',
        spritePalette: { hair: '#15803D', outfit: '#166534', skin: '#FED7AA' },
        dialogue: ['Leader Rowan moved his challenge to Sunleaf Gym back in Sunleaf Town! Catch rare woodland Pokémon here in the canopy.'],
      },
      {
        id: 'gf_scout',
        name: 'Scout Mei',
        role: 'villager',
        x: 24,
        y: 13,
        dir: 'left',
        spritePalette: { hair: '#F59E0B', outfit: '#15803D', skin: '#FED7AA' },
        dialogue: ['Stepping stones let you hop right across the forest stream! East leads to Electric City, West to Pine Highlands, North to Crystal Cave.'],
      },
      {
        id: 'gf_merchant',
        name: 'Forest Outpost Mart',
        role: 'merchant',
        x: 26,
        y: 6,
        dir: 'down',
        spritePalette: { hair: '#10B981', outfit: '#0284C7', skin: '#FED7AA' },
        dialogue: ['Forest Outpost Poké Mart is open! Grab Poké Balls, Antidotes, Leaf Stones, and Potions!'],
      },
    ],
    worldItems: [
      { id: 'gf_item_1', x: 4, y: 1, itemId: 'great_capsule', quantity: 2 },
      { id: 'gf_item_2', x: 30, y: 18, itemId: 'lum_berry', quantity: 3 },
      { id: 'gf_item_3', x: 24, y: 10, itemId: 'leaf_stone', quantity: 1, hidden: true },
      { id: 'gf_item_4', x: 3, y: 22, itemId: 'sitrus_berry', quantity: 2 },
    ],
    wildPool: [
      { speciesId: 43, minLevel: 4, maxLevel: 7, weight: 16 },  // Oddish
      { speciesId: 69, minLevel: 5, maxLevel: 8, weight: 14 },  // Bellsprout
      { speciesId: 29, minLevel: 5, maxLevel: 8, weight: 10 },  // Nidoran♀
      { speciesId: 32, minLevel: 5, maxLevel: 8, weight: 10 },  // Nidoran♂
      { speciesId: 46, minLevel: 5, maxLevel: 8, weight: 8 },   // Paras
      { speciesId: 48, minLevel: 5, maxLevel: 8, weight: 8 },   // Venonat
      { speciesId: 123, minLevel: 7, maxLevel: 9, weight: 6 },  // Scyther
      { speciesId: 127, minLevel: 7, maxLevel: 9, weight: 5 },  // Pinsir
      { speciesId: 152, minLevel: 5, maxLevel: 8, weight: 6 },  // Chikorita
      { speciesId: 170, minLevel: 5, maxLevel: 8, weight: 6 },  // Treecko
      { speciesId: 186, minLevel: 5, maxLevel: 8, weight: 5 },  // Turtwig
      { speciesId: 203, minLevel: 5, maxLevel: 8, weight: 3 },  // Snivy
      { speciesId: 225, minLevel: 6, maxLevel: 9, weight: 3 },  // Rowlet
    ],
  },

  crystal_cave: {
    id: 'crystal_cave',
    name: 'Amethyst Crystal Cave',
    subtitle: 'Region 3 · Prism Gym & Glowing Underground Rivers',
    biome: 'cave',
    musicTrack: 'cave',
    weather: 'sparkles',
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 23,
    mapCoords: { x: 22, y: 38 },
    storyHint: 'Cross glowing crystal stepping stones and challenge Leader Petra for the Prism Badge!',
    tiles: parseMap([
      '################cccc################',
      '#mfffff.mmmm....rrrr....mmmm.ffffff#',
      '#mggggg.mmmm....rrrr....mmmm.gggggm#',
      '#m======........rrrr........======m#',
      '#m==..BBBB......rrrr......ggggg..=m#',
      '#m==..BBBB......rrrr......ggggg..=m#',
      '#m==..B..B......H................=m#',
      '#m==..===========================mm#',
      '#m==..==...w~~~~~b~~~~~~ttt~~~~~~wm#',
      '#m==..==...~~~~~~~~~~~~~~~~~~~~~~mm#',
      '#m==..==...~~~~~~gggggg..........mm#',
      '#m=====..........gggggg..........mm#',
      'crrrrrr....fffff..rrrr...ggggg...mm#',
      'crrrrrr...........rrrr...ggggg...mm#',
      'crrrrrr..ggggg....rrrr...........mm#',
      '#m===....ggggg..rrrrrrrrrrrrrrrr.mm#',
      '#m===...........rrrr..........rr.mm#',
      '#m===pppp.......rrrr....ffff..rr.mm#',
      '#m==============rrrr..........rr.mm#',
      '#m..............rrrr......======.mm#',
      '#m..ffff........rrrr..........==.mm#',
      '#m..............rrrr.............mm#',
      '#m..............rrrr.............mm#',
      '#m..............rrrr.............mm#',
      '#m..............rrrr.............mm#',
      '################cccc################',
    ]),
    portals: [
      { x: 16, y: 25, w: 4, h: 1, targetZone: 'green_forest', targetX: 17, targetY: 2, label: 'Green Forest' },
      { x: 16, y: 0, w: 4, h: 1, targetZone: 'waterfall_mountains', targetX: 14, targetY: 23, label: 'Waterfall Mountains' },
      { x: 0, y: 12, w: 1, h: 3, targetZone: 'snow_kingdom', targetX: 33, targetY: 13, label: 'Snow Kingdom' },
      { x: 7, y: 6, w: 2, h: 1, targetZone: 'crystal_gym', targetX: 7, targetY: 14, label: 'Prism Gym (2nd Badge)' },
    ],
    npcs: [
      {
        id: 'cc_healer',
        name: 'Miner Relief',
        role: 'healer',
        x: 15,
        y: 6,
        dir: 'down',
        spritePalette: { hair: '#F97316', outfit: '#475569', skin: '#FED7AA' },
        dialogue: ['Cave crystal springs restore weary Pokémon instantly. Heal your squad?'],
      },
      {
        id: 'cc_gym_2',
        name: 'Leader Petra',
        role: 'gym_leader',
        x: 8,
        y: 7,
        dir: 'down',
        spritePalette: { hair: '#7C3AED', outfit: '#4C1D95', skin: '#FDBA74' },
        dialogue: ['The Prism Gym awaits! Show me if you can crack Earth & Rock resilience!'],
        trainerId: 'gym_2',
        badgeId: 'badge_crystal',
      },
      {
        id: 'cc_merchant',
        name: 'Gem Peddler',
        role: 'merchant',
        x: 24,
        y: 16,
        dir: 'left',
        spritePalette: { hair: '#A78BFA', outfit: '#1E293B', skin: '#FDBA74' },
        dialogue: ['Need Great Balls, Lum Berries, or Revives for deep cavern expeditions?'],
      },
    ],
    worldItems: [
      { id: 'cc_item_1', x: 31, y: 1, itemId: 'revive_crystal', quantity: 2 },
      { id: 'cc_item_2', x: 30, y: 19, itemId: 'moon_stone', quantity: 1 },
      { id: 'cc_item_3', x: 5, y: 17, itemId: 'sitrus_berry', quantity: 2, hidden: true },
    ],
    wildPool: [
      { speciesId: 74, minLevel: 9, maxLevel: 13, weight: 18 },  // Geodude
      { speciesId: 41, minLevel: 9, maxLevel: 12, weight: 16 },  // Zubat
      { speciesId: 95, minLevel: 10, maxLevel: 14, weight: 12 }, // Onix
      { speciesId: 35, minLevel: 9, maxLevel: 13, weight: 10 },  // Clefairy
      { speciesId: 92, minLevel: 10, maxLevel: 13, weight: 10 }, // Gastly
      { speciesId: 66, minLevel: 10, maxLevel: 13, weight: 8 },  // Machop
      { speciesId: 165, minLevel: 10, maxLevel: 14, weight: 7 }, // Larvitar
      { speciesId: 182, minLevel: 10, maxLevel: 14, weight: 6 }, // Beldum
      { speciesId: 195, minLevel: 10, maxLevel: 14, weight: 6 }, // Riolu
      { speciesId: 197, minLevel: 11, maxLevel: 14, weight: 5 }, // Gible
      { speciesId: 151, minLevel: 16, maxLevel: 18, weight: 2 }, // Mew (Mythical!)
    ],
  },

  electric_city: {
    id: 'electric_city',
    name: 'Voltspark Electric City',
    subtitle: 'Region 4 · Dynamo Gym, Stone Avenues & Rival Clash',
    biome: 'city',
    musicTrack: 'city',
    weather: 'sparks',
    width: 36,
    height: 26,
    spawnX: 2,
    spawnY: 13,
    mapCoords: { x: 52, y: 60 },
    storyHint: 'Stock up at the Grand Mart, defeat Rival Kael, and win the Dynamo Badge from Leader Voltina!',
    tiles: parseMap([
      '################rrrr################',
      '#BBBB..ffff.....rrrr.....ffff..BBBB#',
      '#BBBB...........rrrr...........BBBB#',
      '#B..B.bbbbbbbbbbbbbbbbbbbbbbbb.B..B#',
      '#.....bb....................bb.....#',
      '#..rrrrr..BBBB........BBBB..rrrrr..#',
      '#..rr.....BBBB........BBBB.....rr..#',
      '#..rr..H..B..B........B..B.....rr..#',
      '#..rr......................uu..rr..#',
      '#..rr...bbbbbbbbbbbbbbbb.......rr..#',
      'rrrrr...bb............bb.....gggg..#',
      'rrrrr...bb..ffffffff..bb.....gggg..#',
      'rrrrr...bb............bb..rrrrrrrrrr',
      '#..rr...bbbbbbbbbbbbbbbb..rrrrrrrrrr',
      '#..rr..........................rr..#',
      'rrrrr...~~~~b~~~~~~~~~~~b~~~~..rr..#',
      'rrrrr...~~~~~~~~~~~~~~~~~~~~~..rr..#',
      'rrrrr...ggggg..........ggggg...rr..#',
      '#..rr...ggggg..........ggggg...rr..#',
      '#..rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr..#',
      '#.............rrrr.................#',
      '#..ff..uu.....rrrr......ff...uu....#',
      '#.............rrrr.................#',
      '#.............====.................#',
      '#.............rrrr.................#',
      '##############rrrr##################',
    ]),
    portals: [
      { x: 0, y: 10, w: 1, h: 3, targetZone: 'green_forest', targetX: 33, targetY: 13, label: 'Green Forest' },
      { x: 0, y: 15, w: 1, h: 3, targetZone: 'pokemon_meadow', targetX: 33, targetY: 13, label: 'Pokémon Meadow' },
      { x: 35, y: 12, w: 1, h: 2, targetZone: 'desert_valley', targetX: 2, targetY: 13, label: 'Desert Valley' },
      { x: 16, y: 0, w: 4, h: 1, targetZone: 'waterfall_mountains', targetX: 23, targetY: 23, label: 'Waterfall Mountains' },
      { x: 14, y: 25, w: 4, h: 1, targetZone: 'emerald_highway', targetX: 18, targetY: 2, label: 'Emerald City' },
      { x: 2, y: 3, w: 2, h: 1, targetZone: 'electric_pokecenter', targetX: 6, targetY: 8, label: 'Pokémon Center' },
      { x: 32, y: 3, w: 2, h: 1, targetZone: 'electric_gym', targetX: 7, targetY: 14, label: 'Dynamo Gym (3rd Badge)' },
      { x: 11, y: 7, w: 2, h: 1, targetZone: 'electric_mart', targetX: 5, targetY: 8, label: 'Tech Poké Mart' },
      { x: 23, y: 7, w: 2, h: 1, targetZone: 'emerald_hotel', targetX: 6, targetY: 9, label: 'Grand Horizon Hotel' },
    ],
    npcs: [
      {
        id: 'ec_healer',
        name: 'Nurse Spark',
        role: 'healer',
        x: 7,
        y: 8,
        dir: 'down',
        spritePalette: { hair: '#FACC15', outfit: '#FFFFFF', skin: '#FED7AA' },
        dialogue: ['Electric City Med-Bay ready! Recharge your Pokémon team to 100%?'],
      },
      {
        id: 'ec_merchant',
        name: 'City Quartermaster',
        role: 'merchant',
        x: 13,
        y: 14,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#0F172A', skin: '#FDBA74' },
        dialogue: ['Welcome to the Electric City Supply Depot! Great & Ultra Balls in stock!'],
      },
      {
        id: 'ec_pc',
        name: 'City Storage PC',
        role: 'pc_terminal',
        x: 24,
        y: 8,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#334155', skin: '#94A3B8' },
        dialogue: ['Connected to regional Monster Storage Box!'],
      },
      {
        id: 'ec_rival_2',
        name: 'Rival Kael',
        role: 'rival',
        x: 17,
        y: 11,
        dir: 'left',
        spritePalette: { hair: '#EF4444', outfit: '#1E293B', skin: '#FDBA74' },
        dialogue: ['You made it to Electric City! Let’s battle right here in the plaza!'],
        trainerId: 'rival_2',
      },
      {
        id: 'ec_gym_3',
        name: 'Leader Voltina',
        role: 'gym_leader',
        x: 31,
        y: 4,
        dir: 'down',
        spritePalette: { hair: '#FACC15', outfit: '#0284C7', skin: '#FED7AA' },
        dialogue: ['Welcome to the Dynamo Gym! Ready for high-voltage combat?'],
        trainerId: 'gym_3',
        badgeId: 'badge_dynamo',
      },
      {
        id: 'npc_gary_master',
        name: 'Gary Oak',
        role: 'rival',
        x: 21,
        y: 12,
        dir: 'left',
        spritePalette: { hair: '#78350F', outfit: '#1E293B', skin: '#FED7AA' },
        dialogue: [
          'Ash! I’ve been analyzing Electric City’s power grid with my research team.',
          'Think your squad can keep up with my Blastoise and full 6-Pokémon lineup now?',
        ],
        trainerId: 'gary_master',
        questId: 'q_gary_master',
      },
    ],
    worldItems: [
      { id: 'ec_item_1', x: 32, y: 22, itemId: 'thunder_stone', quantity: 1 },
      { id: 'ec_item_2', x: 4, y: 4, itemId: 'ultra_capsule', quantity: 2, hidden: true },
      { id: 'ec_item_3', x: 25, y: 21, itemId: 'lum_berry', quantity: 2 },
    ],
    wildPool: [
      { speciesId: 81, minLevel: 12, maxLevel: 16, weight: 18 },  // Magnemite
      { speciesId: 100, minLevel: 12, maxLevel: 16, weight: 16 }, // Voltorb
      { speciesId: 25, minLevel: 12, maxLevel: 16, weight: 14 },  // Pikachu
      { speciesId: 52, minLevel: 12, maxLevel: 15, weight: 12 },  // Meowth
      { speciesId: 125, minLevel: 14, maxLevel: 17, weight: 10 }, // Electabuzz
      { speciesId: 137, minLevel: 14, maxLevel: 17, weight: 8 },  // Porygon
      { speciesId: 179, minLevel: 13, maxLevel: 16, weight: 8 },  // Ralts
      { speciesId: 232, minLevel: 15, maxLevel: 18, weight: 6 },  // Toxtricity
      { speciesId: 240, minLevel: 15, maxLevel: 18, weight: 4 },  // Tinkaton
      { speciesId: 145, minLevel: 21, maxLevel: 24, weight: 2 },  // Zapdos (Legendary!)
      { speciesId: 243, minLevel: 22, maxLevel: 25, weight: 2 },  // Miraidon (Legendary!)
    ],
  },

  waterfall_mountains: {
    id: 'waterfall_mountains',
    name: 'Azure Waterfall Mountains',
    subtitle: 'Region 5 · Cascade Gym, Waterfalls & Rocky Peaks',
    biome: 'mountain',
    musicTrack: 'mountain',
    weather: 'rain',
    width: 36,
    height: 26,
    spawnX: 14,
    spawnY: 23,
    mapCoords: { x: 52, y: 35 },
    storyHint: 'Traverse roaring waterfalls, stepping stones & mountain ledges to challenge Leader Marina!',
    tiles: parseMap([
      '################rrrr################',
      '#mmww~~~ffff~~~~rrrr~~~~ffff~~~wwmm#',
      '#mm~~~~~~~~~~~~~rrrr~~~~~~~~~~~~~mm#',
      '#m=====bbbb======rr======bbbb====mm#',
      '#m==..BBBB..rrrr.rr..ggggg..ppppp.m#',
      '#m==..BBBB..rr...rr..ggggg..ppuup.m#',
      '#m==..B..B..H....rr...............m#',
      '#m==.............rrrrrrrrrrrrrrrrrm#',
      '#m=====~~~b~~~ttt~~~~...........rrm#',
      '#mgggg.~~~~~~~~~~~~~~..ggggg....rrm#',
      '#mgggg.~~~~~~~~ssss~~..ggggg....rrm#',
      '#m======........................rrm#',
      'rrrrrr...bbbbbbbb.......========rrr#',
      'rrrrrr...bbppppbb...rrrrrr....ggggg=',
      '#m..rr...bbppppbb...rr........ggggg=',
      '#m..rr...bbbbbbbb...rr............m#',
      '#m..rrrrrrrrrrrr....rr...ggggg....m#',
      '#m..........rrrr....rr...ggggg....m#',
      '#m..ffff....rrrr....rrrrrrrrrrr...m#',
      '#m..........rrrr.........rrrr.....m#',
      '#m..........rrrr.........rrrr.....m#',
      '#m...uu.....rrrr.........rrrr.....m#',
      '#m..........rrrr.........rrrr.....m#',
      '#m..........rrrr.........rrrr.....m#',
      '#m..........rrrr.........rrrr.....m#',
      '############rrrr######rrrr##########',
    ]),
    portals: [
      { x: 12, y: 25, w: 4, h: 1, targetZone: 'crystal_cave', targetX: 17, targetY: 2, label: 'Crystal Cave' },
      { x: 22, y: 25, w: 4, h: 1, targetZone: 'electric_city', targetX: 17, targetY: 2, label: 'Electric City' },
      { x: 16, y: 0, w: 4, h: 1, targetZone: 'ancient_ruins', targetX: 17, targetY: 23, label: 'Ancient Ruins' },
      { x: 35, y: 12, w: 1, h: 3, targetZone: 'desert_valley', targetX: 17, targetY: 2, label: 'Desert Valley' },
      { x: 0, y: 12, w: 1, h: 2, targetZone: 'pine_highlands', targetX: 41, targetY: 7, label: 'Pine Highlands' },
      { x: 7, y: 6, w: 2, h: 1, targetZone: 'waterfall_gym', targetX: 7, targetY: 14, label: 'Cascade Gym (4th Badge)' },
    ],
    npcs: [
      {
        id: 'wm_healer',
        name: 'Spring Warden',
        role: 'healer',
        x: 12,
        y: 6,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#0369A1', skin: '#FED7AA' },
        dialogue: ['Pure alpine spring mist revitalizes tired companions. Heal your team?'],
      },
      {
        id: 'wm_gym_4',
        name: 'Leader Marina',
        role: 'gym_leader',
        x: 10,
        y: 6,
        dir: 'down',
        spritePalette: { hair: '#0EA5E9', outfit: '#0369A1', skin: '#FDE68A' },
        dialogue: ['Welcome to Cascade Crest! Ready to face the Waterfall Gym?'],
        trainerId: 'gym_4',
        badgeId: 'badge_cascade',
      },
      {
        id: 'wm_merchant',
        name: 'Cascade Supply Mart',
        role: 'merchant',
        x: 22,
        y: 6,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#0369A1', skin: '#FDBA74' },
        dialogue: ['Cascade Supply Mart open! Stock up on Ultra Balls, Water Stones, and Hyper Potions!'],
      },
    ],
    worldItems: [
      { id: 'wm_item_1', x: 31, y: 17, itemId: 'water_stone', quantity: 1 },
      { id: 'wm_item_2', x: 4, y: 18, itemId: 'ultra_capsule', quantity: 2 },
      { id: 'wm_item_3', x: 29, y: 4, itemId: 'sitrus_berry', quantity: 3, hidden: true },
    ],
    wildPool: [
      { speciesId: 60, minLevel: 16, maxLevel: 20, weight: 15 },  // Poliwag
      { speciesId: 120, minLevel: 16, maxLevel: 20, weight: 14 }, // Staryu
      { speciesId: 129, minLevel: 15, maxLevel: 19, weight: 12 }, // Magikarp
      { speciesId: 147, minLevel: 18, maxLevel: 21, weight: 10 }, // Dratini
      { speciesId: 158, minLevel: 17, maxLevel: 20, weight: 9 },  // Totodile
      { speciesId: 176, minLevel: 17, maxLevel: 20, weight: 9 },  // Mudkip
      { speciesId: 209, minLevel: 17, maxLevel: 20, weight: 8 },  // Oshawott
      { speciesId: 218, minLevel: 17, maxLevel: 20, weight: 8 },  // Froakie
      { speciesId: 238, minLevel: 17, maxLevel: 20, weight: 6 },  // Quaxly
      { speciesId: 168, minLevel: 24, maxLevel: 27, weight: 3 },  // Lugia (Legendary!)
      { speciesId: 169, minLevel: 24, maxLevel: 27, weight: 3 },  // Ho-Oh (Legendary!)
      { speciesId: 185, minLevel: 25, maxLevel: 28, weight: 3 },  // Rayquaza (Legendary!)
    ],
  },

  desert_valley: {
    id: 'desert_valley',
    name: 'Sunstone Desert Valley',
    subtitle: 'Region 6 · Solar Gym, Golden Dunes & Desert Oasis',
    biome: 'desert',
    musicTrack: 'desert',
    weather: 'sand',
    width: 36,
    height: 26,
    spawnX: 2,
    spawnY: 13,
    mapCoords: { x: 78, y: 58 },
    storyHint: 'Cross the sun-baked dunes and palm oasis to challenge Leader Blaze for the Solar Badge!',
    tiles: parseMap([
      '################rrrr################',
      '#mffff..mmmm....rrrr....mmmm..ffffm#',
      '#mgggg..mmmm....rrrr....mmmm..ggggm#',
      '#m======sss.....rrrr.....sss======m#',
      '#m==..BBBBssss..rrrr..ggggg.ss.==.m#',
      '#m==..BBBBssss..rrrr..ggggg.ss.==.m#',
      '#m==..B..B......H..............==.m#',
      '#m==..===========================.m#',
      '#m==..==...ssss~~~b~~~ttt~~~...==.m#',
      '#m==..==...ssss~~~~~~~~~~~~~.gg==.m#',
      '#m==..==...ssss~~~~~~~~~~~~~.gg==.m#',
      '#m==..==.......................==.m#',
      'rrrrr===..fffff......============.m#',
      'rrrrr................==.sssssssss.m#',
      '#m==..ggggg..ssss....==.ggggg.....m#',
      '#m==..ggggg..ssss....==.ggggg.....m#',
      '#m==..=======================..uu.m#',
      '#m==........====.............ss...m#',
      '#m..ffff....====....ffff.....ss...m#',
      '#m..........====.............ss...m#',
      '#m..ssss....====.............ss...m#',
      '#m..ssss.....................ss...m#',
      '#m..ppppp.........................m#',
      '#m..uuuuu.........................m#',
      '#mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm#',
      '####################################',
    ]),
    portals: [
      { x: 0, y: 12, w: 1, h: 2, targetZone: 'electric_city', targetX: 33, targetY: 13, label: 'Electric City' },
      { x: 16, y: 0, w: 4, h: 1, targetZone: 'waterfall_mountains', targetX: 33, targetY: 13, label: 'Waterfall Mountains' },
      { x: 7, y: 6, w: 2, h: 1, targetZone: 'desert_gym', targetX: 7, targetY: 14, label: 'Solar Gym (5th Badge)' },
    ],
    npcs: [
      {
        id: 'dv_healer',
        name: 'Oasis Nomad',
        role: 'healer',
        x: 15,
        y: 6,
        dir: 'down',
        spritePalette: { hair: '#FDE047', outfit: '#B45309', skin: '#D97706' },
        dialogue: ['Rest at our desert oasis! Would you like to heal your team?'],
      },
      {
        id: 'dv_gym_5',
        name: 'Leader Blaze',
        role: 'gym_leader',
        x: 8,
        y: 7,
        dir: 'down',
        spritePalette: { hair: '#F97316', outfit: '#9A3412', skin: '#D97706' },
        dialogue: ['Sunstone Citadel stands tall! Think you can beat my Fire squad?'],
        trainerId: 'gym_5',
        badgeId: 'badge_solar',
      },
      {
        id: 'dv_merchant',
        name: 'Caravan Trader',
        role: 'merchant',
        x: 24,
        y: 12,
        dir: 'left',
        spritePalette: { hair: '#FB7185', outfit: '#78350F', skin: '#FDBA74' },
        dialogue: ['Oasis Caravan Mart open! Grab Hyper Potions, Sitrus Berries, and Awakening Stones!'],
      },
    ],
    worldItems: [
      { id: 'dv_item_1', x: 30, y: 21, itemId: 'fire_stone', quantity: 1 },
      { id: 'dv_item_2', x: 5, y: 21, itemId: 'sun_stone', quantity: 1 },
      { id: 'dv_item_3', x: 30, y: 2, itemId: 'sitrus_berry', quantity: 2, hidden: true },
    ],
    wildPool: [
      { speciesId: 37, minLevel: 20, maxLevel: 24, weight: 14 },  // Vulpix
      { speciesId: 58, minLevel: 20, maxLevel: 24, weight: 14 },  // Growlithe
      { speciesId: 77, minLevel: 20, maxLevel: 24, weight: 12 },  // Ponyta
      { speciesId: 111, minLevel: 20, maxLevel: 24, weight: 12 }, // Rhyhorn
      { speciesId: 126, minLevel: 21, maxLevel: 24, weight: 10 }, // Magmar
      { speciesId: 155, minLevel: 20, maxLevel: 23, weight: 8 },  // Cyndaquil
      { speciesId: 173, minLevel: 20, maxLevel: 23, weight: 8 },  // Torchic
      { speciesId: 189, minLevel: 20, maxLevel: 23, weight: 8 },  // Chimchar
      { speciesId: 236, minLevel: 20, maxLevel: 23, weight: 6 },  // Fuecoco
      { speciesId: 217, minLevel: 23, maxLevel: 26, weight: 4 },  // Volcarona
      { speciesId: 146, minLevel: 26, maxLevel: 29, weight: 2 },  // Moltres (Legendary!)
      { speciesId: 242, minLevel: 27, maxLevel: 29, weight: 2 },  // Koraidon (Legendary!)
    ],
  },

  snow_kingdom: {
    id: 'snow_kingdom',
    name: 'Frostcrown Snow Kingdom',
    subtitle: 'Region 7 · Glacier Gym & Snow-Capped Mountains',
    biome: 'snow',
    musicTrack: 'snow',
    weather: 'snow',
    width: 36,
    height: 26,
    spawnX: 33,
    spawnY: 13,
    mapCoords: { x: 14, y: 18 },
    storyHint: 'Explore snow-covered alpine trails and defeat Leader Freya to earn the Glacier Badge!',
    tiles: parseMap([
      '####################################',
      '#mffff..ggggg....m....ggggg..ffffmm#',
      '#mggggg.ggggg...ppp...ggggg..gggggm#',
      '#m======........rrrr........======m#',
      '#m==..BBBB......rrrr......BBBB..==m#',
      '#m==..BBBB......rrrr......BBBB..==m#',
      '#m==..B..B......H.........B..B..==m#',
      '#m==..===========================.m#',
      '#m==..==...w~~~~~b~~~ttt~~~...==..m#',
      '#m==..==...~~~~~~~~~~~~~~~~...==..m#',
      '#m==..==...~~~~~~~~.ggggg.....==..m#',
      '#m======............ggggg.....==..m#',
      '#m..rr.......................rrrrrrr',
      '#m..rr...fffff...............rrrrrrr',
      '#m..rr.......................rrrrrrr',
      '#m..rr..ggggg.....ggggg.......rr..m#',
      '#m..rr..ggggg.....ggggg.......rr..m#',
      '#m..rrrrrrrrrrrrrrrrrrrrrrrrrrrr..m#',
      '#m..........rrrr..................m#',
      '#m..ffff....rrrr......ffff...uu...m#',
      '#m....uu....rrrr..................m#',
      '#m..........pppp..................m#',
      '#m~~~~~~~~~~pppp~~~~~~~~~~~~~~~~~~m#',
      '#m~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~m#',
      '#mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm#',
      '####################################',
    ]),
    portals: [
      { x: 35, y: 12, w: 1, h: 3, targetZone: 'crystal_cave', targetX: 2, targetY: 13, label: 'Crystal Cave' },
      { x: 7, y: 6, w: 2, h: 1, targetZone: 'snow_gym', targetX: 7, targetY: 14, label: 'Glacier Gym (6th Badge)' },
    ],
    npcs: [
      {
        id: 'sk_healer',
        name: 'Hearth Keeper',
        role: 'healer',
        x: 16,
        y: 6,
        dir: 'down',
        spritePalette: { hair: '#BAE6FD', outfit: '#0284C7', skin: '#FED7AA' },
        dialogue: ['Step by the warm hearth! Shall I restore your team’s energy?'],
      },
      {
        id: 'sk_gym_6',
        name: 'Leader Freya',
        role: 'gym_leader',
        x: 8,
        y: 7,
        dir: 'down',
        spritePalette: { hair: '#E0F2FE', outfit: '#0E7490', skin: '#FED7AA' },
        dialogue: ['Welcome to Frostcrown Spire! Ready for the Glacier Gym battle?'],
        trainerId: 'gym_6',
        badgeId: 'badge_glacier',
      },
      {
        id: 'sk_pc',
        name: 'Winter Storage PC',
        role: 'pc_terminal',
        x: 27,
        y: 6,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#334155', skin: '#94A3B8' },
        dialogue: ['Winter Storage Terminal ready! Swap party Pokémon anytime.'],
      },
      {
        id: 'sk_merchant',
        name: 'Frostcrown Gear Mart',
        role: 'merchant',
        x: 23,
        y: 6,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#0284C7', skin: '#FED7AA' },
        dialogue: ['Stay warm! Grab Ultra Balls, Ice Heals, Full Restores & Revives at Frostcrown Gear Mart!'],
      },
    ],
    worldItems: [
      { id: 'sk_item_1', x: 4, y: 18, itemId: 'hyper_potion', quantity: 2 },
      { id: 'sk_item_2', x: 31, y: 2, itemId: 'ultra_capsule', quantity: 3 },
      { id: 'sk_item_3', x: 18, y: 2, itemId: 'lum_berry', quantity: 2, hidden: true },
    ],
    wildPool: [
      { speciesId: 86, minLevel: 23, maxLevel: 27, weight: 20 },  // Seel
      { speciesId: 90, minLevel: 23, maxLevel: 27, weight: 18 },  // Shellder
      { speciesId: 124, minLevel: 23, maxLevel: 27, weight: 16 }, // Jynx
      { speciesId: 131, minLevel: 24, maxLevel: 28, weight: 16 }, // Lapras
      { speciesId: 192, minLevel: 23, maxLevel: 26, weight: 14 }, // Piplup
      { speciesId: 193, minLevel: 25, maxLevel: 28, weight: 10 }, // Prinplup
      { speciesId: 144, minLevel: 28, maxLevel: 31, weight: 6 },  // Articuno (Legendary!)
    ],
  },

  ancient_ruins: {
    id: 'ancient_ruins',
    name: 'Starfall Ancient Ruins',
    subtitle: 'Region 8 · Tempest & Eclipse Gyms · Final Rival',
    biome: 'ruins',
    musicTrack: 'ruins',
    weather: 'sparkles',
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 23,
    mapCoords: { x: 52, y: 14 },
    storyHint: 'Defeat Leaders Zephyr & Nyx, overcome Rival Kael, and unlock the Champion League gate!',
    tiles: parseMap([
      '################rrrr################',
      '#mffff..BBBB....rrrr....BBBB..ffffm#',
      '#mgggg..BBBB....rrrr....BBBB..ggggm#',
      '#mrrrr..B..B....rrrr....B..B..rrrrm#',
      '#mrr..bbbbbbbbbbbbbbbbbbbbbbbb..rrm#',
      '#mrr..bb.........H..........bb..rrm#',
      '#mrr..bb....ffff....ffff....bb..rrm#',
      '#mrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrm#',
      '#m..rr...ggggg........ggggg...rr..m#',
      '#m..rr...ggggg........ggggg...rr..m#',
      '#m..rr....~~~ttt~~~~ttt~~~....rr..m#',
      '#m..rrrrr.......bbbb.......rrrrr..m#',
      '#m..ggggg.......pppp.......ggggg..m#',
      '#m..ggggg.......rrrr.......ggggg..m#',
      '#m..............rrrr..............m#',
      '#m..rrrrrrrrrrrrrrrrrrrrrrrrrrr...m#',
      '#m..rr..........rrrr.........rr...m#',
      '#m..rr..ffff....rrrr...ffff..rr...m#',
      '#m..rr..........rrrr.........rr...m#',
      '#m..uuuu........rrrr.......uuuu...m#',
      '#m..............rrrr..............m#',
      '#m..............rrrr..............m#',
      '#m..............rrrr..............m#',
      '#m..............rrrr..............m#',
      '#m..............rrrr..............m#',
      '################rrrr################',
    ]),
    portals: [
      { x: 16, y: 25, w: 4, h: 1, targetZone: 'waterfall_mountains', targetX: 17, targetY: 2, label: 'Waterfall Mountains' },
      {
        x: 16,
        y: 0,
        w: 4,
        h: 1,
        targetZone: 'champion_league',
        targetX: 17,
        targetY: 23,
        label: 'Champion League',
        requiredBadges: 8,
      },
      { x: 9, y: 3, w: 2, h: 1, targetZone: 'ruins_gym', targetX: 7, targetY: 14, label: 'Tempest & Eclipse Gym' },
    ],
    npcs: [
      {
        id: 'ar_healer',
        name: 'Temple Oracle',
        role: 'healer',
        x: 16,
        y: 5,
        dir: 'down',
        spritePalette: { hair: '#C084FC', outfit: '#1E1B4B', skin: '#FED7AA' },
        dialogue: ['Ancient starlight mends every wound. Restore your Pokémon?'],
      },
      {
        id: 'ar_gym_7',
        name: 'Leader Zephyr',
        role: 'gym_leader',
        x: 13,
        y: 3,
        dir: 'down',
        spritePalette: { hair: '#67E8F9', outfit: '#1E3A8A', skin: '#FDBA74' },
        dialogue: ['The Sky Spire trial awaits! Challenge Leader Zephyr for the Tempest Badge?'],
        trainerId: 'gym_7',
        badgeId: 'badge_sky',
      },
      {
        id: 'ar_gym_8',
        name: 'Leader Nyx',
        role: 'gym_leader',
        x: 25,
        y: 3,
        dir: 'down',
        spritePalette: { hair: '#A855F7', outfit: '#1E1B4B', skin: '#E2E8F0' },
        dialogue: ['The final Eclipse Gym stands ready! Prove you belong in the Champion League!'],
        trainerId: 'gym_8',
        badgeId: 'badge_eclipse',
      },
      {
        id: 'ar_rival_3',
        name: 'Rival Kael',
        role: 'rival',
        x: 17,
        y: 12,
        dir: 'down',
        spritePalette: { hair: '#EF4444', outfit: '#1E293B', skin: '#FDBA74' },
        dialogue: ['Before you pass into the Champion League, one final clash between rivals!'],
        trainerId: 'rival_3',
      },
    ],
    worldItems: [
      { id: 'ar_item_1', x: 30, y: 18, itemId: 'hyper_potion', quantity: 3 },
      { id: 'ar_item_2', x: 5, y: 18, itemId: 'sun_shard', quantity: 2 },
      { id: 'ar_item_3', x: 17, y: 6, itemId: 'sitrus_berry', quantity: 3, hidden: true },
    ],
    wildPool: [
      { speciesId: 93, minLevel: 26, maxLevel: 30, weight: 15 },  // Haunter
      { speciesId: 64, minLevel: 26, maxLevel: 30, weight: 13 },  // Kadabra
      { speciesId: 148, minLevel: 27, maxLevel: 30, weight: 12 }, // Dragonair
      { speciesId: 212, minLevel: 26, maxLevel: 29, weight: 12 }, // Zorua
      { speciesId: 222, minLevel: 26, maxLevel: 30, weight: 10 }, // Honedge
      { speciesId: 228, minLevel: 27, maxLevel: 30, weight: 10 }, // Mimikyu
      { speciesId: 241, minLevel: 28, maxLevel: 31, weight: 8 },  // Ceruledge
      { speciesId: 150, minLevel: 33, maxLevel: 36, weight: 5 },  // Mewtwo (Legendary!)
      { speciesId: 200, minLevel: 33, maxLevel: 36, weight: 5 },  // Dialga (Legendary!)
      { speciesId: 201, minLevel: 33, maxLevel: 36, weight: 5 },  // Palkia (Legendary!)
      { speciesId: 202, minLevel: 34, maxLevel: 37, weight: 5 },  // Giratina (Legendary!)
    ],
  },

  champion_league: {
    id: 'champion_league',
    name: 'Celestial Champion League',
    subtitle: 'Region 9 · Elite Four & Grand Champion Dais',
    biome: 'league',
    musicTrack: 'champion',
    weather: 'embers',
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 23,
    mapCoords: { x: 78, y: 14 },
    storyHint: 'Heal at the Sanctuary, defeat the Elite Four, and challenge Grand Champion Aurelia!',
    tiles: parseMap([
      '####################################',
      '#w~~~ffff...bbbbbbbbbbbb...ffff~~~w#',
      '#~~~~~~~~...bbbbppppbbbb...~~~~~~~~#',
      '#.....BBBB..bbbbppppbbbb..BBBB.....#',
      '#.....BBBB......rrrr......BBBB.....#',
      '#...............rrrr...............#',
      '#....bbbbbbbbb==rrrr==bbbbbbbbb....#',
      '#....bb.........rrrr.........bb....#',
      '#....bb.........rrrr.........bb....#',
      '#....bb...bbbb==rrrr==bbbb...bb....#',
      '#.........bb....rrrr....bb.........#',
      '#.........bb....rrrr....bb.........#',
      '#.....ggggg.....rrrr.....ggggg.....#',
      '#.....ggggg.....rrrr.....ggggg.....#',
      '#...............rrrr...............#',
      '#...bbbbbbbbbbbbrrrrbbbbbbbbbbbb...#',
      '#...bb.......H..rrrr..........bb...#',
      '#...bb..........rrrr..........bb...#',
      '#...............rrrr...............#',
      '#....ffff.......rrrr.......ffff....#',
      '#...............rrrr...............#',
      '#...............rrrr...............#',
      '#...............rrrr...............#',
      '#...............rrrr...............#',
      '#...............rrrr...............#',
      '################rrrr################',
    ]),
    portals: [
      { x: 16, y: 25, w: 4, h: 1, targetZone: 'ancient_ruins', targetX: 17, targetY: 2, label: 'Ancient Ruins' },
      { x: 16, y: 18, w: 4, h: 1, targetZone: 'elite_four_hall', targetX: 8, targetY: 13, label: 'Elite Four Hall' },
    ],
    npcs: [
      {
        id: 'cl_healer',
        name: 'League Cleric',
        role: 'healer',
        x: 12,
        y: 16,
        dir: 'right',
        spritePalette: { hair: '#FDE047', outfit: '#FFFFFF', skin: '#FED7AA' },
        dialogue: ['Welcome to the Celestial League! Heal your team before facing the Elite Four?'],
      },
      {
        id: 'cl_merchant',
        name: 'League Quartermaster',
        role: 'merchant',
        x: 23,
        y: 16,
        dir: 'left',
        spritePalette: { hair: '#A855F7', outfit: '#1E1B4B', skin: '#FED7AA' },
        dialogue: ['Champion-grade Hyper Potions and Ultra Balls available!'],
      },
      {
        id: 'cl_elite_1',
        name: 'Elite Solis',
        role: 'elite',
        x: 11,
        y: 10,
        dir: 'down',
        spritePalette: { hair: '#F59E0B', outfit: '#7C2D12', skin: '#FDBA74' },
        dialogue: ['Elite Four Trial 1: Forge Master Solis! Ready for battle?'],
        trainerId: 'elite_1',
      },
      {
        id: 'cl_elite_2',
        name: 'Elite Cryo',
        role: 'elite',
        x: 24,
        y: 10,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#0C4A6E', skin: '#FED7AA' },
        dialogue: ['Elite Four Trial 2: Tidal Sage Cryo! Ready for battle?'],
        trainerId: 'elite_2',
      },
      {
        id: 'cl_elite_3',
        name: 'Elite Aero',
        role: 'elite',
        x: 6,
        y: 7,
        dir: 'right',
        spritePalette: { hair: '#FDE047', outfit: '#1E293B', skin: '#FDBA74' },
        dialogue: ['Elite Four Trial 3: Storm Sovereign Aero! Ready for battle?'],
        trainerId: 'elite_3',
      },
      {
        id: 'cl_elite_4',
        name: 'Elite Umbra',
        role: 'elite',
        x: 29,
        y: 7,
        dir: 'left',
        spritePalette: { hair: '#C084FC', outfit: '#312E81', skin: '#F1F5F9' },
        dialogue: ['Elite Four Trial 4: Starlight Oracle Umbra! Ready for battle?'],
        trainerId: 'elite_4',
      },
      {
        id: 'cl_champion',
        name: 'Champion Aurelia',
        role: 'champion',
        x: 17,
        y: 2,
        dir: 'down',
        spritePalette: { hair: '#FACC15', outfit: '#7C3AED', skin: '#FED7AA' },
        dialogue: ['Welcome to the Grand Champion Dais! Face me for the Crown of Legends!'],
        trainerId: 'champion_aurelia',
      },
    ],
    worldItems: [
      { id: 'cl_item_1', x: 9, y: 1, itemId: 'master_capsule', quantity: 1 },
      { id: 'cl_item_2', x: 26, y: 1, itemId: 'hyper_potion', quantity: 3 },
    ],
    wildPool: [
      { speciesId: 149, minLevel: 33, maxLevel: 37, weight: 16 }, // Dragonite
      { speciesId: 167, minLevel: 33, maxLevel: 37, weight: 16 }, // Tyranitar
      { speciesId: 184, minLevel: 33, maxLevel: 37, weight: 14 }, // Metagross
      { speciesId: 199, minLevel: 34, maxLevel: 38, weight: 14 }, // Garchomp
      { speciesId: 216, minLevel: 34, maxLevel: 38, weight: 12 }, // Hydreigon
      { speciesId: 233, minLevel: 34, maxLevel: 38, weight: 12 }, // Dragapult
      { speciesId: 150, minLevel: 36, maxLevel: 40, weight: 4 },  // Mewtwo
      { speciesId: 185, minLevel: 36, maxLevel: 40, weight: 4 },  // Rayquaza
      { speciesId: 202, minLevel: 36, maxLevel: 40, weight: 4 },  // Giratina
      { speciesId: 168, minLevel: 36, maxLevel: 40, weight: 4 },  // Lugia
    ],
  },
  emerald_highway: {
    id: 'emerald_highway',
    name: 'Emerald City',
    subtitle: 'Enterable Pokémon Center, Emerald Gym & Cozy House',
    biome: 'city',
    musicTrack: 'city',
    weather: 'none',
    width: 38,
    height: 26,
    spawnX: 34,
    spawnY: 13,
    mapCoords: { x: 34, y: 92 },
    storyHint: 'Walk right through the glowing doors to enter the Pokémon Center, Emerald Gym, and Emerald House!',
    tiles: parseMap([
      '#################rrrr#################',
      '#..ff..uu........rrrr........uu..ff..#',
      '#................rrrr................#',
      '#...rrrrrr.......rrrr.......rrrrrr...#',
      '#...BBBB.r...ff..rrrr..ff...r.BBBB...#',
      '#...BBBB.r.......rrrr.......r.BBBB...#',
      '#...B..B.r.......rrrr.......r.B..B...#',
      '#...rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr...#',
      '#...rr....u......rrrr......u....rr...#',
      '#...rr..ff...bbbbbbbbbbbb...ff..rr...#',
      '#...rr.......bbppppppppbb.......rr...#',
      '#...rr.......bbppffffppbb.......rr...#',
      '#...rrrrrrrrrbbppppppppbbrrrrrrrrrrrrr',
      '#...rrrrrrrrrbbbbbbbbbbbbrrrrrrrrrrrrr',
      '#...rr.......rrrr....rrrr.......rr...#',
      '#...BBBB.r...rrrr....rrrr...r.BBBB...#',
      '#...BBBB.r...ffff....ffff...r.BBBB...#',
      '#...B..B.r..................r.B..B...#',
      '#...rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr...#',
      '#...rr..........................rr...#',
      '#..rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr..#',
      '#..rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr..#',
      '#...uu..ggggg..ff.rr.ff..ggggg..uu...#',
      '#.......ggggg.....rr.....ggggg.......#',
      '#..ff...ggggg.....rr.....ggggg...ff..#',
      '######################################',
    ]),
    portals: [
      { x: 37, y: 12, w: 1, h: 2, targetZone: 'starter_town', targetX: 2, targetY: 13, label: 'Sunleaf Town' },
      { x: 17, y: 0, w: 4, h: 1, targetZone: 'electric_city', targetX: 16, targetY: 23, label: 'Electric City' },
      { x: 5, y: 6, w: 2, h: 1, targetZone: 'emerald_pokecenter', targetX: 6, targetY: 8, label: 'Pokémon Center' },
      { x: 31, y: 6, w: 2, h: 1, targetZone: 'emerald_gym', targetX: 7, targetY: 14, label: 'Emerald Gym' },
      { x: 5, y: 17, w: 2, h: 1, targetZone: 'emerald_house', targetX: 5, targetY: 6, label: 'Emerald House' },
      { x: 31, y: 17, w: 2, h: 1, targetZone: 'emerald_mart', targetX: 5, targetY: 8, label: 'Emerald Grand Mart' },
    ],
    npcs: [
      {
        id: 'ecity_merchant',
        name: 'Emerald Poké Mart',
        role: 'merchant',
        x: 31,
        y: 18,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#0284C7', skin: '#FDBA74' },
        dialogue: ['Welcome to Emerald City Poké Mart! Stock up on Poké Balls, Potions, Revives & Evolution Stones!'],
      },
      {
        id: 'ecity_guide',
        name: 'Guide Lucas',
        role: 'villager',
        x: 19,
        y: 13,
        dir: 'down',
        spritePalette: { hair: '#10B981', outfit: '#065F46', skin: '#FED7AA' },
        dialogue: [
          'Welcome to brand-new Emerald City! Walk right into the doors to go inside!',
          'Northwest is the Pokémon Center (Heal & PC), Northeast is the Emerald Gym, and Southwest is Elena’s cozy House!',
        ],
      },
    ],
    worldItems: [
      { id: 'ecity_item_1', x: 11, y: 23, itemId: 'great_capsule', quantity: 3 },
      { id: 'ecity_item_2', x: 26, y: 23, itemId: 'super_potion', quantity: 2 },
      { id: 'ecity_item_3', x: 18, y: 11, itemId: 'sitrus_berry', quantity: 2, hidden: true },
    ],
    wildPool: [
      { speciesId: 25, minLevel: 6, maxLevel: 10, weight: 16 },  // Pikachu
      { speciesId: 133, minLevel: 6, maxLevel: 10, weight: 14 }, // Eevee
      { speciesId: 16, minLevel: 6, maxLevel: 9, weight: 14 },   // Pidgey
      { speciesId: 52, minLevel: 6, maxLevel: 10, weight: 12 },  // Meowth
      { speciesId: 179, minLevel: 7, maxLevel: 11, weight: 10 }, // Ralts
      { speciesId: 234, minLevel: 7, maxLevel: 11, weight: 8 },  // Sprigatito
      { speciesId: 58, minLevel: 7, maxLevel: 11, weight: 10 },  // Growlithe
    ],
  },

  sunleaf_gym: {
    id: 'sunleaf_gym',
    name: 'Sunleaf Gym',
    subtitle: '1st Gym · Sunleaf Badge Arena',
    biome: 'town',
    isInterior: true,
    interiorStyle: 'gym_grass',
    musicTrack: 'town',
    weather: 'none',
    width: 16,
    height: 18,
    spawnX: 7,
    spawnY: 14,
    mapCoords: { x: 14, y: 82 },
    storyHint: 'Defeat Sprout Milo and Leader Rowan to earn your 1st Gym Badge: the Sunleaf Badge!',
    tiles: parseMap([
      'BBBBBBBBBBBBBBBB',
      'B..............B',
      'B...pppppppp...B',
      'B...pppppppp...B',
      'B.#...rrrr...#.B',
      'B.....rrrr.....B',
      'B.#...rrrr...#.B',
      'B...bbbbbbbb...B',
      'B.#.bbbbbbbb.#.B',
      'B...bbbbbbbb...B',
      'B.#.bbbbbbbb.#.B',
      'B.....rrrr.....B',
      'B.#...rrrr...#.B',
      'B.....rrrr.....B',
      'B.....rrrr.....B',
      'B.....rrrr.....B',
      'B.....rrrr.....B',
      'BBBBBBrrrrBBBBBB',
    ]),
    portals: [
      { x: 6, y: 16, w: 4, h: 1, targetZone: 'starter_town', targetX: 8, targetY: 5, label: 'Exit to Sunleaf Town' },
    ],
    npcs: [
      {
        id: 'sg_junior',
        name: 'Sprout Milo',
        role: 'villager',
        x: 7,
        y: 10,
        dir: 'down',
        spritePalette: { hair: '#22C55E', outfit: '#166534', skin: '#FED7AA' },
        dialogue: ['Ready for the Sunleaf Gym warm-up? Show me your Grass-type counters!'],
        trainerId: 'sunleaf_junior',
      },
      {
        id: 'sg_leader',
        name: 'Leader Rowan',
        role: 'gym_leader',
        x: 7,
        y: 3,
        dir: 'down',
        spritePalette: { hair: '#15803D', outfit: '#166534', skin: '#FED7AA' },
        dialogue: ['Welcome to Sunleaf Gym! Ready to battle for your 1st Badge—the Sunleaf Badge?'],
        trainerId: 'gym_1',
        badgeId: 'badge_canopy',
      },
    ],
    worldItems: [
      { id: 'sg_item_1', x: 13, y: 14, itemId: 'potion', quantity: 2 },
    ],
    wildPool: [],
  },

  emerald_pokecenter: {
    id: 'emerald_pokecenter',
    name: 'Emerald Pokémon Center',
    subtitle: 'Healing Desk & Storage Terminal',
    biome: 'town',
    isInterior: true,
    interiorStyle: 'pokecenter',
    musicTrack: 'town',
    weather: 'none',
    width: 14,
    height: 12,
    spawnX: 6,
    spawnY: 8,
    mapCoords: { x: 34, y: 92 },
    storyHint: 'Heal your Pokémon to 100% at the Healing Pad or Nurse Emerald, or manage boxes at the PC!',
    tiles: parseMap([
      'BBBBBBBBBBBBBB',
      'B............B',
      'B..BBBBBBBB..B',
      'B............B',
      'B.....H......B',
      'B...rrrrrr...B',
      'B...rrrrrr...B',
      'B...rrrrrr...B',
      'B...rrrrrr...B',
      'B...rrrrrr...B',
      'B....rrrr....B',
      'BBBBBrrrrBBBBB',
    ]),
    portals: [
      { x: 5, y: 10, w: 4, h: 1, targetZone: 'emerald_highway', targetX: 6, targetY: 8, label: 'Exit to Emerald City' },
    ],
    npcs: [
      {
        id: 'epc_healer',
        name: 'Nurse Emerald',
        role: 'healer',
        x: 6,
        y: 3,
        dir: 'down',
        spritePalette: { hair: '#F472B6', outfit: '#FFFFFF', skin: '#FED7AA' },
        dialogue: ['Welcome to the Emerald City Pokémon Center! Shall I restore your team to 100% HP & PP?'],
      },
      {
        id: 'epc_pc',
        name: 'Storage Terminal',
        role: 'pc_terminal',
        x: 11,
        y: 3,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#334155', skin: '#94A3B8' },
        dialogue: ['Pokémon Storage PC linked! Organize your Party and Boxes anytime.'],
      },
      {
        id: 'epc_guest',
        name: 'Trainer Maya',
        role: 'villager',
        x: 2,
        y: 7,
        dir: 'right',
        spritePalette: { hair: '#A855F7', outfit: '#EC4899', skin: '#FED7AA' },
        dialogue: ['This Pokémon Center is so cozy! Tip: stepping onto the glowing Heal Pad heals your party instantly!'],
      },
    ],
    worldItems: [],
    wildPool: [],
  },

  emerald_house: {
    id: 'emerald_house',
    name: 'Emerald Residence',
    subtitle: 'Cozy Home in Emerald City',
    biome: 'town',
    isInterior: true,
    interiorStyle: 'house',
    musicTrack: 'town',
    weather: 'none',
    width: 12,
    height: 10,
    spawnX: 5,
    spawnY: 6,
    mapCoords: { x: 34, y: 92 },
    storyHint: 'Rest inside Elena’s cozy Emerald City home! Check the corner for a sparkling gift.',
    tiles: parseMap([
      'BBBBBBBBBBBB',
      'B..........B',
      'B..rrrrrr..B',
      'B..rrrrrr..B',
      'B..bbbbbb..B',
      'B..bbbbbb..B',
      'B..rrrrrr..B',
      'B..rrrrrr..B',
      'B...rrrr...B',
      'BBBBrrrrBBBB',
    ]),
    portals: [
      { x: 4, y: 8, w: 4, h: 1, targetZone: 'emerald_highway', targetX: 6, targetY: 18, label: 'Exit to Emerald City' },
    ],
    npcs: [
      {
        id: 'ehouse_host',
        name: 'Elena',
        role: 'villager',
        x: 5,
        y: 3,
        dir: 'down',
        spritePalette: { hair: '#D97706', outfit: '#10B981', skin: '#FED7AA' },
        dialogue: [
          'Make yourself at home! Emerald City was just rebuilt with fresh parks, a Pokémon Center, and a shiny new Gym.',
          'Feel free to grab the Rare Candy I left sparkling near the bookshelf!',
        ],
      },
    ],
    worldItems: [
      { id: 'ehouse_item_1', x: 9, y: 3, itemId: 'rare_candy', quantity: 1 },
    ],
    wildPool: [],
  },

  emerald_gym: {
    id: 'emerald_gym',
    name: 'Emerald City Gym',
    subtitle: 'Emerald Badge Stadium Arena',
    biome: 'city',
    isInterior: true,
    interiorStyle: 'gym_emerald',
    musicTrack: 'city',
    weather: 'none',
    width: 16,
    height: 18,
    spawnX: 7,
    spawnY: 14,
    mapCoords: { x: 34, y: 92 },
    storyHint: 'Defeat Ace Jade and Leader Vera to win the gleaming Emerald Badge!',
    tiles: parseMap([
      'BBBBBBBBBBBBBBBB',
      'B..............B',
      'B...pppppppp...B',
      'B...pppppppp...B',
      'B.#...rrrr...#.B',
      'B.....rrrr.....B',
      'B.#...rrrr...#.B',
      'B...bbbbbbbb...B',
      'B.#.bbbbbbbb.#.B',
      'B...bbbbbbbb...B',
      'B.#.bbbbbbbb.#.B',
      'B.....rrrr.....B',
      'B.#...rrrr...#.B',
      'B.....rrrr.....B',
      'B.....rrrr.....B',
      'B.....rrrr.....B',
      'B.....rrrr.....B',
      'BBBBBBrrrrBBBBBB',
    ]),
    portals: [
      { x: 6, y: 16, w: 4, h: 1, targetZone: 'emerald_highway', targetX: 31, targetY: 8, label: 'Exit to Emerald City' },
    ],
    npcs: [
      {
        id: 'eg_junior',
        name: 'Ace Jade',
        role: 'villager',
        x: 7,
        y: 10,
        dir: 'down',
        spritePalette: { hair: '#10B981', outfit: '#065F46', skin: '#FED7AA' },
        dialogue: ['Welcome to the Emerald City Gym! Ready to shine on the main court?'],
        trainerId: 'emerald_junior',
      },
      {
        id: 'eg_leader',
        name: 'Leader Vera',
        role: 'gym_leader',
        x: 7,
        y: 3,
        dir: 'down',
        spritePalette: { hair: '#34D399', outfit: '#047857', skin: '#FED7AA' },
        dialogue: ['Welcome to the Emerald Gym! Think you can earn the gleaming Emerald Badge?'],
        trainerId: 'emerald_leader',
        badgeId: 'badge_emerald',
      },
    ],
    worldItems: [
      { id: 'eg_item_1', x: 2, y: 14, itemId: 'super_potion', quantity: 2 },
    ],
    wildPool: [],
  },

  pine_highlands: {
    id: 'pine_highlands',
    name: 'Pinecrest Highlands',
    subtitle: 'Expanded Valley · Alpine Forest, Mountain Lodges & Twin Falls',
    biome: 'mountain',
    musicTrack: 'mountain',
    weather: 'leaves',
    width: 44,
    height: 28,
    spawnX: 40,
    spawnY: 19,
    mapCoords: { x: 8, y: 42 },
    storyHint: 'Explore the expansive pine ridges and mountain lodges! East connects to both Waterfall Mountains and Green Forest.',
    tiles: parseMap([
      '############################################',
      '#mmww~~~ffff~~~~~~mmmmmm~~~~~~ffff~~~wwmm..#',
      '#mm~~~~~~~~~~~~~~~mmmmmm~~~~~~~~~~~~~mm....#',
      '#m===bbbb====..u..gggggg..u..====bbbb===...#',
      '#m==.BBBB.===..u..gggggg..u..===.BBBB.==...#',
      '#m==.BBBB.===................===.BBBB.==...#',
      '#m==.B..B.===..rrrrHrrrrrrr..===.B..B.==rrrr',
      '#m==......===..rr........rr..===......==rrrr',
      '#m===========..rr..BBBB..rr..===========rrrr',
      '#m..ggggg..==..rr..BBBB..rr..==..ggggg..==.#',
      '#m..ggggg..==..rr..B..B..rr..==..ggggg..==.#',
      '#m..ff.u...==..rrrrrrrrrrrr..==...u.ff..==.#',
      '#m=========..~~ttt~~~~~~ttt~~..===========.#',
      '#m..ppppp..~~~~~~~bbbbbb~~~~~~~..ppppp..==.#',
      '#m..ppppp..~~~~~~~bbbbbb~~~~~~~..ppppp..==.#',
      '#m..=====..ggggg..rrrrrr..ggggg..=====..==.#',
      '#m..==.....ggggg..rr..rr..ggggg.....==..==.#',
      '#m..==.uu..ff.....rr..rr.....ff..uu.==..==.#',
      '#m..==............rrrrrr............==..rrrr',
      '#m..==============rrrrrr============rrrrrrr=',
      '#m..ggggg...====..rrrrrr..====...ggggg..rrrr',
      '#m..ggggg...====..........====...ggggg..==.#',
      '#m..ff..u...==..BBBB..BBBB..==...u..ff..==.#',
      '#m..........==..BBBB..BBBB..==..........==.#',
      '#m..mmmm....==..B..B..B..B..==....mmmm..==.#',
      '#m..mmmm....==================....mmmm..==.#',
      '#mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm#',
      '############################################',
    ]),
    portals: [
      { x: 43, y: 6, w: 1, h: 3, targetZone: 'waterfall_mountains', targetX: 2, targetY: 13, label: 'Waterfall Mountains' },
      { x: 43, y: 18, w: 1, h: 3, targetZone: 'green_forest', targetX: 2, targetY: 13, label: 'Green Forest' },
      { x: 6, y: 6, w: 2, h: 1, targetZone: 'highlands_dojo', targetX: 6, targetY: 11, label: 'Highland Battle Dojo' },
    ],
    npcs: [
      {
        id: 'ph_healer',
        name: 'Summit Ranger',
        role: 'healer',
        x: 19,
        y: 7,
        dir: 'down',
        spritePalette: { hair: '#4ADE80', outfit: '#15803D', skin: '#FED7AA' },
        dialogue: ['Welcome to the Pinecrest Alpine Sanctuary! Let me restore your team.'],
      },
      {
        id: 'ph_merchant',
        name: 'Highland Summit Mart',
        role: 'merchant',
        x: 22,
        y: 11,
        dir: 'down',
        spritePalette: { hair: '#0EA5E9', outfit: '#0284C7', skin: '#FDBA74' },
        dialogue: ['Highland Summit Poké Mart! Everything you need for mountain trails & pine forests!'],
      },
      {
        id: 'ph_pc',
        name: 'Lodge Storage PC',
        role: 'pc_terminal',
        x: 34,
        y: 7,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#334155', skin: '#94A3B8' },
        dialogue: ['Highland Lodge Storage PC online!'],
      },
    ],
    worldItems: [
      { id: 'ph_item_1', x: 6, y: 21, itemId: 'ultra_capsule', quantity: 3 },
      { id: 'ph_item_2', x: 37, y: 21, itemId: 'hyper_potion', quantity: 2 },
      { id: 'ph_item_3', x: 21, y: 1, itemId: 'rare_candy', quantity: 1, hidden: true },
    ],
    wildPool: [
      { speciesId: 123, minLevel: 12, maxLevel: 18, weight: 14 }, // Scyther
      { speciesId: 147, minLevel: 14, maxLevel: 20, weight: 10 }, // Dratini
      { speciesId: 165, minLevel: 13, maxLevel: 19, weight: 12 }, // Larvitar
      { speciesId: 195, minLevel: 12, maxLevel: 18, weight: 12 }, // Riolu
      { speciesId: 230, minLevel: 10, maxLevel: 16, weight: 14 }, // Rookidee
      { speciesId: 133, minLevel: 11, maxLevel: 17, weight: 12 }, // Eevee
      { speciesId: 1, minLevel: 10, maxLevel: 15, weight: 8 },    // Bulbasaur
      { speciesId: 7, minLevel: 10, maxLevel: 15, weight: 8 },    // Squirtle
      { speciesId: 58, minLevel: 12, maxLevel: 18, weight: 10 },  // Growlithe
    ],
  },
  ...(EXTRA_INTERIOR_ZONES as Record<string, ZoneDef>),
  ...NINE_REGION_ZONES,
} as unknown as Record<ZoneId, ZoneDef>;

export const ZONE_ORDER: ZoneId[] = [
  'starter_town',
  'emerald_highway',
  'pokemon_meadow',
  'green_forest',
  'pine_highlands',
  'crystal_cave',
  'electric_city',
  'waterfall_mountains',
  'desert_valley',
  'snow_kingdom',
  'ancient_ruins',
  'champion_league',
];

