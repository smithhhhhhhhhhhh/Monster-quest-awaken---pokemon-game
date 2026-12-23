import { NpcDef, TrainerDef, WildSpawnEntry, WorldItemDef, WorldRegionId, ZoneDef } from '../types/game';
import { MONSTER_SPECIES } from './monsters';
import {
  buildRegionTrainerDefs,
  NINE_REGIONS,
  NineRegionDef,
  REGION_ID_TO_NAME,
  WORLD_REGION_ORDER,
} from './nineRegionsMeta';
import { buildIndependentRegionWildPool } from './regionBalance';

// Tile codes match World3DEngine.ts:
// 0=ground, 1=tree/pillar, 2=tall_grass, 3=water, 4=dirt_path, 5=building, 6=heal_pad,
// 7=flowers/decor, 8=bridge/plaza, 9=sand, 10=stone_road, 11=cliff, 12=waterfall, 13=stepping_stone, 14=bush, 15=plateau, 16=cave_arch

function makeBlank(w: number, h: number, fill = 0): number[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

function setRect(grid: number[][], x0: number, y0: number, x1: number, y1: number, val: number): void {
  const h = grid.length;
  const w = grid[0].length;
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) {
      grid[y][x] = val;
    }
  }
}

function setTile(grid: number[][], x: number, y: number, val: number): void {
  if (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length) {
    grid[y][x] = val;
  }
}

function borderWall(grid: number[][], code = 1): void {
  const h = grid.length;
  const w = grid[0].length;
  for (let x = 0; x < w; x++) {
    grid[0][x] = code;
    grid[h - 1][x] = code;
  }
  for (let y = 0; y < h; y++) {
    grid[y][0] = code;
    grid[y][w - 1] = code;
  }
}

