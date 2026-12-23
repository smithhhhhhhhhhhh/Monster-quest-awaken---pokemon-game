import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { ELEMENT_META } from '../data/elements';
import { MONSTER_SPECIES, SPECIES_BY_ID } from '../data/monsters';
import { ZONES } from '../data/worldData';
import {
  ElementType,
  GraphicsQualitySetting,
  NpcDef,
  PlayerCustomization,
  WorldItemDef,
  ZoneDef,
  ZoneId,
} from '../types/game';
import { getOverworldSpritePngUrl } from '../data/pokemonSprites';
import { drawMonsterCanvas } from '../phaser/pixelSprites';
import {
  AnimatedActor3D,
  animateCharacter3D,
  Bicycle3DRig,
  buildBicycle3D,
  buildBuildingBlock3D,
  buildBush3D,
  buildCaptureCapsule3D,
  buildCar3D,
  buildCaveArch3D,
  buildCharacter3D,
  buildCityPokeCenterBuilding3D,
  buildCityTower3D,
  buildEmeraldHouseBuilding3D,
  buildGymBuilding3D,
  buildHealPad3D,
  buildInteriorRoom3D,
  buildItemCapsule3D,
  buildLandmarkGym3D,
  buildMountainCliff3D,
  buildObstacle3D,
  buildParkBench3D,
  buildPokeMart3D,
  buildPokemonCenter3D,
  buildPortalGate3D,
  buildStreetLamp3D,
  buildWaterfall3D,
  Car3DRig,
} from './models3d';
import {
  BIOME_3D,
  createBattleFloorTexture,
  createContactShadowTexture,
  createGroundCanvasTexture,
  createLabelSprite,
  createSkyDomeMaterial,
  getRoadAndTerrainTextures,
  SkyDomeUniforms,
  TerrainTextures3D,
} from './textures3d';

const CELL = 2.0;

// Reusable math helpers (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

// Face-to-face 3D showdown coordinates
const ARENA_PLAYER_POS = new THREE.Vector3(-1.85, 0, 0.25);
const ARENA_ENEMY_POS = new THREE.Vector3(1.85, 0, -0.25);
const ARENA_DX = ARENA_ENEMY_POS.x - ARENA_PLAYER_POS.x;
const ARENA_DZ = ARENA_ENEMY_POS.z - ARENA_PLAYER_POS.z;
const ARENA_DIST = Math.hypot(ARENA_DX, ARENA_DZ);
const ARENA_DIR_X = ARENA_DX / ARENA_DIST;
const ARENA_DIR_Z = ARENA_DZ / ARENA_DIST;
const ARENA_PLAYER_YAW = Math.atan2(ARENA_DX, ARENA_DZ);
const ARENA_ENEMY_YAW = Math.atan2(-ARENA_DX, -ARENA_DZ);

export interface World3DBridgeState {
  zoneId: ZoneId;
  playerX: number;
  playerY: number;
  playerCustomization: PlayerCustomization;
  companionSpeciesId: number;
  companionShiny?: boolean;
  collectedWorldItems: string[];
  badgesCount: number;
  defeatedTrainers: string[];
  paused: boolean;
  showFollower?: boolean;
  dynamicDayNight?: boolean;
  graphicsQuality?: GraphicsQualitySetting;
}

export type ResolvedGraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export function detectOptimalGraphicsQuality(isSoftwareGl = false): ResolvedGraphicsQuality {
  if (isSoftwareGl) return 'low';
  if (typeof navigator === 'undefined') return 'high';
  const mobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
  if (mobile) {
    return cores >= 8 && mem >= 6 ? 'high' : cores >= 4 && mem >= 4 ? 'medium' : 'low';
  }
  return cores >= 8 && mem >= 8 ? 'ultra' : cores >= 4 ? 'high' : 'medium';
}

export interface Arena3DState {
  mode: 'overworld' | 'battle' | 'catch';
  biome: ZoneDef['biome'];
  playerSpeciesId?: number;
  playerShiny?: boolean;
  enemySpeciesId?: number;
  enemyShiny?: boolean;
  catchPhase?: 'aim' | 'throwing' | 'wobbling' | 'caught' | 'broke_free';
  catchBallColor?: string;
  catchTargetX?: number; // -1..1
}

export interface ArenaAttackFXPayload {
  attackerSide: 'player' | 'enemy';
  moveId?: string;
  element: ElementType;
  category: 'Physical' | 'Special' | 'Status';
  isHeal?: boolean;
  isBoost?: boolean;
  effectiveness?: number;
  critical?: boolean;
  missed?: boolean;
}

interface ArenaFXItem {
  obj?: THREE.Object3D;
  age: number;
  maxAge: number;
  kind: 'projectile' | 'ring' | 'particle' | 'slash' | 'pillar' | 'dome' | 'aura' | 'elementGroup' | 'delayed';
  start?: THREE.Vector3;
  end?: THREE.Vector3;
  vel?: THREE.Vector3;
  gravity?: number;
  baseScale?: number;
  endScale?: number;
  spin?: number;
  trailCol?: number;
  trailAccum?: number;
  riseSpeed?: number;
  onComplete?: () => void;
}

export type VehicleMode = 'foot' | 'bike' | 'car';

export interface World3DCallbacks {
  onZoneChanged: (zoneId: ZoneId, x: number, y: number) => void;
  onZoneTransition?: (targetLabel: string, enteringBuilding: boolean) => void;
  onPlayerMoved: (x: number, y: number) => void;
  onInteractNpc: (npc: NpcDef) => void;
  onPickupItem: (item: WorldItemDef) => void;
  onWildEncounter: (speciesId: number, level: number, entityId: string) => void;
  onHealPad: () => void;
  onPortalBlocked: (message: string) => void;
  onPauseRequest: () => void;
  onMapRequest: () => void;
  onInteractHintChange: (hint: string | null) => void;
  onCompanionReactionChange: (symbol: string | null) => void;
  onEnvironmentChange?: (timeLabel: string, weatherLabel: string, seasonLabel: string) => void;
  onVehicleChange?: (mode: VehicleMode) => void;
}

interface RoamingWild3D {
  id: string;
  speciesId: number;
  level: number;
  group: THREE.Group;
  targetX: number;
  targetZ: number;
  homeX: number;
  homeZ: number;
  moveTimer: number;
  restTimer: number;
  phase: number;
  movementKind: 'ground' | 'flying' | 'aquatic';
  temperament: 'timid' | 'curious' | 'bold';
  speed: number;
  baseY: number;
  facingSign: number;
}

interface GrassShaderUniforms {
  uTime: { value: number };
  uWindStrength: { value: number };
  uShakePoints: { value: THREE.Vector4[] };
}

type DynamicWeatherKind = 'clear' | 'leaves' | 'sparkles' | 'sparks' | 'rain' | 'storm' | 'sand' | 'snow' | 'embers';
export type SeasonKind = 'spring' | 'summer' | 'autumn' | 'winter';

const SEASON_ORDER: SeasonKind[] = ['spring', 'summer', 'autumn', 'winter'];
const SEASON_DURATION_SEC = 90;

interface SeasonProfile {
  label: string;
  skyTint: number;
  skyBlend: number;
  fogTint: number;
  fogBlend: number;
  sunTint: number;
  sunBlend: number;
  groundTint: number;
  groundBlend: number;
  grassTint: number;
  grassBlend: number;
  foliageBase: number;
  foliageTop: number;
  foliageBlend: number;
  windBase: number;
  cloudOpacity: number;
  particleColors: number[];
  particleCount: number;
  particleSize: number;
  particleOpacity: number;
  particleVx: number;
  particleVy: number;
  particleVz: number;
  particleDriftAmp: number;
}

const SEASON_PROFILES: Record<SeasonKind, SeasonProfile> = {
  spring: {
    label: 'Spring',
    skyTint: 0xfce7f3,
    skyBlend: 0.22,
    fogTint: 0xfbcfe8,
    fogBlend: 0.14,
    sunTint: 0xfff1f2,
    sunBlend: 0.2,
    groundTint: 0xd9f99d,
    groundBlend: 0.28,
    grassTint: 0x4ade80,
    grassBlend: 0.36,
    foliageBase: 0x16a34a,
    foliageTop: 0xf9a8d4, // Blossom canopy blush
    foliageBlend: 0.58,
    windBase: 1.15,
    cloudOpacity: 0.52,
    particleColors: [0xf9a8d4, 0xfbcfe8, 0xfef2f2, 0xfda4af],
    particleCount: 110,
    particleSize: 0.28,
    particleOpacity: 0.85,
    particleVx: 1.8,
    particleVy: -0.95,
    particleVz: 0.65,
    particleDriftAmp: 0.75,
  },
  summer: {
    label: 'Summer',
    skyTint: 0x38bdf8,
    skyBlend: 0.18,
    fogTint: 0xbae6fd,
    fogBlend: 0.1,
    sunTint: 0xfef08a,
    sunBlend: 0.28,
    groundTint: 0x86efac,
    groundBlend: 0.2,
    grassTint: 0x22c55e,
    grassBlend: 0.28,
    foliageBase: 0x15803d,
    foliageTop: 0x4ade80,
    foliageBlend: 0.38,
    windBase: 0.95,
    cloudOpacity: 0.45,
    particleColors: [0xfef08a, 0xfde047, 0xd9f99d, 0xffffff],
    particleCount: 80,
    particleSize: 0.18,
    particleOpacity: 0.72,
    particleVx: 1.1,
    particleVy: 0.22,
    particleVz: 0.35,
    particleDriftAmp: 0.55,
  },
  autumn: {
    label: 'Autumn',
    skyTint: 0xfdba74,
    skyBlend: 0.26,
    fogTint: 0xfed7aa,
    fogBlend: 0.22,
    sunTint: 0xfb923c,
    sunBlend: 0.35,
    groundTint: 0xd97706,
    groundBlend: 0.26,
    grassTint: 0xea580c,
    grassBlend: 0.48,
    foliageBase: 0xc2410c,
    foliageTop: 0xf59e0b,
    foliageBlend: 0.78,
    windBase: 1.5,
    cloudOpacity: 0.58,
    particleColors: [0xef4444, 0xf97316, 0xfacc15, 0xb45309],
    particleCount: 130,
    particleSize: 0.3,
    particleOpacity: 0.9,
    particleVx: 2.8,
    particleVy: -1.45,
    particleVz: 0.95,
    particleDriftAmp: 1.05,
  },
  winter: {
    label: 'Winter',
    skyTint: 0xdbeafe,
    skyBlend: 0.36,
    fogTint: 0xe0f2fe,
    fogBlend: 0.34,
    sunTint: 0xbfdbfe,
    sunBlend: 0.4,
    groundTint: 0xe2e8f0,
    groundBlend: 0.62,
    grassTint: 0xcbd5e1,
    grassBlend: 0.64,
    foliageBase: 0x64748b,
    foliageTop: 0xf8fafc,
    foliageBlend: 0.72,
    windBase: 1.6,
    cloudOpacity: 0.64,
    particleColors: [0xffffff, 0xe0f2fe, 0xbae6fd, 0xf1f5f9],
    particleCount: 180,
    particleSize: 0.24,
    particleOpacity: 0.9,
    particleVx: 2.1,
    particleVy: -1.75,
    particleVz: 0.85,
    particleDriftAmp: 0.85,
  },
};

