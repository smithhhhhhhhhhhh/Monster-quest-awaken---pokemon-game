import { calcStatsForLevel, createMonsterInstance, expForNextLevel, SPECIES_BY_ID } from '../data/monsters';
import { WORLD_REGION_ORDER } from '../data/nineRegionsMeta';
import { ZONES } from '../data/worldData';
import { GameSettings, MonsterInstance, PlayerCustomization, SaveData, StatusEffect, WorldRegionId, ZoneId } from '../types/game';

const SAVE_KEY = 'mq_legends_awaken_save_v1';
const SAVE_BACKUP_KEY = 'mq_legends_awaken_save_backup_v1';
const SETTINGS_KEY = 'mq_legends_awaken_settings_v1';

const SOLID_TILES = new Set([1, 3, 5, 11, 12, 14]);
const VALID_STATUSES = new Set<StatusEffect>(['None', 'Burn', 'Freeze', 'Paralyze', 'Poison', 'Sleep']);

export function isWalkableTileCode(tile: number | undefined): boolean {
  return tile !== undefined && !SOLID_TILES.has(tile);
}

export function findSafeWalkableTile(zoneId: ZoneId, rawX: number, rawY: number): { x: number; y: number } {
  const zone = ZONES[zoneId] ?? ZONES.starter_town;
  const x0 = Math.max(1, Math.min(zone.width - 2, Math.round(rawX)));
  const y0 = Math.max(1, Math.min(zone.height - 2, Math.round(rawY)));
  const isNpcFree = (tx: number, ty: number) =>
    !zone.npcs.some((n) => Math.hypot(n.x - tx, n.y - ty) < 1.15);

  if (isWalkableTileCode(zone.tiles[y0]?.[x0]) && isNpcFree(x0, y0)) {
    return { x: x0, y: y0 };
  }
  for (let r = 1; r <= 8; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = x0 + dx;
        const ny = y0 + dy;
        if (nx >= 1 && ny >= 1 && nx < zone.width - 1 && ny < zone.height - 1) {
          if (isWalkableTileCode(zone.tiles[ny]?.[nx]) && isNpcFree(nx, ny)) {
            return { x: nx, y: ny };
          }
        }
      }
    }
  }
  if (isWalkableTileCode(zone.tiles[y0]?.[x0])) {
    return { x: x0, y: y0 };
  }
  return { x: zone.spawnX, y: zone.spawnY };
}

export const ASH_PLAYER_PROFILE = {
  name: 'Ash Ketchum',
  gender: 'boy' as const,
  hairColor: '#0F172A',
  outfitColor: '#2563EB',
  skinColor: '#FED7AA',
};