function generateHubGrid(style: NineRegionDef['layoutStyle'], w = 36, h = 26): number[][] {
  const g = makeBlank(w, h, 0);

  if (style === 'hoenn_archipelago' || style === 'alola_islands') {
    // Ocean-ringed tropical islands connected by wide bridges & sandy beaches
    borderWall(g, 3);
    setRect(g, 1, 1, w - 2, h - 2, 3);
    // Main central island
    setRect(g, 8, 5, 27, 20, 9);
    setRect(g, 10, 7, 25, 18, 0);
    // West & East satellite islands
    setRect(g, 2, 8, 6, 17, 9);
    setRect(g, 29, 8, 33, 17, 9);
    // Wide bridges connecting satellites
    setRect(g, 6, 11, 10, 14, 8);
    setRect(g, 25, 11, 29, 14, 8);
    // Central lagoon (Alola) or reef cove (Hoenn)
    setRect(g, 15, 10, 20, 13, 3);
    setRect(g, 17, 10, 18, 13, 8);
    // Walkways & sand bars
    setRect(g, 17, 1, 18, 24, 8);
    setRect(g, 2, 12, 33, 13, 8);
    // North exit beach pier & South ferry pier
    setRect(g, 16, 0, 19, 4, 8);
    setRect(g, 16, 21, 19, 25, 8);
    // Palm/rock clusters & tall grass patches
    setRect(g, 11, 15, 14, 17, 2);
    setRect(g, 21, 15, 24, 17, 2);
    setRect(g, 3, 9, 5, 10, 7);
    setRect(g, 30, 9, 32, 10, 7);
    // Landmark buildings
    setRect(g, 11, 6, 13, 7, 5);
    setRect(g, 22, 6, 24, 7, 5);
    setTile(g, 17, 16, 6); // Heal pad
    return g;
  }

  if (style === 'unova_metropolis') {
    // Skyscraper plazas, wide paved boulevards, grand suspension bridge
    borderWall(g, 1);
    setRect(g, 1, 1, w - 2, h - 2, 10);
    // River crossing east-west with 3 steel bridges
    setRect(g, 1, 14, w - 2, 16, 3);
    setRect(g, 7, 14, 9, 16, 8);
    setRect(g, 16, 14, 19, 16, 8);
    setRect(g, 26, 14, 28, 16, 8);
    // Urban plazas & skytower blocks
    setRect(g, 3, 3, 6, 5, 5);
    setRect(g, 11, 3, 13, 5, 5);
    setRect(g, 22, 3, 24, 5, 5);
    setRect(g, 29, 3, 32, 5, 5);
    setRect(g, 4, 19, 6, 21, 5);
    setRect(g, 29, 19, 31, 21, 5);
    // Urban green park pockets with wild grass
    setRect(g, 10, 19, 14, 22, 2);
    setRect(g, 21, 19, 25, 22, 2);
    setRect(g, 14, 8, 21, 12, 8);
    setRect(g, 17, 0, 18, h - 1, 8);
    setTile(g, 17, 10, 6);
    setRect(g, 12, 9, 13, 11, 7);
    setRect(g, 22, 9, 23, 11, 7);
    return g;
  }

  if (style === 'kalos_boulevard') {
    // Radial Parisian plaza, manicured flower rings, limestone avenues
    borderWall(g, 1);
    setRect(g, 1, 1, w - 2, h - 2, 0);
    // Wide radial stone roads
    setRect(g, 16, 0, 19, h - 1, 10);
    setRect(g, 1, 11, w - 2, 14, 10);
    // Central grand diamond plaza
    setRect(g, 12, 8, 23, 17, 8);
    setRect(g, 15, 11, 20, 14, 3); // Fountain pool
    setRect(g, 17, 11, 18, 14, 8); // Fountain walkway
    // Four symmetrical garden beds
    setRect(g, 4, 4, 10, 8, 7);
    setRect(g, 25, 4, 31, 8, 7);
    setRect(g, 4, 17, 10, 21, 2);
    setRect(g, 25, 17, 31, 21, 2);
    // Chateaux & cafe buildings
    setRect(g, 11, 3, 13, 5, 5);
    setRect(g, 22, 3, 24, 5, 5);
    setRect(g, 3, 18, 5, 19, 5);
    setRect(g, 30, 18, 32, 19, 5);
    setTile(g, 17, 16, 6);
    return g;
  }

  if (style === 'johto_shrine') {
    // Twin pagoda courtyards, golden lotus ponds, cedar borders
    borderWall(g, 1);
    setRect(g, 1, 1, w - 2, h - 2, 0);
    setRect(g, 16, 0, 19, h - 1, 4);
    setRect(g, 2, 12, w - 3, 14, 4);
    // Twin lotus ponds framing sacred sanctuary
    setRect(g, 4, 5, 10, 9, 3);
    setRect(g, 25, 5, 31, 9, 3);
    setRect(g, 7, 5, 7, 9, 8);
    setRect(g, 28, 5, 28, 9, 8);
    // Pagoda & shrine roofs
    setRect(g, 12, 4, 14, 6, 5);
    setRect(g, 21, 4, 23, 6, 5);
    setRect(g, 12, 17, 14, 19, 5);
    setRect(g, 21, 17, 23, 19, 5);
    // Sacred grass groves & flower beds
    setRect(g, 3, 17, 9, 22, 2);
    setRect(g, 26, 17, 32, 22, 2);
    setRect(g, 12, 9, 14, 11, 7);
    setRect(g, 21, 9, 23, 11, 7);
    setTile(g, 17, 10, 6);
    return g;
  }

  if (style === 'sinnoh_alpine') {
    // Mt. Coronet spine dividing snow basins & twin sacred lakes
    borderWall(g, 11);
    setRect(g, 1, 1, w - 2, h - 2, 0);
    setRect(g, 16, 0, 19, h - 1, 10);
    setRect(g, 2, 13, w - 3, 15, 10);
    // Twin glacial lakes
    setRect(g, 3, 4, 10, 10, 3);
    setRect(g, 25, 4, 32, 10, 3);
    // Mountain ridge dividers
    setRect(g, 12, 3, 14, 8, 11);
    setRect(g, 21, 3, 23, 8, 11);
    // Town buildings
    setRect(g, 5, 17, 7, 19, 5);
    setRect(g, 28, 17, 30, 19, 5);
    setRect(g, 12, 18, 14, 20, 5);
    setRect(g, 21, 18, 23, 20, 5);
    // Frost wild grass
    setRect(g, 2, 21, 10, 24, 2);
    setRect(g, 25, 21, 33, 24, 2);
    setTile(g, 17, 10, 6);
    return g;
  }

  if (style === 'galar_stadium') {
    // Rolling countryside + colossal central stadium pitch courtyard
    borderWall(g, 1);
    setRect(g, 1, 1, w - 2, h - 2, 0);
    setRect(g, 15, 0, 20, h - 1, 10);
    setRect(g, 10, 7, 25, 17, 8);
    setRect(g, 12, 9, 23, 15, 7); // Pitch turf border
    setRect(g, 13, 10, 22, 14, 0);
    // Medieval castle ramparts
    setRect(g, 3, 3, 7, 6, 5);
    setRect(g, 28, 3, 32, 6, 5);
    setRect(g, 3, 19, 7, 21, 5);
    setRect(g, 28, 19, 32, 21, 5);
    // Rolling wild meadow strips
    setRect(g, 2, 9, 8, 16, 2);
    setRect(g, 27, 9, 33, 16, 2);
    setTile(g, 17, 12, 6);
    return g;
  }

  if (style === 'paldea_crater') {
    // Great Crater ring surrounding Mesagoza hub with 4 radial trails
    borderWall(g, 11);
    setRect(g, 1, 1, w - 2, h - 2, 0);
    // Outer ring path
    setRect(g, 4, 4, 31, 5, 10);
    setRect(g, 4, 20, 31, 21, 10);
    setRect(g, 4, 4, 5, 21, 10);
    setRect(g, 30, 4, 31, 21, 10);
    // Spokes to center & exits
    setRect(g, 16, 0, 19, h - 1, 10);
    setRect(g, 1, 12, w - 2, 14, 10);
    // Crater rim lake in upper center
    setRect(g, 13, 7, 22, 10, 3);
    setRect(g, 16, 7, 19, 10, 8);
    // Academy terraces & towns
    setRect(g, 7, 7, 10, 9, 5);
    setRect(g, 25, 7, 28, 9, 5);
    setRect(g, 7, 16, 10, 18, 5);
    setRect(g, 25, 16, 28, 18, 5);
    // Sunlit wild plains
    setRect(g, 12, 16, 15, 19, 2);
    setRect(g, 20, 16, 23, 19, 2);
    setTile(g, 17, 13, 6);
    return g;
  }

  // Default: kanto_peninsula — Classic forest border, coastal bay south, twin town blocks
  borderWall(g, 1);
  setRect(g, 1, 1, w - 2, h - 2, 0);
  setRect(g, 1, 22, w - 2, 24, 3); // Coastal bay
  setRect(g, 15, 21, 20, 25, 8); // S.S. Anne Pier
  setRect(g, 16, 0, 19, 21, 4);
  setRect(g, 3, 12, 32, 14, 4);
  setRect(g, 5, 4, 8, 6, 5);
  setRect(g, 11, 4, 13, 6, 5);
  setRect(g, 22, 4, 24, 6, 5);
  setRect(g, 27, 4, 30, 6, 5);
  setRect(g, 4, 16, 10, 20, 2);
  setRect(g, 25, 16, 31, 20, 2);
  setRect(g, 12, 8, 14, 10, 7);
  setRect(g, 21, 8, 23, 10, 7);
  setTile(g, 17, 10, 6);
  return g;
}