export class World3DEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private isSoftwareGl: boolean;
  private envTexture: THREE.Texture;
  private contactShadowTex: THREE.Texture;

  private overworldScene: THREE.Scene;
  private overworldCamera: THREE.PerspectiveCamera;
  private overworldSkyDome: THREE.Mesh;
  private overworldSkyUniforms: SkyDomeUniforms;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private zoneGroup: THREE.Group;

  // Arena Scene for 3D Battles & Catching
  private arenaScene: THREE.Scene;
  private arenaCamera: THREE.PerspectiveCamera;
  private arenaSkyDome: THREE.Mesh;
  private arenaSkyUniforms: SkyDomeUniforms;
  private arenaStageGroup: THREE.Group;
  private arenaFloorTex: THREE.CanvasTexture | null = null;
  private arenaPlayerGroup: THREE.Group | null = null;
  private arenaEnemyGroup: THREE.Group | null = null;
  private arenaCapsuleGroup: THREE.Group | null = null;
  private arenaPlayerPadRing: THREE.Mesh | null = null;
  private arenaEnemyPadRing: THREE.Mesh | null = null;
  private arenaImpactLight: THREE.PointLight;
  private arenaFxList: ArenaFXItem[] = [];
  private arenaPlayerLunge = 0;
  private arenaEnemyLunge = 0;
  private arenaPlayerFlash = 0;
  private arenaEnemyFlash = 0;
  private arenaPlayerRecoil = 0;
  private arenaEnemyRecoil = 0;
  private arenaShake = 0;
  private arenaCamFocus = new THREE.Vector2(0, 0);
  private arenaCamZoom = 0;
  private arenaState: Arena3DState = { mode: 'overworld', biome: 'town' };
  private spriteTexCache = new Map<string, THREE.Texture>();
  private spritePendingSprites = new Map<string, THREE.Sprite[]>();
  private failedSpriteCacheKeys = new Set<string>();
  private loadedSpriteCacheKeys = new Set<string>();
  private loadingSpriteCacheKeys = new Set<string>();
  private overworldSpriteLoadCount = 0;
  private readonly isMobile =
    typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  private textureLoader = (() => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    return loader;
  })();

  private callbacks: World3DCallbacks;
  private state: World3DBridgeState;

  private playerActor: AnimatedActor3D | null = null;
  private playerBikeRig: Bicycle3DRig | null = null;
  private playerCarRig: Car3DRig | null = null;
  private vehicleMode: VehicleMode = 'foot';
  private vehicleWheelSpin = 0;
  private companionGroup: THREE.Group | null = null;
  private playerPos = new THREE.Vector3(28, 0, 22);
  private playerYaw = 0;
  private walkPhase = 0;
  private stepSoundTimer = 0;
  private trail: Array<{ x: number; z: number; yaw: number }> = [];

  // Camera orbit & zoom
  private camYaw = 0;
  private camDist = 11.5;
  private camHeight = 8.4;
  private camPresetIdx = 0;
  private isRightDragging = false;
  private lastPointerX = 0;

  // Dynamic zone entities & environment effects
  private npcEntries: Array<{ npc: NpcDef; actor: AnimatedActor3D; label?: THREE.Sprite }> = [];
  private itemEntries: Array<{ item: WorldItemDef; group: THREE.Group }> = [];
  private healRings: THREE.Mesh[] = [];
  private wildMonsters: RoamingWild3D[] = [];
  private trafficCars: Array<{
    rig: Car3DRig;
    minX: number;
    maxX: number;
    z: number;
    speed: number;
    dir: 1 | -1;
  }> = [];
  private weatherPoints: THREE.Points | null = null;
  private weatherVel = new THREE.Vector3(0, -1, 0);
  private terrainTextures: TerrainTextures3D | null = null;
  private animatedWaterTex: THREE.Texture | null = null;
  private animatedWaterBumpTex: THREE.Texture | null = null;
  private waterInstancedMesh: THREE.InstancedMesh | null = null;
  private ambientBirds: Array<{
    group: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    cx: number;
    cz: number;
    radius: number;
    height: number;
    speed: number;
    angle: number;
    flapOffset: number;
  }> = [];
  private activeQuality: ResolvedGraphicsQuality = 'high';
  private waterfalls: Array<{ streamTex: THREE.Texture; foamRing: THREE.Mesh }> = [];
  private grassUniforms: GrassShaderUniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 1.0 },
    uShakePoints: {
      value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -100, 0, 0)),
    },
  };
  private cloudsMesh: THREE.InstancedMesh | null = null;
  private cloudShadowMesh: THREE.InstancedMesh | null = null;
  private cloudData: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; spd: number }> = [];
  private windRibbonsMesh: THREE.InstancedMesh | null = null;
  private windRibbonData: Array<{
    x: number;
    y: number;
    z: number;
    len: number;
    spd: number;
    phase: number;
    amp: number;
  }> = [];
  private windRibbonTex: THREE.CanvasTexture | null = null;
  private cloudShadowTex: THREE.CanvasTexture | null = null;
  private softParticleTex: THREE.CanvasTexture | null = null;
  private seasonPoints: THREE.Points | null = null;
  private seasonParticlePhases: Float32Array = new Float32Array(0);
  private season: SeasonKind = 'spring';
  private seasonTimer = SEASON_DURATION_SEC;
  private seasonalGroundMat: THREE.MeshStandardMaterial | null = null;
  private seasonalGrassMat: THREE.MeshStandardMaterial | null = null;
  private seasonalPeakMat: THREE.MeshStandardMaterial | null = null;
  private seasonalFoliageEntries: Array<{
    mat: THREE.MeshStandardMaterial;
    baseColor: THREE.Color;
    kind: 'base' | 'top';
  }> = [];
  private seasonalBaseGroundTint = new THREE.Color(0xffffff);
  private seasonalBaseGrassColor = new THREE.Color(0x22c55e);
  private seasonalBasePeakColor = new THREE.Color(0x166534);
  private sunShadowShift = new THREE.Vector2(0, 0);
  private windAngle = 0.28;
  private windGustPhase = 0;

  // Dynamic Day/Night Cycle & Weather State
  private dayTime = 0.38; // 0..1 (0.38 = sunny morning/day)
  private activeWeather: DynamicWeatherKind = 'clear';
  private weatherSwitchTimer = 42;
  private lightningTimer = 7;
  private lightningFlash = 0;
  private lastEnvEmitKey = '';

  // Input, Jump, Partner State Machine & BFS Buffers
  private heldKeys = new Set<string>();
  private virtualMove = { dx: 0, dy: 0, sprint: false };
  private jumpY = 0;
  private jumpVel = 0;
  private playerIdleTimer = 0;
  private companionJumpY = 0;
  private companionJumpVel = 0;
  private companionHappyTimer = 0;
  private companionSleepZzzTimer = 0;
  private companionFacingSign = 1;
  private companionWalkPhase = 0;
  private navParent = new Int32Array(0);
  private navVisitedStamp = new Int32Array(0);
  private navQueue = new Int32Array(0);
  private navStamp = 0;

  private portalCooldown = 0;
  private encounterCooldown = 0;
  private tallGrassSteps = 0;
  private nextGrassEncounterAt = 11;
  private lastHealTileKey = '';
  private lastExteriorEntry: { zoneId: ZoneId; x: number; y: number } | null = null;
  private lastHint = '';
  private reactionTimer = 0;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialState: World3DBridgeState,
    callbacks: World3DCallbacks
  ) {
    this.container = container;
    this.state = { ...initialState };
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Studio environment reflection
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.contactShadowTex = createContactShadowTexture();

    // Overworld Scene
    this.overworldScene = new THREE.Scene();
    this.overworldScene.environment = this.envTexture;
    this.zoneGroup = new THREE.Group();
    this.overworldScene.add(this.zoneGroup);

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.overworldCamera = new THREE.PerspectiveCamera(48, aspect, 0.3, 210);

    // Real atmospheric Rayleigh gradient sky dome (sunrise, daylight, sunset, moonlit stars)
    const ovSky = createSkyDomeMaterial();
    this.overworldSkyUniforms = ovSky.uniforms;
    this.overworldSkyDome = new THREE.Mesh(new THREE.SphereGeometry(145, 24, 16), ovSky.material);
    this.overworldSkyDome.frustumCulled = false;
    this.overworldScene.add(this.overworldSkyDome);

    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x4d7c0f, 0.85);
    this.overworldScene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7ed, 1.72);
    this.sunLight.position.set(16, 26, 14);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      const d = 24;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 85;
      this.sunLight.shadow.bias = -0.00035;
      this.sunLight.shadow.normalBias = 0.024;
      this.sunLight.shadow.radius = 2.6;
    }
    this.overworldScene.add(this.sunLight);
    this.overworldScene.add(this.sunLight.target);

    // Arena Scene (for 3D Battle & 3D Catch)
    this.arenaScene = new THREE.Scene();
    this.arenaScene.environment = this.envTexture;
    this.arenaScene.background = new THREE.Color(0x0f172a);
    this.arenaScene.fog = new THREE.FogExp2(0x0f172a, 0.015);
    this.arenaCamera = new THREE.PerspectiveCamera(46, aspect, 0.2, 110);
    this.arenaCamera.position.set(0, 2.5, 7.0);
    this.arenaCamera.lookAt(0, 0.9, 0);

    // Atmospheric battle stadium sky dome
    const arSky = createSkyDomeMaterial();
    this.arenaSkyUniforms = arSky.uniforms;
    this.arenaSkyDome = new THREE.Mesh(new THREE.SphereGeometry(68, 22, 14), arSky.material);
    this.arenaSkyDome.frustumCulled = false;
    this.arenaScene.add(this.arenaSkyDome);

    const arenaHemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.12);
    const arenaKey = new THREE.DirectionalLight(0xfffbeb, 2.2);
    arenaKey.position.set(4, 10, 8);
    const arenaRim = new THREE.DirectionalLight(0x38bdf8, 1.05);
    arenaRim.position.set(-6, 5, -5);
    this.arenaImpactLight = new THREE.PointLight(0xfef08a, 0, 18, 1.5);
    this.arenaImpactLight.position.set(0, 2.2, 0);
    this.arenaScene.add(arenaHemi, arenaKey, arenaRim, this.arenaImpactLight);

    this.arenaStageGroup = new THREE.Group();
    this.arenaScene.add(this.arenaStageGroup);

    // Apply initial graphics quality preset (Auto-detects device tier unless specified)
    this.applyGraphicsQuality(this.state.graphicsQuality ?? 'auto');

    // Build Player & Companion
    this.buildPlayerAndCompanion();

    // Load initial zone
    this.loadZone(this.state.zoneId, this.state.playerX, this.state.playerY);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.overworldScene, this.overworldCamera);
    }

    // Bind events
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);

    this.clock.start();
    this.tick();
  }

  private buildOverworldMonsterSprite3D(speciesId: number, isShiny: boolean): THREE.Group {
    const group = new THREE.Group();

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.45),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    group.add(shadow);

    const primaryUrl = getOverworldSpritePngUrl(speciesId, isShiny);
    const cacheKey = `${speciesId}:${isShiny ? 's' : 'n'}`;
    const existingTex = this.spriteTexCache.get(cacheKey);

    const applyTexSettings = (t: THREE.Texture) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.NearestFilter;
      t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      t.needsUpdate = true;
    };

    const mat = new THREE.SpriteMaterial({
      map: existingTex ?? undefined,
      transparent: true,
      alphaTest: 0.06,
      opacity: existingTex ? 1 : 0,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.9, 1.9, 1);
    sprite.position.y = 0.95;
    sprite.renderOrder = 2;
    sprite.visible = Boolean(existingTex);
    group.add(sprite);

    // If the final immutable texture isn't cached yet, keep the sprite hidden until it resolves
    // so the Pokémon never renders as a blocky placeholder and then morphs into a different look.
    if (!existingTex) {
      let pending = this.spritePendingSprites.get(cacheKey);
      if (!pending) {
        pending = [];
        this.spritePendingSprites.set(cacheKey, pending);
      }
      pending.push(sprite);

      if (!this.loadingSpriteCacheKeys.has(cacheKey)) {
        this.loadingSpriteCacheKeys.add(cacheKey);
        let settled = false;

        const finalizeTexture = (finalTex: THREE.Texture, isRemote: boolean) => {
          if (settled || this.disposed) {
            finalTex.dispose();
            return;
          }
          settled = true;
          this.loadingSpriteCacheKeys.delete(cacheKey);
          applyTexSettings(finalTex);
          this.spriteTexCache.set(cacheKey, finalTex);
          if (isRemote) {
            this.loadedSpriteCacheKeys.add(cacheKey);
            this.overworldSpriteLoadCount++;
          } else {
            this.failedSpriteCacheKeys.add(cacheKey);
          }

          const waiters = this.spritePendingSprites.get(cacheKey) ?? [];
          this.spritePendingSprites.delete(cacheKey);
          for (const w of waiters) {
            if (!w.parent) continue;
            const wm = w.material as THREE.SpriteMaterial;
            wm.map = finalTex;
            wm.opacity = 1;
            wm.needsUpdate = true;
            w.visible = true;
          }
        };

        const useLocalFallback = () => {
          if (settled || this.disposed) return;
          const localCanvas = drawMonsterCanvas(speciesId, isShiny);
          const fallbackTex = new THREE.CanvasTexture(localCanvas);
          finalizeTexture(fallbackTex, false);
        };

        const safetyTimer = window.setTimeout(useLocalFallback, 10000);

        const remoteImg = new Image();
        remoteImg.crossOrigin = 'anonymous';
        remoteImg.referrerPolicy = 'no-referrer';
        remoteImg.onload = () => {
          window.clearTimeout(safetyTimer);
          if (settled || this.disposed) return;
          if (remoteImg.naturalWidth > 0) {
            const remoteTex = new THREE.Texture(remoteImg);
            finalizeTexture(remoteTex, true);
          } else {
            useLocalFallback();
          }
        };
        remoteImg.onerror = () => {
          window.clearTimeout(safetyTimer);
          useLocalFallback();
        };
        remoteImg.src = primaryUrl;
      }
    }

    group.userData.sprite = sprite;
    group.userData.shadow = shadow;
    group.userData.spriteCacheKey = cacheKey;
    return group;
  }

  private attachVehicleRigsToPlayer(): void {
    if (!this.playerActor) return;
    this.playerBikeRig = buildBicycle3D(0xef4444);
    this.playerBikeRig.group.visible = this.vehicleMode === 'bike';
    this.playerActor.root.add(this.playerBikeRig.group);

    this.playerCarRig = buildCar3D(0xe11d48, 'sedan');
    this.playerCarRig.group.visible = this.vehicleMode === 'car';
    this.playerActor.root.add(this.playerCarRig.group);

    this.syncPlayerVehicleVisibility();
  }

  private syncPlayerVehicleVisibility(): void {
    if (!this.playerActor) return;
    if (this.playerBikeRig) this.playerBikeRig.group.visible = this.vehicleMode === 'bike';
    if (this.playerCarRig) this.playerCarRig.group.visible = this.vehicleMode === 'car';
    if (this.playerActor.body) {
      this.playerActor.body.visible = this.vehicleMode !== 'car';
      this.playerActor.body.position.y = this.vehicleMode === 'bike' ? 0.38 : 0;
    }
    if (this.playerActor.shadow) {
      this.playerActor.shadow.scale.setScalar(
        this.vehicleMode === 'car' ? 1.85 : this.vehicleMode === 'bike' ? 1.25 : 1.0
      );
    }
  }

  public setVehicleMode(mode: VehicleMode): VehicleMode {
    this.vehicleMode = mode;
    this.syncPlayerVehicleVisibility();
    this.callbacks.onVehicleChange?.(mode);
    soundEngine.playUiClick();
    if (mode === 'bike') this.showCompanionReaction('»');
    else if (mode === 'car') this.showCompanionReaction('⚡');
    return mode;
  }

  public cycleVehicleMode(): VehicleMode {
    const order: VehicleMode[] = ['foot', 'bike', 'car'];
    const next = order[(order.indexOf(this.vehicleMode) + 1) % order.length];
    return this.setVehicleMode(next);
  }

  private createCustomizedPlayerActor() {
    const c = this.state.playerCustomization;
    return buildCharacter3D(
      c.hairColor || '#0F172A',
      c.outfitColor || '#2563EB',
      c.skinColor || '#FED7AA',
      c.gender || 'boy',
      this.contactShadowTex,
      c.accessory ?? 'cap',
      c.hairStyle,
      c.backpack ?? 'explorer'
    );
  }

  public interactWithCompanion(): void {
    if (!this.companionGroup || this.state.showFollower === false) return;
    this.companionHappyTimer = 1.6;
    this.companionJumpVel = 6.2;
    this.showCompanionReaction('♥');
  }

  private buildPlayerAndCompanion(): void {
    if (this.playerActor) this.overworldScene.remove(this.playerActor.root);
    if (this.companionGroup) this.overworldScene.remove(this.companionGroup);

    this.playerActor = this.createCustomizedPlayerActor();
    this.playerActor.root.position.copy(this.playerPos);
    this.playerActor.root.rotation.y = this.playerYaw;
    this.attachVehicleRigsToPlayer();
    this.overworldScene.add(this.playerActor.root);

    const sp = SPECIES_BY_ID[this.state.companionSpeciesId] || SPECIES_BY_ID[25] || SPECIES_BY_ID[1];
    this.companionGroup = this.buildOverworldMonsterSprite3D(sp.id, Boolean(this.state.companionShiny));
    this.companionGroup.visible = this.state.showFollower !== false;
    this.overworldScene.add(this.companionGroup);
  }

  private rebuildPlayerActor(): void {
    if (this.playerActor) this.overworldScene.remove(this.playerActor.root);
    this.playerActor = this.createCustomizedPlayerActor();
    this.playerActor.root.position.copy(this.playerPos);
    this.playerActor.root.rotation.y = this.playerYaw;
    this.attachVehicleRigsToPlayer();
    this.overworldScene.add(this.playerActor.root);
  }

  private rebuildCompanion(): void {
    if (this.companionGroup) {
      const prevPos = this.companionGroup.position.clone();
      this.overworldScene.remove(this.companionGroup);
      const sp = SPECIES_BY_ID[this.state.companionSpeciesId] || SPECIES_BY_ID[1];
      this.companionGroup = this.buildOverworldMonsterSprite3D(sp.id, Boolean(this.state.companionShiny));
      this.companionGroup.position.copy(prevPos);
      this.overworldScene.add(this.companionGroup);
    }
  }

  public updateBridgeState(next: Partial<World3DBridgeState>): void {
    const prevZone = this.state.zoneId;
    const prevComp = this.state.companionSpeciesId;
    const prevShiny = this.state.companionShiny;
    const prevCustom = this.state.playerCustomization;
    const prevCollected = this.state.collectedWorldItems;
    const prevDefeated = this.state.defeatedTrainers;
    const prevPaused = this.state.paused;

    this.state = { ...this.state, ...next };

    if (next.zoneId && next.zoneId !== prevZone) {
      this.loadZone(next.zoneId, next.playerX ?? this.state.playerX, next.playerY ?? this.state.playerY);
      return;
    }

    if (
      next.playerCustomization &&
      (next.playerCustomization.gender !== prevCustom.gender ||
        next.playerCustomization.hairColor !== prevCustom.hairColor ||
        next.playerCustomization.outfitColor !== prevCustom.outfitColor ||
        next.playerCustomization.skinColor !== prevCustom.skinColor ||
        next.playerCustomization.accessory !== prevCustom.accessory ||
        next.playerCustomization.hairStyle !== prevCustom.hairStyle ||
        next.playerCustomization.backpack !== prevCustom.backpack)
    ) {
      this.rebuildPlayerActor();
    }

    if ((next.companionSpeciesId && next.companionSpeciesId !== prevComp) || next.companionShiny !== prevShiny) {
      this.rebuildCompanion();
    }

    if (this.companionGroup && next.showFollower !== undefined) {
      this.companionGroup.visible = next.showFollower !== false;
    }

    if (next.graphicsQuality !== undefined) {
      this.applyGraphicsQuality(next.graphicsQuality);
    }

    // Resuming from battle / catch / menu: make sure partner starts at a valid walkable spot near player
    if (prevPaused && !this.state.paused && this.companionGroup) {
      const zone = ZONES[this.state.zoneId];
      if (zone) {
        const cx = this.companionGroup.position.x;
        const cz = this.companionGroup.position.z;
        const dPlayer = Math.hypot(this.playerPos.x - cx, this.playerPos.z - cz);
        if (!this.isCompanionSpotWalkable(zone, cx, cz) || dPlayer < 0.85 || dPlayer > 4.5) {
          this.placeCompanionSafelyNearPlayer(zone, true);
        }
      }
    }

    if (next.collectedWorldItems && next.collectedWorldItems !== prevCollected) {
      this.syncWorldItems();
    }

    if (next.defeatedTrainers && next.defeatedTrainers !== prevDefeated) {
      this.syncNpcLabels();
    }
  }

  public setArenaState(next: Arena3DState): void {
    const modeChanged = next.mode !== this.arenaState.mode;
    const speciesChanged =
      next.playerSpeciesId !== this.arenaState.playerSpeciesId ||
      next.enemySpeciesId !== this.arenaState.enemySpeciesId ||
      next.playerShiny !== this.arenaState.playerShiny ||
      next.enemyShiny !== this.arenaState.enemyShiny ||
      next.biome !== this.arenaState.biome;

    const capsuleChanged =
      next.catchPhase !== this.arenaState.catchPhase ||
      next.catchBallColor !== this.arenaState.catchBallColor;

    this.arenaState = { ...next };

    if (next.mode === 'overworld') return;

    if (modeChanged || speciesChanged) {
      this.rebuildArenaScene();
    }

    if (next.mode === 'catch' && (modeChanged || speciesChanged || capsuleChanged)) {
      this.syncCatchCapsuleMesh();
    }
  }

  public updateCatchVisual(
    phase: NonNullable<Arena3DState['catchPhase']>,
    ballColor: string,
    targetX: number
  ): void {
    const capsuleChanged =
      this.arenaState.catchPhase !== phase || this.arenaState.catchBallColor !== ballColor;
    this.arenaState.catchPhase = phase;
    this.arenaState.catchBallColor = ballColor;
    this.arenaState.catchTargetX = targetX;

    if (this.arenaState.mode === 'catch' && capsuleChanged) {
      this.syncCatchCapsuleMesh();
    }
  }

  private syncCatchCapsuleMesh(): void {
    if (this.arenaCapsuleGroup) {
      this.arenaStageGroup.remove(this.arenaCapsuleGroup);
      this.arenaCapsuleGroup = null;
    }

    const phase = this.arenaState.catchPhase;
    if (phase === 'throwing' || phase === 'wobbling' || phase === 'caught') {
      this.arenaCapsuleGroup = buildCaptureCapsule3D(this.arenaState.catchBallColor || '#EF4444');
      this.arenaCapsuleGroup.position.set(0, 0.9, 1.2);
      this.arenaStageGroup.add(this.arenaCapsuleGroup);
      if (this.arenaEnemyGroup && (phase === 'wobbling' || phase === 'caught')) {
        this.arenaEnemyGroup.visible = false;
      }
    } else if (this.arenaEnemyGroup) {
      this.arenaEnemyGroup.visible = true;
    }
  }

  public teleportToTile(zoneId: ZoneId, tx: number, ty: number): void {
    if (this.state.zoneId !== zoneId) {
      this.loadZone(zoneId, tx, ty);
      return;
    }
    const zone = ZONES[zoneId];
    const safe = this.clampToSafeTile(zone, tx, ty);
    this.state.playerX = safe.tx;
    this.state.playerY = safe.ty;
    this.playerPos.set(safe.tx * CELL + CELL / 2, 0, safe.ty * CELL + CELL / 2);
    if (this.playerActor) {
      this.playerActor.root.position.copy(this.playerPos);
    }
    this.placeCompanionSafelyNearPlayer(zone, false);
    this.trail = Array.from({ length: 18 }, () => ({
      x: this.playerPos.x,
      z: this.playerPos.z,
      yaw: this.playerYaw,
    }));
  }

  public triggerArenaAnim(side: 'player' | 'enemy', kind: 'lunge' | 'hit'): void {
    if (side === 'player') {
      if (kind === 'lunge') this.arenaPlayerLunge = 1;
      else {
        this.arenaPlayerFlash = 1;
        this.arenaPlayerRecoil = 1;
      }
    } else {
      if (kind === 'lunge') this.arenaEnemyLunge = 1;
      else {
        this.arenaEnemyFlash = 1;
        this.arenaEnemyRecoil = 1;
      }
    }
  }

  public triggerArenaStatusBurst(side: 'player' | 'enemy', colorHex = '#38BDF8'): void {
    const base =
      side === 'player'
        ? new THREE.Vector3(ARENA_PLAYER_POS.x, 0.12, ARENA_PLAYER_POS.z)
        : new THREE.Vector3(ARENA_ENEMY_POS.x, 0.12, ARENA_ENEMY_POS.z);
    const col = new THREE.Color(colorHex).getHex();
    this.spawnRingFX(base, col, 0.4, 2.2, 0.42);
    this.spawnAuraParticles(base, col, 14);
  }

  public triggerArenaAttackFX(payload: ArenaAttackFXPayload): void {
    const pAnchor = new THREE.Vector3(ARENA_PLAYER_POS.x, 0.9, ARENA_PLAYER_POS.z);
    const eAnchor = new THREE.Vector3(ARENA_ENEMY_POS.x, 0.9, ARENA_ENEMY_POS.z);
    const start = payload.attackerSide === 'player' ? pAnchor : eAnchor;
    const end = payload.attackerSide === 'player' ? eAnchor : pAnchor;
    const targetSide: 'player' | 'enemy' = payload.attackerSide === 'player' ? 'enemy' : 'player';
    const elemColorHex = ELEMENT_META[payload.element]?.color ?? '#FACC15';
    const col = new THREE.Color(elemColorHex).getHex();
    const lowPerf = this.isMobile || this.isSoftwareGl;

    // Self-targeted Heal / Boost / Status shield OR offensive status
    if (payload.category === 'Status') {
      if (payload.isHeal || payload.isBoost || (payload.isHeal !== false && payload.isBoost !== false)) {
        const auraCol = payload.isHeal ? 0x34d399 : payload.isBoost ? 0xfacc15 : col;
        const groundPos = new THREE.Vector3(start.x, 0.08, start.z);
        this.spawnRingFX(groundPos, auraCol, 0.35, 2.25, 0.55);
        this.spawnRingFX(new THREE.Vector3(start.x, 0.25, start.z), 0xffffff, 0.25, 1.7, 0.44);
        this.spawnAuraParticles(groundPos, auraCol, lowPerf ? 9 : 18);
        this.arenaImpactLight.color.setHex(auraCol);
        this.arenaImpactLight.position.set(start.x, 1.8, start.z);
        this.arenaImpactLight.intensity = 7;
        return;
      }
      // Offensive Status (Thunder Wave, Will-O-Wisp, Sleep Powder, Toxic, Hypnosis):
      const targetGround = new THREE.Vector3(end.x, 0.1, end.z);
      this.spawnRingFX(targetGround, col, 0.35, 2.3, 0.55);
      if (!payload.missed) {
        this.spawnAuraParticles(targetGround, col, lowPerf ? 8 : 15);
        this.spawnElementImpactFX(end, payload.element, col, false, payload.moveId);
        this.arenaImpactLight.color.setHex(col);
        this.arenaImpactLight.position.set(end.x, 1.6, end.z);
        this.arenaImpactLight.intensity = 8;
      }
      return;
    }

    const heavyMoves = new Set([
      'thunder',
      'thunderbolt',
      'thunder_lance',
      'storm_tempest',
      'flamethrower',
      'magma_burst',
      'fire_blast',
      'solar_flare',
      'hydro_pump',
      'hydro_cannon',
      'abyss_maelstrom',
      'surf',
      'tidal_surge',
      'solar_beam',
      'emerald_bloom',
      'forest_wrath',
      'blizzard',
      'blizzard_crown',
      'future_sight',
      'psychic',
      'astral_ruin',
      'earthquake',
      'tectonic_crush',
      'dragon_claw',
      'draco_meteor',
      'outrage',
      'shadow_ball',
      'shade_pulse',
      'hyper_beam',
      'volt_tackle',
      'close_combat',
      'brave_bird',
      'stone_edge',
      'moonblast',
    ]);
    const isFinisher = Boolean(payload.critical || (payload.effectiveness ?? 1) >= 1.5);
    const strongHit = Boolean(isFinisher || (payload.moveId && heavyMoves.has(payload.moveId)));
    const focusSign = targetSide === 'enemy' ? 1 : -1;

    if (payload.category === 'Physical') {
      // Strong lunge + camera focus punch + multi-arc slash + elemental burst
      if (payload.attackerSide === 'player') this.arenaPlayerLunge = 1.38;
      else this.arenaEnemyLunge = 1.38;
      this.arenaCamFocus.set(focusSign * 0.65, focusSign * -0.35);
      this.arenaCamZoom = isFinisher ? -1.05 : -0.7;

      this.arenaFxList.push({
        age: 0,
        maxAge: 0.16,
        kind: 'delayed',
        onComplete: () => {
          if (payload.missed) {
            this.spawnRingFX(new THREE.Vector3(end.x, 0.08, end.z), 0x94a3b8, 0.3, 1.3, 0.3);
            return;
          }
          this.triggerArenaAnim(targetSide, 'hit');
          this.arenaShake = isFinisher ? 0.56 : strongHit ? 0.42 : 0.24;
          this.arenaCamZoom = isFinisher ? -1.4 : strongHit ? -1.1 : -0.72;
          this.arenaImpactLight.color.setHex(col);
          this.arenaImpactLight.position.set(end.x, 1.85, end.z);
          this.arenaImpactLight.intensity = isFinisher ? 22 : strongHit ? 16 : 10;
          this.spawnSlashFX(end, col, strongHit ? 1.65 : 1.2);
          this.spawnImpactBurst(end, col, payload.element, strongHit, payload.moveId, isFinisher);
        },
      });
      return;
    }

    // Special projectile beam with charging flare & trailing particles
    if (payload.attackerSide === 'player') this.arenaPlayerLunge = 0.78;
    else this.arenaEnemyLunge = 0.78;
    this.arenaCamFocus.set(focusSign * -0.35, focusSign * 0.25);

    this.spawnRingFX(new THREE.Vector3(start.x, 0.08, start.z), col, 0.25, 1.8, 0.35);
    this.spawnAuraParticles(new THREE.Vector3(start.x, 0.15, start.z), col, lowPerf ? 4 : 8);

    const projGroup = this.buildElementProjectileMesh(payload.element, col);
    projGroup.position.copy(start);
    this.arenaStageGroup.add(projGroup);

    const impactEnd = payload.missed
      ? end.clone().add(new THREE.Vector3(0.95, 1.25, -0.85))
      : end.clone();

    this.arenaFxList.push({
      obj: projGroup,
      age: 0,
      maxAge: 0.28,
      kind: 'projectile',
      start: start.clone(),
      end: impactEnd,
      spin: 16,
      trailCol: col,
      trailAccum: 0,
      onComplete: () => {
        if (payload.missed) {
          this.spawnBurstParticles(impactEnd, 0x94a3b8, lowPerf ? 4 : 8, 2.2);
          return;
        }
        this.triggerArenaAnim(targetSide, 'hit');
        this.arenaCamFocus.set(focusSign * 0.9, focusSign * -0.45);
        this.arenaCamZoom = isFinisher ? -1.45 : strongHit ? -1.2 : -0.75;
        this.arenaShake = isFinisher ? 0.58 : strongHit ? 0.46 : 0.26;
        this.arenaImpactLight.color.setHex(col);
        this.arenaImpactLight.position.set(end.x, 1.9, end.z);
        this.arenaImpactLight.intensity = isFinisher ? 24 : strongHit ? 18 : 11;
        this.spawnImpactBurst(end, col, payload.element, strongHit, payload.moveId, isFinisher);
      },
    });
  }

  private buildElementProjectileMesh(element: ElementType, col: number): THREE.Group {
    const g = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glowMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.85,
      roughness: 0.18,
      transparent: true,
      opacity: 0.94,
    });

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), coreMat);
    g.add(core);

    switch (element) {
      case 'Electric': {
        const spike1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), glowMat);
        spike1.scale.set(0.55, 1.75, 0.55);
        const spike2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), glowMat);
        spike2.rotation.z = Math.PI / 2;
        spike2.scale.set(0.55, 1.75, 0.55);
        g.add(spike1, spike2);
        break;
      }
      case 'Fire': {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 12), glowMat);
        const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 7), glowMat);
        tongue.rotation.z = Math.PI / 2;
        g.add(orb, tongue);
        break;
      }
      case 'Water': {
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 14), glowMat);
        const waveRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.09, 8, 18), coreMat);
        waveRing.rotation.x = Math.PI / 2.2;
        g.add(sphere, waveRing);
        break;
      }
      case 'Grass':
      case 'Bug': {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 8, 18), glowMat);
        ring.rotation.x = Math.PI / 3;
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 16), glowMat);
        ring2.rotation.y = Math.PI / 2;
        g.add(ring, ring2);
        break;
      }
      case 'Ice':
      case 'Rock':
      case 'Ground': {
        for (let i = 0; i < 4; i++) {
          const shard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, element === 'Ice' ? 4 : 5), glowMat);
          const ang = (i / 4) * Math.PI * 2;
          shard.position.set(Math.cos(ang) * 0.28, Math.sin(ang) * 0.28, 0);
          shard.rotation.z = ang - Math.PI / 2;
          g.add(shard);
        }
        break;
      }
      case 'Flying': {
        const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.075, 8, 18, Math.PI * 1.2), coreMat);
        const trail = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 8, 16, Math.PI * 1.1), glowMat);
        trail.rotation.z = Math.PI / 2;
        g.add(crescent, trail);
        break;
      }
      case 'Psychic':
      case 'Fairy': {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.09, 10, 22), glowMat);
        const halo2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 18), coreMat);
        halo2.rotation.y = Math.PI / 2;
        g.add(halo, halo2);
        break;
      }
      case 'Poison': {
        for (let i = 0; i < 4; i++) {
          const glob = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), glowMat);
          const a = (i / 4) * Math.PI * 2;
          glob.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0);
          g.add(glob);
        }
        break;
      }
      case 'Ghost':
      case 'Dark': {
        const darkCore = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.44, 0),
          new THREE.MeshBasicMaterial({ color: 0x1e1b4b })
        );
        const aura = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 20), glowMat);
        g.add(darkCore, aura);
        break;
      }
      case 'Dragon': {
        const spiral1 = new THREE.Mesh(new THREE.TorusKnotGeometry(0.34, 0.08, 28, 6, 2, 3), glowMat);
        g.add(spiral1);
        break;
      }
      case 'Steel': {
        const blade = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), glowMat);
        blade.scale.set(1.5, 0.45, 0.65);
        const shine = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 8, 18), coreMat);
        g.add(blade, shine);
        break;
      }
      case 'Fighting': {
        const punch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), glowMat);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.075, 8, 18), coreMat);
        g.add(punch, ring);
        break;
      }
      default: {
        // Normal
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), glowMat);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.07, 8, 18), coreMat);
        ring.rotation.x = Math.PI / 2.4;
        g.add(star, ring);
        break;
      }
    }

    return g;
  }

  private spawnSlashFX(center: THREE.Vector3, col: number, scale: number): void {
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i === 0 ? 0xffffff : col,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
      });
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.82 * scale, (0.09 - i * 0.015) * scale, 8, 22, Math.PI * 1.25),
        mat
      );
      arc.position.copy(center);
      arc.rotation.set(0.35 + i * 0.2, -0.4 + i * 0.35, (i - 1) * Math.PI * 0.32);
      this.arenaStageGroup.add(arc);
      this.arenaFxList.push({
        obj: arc,
        age: 0,
        maxAge: 0.32,
        kind: 'slash',
        baseScale: 0.65,
        endScale: 1.65,
      });
    }
  }

  private spawnRingFX(
    groundPos: THREE.Vector3,
    col: number,
    baseScale: number,
    endScale: number,
    maxAge: number
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.74, 28), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(groundPos);
    this.arenaStageGroup.add(ring);
    this.arenaFxList.push({
      obj: ring,
      age: 0,
      maxAge,
      kind: 'ring',
      baseScale,
      endScale,
    });
  }

  private spawnDomeFX(center: THREE.Vector3, col: number, endScale: number, maxAge: number): void {
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 14), mat);
    dome.position.copy(center);
    this.arenaStageGroup.add(dome);
    this.arenaFxList.push({
      obj: dome,
      age: 0,
      maxAge,
      kind: 'dome',
      baseScale: 0.35,
      endScale,
    });
  }

  private spawnBurstParticles(center: THREE.Vector3, col: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : col,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat);
      mesh.position.copy(center);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.78;
      const spd = speed * (0.55 + Math.random() * 0.7);
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.sin(phi) * spd,
        Math.cos(phi) * spd + 1.9,
        Math.sin(theta) * Math.sin(phi) * spd
      );
      this.arenaStageGroup.add(mesh);
      this.arenaFxList.push({
        obj: mesh,
        age: 0,
        maxAge: 0.44 + Math.random() * 0.22,
        kind: 'particle',
        vel,
        gravity: 9.5,
        baseScale: 0.8 + Math.random() * 0.65,
      });
    }
  }

  private spawnAuraParticles(groundPos: THREE.Vector3, col: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : col,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mat);
      const ang = (i / count) * Math.PI * 2;
      const rad = 0.65 + (i % 3) * 0.25;
      mesh.position.set(groundPos.x + Math.cos(ang) * rad, 0.2 + (i % 4) * 0.18, groundPos.z + Math.sin(ang) * rad);
      this.arenaStageGroup.add(mesh);
      this.arenaFxList.push({
        obj: mesh,
        age: 0,
        maxAge: 0.62,
        kind: 'aura',
        vel: new THREE.Vector3(0, 2.4 + Math.random() * 1.1, 0),
        spin: 3.5,
      });
    }
  }

  private spawnElementImpactFX(
    center: THREE.Vector3,
    element: ElementType,
    col: number,
    strongHit: boolean,
    _moveId?: string
  ): void {
    const group = new THREE.Group();
    group.position.set(center.x, 0, center.z);
    const scaleBoost = strongHit ? 1.28 : 1.0;

    const makeFxMat = (hex: number, opacity = 0.9) =>
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

    if (element === 'Electric') {
      const boltMat = makeFxMat(0xfef08a, 0.98);
      const segs = 5;
      let curX = 0;
      let curZ = 0;
      for (let i = 0; i < segs; i++) {
        const nextX = i === segs - 1 ? 0 : i % 2 === 0 ? 0.36 : -0.36;
        const nextZ = i === segs - 1 ? 0 : i % 2 === 0 ? -0.22 : 0.22;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.35, 6), boltMat.clone());
        seg.position.set((curX + nextX) * 0.5, 5.6 - i * 1.15, (curZ + nextZ) * 0.5);
        seg.rotation.z = (nextX - curX) * 0.7;
        seg.rotation.x = (nextZ - curZ) * 0.7;
        group.add(seg);
        curX = nextX;
        curZ = nextZ;
      }
      this.arenaStageGroup.add(group);
      this.arenaFxList.push({
        obj: group,
        age: 0,
        maxAge: 0.36,
        kind: 'elementGroup',
        baseScale: scaleBoost,
        endScale: scaleBoost * 1.08,
        spin: 6,
      });
      return;
    }

    if (element === 'Fire') {
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.42, 1.9, 7),
          makeFxMat(i % 2 === 0 ? 0xf97316 : 0xfacc15, 0.88)
        );
        flame.position.set(Math.cos(ang) * 0.78, 0.95, Math.sin(ang) * 0.78);
        flame.rotation.z = -Math.cos(ang) * 0.25;
        flame.rotation.x = Math.sin(ang) * 0.25;
        group.add(flame);
      }
      this.arenaStageGroup.add(group);
      this.arenaFxList.push({
        obj: group,
        age: 0,
        maxAge: 0.48,
        kind: 'elementGroup',
        baseScale: 0.65 * scaleBoost,
        endScale: 1.45 * scaleBoost,
        spin: 9.5,
        riseSpeed: 1.6,
      });
      return;
    }

    if (element === 'Water') {
      const geyser = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.95, 3.0, 14, 1, true),
        makeFxMat(0x38bdf8, 0.72)
      );
      geyser.position.y = 1.45;
      group.add(geyser);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), makeFxMat(0xe0f2fe, 0.92));
        drop.position.set(Math.cos(ang) * 0.95, 1.1 + (i % 2) * 0.5, Math.sin(ang) * 0.95);
        group.add(drop);
      }
      this.arenaStageGroup.add(group);
      this.arenaFxList.push({
        obj: group,
        age: 0,
        maxAge: 0.45,
        kind: 'elementGroup',
        baseScale: 0.6 * scaleBoost,
        endScale: 1.5 * scaleBoost,
        spin: 4.5,
        riseSpeed: 0.8,
      });
      return;
    }

    if (element === 'Ice' || element === 'Ground' || element === 'Rock') {
      const isIce = element === 'Ice';
      const isRock = element === 'Rock';
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const geom = isRock
          ? new THREE.DodecahedronGeometry(0.38, 0)
          : new THREE.ConeGeometry(isIce ? 0.34 : 0.44, isIce ? 2.1 : 1.85, isIce ? 4 : 5);
        const spike = new THREE.Mesh(
          geom,
          makeFxMat(
            isIce ? (i % 2 === 0 ? 0x67e8f9 : 0xe0f2fe) : isRock ? (i % 2 === 0 ? 0xa8a29e : 0x57534e) : i % 2 === 0 ? 0xd97706 : 0x92400e,
            0.92
          )
        );
        spike.position.set(Math.cos(ang) * 0.9, isRock ? 1.8 - i * 0.2 : 0.85, Math.sin(ang) * 0.9);
        spike.rotation.z = -Math.cos(ang) * 0.34;
        spike.rotation.x = Math.sin(ang) * 0.34;
        group.add(spike);
      }
      this.arenaStageGroup.add(group);
      this.arenaFxList.push({
        obj: group,
        age: 0,
        maxAge: 0.52,
        kind: 'elementGroup',
        baseScale: 0.4 * scaleBoost,
        endScale: 1.3 * scaleBoost,
        spin: isIce ? 1.5 : 0.5,
      });
      return;
    }

    if (element === 'Grass' || element === 'Flying' || element === 'Bug') {
      const tint = element === 'Grass' ? 0x4ade80 : element === 'Bug' ? 0xa3e635 : 0xe2e8f0;
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.75 + i * 0.25, 0.08, 8, 20, element === 'Flying' ? Math.PI * 1.25 : Math.PI * 2),
          makeFxMat(i === 1 ? col : tint, 0.88)
        );
        ring.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.14 : -0.14);
        ring.position.y = 0.5 + i * 0.75;
        group.add(ring);
      }
      this.arenaStageGroup.add(group);
      this.arenaFxList.push({
        obj: group,
        age: 0,
        maxAge: 0.48,
        kind: 'elementGroup',
        baseScale: 0.65 * scaleBoost,
        endScale: 1.5 * scaleBoost,
        spin: 12,
        riseSpeed: 1.2,
      });
      return;
    }

    if (element === 'Psychic' || element === 'Fairy') {
      const ringCol = element === 'Psychic' ? 0xf472b6 : 0xf9a8d4;
      for (let i = 0; i < 3; i++) {
        const wave = new THREE.Mesh(
          new THREE.TorusGeometry(0.65 + i * 0.32, 0.06, 8, 24),
          makeFxMat(i === 0 ? 0xffffff : ringCol, 0.88)
        );
        wave.position.y = 0.95;
        wave.rotation.x = i * 0.65;
        wave.rotation.y = i * 0.55;
        group.add(wave);
      }
      this.arenaStageGroup.add(group);
      this.arenaFxList.push({
        obj: group,
        age: 0,
        maxAge: 0.5,
        kind: 'elementGroup',
        baseScale: 0.5 * scaleBoost,
        endScale: 1.65 * scaleBoost,
        spin: 8,
      });
      return;
    }

    if (element === 'Poison') {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const bubble = new THREE.Mesh(
          new THREE.SphereGeometry(0.24 + (i % 2) * 0.1, 10, 10),
          makeFxMat(i % 2 === 0 ? 0xa855f7 : 0x84cc16, 0.86)
        );
        bubble.position.set(Math.cos(ang) * 0.8, 0.45 + (i % 3) * 0.4, Math.sin(ang) * 0.8);
        group.add(bubble);
      }
      this.arenaStageGroup.add(group);
      this.arenaFxList.push({
        obj: group,
        age: 0,
        maxAge: 0.5,
        kind: 'elementGroup',
        baseScale: 0.6 * scaleBoost,
        endScale: 1.45 * scaleBoost,
        spin: 5,
        riseSpeed: 1.1,
      });
      return;
    }

    if (element === 'Dragon') {
      const knot = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.75, 0.13, 36, 8, 2, 3),
        makeFxMat(0x2dd4bf, 0.9)
      );
      knot.position.y = 1.0;
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), makeFxMat(0x7c3aed, 0.88));
      core.position.y = 1.0;
      group.add(knot, core);
      this.arenaStageGroup.add(group);
      this.arenaFxList.push({
        obj: group,
        age: 0,
        maxAge: 0.5,
        kind: 'elementGroup',
        baseScale: 0.55 * scaleBoost,
        endScale: 1.55 * scaleBoost,
        spin: 12,
      });
      return;
    }

    if (element === 'Steel') {
      for (let i = 0; i < 2; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.08), makeFxMat(i === 0 ? 0xffffff : 0x94a3b8, 0.95));
        bar.position.y = 1.0;
        bar.rotation.z = i === 0 ? Math.PI / 4 : -Math.PI / 4;
        group.add(bar);
      }
      this.arenaStageGroup.add(group);
      this.arenaFxList.push({
        obj: group,
        age: 0,
        maxAge: 0.38,
        kind: 'elementGroup',
        baseScale: 0.6 * scaleBoost,
        endScale: 1.45 * scaleBoost,
        spin: 3,
      });
      return;
    }

    if (element === 'Fighting') {
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), makeFxMat(0xfef08a, 0.9));
      core.position.y = 0.95;
      const wave = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 8, 22), makeFxMat(0xef4444, 0.92));
      wave.position.y = 0.95;
      group.add(core, wave);
      this.arenaStageGroup.add(group);
      this.arenaFxList.push({
        obj: group,
        age: 0,
        maxAge: 0.42,
        kind: 'elementGroup',
        baseScale: 0.55 * scaleBoost,
        endScale: 1.65 * scaleBoost,
        spin: 6,
      });
      return;
    }

    // Ghost, Dark, Normal: core + orbiting shards/wisps
    const isSpectre = element === 'Dark' || element === 'Ghost';
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 14, 14),
      makeFxMat(isSpectre ? 0x3b0764 : 0xffffff, 0.86)
    );
    core.position.y = 0.95;
    group.add(core);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), makeFxMat(col, 0.95));
      shard.scale.set(0.6, 1.8, 0.6);
      shard.position.set(Math.cos(ang) * 1.15, 0.95, Math.sin(ang) * 1.15);
      shard.rotation.z = ang;
      group.add(shard);
    }
    this.arenaStageGroup.add(group);
    this.arenaFxList.push({
      obj: group,
      age: 0,
      maxAge: 0.48,
      kind: 'elementGroup',
      baseScale: 0.65 * scaleBoost,
      endScale: 1.48 * scaleBoost,
      spin: isSpectre ? -10 : 8,
    });
  }

  private spawnImpactBurst(
    center: THREE.Vector3,
    col: number,
    element: ElementType,
    strongHit: boolean,
    moveId?: string,
    isFinisher = false
  ): void {
    const lowPerf = this.isMobile || this.isSoftwareGl;
    const groundPos = new THREE.Vector3(center.x, 0.08, center.z);
    const particleCount = lowPerf ? (strongHit ? 10 : 6) : isFinisher ? 28 : strongHit ? 22 : 14;
    this.spawnRingFX(groundPos, col, 0.4, strongHit ? 3.5 : 2.5, 0.44);
    this.spawnDomeFX(center, col, strongHit ? 2.4 : 1.75, 0.34);
    this.spawnBurstParticles(center, col, particleCount, strongHit ? 6.2 : 4.4);
    this.spawnElementImpactFX(center, element, col, strongHit, moveId);

    if (strongHit || isFinisher) {
      // Secondary shockwave ring + radiant Z-style elemental energy pillar
      this.spawnRingFX(new THREE.Vector3(center.x, 0.1, center.z), 0xffffff, 0.3, isFinisher ? 3.6 : 2.9, 0.38);
      if (isFinisher) {
        this.spawnRingFX(new THREE.Vector3(center.x, 0.25, center.z), 0xfde047, 0.45, 4.1, 0.48);
      }
      const pillarMat = new THREE.MeshBasicMaterial({
        color: isFinisher ? 0xfef08a : col,
        transparent: true,
        opacity: isFinisher ? 0.78 : 0.68,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(isFinisher ? 0.85 : 0.55, isFinisher ? 1.4 : 1.1, isFinisher ? 5.8 : 4.6, 16, 1, true),
        pillarMat
      );
      pillar.position.set(center.x, isFinisher ? 2.6 : 2.2, center.z);
      this.arenaStageGroup.add(pillar);
      this.arenaFxList.push({
        obj: pillar,
        age: 0,
        maxAge: isFinisher ? 0.48 : 0.4,
        kind: 'pillar',
        baseScale: 0.7,
        endScale: isFinisher ? 1.85 : 1.55,
      });
    }
  }

  private disposeArenaObject(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else m.material.dispose();
      }
    });
  }

  private clearArenaFX(): void {
    for (const fx of this.arenaFxList) {
      if (fx.obj) {
        this.arenaStageGroup.remove(fx.obj);
        this.disposeArenaObject(fx.obj);
      }
    }
    this.arenaFxList = [];
    this.arenaImpactLight.intensity = 0;
    this.arenaShake = 0;
    this.arenaCamFocus.set(0, 0);
    this.arenaCamZoom = 0;
    this.arenaPlayerLunge = 0;
    this.arenaEnemyLunge = 0;
    this.arenaPlayerFlash = 0;
    this.arenaEnemyFlash = 0;
    this.arenaPlayerRecoil = 0;
    this.arenaEnemyRecoil = 0;
  }

  private getArenaBattleFraming(): { camZ: number; camY: number } {
    const halfFovV = THREE.MathUtils.degToRad(this.arenaCamera.fov * 0.5);
    const safeAspect = Math.max(0.38, this.arenaCamera.aspect || 1);
    const tanHalfH = Math.tan(halfFovV) * safeAspect;
    const camZ = Math.max(7.0, 3.05 / tanHalfH);
    const camY = 2.45 + (camZ - 7.0) * 0.24;
    return { camZ, camY };
  }

  private rebuildArenaScene(): void {
    this.clearArenaFX();
    while (this.arenaStageGroup.children.length > 0) {
      this.arenaStageGroup.remove(this.arenaStageGroup.children[0]);
    }
    this.arenaPlayerGroup = null;
    this.arenaEnemyGroup = null;
    this.arenaCapsuleGroup = null;
    this.arenaPlayerPadRing = null;
    this.arenaEnemyPadRing = null;

    const pal = BIOME_3D[this.arenaState.biome] || BIOME_3D.town;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.arenaScene.background = new THREE.Color(pal.fog).multiplyScalar(0.5);
    this.arenaScene.fog = new THREE.FogExp2((this.arenaScene.background as THREE.Color).getHex(), 0.015);

    // Sync atmospheric arena sky dome to the active biome
    this.arenaSkyUniforms.uTopColor.value.setHex(pal.sky).multiplyScalar(0.62);
    this.arenaSkyUniforms.uHorizonColor.value.setHex(pal.fog).multiplyScalar(0.85);
    this.arenaSkyUniforms.uBottomColor.value.set(pal.ground).multiplyScalar(0.35);
    this.arenaSkyUniforms.uStarIntensity.value =
      this.arenaState.biome === 'cave' || this.arenaState.biome === 'ruins' || this.arenaState.biome === 'league'
        ? 0.95
        : this.dayTime >= 0.8 || this.dayTime < 0.2
        ? 0.85
        : 0.08;

    // Detailed procedural biome battle court floor + outer stone rim
    if (this.arenaFloorTex) {
      this.arenaFloorTex.dispose();
      this.arenaFloorTex = null;
    }
    this.arenaFloorTex = createBattleFloorTexture(pal.ground, pal.groundAccent, pal.accent, maxAniso);
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(8.6, 9.5, 0.7, 48),
      new THREE.MeshStandardMaterial({
        map: this.arenaFloorTex,
        bumpMap: this.terrainTextures?.terrainBumpTex,
        bumpScale: this.activeQuality === 'low' ? 0 : 0.05,
        roughness: 0.72,
        metalness: 0.08,
      })
    );
    floor.position.y = -0.35;
    this.arenaStageGroup.add(floor);

    const rimTorus = new THREE.Mesh(
      new THREE.TorusGeometry(8.65, 0.24, 12, 48),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.45,
        metalness: 0.4,
      })
    );
    rimTorus.rotation.x = Math.PI / 2;
    rimTorus.position.y = 0.02;
    this.arenaStageGroup.add(rimTorus);

    // Subtle stadium perimeter accent beacons (never blocking battle view)
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI * 0.92 + (i / 5) * (Math.PI * 0.84);
      const bx = Math.cos(ang) * 8.4;
      const bz = Math.sin(ang) * 8.2;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 1.35, 8),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.55 })
      );
      pillar.position.set(bx, 0.65, bz);
      this.arenaStageGroup.add(pillar);
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        new THREE.MeshBasicMaterial({ color: pal.accent })
      );
      orb.position.set(bx, 1.42, bz);
      this.arenaStageGroup.add(orb);
    }

    // Decorative arena rim props placed strictly behind the battle line so camera view is never obstructed
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI * 0.88 + (i / 5) * (Math.PI * 0.76);
      const prop = buildObstacle3D(this.arenaState.biome);
      prop.position.set(Math.cos(ang) * 7.2, 0, Math.sin(ang) * 6.9);
      prop.scale.setScalar(0.88);
      this.arenaStageGroup.add(prop);
    }

    if (this.arenaState.mode === 'battle') {
      const { camZ, camY } = this.getArenaBattleFraming();
      this.arenaCamera.position.set(0, camY, camZ);
      this.arenaCamera.lookAt(0, 0.85, 0);

      if (this.arenaState.playerSpeciesId) {
        const sp = SPECIES_BY_ID[this.arenaState.playerSpeciesId];
        if (sp) {
          const pCol = new THREE.Color(ELEMENT_META[sp.element]?.color ?? '#38BDF8').getHex();
          this.arenaPlayerPadRing = new THREE.Mesh(
            new THREE.RingGeometry(0.95, 1.22, 32),
            new THREE.MeshBasicMaterial({ color: pCol, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
          );
          this.arenaPlayerPadRing.rotation.x = -Math.PI / 2;
          this.arenaPlayerPadRing.position.set(ARENA_PLAYER_POS.x, 0.03, ARENA_PLAYER_POS.z);
          this.arenaStageGroup.add(this.arenaPlayerPadRing);
        }
      }
      if (this.arenaState.enemySpeciesId) {
        const sp = SPECIES_BY_ID[this.arenaState.enemySpeciesId];
        if (sp) {
          const eCol = new THREE.Color(ELEMENT_META[sp.element]?.color ?? '#F43F5E').getHex();
          this.arenaEnemyPadRing = new THREE.Mesh(
            new THREE.RingGeometry(0.95, 1.22, 32),
            new THREE.MeshBasicMaterial({ color: eCol, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
          );
          this.arenaEnemyPadRing.rotation.x = -Math.PI / 2;
          this.arenaEnemyPadRing.position.set(ARENA_ENEMY_POS.x, 0.03, ARENA_ENEMY_POS.z);
          this.arenaStageGroup.add(this.arenaEnemyPadRing);
        }
      }
    } else if (this.arenaState.mode === 'catch') {
      this.arenaCamera.position.set(0, 2.5, 6.4);
      this.arenaCamera.lookAt(0, 0.85, 0);

      if (this.arenaState.enemySpeciesId) {
        const sp = SPECIES_BY_ID[this.arenaState.enemySpeciesId];
        if (sp) {
          const eCol = new THREE.Color(ELEMENT_META[sp.element]?.color ?? '#FACC15').getHex();
          this.arenaEnemyPadRing = new THREE.Mesh(
            new THREE.RingGeometry(0.95, 1.22, 32),
            new THREE.MeshBasicMaterial({ color: eCol, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
          );
          this.arenaEnemyPadRing.rotation.x = -Math.PI / 2;
          this.arenaEnemyPadRing.position.set(0, 0.03, -0.3);
          this.arenaStageGroup.add(this.arenaEnemyPadRing);
        }
      }
    }
  }

  public setVirtualInput(dx: number, dy: number, sprint = false): void {
    this.virtualMove = { dx, dy, sprint };
  }

  public triggerInteract(): void {
    if (!this.state.paused) this.handleInteract();
  }

  public triggerJump(): void {
    if (this.state.paused) return;
    if (this.jumpY <= 0.02) {
      this.jumpVel = 6.9;
      soundEngine.playUiClick();
    }
  }

  public cycleCameraAngle(): void {
    this.camPresetIdx = (this.camPresetIdx + 1) % 4;
    if (this.camPresetIdx === 0) {
      this.camYaw = 0;
      this.camDist = 11.5;
      this.camHeight = 8.4;
    } else if (this.camPresetIdx === 1) {
      this.camYaw = Math.PI / 4;
      this.camDist = 12.2;
      this.camHeight = 9.0;
    } else if (this.camPresetIdx === 2) {
      this.camYaw = 0;
      this.camDist = 7.4;
      this.camHeight = 14.5; // Classic Pokémon overhead perspective
    } else {
      this.camYaw = -Math.PI / 5;
      this.camDist = 9.6;
      this.camHeight = 5.6; // Scenic horizon angle
    }
  }

  public removeWildEntity(entityId: string): void {
    const idx = this.wildMonsters.findIndex((w) => w.id === entityId);
    if (idx !== -1) {
      this.zoneGroup.remove(this.wildMonsters[idx].group);
      this.wildMonsters.splice(idx, 1);
    }
    this.encounterCooldown = 1.8;
  }

  public showCompanionReaction(symbol: string): void {
    this.callbacks.onCompanionReactionChange(symbol);
    this.reactionTimer = 2.4;
    if (symbol === '♥' || symbol === '♪') {
      this.companionHappyTimer = 1.4;
    }
  }

  private isTileWalkableCode(tile: number | undefined): boolean {
    return (
      tile !== undefined &&
      tile !== 1 &&
      tile !== 3 &&
      tile !== 5 &&
      tile !== 11 &&
      tile !== 12 &&
      tile !== 14
    );
  }

  private isTileOccupiedByNpc(zone: ZoneDef, tx: number, ty: number): boolean {
    return zone.npcs.some((n) => Math.hypot(n.x - tx, n.y - ty) < 1.15);
  }

  private clampToSafeTile(zone: ZoneDef, rawX: number, rawY: number): { tx: number; ty: number } {
    const x0 = Math.max(1, Math.min(zone.width - 2, Math.round(rawX)));
    const y0 = Math.max(1, Math.min(zone.height - 2, Math.round(rawY)));
    if (this.isTileWalkableCode(zone.tiles[y0]?.[x0]) && !this.isTileOccupiedByNpc(zone, x0, y0)) {
      return { tx: x0, ty: y0 };
    }
    for (let r = 1; r <= 8; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nx = x0 + dx;
          const ny = y0 + dy;
          if (nx >= 1 && ny >= 1 && nx < zone.width - 1 && ny < zone.height - 1) {
            if (this.isTileWalkableCode(zone.tiles[ny]?.[nx]) && !this.isTileOccupiedByNpc(zone, nx, ny)) {
              return { tx: nx, ty: ny };
            }
          }
        }
      }
    }
    // Fallback if all nearby tiles were occupied by NPCs
    if (this.isTileWalkableCode(zone.tiles[y0]?.[x0])) {
      return { tx: x0, ty: y0 };
    }
    return { tx: zone.spawnX, ty: zone.spawnY };
  }

  private mapZoneBaseWeather(zone: ZoneDef): DynamicWeatherKind {
    if (zone.weather === 'none') return 'clear';
    return zone.weather as DynamicWeatherKind;
  }

  private getTimeOfDayLabel(): string {
    if (this.dayTime >= 0.21 && this.dayTime < 0.32) return 'Sunrise';
    if (this.dayTime >= 0.32 && this.dayTime < 0.68) return 'Day';
    if (this.dayTime >= 0.68 && this.dayTime < 0.8) return 'Sunset';
    return 'Night';
  }

  private getWeatherDisplayLabel(): string {
    switch (this.activeWeather) {
      case 'rain':
        return 'Rain';
      case 'storm':
        return 'Thunderstorm';
      case 'snow':
        return 'Snow';
      case 'sand':
        return 'Sandstorm';
      case 'leaves':
        return 'Breezy';
      case 'sparkles':
        return 'Stardust';
      case 'sparks':
        return 'Charged';
      case 'embers':
        return 'Embers';
      default:
        return 'Clear';
    }
  }

  public cycleSeason(): SeasonKind {
    const idx = SEASON_ORDER.indexOf(this.season);
    this.season = SEASON_ORDER[(idx + 1) % SEASON_ORDER.length];
    this.seasonTimer = SEASON_DURATION_SEC;
    const zone = ZONES[this.state.zoneId];
    if (zone) {
      this.spawnSeasonParticles(zone, this.season);
    }
    this.emitEnvStatusIfChanged();
    return this.season;
  }

  private getSeasonLabel(): string {
    return SEASON_PROFILES[this.season].label;
  }

  private ensureAtmosphereTextures(): void {
    if (!this.windRibbonTex) {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 32;
      const ctx = c.getContext('2d')!;
      const g = ctx.createLinearGradient(0, 0, 128, 0);
      g.addColorStop(0.0, 'rgba(255,255,255,0)');
      g.addColorStop(0.28, 'rgba(255,255,255,0.65)');
      g.addColorStop(0.55, 'rgba(224,242,254,0.88)');
      g.addColorStop(0.82, 'rgba(255,255,255,0.45)');
      g.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(64, 16, 62, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      this.windRibbonTex = new THREE.CanvasTexture(c);
      this.windRibbonTex.colorSpace = THREE.SRGBColorSpace;
      this.windRibbonTex.needsUpdate = true;
    }

    if (!this.cloudShadowTex) {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
      g.addColorStop(0.0, 'rgba(15, 23, 42, 0.34)');
      g.addColorStop(0.45, 'rgba(15, 23, 42, 0.18)');
      g.addColorStop(0.82, 'rgba(15, 23, 42, 0.05)');
      g.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      this.cloudShadowTex = new THREE.CanvasTexture(c);
      this.cloudShadowTex.needsUpdate = true;
    }

    if (!this.softParticleTex) {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
      g.addColorStop(0.0, 'rgba(255,255,255,1)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.85)');
      g.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      this.softParticleTex = new THREE.CanvasTexture(c);
      this.softParticleTex.colorSpace = THREE.SRGBColorSpace;
      this.softParticleTex.needsUpdate = true;
    }
  }

  private spawnSeasonParticles(zone: ZoneDef, season: SeasonKind): void {
    if (this.seasonPoints) {
      this.zoneGroup.remove(this.seasonPoints);
      this.seasonPoints.geometry.dispose();
      (this.seasonPoints.material as THREE.Material).dispose();
      this.seasonPoints = null;
    }

    const isIndoor =
      Boolean(zone.isInterior) ||
      zone.biome === 'cave' ||
      zone.biome === 'ruins' ||
      zone.biome === 'league';
    if (isIndoor) return;

    this.ensureAtmosphereTextures();
    const prof = SEASON_PROFILES[season];
    const count = prof.particleCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const maxW = zone.width * CELL + 8;
    const maxD = zone.height * CELL + 8;

    for (let i = 0; i < count; i++) {
      positions[i * 3] = Math.random() * maxW - 4;
      positions[i * 3 + 1] = 0.4 + Math.random() * 11.5;
      positions[i * 3 + 2] = Math.random() * maxD - 4;
      _color.setHex(prof.particleColors[i % prof.particleColors.length]);
      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: prof.particleSize,
      map: this.softParticleTex,
      vertexColors: true,
      transparent: true,
      opacity: prof.particleOpacity,
      depthWrite: false,
    });
    this.seasonParticlePhases = phases;
    this.seasonPoints = new THREE.Points(geo, mat);
    this.zoneGroup.add(this.seasonPoints);
  }

  private emitEnvStatusIfChanged(): void {
    if (!this.callbacks.onEnvironmentChange) return;
    const zone = ZONES[this.state.zoneId];
    const tLabel = zone.isInterior
      ? 'Indoor'
      : zone.biome === 'cave' || zone.biome === 'ruins'
        ? 'Underground'
        : this.getTimeOfDayLabel();
    const wLabel = this.getWeatherDisplayLabel();
    const sLabel = this.getSeasonLabel();
    const key = `${tLabel}|${wLabel}|${sLabel}`;
    if (key !== this.lastEnvEmitKey) {
      this.lastEnvEmitKey = key;
      this.callbacks.onEnvironmentChange(tLabel, wLabel, sLabel);
    }
  }

  private loadZone(zoneId: ZoneId, tileX: number, tileY: number): void {
    const zone = ZONES[zoneId];
    const pal = zone.regionVisualOverride ?? BIOME_3D[zone.biome];
    this.state.zoneId = zoneId;
    soundEngine.playMusic(zone.musicTrack);

    // Clear previous zone meshes
    while (this.zoneGroup.children.length > 0) {
      this.zoneGroup.remove(this.zoneGroup.children[0]);
    }
    this.npcEntries = [];
    this.itemEntries = [];
    this.healRings = [];
    this.wildMonsters = [];
    this.trafficCars = [];
    this.waterfalls = [];
    this.weatherPoints = null;
    this.cloudsMesh = null;
    this.cloudShadowMesh = null;
    this.cloudData = [];
    this.windRibbonsMesh = null;
    this.windRibbonData = [];
    this.seasonPoints = null;
    this.seasonalGroundMat = null;
    this.seasonalGrassMat = null;
    this.seasonalPeakMat = null;
    this.seasonalFoliageEntries = [];
    this.animatedWaterTex = null;
    this.animatedWaterBumpTex = null;
    this.waterInstancedMesh = null;
    this.ambientBirds = [];
    this.tallGrassSteps = 0;
    const totalCells = zone.width * zone.height;
    if (this.navParent.length < totalCells) {
      this.navParent = new Int32Array(totalCells);
      this.navVisitedStamp = new Int32Array(totalCells);
      this.navQueue = new Int32Array(totalCells);
    }

    // Reset grass shake array
    for (const sp of this.grassUniforms.uShakePoints.value) {
      sp.set(0, -100, 0, 0);
    }

    // Auto-dismount bike/car when stepping inside a building interior
    if (zone.isInterior && this.vehicleMode !== 'foot') {
      this.vehicleMode = 'foot';
      this.syncPlayerVehicleVisibility();
      this.callbacks.onVehicleChange?.('foot');
    }

    // Atmosphere & Lighting
    if (zone.isInterior) {
      this.overworldScene.background = new THREE.Color(
        zone.interiorStyle === 'house' ? 0x261f1a : zone.interiorStyle === 'pokecenter' ? 0x1f2937 : 0x0f1f1a
      );
      this.overworldScene.fog = new THREE.FogExp2(0x1e293b, 0.0045);
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(zone.interiorStyle === 'house' ? 0x78563c : 0x334155);
      this.hemiLight.intensity = 1.15;
      this.sunLight.color.setHex(0xfffbeb);
      this.sunLight.intensity = 1.28;
    } else {
      this.overworldScene.background = new THREE.Color(pal.sky);
      this.overworldScene.fog = new THREE.FogExp2(pal.fog, 0.0155);
      this.hemiLight.color.setHex(pal.ambientSky);
      this.hemiLight.groundColor.setHex(pal.ambientGround);
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    if (!this.terrainTextures) {
      this.terrainTextures = getRoadAndTerrainTextures(maxAniso);
    }
    const tTex = this.terrainTextures;

    if (zone.isInterior) {
      // Build bespoke furnished 3D Interior Room (Pokémon Center, Emerald House, Sunleaf/Emerald Gym)
      this.overworldSkyDome.visible = false;
      const room = buildInteriorRoom3D(zone, maxAniso);
      this.zoneGroup.add(room);
    } else {
      this.overworldSkyDome.visible = true;
      // Extended natural ground skirt (200x200) with procedural bump relief
      const groundTex = createGroundCanvasTexture(pal.ground, pal.groundAccent, maxAniso);
      const groundMat = new THREE.MeshStandardMaterial({
        map: groundTex,
        bumpMap: tTex.terrainBumpTex,
        bumpScale: this.activeQuality === 'low' ? 0 : 0.06,
        roughness: 0.9,
      });
      this.seasonalGroundMat = groundMat;
      this.seasonalBaseGroundTint.setHex(0xffffff);
      const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), groundMat);
      groundMesh.rotation.x = -Math.PI / 2;
      groundMesh.position.set((zone.width * CELL) / 2, 0, (zone.height * CELL) / 2);
      groundMesh.receiveShadow = true;
      this.zoneGroup.add(groundMesh);

      // Distant perimeter layered mountain peaks with snow caps (Legends: Arceus vista)
      const peakGeo = new THREE.ConeGeometry(7.8, 16.5, 7);
      const peakMat = new THREE.MeshStandardMaterial({
        color: pal.wall,
        bumpMap: tTex.terrainBumpTex,
        bumpScale: 0.08,
        roughness: 0.92,
      });
      this.seasonalPeakMat = peakMat;
      this.seasonalBasePeakColor.setHex(pal.wall);
      const peakMesh = new THREE.InstancedMesh(peakGeo, peakMat, 32);
      const capGeo = new THREE.ConeGeometry(3.2, 5.8, 7);
      const capMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
      const showCaps = zone.biome === 'mountain' || zone.biome === 'snow' || zone.biome === 'town' || zone.biome === 'meadow' || zone.biome === 'forest';
      const capMesh = showCaps ? new THREE.InstancedMesh(capGeo, capMat, 32) : null;
      const cx = (zone.width * CELL) / 2;
      const cz = (zone.height * CELL) / 2;
      for (let i = 0; i < 32; i++) {
        const ang = (i / 32) * Math.PI * 2;
        const rad = 52 + (i % 3) * 9;
        const sx = 1 + (i % 3) * 0.38;
        const sy = 0.85 + (i % 4) * 0.34;
        const sz = 1 + (i % 2) * 0.35;
        const px = cx + Math.cos(ang) * rad;
        const pz = cz + Math.sin(ang) * rad;
        _dummy.position.set(px, 7.2 * sy * 0.82, pz);
        _dummy.scale.set(sx, sy, sz);
        _dummy.rotation.y = ang;
        _dummy.updateMatrix();
        peakMesh.setMatrixAt(i, _dummy.matrix);
        if (capMesh) {
          _dummy.position.set(px, 7.2 * sy * 0.82 + 5.6 * sy, pz);
          _dummy.scale.set(sx * 0.98, sy * 0.96, sz * 0.98);
          _dummy.updateMatrix();
          capMesh.setMatrixAt(i, _dummy.matrix);
        }
      }
      peakMesh.computeBoundingSphere();
      this.zoneGroup.add(peakMesh);
      if (capMesh) {
        capMesh.computeBoundingSphere();
        this.zoneGroup.add(capMesh);
      }

      // Soaring ambient 3D birds circling overhead for a living sky (Medium/High/Ultra)
      const birdCount = this.activeQuality === 'ultra' ? 7 : this.activeQuality === 'high' ? 5 : this.activeQuality === 'medium' ? 3 : 0;
      const birdMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
      const wingGeo = new THREE.PlaneGeometry(0.7, 0.24);
      for (let b = 0; b < birdCount; b++) {
        const bg = new THREE.Group();
        const lw = new THREE.Mesh(wingGeo, birdMat);
        lw.position.x = -0.34;
        const rw = new THREE.Mesh(wingGeo, birdMat);
        rw.position.x = 0.34;
        bg.add(lw, rw);
        const radius = 14 + (b % 3) * 9;
        const height = 14 + (b % 4) * 3.2;
        const angle = (b / Math.max(1, birdCount)) * Math.PI * 2;
        bg.position.set(cx + Math.cos(angle) * radius, height, cz + Math.sin(angle) * radius);
        this.zoneGroup.add(bg);
        this.ambientBirds.push({
          group: bg,
          leftWing: lw,
          rightWing: rw,
          cx,
          cz,
          radius,
          height,
          speed: 0.22 + (b % 3) * 0.08,
          angle,
          flapOffset: b * 1.4,
        });
      }
    }

    // Collect tile instances across all 17 tile codes
    const dirtCoords: Array<[number, number]> = [];
    const stoneRoadCoords: Array<[number, number]> = [];
    const sandCoords: Array<[number, number]> = [];
    const bridgeCoords: Array<[number, number, boolean]> = []; // [wx, wz, bordersWater]
    const waterCoords: Array<[number, number]> = [];
    const steppingCoords: Array<[number, number]> = [];
    const plateauCoords: Array<[number, number]> = [];
    const grassCoords: Array<[number, number]> = [];
    const flowerCoords: Array<[number, number]> = [];

    for (let ty = 0; ty < zone.height; ty++) {
      for (let tx = 0; tx < zone.width; tx++) {
        const t = zone.tiles[ty]?.[tx] ?? 0;
        const wx = tx * CELL + CELL / 2;
        const wz = ty * CELL + CELL / 2;

        // Inside furnished interior rooms, only place the glowing Heal Pad ('H') — walls & furniture come from buildInteriorRoom3D
        if (zone.isInterior) {
          if (t === 6) {
            const { group, ring } = buildHealPad3D();
            group.position.set(wx, 0.02, wz);
            this.zoneGroup.add(group);
            this.healRings.push(ring);
          }
          continue;
        }

        if (t === 1) {
          const obs = buildObstacle3D(zone.biome, tx * 7 + ty * 13);
          obs.position.set(wx, 0, wz);
          const s = 0.9 + ((tx * 7 + ty * 13) % 24) * 0.01;
          obs.scale.setScalar(s);
          obs.rotation.y = ((tx + ty) % 4) * (Math.PI / 2);
          obs.traverse((child) => {
            const mesh = child as THREE.Mesh;
            const kind = mesh.userData?.seasonalFoliage as 'base' | 'top' | undefined;
            if (kind && mesh.material instanceof THREE.MeshStandardMaterial) {
              this.seasonalFoliageEntries.push({
                mat: mesh.material,
                baseColor: mesh.material.color.clone(),
                kind,
              });
            }
          });
          this.zoneGroup.add(obs);
        } else if (t === 2) {
          grassCoords.push([wx, wz]);
        } else if (t === 3) {
          waterCoords.push([wx, wz]);
        } else if (t === 4) {
          dirtCoords.push([wx, wz]);
        } else if (t === 5) {
          // Skip generic placeholder blocks where bespoke enterable landmarks are mounted
          const isSunleafGymCluster = zone.id === 'starter_town' && tx >= 7 && tx <= 10 && ty >= 1 && ty <= 3;
          const isEmeraldLandmarkCluster =
            zone.id === 'emerald_highway' &&
            ((tx >= 4 && tx <= 7) || (tx >= 30 && tx <= 33)) &&
            ((ty >= 4 && ty <= 6) || (ty >= 15 && ty <= 17));
          if (isSunleafGymCluster || isEmeraldLandmarkCluster) continue;

          // Check nearby landmark roles so buildings become iconic Poké Marts, Gyms, or City Towers
          const nearMerchant = zone.npcs.some(
            (n) => n.role === 'merchant' && Math.hypot(n.x - tx, n.y - ty) <= 3.6
          );
          const nearGym = zone.npcs.some(
            (n) => n.role === 'gym_leader' && Math.hypot(n.x - tx, n.y - ty) <= 3.6
          );
          const isCitySkyscraper =
            (zone.biome === 'city' || zone.id === 'emerald_highway') &&
            (ty <= 2 || ty >= zone.height - 4 || tx <= 4 || tx >= zone.width - 5) &&
            !nearMerchant &&
            !nearGym;

          if (isCitySkyscraper) {
            const tower = buildCityTower3D(tx * 3 + ty * 5);
            tower.position.set(wx, 0, wz);
            this.zoneGroup.add(tower);
          } else {
            const b = buildBuildingBlock3D(zone.biome, tx * 7 + ty * 13);
            b.position.set(wx, 0, wz);
            this.zoneGroup.add(b);
          }
        } else if (t === 6) {
          const { group, ring } = buildHealPad3D();
          group.position.set(wx, 0, wz);
          this.zoneGroup.add(group);
          this.healRings.push(ring);
          const pavilion = buildPokemonCenter3D(zone.biome);
          pavilion.position.set(wx, 0, wz);
          this.zoneGroup.add(pavilion);
        } else if (t === 7) {
          flowerCoords.push([wx, wz]);
        } else if (t === 8) {
          const nearWater =
            zone.tiles[ty - 1]?.[tx] === 3 ||
            zone.tiles[ty + 1]?.[tx] === 3 ||
            zone.tiles[ty]?.[tx - 1] === 3 ||
            zone.tiles[ty]?.[tx + 1] === 3;
          bridgeCoords.push([wx, wz, nearWater]);
        } else if (t === 9) {
          sandCoords.push([wx, wz]);
        } else if (t === 10) {
          stoneRoadCoords.push([wx, wz]);
        } else if (t === 11) {
          const cliff = buildMountainCliff3D(zone.biome, tx + ty);
          cliff.position.set(wx, 0, wz);
          this.zoneGroup.add(cliff);
        } else if (t === 12) {
          waterCoords.push([wx, wz]);
          const wf = buildWaterfall3D(tTex.waterWaveTex);
          wf.group.position.set(wx, 0, wz);
          this.zoneGroup.add(wf.group);
          this.waterfalls.push({ streamTex: wf.streamTex, foamRing: wf.foamRing });
        } else if (t === 13) {
          waterCoords.push([wx, wz]);
          steppingCoords.push([wx, wz]);
        } else if (t === 14) {
          const bush = buildBush3D(zone.biome, tx * 3 + ty * 5);
          bush.position.set(wx, 0, wz);
          bush.rotation.y = ((tx + ty) % 4) * 0.8;
          bush.traverse((child) => {
            const mesh = child as THREE.Mesh;
            const kind = mesh.userData?.seasonalFoliage as 'base' | 'top' | undefined;
            if (kind && mesh.material instanceof THREE.MeshStandardMaterial) {
              this.seasonalFoliageEntries.push({
                mat: mesh.material,
                baseColor: mesh.material.color.clone(),
                kind,
              });
            }
          });
          this.zoneGroup.add(bush);
        } else if (t === 15) {
          plateauCoords.push([wx, wz]);
        } else if (t === 16) {
          stoneRoadCoords.push([wx, wz]);
          const arch = buildCaveArch3D(zone.biome);
          arch.position.set(wx, 0, wz);
          if (tx === 0 || tx === zone.width - 1) arch.rotation.y = Math.PI / 2;
          this.zoneGroup.add(arch);
        }
      }
    }

    // 1) Brown Dirt Paths & Forest Trails ('=')
    if (dirtCoords.length > 0) {
      const geo = new THREE.BoxGeometry(CELL * 0.99, 0.045, CELL * 0.99);
      const mat = new THREE.MeshStandardMaterial({
        map: tTex.dirtPathTex,
        color: zone.biome === 'cave' ? 0x818cf8 : 0xffffff,
        roughness: 0.92,
      });
      const im = new THREE.InstancedMesh(geo, mat, dirtCoords.length);
      im.receiveShadow = true;
      dirtCoords.forEach(([x, z], i) => {
        _dummy.position.set(x, 0.022, z);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      });
      im.computeBoundingSphere();
      this.zoneGroup.add(im);
    }

    // 2) Grey Stone Cobblestone Roads & Sidewalks ('r')
    if (stoneRoadCoords.length > 0) {
      const geo = new THREE.BoxGeometry(CELL * 0.99, 0.06, CELL * 0.99);
      const mat = new THREE.MeshStandardMaterial({
        map: tTex.stoneRoadTex,
        bumpMap: tTex.stoneBumpTex,
        bumpScale: this.activeQuality === 'low' ? 0 : 0.045,
        color: zone.biome === 'league' ? 0xfef08a : zone.biome === 'cave' ? 0xa5b4fc : 0xf1f5f9,
        roughness: 0.72,
        metalness: 0.1,
      });
      const im = new THREE.InstancedMesh(geo, mat, stoneRoadCoords.length);
      im.receiveShadow = true;
      stoneRoadCoords.forEach(([x, z], i) => {
        _dummy.position.set(x, 0.03, z);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      });
      im.computeBoundingSphere();
      this.zoneGroup.add(im);
    }

    // 3) Sandy Beaches & Golden Dunes ('s')
    if (sandCoords.length > 0) {
      const geo = new THREE.BoxGeometry(CELL * 1.0, 0.05, CELL * 1.0);
      const mat = new THREE.MeshStandardMaterial({
        map: tTex.sandTex,
        roughness: 0.94,
      });
      const im = new THREE.InstancedMesh(geo, mat, sandCoords.length);
      im.receiveShadow = true;
      sandCoords.forEach(([x, z], i) => {
        _dummy.position.set(x, 0.025, z);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      });
      im.computeBoundingSphere();
      this.zoneGroup.add(im);
    }

    // 4) Wooden Bridges & Decking ('b') + Rail Posts
    if (bridgeCoords.length > 0) {
      const brGeo = new THREE.BoxGeometry(CELL * 0.98, 0.16, CELL * 0.98);
      const brMat = new THREE.MeshStandardMaterial({
        map: tTex.woodPlankTex,
        roughness: 0.72,
        metalness: 0.06,
      });
      const im = new THREE.InstancedMesh(brGeo, brMat, bridgeCoords.length);
      im.receiveShadow = true;
      const postCoords: Array<[number, number]> = [];
      bridgeCoords.forEach(([x, z, bordersWater], i) => {
        _dummy.position.set(x, 0.08, z);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
        if (bordersWater) {
          postCoords.push([x - 0.85, z - 0.85], [x + 0.85, z + 0.85]);
        }
      });
      im.computeBoundingSphere();
      this.zoneGroup.add(im);

      if (postCoords.length > 0) {
        const postGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.56, 6);
        const postMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
        const postIm = new THREE.InstancedMesh(postGeo, postMat, postCoords.length);
        postCoords.forEach(([px, pz], pi) => {
          _dummy.position.set(px, 0.34, pz);
          _dummy.scale.set(1, 1, 1);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          postIm.setMatrixAt(pi, _dummy.matrix);
        });
        postIm.computeBoundingSphere();
        this.zoneGroup.add(postIm);
      }
    }

    // 5) Elevated Hilltop Terraces ('p')
    if (plateauCoords.length > 0) {
      const pGeo = new THREE.BoxGeometry(CELL * 0.98, 0.22, CELL * 0.98);
      const pMat = new THREE.MeshStandardMaterial({
        color: zone.biome === 'snow' ? 0xe2e8f0 : zone.biome === 'cave' ? 0x4f46e5 : 0x94a3b8,
        roughness: 0.75,
      });
      const im = new THREE.InstancedMesh(pGeo, pMat, plateauCoords.length);
      im.receiveShadow = true;
      plateauCoords.forEach(([x, z], i) => {
        _dummy.position.set(x, 0.11, z);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      });
      im.computeBoundingSphere();
      this.zoneGroup.add(im);
    }

    // 6) Animated Rivers, Lakes & Sea Water ('~') with specular bump sheen
    if (waterCoords.length > 0) {
      const waterTex = tTex.waterWaveTex.clone();
      waterTex.needsUpdate = true;
      waterTex.wrapS = THREE.RepeatWrapping;
      waterTex.wrapT = THREE.RepeatWrapping;
      this.animatedWaterTex = waterTex;

      const waterBump = tTex.waterBumpTex.clone();
      waterBump.needsUpdate = true;
      waterBump.wrapS = THREE.RepeatWrapping;
      waterBump.wrapT = THREE.RepeatWrapping;
      this.animatedWaterBumpTex = waterBump;

      const wGeo = new THREE.BoxGeometry(CELL, 0.09, CELL);
      const wMat = new THREE.MeshStandardMaterial({
        map: waterTex,
        bumpMap: this.activeQuality === 'low' ? undefined : waterBump,
        bumpScale: 0.07,
        color: pal.water,
        roughness: this.activeQuality === 'ultra' ? 0.06 : 0.11,
        metalness: this.activeQuality === 'ultra' ? 0.48 : 0.36,
        transparent: true,
        opacity: 0.88,
      });
      const im = new THREE.InstancedMesh(wGeo, wMat, waterCoords.length);
      this.waterInstancedMesh = im;
      waterCoords.forEach(([x, z], i) => {
        _dummy.position.set(x, 0.04, z);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      });
      im.computeBoundingSphere();
      this.zoneGroup.add(im);
    }

    // 7) River Stepping Stones ('t')
    if (steppingCoords.length > 0) {
      const stGeo = new THREE.CylinderGeometry(0.64, 0.76, 0.24, 7);
      const stMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
      const im = new THREE.InstancedMesh(stGeo, stMat, steppingCoords.length);
      im.receiveShadow = true;
      steppingCoords.forEach(([x, z], i) => {
        _dummy.position.set(x, 0.12, z);
        _dummy.scale.set(1.05, 1, 0.92);
        _dummy.rotation.set(0, i * 0.9, 0);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      });
      im.computeBoundingSphere();
      this.zoneGroup.add(im);
    }

    // 8) Animated GPU Wind-Sway & Interactive Shaking Tall Grass ('g')
    if (grassCoords.length > 0) {
      const bladeHeight = zone.biome === 'forest' ? 0.88 : zone.biome === 'mountain' ? 0.65 : 0.78;
      const gGeo = new THREE.ConeGeometry(0.19, bladeHeight, 4);
      gGeo.translate(0, bladeHeight * 0.5, 0);
      const gMat = new THREE.MeshStandardMaterial({ color: pal.grass, roughness: 0.76 });
      this.seasonalGrassMat = gMat;
      this.seasonalBaseGrassColor.setHex(pal.grass);

      const uniforms = this.grassUniforms;
      gMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = uniforms.uTime;
        shader.uniforms.uWindStrength = uniforms.uWindStrength;
        shader.uniforms.uShakePoints = uniforms.uShakePoints;
        shader.vertexShader =
          `
          uniform float uTime;
          uniform float uWindStrength;
          uniform vec4 uShakePoints[8];
          ` + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float hFactor = clamp(position.y / ${bladeHeight.toFixed(2)}, 0.0, 1.0);
          vec4 instWorld = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float gust = sin(uTime * 2.4 + instWorld.x * 0.45 + instWorld.z * 0.35) * 0.16 * uWindStrength;
          float gustZ = cos(uTime * 1.9 + instWorld.z * 0.42) * 0.09 * uWindStrength;
          transformed.x += gust * hFactor * hFactor;
          transformed.z += gustZ * hFactor * hFactor;
          for (int si = 0; si < 8; si++) {
            vec4 sp = uShakePoints[si];
            if (sp.w > 0.01) {
              vec2 d = instWorld.xz - sp.xz;
              float dist = length(d);
              if (dist < 1.85) {
                float prox = (1.0 - dist / 1.85) * sp.w;
                float flutter = sin(uTime * 28.0 + instWorld.x * 4.0) * 0.14;
                vec2 push = dist > 0.01 ? normalize(d) : vec2(1.0, 0.0);
                transformed.x += (push.x * 0.38 + flutter) * prox * hFactor;
                transformed.z += (push.y * 0.38 - flutter) * prox * hFactor;
              }
            }
          }
          `
        );
      };

      const offsets = [
        [-0.5, -0.48],
        [0.48, -0.42],
        [-0.42, 0.48],
        [0.46, 0.46],
        [0.0, 0.04],
      ];
      const count = grassCoords.length * offsets.length;
      const im = new THREE.InstancedMesh(gGeo, gMat, count);
      im.castShadow = !this.isSoftwareGl;
      im.frustumCulled = false;

      let idx = 0;
      grassCoords.forEach(([x, z], ti) => {
        offsets.forEach(([ox, oz], bi) => {
          _dummy.position.set(x + ox, 0.02, z + oz);
          const sc = 0.85 + ((ti + bi) % 4) * 0.11;
          _dummy.scale.set(sc, sc, sc);
          _dummy.rotation.set(0, (ti + bi) * 0.9, 0);
          _dummy.updateMatrix();
          im.setMatrixAt(idx, _dummy.matrix);
          _color.setHex(pal.grass).offsetHSL(((ti + bi) % 3) * 0.02 - 0.02, 0.05, ((ti + bi) % 4) * 0.035 - 0.05);
          im.setColorAt(idx, _color);
          idx++;
        });
      });
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      this.zoneGroup.add(im);
    }

    // 9) Multi-Color Wildflowers & Cave Crystals ('f')
    if (flowerCoords.length > 0) {
      const fGeo =
        zone.biome === 'cave' || zone.biome === 'ruins'
          ? new THREE.OctahedronGeometry(0.22, 0)
          : new THREE.DodecahedronGeometry(0.18, 0);
      const fMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
      const flowerPalette =
        zone.biome === 'cave' || zone.biome === 'ruins'
          ? [0xa855f7, 0x38bdf8, 0xc084fc]
          : [0xf472b6, 0xfacc15, 0x60a5fa, 0xfb7185, 0xf8fafc];
      const count = flowerCoords.length * 3;
      const im = new THREE.InstancedMesh(fGeo, fMat, count);
      let idx = 0;
      const fOff = [
        [-0.36, -0.25],
        [0.34, -0.18],
        [0.04, 0.36],
      ];
      flowerCoords.forEach(([x, z], fi) => {
        fOff.forEach(([ox, oz], sub) => {
          _dummy.position.set(x + ox, 0.18, z + oz);
          _dummy.scale.set(1, 0.75, 1);
          _dummy.rotation.set(0, (fi + sub) * 0.8, 0);
          _dummy.updateMatrix();
          im.setMatrixAt(idx, _dummy.matrix);
          _color.setHex(flowerPalette[(fi + sub) % flowerPalette.length]);
          im.setColorAt(idx, _color);
          idx++;
        });
      });
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      this.zoneGroup.add(im);
    }

    // 10) Drifting 3D Sky Clouds, Moving Ground Cloud Shadows & Flowing Air Ribbons (outdoor regions)
    if (!zone.isInterior && zone.biome !== 'cave' && zone.biome !== 'ruins' && zone.biome !== 'league') {
      this.ensureAtmosphereTextures();
      const cloudCount = 14;
      const cGeo = new THREE.SphereGeometry(1, 10, 8);
      const cMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: SEASON_PROFILES[this.season].cloudOpacity,
        depthWrite: false,
      });
      const cIm = new THREE.InstancedMesh(cGeo, cMat, cloudCount * 3);
      const maxW = zone.width * CELL;
      const maxD = zone.height * CELL;
      for (let i = 0; i < cloudCount; i++) {
        this.cloudData.push({
          x: Math.random() * maxW,
          y: 22 + (i % 4) * 1.4,
          z: Math.random() * maxD,
          sx: 2.6 + (i % 3) * 0.9,
          sy: 0.75 + (i % 2) * 0.25,
          sz: 1.8 + (i % 3) * 0.6,
          spd: 0.55 + (i % 4) * 0.22,
        });
      }
      cIm.frustumCulled = false;
      this.cloudsMesh = cIm;
      this.zoneGroup.add(cIm);

      // Soft moving cloud shadows cast across terrain (Moment Shadow!)
      const csGeo = new THREE.PlaneGeometry(1, 1);
      csGeo.rotateX(-Math.PI / 2);
      const csMat = new THREE.MeshBasicMaterial({
        map: this.cloudShadowTex,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      });
      const csIm = new THREE.InstancedMesh(csGeo, csMat, cloudCount);
      csIm.frustumCulled = false;
      csIm.renderOrder = 1;
      this.cloudShadowMesh = csIm;
      this.zoneGroup.add(csIm);

      // Visible Flowing Air / Wind Stream Ribbons
      const ribbonCount = 22;
      const rGeo = new THREE.PlaneGeometry(1, 0.28);
      const rMat = new THREE.MeshBasicMaterial({
        map: this.windRibbonTex,
        color: 0xf0f9ff,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rIm = new THREE.InstancedMesh(rGeo, rMat, ribbonCount);
      for (let i = 0; i < ribbonCount; i++) {
        this.windRibbonData.push({
          x: Math.random() * maxW,
          y: 0.9 + Math.random() * 5.6,
          z: Math.random() * maxD,
          len: 2.4 + (i % 4) * 0.95,
          spd: 4.5 + (i % 5) * 1.3,
          phase: Math.random() * Math.PI * 2,
          amp: 0.25 + (i % 3) * 0.14,
        });
      }
      rIm.frustumCulled = false;
      rIm.renderOrder = 3;
      this.windRibbonsMesh = rIm;
      this.zoneGroup.add(rIm);
    }

    // Seasonal Ambient Air Particles (Spring blossoms, Summer motes, Autumn leaves, Winter snow)
    this.spawnSeasonParticles(zone, this.season);

    // Portal Gates + Floating Labels (clean glowing mat labels inside interiors, full arch outside)
    for (const p of zone.portals) {
      const px = (p.x + p.w / 2) * CELL;
      const pz = (p.y + p.h / 2) * CELL;
      const targetDef = ZONES[p.targetZone];
      const isDoorPortal = Boolean(zone.isInterior || targetDef?.isInterior);
      if (!isDoorPortal) {
        const gate = buildPortalGate3D();
        gate.position.set(px, 0, pz);
        if (p.w < p.h) gate.rotation.y = Math.PI / 2;
        this.zoneGroup.add(gate);
      }

      const label = createLabelSprite(isDoorPortal ? `⬆ ${p.label}` : `→ ${p.label}`, '#FEF08A');
      label.position.set(px, zone.isInterior ? 2.15 : isDoorPortal ? 5.65 : 3.1, pz);
      this.zoneGroup.add(label);
    }

    // NPCs
    for (const npc of zone.npcs) {
      const isFemaleNpc =
        npc.role === 'healer' ||
        /^(nurse|healer|picnic|aria|flora|marina|lyra|aurelia|mira|lily|ivy|chloe|elena|serena|pippa|fern|voltina|freya|petra)\b/i.test(
          npc.name
        );
      const actor = buildCharacter3D(
        npc.spritePalette.hair,
        npc.spritePalette.outfit,
        npc.spritePalette.skin,
        isFemaleNpc ? 'girl' : 'boy',
        this.contactShadowTex
      );
      actor.root.position.set(npc.x * CELL + CELL / 2, 0, npc.y * CELL + CELL / 2);
      const dirRot =
        npc.dir === 'up' ? Math.PI : npc.dir === 'left' ? -Math.PI / 2 : npc.dir === 'right' ? Math.PI / 2 : 0;
      actor.root.rotation.y = dirRot;
      this.zoneGroup.add(actor.root);

      let badgeText = npc.name;
      if (npc.role === 'healer') badgeText = `+ ${npc.name}`;
      else if (npc.role === 'merchant') badgeText = `$ ${npc.name}`;
      else if (npc.role === 'gym_leader') badgeText = `★ ${npc.name}`;
      else if (npc.role === 'rival') badgeText = `! ${npc.name}`;
      else if (npc.role === 'champion') badgeText = `♛ ${npc.name}`;

      const label = createLabelSprite(badgeText, npc.role === 'rival' ? '#FDE047' : undefined);
      label.position.set(actor.root.position.x, 2.35, actor.root.position.z);
      this.zoneGroup.add(label);
      this.npcEntries.push({ npc, actor, label });
    }
    this.syncNpcLabels();

    // World Item Capsules
    for (const item of zone.worldItems) {
      const g = buildItemCapsule3D(Boolean(item.hidden));
      g.position.set(item.x * CELL + CELL / 2, 0, item.y * CELL + CELL / 2);
      this.zoneGroup.add(g);
      this.itemEntries.push({ item, group: g });
    }
    this.syncWorldItems();

    // Dedicated Iconic Landmarks: Poké Mart Buildings, Gym Arenas, Street Lamps, Park Benches & Parked Vehicles
    this.spawnZoneLandmarksAndTraffic(zone);

    // Roaming Living Overworld Pokémon (ground, aquatic, flying)
    this.spawnRoamingMonsters(zone);

    // Dynamic Weather initialization
    this.activeWeather = this.mapZoneBaseWeather(zone);
    this.weatherSwitchTimer = 38 + Math.random() * 22;
    this.spawnWeather3D(zone, this.activeWeather);
    this.emitEnvStatusIfChanged();

    // Clamp Spawn / Entrance onto safe walkable tile
    const safeTile = this.clampToSafeTile(zone, tileX, tileY);
    this.state.playerX = safeTile.tx;
    this.state.playerY = safeTile.ty;
    this.playerPos.set(safeTile.tx * CELL + CELL / 2, 0, safeTile.ty * CELL + CELL / 2);
    if (this.playerActor) {
      this.playerActor.root.position.copy(this.playerPos);
      this.playerActor.root.rotation.y = this.playerYaw;
    }
    this.placeCompanionSafelyNearPlayer(zone, false);
    this.trail = Array.from({ length: 18 }, () => ({
      x: this.playerPos.x,
      z: this.playerPos.z,
      yaw: this.playerYaw,
    }));

    // Snap camera near player on zone load
    const camX = this.playerPos.x + Math.sin(this.camYaw) * this.camDist;
    const camZ = this.playerPos.z + Math.cos(this.camYaw) * this.camDist;
    this.overworldCamera.position.set(camX, this.camHeight, camZ);
    this.overworldCamera.lookAt(this.playerPos.x, 1.0, this.playerPos.z);

    this.portalCooldown = 0.7;
    this.encounterCooldown = 1.0;
    this.showCompanionReaction(zone.biome === 'snow' ? '❄' : zone.biome === 'city' ? '⚡' : '♪');
  }

  private syncWorldItems(): void {
    const collected = new Set(this.state.collectedWorldItems);
    for (const entry of this.itemEntries) {
      entry.group.visible = !collected.has(entry.item.id);
    }
  }

  private syncNpcLabels(): void {
    const defeated = new Set(this.state.defeatedTrainers);
    for (const entry of this.npcEntries) {
      if (entry.npc.trainerId && defeated.has(entry.npc.trainerId) && entry.label) {
        this.zoneGroup.remove(entry.label);
        entry.label = createLabelSprite(`✓ ${entry.npc.name}`, '#86EFAC');
        entry.label.position.set(entry.actor.root.position.x, 2.35, entry.actor.root.position.z);
        this.zoneGroup.add(entry.label);
      }
    }
  }

  private spawnZoneLandmarksAndTraffic(zone: ZoneDef): void {
    // Interiors are fully furnished by buildInteriorRoom3D
    if (zone.isInterior) return;

    // 1) Mount iconic landmarks in Sunleaf Town (Sunleaf Gym) & Emerald City (Poké Center, Gym, House, Mart)
    if (zone.id === 'starter_town') {
      const sunleafGym = buildLandmarkGym3D(
        'SUNLEAF GYM',
        '1st Badge · Sunleaf Badge',
        0x16a34a,
        '#14532d',
        '#16a34a',
        1.0
      );
      sunleafGym.position.set(9 * CELL, 0, 2.0 * CELL);
      this.zoneGroup.add(sunleafGym);
    } else if (zone.id === 'emerald_highway') {
      const pokeCenter = buildCityPokeCenterBuilding3D(1.0);
      pokeCenter.position.set(6 * CELL, 0, 5.0 * CELL);
      this.zoneGroup.add(pokeCenter);

      const emeraldGym = buildLandmarkGym3D(
        'EMERALD GYM',
        'Emerald Badge Arena',
        0x059669,
        '#064e3b',
        '#059669',
        1.0
      );
      emeraldGym.position.set(32 * CELL, 0, 5.0 * CELL);
      this.zoneGroup.add(emeraldGym);

      const emeraldHouse = buildEmeraldHouseBuilding3D(1.0);
      emeraldHouse.position.set(6 * CELL, 0, 16.0 * CELL);
      this.zoneGroup.add(emeraldHouse);

      const emeraldMart = buildPokeMart3D(1.38);
      emeraldMart.position.set(32 * CELL, 0, 16.0 * CELL);
      this.zoneGroup.add(emeraldMart);

      const parkedBike = buildBicycle3D(0x10b981);
      parkedBike.group.position.set(34.5 * CELL, 0, 17.6 * CELL);
      parkedBike.group.rotation.y = -Math.PI / 3;
      this.zoneGroup.add(parkedBike.group);
    }

    // 2) Mount an iconic blue-roofed 3D Poké Mart directly behind each Merchant (skip Emerald City where mounted above)
    for (const npc of zone.npcs) {
      if (npc.role === 'merchant' && zone.id !== 'emerald_highway') {
        const mart = buildPokeMart3D(0.95);
        // Place neatly right behind the merchant inside a nearby building block or slightly offset north
        let mx = npc.x * CELL + CELL / 2;
        let mz = Math.max(CELL * 2.2, (npc.y - 1.6) * CELL);
        // Snap to closest solid building cluster center if within 4 tiles so it sits flush on architecture
        let bestDist = 4.6;
        for (let ty = 1; ty < zone.height - 1; ty++) {
          for (let tx = 1; tx < zone.width - 1; tx++) {
            if (zone.tiles[ty]?.[tx] === 5 && zone.tiles[ty]?.[tx + 1] === 5) {
              const d = Math.hypot(tx + 0.5 - npc.x, ty - npc.y);
              if (d < bestDist) {
                bestDist = d;
                mx = (tx + 1.0) * CELL;
                mz = (ty + 0.5) * CELL;
              }
            }
          }
        }
        mart.position.set(mx, 0, mz);
        this.zoneGroup.add(mart);

        // Place a parked showcase Bicycle near town/meadow/city/highway Poké Marts
        if (zone.biome === 'town' || zone.biome === 'meadow' || zone.biome === 'city') {
          const parkedBike = buildBicycle3D(0x0ea5e9);
          parkedBike.group.position.set(mx + 2.3, 0, mz + 1.2);
          parkedBike.group.rotation.y = -Math.PI / 3;
          this.zoneGroup.add(parkedBike.group);
        }
      } else if (npc.role === 'gym_leader') {
        // Place grand Pokémon Gym Arena crest facade centered on the nearest building cluster behind the Gym Leader
        let bestDist = 4.8;
        let gx = -1;
        let gz = -1;
        for (let ty = 1; ty < zone.height - 1; ty++) {
          for (let tx = 1; tx < zone.width - 1; tx++) {
            if (zone.tiles[ty]?.[tx] === 5 && zone.tiles[ty]?.[tx + 1] === 5) {
              const d = Math.hypot(tx + 0.5 - npc.x, ty - npc.y);
              if (d < bestDist) {
                bestDist = d;
                gx = (tx + 1.0) * CELL;
                gz = (ty + 0.5) * CELL;
              }
            }
          }
        }
        if (gx >= 0) {
          const gym = buildGymBuilding3D(zone.biome);
          gym.position.set(gx, 0, gz);
          gym.scale.set(1.18, 1.18, 1.18);
          this.zoneGroup.add(gym);
        }
      }
    }

    // 2) Street Lamps & Park Benches along cobblestone avenues in towns, cities, highways, and mountain villages
    if (
      zone.biome === 'town' ||
      zone.biome === 'city' ||
      zone.biome === 'mountain' ||
      zone.biome === 'snow'
    ) {
      let lampCount = 0;
      let benchCount = 0;
      for (let ty = 2; ty < zone.height - 2; ty += 4) {
        for (let tx = 3; tx < zone.width - 3; tx += 5) {
          if (zone.tiles[ty]?.[tx] !== 0) continue;
          const adjRoad =
            zone.tiles[ty - 1]?.[tx] === 10 ||
            zone.tiles[ty + 1]?.[tx] === 10 ||
            zone.tiles[ty]?.[tx - 1] === 10 ||
            zone.tiles[ty]?.[tx + 1] === 10;
          if (!adjRoad) continue;
          const nearNpc = zone.npcs.some((n) => Math.hypot(n.x - tx, n.y - ty) < 1.8);
          const nearPortal = zone.portals.some(
            (p) => tx >= p.x - 1 && tx <= p.x + p.w + 1 && ty >= p.y - 1 && ty <= p.y + p.h + 1
          );
          if (nearNpc || nearPortal) continue;

          if (lampCount < 14) {
            const lamp = buildStreetLamp3D(zone.biome);
            lamp.position.set(tx * CELL + CELL * 0.2, 0, ty * CELL + CELL * 0.2);
            this.zoneGroup.add(lamp);
            lampCount++;
          } else if (benchCount < 5 && (zone.biome === 'town' || zone.biome === 'city')) {
            const bench = buildParkBench3D();
            bench.position.set(tx * CELL + CELL / 2, 0, ty * CELL + CELL / 2);
            this.zoneGroup.add(bench);
            benchCount++;
          }
        }
      }
    }

    // 3) Parked Vehicles & Ambient Cruising 3D Cars on major roads!
    if (zone.id === 'starter_town') {
      const townCar = buildCar3D(0x2563eb, 'suv');
      townCar.group.position.set(14 * CELL, 0, 10 * CELL - 0.1);
      townCar.group.rotation.y = Math.PI / 2;
      this.zoneGroup.add(townCar.group);
    } else if (zone.id === 'electric_city') {
      const lanes: Array<{ z: number; minX: number; maxX: number; color: number; variant: 'sedan' | 'suv' | 'van'; speed: number; dir: 1 | -1; startX: number }> = [
        { z: 19.5 * CELL, minX: 4.5 * CELL, maxX: 30.5 * CELL, color: 0xfacc15, variant: 'sedan', speed: 7.4, dir: 1, startX: 10 * CELL },
        { z: 19.5 * CELL, minX: 4.5 * CELL, maxX: 30.5 * CELL, color: 0x0ea5e9, variant: 'van', speed: 6.2, dir: -1, startX: 26 * CELL },
      ];
      for (const l of lanes) {
        const rig = buildCar3D(l.color, l.variant);
        rig.group.position.set(l.startX, 0, l.z);
        rig.group.rotation.y = l.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        this.zoneGroup.add(rig.group);
        this.trafficCars.push({ rig, minX: l.minX, maxX: l.maxX, z: l.z, speed: l.speed, dir: l.dir });
      }
    } else if (zone.id === 'emerald_highway') {
      const lanes: Array<{ z: number; minX: number; maxX: number; color: number; variant: 'sedan' | 'suv' | 'van'; speed: number; dir: 1 | -1; startX: number }> = [
        { z: 20.5 * CELL, minX: 4.5 * CELL, maxX: 33.5 * CELL, color: 0x10b981, variant: 'suv', speed: 6.2, dir: -1, startX: 28 * CELL },
        { z: 21.3 * CELL, minX: 4.5 * CELL, maxX: 33.5 * CELL, color: 0x3b82f6, variant: 'sedan', speed: 6.8, dir: 1, startX: 11 * CELL },
        { z: 21.3 * CELL, minX: 4.5 * CELL, maxX: 33.5 * CELL, color: 0xfacc15, variant: 'van', speed: 5.5, dir: 1, startX: 24 * CELL },
      ];
      for (const l of lanes) {
        const rig = buildCar3D(l.color, l.variant);
        rig.group.position.set(l.startX, 0, l.z);
        rig.group.rotation.y = l.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        this.zoneGroup.add(rig.group);
        this.trafficCars.push({ rig, minX: l.minX, maxX: l.maxX, z: l.z, speed: l.speed, dir: l.dir });
      }
      // Parked Emerald City cruiser near central plaza
      const parkedSuv = buildCar3D(0xf8fafc, 'suv');
      parkedSuv.group.position.set(14 * CELL, 0, 18.2 * CELL);
      parkedSuv.group.rotation.y = Math.PI / 2;
      this.zoneGroup.add(parkedSuv.group);
    }
  }

  private spawnRoamingMonsters(zone: ZoneDef): void {
    if (!zone.wildPool || zone.wildPool.length === 0) return;

    const grassOrMeadowSpots: Array<{ x: number; y: number }> = [];
    const waterSpots: Array<{ x: number; y: number }> = [];
    const walkableFallbackSpots: Array<{ x: number; y: number }> = [];

    for (let y = 2; y < zone.height - 2; y++) {
      for (let x = 2; x < zone.width - 2; x++) {
        const tile = zone.tiles[y][x];
        if (Math.hypot(x - zone.spawnX, y - zone.spawnY) < 2.2) continue;
        if (tile === 2 || tile === 7) grassOrMeadowSpots.push({ x, y });
        else if (tile === 3) waterSpots.push({ x, y });
        else if (tile === 0 || tile === 4 || tile === 9) walkableFallbackSpots.push({ x, y });
      }
    }

    // Ultimate fallback if a tight map has no outer border margin
    if (grassOrMeadowSpots.length === 0 && waterSpots.length === 0 && walkableFallbackSpots.length === 0) {
      for (let y = 1; y < zone.height - 1; y++) {
        for (let x = 1; x < zone.width - 1; x++) {
          if (this.isTileWalkableCode(zone.tiles[y]?.[x])) {
            walkableFallbackSpots.push({ x, y });
          }
        }
      }
    }

    if (grassOrMeadowSpots.length === 0 && waterSpots.length === 0 && walkableFallbackSpots.length === 0) {
      return;
    }

    const genPool = zone.regionId
      ? MONSTER_SPECIES.filter(
          (s) =>
            s.region.toLowerCase() === zone.regionId &&
            s.rarity !== 'Legendary' &&
            !s.isMythical
        )
      : MONSTER_SPECIES.filter(
          (s) => s.id > 248 && s.habitats.includes(zone.id) && s.rarity !== 'Legendary' && !s.isMythical
        );
    const minLvl = Math.min(...zone.wildPool.map((w) => w.minLevel));
    const maxLvl = Math.max(...zone.wildPool.map((w) => w.maxLevel));

    const totalWeight = zone.wildPool.reduce((sum, w) => sum + w.weight, 0);
    const pickWild = () => {
      if (genPool.length > 0 && Math.random() < (zone.regionId ? 0.65 : 0.35)) {
        const extra = genPool[Math.floor(Math.random() * genPool.length)];
        const lvl = minLvl + Math.floor(Math.random() * Math.max(1, maxLvl - minLvl + 1));
        return { speciesId: extra.id, level: lvl };
      }
      let r = Math.random() * totalWeight;
      for (const w of zone.wildPool) {
        r -= w.weight;
        if (r <= 0) {
          const lvl = w.minLevel + Math.floor(Math.random() * (w.maxLevel - w.minLevel + 1));
          return { speciesId: w.speciesId, level: lvl };
        }
      }
      return { speciesId: zone.wildPool[0].speciesId, level: zone.wildPool[0].minLevel };
    };

    const rawSpotScore = grassOrMeadowSpots.length + waterSpots.length + walkableFallbackSpots.length * 0.25;
    const count = Math.min(12, Math.max(6, Math.floor(rawSpotScore / 6)));
    for (let i = 0; i < count; i++) {
      const chosen = pickWild();
      const sp = SPECIES_BY_ID[chosen.speciesId];
      if (!sp) continue;

      const isFlying =
        sp.element === 'Flying' ||
        sp.secondaryElement === 'Flying' ||
        sp.silhouette === 'bird' ||
        sp.silhouette === 'moth';
      const isAquatic =
        !isFlying &&
        waterSpots.length > 0 &&
        (sp.element === 'Water' || sp.silhouette === 'fish');

      const poolSpots = isAquatic
        ? waterSpots
        : grassOrMeadowSpots.length >= 6
        ? grassOrMeadowSpots
        : grassOrMeadowSpots.length > 0 && walkableFallbackSpots.length > 0
        ? i % 2 === 0
          ? grassOrMeadowSpots
          : walkableFallbackSpots
        : grassOrMeadowSpots.length > 0
        ? grassOrMeadowSpots
        : walkableFallbackSpots.length > 0
        ? walkableFallbackSpots
        : waterSpots;
      const spot = poolSpots[Math.floor(Math.random() * poolSpots.length)];

      const isShiny = Math.random() < 0.025;
      const group = this.buildOverworldMonsterSprite3D(sp.id, isShiny);
      const wx = spot.x * CELL + CELL / 2;
      const wz = spot.y * CELL + CELL / 2;
      const baseY = isFlying ? 1.15 : isAquatic ? 0.14 : 0;
      group.position.set(wx, baseY, wz);

      const label = createLabelSprite(
        `${sp.name} Lv.${chosen.level}`,
        sp.rarity === 'Legendary' ? '#FDE047' : isShiny ? '#F472B6' : '#F8FAFC'
      );
      label.scale.set(1.85, 0.46, 1);
      label.position.set(0, 2.08, 0);
      label.renderOrder = 10;
      (label.material as THREE.SpriteMaterial).depthTest = false;
      group.add(label);

      const temperament: RoamingWild3D['temperament'] =
        sp.rarity === 'Legendary' || sp.element === 'Dragon' || sp.element === 'Fire' || sp.element === 'Fighting'
          ? 'bold'
          : sp.element === 'Fairy' || sp.element === 'Electric' || sp.stage === 1
          ? i % 2 === 0
            ? 'timid'
            : 'curious'
          : 'curious';

      const spd = sp.baseStats?.spd ?? 55;
      const speed = THREE.MathUtils.clamp(1.25 + (spd / 100) * 2.1, 1.35, 3.6);

      this.zoneGroup.add(group);
      this.wildMonsters.push({
        id: `wild_${i}_${Date.now()}`,
        speciesId: sp.id,
        level: chosen.level,
        group,
        targetX: wx,
        targetZ: wz,
        homeX: wx,
        homeZ: wz,
        moveTimer: 0.4 + Math.random() * 1.8,
        restTimer: Math.random() < 0.25 ? 1.8 + Math.random() * 2.4 : 0,
        phase: Math.random() * Math.PI * 2,
        movementKind: isFlying ? 'flying' : isAquatic ? 'aquatic' : 'ground',
        temperament,
        speed,
        baseY,
        facingSign: i % 2 === 0 ? 1 : -1,
      });
    }

    const pokeApiLoaded = this.wildMonsters.filter((w) =>
      this.loadedSpriteCacheKeys.has(String(w.group.userData.spriteCacheKey ?? ''))
    ).length;
    console.debug(
      `[Overworld Spawn] Zone "${zone.name}": spawned ${this.wildMonsters.length} wild Pokémon (${pokeApiLoaded} cached PokeAPI PNGs, ${this.wildMonsters.length} immediate sprites visible)`
    );
  }

  /** Zero-GC tile BFS returning next world center (x,z) toward goal tile. */
  private findNextBfsStep(
    zone: ZoneDef,
    startTx: number,
    startTz: number,
    goalTx: number,
    goalTz: number
  ): { x: number; z: number } | null {
    const w = zone.width;
    const h = zone.height;
    if (
      startTx < 0 ||
      startTz < 0 ||
      startTx >= w ||
      startTz >= h ||
      goalTx < 0 ||
      goalTz < 0 ||
      goalTx >= w ||
      goalTz >= h
    ) {
      return null;
    }
    if (startTx === goalTx && startTz === goalTz) return null;

    this.navStamp++;
    if (this.navStamp > 1_000_000) {
      this.navVisitedStamp.fill(0);
      this.navStamp = 1;
    }
    const stamp = this.navStamp;
    const startIdx = startTz * w + startTx;
    const goalIdx = goalTz * w + goalTx;

    let head = 0;
    let tail = 0;
    this.navQueue[tail++] = startIdx;
    this.navVisitedStamp[startIdx] = stamp;
    this.navParent[startIdx] = -1;

    let found = false;
    let steps = 0;
    while (head < tail && steps < 900) {
      steps++;
      const curr = this.navQueue[head++];
      if (curr === goalIdx) {
        found = true;
        break;
      }
      const cx = curr % w;
      const cz = Math.floor(curr / w);
      const dirs = [
        [cx + 1, cz],
        [cx - 1, cz],
        [cx, cz + 1],
        [cx, cz - 1],
      ];
      for (let d = 0; d < 4; d++) {
        const nx = dirs[d][0];
        const nz = dirs[d][1];
        if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const nIdx = nz * w + nx;
        if (this.navVisitedStamp[nIdx] === stamp) continue;
        if (nIdx !== goalIdx && !this.isTileWalkableCode(zone.tiles[nz]?.[nx])) continue;
        this.navVisitedStamp[nIdx] = stamp;
        this.navParent[nIdx] = curr;
        this.navQueue[tail++] = nIdx;
      }
    }

    if (!found) return null;
    let trace = goalIdx;
    while (this.navParent[trace] !== -1 && this.navParent[trace] !== startIdx) {
      trace = this.navParent[trace];
    }
    const stepTx = trace % w;
    const stepTz = Math.floor(trace / w);
    return {
      x: stepTx * CELL + CELL / 2,
      z: stepTz * CELL + CELL / 2,
    };
  }

  private isCompanionSpotWalkable(zone: ZoneDef, wx: number, wz: number): boolean {
    const tx = Math.floor(wx / CELL);
    const tz = Math.floor(wz / CELL);
    if (tx < 0 || tz < 0 || tx >= zone.width || tz >= zone.height) return false;
    return this.isTileWalkableCode(zone.tiles[tz]?.[tx]);
  }

  private getCompanionGoalNearPlayer(zone: ZoneDef, followDist = 1.65): { x: number; z: number } {
    const idealX = this.playerPos.x - Math.sin(this.playerYaw) * followDist;
    const idealZ = this.playerPos.z - Math.cos(this.playerYaw) * followDist;
    if (
      this.isCompanionSpotWalkable(zone, idealX, idealZ) &&
      Math.hypot(idealX - this.playerPos.x, idealZ - this.playerPos.z) >= 1.0
    ) {
      return { x: idealX, z: idealZ };
    }

    // Find nearest walkable spot around player without standing on top of the player
    let bestX = idealX;
    let bestZ = idealZ;
    let bestScore = Number.POSITIVE_INFINITY;
    const radii = [1.65, 2.1, 1.35, 2.7];
    for (const rad of radii) {
      for (let i = 0; i < 12; i++) {
        const ang = this.playerYaw + Math.PI + (i / 12) * Math.PI * 2;
        const cx = this.playerPos.x + Math.sin(ang) * rad;
        const cz = this.playerPos.z + Math.cos(ang) * rad;
        if (!this.isCompanionSpotWalkable(zone, cx, cz)) continue;
        const distPlayer = Math.hypot(cx - this.playerPos.x, cz - this.playerPos.z);
        if (distPlayer < 1.0) continue;
        const score = Math.hypot(cx - idealX, cz - idealZ);
        if (score < bestScore) {
          bestScore = score;
          bestX = cx;
          bestZ = cz;
        }
      }
      if (Number.isFinite(bestScore)) return { x: bestX, z: bestZ };
    }

    // Tile-level fallback scan around player tile
    const pTx = Math.floor(this.playerPos.x / CELL);
    const pTz = Math.floor(this.playerPos.z / CELL);
    for (let r = 1; r <= 3; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const tx = pTx + dx;
          const tz = pTz + dz;
          if (tx < 0 || tz < 0 || tx >= zone.width || tz >= zone.height) continue;
          if (!this.isTileWalkableCode(zone.tiles[tz]?.[tx])) continue;
          const wx = tx * CELL + CELL / 2;
          const wz = tz * CELL + CELL / 2;
          const d = Math.hypot(wx - idealX, wz - idealZ);
          if (d < bestScore) {
            bestScore = d;
            bestX = wx;
            bestZ = wz;
          }
        }
      }
      if (Number.isFinite(bestScore)) return { x: bestX, z: bestZ };
    }

    const safe = this.clampToSafeTile(zone, pTx, pTz);
    return { x: safe.tx * CELL + CELL / 2, z: safe.ty * CELL + CELL / 2 };
  }

  private placeCompanionSafelyNearPlayer(zone: ZoneDef, useTrail: boolean): void {
    if (!this.companionGroup) return;
    if (useTrail && this.trail.length > 0) {
      for (let i = 0; i < this.trail.length; i++) {
        const pt = this.trail[i];
        const dPlayer = Math.hypot(pt.x - this.playerPos.x, pt.z - this.playerPos.z);
        if (dPlayer >= 1.2 && dPlayer <= 3.6 && this.isCompanionSpotWalkable(zone, pt.x, pt.z)) {
          this.companionGroup.position.set(pt.x, 0, pt.z);
          return;
        }
      }
    }
    const goal = this.getCompanionGoalNearPlayer(zone, 1.65);
    this.companionGroup.position.set(goal.x, 0, goal.z);
  }

  private spawnWeather3D(zone: ZoneDef, kind: DynamicWeatherKind): void {
    if (this.weatherPoints) {
      this.zoneGroup.remove(this.weatherPoints);
      this.weatherPoints.geometry.dispose();
      (this.weatherPoints.material as THREE.Material).dispose();
      this.weatherPoints = null;
    }
    if (kind === 'clear') {
      this.grassUniforms.uWindStrength.value = 0.85;
      return;
    }

    const colorMap: Record<Exclude<DynamicWeatherKind, 'clear'>, number> = {
      leaves: 0x86efac,
      sparkles: 0xc4b5fd,
      sparks: 0xfde047,
      rain: 0x7dd3fc,
      storm: 0xbae6fd,
      sand: 0xfdba74,
      snow: 0xf8fafc,
      embers: 0xfb7185,
    };

    const count = kind === 'storm' ? 320 : kind === 'rain' ? 240 : 180;
    const positions = new Float32Array(count * 3);
    const maxW = zone.width * CELL;
    const maxD = zone.height * CELL;
    for (let i = 0; i < count; i++) {
      positions[i * 3] = Math.random() * maxW;
      positions[i * 3 + 1] = 0.5 + Math.random() * 12;
      positions[i * 3 + 2] = Math.random() * maxD;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: colorMap[kind],
      size: kind === 'rain' || kind === 'storm' ? 0.16 : 0.24,
      transparent: true,
      opacity: kind === 'storm' ? 0.88 : 0.78,
    });
    this.weatherPoints = new THREE.Points(geo, mat);
    this.zoneGroup.add(this.weatherPoints);

    if (kind === 'storm') {
      this.weatherVel.set(-2.4, -14.0, 0.9);
      this.grassUniforms.uWindStrength.value = 1.95;
    } else if (kind === 'rain') {
      this.weatherVel.set(-1.1, -11.0, 0.5);
      this.grassUniforms.uWindStrength.value = 1.35;
    } else if (kind === 'sand') {
      this.weatherVel.set(-5.8, -0.6, 1.3);
      this.grassUniforms.uWindStrength.value = 1.7;
    } else if (kind === 'embers') {
      this.weatherVel.set(0.4, 1.9, -0.4);
      this.grassUniforms.uWindStrength.value = 1.1;
    } else {
      this.weatherVel.set(0.95, -1.6, 0.35);
      this.grassUniforms.uWindStrength.value = 1.15;
    }
  }

  private isWalkableWorld(wx: number, wz: number, fromWx?: number, fromWz?: number): boolean {
    const zone = ZONES[this.state.zoneId];
    const half = 0.5;
    const corners = [
      [wx - half, wz - half],
      [wx + half, wz - half],
      [wx - half, wz + half],
      [wx + half, wz + half],
    ];

    for (const [cx, cz] of corners) {
      const tx = Math.floor(cx / CELL);
      const ty = Math.floor(cz / CELL);
      if (tx < 0 || ty < 0 || tx >= zone.width || ty >= zone.height) return false;
      const tile = zone.tiles[ty]?.[tx];
      if (!this.isTileWalkableCode(tile)) return false;
    }

    const npcRadius = 1.12;
    for (const entry of this.npcEntries) {
      const nx = entry.actor.root.position.x;
      const nz = entry.actor.root.position.z;
      const nextDist = Math.hypot(wx - nx, wz - nz);
      if (nextDist < npcRadius) {
        // If already clipped inside/under an NPC (e.g. from an older save), ALWAYS allow moving outward!
        if (fromWx !== undefined && fromWz !== undefined) {
          const curDist = Math.hypot(fromWx - nx, fromWz - nz);
          if (curDist < npcRadius && nextDist >= curDist - 0.001) {
            continue;
          }
        }
        return false;
      }
    }
    return true;
  }

  /** Automatically nudges the player cleanly outward if they ever overlap an NPC or Rival. */
  private resolveNpcOverlap(dt: number): void {
    const minSep = 1.14;
    for (const entry of this.npcEntries) {
      const nx = entry.actor.root.position.x;
      const nz = entry.actor.root.position.z;
      const dx = this.playerPos.x - nx;
      const dz = this.playerPos.z - nz;
      const dist = Math.hypot(dx, dz);
      if (dist < minSep) {
        const pushSpeed = Math.max(4.5, (minSep - dist) * 14);
        let dirX = dist > 0.001 ? dx / dist : 0;
        let dirZ = dist > 0.001 ? dz / dist : 1;
        // Try escaping along radial direction; fall back to cardinal directions if blocked by a wall
        const candidates: Array<[number, number]> = [
          [dirX, dirZ],
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ];
        const step = Math.min(minSep - dist + 0.08, pushSpeed * dt);
        for (const [cx, cz] of candidates) {
          const tx = this.playerPos.x + cx * step;
          const tz = this.playerPos.z + cz * step;
          if (this.isWalkableWorld(tx, tz, this.playerPos.x, this.playerPos.z)) {
            this.playerPos.x = tx;
            this.playerPos.z = tz;
            break;
          }
        }
      }
    }
  }

  private findNearestInteractable():
    | { kind: 'npc'; npc: NpcDef; label: string }
    | { kind: 'item'; item: WorldItemDef; label: string }
    | null {
    const px = this.playerPos.x;
    const pz = this.playerPos.z;

    for (const entry of this.npcEntries) {
      const dist = Math.hypot(px - entry.actor.root.position.x, pz - entry.actor.root.position.z);
      if (dist < 2.8) {
        return { kind: 'npc', npc: entry.npc, label: `Space · Talk to ${entry.npc.name}` };
      }
    }

    const collected = new Set(this.state.collectedWorldItems);
    for (const entry of this.itemEntries) {
      if (collected.has(entry.item.id)) continue;
      const dist = Math.hypot(px - entry.group.position.x, pz - entry.group.position.z);
      if (dist < 2.2) {
        return { kind: 'item', item: entry.item, label: 'Space · Pick Up Item' };
      }
    }
    return null;
  }

  private handleInteract(): void {
    const target = this.findNearestInteractable();
    if (!target) return;
    soundEngine.playUiClick();
    if (target.kind === 'npc') this.callbacks.onInteractNpc(target.npc);
    else this.callbacks.onPickupItem(target.item);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dtCap = this.isSoftwareGl ? 0.12 : 0.05;
    const dt = Math.min(rawDt, dtCap);
    const elapsed = this.clock.elapsedTime;

    if (this.arenaState.mode === 'overworld') {
      this.updateOverworld(dt, elapsed);
      this.renderer.render(this.overworldScene, this.overworldCamera);
    } else {
      this.updateArena(dt, elapsed);
      this.renderer.render(this.arenaScene, this.arenaCamera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateArena(dt: number, elapsed: number): void {
    // Decay impact light, camera focus punch, and shake
    this.arenaImpactLight.intensity = THREE.MathUtils.damp(this.arenaImpactLight.intensity, 0, 10, dt);
    this.arenaShake = Math.max(0, this.arenaShake - dt * 1.45);
    this.arenaCamFocus.x = THREE.MathUtils.damp(this.arenaCamFocus.x, 0, 5.5, dt);
    this.arenaCamFocus.y = THREE.MathUtils.damp(this.arenaCamFocus.y, 0, 5.5, dt);
    this.arenaCamZoom = THREE.MathUtils.damp(this.arenaCamZoom, 0, 6.0, dt);

    if (this.arenaState.mode === 'battle') {
      const { camZ, camY } = this.getArenaBattleFraming();
      const shakeX = this.arenaShake > 0 ? Math.sin(elapsed * 58) * this.arenaShake : 0;
      const shakeY = this.arenaShake > 0 ? Math.cos(elapsed * 47) * this.arenaShake * 0.7 : 0;
      this.arenaCamera.position.x = THREE.MathUtils.damp(
        this.arenaCamera.position.x,
        this.arenaCamFocus.x + shakeX,
        14,
        dt
      );
      this.arenaCamera.position.y = THREE.MathUtils.damp(
        this.arenaCamera.position.y,
        camY + shakeY,
        14,
        dt
      );
      this.arenaCamera.position.z = THREE.MathUtils.damp(
        this.arenaCamera.position.z,
        camZ + this.arenaCamZoom,
        10,
        dt
      );
      this.arenaCamera.lookAt(this.arenaCamFocus.x * 0.7, 0.85, this.arenaCamFocus.y * 0.35);
    }

    if (this.arenaPlayerPadRing) {
      const pulse = 1 + Math.sin(elapsed * 3.0) * 0.04;
      this.arenaPlayerPadRing.scale.setScalar(pulse);
    }
    if (this.arenaEnemyPadRing) {
      const pulse = 1 + Math.sin(elapsed * 3.0 + 1.4) * 0.04;
      this.arenaEnemyPadRing.scale.setScalar(pulse);
    }

    if (this.arenaPlayerGroup) {
      this.arenaPlayerLunge = Math.max(0, this.arenaPlayerLunge - dt * 3.8);
      this.arenaPlayerFlash = Math.max(0, this.arenaPlayerFlash - dt * 3.2);
      this.arenaPlayerRecoil = Math.max(0, this.arenaPlayerRecoil - dt * 3.4);
      const lungeOffset = Math.sin(Math.min(1, this.arenaPlayerLunge) * Math.PI) * 1.45;
      const recoilOffset = Math.sin(this.arenaPlayerRecoil * Math.PI) * 0.65;
      const shift = lungeOffset - recoilOffset;
      this.arenaPlayerGroup.position.set(
        ARENA_PLAYER_POS.x + shift * ARENA_DIR_X,
        Math.sin(elapsed * 3.2) * 0.06 + recoilOffset * 0.18,
        ARENA_PLAYER_POS.z + shift * ARENA_DIR_Z
      );
      this.arenaPlayerGroup.rotation.y = ARENA_PLAYER_YAW + Math.sin(elapsed * 2.2) * 0.035;
      this.arenaPlayerGroup.rotation.z = recoilOffset * 0.25;
      this.arenaPlayerGroup.visible =
        this.arenaPlayerFlash <= 0 || Math.floor(this.arenaPlayerFlash * 18) % 2 === 0;
    }

    if (this.arenaEnemyGroup) {
      this.arenaEnemyLunge = Math.max(0, this.arenaEnemyLunge - dt * 3.8);
      this.arenaEnemyFlash = Math.max(0, this.arenaEnemyFlash - dt * 3.2);
      this.arenaEnemyRecoil = Math.max(0, this.arenaEnemyRecoil - dt * 3.4);
      const lungeOffset = Math.sin(Math.min(1, this.arenaEnemyLunge) * Math.PI) * 1.45;
      const recoilOffset = Math.sin(this.arenaEnemyRecoil * Math.PI) * 0.65;
      const shift = lungeOffset - recoilOffset;

      if (this.arenaState.mode === 'catch') {
        const swayX = (this.arenaState.catchTargetX ?? 0) * 1.45;
        this.arenaEnemyGroup.position.set(swayX, Math.abs(Math.sin(elapsed * 3.8)) * 0.16, -0.3);
        this.arenaEnemyGroup.rotation.y = Math.sin(elapsed * 1.8) * 0.35;
      } else {
        this.arenaEnemyGroup.position.set(
          ARENA_ENEMY_POS.x - shift * ARENA_DIR_X,
          Math.sin(elapsed * 3.2 + 1.2) * 0.06 + recoilOffset * 0.18,
          ARENA_ENEMY_POS.z - shift * ARENA_DIR_Z
        );
        this.arenaEnemyGroup.rotation.y = ARENA_ENEMY_YAW + Math.sin(elapsed * 2.2 + 1.1) * 0.035;
        this.arenaEnemyGroup.rotation.z = -recoilOffset * 0.25;
      }
      this.arenaEnemyGroup.visible =
        this.arenaEnemyFlash <= 0 || Math.floor(this.arenaEnemyFlash * 18) % 2 === 0;
      if (
        this.arenaState.mode === 'catch' &&
        (this.arenaState.catchPhase === 'wobbling' || this.arenaState.catchPhase === 'caught')
      ) {
        this.arenaEnemyGroup.visible = false;
      }
    }

    // Update active 3D battle FX
    for (let i = this.arenaFxList.length - 1; i >= 0; i--) {
      const fx = this.arenaFxList[i];
      fx.age += dt;
      const t = Math.min(1, fx.age / fx.maxAge);

      if (fx.kind === 'projectile' && fx.obj && fx.start && fx.end) {
        _vecA.lerpVectors(fx.start, fx.end, t);
        _vecA.y += Math.sin(t * Math.PI) * 0.85;
        fx.obj.position.copy(_vecA);
        fx.obj.rotation.x += dt * (fx.spin ?? 12);
        fx.obj.rotation.y += dt * (fx.spin ?? 12);

        // Emit glowing elemental trail particles during projectile flight
        if (fx.trailCol !== undefined) {
          fx.trailAccum = (fx.trailAccum ?? 0) + dt;
          if (fx.trailAccum >= 0.032) {
            fx.trailAccum = 0;
            const trailMat = new THREE.MeshBasicMaterial({
              color: fx.trailCol,
              transparent: true,
              opacity: 0.85,
            });
            const trailMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), trailMat);
            trailMesh.position.copy(_vecA);
            this.arenaStageGroup.add(trailMesh);
            this.arenaFxList.push({
              obj: trailMesh,
              age: 0,
              maxAge: 0.24,
              kind: 'particle',
              vel: new THREE.Vector3((Math.random() - 0.5) * 1.1, 0.6, (Math.random() - 0.5) * 1.1),
              gravity: 1.5,
              baseScale: 0.9,
            });
          }
        }
      } else if ((fx.kind === 'ring' || fx.kind === 'slash' || fx.kind === 'pillar' || fx.kind === 'dome') && fx.obj) {
        const s = THREE.MathUtils.lerp(fx.baseScale ?? 0.5, fx.endScale ?? 2.0, t);
        fx.obj.scale.setScalar(s);
        const mesh = fx.obj as THREE.Mesh;
        if (mesh.material && !Array.isArray(mesh.material)) {
          const maxOp = fx.kind === 'dome' ? 0.55 : 1;
          (mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, maxOp * (1 - t));
        }
      } else if (fx.kind === 'elementGroup' && fx.obj) {
        const s = THREE.MathUtils.lerp(fx.baseScale ?? 0.6, fx.endScale ?? 1.4, t);
        fx.obj.scale.setScalar(s);
        fx.obj.rotation.y += dt * (fx.spin ?? 4);
        if (fx.riseSpeed) fx.obj.position.y += fx.riseSpeed * dt;
        const opacity = Math.max(0, 1 - t * t);
        fx.obj.traverse((child) => {
          const m = child as THREE.Mesh;
          if (m.material && !Array.isArray(m.material)) {
            (m.material as THREE.MeshBasicMaterial).opacity = opacity;
          }
        });
      } else if (fx.kind === 'particle' && fx.obj && fx.vel) {
        fx.vel.y -= (fx.gravity ?? 8) * dt;
        fx.obj.position.addScaledVector(fx.vel, dt);
        fx.obj.rotation.x += dt * 7;
        fx.obj.rotation.y += dt * 5;
        const sc = Math.max(0.01, (fx.baseScale ?? 1) * (1 - t));
        fx.obj.scale.setScalar(sc);
        const mesh = fx.obj as THREE.Mesh;
        if (mesh.material && !Array.isArray(mesh.material)) {
          (mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t);
        }
      } else if (fx.kind === 'aura' && fx.obj && fx.vel) {
        fx.obj.position.addScaledVector(fx.vel, dt);
        fx.obj.rotation.y += dt * (fx.spin ?? 4);
        fx.obj.scale.setScalar(Math.max(0.01, 1 - t * 0.7));
        const mesh = fx.obj as THREE.Mesh;
        if (mesh.material && !Array.isArray(mesh.material)) {
          (mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t);
        }
      }

      if (fx.age >= fx.maxAge) {
        if (fx.onComplete) fx.onComplete();
        if (fx.obj) {
          this.arenaStageGroup.remove(fx.obj);
          this.disposeArenaObject(fx.obj);
        }
        this.arenaFxList.splice(i, 1);
      }
    }

    if (this.arenaCapsuleGroup && this.arenaState.mode === 'catch') {
      if (this.arenaState.catchPhase === 'throwing') {
        this.arenaCapsuleGroup.position.y = THREE.MathUtils.damp(this.arenaCapsuleGroup.position.y, 0.45, 7, dt);
        this.arenaCapsuleGroup.position.z = THREE.MathUtils.damp(this.arenaCapsuleGroup.position.z, -0.3, 7, dt);
        this.arenaCapsuleGroup.rotation.x += dt * 10;
      } else if (this.arenaState.catchPhase === 'wobbling') {
        this.arenaCapsuleGroup.position.set(0, 0.45, -0.3);
        this.arenaCapsuleGroup.rotation.x = 0;
        this.arenaCapsuleGroup.rotation.z = Math.sin(elapsed * 14) * 0.38;
      } else {
        this.arenaCapsuleGroup.position.set(0, 0.45, -0.3);
        this.arenaCapsuleGroup.rotation.set(0, elapsed * 1.5, 0);
      }
    }
  }

  private updateDayNightAndWeather(dt: number, elapsed: number, zone: ZoneDef): void {
    const pal = zone.regionVisualOverride ?? BIOME_3D[zone.biome];
    const isIndoor =
      Boolean(zone.isInterior) ||
      zone.biome === 'cave' ||
      zone.biome === 'ruins' ||
      zone.biome === 'league';
    const seasonProf = SEASON_PROFILES[this.season];

    // Automatic seasonal cycle (every ~90s)
    this.seasonTimer -= dt;
    if (this.seasonTimer <= 0) {
      this.seasonTimer = SEASON_DURATION_SEC;
      const nextIdx = (SEASON_ORDER.indexOf(this.season) + 1) % SEASON_ORDER.length;
      this.season = SEASON_ORDER[nextIdx];
      this.spawnSeasonParticles(zone, this.season);
    }

    // Dynamic living air gusts & wind direction sway
    this.windGustPhase += dt * 0.42;
    this.windAngle = 0.26 + Math.sin(this.windGustPhase * 0.55) * 0.22;
    const gustPulse = 0.72 + Math.sin(this.windGustPhase * 1.7) * 0.28 + Math.sin(this.windGustPhase * 3.1) * 0.14;
    const weatherWindBoost =
      this.activeWeather === 'storm' ? 1.85 : this.activeWeather === 'sand' ? 1.65 : this.activeWeather === 'rain' ? 1.3 : 1.0;
    const activeWind = seasonProf.windBase * gustPulse * weatherWindBoost;
    this.grassUniforms.uWindStrength.value = THREE.MathUtils.lerp(
      this.grassUniforms.uWindStrength.value,
      activeWind,
      Math.min(1, dt * 3.0)
    );
    const windDirX = Math.cos(this.windAngle);
    const windDirZ = Math.sin(this.windAngle);

    // Advance continuous grass shader clock
    this.grassUniforms.uTime.value = elapsed;

    // Scroll dual-layer water wave & bump shimmer UVs + gentle ocean bob
    if (this.animatedWaterTex) {
      this.animatedWaterTex.offset.x = (elapsed * 0.095) % 1;
      this.animatedWaterTex.offset.y = (elapsed * 0.145) % 1;
    }
    if (this.animatedWaterBumpTex) {
      this.animatedWaterBumpTex.offset.x = -(elapsed * 0.065) % 1;
      this.animatedWaterBumpTex.offset.y = (elapsed * 0.11) % 1;
    }
    if (this.waterInstancedMesh) {
      this.waterInstancedMesh.position.y = Math.sin(elapsed * 1.9) * 0.018;
    }
    for (const wf of this.waterfalls) {
      wf.streamTex.offset.y = -(elapsed * 0.9) % 1;
      const pulse = 0.92 + Math.sin(elapsed * 5.2) * 0.14;
      wf.foamRing.scale.setScalar(pulse);
    }

    // Animate soaring ambient 3D birds across outdoor skies
    for (const b of this.ambientBirds) {
      b.angle += b.speed * dt;
      const bx = b.cx + Math.cos(b.angle) * b.radius;
      const bz = b.cz + Math.sin(b.angle) * b.radius;
      b.group.position.set(bx, b.height + Math.sin(elapsed * 1.2 + b.flapOffset) * 0.65, bz);
      b.group.rotation.y = -b.angle;
      const flap = Math.sin(elapsed * 7.8 + b.flapOffset) * 0.55;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Keep atmospheric sky domes centered on camera & advancing subtly
    this.overworldSkyDome.position.copy(this.playerPos);
    this.overworldSkyUniforms.uTime.value = elapsed;
    this.arenaSkyUniforms.uTime.value = elapsed;

    // Smooth Day / Sunrise / Sunset / Night Cycle (~150s full loop) when enabled
    if (this.state.dynamicDayNight !== false) {
      this.dayTime = (this.dayTime + dt / 150) % 1;
    } else {
      this.dayTime = 0.42; // Crisp bright daytime
    }

    // Dynamic moving sun/moon arc vector (drives real-time Moment Shadows!)
    const sunArcAngle = (this.dayTime - 0.25) * Math.PI * 2; // 0 = sunrise, PI/2 = zenith, PI = sunset
    const isNight = this.dayTime >= 0.8 || this.dayTime < 0.2;
    const rawSunX = Math.cos(sunArcAngle) * 26;
    const rawSunY = isNight ? 18 : Math.max(8.5, Math.sin(Math.max(0.18, Math.min(Math.PI - 0.18, sunArcAngle))) * 28);
    const rawSunZ = 10 + Math.sin(sunArcAngle * 0.5) * 9;
    this.sunShadowShift.set(
      THREE.MathUtils.clamp(-(rawSunX / rawSunY) * 0.26, -0.38, 0.38),
      THREE.MathUtils.clamp(-(rawSunZ / rawSunY) * 0.26, -0.38, 0.38)
    );

    // Drift 3D clouds smoothly across outdoor sky + synchronized Moment Cloud Shadows on terrain
    if (this.cloudsMesh && this.cloudData.length > 0) {
      const maxW = zone.width * CELL + 14;
      const maxD = zone.height * CELL + 14;
      const cloudMat = this.cloudsMesh.material as THREE.MeshBasicMaterial;
      cloudMat.opacity = THREE.MathUtils.lerp(cloudMat.opacity, seasonProf.cloudOpacity, Math.min(1, dt * 1.2));
      const shadowShiftX = THREE.MathUtils.clamp(-(rawSunX / rawSunY) * 7.5, -10, 10);
      const shadowShiftZ = THREE.MathUtils.clamp(-(rawSunZ / rawSunY) * 7.5, -10, 10);

      let ci = 0;
      let si = 0;
      for (const c of this.cloudData) {
        c.x += c.spd * activeWind * windDirX * dt;
        c.z += c.spd * activeWind * windDirZ * dt * 0.45;
        if (c.x > maxW) c.x = -14;
        if (c.x < -14) c.x = maxW;
        if (c.z > maxD) c.z = -14;
        if (c.z < -14) c.z = maxD;

        const puffOffsets = [
          [0, 0, 0, 1.0],
          [-c.sx * 0.52, -0.15, 0.25, 0.72],
          [c.sx * 0.55, -0.1, -0.2, 0.78],
        ];
        for (const [ox, oy, oz, pScale] of puffOffsets) {
          _dummy.position.set(c.x + ox, c.y + oy, c.z + oz);
          _dummy.scale.set(c.sx * pScale, c.sy * pScale, c.sz * pScale);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          this.cloudsMesh.setMatrixAt(ci++, _dummy.matrix);
        }

        if (this.cloudShadowMesh) {
          _dummy.position.set(c.x + shadowShiftX, 0.036, c.z + shadowShiftZ);
          _dummy.scale.set(c.sx * 3.1, 1, c.sz * 2.9);
          _dummy.rotation.set(0, this.windAngle * 0.25, 0);
          _dummy.updateMatrix();
          this.cloudShadowMesh.setMatrixAt(si++, _dummy.matrix);
        }
      }
      this.cloudsMesh.instanceMatrix.needsUpdate = true;
      if (this.cloudShadowMesh) {
        this.cloudShadowMesh.instanceMatrix.needsUpdate = true;
        const csMat = this.cloudShadowMesh.material as THREE.MeshBasicMaterial;
        const targetShadowOp = isNight ? 0.2 : this.activeWeather === 'storm' ? 0.8 : 0.62;
        csMat.opacity = THREE.MathUtils.lerp(csMat.opacity, targetShadowOp, Math.min(1, dt * 1.5));
      }
    }

    // Animate visible Air / Wind Ribbons gliding across the overworld
    if (this.windRibbonsMesh && this.windRibbonData.length > 0) {
      const maxW = zone.width * CELL + 10;
      const maxD = zone.height * CELL + 10;
      const rMat = this.windRibbonsMesh.material as THREE.MeshBasicMaterial;
      const targetRibbonOp = THREE.MathUtils.clamp(0.18 + (activeWind - 0.8) * 0.22, 0.16, 0.5);
      rMat.opacity = THREE.MathUtils.lerp(rMat.opacity, targetRibbonOp, Math.min(1, dt * 2.0));

      for (let i = 0; i < this.windRibbonData.length; i++) {
        const r = this.windRibbonData[i];
        r.x += r.spd * activeWind * windDirX * dt;
        r.z += r.spd * activeWind * windDirZ * dt;
        if (r.x > maxW) r.x = -10;
        if (r.x < -10) r.x = maxW;
        if (r.z > maxD) r.z = -10;
        if (r.z < -10) r.z = maxD;

        const swayY = Math.sin(elapsed * 2.2 + r.phase) * r.amp;
        _dummy.position.set(r.x, r.y + swayY, r.z);
        _dummy.scale.set(r.len * (0.85 + activeWind * 0.22), 1 + Math.sin(elapsed * 3.1 + r.phase) * 0.15, 1);
        _dummy.rotation.set(0, -this.windAngle, Math.sin(elapsed * 1.7 + r.phase) * 0.08);
        _dummy.updateMatrix();
        this.windRibbonsMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.windRibbonsMesh.instanceMatrix.needsUpdate = true;
    }

    // Animate Seasonal Ambient Air Particles (blossom petals, summer motes, autumn leaves, snowflakes)
    if (this.seasonPoints) {
      const posAttr = this.seasonPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const maxW = zone.width * CELL + 8;
      const maxD = zone.height * CELL + 8;
      for (let i = 0; i < posAttr.count; i++) {
        const ph = this.seasonParticlePhases[i] ?? 0;
        const flutterX = Math.sin(elapsed * 1.8 + ph) * seasonProf.particleDriftAmp;
        const flutterZ = Math.cos(elapsed * 1.5 + ph * 1.3) * seasonProf.particleDriftAmp;
        let px = posAttr.getX(i) + (seasonProf.particleVx * activeWind * windDirX + flutterX * 0.45) * dt;
        let py = posAttr.getY(i) + seasonProf.particleVy * dt;
        let pz = posAttr.getZ(i) + (seasonProf.particleVz * activeWind + flutterZ * 0.45) * dt;
        if (px < -4) px += maxW;
        if (px > maxW - 4) px -= maxW;
        if (py < 0.25) py = 11.8;
        if (py > 12.2) py = 0.45;
        if (pz < -4) pz += maxD;
        if (pz > maxD - 4) pz -= maxD;
        posAttr.setXYZ(i, px, py, pz);
      }
      posAttr.needsUpdate = true;
    }

    if (!isIndoor) {
      let skyMult = 1.0;
      let sunTint = 0xfff7ed;
      let tintSky = pal.sky;
      if (this.dayTime >= 0.2 && this.dayTime < 0.32) {
        // Sunrise
        const t = (this.dayTime - 0.2) / 0.12;
        skyMult = THREE.MathUtils.lerp(0.55, 1.0, t);
        sunTint = 0xfdba74;
        _color.setHex(pal.sky).lerp(new THREE.Color(0xfca5a5), (1 - t) * 0.45);
        tintSky = _color.getHex();
      } else if (this.dayTime >= 0.68 && this.dayTime < 0.8) {
        // Sunset
        const t = (this.dayTime - 0.68) / 0.12;
        skyMult = THREE.MathUtils.lerp(1.0, 0.58, t);
        sunTint = 0xfb923c;
        _color.setHex(pal.sky).lerp(new THREE.Color(0xf97316), t * 0.42);
        tintSky = _color.getHex();
      } else if (isNight) {
        // Moonlit Night
        skyMult = 0.48;
        sunTint = 0x93c5fd;
        _color.setHex(pal.sky).lerp(new THREE.Color(0x0f172a), 0.72);
        tintSky = _color.getHex();
      }

      // Blend seasonal atmosphere tint smoothly over sky dome, fog, sunlight & terrain foliage
      _color.setHex(tintSky).lerp(new THREE.Color(seasonProf.skyTint), seasonProf.skyBlend);
      this.overworldScene.background = _color.clone();
      const topCol = _color.clone().multiplyScalar(isNight ? 0.35 : 0.72);
      const horizonCol = _color.clone().lerp(new THREE.Color(pal.fog), 0.32).lerp(new THREE.Color(seasonProf.fogTint), seasonProf.fogBlend);
      this.overworldSkyUniforms.uTopColor.value.copy(topCol);
      this.overworldSkyUniforms.uHorizonColor.value.copy(horizonCol);
      this.overworldSkyUniforms.uBottomColor.value.set(pal.ground).multiplyScalar(isNight ? 0.18 : 0.45);
      this.overworldSkyUniforms.uSunDir.value.set(rawSunX, rawSunY, rawSunZ).normalize();
      this.overworldSkyUniforms.uSunColor.value.setHex(sunTint);
      this.overworldSkyUniforms.uStarIntensity.value = isNight ? 0.95 : this.dayTime >= 0.72 || this.dayTime < 0.25 ? 0.35 : 0.0;

      if (this.overworldScene.fog instanceof THREE.FogExp2) {
        this.overworldScene.fog.color.copy(horizonCol);
      }

      _color.setHex(sunTint).lerp(new THREE.Color(seasonProf.sunTint), seasonProf.sunBlend);
      this.sunLight.color.copy(_color);
      this.sunLight.intensity = 1.72 * skyMult + this.lightningFlash;
      this.hemiLight.intensity = 0.85 * skyMult + 0.16;

      // Update live directional sun position around player so cast shadows move across the day!
      this.sunLight.position.set(this.playerPos.x + rawSunX, rawSunY, this.playerPos.z + rawSunZ);
      this.sunLight.target.position.copy(this.playerPos);
      this.sunLight.target.updateMatrixWorld();

      // Smoothly tint seasonal terrain, grass, mountains & tree/bush canopies
      const lerpAlpha = Math.min(1, dt * 1.4);
      const isBiomeFixed = zone.biome === 'snow' || zone.biome === 'desert' || zone.biome === 'city';
      const biomeBlendScale = isBiomeFixed ? 0.22 : 1.0;

      if (this.seasonalGroundMat) {
        _color
          .copy(this.seasonalBaseGroundTint)
          .lerp(new THREE.Color(seasonProf.groundTint), seasonProf.groundBlend * biomeBlendScale);
        this.seasonalGroundMat.color.lerp(_color, lerpAlpha);
      }
      if (this.seasonalGrassMat) {
        _color
          .copy(this.seasonalBaseGrassColor)
          .lerp(new THREE.Color(seasonProf.grassTint), seasonProf.grassBlend * biomeBlendScale);
        this.seasonalGrassMat.color.lerp(_color, lerpAlpha);
      }
      if (this.seasonalPeakMat) {
        _color
          .copy(this.seasonalBasePeakColor)
          .lerp(new THREE.Color(seasonProf.groundTint), seasonProf.groundBlend * 0.45 * biomeBlendScale);
        this.seasonalPeakMat.color.lerp(_color, lerpAlpha);
      }
      for (const entry of this.seasonalFoliageEntries) {
        const targetHex = entry.kind === 'top' ? seasonProf.foliageTop : seasonProf.foliageBase;
        _color.copy(entry.baseColor).lerp(new THREE.Color(targetHex), seasonProf.foliageBlend * biomeBlendScale);
        entry.mat.color.lerp(_color, lerpAlpha);
      }
    }

    // Dynamic weather shifts & occasional thunderstorm lightning (outdoor zones only)
    if (!zone.isInterior) {
      this.weatherSwitchTimer -= dt;
      if (this.weatherSwitchTimer <= 0) {
        this.weatherSwitchTimer = 38 + Math.random() * 24;
        const baseW = this.mapZoneBaseWeather(zone);
        let nextW: DynamicWeatherKind = baseW;
        if (zone.biome === 'town' || zone.biome === 'meadow' || zone.biome === 'forest') {
          const roll = Math.random();
          nextW =
            this.season === 'winter'
              ? roll < 0.72
                ? 'snow'
                : 'clear'
              : roll < 0.45
              ? baseW
              : roll < 0.75
              ? 'clear'
              : roll < 0.92
              ? 'rain'
              : 'storm';
        } else if (zone.biome === 'mountain') {
          const roll = Math.random();
          nextW = this.season === 'winter' ? 'snow' : roll < 0.5 ? 'rain' : roll < 0.78 ? 'storm' : 'clear';
        } else if (zone.biome === 'snow') {
          nextW = Math.random() < 0.75 ? 'snow' : 'clear';
        } else if (zone.biome === 'desert') {
          nextW = Math.random() < 0.65 ? 'sand' : 'clear';
        }
        if (nextW !== this.activeWeather) {
          this.activeWeather = nextW;
          this.spawnWeather3D(zone, nextW);
        }
      }

      if (this.activeWeather === 'storm') {
        this.lightningTimer -= dt;
        if (this.lightningTimer <= 0) {
          this.lightningTimer = 5 + Math.random() * 7;
          this.lightningFlash = 2.6;
        }
      }
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 9);
    } else {
      this.lightningFlash = 0;
    }
    this.emitEnvStatusIfChanged();
  }

  private updateOverworld(dt: number, elapsed: number): void {
    const zone = ZONES[this.state.zoneId];

    this.updateDayNightAndWeather(dt, elapsed, zone);

    // Rotate heal pad rings
    for (const r of this.healRings) {
      r.rotation.z = elapsed * 1.4;
    }

    // Bob item capsules
    for (const entry of this.itemEntries) {
      if (entry.group.visible) {
        entry.group.rotation.y = elapsed * 1.8;
      }
    }

    // Animate 3D weather particles
    if (this.weatherPoints) {
      const posAttr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const maxW = zone.width * CELL;
      const maxD = zone.height * CELL;
      for (let i = 0; i < posAttr.count; i++) {
        let px = posAttr.getX(i) + this.weatherVel.x * dt;
        let py = posAttr.getY(i) + this.weatherVel.y * dt;
        let pz = posAttr.getZ(i) + this.weatherVel.z * dt;
        if (px < 0) px += maxW;
        if (px > maxW) px -= maxW;
        if (py < 0.2) py = 12;
        if (py > 12.5) py = 0.4;
        if (pz < 0) pz += maxD;
        if (pz > maxD) pz -= maxD;
        posAttr.setXYZ(i, px, py, pz);
      }
      posAttr.needsUpdate = true;
    }

    if (this.reactionTimer > 0) {
      this.reactionTimer -= dt;
      if (this.reactionTimer <= 0) this.callbacks.onCompanionReactionChange(null);
    }

    if (this.state.paused) return;

    if (this.portalCooldown > 0) this.portalCooldown -= dt;
    if (this.encounterCooldown > 0) this.encounterCooldown -= dt;

    // Camera yaw orbit keys Q / R
    if (this.heldKeys.has('KeyQ')) this.camYaw -= 1.8 * dt;
    if (this.heldKeys.has('KeyR')) this.camYaw += 1.8 * dt;

    // Input movement relative to camera yaw
    let inX = this.virtualMove.dx;
    let inZ = this.virtualMove.dy;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) inX -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) inX += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) inZ -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) inZ += 1;

    const moving = inX !== 0 || inZ !== 0;
    const sprinting = Boolean(
      this.virtualMove.sprint || this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight')
    );
    const tileUnderPlayer = zone.tiles[Math.floor(this.playerPos.z / CELL)]?.[Math.floor(this.playerPos.x / CELL)];
    const onFastRoad = tileUnderPlayer === 10 || tileUnderPlayer === 4 || tileUnderPlayer === 8;
    const speed =
      this.vehicleMode === 'car'
        ? onFastRoad
          ? sprinting
            ? 20.5
            : 16.5
          : tileUnderPlayer === 2
          ? 11.2
          : sprinting
          ? 16.8
          : 13.8
        : this.vehicleMode === 'bike'
        ? sprinting
          ? 14.8
          : 12.2
        : sprinting
        ? 10.6
        : 7.0;
    let movedStepDist = 0;

    if (moving) {
      const len = Math.hypot(inX, inZ);
      const analogScale = Math.min(1, Math.max(0.28, len));
      const nx = inX / len;
      const nz = inZ / len;

      // Rotate input vector by camera yaw
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const worldDx = nx * cosY + nz * sinY;
      const worldDz = -nx * sinY + nz * cosY;

      const prevPx = this.playerPos.x;
      const prevPz = this.playerPos.z;
      const tryX = prevPx + worldDx * speed * analogScale * dt;
      const tryZ = prevPz + worldDz * speed * analogScale * dt;

      if (this.isWalkableWorld(tryX, this.playerPos.z, prevPx, prevPz)) {
        this.playerPos.x = tryX;
      }
      if (this.isWalkableWorld(this.playerPos.x, tryZ, prevPx, prevPz)) {
        this.playerPos.z = tryZ;
      }
      movedStepDist = Math.hypot(this.playerPos.x - prevPx, this.playerPos.z - prevPz);

      const targetYaw = Math.atan2(worldDx, worldDz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 14);

      this.walkPhase += dt * (sprinting ? 15 : 10);
      this.stepSoundTimer += dt;
      if (this.stepSoundTimer > (sprinting ? 0.22 : 0.34)) {
        this.stepSoundTimer = 0;
        soundEngine.playStep();
      }

      const head = this.trail[0];
      if (!head || Math.hypot(head.x - this.playerPos.x, head.z - this.playerPos.z) > 0.25) {
        this.trail.unshift({ x: this.playerPos.x, z: this.playerPos.z, yaw: this.playerYaw });
        if (this.trail.length > 20) this.trail.pop();
      }

      const tx = Math.floor(this.playerPos.x / CELL);
      const tz = Math.floor(this.playerPos.z / CELL);
      if (tx !== this.state.playerX || tz !== this.state.playerY) {
        this.state.playerX = tx;
        this.state.playerY = tz;
        this.callbacks.onPlayerMoved(tx, tz);
      }
    }

    // Gently push player clear if they ever overlap an NPC/Rival collider
    this.resolveNpcOverlap(dt);

    // Player & Partner Jump physics
    if (this.jumpVel !== 0 || this.jumpY > 0) {
      this.jumpVel -= 20 * dt;
      this.jumpY += this.jumpVel * dt;
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVel = 0;
      }
    }

    if (moving || this.jumpY > 0.04) {
      this.playerIdleTimer = 0;
    } else {
      this.playerIdleTimer += dt;
    }

    const pTileXNow = Math.floor(this.playerPos.x / CELL);
    const pTileZNow = Math.floor(this.playerPos.z / CELL);
    if (zone.tiles[pTileZNow]?.[pTileXNow] === 13 && moving && this.jumpY <= 0.01) {
      this.jumpVel = 3.2; // Natural stepping-stone hop
    }

    if (this.playerActor) {
      const carBounce =
        this.vehicleMode === 'car' && moving ? Math.abs(Math.sin(elapsed * 22)) * 0.035 : 0;
      this.playerActor.root.position.set(this.playerPos.x, this.jumpY + carBounce, this.playerPos.z);
      this.playerActor.root.rotation.y = this.playerYaw;
      if (this.vehicleMode === 'foot') {
        animateCharacter3D(this.playerActor, this.walkPhase, moving, sprinting, this.jumpY > 0.08);
      } else if (this.vehicleMode === 'bike') {
        animateCharacter3D(this.playerActor, this.walkPhase * 0.4, false, false, false);
        if (this.playerBikeRig && moving) {
          this.vehicleWheelSpin += dt * (sprinting ? 18 : 13);
          for (const w of this.playerBikeRig.wheels) w.rotation.x = this.vehicleWheelSpin;
        }
      } else if (this.vehicleMode === 'car' && this.playerCarRig) {
        if (moving) {
          this.vehicleWheelSpin += dt * (sprinting ? 22 : 16);
          for (const w of this.playerCarRig.wheels) w.rotation.x = this.vehicleWheelSpin;
        }
        const nightHeadlights = this.dayTime >= 0.78 || this.dayTime < 0.22;
        this.playerCarRig.headlights.emissiveIntensity = nightHeadlights ? 2.6 : 0.75;
      }
      if (this.playerActor.shadow) {
        this.playerActor.shadow.position.set(this.sunShadowShift.x, 0.02 - this.jumpY, this.sunShadowShift.y);
        const baseShadow = this.vehicleMode === 'car' ? 1.85 : this.vehicleMode === 'bike' ? 1.25 : 1.0;
        this.playerActor.shadow.scale.setScalar(Math.max(0.55, baseShadow - this.jumpY * 0.25));
      }
    }

    // Animate ambient cruising city/highway traffic cars
    const trafficNight = this.dayTime >= 0.78 || this.dayTime < 0.22;
    for (const tc of this.trafficCars) {
      tc.rig.group.position.x += tc.dir * tc.speed * dt;
      if (tc.dir === 1 && tc.rig.group.position.x > tc.maxX) tc.rig.group.position.x = tc.minX;
      if (tc.dir === -1 && tc.rig.group.position.x < tc.minX) tc.rig.group.position.x = tc.maxX;
      tc.rig.headlights.emissiveIntensity = trafficNight ? 2.4 : 0.7;
      for (const w of tc.rig.wheels) w.rotation.x += dt * tc.speed * 1.4;
    }

    // Partner Pokémon Pathfinding, State Machine & Realistic Animations (ONLY partner follows!)
    if (this.companionGroup) {
      if (this.companionHappyTimer > 0) this.companionHappyTimer -= dt;
      if (this.jumpY > 0.28 && this.companionJumpY <= 0.02 && this.companionJumpVel <= 0) {
        this.companionJumpVel = 6.2;
      }
      if (this.companionJumpVel !== 0 || this.companionJumpY > 0) {
        this.companionJumpVel -= 20 * dt;
        this.companionJumpY += this.companionJumpVel * dt;
        if (this.companionJumpY <= 0) {
          this.companionJumpY = 0;
          this.companionJumpVel = 0;
        }
      }

      // Compute valid walkable follow anchor behind player (never standing on player)
      const goal = this.getCompanionGoalNearPlayer(zone, 1.65);
      const goalX = goal.x;
      const goalZ = goal.z;

      let cx = this.companionGroup.position.x;
      let cz = this.companionGroup.position.z;
      const distToPlayer = Math.hypot(this.playerPos.x - cx, this.playerPos.z - cz);

      if (distToPlayer > 12) {
        // Snap cleanly to valid walkable spot near player when far behind
        this.companionGroup.position.set(goalX, 0, goalZ);
        cx = goalX;
        cz = goalZ;
      }

      const distToGoal = Math.hypot(goalX - cx, goalZ - cz);
      let navTargetX = goalX;
      let navTargetZ = goalZ;
      if (distToGoal > 1.7) {
        const q1x = cx + (goalX - cx) * 0.33;
        const q1z = cz + (goalZ - cz) * 0.33;
        const midX = (cx + goalX) * 0.5;
        const midZ = (cz + goalZ) * 0.5;
        const q3x = cx + (goalX - cx) * 0.67;
        const q3z = cz + (goalZ - cz) * 0.67;
        if (
          !this.isCompanionSpotWalkable(zone, q1x, q1z) ||
          !this.isCompanionSpotWalkable(zone, midX, midZ) ||
          !this.isCompanionSpotWalkable(zone, q3x, q3z)
        ) {
          const compTx = Math.floor(cx / CELL);
          const compTz = Math.floor(cz / CELL);
          const goalTx = Math.floor(goalX / CELL);
          const goalTz = Math.floor(goalZ / CELL);
          const step = this.findNextBfsStep(zone, compTx, compTz, goalTx, goalTz);
          if (step) {
            navTargetX = step.x;
            navTargetZ = step.z;
          }
        }
      }

      const ndx = navTargetX - cx;
      const ndz = navTargetZ - cz;
      const nDist = Math.hypot(ndx, ndz);
      let compMoving = false;
      let compMoveSpeed = 0;
      const yawLerp = 1 - Math.exp(-12 * dt);

      if (distToGoal > 0.25 && nDist > 0.06) {
        compMoving = true;
        const vehicleBoost = this.vehicleMode === 'car' ? 18.5 : this.vehicleMode === 'bike' ? 14.5 : 12.2;
        compMoveSpeed = distToGoal > 3.0 ? Math.max(vehicleBoost, sprinting ? 13.5 : 12.2) : sprinting ? 10.4 : 7.0;
        const step = Math.min(nDist, compMoveSpeed * dt);
        const dirX = ndx / nDist;
        const dirZ = ndz / nDist;
        this.companionGroup.position.x += dirX * step;
        this.companionGroup.position.z += dirZ * step;

        // Frame-rate independent facing yaw & horizontal sprite flip
        const moveYaw = Math.atan2(dirX, dirZ);
        let yDiff = moveYaw - this.companionGroup.rotation.y;
        while (yDiff > Math.PI) yDiff -= Math.PI * 2;
        while (yDiff < -Math.PI) yDiff += Math.PI * 2;
        this.companionGroup.rotation.y += yDiff * yawLerp;

        const screenDot = dirX * Math.cos(this.camYaw) - dirZ * Math.sin(this.camYaw);
        if (Math.abs(screenDot) > 0.12) {
          this.companionFacingSign = screenDot >= 0 ? 1 : -1;
        }
      } else {
        // Turn smoothly to align with player's facing direction when stopped
        let yDiff = this.playerYaw - this.companionGroup.rotation.y;
        while (yDiff > Math.PI) yDiff -= Math.PI * 2;
        while (yDiff < -Math.PI) yDiff += Math.PI * 2;
        this.companionGroup.rotation.y += yDiff * (1 - Math.exp(-8 * dt));
        const pRight = Math.sin(this.playerYaw) * Math.cos(this.camYaw) - Math.cos(this.playerYaw) * Math.sin(this.camYaw);
        if (Math.abs(pRight) > 0.15) {
          this.companionFacingSign = pRight >= 0 ? 1 : -1;
        }
      }

      const compSleeping = !compMoving && !moving && this.playerIdleTimer > 8.5 && this.companionJumpY <= 0.01;
      if (compSleeping) {
        this.companionSleepZzzTimer += dt;
        if (this.companionSleepZzzTimer > 6.5) {
          this.companionSleepZzzTimer = 0;
          this.showCompanionReaction('Zzz');
        }
      } else {
        this.companionSleepZzzTimer = 0;
      }

      const compSprite = this.companionGroup.userData.sprite as THREE.Sprite | undefined;
      const compShadow = this.companionGroup.userData.shadow as THREE.Mesh | undefined;
      const baseScale = 1.9;

      const compSp = SPECIES_BY_ID[this.state.companionSpeciesId];
      const hoversNaturally =
        compSp &&
        (['Flying', 'Psychic', 'Ghost', 'Fairy'].includes(compSp.element) ||
          (compSp.secondaryElement && ['Flying', 'Psychic', 'Ghost', 'Fairy'].includes(compSp.secondaryElement)));
      const hoverLift = hoversNaturally ? 0.34 + Math.sin(elapsed * 3.8) * 0.14 : 0;

      if (compMoving) {
        this.companionWalkPhase += dt * (sprinting || compMoveSpeed > 8.5 ? 16 : 10.5);
        const hop = hoversNaturally ? hoverLift : Math.abs(Math.sin(this.companionWalkPhase)) * (sprinting ? 0.24 : 0.14);
        this.companionGroup.position.y = this.companionJumpY + hop;
        if (compSprite) {
          const squash = hoversNaturally ? 1 : 1 + Math.sin(this.companionWalkPhase * 2) * 0.08;
          compSprite.scale.set(
            this.companionFacingSign * (baseScale / squash),
            baseScale * squash,
            1
          );
          (compSprite.material as THREE.SpriteMaterial).rotation =
            this.companionFacingSign * (sprinting ? -0.14 : -0.07) * Math.sin(this.companionWalkPhase);
        }
      } else if (this.companionJumpY > 0.02) {
        this.companionGroup.position.y = this.companionJumpY + hoverLift * 0.5;
        if (compSprite) {
          compSprite.scale.set(this.companionFacingSign * (baseScale * 0.92), baseScale * 1.1, 1);
          (compSprite.material as THREE.SpriteMaterial).rotation = 0;
        }
      } else if (this.companionHappyTimer > 0) {
        const happyHop = Math.abs(Math.sin(elapsed * 11)) * 0.32 + hoverLift * 0.6;
        this.companionGroup.position.y = happyHop;
        if (compSprite) {
          compSprite.scale.set(this.companionFacingSign * (baseScale * 1.04), baseScale * 0.98 + happyHop * 0.4, 1);
          (compSprite.material as THREE.SpriteMaterial).rotation = Math.sin(elapsed * 14) * 0.14;
        }
      } else if (compSleeping) {
        this.companionGroup.position.y = -0.08 + Math.sin(elapsed * 1.8) * 0.02;
        if (compSprite) {
          const breath = Math.sin(elapsed * 1.8) * 0.05;
          compSprite.scale.set(this.companionFacingSign * (baseScale * 1.1 + breath), baseScale * 0.82 - breath, 1);
          (compSprite.material as THREE.SpriteMaterial).rotation = this.companionFacingSign * 0.12;
        }
      } else {
        // Alert standing idle breathing (or graceful hovering for flying/psychic/ghost/fairy)
        this.companionGroup.position.y = hoverLift + Math.sin(elapsed * 3.1) * 0.04;
        if (compSprite) {
          const breath = Math.sin(elapsed * 3.1) * 0.045;
          compSprite.scale.set(this.companionFacingSign * (baseScale - breath * 0.5), baseScale + breath, 1);
          (compSprite.material as THREE.SpriteMaterial).rotation = 0;
        }
      }

      if (compShadow) {
        compShadow.position.set(
          this.sunShadowShift.x,
          0.025 - this.companionGroup.position.y,
          this.sunShadowShift.y
        );
        compShadow.scale.setScalar(Math.max(0.55, 1 - this.companionGroup.position.y * 0.25));
      }
    }

    // Tall grass shake slot 0 = player rustle, slots 1..7 = moving Pokémon inside grass!
    const pTileX = Math.floor(this.playerPos.x / CELL);
    const pTileZ = Math.floor(this.playerPos.z / CELL);
    const currentTile = zone.tiles[pTileZ]?.[pTileX];
    if (currentTile === 2 && moving) {
      this.grassUniforms.uShakePoints.value[0].set(this.playerPos.x, 0, this.playerPos.z, 1.0);
      this.tallGrassSteps += movedStepDist;
      if (
        this.encounterCooldown <= 0 &&
        this.tallGrassSteps >= this.nextGrassEncounterAt &&
        zone.wildPool.length > 0
      ) {
        this.tallGrassSteps = 0;
        this.nextGrassEncounterAt = 9 + Math.random() * 8;
        this.encounterCooldown = 2.6;
        const regionalPool = zone.regionId
          ? MONSTER_SPECIES.filter(
              (s) =>
                s.region.toLowerCase() === zone.regionId &&
                s.rarity !== 'Legendary' &&
                !s.isMythical
            )
          : MONSTER_SPECIES.filter(
              (s) => s.id > 248 && s.habitats.includes(zone.id) && s.rarity !== 'Legendary' && !s.isMythical
            );
        let speciesId = zone.wildPool[0].speciesId;
        let lvl = zone.wildPool[0].minLevel;
        if (regionalPool.length > 0 && Math.random() < (zone.regionId ? 0.65 : 0.35)) {
          const extra = regionalPool[Math.floor(Math.random() * regionalPool.length)];
          const minL = Math.min(...zone.wildPool.map((w) => w.minLevel));
          const maxL = Math.max(...zone.wildPool.map((w) => w.maxLevel));
          speciesId = extra.id;
          lvl = minL + Math.floor(Math.random() * Math.max(1, maxL - minL + 1));
        } else {
          const totalW = zone.wildPool.reduce((s, wp) => s + wp.weight, 0);
          let r = Math.random() * totalW;
          let pick = zone.wildPool[0];
          for (const wp of zone.wildPool) {
            r -= wp.weight;
            if (r <= 0) {
              pick = wp;
              break;
            }
          }
          speciesId = pick.speciesId;
          lvl = pick.minLevel + Math.floor(Math.random() * (pick.maxLevel - pick.minLevel + 1));
        }
        this.showCompanionReaction('!');
        this.callbacks.onWildEncounter(speciesId, lvl, `grass_${Date.now()}`);
        return;
      }
    } else {
      this.grassUniforms.uShakePoints.value[0].w = Math.max(
        0,
        this.grassUniforms.uShakePoints.value[0].w - dt * 4
      );
    }

    // Update Independent Overworld Wild Pokémon (NEVER follow player; walk, fly, swim, graze, rest/sleep, timid-flee)
    let shakeSlot = 1;
    for (let i = 1; i < 8; i++) this.grassUniforms.uShakePoints.value[i].w = 0;

    for (const w of this.wildMonsters) {
      const distToPlayer = Math.hypot(
        this.playerPos.x - w.group.position.x,
        this.playerPos.z - w.group.position.z
      );

      if (w.restTimer > 0) {
        w.restTimer -= dt;
      } else {
        w.moveTimer -= dt;
      }

      // Timid wilds hop back within their habitat if player steps right up to them
      if (distToPlayer < 3.4 && w.temperament === 'timid' && w.moveTimer < 0.7) {
        w.restTimer = 0;
        w.moveTimer = 0.9;
        const awayAng = Math.atan2(w.group.position.z - this.playerPos.z, w.group.position.x - this.playerPos.x);
        const cx = THREE.MathUtils.clamp(w.group.position.x + Math.cos(awayAng) * 3.0, CELL * 2, (zone.width - 2) * CELL);
        const cz = THREE.MathUtils.clamp(w.group.position.z + Math.sin(awayAng) * 3.0, CELL * 2, (zone.height - 2) * CELL);
        const tx = Math.floor(cx / CELL);
        const tz = Math.floor(cz / CELL);
        const tile = zone.tiles[tz]?.[tx];
        const validTile =
          w.movementKind === 'aquatic'
            ? tile === 3
            : w.movementKind === 'flying'
            ? tile !== undefined
            : tile === 0 || tile === 2 || tile === 4 || tile === 7 || tile === 9;
        if (validTile) {
          w.targetX = cx;
          w.targetZ = cz;
        }
      } else if (w.restTimer <= 0 && w.moveTimer <= 0) {
        // Alternate between exploring habitat around home spot and brief resting/grazing
        if (Math.random() < 0.28) {
          w.restTimer = 1.6 + Math.random() * 2.2;
          w.targetX = w.group.position.x;
          w.targetZ = w.group.position.z;
        } else {
          w.moveTimer = 1.6 + Math.random() * 2.4;
          const ang = Math.random() * Math.PI * 2;
          const dist = 1.4 + Math.random() * 3.2;
          const cx = THREE.MathUtils.clamp(w.homeX + Math.cos(ang) * dist, CELL * 2, (zone.width - 2) * CELL);
          const cz = THREE.MathUtils.clamp(w.homeZ + Math.sin(ang) * dist, CELL * 2, (zone.height - 2) * CELL);
          const tx = Math.floor(cx / CELL);
          const tz = Math.floor(cz / CELL);
          const tile = zone.tiles[tz]?.[tx];
          const validTile =
            w.movementKind === 'aquatic'
              ? tile === 3
              : w.movementKind === 'flying'
              ? tile !== undefined
              : tile === 0 || tile === 2 || tile === 4 || tile === 7 || tile === 9;
          if (validTile) {
            w.targetX = cx;
            w.targetZ = cz;
          }
        }
      }

      const dx = w.targetX - w.group.position.x;
      const dz = w.targetZ - w.group.position.z;
      const rem = Math.hypot(dx, dz);
      const isMoving = w.restTimer <= 0 && rem > 0.16;
      if (isMoving) {
        const dirX = dx / rem;
        const dirZ = dz / rem;
        const step = Math.min(rem, w.speed * dt);
        w.group.position.x += dirX * step;
        w.group.position.z += dirZ * step;
        w.group.rotation.y = Math.atan2(dx, dz);

        const screenDot = dirX * Math.cos(this.camYaw) - dirZ * Math.sin(this.camYaw);
        if (Math.abs(screenDot) > 0.12) {
          w.facingSign = screenDot >= 0 ? 1 : -1;
        }
      }

      const wSprite = w.group.userData.sprite as THREE.Sprite | undefined;
      const wShadow = w.group.userData.shadow as THREE.Mesh | undefined;
      const wScale = 1.9;
      if (w.movementKind === 'flying') {
        w.group.position.y = w.baseY + Math.sin(elapsed * 4.2 + w.phase) * 0.26;
        if (wSprite) {
          const flap = Math.sin(elapsed * 10 + w.phase) * 0.1;
          wSprite.scale.set(w.facingSign * (wScale + flap), wScale - flap, 1);
          (wSprite.material as THREE.SpriteMaterial).rotation = w.facingSign * Math.sin(elapsed * 5 + w.phase) * 0.08;
        }
      } else if (w.movementKind === 'aquatic') {
        w.group.position.y = w.baseY + Math.sin(elapsed * 4.0 + w.phase) * 0.09;
        if (wSprite) {
          const ripple = Math.sin(elapsed * 5.2 + w.phase) * 0.06;
          wSprite.scale.set(w.facingSign * (wScale - ripple), wScale + ripple, 1);
          (wSprite.material as THREE.SpriteMaterial).rotation = Math.sin(elapsed * 3.5 + w.phase) * 0.06;
        }
      } else if (w.restTimer > 0) {
        w.group.position.y = -0.05;
        if (wSprite) {
          const breath = Math.sin(elapsed * 2.0 + w.phase) * 0.05;
          wSprite.scale.set(w.facingSign * (wScale * 1.06 + breath), wScale * 0.86 - breath, 1);
          (wSprite.material as THREE.SpriteMaterial).rotation = w.facingSign * 0.08;
        }
      } else {
        const hop = isMoving ? Math.abs(Math.sin(elapsed * 8.0 + w.phase)) * 0.18 : Math.sin(elapsed * 2.8 + w.phase) * 0.03;
        w.group.position.y = Math.max(0, hop);
        if (wSprite) {
          const stretch = isMoving ? Math.sin(elapsed * 16 + w.phase) * 0.08 : Math.sin(elapsed * 2.8 + w.phase) * 0.035;
          wSprite.scale.set(w.facingSign * (wScale - stretch), wScale + stretch, 1);
          (wSprite.material as THREE.SpriteMaterial).rotation = isMoving
            ? w.facingSign * Math.sin(elapsed * 8 + w.phase) * 0.07
            : 0;
        }
      }
      if (wShadow) {
        wShadow.position.set(
          this.sunShadowShift.x,
          0.025 - Math.max(0, w.group.position.y - w.baseY),
          this.sunShadowShift.y
        );
        wShadow.scale.setScalar(Math.max(0.55, 1 - Math.max(0, w.group.position.y) * 0.22));
      }

      // Shake surrounding grass blades whenever a wild Pokémon moves inside tall grass!
      const wTileX = Math.floor(w.group.position.x / CELL);
      const wTileZ = Math.floor(w.group.position.z / CELL);
      if (w.movementKind === 'ground' && zone.tiles[wTileZ]?.[wTileX] === 2 && shakeSlot < 8) {
        this.grassUniforms.uShakePoints.value[shakeSlot].set(
          w.group.position.x,
          0,
          w.group.position.z,
          isMoving ? 0.95 : 0.45
        );
        shakeSlot++;
      }

      if (this.encounterCooldown <= 0) {
        const triggerRadius = w.movementKind === 'aquatic' ? 2.25 : 1.45;
        if (distToPlayer < triggerRadius) {
          this.encounterCooldown = 2.0;
          this.showCompanionReaction('!');
          this.callbacks.onWildEncounter(w.speciesId, w.level, w.id);
          return;
        }
      }
    }

    // Check heal pad & portals
    const healKey = `${zone.id}:${pTileX},${pTileZ}`;
    if (currentTile === 6 && this.lastHealTileKey !== healKey) {
      this.lastHealTileKey = healKey;
      this.callbacks.onHealPad();
      this.showCompanionReaction('♥');
    } else if (currentTile !== 6) {
      this.lastHealTileKey = '';
    }

    if (this.portalCooldown <= 0) {
      for (const p of zone.portals) {
        if (pTileX >= p.x && pTileX < p.x + p.w && pTileZ >= p.y && pTileZ < p.y + p.h) {
          if (p.requiredBadges && this.state.badgesCount < p.requiredBadges) {
            this.portalCooldown = 1.4;
            this.callbacks.onPortalBlocked(
              `${p.label} Gate is sealed! Collect all ${p.requiredBadges} Gym Badges (you have ${this.state.badgesCount}).`
            );
          } else {
            this.portalCooldown = 0.85;
            const targetDef = ZONES[p.targetZone];
            let nextZone = p.targetZone;
            let nextX = p.targetX;
            let nextY = p.targetY;
            if (!zone.isInterior && targetDef?.isInterior) {
              // Remember the exterior doorway return coordinate so exiting returns outside cleanly
              const safeY = Math.min(zone.height - 2, p.y + 1);
              this.lastExteriorEntry = { zoneId: zone.id, x: p.x, y: safeY };
            } else if (zone.isInterior && targetDef && !targetDef.isInterior && this.lastExteriorEntry?.zoneId === p.targetZone) {
              const retTile = targetDef.tiles[this.lastExteriorEntry.y]?.[this.lastExteriorEntry.x];
              if (retTile !== undefined && retTile !== 1 && retTile !== 3 && retTile !== 5 && retTile !== 11 && retTile !== 12) {
                nextX = this.lastExteriorEntry.x;
                nextY = this.lastExteriorEntry.y;
              }
              this.lastExteriorEntry = null;
            }
            this.callbacks.onZoneTransition?.(targetDef?.name ?? p.label, Boolean(targetDef?.isInterior));
            this.callbacks.onZoneChanged(nextZone, nextX, nextY);
            this.loadZone(nextZone, nextX, nextY);
            return;
          }
        }
      }
    }

    // Update nearby interact prompt
    const nearby = this.findNearestInteractable();
    const nextHint = nearby ? nearby.label : '';
    if (nextHint !== this.lastHint) {
      this.lastHint = nextHint;
      this.callbacks.onInteractHintChange(nearby ? nearby.label : null);
    }

    // Smoothly damp 3D Chase Camera with floor collision safety & follow sun shadow frustum
    const desiredCamX = this.playerPos.x + Math.sin(this.camYaw) * this.camDist;
    const desiredCamZ = this.playerPos.z + Math.cos(this.camYaw) * this.camDist;
    const minCamY = zone.isInterior ? 4.4 : 3.2;
    const desiredCamY = Math.max(minCamY, this.camHeight * (this.camDist / 11.5));

    this.overworldCamera.position.x = THREE.MathUtils.damp(this.overworldCamera.position.x, desiredCamX, 8.5, dt);
    this.overworldCamera.position.y = THREE.MathUtils.damp(this.overworldCamera.position.y, desiredCamY, 8.5, dt);
    this.overworldCamera.position.z = THREE.MathUtils.damp(this.overworldCamera.position.z, desiredCamZ, 8.5, dt);

    _camTarget.set(this.playerPos.x, 1.0, this.playerPos.z);
    this.overworldCamera.lookAt(_camTarget);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.heldKeys.add(e.code);
    if (this.state.paused) return;

    if (e.code === 'Space' || e.code === 'KeyE') {
      e.preventDefault();
      this.handleInteract();
    } else if (e.code === 'KeyJ') {
      e.preventDefault();
      this.triggerJump();
    } else if (e.code === 'Escape') {
      this.callbacks.onPauseRequest();
    } else if (e.code === 'KeyM') {
      this.callbacks.onMapRequest();
    } else if (e.code === 'KeyC') {
      this.cycleCameraAngle();
    } else if (e.code === 'KeyV') {
      this.cycleSeason();
    } else if (e.code === 'KeyB') {
      this.cycleVehicleMode();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private onBlur = (): void => {
    this.heldKeys.clear();
    this.virtualMove = { dx: 0, dy: 0, sprint: false };
    this.isRightDragging = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button === 2 || e.button === 0) {
      this.isRightDragging = true;
      this.lastPointerX = e.clientX;
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isRightDragging || this.state.paused) return;
    const dx = e.clientX - this.lastPointerX;
    this.lastPointerX = e.clientX;
    this.camYaw -= dx * 0.008;
  };

  private onPointerUp = (): void => {
    this.isRightDragging = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.state.paused) return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, 6.5, 18.0);
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.overworldCamera.aspect = w / h;
    this.overworldCamera.updateProjectionMatrix();
    this.arenaCamera.aspect = w / h;
    this.arenaCamera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public applyGraphicsQuality(setting: GraphicsQualitySetting): ResolvedGraphicsQuality {
    const resolved: ResolvedGraphicsQuality =
      setting === 'auto' ? detectOptimalGraphicsQuality(this.isSoftwareGl) : setting;
    this.activeQuality = resolved;

    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const targetPr =
      resolved === 'low'
        ? 1
        : resolved === 'medium'
        ? Math.min(dpr, 1.25)
        : resolved === 'high'
        ? Math.min(dpr, 1.75)
        : Math.min(dpr, 2.0);
    this.renderer.setPixelRatio(targetPr);

    const allowShadows = !this.isSoftwareGl && resolved !== 'low';
    this.renderer.shadowMap.enabled = allowShadows;
    this.sunLight.castShadow = allowShadows;
    if (allowShadows) {
      const sz = resolved === 'medium' ? 1024 : 2048;
      if (this.sunLight.shadow.mapSize.x !== sz) {
        this.sunLight.shadow.mapSize.set(sz, sz);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
      this.sunLight.shadow.radius = resolved === 'ultra' ? 3.2 : resolved === 'high' ? 2.6 : 1.8;
    }

    this.overworldCamera.far =
      resolved === 'low' ? 120 : resolved === 'medium' ? 165 : resolved === 'high' ? 210 : 260;
    this.overworldCamera.updateProjectionMatrix();
    this.renderer.toneMappingExposure =
      resolved === 'ultra' ? 1.15 : resolved === 'high' ? 1.12 : 1.08;

    if (this.cloudsMesh) this.cloudsMesh.visible = resolved !== 'low';
    if (this.windRibbonsMesh) this.windRibbonsMesh.visible = resolved === 'high' || resolved === 'ultra';
    for (const b of this.ambientBirds) b.group.visible = resolved !== 'low';

    return resolved;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.arenaFloorTex?.dispose();
    this.overworldSkyDome.geometry.dispose();
    (this.overworldSkyDome.material as THREE.Material).dispose();
    this.arenaSkyDome.geometry.dispose();
    (this.arenaSkyDome.material as THREE.Material).dispose();
    this.windRibbonTex?.dispose();
    this.cloudShadowTex?.dispose();
    this.softParticleTex?.dispose();
    this.spritePendingSprites.clear();
    this.spriteTexCache.forEach((t) => t.dispose());
    this.spriteTexCache.clear();
    this.envTexture.dispose();
    this.contactShadowTex.dispose();
    this.renderer.dispose();
    if (dom.parentElement) dom.parentElement.removeChild(dom);
  }
}