export const DEFAULT_SETTINGS: GameSettings = {
  muted: false,
  musicVolume: 0.22,
  sfxVolume: 0.4,
  showTouchControls: typeof window !== 'undefined' && ('ontouchstart' in window || window.innerWidth < 820),
  textSpeed: 'normal',
  expShareEnabled: true,
  catchDestination: 'party_first',
  showFollower: true,
  dynamicDayNight: true,
  reduceBattleEffects: false,
  graphicsQuality: 'auto',
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      catchDestination: parsed.catchDestination === 'always_box' ? 'always_box' : 'party_first',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function hasSavedGame(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

function toFiniteInt(val: unknown, fallback: number, min: number, max = Number.MAX_SAFE_INTEGER): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function migrateMonster(mon: MonsterInstance, seenUids?: Set<string>): MonsterInstance {
  const validSpecies = SPECIES_BY_ID[mon.speciesId] ? mon.speciesId : 1;
  const sp = SPECIES_BY_ID[validSpecies];
  const level = toFiniteInt(mon.level, 5, 1, 100);
  const expectedStats = calcStatsForLevel(sp, level);
  const stats = {
    hp: toFiniteInt(mon.stats?.hp, expectedStats.hp, 1),
    atk: toFiniteInt(mon.stats?.atk, expectedStats.atk, 1),
    def: toFiniteInt(mon.stats?.def, expectedStats.def, 1),
    spAtk: toFiniteInt(mon.stats?.spAtk, expectedStats.spAtk, 1),
    spDef: toFiniteInt(mon.stats?.spDef ?? mon.stats?.def, expectedStats.spDef, 1),
    spd: toFiniteInt(mon.stats?.spd, expectedStats.spd, 1),
  };
  const maxHp = Math.max(1, toFiniteInt(mon.maxHp, stats.hp, 1));
  const currentHp = toFiniteInt(mon.currentHp, maxHp, 0, maxHp);
  const nextLevelExp = toFiniteInt(mon.nextLevelExp, expForNextLevel(level), 1);
  const exp = toFiniteInt(mon.exp, 0, 0);
  const status: StatusEffect = VALID_STATUSES.has(mon.status) ? mon.status : 'None';
  let uid = typeof mon.uid === 'string' && mon.uid.trim().length > 0
    ? mon.uid
    : `${validSpecies}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  if (seenUids) {
    while (seenUids.has(uid)) {
      uid = `${validSpecies}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    seenUids.add(uid);
  }
  return {
    ...mon,
    uid,
    speciesId: validSpecies,
    level,
    exp,
    nextLevelExp,
    maxHp,
    currentHp,
    status,
    friendship: toFiniteInt(mon.friendship, 70, 0, 255),
    affection: toFiniteInt(mon.affection, 50, 0, 255),
    heldItemId: typeof mon.heldItemId === 'string' && mon.heldItemId.length > 0 ? mon.heldItemId : undefined,
    stats: { ...stats, hp: maxHp },
  };
}

export const BASE_QUEST_IDS = [
  'q_starter_catch',
  'q_gary_intro',
  'q_forest_rival',
  'q_dex_collector',
  'q_eight_badges',
  'q_gary_master',
  'q_champion',
  'q_region_johto',
  'q_region_hoenn',
  'q_region_sinnoh',
  'q_region_unova',
  'q_region_kalos',
  'q_region_alola',
  'q_region_galar',
  'q_region_paldea',
  'q_legend_slayer',
  'q_battle_tower',
];

function migrateParsedSave(parsed: SaveData): SaveData {
  const validZoneId: ZoneId = ZONES[parsed.zoneId] ? parsed.zoneId : 'starter_town';
  const safePos = findSafeWalkableTile(
    validZoneId,
    parsed.x ?? ZONES[validZoneId].spawnX,
    parsed.y ?? ZONES[validZoneId].spawnY
  );
  const seenUids = new Set<string>();

  const migrateQuestId = (qId: string): string =>
    qId === 'q_ash_intro' ? 'q_gary_intro' : qId === 'q_ash_master' ? 'q_gary_master' : qId;
  const migrateTrainerId = (tId: string): string =>
    tId === 'ash_1' ? 'gary_1' : tId === 'ash_master' ? 'gary_master' : tId;

  const existingActive = Array.isArray(parsed.activeQuests)
    ? Array.from(new Set(parsed.activeQuests.map(migrateQuestId)))
    : [];
  const completed = Array.isArray(parsed.completedQuests)
    ? Array.from(new Set(parsed.completedQuests.map(migrateQuestId)))
    : [];
  const mergedActive = Array.from(new Set([...existingActive, ...BASE_QUEST_IDS])).filter(
    (qId) => !completed.includes(qId)
  );

  return {
    ...parsed,
    version: 3,
    player: {
      ...ASH_PLAYER_PROFILE,
      ...(parsed.player ?? {}),
      starterId: parsed.player?.starterId ?? 25,
      accessory: parsed.player?.accessory ?? 'cap',
      hairStyle: parsed.player?.hairStyle ?? (parsed.player?.gender === 'girl' ? 'ponytail' : 'spiky'),
      backpack: parsed.player?.backpack ?? 'explorer',
    },
    zoneId: validZoneId,
    x: safePos.x,
    y: safePos.y,
    gold: toFiniteInt(parsed.gold, 1200, 0),
    party: Array.isArray(parsed.party) ? parsed.party.map((m) => migrateMonster(m, seenUids)) : [],
    storageBox: Array.isArray(parsed.storageBox) ? parsed.storageBox.map((m) => migrateMonster(m, seenUids)) : [],
    inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
    seenSpecies: Array.isArray(parsed.seenSpecies) ? parsed.seenSpecies : [],
    caughtSpecies: Array.isArray(parsed.caughtSpecies) ? parsed.caughtSpecies : [],
    badges: Array.isArray(parsed.badges) ? parsed.badges : [],
    defeatedTrainers: Array.isArray(parsed.defeatedTrainers)
      ? Array.from(new Set(parsed.defeatedTrainers.map(migrateTrainerId)))
      : [],
    completedQuests: completed,
    activeQuests: mergedActive,
    discoveredZones: Array.isArray(parsed.discoveredZones) ? parsed.discoveredZones : [validZoneId],
    trainerXp: toFiniteInt(parsed.trainerXp, 0, 0),
    trainerLevel: toFiniteInt(parsed.trainerLevel, 1, 1, 99),
    eggs: Array.isArray(parsed.eggs) ? parsed.eggs : [],
    claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
    defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses : [],
    megaEvolutionsUsed: toFiniteInt(parsed.megaEvolutionsUsed, 0, 0),
    zMovesUsed: toFiniteInt(parsed.zMovesUsed, 0, 0),
    dynamaxUsed: toFiniteInt(parsed.dynamaxUsed, 0, 0),
    eggsHatched: toFiniteInt(parsed.eggsHatched, 0, 0),
    currentRegion: (parsed.currentRegion ?? 'kanto') as WorldRegionId,
    unlockedRegions: [...WORLD_REGION_ORDER],
    regionProgress: parsed.regionProgress && typeof parsed.regionProgress === 'object' ? parsed.regionProgress : {},
    ngPlusCount: toFiniteInt(parsed.ngPlusCount, 0, 0),
    battleTowerStreak: toFiniteInt(parsed.battleTowerStreak, 0, 0),
    battleTowerBest: toFiniteInt(parsed.battleTowerBest, 0, 0),
    tournamentsWon: Array.isArray(parsed.tournamentsWon) ? parsed.tournamentsWon : [],
    masterTrainersDefeated: Array.isArray(parsed.masterTrainersDefeated) ? parsed.masterTrainersDefeated : [],
    secretBossDefeated: Boolean(parsed.secretBossDefeated),
    secretsFound: Array.isArray(parsed.secretsFound) ? parsed.secretsFound : [],
    dayCareComboCount: toFiniteInt(parsed.dayCareComboCount, 0, 0),
    claimedCollectionRewards: Array.isArray(parsed.claimedCollectionRewards) ? parsed.claimedCollectionRewards : [],
  };
}

export function loadSavedGame(): SaveData | null {
  const tryReadKey = (key: string): SaveData | null => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveData;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.party) || parsed.party.length === 0) {
        return null;
      }
      return migrateParsedSave(parsed);
    } catch {
      return null;
    }
  };
  return tryReadKey(SAVE_KEY) ?? tryReadKey(SAVE_BACKUP_KEY);
}