function generateWildsGrid(style: NineRegionDef['layoutStyle'], w = 38, h = 28): number[][] {
  const g = makeBlank(w, h, 0);
  borderWall(g, style === 'sinnoh_alpine' || style === 'paldea_crater' ? 11 : 1);

  if (style === 'hoenn_archipelago' || style === 'alola_islands') {
    setRect(g, 1, 1, w - 2, h - 2, 3);
    setRect(g, 3, 3, 16, 12, 9);
    setRect(g, 5, 5, 14, 10, 2);
    setRect(g, 21, 3, 34, 12, 9);
    setRect(g, 23, 5, 32, 10, 2);
    setRect(g, 3, 16, 16, 25, 9);
    setRect(g, 5, 18, 14, 23, 2);
    setRect(g, 21, 16, 34, 25, 9);
    setRect(g, 23, 18, 32, 23, 2);
    setRect(g, 15, 7, 22, 9, 8);
    setRect(g, 15, 19, 22, 21, 8);
    setRect(g, 17, 0, 20, h - 1, 8);
    setRect(g, 1, 13, w - 2, 15, 8);
    setTile(g, 18, 14, 6);
    return g;
  }

  // Expansive wilderness with winding trails, wild grass habitats, water features, & shrine north
  setRect(g, 17, 0, 20, h - 1, style === 'unova_metropolis' ? 10 : 4);
  setRect(g, 2, 13, w - 3, 15, style === 'unova_metropolis' ? 10 : 4);
  setRect(g, 3, 3, 13, 10, 2);
  setRect(g, 24, 3, 34, 10, 2);
  setRect(g, 3, 18, 13, 24, 2);
  setRect(g, 24, 18, 34, 24, 2);
  // Distinct regional landmark water/cliff features
  if (style === 'unova_metropolis') {
    setRect(g, 1, 8, w - 2, 10, 3);
    setRect(g, 16, 8, 21, 10, 8);
    setRect(g, 6, 8, 8, 10, 8);
    setRect(g, 29, 8, 31, 10, 8);
  } else if (style === 'sinnoh_alpine' || style === 'paldea_crater') {
    setRect(g, 11, 6, 15, 11, 3);
    setRect(g, 22, 6, 26, 11, 3);
  } else {
    setRect(g, 12, 18, 15, 22, 3);
    setRect(g, 22, 18, 25, 22, 3);
  }
  setRect(g, 16, 2, 21, 5, 8); // Legendary shrine dais
  setTile(g, 18, 14, 6);
  setRect(g, 5, 11, 12, 12, 7);
  setRect(g, 25, 11, 32, 12, 7);
  return g;
}

