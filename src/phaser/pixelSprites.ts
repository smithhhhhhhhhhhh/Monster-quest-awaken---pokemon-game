import Phaser from 'phaser';
import { SPECIES_BY_ID } from '../data/monsters';
import { MonsterSpecies, SpriteSilhouette, ZoneDef } from '../types/game';

const monsterUrlCache = new Map<string, string>();

// 16x16 base silhouettes mapped into 24x24 canvas with crisp 1px dark outline!
// Legend: '.' empty, 'P' primary, 'S' secondary, 'A' accent, 'E' eye, 'W' highlight
const SILHOUETTES: Record<SpriteSilhouette, string[]> = {
  fox: [
    '...AA......AA...',
    '...AP......PA...',
    '..APPA....APPA..',
    '..APPPPPPPPPPA..',
    '..PPPPPPPPPPPP..',
    '..PPEPPPPPPPEP..',
    '..PPWPPPPPPWPP..',
    '...PPPPSSPPPP...',
    '....PPPPPPPP..AA',
    '...PPSSSSSSPP.AP',
    '..PPPSSSSSSPPPPP',
    '..PP.PPPPPP.PPP.',
    '.....PP..PP.....',
    '.....PP..PP.....',
    '....AAA..AAA....',
    '................',
  ],
  beast: [
    '....AA....AA....',
    '...APPA..APPA...',
    '..PPPPPPPPPPPP..',
    '..PPEPPPPPPPEP..',
    '..PPWPPPPPPWPP..',
    '..PPPPPPPPPPPP..',
    '...PPPPSSPPPP...',
    '..PPPPSSSSPPPP..',
    '.PPPPPPPPPPPPPP.',
    '.PPP.PPPPPP.PPP.',
    '.AA..PPPPPP..AA.',
    '.....PP..PP.....',
    '....PPP..PPP....',
    '....AA....AA....',
    '................',
    '................',
  ],
  bird: [
    '......AAAA......',
    '.....APPPPA.....',
    '....PPPPPPPP....',
    '....PPEPPPEP....',
    '....PPWAAPPP....',
    '..AAPPPPPPPPAA..',
    '.APPPSSSSSSPPPA.',
    '.APPPSSSSSSPPPA.',
    '..AAPPPPPPPPAA..',
    '.....PPPPPP.....',
    '.....PP..PP.....',
    '.....A....A.....',
    '....AAA..AAA....',
    '................',
    '................',
    '................',
  ],
  slime: [
    '.......AA.......',
    '......APPA......',
    '....PPPPPPPP....',
    '...PPPPWWPPPP...',
    '..PPPPPPPPPPPP..',
    '..PPPPEPPPEPPP..',
    '.PPPPPPPPPPPPPP.',
    '.PPPPSSSSSSPPPP.',
    '.PPPPSSSSSSPPPP.',
    '..PPPPPPPPPPPP..',
    '..AAPPPPPPPPAA..',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  dragon: [
    '..AA........AA..',
    '..APA..AA..APA..',
    '...APPPPPPPPA...',
    '..APPPPPPPPPPA..',
    '..PPPEPPPPPEPP..',
    '...PPPPSSPPPP...',
    '.AA..PPPPPP..AA.',
    'APPA.PPSSPP.APPA',
    'APPPPPPSSPPPPPP.',
    '.AAPPPPSSPPPPAA.',
    '...PPPPPPPPPP...',
    '....PPP..PPP....',
    '...AAA....AAA...',
    '......AAAA......',
    '................',
    '................',
  ],
  plant: [
    '....AA....AA....',
    '...ASSA..ASSA...',
    '....AASSSSAA....',
    '.....PPPPPP.....',
    '...PPPPPPPPPP...',
    '..PPPPPPPPPPPP..',
    '..PPPEPPPPPEPP..',
    '..PPPSSPPSSPPP..',
    '...PPPPPPPPPP...',
    '...PPPSSSSPPP...',
    '....PPPPPPPP....',
    '....AAA..AAA....',
    '................',
    '................',
    '................',
    '................',
  ],
  golem: [
    '....AAAAAAAA....',
    '...APPPPPPPPA...',
    '..APPPPPPPPPPA..',
    '..PPPEEPPPPEEP..',
    '..PPPPPPPPPPPP..',
    '.AAAPPPSSPPPAAA.',
    'APPPPPPSSPPPPPPA',
    'APPPPPPSSPPPPPPA',
    'APPA.PPPPPP.APPA',
    '.AA..PP..PP..AA.',
    '....PPP..PPP....',
    '...AAAA..AAAA...',
    '................',
    '................',
    '................',
    '................',
  ],
  spirit: [
    '......AAAA......',
    '....AAPPPPAA....',
    '...APPPPPPPPA...',
    '..APPPPPPPPPPA..',
    '..PPPEEPPPPEEP..',
    '..PPPPPPPPPPPP..',
    '..PPPSSSSSSPPP..',
    '...PPPPPPPPPP...',
    '...PP.PPPP.PP...',
    '....P..PP..P....',
    '.......AA.......',
    '......A..A......',
    '................',
    '................',
    '................',
    '................',
  ],
  fish: [
    '......AAAA......',
    '....APPPPPPA....',
    '..AAPPPPPPPPAA..',
    '.APPPPPEPPPPPP.A',
    'APPPPPPWWPPPPAA.',
    'APPPSSSSSSPPPPPA',
    '.APPPSSSSSSPPPA.',
    '..AAPPPPPPPPAA..',
    '....APPPPPPA....',
    '......AAAA......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  bug: [
    '...A........A...',
    '....A......A....',
    '....PPPPPPPP....',
    '...PPEPPPPPEP...',
    '..PPPPSSSSPPPP..',
    '.APPPPSSSSPPPPA.',
    '..PPPPPPPPPPPP..',
    '..A.PPPPPPPP.A..',
    '.A..PPPPPPPP..A.',
    '....PP....PP....',
    '...AA......AA...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  crab: [
    '.AA..........AA.',
    'APPA........APPA',
    'AP.A........A.PA',
    '.AA..PPPPPP..AA.',
    '...PPPPPPPPPP...',
    '..PPPEPPPPPEPP..',
    '..PPPPSSSSPPPP..',
    '.AAPPPPSSPPPPAA.',
    'A..PPPPPPPPPP..A',
    '....PP....PP....',
    '...AA......AA...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  moth: [
    '....A......A....',
    '.....A....A.....',
    '.AAAA.PPPP.AAAA.',
    'APSSSPPPPPPPSSPA',
    'APSSSPPEEPPPSSPA',
    '.APSSPPPPPPSSPA.',
    '..AAAPPPPPPPAAA.',
    '...APPPSSPPPA...',
    '....AAPPPPAA....',
    '......PPPP......',
    '.......AA.......',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  serpent: [
    '......AAAA......',
    '.....APPPPA.....',
    '....PPPEEPPP....',
    '....PPPPSSPP....',
    '.....PPPPPP.....',
    '...APPPPPPPPA...',
    '..APPPSSSSPPPA..',
    '..PPP..PPPPPPP..',
    '...PP....PPPPP..',
    '....AA..PPPPPA..',
    '......PPPPPP....',
    '.....PPSSPPP....',
    '....AAA..AAA....',
    '................',
    '................',
    '................',
  ],
  humanoid: [
    '......AAAA......',
    '.....APPPPA.....',
    '....PPPEEPPP....',
    '....PPPPPPPP....',
    '.....PPSSPP.....',
    '..AAAPPPPPPPAAA.',
    '.AP.PPPSSPPP.PA.',
    '.A..PPPSSPPP..A.',
    '....PPPPPPPP....',
    '.....PP..PP.....',
    '.....PP..PP.....',
    '.....PP..PP.....',
    '....AAA..AAA....',
    '................',
    '................',
    '................',
  ],
  turtle: [
    '......AAAA......',
    '....APPPPPPA....',
    '...PPPEPPPEPP...',
    '..APPPPSSPPPPA..',
    '.APSSSSSSPPSSPA.',
    '.PPSSSSSSSSSSPP.',
    '.PPSSAAAAAASSPP.',
    '..PPPPPPPPPPPP..',
    '..PP..PPPP..PP..',
    '..AA..PPPP..AA..',
    '.....PP..PP.....',
    '....AAA..AAA....',
    '................',
    '................',
    '................',
    '................',
  ],
};

function shiftHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function drawMonsterToCanvas(species: MonsterSpecies, shiny = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 24;
  canvas.height = 24;
  const ctx = canvas.getContext('2d')!;
  const grid = SILHOUETTES[species.silhouette] || SILHOUETTES.beast;

  const palette = shiny
    ? {
        primary: shiftHex(species.palette.accent, 65),
        secondary: '#FEF08A',
        accent: species.palette.primary,
        eye: '#38BDF8',
      }
    : species.palette;

  const pixels: Record<string, string> = {};
  const ox = 4;
  const oy = species.stage === 3 ? 3 : 4;

  for (let y = 0; y < 16; y++) {
    const row = grid[y] || '';
    for (let x = 0; x < 16; x++) {
      const ch = row[x];
      if (!ch || ch === '.') continue;
      let col = palette.primary;
      if (ch === 'S') col = palette.secondary;
      else if (ch === 'A') col = palette.accent;
      else if (ch === 'E') col = palette.eye;
      else if (ch === 'W') col = '#FFFFFF';
      pixels[`${x + ox},${y + oy}`] = col;
    }
  }

  // Stage 2 & 3 evolutionary crowns/crests/wings for distinct progression!
  if (species.stage >= 2) {
    pixels['10,2'] = palette.accent;
    pixels['13,2'] = palette.accent;
    pixels['11,3'] = palette.secondary;
    pixels['12,3'] = palette.secondary;
  }
  if (species.stage === 3 || species.rarity === 'Legendary') {
    pixels['11,1'] = '#FDE047';
    pixels['12,1'] = '#FDE047';
    pixels['2,8'] = palette.accent;
    pixels['2,9'] = palette.secondary;
    pixels['21,8'] = palette.accent;
    pixels['21,9'] = palette.secondary;
  }

  // Pikachu / electric cheek pouches & iconic dorsal accents
  if (species.id === 25 || species.id === 26) {
    pixels['7,11'] = '#EF4444';
    pixels['16,11'] = '#EF4444';
  } else if (species.id % 3 === 0) {
    pixels['6,9'] = palette.accent;
    pixels['17,9'] = palette.accent;
  } else if (species.id % 3 === 1) {
    pixels['11,6'] = palette.secondary;
    pixels['12,6'] = palette.secondary;
  }

  // Draw crisp 1px dark outline around filled pixels
  ctx.fillStyle = '#0F172A';
  for (const key of Object.keys(pixels)) {
    const [px, py] = key.split(',').map(Number);
    const neighbors = [
      [px - 1, py],
      [px + 1, py],
      [px, py - 1],
      [px, py + 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (!pixels[`${nx},${ny}`] && nx >= 0 && ny >= 0 && nx < 24 && ny < 24) {
        ctx.fillRect(nx, ny, 1, 1);
      }
    }
  }

  // Draw body pixels with subtle top-left pixel shading
  for (const [key, color] of Object.entries(pixels)) {
    const [px, py] = key.split(',').map(Number);
    ctx.fillStyle = py > 13 && color === palette.primary ? shiftHex(color, -24) : color;
    ctx.fillRect(px, py, 1, 1);
  }

  return canvas;
}

export function drawMonsterCanvas(speciesId: number, shiny = false): HTMLCanvasElement {
  const sp = SPECIES_BY_ID[speciesId] || SPECIES_BY_ID[1];
  return drawMonsterToCanvas(sp, shiny);
}

export function getMonsterSpriteUrl(speciesId: number, shiny = false): string {
  const key = `${speciesId}_${shiny ? 'shiny' : 'norm'}`;
  const cached = monsterUrlCache.get(key);
  if (cached) return cached;
  const canvas = drawMonsterCanvas(speciesId, shiny);
  const url = canvas.toDataURL('image/png');
  monsterUrlCache.set(key, url);
  return url;
}

export function drawCharacterCanvas(
  hairColor: string,
  outfitColor: string,
  skinColor = '#FED7AA',
  gender: 'boy' | 'girl' = 'boy',
  dir: 'down' | 'up' | 'left' | 'right' = 'down',
  stepFrame: 0 | 1 = 0,
  preset: 'ash' | 'custom' = 'custom'
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;

  const fill = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(9, 28, 14, 2);

  // Dark crisp silhouette outline
  fill(9, 3, 14, 25, '#0F172A');
  fill(7, 6, 18, 16, '#0F172A');

  if (preset === 'ash') {
    // Spiky jet-black hair locks peeking under cap
    fill(9, 4, 14, 8, '#0F172A');
    fill(8, 8, 3, 5, '#0F172A');
    fill(21, 8, 3, 5, '#0F172A');
    fill(7, 10, 2, 2, '#0F172A');
    fill(23, 10, 2, 2, '#0F172A');

    // Iconic Red & White League Cap + Green Crest Emblem + Red Visor
    fill(9, 3, 14, 4, '#DC2626');
    fill(12, 4, 8, 3, '#F8FAFC');
    fill(14, 4, 4, 2, '#16A34A');
    fill(15, 5, 2, 1, '#F8FAFC');
    fill(8, 7, 16, 2, '#DC2626');
    fill(9, 8, 14, 1, '#991B1B');

    // Face + Z-cheek marks
    if (dir !== 'up') {
      fill(10, 9, 12, 7, '#FED7AA');
      // Bangs
      fill(10, 9, 3, 2, '#0F172A');
      fill(14, 9, 2, 1, '#0F172A');
      fill(19, 9, 3, 2, '#0F172A');

      if (dir === 'down') {
        fill(11, 11, 3, 3, '#0F172A');
        fill(18, 11, 3, 3, '#0F172A');
        fill(11, 11, 1, 1, '#FFFFFF');
        fill(18, 11, 1, 1, '#FFFFFF');
        // Iconic Z-marks beneath eyes
        fill(10, 14, 2, 1, '#78350F');
        fill(20, 14, 2, 1, '#78350F');
      } else if (dir === 'left') {
        fill(10, 11, 3, 3, '#0F172A');
        fill(10, 11, 1, 1, '#FFFFFF');
        fill(11, 14, 2, 1, '#78350F');
      } else {
        fill(19, 11, 3, 3, '#0F172A');
        fill(19, 11, 1, 1, '#FFFFFF');
        fill(19, 14, 2, 1, '#78350F');
      }
    } else {
      fill(10, 9, 12, 7, '#0F172A');
    }

    // White collar & blue open jacket over black tee + gold clasp
    fill(10, 16, 12, 2, '#F8FAFC');
    fill(9, 18, 14, 6, '#2563EB');
    fill(13, 18, 6, 6, '#0F172A'); // inner dark shirt
    fill(12, 18, 1, 6, '#F8FAFC'); // white left lapel
    fill(19, 18, 1, 6, '#F8FAFC'); // white right lapel
    fill(15, 22, 2, 1, '#FACC15'); // gold trim

    if (dir === 'up') {
      // Green adventure backpack
      fill(10, 17, 12, 7, '#16A34A');
      fill(11, 18, 10, 2, '#15803D');
    }

    // Arms with blue sleeves, white cuffs & green fingerless gloves
    const armOffset = stepFrame === 1 ? 1 : 0;
    fill(6, 18 + armOffset, 3, 4, '#2563EB');
    fill(6, 21 + armOffset, 3, 1, '#F8FAFC');
    fill(6, 22 + armOffset, 3, 2, '#16A34A');
    fill(23, 19 - armOffset, 3, 4, '#2563EB');
    fill(23, 22 - armOffset, 3, 1, '#F8FAFC');
    fill(23, 23 - armOffset, 3, 2, '#16A34A');

    // Blue denim jeans & red/white high-top sneakers
    const leftLegY = stepFrame === 0 ? 24 : 23;
    const rightLegY = stepFrame === 0 ? 23 : 24;
    fill(10, leftLegY, 4, 4, '#1D4ED8');
    fill(18, rightLegY, 4, 4, '#1D4ED8');
    fill(10, leftLegY + 3, 4, 2, '#DC2626');
    fill(10, leftLegY + 4, 4, 1, '#F8FAFC');
    fill(18, rightLegY + 3, 4, 2, '#DC2626');
    fill(18, rightLegY + 4, 4, 1, '#F8FAFC');

    return canvas;
  }

  // Girl ponytail behind head
  if (gender === 'girl') {
    fill(20, 9, 4, 8, hairColor);
    fill(19, 8, 2, 2, outfitColor); // hair tie ribbon
  }

  // Hair base + side locks
  fill(10, 4, 12, 8, hairColor);
  if (gender === 'girl') {
    fill(8, 8, 3, 9, hairColor);
    fill(21, 8, 3, 9, hairColor);
  } else {
    fill(9, 8, 2, 5, hairColor);
    fill(21, 8, 2, 5, hairColor);
  }

  // Stylish Trainer Cap + White Front Panel + Gold Emblem
  fill(9, 4, 14, 4, outfitColor);
  fill(12, 4, 8, 3, '#F8FAFC');
  fill(15, 5, 2, 2, '#FACC15');
  fill(8, 7, 16, 2, '#1E293B'); // visor brim

  // Face
  if (dir !== 'up') {
    fill(10, 9, 12, 7, skinColor);
    // Swept bangs
    fill(10, 9, 4, 2, hairColor);
    fill(18, 9, 4, 2, hairColor);

    if (dir === 'down') {
      // Expressive anime eyes with white catchlights + rosy cheeks
      fill(11, 11, 3, 3, '#0F172A');
      fill(18, 11, 3, 3, '#0F172A');
      fill(11, 11, 1, 1, '#FFFFFF');
      fill(18, 11, 1, 1, '#FFFFFF');
      fill(10, 14, 2, 1, '#FB7185');
      fill(20, 14, 2, 1, '#FB7185');
    } else if (dir === 'left') {
      fill(10, 11, 3, 3, '#0F172A');
      fill(10, 11, 1, 1, '#FFFFFF');
    } else {
      fill(19, 11, 3, 3, '#0F172A');
      fill(19, 11, 1, 1, '#FFFFFF');
    }
  } else {
    fill(10, 9, 12, 7, hairColor);
  }

  // Neck scarf / collar
  fill(10, 16, 12, 2, '#FACC15');

  // Torso / Jacket + White Inner Tee
  fill(9, 18, 14, 6, outfitColor);
  fill(14, 18, 4, 6, '#F8FAFC');
  // Waist belt + gold buckle
  fill(9, 22, 14, 1, '#1E293B');
  fill(15, 22, 2, 1, '#FACC15');

  // Skirt for girl
  if (gender === 'girl') {
    fill(9, 23, 14, 3, outfitColor);
    fill(9, 25, 14, 1, '#F8FAFC');
  }

  // Arms & Gloves swing
  const armOffset = stepFrame === 1 ? 1 : 0;
  fill(6, 18 + armOffset, 3, 5, outfitColor);
  fill(6, 22 + armOffset, 3, 2, '#1E293B');
  fill(23, 19 - armOffset, 3, 5, outfitColor);
  fill(23, 23 - armOffset, 3, 2, '#1E293B');

  // Legs & Sneakers
  const leftLegY = stepFrame === 0 ? 24 : 23;
  const rightLegY = stepFrame === 0 ? 23 : 24;
  fill(10, leftLegY, 4, 4, '#1E293B');
  fill(18, rightLegY, 4, 4, '#1E293B');
  // Two-tone sneakers
  fill(10, leftLegY + 3, 4, 2, outfitColor);
  fill(10, leftLegY + 4, 4, 1, '#F8FAFC');
  fill(18, rightLegY + 3, 4, 2, outfitColor);
  fill(18, rightLegY + 4, 4, 1, '#F8FAFC');

  return canvas;
}

const BIOME_COLORS: Record<
  ZoneDef['biome'],
  {
    ground1: string;
    ground2: string;
    wall1: string;
    wall2: string;
    grass1: string;
    grass2: string;
    water1: string;
    water2: string;
    path: string;
    buildingRoof: string;
    buildingWall: string;
    accent: string;
  }
> = {
  town: {
    ground1: '#65A30D',
    ground2: '#84CC16',
    wall1: '#14532D',
    wall2: '#166534',
    grass1: '#15803D',
    grass2: '#22C55E',
    water1: '#0284C7',
    water2: '#38BDF8',
    path: '#E7CBA9',
    buildingRoof: '#DC2626',
    buildingWall: '#FEF3C7',
    accent: '#FACC15',
  },
  meadow: {
    ground1: '#4D9E19',
    ground2: '#74C42B',
    wall1: '#14532D',
    wall2: '#166534',
    grass1: '#16A34A',
    grass2: '#34D399',
    water1: '#0EA5E9',
    water2: '#7DD3FC',
    path: '#D2A673',
    buildingRoof: '#16A34A',
    buildingWall: '#FEF9C3',
    accent: '#F472B6',
  },
  forest: {
    ground1: '#3F6212',
    ground2: '#4D7C0F',
    wall1: '#052E16',
    wall2: '#14532D',
    grass1: '#166534',
    grass2: '#4ADE80',
    water1: '#0369A1',
    water2: '#38BDF8',
    path: '#D6B68B',
    buildingRoof: '#15803D',
    buildingWall: '#D9F99D',
    accent: '#F472B6',
  },
  cave: {
    ground1: '#312E81',
    ground2: '#3730A3',
    wall1: '#1E1B4B',
    wall2: '#4338CA',
    grass1: '#4C1D95',
    grass2: '#8B5CF6',
    water1: '#1D4ED8',
    water2: '#60A5FA',
    path: '#6366F1',
    buildingRoof: '#7C3AED',
    buildingWall: '#C4B5FD',
    accent: '#A78BFA',
  },
  city: {
    ground1: '#334155',
    ground2: '#475569',
    wall1: '#0F172A',
    wall2: '#1E293B',
    grass1: '#0F766E',
    grass2: '#2DD4BF',
    water1: '#0284C7',
    water2: '#67E8F9',
    path: '#94A3B8',
    buildingRoof: '#0284C7',
    buildingWall: '#E2E8F0',
    accent: '#FACC15',
  },
  mountain: {
    ground1: '#4D7C0F',
    ground2: '#65A30D',
    wall1: '#44403C',
    wall2: '#57534E',
    grass1: '#047857',
    grass2: '#34D399',
    water1: '#0EA5E9',
    water2: '#BAE6FD',
    path: '#D6D3D1',
    buildingRoof: '#0369A1',
    buildingWall: '#F1F5F9',
    accent: '#38BDF8',
  },
  desert: {
    ground1: '#D97706',
    ground2: '#F59E0B',
    wall1: '#78350F',
    wall2: '#92400E',
    grass1: '#B45309',
    grass2: '#FBBF24',
    water1: '#0EA5E9',
    water2: '#7DD3FC',
    path: '#FDE68A',
    buildingRoof: '#EA580C',
    buildingWall: '#FEF3C7',
    accent: '#FB7185',
  },
  snow: {
    ground1: '#CBD5E1',
    ground2: '#E2E8F0',
    wall1: '#0F172A',
    wall2: '#1E3A8A',
    grass1: '#0891B2',
    grass2: '#67E8F9',
    water1: '#0284C7',
    water2: '#E0F2FE',
    path: '#F8FAFC',
    buildingRoof: '#0E7490',
    buildingWall: '#F0F9FF',
    accent: '#38BDF8',
  },
  ruins: {
    ground1: '#334155',
    ground2: '#475569',
    wall1: '#1E1B4B',
    wall2: '#312E81',
    grass1: '#5B21B6',
    grass2: '#A855F7',
    water1: '#3730A3',
    water2: '#818CF8',
    path: '#94A3B8',
    buildingRoof: '#6D28D9',
    buildingWall: '#CBD5E1',
    accent: '#2DD4BF',
  },
  league: {
    ground1: '#1E293B',
    ground2: '#334155',
    wall1: '#0F172A',
    wall2: '#475569',
    grass1: '#6D28D9',
    grass2: '#C084FC',
    water1: '#1D4ED8',
    water2: '#93C5FD',
    path: '#FDE68A',
    buildingRoof: '#B45309',
    buildingWall: '#F8FAFC',
    accent: '#FACC15',
  },
};

export function registerBiomeTextures(scene: Phaser.Scene, biome: ZoneDef['biome']): void {
  const c = BIOME_COLORS[biome];
  const S = 32;

  const makeTile = (key: string, drawFn: (ctx: CanvasRenderingContext2D) => void) => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const canvasTex = scene.textures.createCanvas(key, S, S);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    drawFn(ctx);
    canvasTex.refresh();
  };

  // 0: Ground
  makeTile(`tile_${biome}_0`, (ctx) => {
    ctx.fillStyle = c.ground1;
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = c.ground2;
    ctx.fillRect(4, 6, 4, 2);
    ctx.fillRect(20, 18, 4, 2);
    ctx.fillRect(10, 26, 3, 2);
  });

  // 1: Wall / Tree / Cliff
  makeTile(`tile_${biome}_1`, (ctx) => {
    ctx.fillStyle = c.ground1;
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(2, 2, 28, 28);
    ctx.fillStyle = c.wall1;
    ctx.fillRect(3, 3, 26, 26);
    ctx.fillStyle = c.wall2;
    ctx.fillRect(5, 4, 22, 16);
    ctx.fillStyle = shiftHex(c.wall2, 22);
    ctx.fillRect(8, 6, 10, 6);
  });

  // 2: Tall Grass / Wild Habitat
  makeTile(`tile_${biome}_2`, (ctx) => {
    ctx.fillStyle = c.ground1;
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = c.grass1;
    for (let x = 2; x < 30; x += 6) {
      ctx.fillRect(x, 12, 4, 18);
    }
    ctx.fillStyle = c.grass2;
    for (let x = 2; x < 30; x += 6) {
      ctx.fillRect(x + 1, 6, 3, 10);
      ctx.fillRect(x, 14, 2, 4);
    }
  });

  // 3: Water
  makeTile(`tile_${biome}_3`, (ctx) => {
    ctx.fillStyle = c.water1;
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = c.water2;
    ctx.fillRect(4, 8, 10, 2);
    ctx.fillRect(16, 20, 10, 2);
  });

  // 4: Path
  makeTile(`tile_${biome}_4`, (ctx) => {
    ctx.fillStyle = c.path;
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = shiftHex(c.path, -18);
    ctx.fillRect(6, 8, 4, 2);
    ctx.fillRect(22, 22, 4, 2);
  });

  // 5: Building
  makeTile(`tile_${biome}_5`, (ctx) => {
    ctx.fillStyle = c.buildingWall;
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = c.buildingRoof;
    ctx.fillRect(0, 0, S, 16);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 15, S, 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(8, 20, 16, 8);
  });

  // 6: Heal Pad
  makeTile(`tile_${biome}_6`, (ctx) => {
    ctx.fillStyle = c.path;
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(4, 4, 24, 24);
    ctx.fillStyle = '#FDF2F8';
    ctx.fillRect(13, 8, 6, 16);
    ctx.fillRect(8, 13, 16, 6);
  });

  // 7: Flowers / Crystal Decor
  makeTile(`tile_${biome}_7`, (ctx) => {
    ctx.fillStyle = c.ground1;
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = c.accent;
    ctx.fillRect(6, 8, 6, 6);
    ctx.fillRect(18, 18, 6, 6);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(8, 10, 2, 2);
    ctx.fillRect(20, 20, 2, 2);
  });

  // 8: Bridge / Plaza
  makeTile(`tile_${biome}_8`, (ctx) => {
    ctx.fillStyle = '#B45309';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(2, 2, 28, 28);
    ctx.fillStyle = '#92400E';
    ctx.fillRect(0, 8, S, 2);
    ctx.fillRect(0, 22, S, 2);
  });
}

export function registerDynamicCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  sourceCanvas: HTMLCanvasElement
): void {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  scene.textures.addCanvas(key, sourceCanvas);
}

export function registerItemCapsuleTexture(scene: Phaser.Scene): void {
  const key = 'world_item_capsule';
  if (scene.textures.exists(key)) return;
  const ct = scene.textures.createCanvas(key, 20, 20);
  if (!ct) return;
  const ctx = ct.getContext();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(4, 4, 12, 12);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(5, 5, 10, 5);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(5, 10, 10, 5);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(5, 9, 10, 2);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(9, 9, 2, 2);
  ct.refresh();
}