export function hasBackupSave(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_BACKUP_KEY));
  } catch {
    return false;
  }
}

export function restoreBackupSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveData;
    const migrated = migrateParsedSave(parsed);
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...migrated, savedAt: Date.now() }));
    return migrated;
  } catch {
    return null;
  }
}

export function exportSaveJson(data: SaveData): string {
  return JSON.stringify({ ...data, version: 3, savedAt: Date.now() }, null, 2);
}

export function importSaveJson(rawJson: string): SaveData | null {
  try {
    const parsed = JSON.parse(rawJson) as SaveData;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.party) || parsed.party.length === 0) {
      return null;
    }
    const migrated = migrateParsedSave(parsed);
    writeSavedGame(migrated);
    return migrated;
  } catch {
    return null;
  }
}

export function writeSavedGame(data: SaveData): void {
  try {
    const existing = localStorage.getItem(SAVE_KEY);
    if (existing) {
      // Rolling backup protects player progress against corrupted writes
      localStorage.setItem(SAVE_BACKUP_KEY, existing);
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...data, version: 3, savedAt: Date.now() }));
  } catch {
    // ignore storage quota errors
  }
}

export function createNewGamePlusSave(prev: SaveData): SaveData {
  const starterId = prev.player.starterId || 25;
  const starter = createMonsterInstance(starterId, 10, 'starter_town', 'master_capsule');
  starter.friendship = 160;
  starter.isShiny = Math.random() < 0.25;
  const ngCount = (prev.ngPlusCount ?? 0) + 1;
  return {
    version: 3,
    player: { ...prev.player },
    zoneId: 'starter_town',
    x: ZONES.starter_town.spawnX,
    y: ZONES.starter_town.spawnY,
    gold: Math.max(5000, Math.round(prev.gold * 0.5)),
    party: [starter],
    storageBox: [...prev.storageBox, ...prev.party.map((m) => ({ ...m, currentHp: m.maxHp, status: 'None' as const }))],
    inventory: [
      { itemId: 'capsule_ball', quantity: 15 },
      { itemId: 'great_capsule', quantity: 8 },
      { itemId: 'ultra_capsule', quantity: 5 },
      { itemId: 'master_capsule', quantity: 1 },
      { itemId: 'hyper_potion', quantity: 5 },
      { itemId: 'rare_candy', quantity: 5 },
      { itemId: 'leftovers', quantity: 1 },
    ],
    seenSpecies: Array.from(new Set([...prev.seenSpecies, starter.speciesId])),
    caughtSpecies: Array.from(new Set([...prev.caughtSpecies, starter.speciesId])),
    badges: [],
    defeatedTrainers: [],
    collectedWorldItems: [],
    completedQuests: [],
    activeQuests: [...BASE_QUEST_IDS],
    discoveredZones: ['starter_town'],
    storyStep: 1,
    playTimeSeconds: prev.playTimeSeconds,
    isChampion: false,
    savedAt: Date.now(),
    trainerXp: prev.trainerXp ?? 0,
    trainerLevel: prev.trainerLevel ?? 1,
    eggs: prev.eggs ?? [],
    claimedAchievements: prev.claimedAchievements ?? [],
    defeatedBosses: [],
    megaEvolutionsUsed: prev.megaEvolutionsUsed ?? 0,
    zMovesUsed: prev.zMovesUsed ?? 0,
    dynamaxUsed: prev.dynamaxUsed ?? 0,
    eggsHatched: prev.eggsHatched ?? 0,
    currentRegion: 'kanto',
    unlockedRegions: [...WORLD_REGION_ORDER],
    regionProgress: {},
    ngPlusCount: ngCount,
    battleTowerStreak: 0,
    battleTowerBest: prev.battleTowerBest ?? 0,
    tournamentsWon: prev.tournamentsWon ?? [],
    masterTrainersDefeated: [],
    secretBossDefeated: prev.secretBossDefeated ?? false,
    secretsFound: prev.secretsFound ?? [],
    dayCareComboCount: prev.dayCareComboCount ?? 0,
    claimedCollectionRewards: prev.claimedCollectionRewards ?? [],
  };
}

