import * as THREE from 'three';
import { ZoneDef } from '../types/game';

export interface BiomePalette3D {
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
}

export const BIOME_3D: Record<ZoneDef['biome'], BiomePalette3D> = {
  town: {
    sky: 0x7dd3fc,
    fog: 0xbae6fd,
    ground: '#5ca316',
    groundAccent: '#84cc16',
    path: '#c99b66',
    water: 0x0284c7,
    grass: 0x22c55e,
    wall: 0x15803d,
    wallTop: 0x4ade80,
    roof: 0xdc2626,
    buildingWall: 0xfef3c7,
    accent: 0xfacc15,
    ambientSky: 0xe0f2fe,
    ambientGround: 0x4d7c0f,
  },
  meadow: {
    sky: 0x7dd3fc,
    fog: 0xc7f0fe,
    ground: '#4d9e19',
    groundAccent: '#74c42b',
    path: '#d2a673',
    water: 0x0ea5e9,
    grass: 0x34d399,
    wall: 0x166534,
    wallTop: 0x4ade80,
    roof: 0x16a34a,
    buildingWall: 0xfef9c3,
    accent: 0xf472b6,
    ambientSky: 0xe0f2fe,
    ambientGround: 0x3f6212,
  },
  forest: {
    sky: 0x6ee7b7,
    fog: 0xa7f3d0,
    ground: '#3f6212',
    groundAccent: '#4d7c0f',
    path: '#b88b58',
    water: 0x0369a1,
    grass: 0x4ade80,
    wall: 0x14532d,
    wallTop: 0x15803d,
    roof: 0x15803d,
    buildingWall: 0xd9f99d,
    accent: 0xf472b6,
    ambientSky: 0xd1fae5,
    ambientGround: 0x1a2e05,
  },
  cave: {
    sky: 0x1e1b4b,
    fog: 0x2e1065,
    ground: '#312e81',
    groundAccent: '#3730a3',
    path: '#6366f1',
    water: 0x1d4ed8,
    grass: 0x8b5cf6,
    wall: 0x1e1b4b,
    wallTop: 0x7c3aed,
    roof: 0x6d28d9,
    buildingWall: 0xc4b5fd,
    accent: 0xa78bfa,
    ambientSky: 0x8b5cf6,
    ambientGround: 0x0f172a,
  },
  city: {
    sky: 0x1e293b,
    fog: 0x334155,
    ground: '#334155',
    groundAccent: '#475569',
    path: '#94a3b8',
    water: 0x0284c7,
    grass: 0x2dd4bf,
    wall: 0x0f172a,
    wallTop: 0x38bdf8,
    roof: 0x0284c7,
    buildingWall: 0xe2e8f0,
    accent: 0xfacc15,
    ambientSky: 0x7dd3fc,
    ambientGround: 0x0f172a,
  },
  mountain: {
    sky: 0x93c5fd,
    fog: 0xbfdbfe,
    ground: '#4d7c0f',
    groundAccent: '#65a30d',
    path: '#c4b59d',
    water: 0x0ea5e9,
    grass: 0x34d399,
    wall: 0x44403c,
    wallTop: 0x78716c,
    roof: 0x0369a1,
    buildingWall: 0xf1f5f9,
    accent: 0x38bdf8,
    ambientSky: 0xe0f2fe,
    ambientGround: 0x292524,
  },
  desert: {
    sky: 0xfde68a,
    fog: 0xfef3c7,
    ground: '#d97706',
    groundAccent: '#f59e0b',
    path: '#fde68a',
    water: 0x0ea5e9,
    grass: 0xfbbf24,
    wall: 0x78350f,
    wallTop: 0xb45309,
    roof: 0xea580c,
    buildingWall: 0xfef3c7,
    accent: 0xfb7185,
    ambientSky: 0xfef3c7,
    ambientGround: 0x78350f,
  },
  snow: {
    sky: 0xdbeafe,
    fog: 0xe0f2fe,
    ground: '#cbd5e1',
    groundAccent: '#e2e8f0',
    path: '#f8fafc',
    water: 0x0284c7,
    grass: 0x67e8f9,
    wall: 0x1e3a8a,
    wallTop: 0xf0f9ff,
    roof: 0x0e7490,
    buildingWall: 0xf0f9ff,
    accent: 0x38bdf8,
    ambientSky: 0xf0f9ff,
    ambientGround: 0x64748b,
  },
  ruins: {
    sky: 0x312e81,
    fog: 0x4c1d95,
    ground: '#334155',
    groundAccent: '#475569',
    path: '#94a3b8',
    water: 0x3730a3,
    grass: 0xa855f7,
    wall: 0x1e1b4b,
    wallTop: 0x2dd4bf,
    roof: 0x6d28d9,
    buildingWall: 0xcbd5e1,
    accent: 0x2dd4bf,
    ambientSky: 0xc4b5fd,
    ambientGround: 0x1e1b4b,
  },
  league: {
    sky: 0x0f172a,
    fog: 0x1e1b4b,
    ground: '#1e293b',
    groundAccent: '#334155',
    path: '#fde68a',
    water: 0x1d4ed8,
    grass: 0xc084fc,
    wall: 0x0f172a,
    wallTop: 0xfacc15,
    roof: 0xb45309,
    buildingWall: 0xf8fafc,
    accent: 0xfacc15,
    ambientSky: 0xfef08a,
    ambientGround: 0x0f172a,
  },
};