function generateLeagueGrid(w = 28, h = 22): number[][] {
  const g = makeBlank(w, h, 8);
  borderWall(g, 1);
  // Grand ceremonial hall with royal carpet leading up to Champion dais
  setRect(g, 1, 1, w - 2, h - 2, 8);
  setRect(g, 12, 3, 15, h - 2, 10);
  setRect(g, 3, 3, 7, 18, 3);
  setRect(g, 20, 3, 24, 18, 3);
  setRect(g, 2, 19, 25, 20, 7);
  setRect(g, 9, 4, 18, 6, 10); // Champion dais
  setTile(g, 13, 17, 6); // Pre-battle heal pad
  return g;
}

function buildRegionWildPool(
  region: NineRegionDef,
  subZone: 'hub' | 'wilds' | 'league'
): WildSpawnEntry[] {
  const regName = REGION_ID_TO_NAME[region.id];
  const candidates = MONSTER_SPECIES.filter(
    (s) => s.region === regName && s.rarity !== 'Legendary' && !s.isMythical && !s.isLegendary
  );
  return buildIndependentRegionWildPool(candidates, region.id, subZone);
}

export function buildAllNineRegions(): {
  zones: Record<string, ZoneDef>;
  trainers: Record<string, TrainerDef>;
} {
  const zones: Record<string, ZoneDef> = {};
  const trainers: Record<string, TrainerDef> = {};

  for (const rid of WORLD_REGION_ORDER) {
    const region = NINE_REGIONS[rid];
    const regTrainers = buildRegionTrainerDefs(region);
    Object.assign(trainers, regTrainers);

    const hubGrid = generateHubGrid(region.layoutStyle);
    const wildsGrid = generateWildsGrid(region.layoutStyle);
    const leagueGrid = generateLeagueGrid();

    const hubNpcs: NpcDef[] = [
      {
        id: `${rid}_transit_officer`,
        name: region.transit.officerName,
        role: 'villager',
        x: 15,
        y: 20,
        dir: 'down',
        spritePalette: { hair: '#0F172A', outfit: region.accentColor, skin: '#FED7AA' },
        dialogue: [
          `Welcome to ${region.transit.stationName} (${region.transit.mode})!`,
          region.transit.departureLine,
          'Open the Transit Terminal to board a Ship, Ferry, Train, or Flight to any unlocked region.',
        ],
      },
      {
        id: `${rid}_nurse`,
        name: `Nurse Joy (${region.name})`,
        role: 'healer',
        x: 18,
        y: 10,
        dir: 'down',
        spritePalette: { hair: '#EC4899', outfit: '#F8FAFC', skin: '#FED7AA' },
        dialogue: [
          `Welcome to ${region.name}'s Pokémon Center Plaza!`,
          'I can fully restore your team’s HP and PP right here.',
        ],
      },
      {
        id: `${rid}_mart`,
        name: `${region.name} Supply Clerk`,
        role: 'merchant',
        x: 13,
        y: 8,
        dir: 'down',
        spritePalette: { hair: '#1E293B', outfit: '#0284C7', skin: '#FED7AA' },
        dialogue: [`Stock up on Capsules, Potions, and Held Items for your ${region.name} journey!`],
      },
      {
        id: `${rid}_pc`,
        name: 'Regional Storage PC',
        role: 'pc_terminal',
        x: 20,
        y: 10,
        dir: 'down',
        spritePalette: { hair: '#38BDF8', outfit: '#334155', skin: '#94A3B8' },
        dialogue: ['Accessing Pokémon Box Storage...'],
      },
      // Gyms / Trials 1-4 right inside the Hub!
      ...region.gyms.slice(0, 4).map((g, i): NpcDef => ({
        id: `${rid}_npc_${g.id}`,
        name: `${g.name} (${g.town})`,
        role: 'gym_leader',
        x: [8, 27, 8, 27][i],
        y: [8, 8, 17, 17][i],
        dir: i % 2 === 0 ? 'right' : 'left',
        spritePalette: g.palette,
        dialogue: [
          `${g.title} · ${g.town}`,
          `Challenge Hint: ${g.puzzleHint}`,
          g.introLine,
        ],
        trainerId: g.id,
        badgeId: g.badgeId,
      })),
    ];

    const wildsNpcs: NpcDef[] = [
      // Gyms / Trials 5-8 across the Wilds!
      ...region.gyms.slice(4, 8).map((g, i): NpcDef => ({
        id: `${rid}_npc_${g.id}`,
        name: `${g.name} (${g.town})`,
        role: 'gym_leader',
        x: [9, 28, 9, 28][i],
        y: [11, 11, 17, 17][i],
        dir: 'down',
        spritePalette: g.palette,
        dialogue: [
          `${g.title} · ${g.town}`,
          `Challenge Hint: ${g.puzzleHint}`,
          g.introLine,
        ],
        trainerId: g.id,
        badgeId: g.badgeId,
      })),
      {
        id: `${rid}_wilds_healer`,
        name: 'Field Ranger Medic',
        role: 'healer',
        x: 16,
        y: 14,
        dir: 'down',
        spritePalette: { hair: '#15803D', outfit: '#F8FAFC', skin: '#FED7AA' },
        dialogue: [`Need a quick rest while exploring ${region.name}'s wilderness?`],
      },
      {
        id: `${rid}_legend_keeper`,
        name: `${region.name} Shrine Keeper`,
        role: 'villager',
        x: 18,
        y: 5,
        dir: 'down',
        spritePalette: { hair: '#FACC15', outfit: region.accentColor, skin: '#FED7AA' },
        dialogue: [
          `This ancient altar guards ${region.name}'s legendary Pokémon: ${region.legendaries.map((l) => l.name).join(', ')}.`,
          `Defeat Champion ${region.champion.name} to awaken the post-game legendary encounters in your World Atlas!`,
        ],
      },
    ];

    const leagueNpcs: NpcDef[] = [
      {
        id: `${rid}_league_healer`,
        name: 'League Steward',
        role: 'healer',
        x: 11,
        y: 17,
        dir: 'right',
        spritePalette: { hair: '#F8FAFC', outfit: region.accentColor, skin: '#FED7AA' },
        dialogue: [`Rest your team before facing the ${region.name} Elite Four and Champion!`],
      },
      {
        id: `${rid}_league_pc`,
        name: 'Championship PC',
        role: 'pc_terminal',
        x: 16,
        y: 17,
        dir: 'left',
        spritePalette: { hair: '#38BDF8', outfit: '#1E293B', skin: '#94A3B8' },
        dialogue: ['Swap your championship squad before entering the arena!'],
      },
      // 4 Elite Four / Regional Equivalents
      ...region.eliteFour.map((e, i): NpcDef => ({
        id: `${rid}_npc_${e.id}`,
        name: e.name,
        role: 'elite',
        x: [10, 17, 10, 17][i],
        y: [14, 14, 10, 10][i],
        dir: i % 2 === 0 ? 'right' : 'left',
        spritePalette: e.palette,
        dialogue: [e.title, e.introLine],
        trainerId: e.id,
      })),
      // Final Champion
      {
        id: `${rid}_npc_${region.champion.id}`,
        name: region.champion.name,
        role: 'champion',
        x: 13,
        y: 5,
        dir: 'down',
        spritePalette: region.champion.palette,
        dialogue: [
          region.champion.title,
          region.champion.introLine,
        ],
        trainerId: region.champion.id,
      },
    ];

    const wildsItems: WorldItemDef[] = [
      { id: `${rid}_item_1`, x: 4, y: 4, itemId: 'ultra_capsule', quantity: 2, hidden: false },
      { id: `${rid}_item_2`, x: 33, y: 4, itemId: 'rare_candy', quantity: 1, hidden: true },
      { id: `${rid}_item_3`, x: 4, y: 23, itemId: 'hyper_potion', quantity: 2, hidden: false },
      { id: `${rid}_item_4`, x: 33, y: 23, itemId: 'full_restore', quantity: 1, hidden: true },
    ];

    // Ensure spawn, portal, NPC, and item tiles are strictly walkable
    const SOLID = new Set([1, 3, 5, 11, 12, 14]);
    const clearActorTiles = (grid: number[][], npcs: NpcDef[], items: WorldItemDef[], padCode: number) => {
      for (const n of npcs) {
        if (SOLID.has(grid[n.y]?.[n.x] ?? 1)) {
          setTile(grid, n.x, n.y, padCode);
        }
      }
      for (const it of items) {
        if (SOLID.has(grid[it.y]?.[it.x] ?? 1)) {
          setTile(grid, it.x, it.y, padCode);
        }
      }
    };
    setRect(hubGrid, 17, 20, 18, 22, 8);
    setRect(hubGrid, 17, 0, 18, 2, 8);
    setRect(wildsGrid, 17, 25, 19, 27, 8);
    setRect(wildsGrid, 17, 0, 19, 2, 8);
    setRect(leagueGrid, 12, 19, 14, 21, 10);
    clearActorTiles(hubGrid, hubNpcs, [{ id: `${rid}_hub_item_1`, x: 10, y: 12, itemId: 'great_capsule', quantity: 3 }], 8);
    clearActorTiles(wildsGrid, wildsNpcs, wildsItems, 4);
    clearActorTiles(leagueGrid, leagueNpcs, [{ id: `${rid}_league_item`, x: 13, y: 12, itemId: 'max_revive', quantity: 1, hidden: true }], 10);

    zones[region.hubZoneId] = {
      id: region.hubZoneId,
      name: `${region.name} Central Hub`,
      subtitle: `Gen ${region.gen} · ${region.tagline}`,
      biome: region.biomePair.hub,
      musicTrack: region.gen === 4 ? 'snow' : region.gen === 5 ? 'city' : region.gen === 3 ? 'mountain' : 'town',
      weather: region.weather.hub,
      width: 36,
      height: 26,
      spawnX: 17,
      spawnY: 19,
      mapCoords: region.mapCoords,
      storyHint: region.starterHint,
      tiles: hubGrid,
      portals: [
        {
          x: 17,
          y: 0,
          w: 2,
          h: 1,
          targetZone: region.wildsZoneId,
          targetX: 18,
          targetY: 25,
          label: `${region.name} Wilds`,
        },
        {
          x: 17,
          y: 25,
          w: 2,
          h: 1,
          targetZone: 'starter_town',
          targetX: 17,
          targetY: 18,
          label: 'Return to Sunleaf Harbor',
        },
      ],
      npcs: hubNpcs,
      worldItems: [
        { id: `${rid}_hub_item_1`, x: 10, y: 12, itemId: 'great_capsule', quantity: 3 },
      ],
      wildPool: buildRegionWildPool(region, 'hub'),
      regionId: rid,
      regionLabel: region.name,
      regionVisualOverride: region.visuals,
    };

    zones[region.wildsZoneId] = {
      id: region.wildsZoneId,
      name: `${region.name} Wild Frontier`,
      subtitle: `Gen ${region.gen} · Wild Ecosystem & Gyms 5–8`,
      biome: region.biomePair.wilds,
      musicTrack: region.gen === 4 ? 'ruins' : region.gen === 5 ? 'desert' : 'forest',
      weather: region.weather.wilds,
      width: 38,
      height: 28,
      spawnX: 18,
      spawnY: 24,
      mapCoords: { x: region.mapCoords.x, y: Math.max(8, region.mapCoords.y - 6) },
      storyHint: `Explore ${region.name}’s signature wilds, clear Gyms 5–8, and advance north to the League!`,
      tiles: wildsGrid,
      portals: [
        {
          x: 17,
          y: 27,
          w: 3,
          h: 1,
          targetZone: region.hubZoneId,
          targetX: 17,
          targetY: 2,
          label: `${region.name} Hub`,
        },
        {
          x: 17,
          y: 0,
          w: 3,
          h: 1,
          targetZone: region.leagueZoneId,
          targetX: 13,
          targetY: 19,
          label: `${region.name} League`,
        },
      ],
      npcs: wildsNpcs,
      worldItems: wildsItems,
      wildPool: buildRegionWildPool(region, 'wilds'),
      regionId: rid,
      regionLabel: region.name,
      regionVisualOverride: region.wildsVisuals,
    };

    zones[region.leagueZoneId] = {
      id: region.leagueZoneId,
      name: `${region.name} Pokémon League`,
      subtitle: `Gen ${region.gen} · Elite Four & Champion ${region.champion.name}`,
      biome: region.biomePair.league,
      musicTrack: 'champion',
      weather: region.weather.league,
      width: 28,
      height: 22,
      spawnX: 13,
      spawnY: 18,
      mapCoords: { x: region.mapCoords.x, y: Math.max(4, region.mapCoords.y - 11) },
      storyHint: `Earn all 8 ${region.name} badges/trials to challenge the Elite Four and ${region.champion.name}!`,
      tiles: leagueGrid,
      portals: [
        {
          x: 12,
          y: 21,
          w: 3,
          h: 1,
          targetZone: region.wildsZoneId,
          targetX: 18,
          targetY: 2,
          label: `${region.name} Wilds`,
        },
      ],
      npcs: leagueNpcs,
      worldItems: [
        { id: `${rid}_league_item`, x: 13, y: 12, itemId: 'max_revive', quantity: 1, hidden: true },
      ],
      wildPool: buildRegionWildPool(region, 'league'),
      regionId: rid,
      regionLabel: region.name,
      regionVisualOverride: region.leagueVisuals,
      isRegionLeague: true,
    };
  }

  return { zones, trainers };
}