export function createNewSave(player: PlayerCustomization): SaveData {
  const fixedPlayer: PlayerCustomization = {
    ...ASH_PLAYER_PROFILE,
    ...player,
    starterId: player.starterId || 25,
    accessory: player.accessory ?? 'cap',
  };
  const starter = createMonsterInstance(fixedPlayer.starterId, 5, 'starter_town', 'capsule_ball');
  return {
    version: 3,
    player: {
      ...fixedPlayer,
      hairStyle: fixedPlayer.hairStyle ?? (fixedPlayer.gender === 'girl' ? 'ponytail' : 'spiky'),
      backpack: fixedPlayer.backpack ?? 'explorer',
    },
    zoneId: 'starter_town',
    x: ZONES.starter_town.spawnX,
    y: ZONES.starter_town.spawnY,
    gold: 1200,
    party: [starter],
    storageBox: [],
    inventory: [
      { itemId: 'capsule_ball', quantity: 10 },
      { itemId: 'great_capsule', quantity: 2 },
      { itemId: 'potion', quantity: 5 },
      { itemId: 'antidote', quantity: 2 },
      { itemId: 'status_cure', quantity: 2 },
      { itemId: 'rare_candy', quantity: 2 },
      { itemId: 'leftovers', quantity: 1 },
    ],
    seenSpecies: [starter.speciesId],
    caughtSpecies: [starter.speciesId],
    badges: [],
    defeatedTrainers: [],
    collectedWorldItems: [],
    completedQuests: [],
    activeQuests: [...BASE_QUEST_IDS],
    discoveredZones: ['starter_town'],
    storyStep: 1,
    playTimeSeconds: 0,
    isChampion: false,
    savedAt: Date.now(),
    trainerXp: 0,
    trainerLevel: 1,
    eggs: [],
    claimedAchievements: [],
    defeatedBosses: [],
    megaEvolutionsUsed: 0,
    zMovesUsed: 0,
    dynamaxUsed: 0,
    eggsHatched: 0,
    currentRegion: 'kanto',
    unlockedRegions: [...WORLD_REGION_ORDER],
    regionProgress: {},
  };
}

export function healPartyFull(party: MonsterInstance[]): MonsterInstance[] {
  return party.map((m) => ({
    ...m,
    currentHp: m.maxHp,
    status: 'None',
    moves: m.moves.map((mv) => ({ ...mv, pp: mv.maxPp })),
  }));
}

export function addItemToInventory(
  inventory: SaveData['inventory'],
  itemId: string,
  qty: number
): SaveData['inventory'] {
  const next = inventory.map((slot) => ({ ...slot }));
  const found = next.find((s) => s.itemId === itemId);
  if (found) {
    found.quantity += qty;
  } else if (qty > 0) {
    next.push({ itemId, quantity: qty });
  }
  return next.filter((s) => s.quantity > 0);
}

export function consumeInventoryItem(
  inventory: SaveData['inventory'],
  itemId: string,
  qty = 1
): SaveData['inventory'] {
  return inventory
    .map((s) => (s.itemId === itemId ? { ...s, quantity: s.quantity - qty } : s))
    .filter((s) => s.quantity > 0);
}

export function getLeadAliveMonster(party: MonsterInstance[]): MonsterInstance | undefined {
  return party.find((m) => m.currentHp > 0) ?? party[0];
}

export function formatSpeciesLabel(speciesId: number): string {
  const sp = SPECIES_BY_ID[speciesId];
  return sp ? `#${sp.dexNumber} ${sp.name}` : `#${speciesId}`;
}