export function createGroundCanvasTexture(
  baseColor: string,
  accentColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Soft organic dappled soil/meadow patches
  for (let i = 0; i < 42; i++) {
    const x = (i * 73) % 256;
    const y = (i * 113) % 256;
    const r = 16 + (i % 5) * 9;
    ctx.fillStyle = i % 2 === 0 ? accentColor : baseColor;
    ctx.globalAlpha = i % 2 === 0 ? 0.22 : 0.16;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp grass blade tufts & fine micro-specks
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 180; i++) {
    const x = (i * 47 + 11) % 252;
    const y = (i * 89 + 7) % 252;
    ctx.fillStyle = i % 3 === 0 ? accentColor : 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, y, 2, 5 + (i % 4));
    if (i % 2 === 0) {
      ctx.fillRect(x + 3, y + 1, 2, 4);
    }
  }

  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#0f172a';
  for (let i = 0; i < 95; i++) {
    const x = (i * 61 + 5) % 254;
    const y = (i * 37 + 13) % 254;
    ctx.fillRect(x, y, 3, 2);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(38, 38);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface TerrainTextures3D {
  dirtPathTex: THREE.CanvasTexture;
  stoneRoadTex: THREE.CanvasTexture;
  sandTex: THREE.CanvasTexture;
  woodPlankTex: THREE.CanvasTexture;
  waterWaveTex: THREE.CanvasTexture;
  terrainBumpTex: THREE.CanvasTexture;
  stoneBumpTex: THREE.CanvasTexture;
  waterBumpTex: THREE.CanvasTexture;
}

let _cachedTerrainTex: TerrainTextures3D | null = null;

export function getRoadAndTerrainTextures(maxAnisotropy: number): TerrainTextures3D {
  if (_cachedTerrainTex) return _cachedTerrainTex;

  const makeTex = (
    draw: (ctx: CanvasRenderingContext2D) => void,
    repeatX = 1,
    repeatY = 1,
    isLinear = false
  ) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    draw(ctx);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = isLinear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  // Warm layered dirt path with smooth pebbles & soft wear ruts
  const dirtPathTex = makeTex((ctx) => {
    ctx.fillStyle = '#b98956';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(163,115,66,0.38)' : 'rgba(212,169,118,0.28)';
      ctx.beginPath();
      ctx.ellipse((i * 59) % 256, (i * 97) % 256, 18 + (i % 4) * 7, 10 + (i % 3) * 4, (i % 5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 160; i++) {
      const px = (i * 41 + 9) % 250;
      const py = (i * 67 + 13) % 250;
      ctx.fillStyle = i % 3 === 0 ? '#e3c094' : i % 2 === 0 ? '#8c5e34' : '#c89a67';
      ctx.beginPath();
      ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Beveled cobblestone & modern RPG town pavers
  const stoneRoadTex = makeTex((ctx) => {
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 256, 256);
    const cols = ['#94a3b8', '#cbd5e1', '#7c8ba1', '#aebbc9', '#b6c4d4'];
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * 32;
      for (let col = -1; col < 5; col++) {
        const bx = col * 64 + off + 4;
        const by = row * 64 + 4;
        ctx.fillStyle = cols[(row * 3 + col + 8) % cols.length];
        ctx.beginPath();
        ctx.roundRect(bx, by, 56, 56, 10);
        ctx.fill();
        // Top highlight bevel
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.roundRect(bx + 3, by + 3, 50, 14, 6);
        ctx.fill();
        // Subtle lower bevel shadow
        ctx.fillStyle = 'rgba(15,23,42,0.2)';
        ctx.beginPath();
        ctx.roundRect(bx + 3, by + 40, 50, 13, 6);
        ctx.fill();
      }
    }
  });

  // Sunlit sandy beach with organic wind ripples & shell sparkles
  const sandTex = makeTex((ctx) => {
    ctx.fillStyle = '#f3d08a';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 12; y < 256; y += 28) {
      ctx.strokeStyle = 'rgba(218,167,82,0.45)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) {
        const wy = y + Math.sin((x / 256) * Math.PI * 4 + y * 0.1) * 5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 190; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#fef9c3' : '#d9a452';
      ctx.fillRect((i * 59) % 254, (i * 31) % 254, 3, 2);
    }
  });

  // Timber wooden bridge planks with realistic grain
  const woodPlankTex = makeTex((ctx) => {
    ctx.fillStyle = '#6c320b';
    ctx.fillRect(0, 0, 256, 256);
    const plankCols = ['#a34b12', '#b85a16', '#91420d', '#ab5214'];
    for (let i = 0; i < 6; i++) {
      const py = i * 42 + 4;
      ctx.fillStyle = plankCols[i % plankCols.length];
      ctx.fillRect(4, py, 248, 35);
      // Grain lines
      ctx.strokeStyle = 'rgba(69,26,3,0.28)';
      ctx.lineWidth = 2;
      for (let g = 0; g < 3; g++) {
        ctx.beginPath();
        ctx.moveTo(4, py + 8 + g * 9);
        ctx.bezierCurveTo(88, py + 5 + g * 9, 168, py + 12 + g * 9, 252, py + 8 + g * 9);
        ctx.stroke();
      }
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(20, py + 17, 4, 0, Math.PI * 2);
      ctx.arc(236, py + 17, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Glistening stylized water caustics & scrolling ripple crests
  const waterWaveTex = makeTex((ctx) => {
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, 256, 256);
    // Soft deep-water gradient cells
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(14,165,233,0.42)' : 'rgba(2,132,199,0.5)';
      ctx.beginPath();
      ctx.ellipse((i * 71) % 256, (i * 109) % 256, 38 + (i % 3) * 14, 18 + (i % 2) * 8, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp specular caustic ribbons
    ctx.strokeStyle = 'rgba(186,230,253,0.68)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
      const y = (i * 22) % 256;
      const x = (i * 57) % 180;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 28, y - 7, x + 56, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,249,255,0.78)';
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      ctx.roundRect((i * 67 + 16) % 236, (i * 41 + 8) % 250, 18, 3, 2);
      ctx.fill();
    }
  }, 1, 1);

  // Subtle organic ground height bump map (adds crisp sunlight relief)
  const terrainBumpTex = makeTex((ctx) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
      const v = 96 + ((i * 29) % 64);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc((i * 43) % 256, (i * 83) % 256, 3 + (i % 6), 0, Math.PI * 2);
      ctx.fill();
    }
  }, 38, 38, true);

  // Cobblestone bump map so sun catches rounded stone bevels
  const stoneBumpTex = makeTex((ctx) => {
    ctx.fillStyle = '#303030';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * 32;
      for (let col = -1; col < 5; col++) {
        ctx.fillStyle = '#d8d8d8';
        ctx.beginPath();
        ctx.roundRect(col * 64 + off + 4, row * 64 + 4, 56, 56, 10);
        ctx.fill();
      }
    }
  }, 1, 1, true);

  // Water ripple bump map for crisp specular sky glints
  const waterBumpTex = makeTex((ctx) => {
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#e5e5e5';
    ctx.lineWidth = 5;
    for (let i = 0; i < 24; i++) {
      const y = (i * 20) % 256;
      const x = (i * 53) % 190;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 28, y - 8, x + 56, y);
      ctx.stroke();
    }
  }, 1, 1, true);

  _cachedTerrainTex = {
    dirtPathTex,
    stoneRoadTex,
    sandTex,
    woodPlankTex,
    waterWaveTex,
    terrainBumpTex,
    stoneBumpTex,
    waterBumpTex,
  };
  return _cachedTerrainTex;
}

export function createBattleFloorTexture(
  baseColor: string,
  accentColor: string,
  ringColorHex: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const ringCol = `#${ringColorHex.toString(16).padStart(6, '0')}`;

  // Radial stadium floor gradient
  const grad = ctx.createRadialGradient(256, 256, 36, 256, 256, 256);
  grad.addColorStop(0, accentColor);
  grad.addColorStop(0.68, baseColor);
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle surface grain
  ctx.globalAlpha = 0.14;
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#0f172a';
    ctx.beginPath();
    ctx.arc((i * 89) % 512, (i * 137) % 512, 2 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.85;

  // Classic modern Pokémon stadium court markings
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 212, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = ringCol;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();

  // Center line & Poké-court circle
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(44, 256);
  ctx.lineTo(468, 256);
  ctx.stroke();

  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.arc(256, 256, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.beginPath();
  ctx.arc(256, 256, 18, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLabelSprite(text: string, color = '#f8fafc', bg = 'rgba(15,23,42,0.85)'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.font = 'bold 26px Outfit, sans-serif';
  const metrics = ctx.measureText(text);
  const w = Math.min(244, Math.max(88, metrics.width + 28));
  const x = (256 - w) / 2;

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x, 12, w, 40, 12);
  ctx.fill();

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
}

let _cachedPcScreenTex: THREE.CanvasTexture | null = null;

export function createPcScreenCanvasTexture(maxAnisotropy: number): THREE.CanvasTexture {
  if (_cachedPcScreenTex) return _cachedPcScreenTex;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, '#082f49');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 192);

  // Header strip
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 256, 30);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 16px Outfit, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PC BOX · STORAGE', 12, 16);

  // Poké Box grid slots
  const boxColors = ['#38bdf8', '#facc15', '#34d399', '#f472b6', '#a78bfa', '#fb923c'];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const sx = 14 + col * 47;
      const sy = 44 + row * 46;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sx, sy, 39, 38, 6);
      ctx.fill();
      ctx.stroke();

      // Mini creature badge inside occupied slots
      if ((row * 5 + col) % 2 === 0 || (row === 1 && col === 2)) {
        ctx.fillStyle = boxColors[(row * 5 + col) % boxColors.length];
        ctx.beginPath();
        ctx.arc(sx + 19.5, sy + 19, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx + 16.5, sy + 16, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Subtle holographic scanlines
  ctx.fillStyle = 'rgba(186, 230, 253, 0.08)';
  for (let y = 0; y < 192; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  _cachedPcScreenTex = tex;
  return tex;
}

export interface SkyDomeUniforms {
  uTopColor: { value: THREE.Color };
  uHorizonColor: { value: THREE.Color };
  uBottomColor: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uStarIntensity: { value: number };
  uTime: { value: number };
}

export function createSkyDomeMaterial(): {
  material: THREE.ShaderMaterial;
  uniforms: SkyDomeUniforms;
} {
  const uniforms: SkyDomeUniforms = {
    uTopColor: { value: new THREE.Color(0x0284c7) },
    uHorizonColor: { value: new THREE.Color(0xbae6fd) },
    uBottomColor: { value: new THREE.Color(0x4d7c0f) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.52).normalize() },
    uSunColor: { value: new THREE.Color(0xfef9c3) },
    uStarIntensity: { value: 0.0 },
    uTime: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uStarIntensity;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;
        vec3 skyCol = mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55));
        skyCol = mix(skyCol, uBottomColor, smoothstep(0.0, -0.25, h));

        // Atmospheric Rayleigh sun/moon halo + crisp disc
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        skyCol += uSunColor * pow(sunAmt, 12.0) * 0.35;
        skyCol += uSunColor * pow(sunAmt, 140.0) * 1.15;

        // Subtle animated atmospheric wispy bands
        float band = sin(dir.x * 7.0 + uTime * 0.08 + dir.z * 5.0) * 0.5 + 0.5;
        skyCol += uHorizonColor * band * 0.04 * (1.0 - smoothstep(0.05, 0.55, abs(h)));

        // Night / cavern twinkling stars
        if (uStarIntensity > 0.01 && h > 0.04) {
          vec3 grid = floor(dir * 125.0);
          float rnd = hash31(grid);
          if (rnd > 0.992) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 3.5 + rnd * 120.0);
            skyCol += vec3(0.95, 0.98, 1.0) * uStarIntensity * twinkle * smoothstep(0.04, 0.25, h);
          }
        }

        gl_FragColor = vec4(skyCol, 1.0);
      }
    `,
  });

  return { material, uniforms };
}

