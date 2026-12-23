import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bike, Camera, Car, Footprints, Gamepad2, Gift, Map as MapIcon, Trophy, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { BattleOverlay } from './components/BattleOverlay';
import { CatchMinigame, CatchPhase } from './components/CatchMinigame';
import { ChampionVictoryModal } from './components/ChampionVictoryModal';
import { DialogueBox } from './components/DialogueBox';
import { EvolutionEventData, EvolutionModal } from './components/EvolutionModal';
import { GameMenus, MenuTab } from './components/GameMenus';
import { LegendsHubModal } from './components/LegendsHubModal';
import { MobileControls } from './components/MobileControls';
import { NewGameModal } from './components/NewGameModal';
import { ShopOverlay } from './components/ShopOverlay';
import { TitleScreen } from './components/TitleScreen';
import { WorldAtlasModal } from './components/WorldAtlasModal';
import { NINE_REGIONS, WORLD_REGION_ORDER } from './data/nineRegionsMeta';
import { LegendaryBossDef } from './data/battleSystems';
import { grantTrainerXp } from './data/progressionSystems';
import {
  ITEMS,
  mergeRewardDrops,
  RewardDrop,
  rollPostEncounterRewards,
} from './data/items';
import {
  applyExpAndLevelUp,
  confirmMonsterEvolution,
  createMonsterInstance,
  MONSTER_SPECIES,
  normalizeTimeOfDay,
  SPECIES_BY_ID,
} from './data/monsters';
import { MOVES } from './data/moves';
import { TRAINERS, ZONES } from './data/worldData';
import { PokemonSprite } from './components/PokemonSprite';
import { World3DCanvas } from './three/World3DCanvas';
import { Arena3DState, ArenaAttackFXPayload, VehicleMode, World3DBridgeState, World3DEngine } from './three/World3DEngine';
import {
  ActiveOverlay,
  AppScreen,
  DialogueAction,
  GameSettings,
  MonsterInstance,
  NpcDef,
  PlayerCustomization,
  SaveData,
  TrainerDef,
  WorldItemDef,
  WorldRegionId,
  ZoneId,
} from './types/game';
import {
  addItemToInventory,
  consumeInventoryItem,
  createNewGamePlusSave,
  createNewSave,
  healPartyFull,
  loadSavedGame,
  loadSettings,
  saveSettings,
  writeSavedGame,
} from './utils/saveManager';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('TITLE');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [existingSave, setExistingSave] = useState<SaveData | null>(() => loadSavedGame());
  const [save, setSave] = useState<SaveData | null>(null);
  const [overlay, setOverlay] = useState<ActiveOverlay>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingWildEntityId, setPendingWildEntityId] = useState<string | null>(null);
  const [interactHint, setInteractHint] = useState<string | null>(null);
  const [companionReaction, setCompanionReaction] = useState<string | null>(null);
  const [envStatus, setEnvStatus] = useState<{
    timeLabel: string;
    weatherLabel: string;
    seasonLabel: string;
  }>({
    timeLabel: 'Day',
    weatherLabel: 'Clear',
    seasonLabel: 'Spring',
  });
  const [vehicleMode, setVehicleMode] = useState<VehicleMode>('foot');
  const [catchEvolution, setCatchEvolution] = useState<EvolutionEventData | null>(null);
  const [battle3DPair, setBattle3DPair] = useState<{
    playerSpeciesId: number;
    playerShiny: boolean;
    enemySpeciesId: number;
    enemyShiny: boolean;
  } | null>(null);
  const [rewardBanner, setRewardBanner] = useState<{
    title: string;
    gold: number;
    drops: RewardDrop[];
  } | null>(null);
  const [zoneTransition, setZoneTransition] = useState<{ label: string; entering: boolean } | null>(null);
  const transitionTimerRef = useRef<number | null>(null);

  const engineRef = useRef<World3DEngine | null>(null);
  const saveRef = useRef<SaveData | null>(save);
  saveRef.current = save;
  const activeChallengeRef = useRef<{
    kind: 'tower' | 'tournament' | 'master' | 'secret';
    metaId?: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const rewardTimerRef = useRef<number | null>(null);
  const eggStepPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    soundEngine.setSettings(settings.muted, settings.musicVolume, settings.sfxVolume);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (screen === 'TITLE') {
      soundEngine.playMusic('title');
    }
  }, [screen]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const showRewardBanner = useCallback((title: string, gold: number, drops: RewardDrop[]) => {
    const merged = mergeRewardDrops(drops);
    if (gold <= 0 && merged.length === 0) return;
    setRewardBanner({ title, gold, drops: merged });
    if (rewardTimerRef.current) clearTimeout(rewardTimerRef.current);
    rewardTimerRef.current = window.setTimeout(() => setRewardBanner(null), 5000);
  }, []);

  const persistSave = useCallback((nextSave: SaveData) => {
    saveRef.current = nextSave;
    writeSavedGame(nextSave);
    setExistingSave(nextSave);
  }, []);

  const updateSave = useCallback(
    (updater: (prev: SaveData) => SaveData, alsoPersist = false) => {
      const curr = saveRef.current;
      if (!curr) return;
      const next = updater(curr);
      saveRef.current = next;
      setSave(next);
      if (alsoPersist) {
        persistSave(next);
      }
    },
    [persistSave]
  );

  const handleToggleMute = () => {
    setSettings((s) => ({ ...s, muted: !s.muted }));
  };

  const handleContinue = () => {
    if (!existingSave) return;
    setSave(existingSave);
    setOverlay(null);
    setScreen('PLAYING');
  };

  const handleStartNewGame = (custom: PlayerCustomization) => {
    const fresh = createNewSave(custom);
    persistSave(fresh);
    setSave(fresh);
    setOverlay({
      type: 'DIALOGUE',
      speaker: 'Prof. Cedar',
      lines: [
        `Welcome to Sunleaf Town in full 3D, Ash! Your partner ${SPECIES_BY_ID[fresh.player.starterId].name} is eager to explore by your side.`,
        'Approach wild Pokémon in the tall grass to Catch or Battle them, drag or press Q/R to orbit the 3D camera, and challenge all 8 Elemental Gyms!',
      ],
    });
    setScreen('PLAYING');
  };

  const handleZoneChanged = useCallback(
    (zoneId: ZoneId, x: number, y: number) => {
      updateSave(
        (prev) => {
          const zReg = ZONES[zoneId]?.regionId;
          const nextProg = { ...(prev.regionProgress ?? {}) };
          if (zReg) {
            const cur = nextProg[zReg] ?? {
              badgesEarned: [],
              gymLeadersDefeated: [],
              eliteFourDefeated: [],
              championDefeated: false,
              trophyEarned: false,
            };
            nextProg[zReg] = { ...cur, lastZoneId: zoneId, lastX: x, lastY: y };
          }
          return {
            ...prev,
            zoneId,
            x,
            y,
            currentRegion: zReg ?? prev.currentRegion ?? 'kanto',
            regionProgress: nextProg,
            discoveredZones: prev.discoveredZones.includes(zoneId)
              ? prev.discoveredZones
              : [...prev.discoveredZones, zoneId],
          };
        },
        true
      );
      showToast(`Entered ${ZONES[zoneId].name}`);
    },
    [updateSave, showToast]
  );

  const handlePlayerMoved = useCallback(
    (x: number, y: number) => {
      let stepDelta = 0;
      const last = eggStepPosRef.current;
      if (!last) {
        eggStepPosRef.current = { x, y };
      } else {
        const dist = Math.hypot(x - last.x, y - last.y);
        if (dist >= 1.1) {
          stepDelta = Math.min(3, Math.floor(dist));
          eggStepPosRef.current = { x, y };
        }
      }

      if (stepDelta > 0 && (saveRef.current?.eggs?.length ?? 0) > 0) {
        let readyCount = 0;
        updateSave((prev) => {
          const nextEggs = (prev.eggs ?? []).map((egg) => {
            if (egg.stepsRemaining <= 0) return egg;
            const nextRem = Math.max(0, egg.stepsRemaining - stepDelta);
            if (nextRem === 0) readyCount += 1;
            return { ...egg, stepsRemaining: nextRem };
          });
          return { ...prev, x, y, eggs: nextEggs };
        });
        if (readyCount > 0) {
          soundEngine.playEggHatch();
          showToast('An Egg in your Day Care is ready to hatch! Open Menu → Day Care.');
        }
      } else {
        updateSave((prev) => ({ ...prev, x, y }));
      }
    },
    [updateSave, showToast]
  );

  const handleHealPad = useCallback(() => {
    soundEngine.playHeal();
    updateSave((prev) => ({ ...prev, party: healPartyFull(prev.party) }), true);
    showToast('Party restored to full HP & PP!');
  }, [updateSave, showToast]);

  const handlePickupItem = useCallback(
    (item: WorldItemDef) => {
      const def = ITEMS[item.itemId];
      if (!def) return;
      soundEngine.playHeal();
      updateSave(
        (prev) => ({
          ...prev,
          collectedWorldItems: [...prev.collectedWorldItems, item.id],
          inventory: addItemToInventory(prev.inventory, item.itemId, item.quantity),
        }),
        true
      );
      showToast(`Found ${item.quantity}× ${def.name}!`);
    },
    [updateSave, showToast]
  );

  const startTrainerBattle = useCallback(
    (trainerId: string) => {
      const trainer = TRAINERS[trainerId];
      if (!trainer || !save) return;
      const enemies: MonsterInstance[] = trainer.party.map((m) => {
        const inst = createMonsterInstance(m.speciesId, m.level, save.zoneId);
        if (m.moves && m.moves.length > 0) {
          const customMoves = m.moves
            .filter((id) => Boolean(MOVES[id]))
            .slice(0, 4)
            .map((id) => ({
              moveId: id,
              pp: MOVES[id].maxPp,
              maxPp: MOVES[id].maxPp,
            }));
          if (customMoves.length > 0) inst.moves = customMoves;
        }
        return inst;
      });
      soundEngine.playEncounter();
      setBattle3DPair(null);
      setOverlay({
        type: 'BATTLE',
        kind: 'trainer',
        trainer,
        enemyMonsters: enemies,
        canRun: false,
      });
    },
    [save]
  );

  const handleInteractNpc = useCallback(
    (npc: NpcDef) => {
      if (!save) return;

      if (npc.role === 'healer') {
        setOverlay({
          type: 'DIALOGUE',
          npcId: npc.id,
          speaker: npc.name,
          lines: npc.dialogue,
          actions: [
            { label: 'Heal My Team', action: 'heal' },
            { label: 'No Thanks', action: 'close' },
          ],
        });
        return;
      }

      if (npc.role === 'merchant') {
        const actions: DialogueAction[] = [
          { label: 'Open Shop', action: 'shop', payload: npc.name },
        ];
        if (npc.id === 'starter_merchant') {
          actions.push({ label: 'Enter Poké Mart', action: 'enter_zone', payload: 'sunleaf_mart' });
        }
        actions.push({ label: 'Maybe Later', action: 'close' });
        setOverlay({
          type: 'DIALOGUE',
          npcId: npc.id,
          speaker: npc.name,
          lines: npc.dialogue,
          actions,
        });
        return;
      }

      if (npc.role === 'pc_terminal') {
        setOverlay({ type: 'MENU', tab: 'box' });
        return;
      }

      if (npc.id === 'world_transit_officer' || npc.id.endsWith('_transit_officer')) {
        setOverlay({
          type: 'DIALOGUE',
          npcId: npc.id,
          speaker: npc.name,
          lines: npc.dialogue,
          actions: [
            { label: 'Open Transit Terminal', action: 'open_atlas', payload: 'transit' },
            { label: 'View 9 Regions Map', action: 'open_atlas', payload: 'map' },
            { label: 'Maybe Later', action: 'close' },
          ],
        });
        return;
      }

      if (npc.trainerId) {
        const trainer = TRAINERS[npc.trainerId];
        const alreadyWon = save.defeatedTrainers.includes(npc.trainerId);
        // Check regional badge requirement for Elite Four & Champion
        if (trainer?.regionId && trainer.requiresBadgesInRegion) {
          const regMeta = NINE_REGIONS[trainer.regionId];
          const p = save.regionProgress?.[trainer.regionId];
          const earnedCount = regMeta.gyms.filter(
            (g) => save.badges.includes(g.badgeId) || (p?.badgesEarned ?? []).includes(g.badgeId)
          ).length;
          if (earnedCount < trainer.requiresBadgesInRegion) {
            setOverlay({
              type: 'DIALOGUE',
              speaker: npc.name,
              lines: [
                `To challenge the ${regMeta.name} League, you must earn all ${trainer.requiresBadgesInRegion} ${regMeta.name} badges/trials first.`,
                `Current progress: ${earnedCount}/${trainer.requiresBadgesInRegion}. Visit the World Atlas to track your remaining Gyms!`,
              ],
              actions: [
                { label: 'Open League Tracker', action: 'open_atlas', payload: 'league' },
                { label: 'Understood', action: 'close' },
              ],
            });
            return;
          }
        }
        // Gym progression check: inside a Gym interior, require clearing the Gym's junior trainer first
        if (npc.role === 'gym_leader' && ZONES[save.zoneId]?.isInterior && !alreadyWon) {
          const GYM_PREREQ: Record<string, string> = {
            gym_1: 'sunleaf_junior',
            emerald_leader: 'emerald_junior',
            gym_2: 'gym_2_junior',
            gym_3: 'gym_3_junior',
            gym_4: 'gym_4_junior',
            gym_5: 'gym_5_junior',
            gym_6: 'gym_6_junior',
            gym_7: 'gym_7_junior',
            gym_8: 'gym_7_junior',
          };
          const reqJuniorId = GYM_PREREQ[npc.trainerId];
          if (reqJuniorId && TRAINERS[reqJuniorId] && !save.defeatedTrainers.includes(reqJuniorId)) {
            setOverlay({
              type: 'DIALOGUE',
              speaker: npc.name,
              lines: [
                `First prove yourself in the ${ZONES[save.zoneId].name}!`,
                `Defeat ${TRAINERS[reqJuniorId].name} on the arena floor, then come back to challenge me for the badge!`,
              ],
            });
            return;
          }
        }
        if (alreadyWon) {
          setOverlay({
            type: 'DIALOGUE',
            speaker: npc.name,
            lines: [
              trainer?.defeatLine ?? 'Great battle earlier!',
              'Want a friendly rematch to train your team?',
            ],
            actions: [
              { label: 'Rematch!', action: 'battle_trainer', payload: npc.trainerId },
              { label: 'Not Now', action: 'close' },
            ],
          });
        } else {
          setOverlay({
            type: 'DIALOGUE',
            speaker: npc.name,
            lines: npc.dialogue,
            actions: [
              { label: 'Accept Battle!', action: 'battle_trainer', payload: npc.trainerId },
              { label: 'Prepare First', action: 'close' },
            ],
          });
        }
        return;
      }

      setOverlay({
        type: 'DIALOGUE',
        npcId: npc.id,
        speaker: npc.name,
        lines: npc.dialogue,
      });
    },
    [save]
  );

  const handleDialogueAction = (act: DialogueAction) => {
    if (act.action === 'heal') {
      handleHealPad();
      setOverlay(null);
    } else if (act.action === 'shop') {
      setOverlay({ type: 'SHOP', merchantName: act.payload || 'Supply Mart' });
    } else if (act.action === 'battle_trainer' && act.payload) {
      startTrainerBattle(act.payload);
    } else if (act.action === 'legends_hub') {
      setOverlay({ type: 'LEGENDS_HUB' });
    } else if (act.action === 'open_atlas') {
      const focusTab =
        act.payload === 'transit' || act.payload === 'league' || act.payload === 'towns'
          ? act.payload
          : 'map';
      setOverlay({
        type: 'WORLD_ATLAS',
        initialRegion: ZONES[save?.zoneId ?? 'starter_town']?.regionId ?? save?.currentRegion ?? 'kanto',
        focusTab,
      });
    } else if (act.action === 'enter_zone' && act.payload) {
      const targetZone = ZONES[act.payload as ZoneId];
      if (targetZone) {
        setOverlay(null);
        setZoneTransition({ label: targetZone.name, entering: Boolean(targetZone.isInterior) });
        if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = window.setTimeout(() => setZoneTransition(null), 520);
        engineRef.current?.teleportToTile(targetZone.id, targetZone.spawnX, targetZone.spawnY);
        handleZoneChanged(targetZone.id, targetZone.spawnX, targetZone.spawnY);
      } else {
        setOverlay(null);
      }
    } else {
      setOverlay(null);
    }
  };

  const handleWildEncounter = useCallback(
    (speciesId: number, level: number, entityId: string) => {
      if (!save) return;
      soundEngine.playEncounter();
      const wildMon = createMonsterInstance(speciesId, level, save.zoneId);
      setPendingWildEntityId(entityId);
      updateSave((prev) => ({
        ...prev,
        seenSpecies: Array.from(new Set([...prev.seenSpecies, speciesId])),
      }));
      // Let's Go-style immediate Catch Minigame (with "Battle First" button inside!)
      setOverlay({
        type: 'CATCH',
        wildMonster: wildMon,
        overworldEntityId: entityId,
      });
    },
    [save, updateSave]
  );

  const handleCatchComplete = (
    wildMonster: MonsterInstance,
    result: { caught: boolean; usedBallId: string; ballsSpent: Record<string, number> }
  ) => {
    if (!save) return;

    // Deduct spent balls
    let nextInv = [...save.inventory];
    for (const [bId, qty] of Object.entries(result.ballsSpent)) {
      nextInv = consumeInventoryItem(nextInv, bId, qty);
    }

    if (result.caught) {
      const uniqueUid = `${wildMonster.speciesId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const baseCaughtMon: MonsterInstance = {
        ...wildMonster,
        uid: uniqueUid,
        caughtBall: result.usedBallId,
      };
      const sp = SPECIES_BY_ID[baseCaughtMon.speciesId];
      const currentTod = normalizeTimeOfDay(envStatus.timeLabel);

      // Grant bonus catch EXP to lead conscious Pokémon, 50% EXP Share to conscious party, and starting bonus EXP to the caught Pokémon
      const baseCatchExp = 24 + baseCaughtMon.level * 7;
      const caughtBonusExp = Math.max(10, Math.round(baseCatchExp * 0.5));
      const caughtExpRes = applyExpAndLevelUp(baseCaughtMon, caughtBonusExp, { timeOfDay: currentTod });
      const finalCaughtMon = caughtExpRes.updated;

      const leadAliveIdx = save.party.findIndex((m) => m.currentHp > 0);
      const levelUpNotes: string[] = [];
      let firstPendingEvo: {
        uid: string;
        fromSpeciesId: number;
        toSpeciesId: number;
        isShiny?: boolean;
        learnedMoves: string[];
        reason: string;
      } | null = null;

      if (caughtExpRes.leveledUp) {
        levelUpNotes.push(
          `${sp.name} Lv.${caughtExpRes.newLevel}${
            caughtExpRes.learnedMoves.length ? ` (+${caughtExpRes.learnedMoves.join(', ')})` : ''
          }`
        );
      }

      const updatedParty = save.party.map((m, i) => {
        if (m.currentHp <= 0) return m;
        const gain =
          i === leadAliveIdx
            ? baseCatchExp
            : settings.expShareEnabled
            ? Math.max(10, Math.round(baseCatchExp * 0.5))
            : 0;
        if (gain <= 0) return m;
        const expRes = applyExpAndLevelUp(m, gain, { timeOfDay: currentTod });
        if (expRes.leveledUp) {
          const mName = SPECIES_BY_ID[m.speciesId]?.name ?? 'Pokémon';
          levelUpNotes.push(
            `${mName} Lv.${expRes.newLevel}${
              expRes.learnedMoves.length ? ` (+${expRes.learnedMoves.join(', ')})` : ''
            }`
          );
        }
        if (!firstPendingEvo && expRes.pendingEvolution) {
          firstPendingEvo = {
            uid: expRes.updated.uid,
            fromSpeciesId: expRes.pendingEvolution.fromSpeciesId,
            toSpeciesId: expRes.pendingEvolution.toSpeciesId,
            isShiny: expRes.updated.isShiny,
            learnedMoves: expRes.learnedMoves,
            reason: expRes.pendingEvolution.reason,
          };
        }
        return expRes.updated;
      });

      const catchDrops = rollPostEncounterRewards({
        source: 'catch',
        enemyLevel: finalCaughtMon.level,
        rarity: sp.rarity,
        isShiny: finalCaughtMon.isShiny,
      });
      const catchBonusGold = 20 + finalCaughtMon.level * 5;
      for (const d of catchDrops) {
        nextInv = addItemToInventory(nextInv, d.itemId, d.quantity);
      }

      const goesToParty = settings.catchDestination !== 'always_box' && updatedParty.length < 6;
      const finalParty = goesToParty ? [...updatedParty, finalCaughtMon] : updatedParty;
      const finalBox = goesToParty ? save.storageBox : [finalCaughtMon, ...save.storageBox];

      const nextSave: SaveData = {
        ...save,
        gold: save.gold + catchBonusGold,
        inventory: nextInv,
        party: finalParty,
        storageBox: finalBox,
        caughtSpecies: Array.from(new Set([...save.caughtSpecies, finalCaughtMon.speciesId])),
        seenSpecies: Array.from(new Set([...save.seenSpecies, finalCaughtMon.speciesId])),
      };
      setSave(nextSave);
      persistSave(nextSave);

      if (pendingWildEntityId && engineRef.current) {
        engineRef.current.removeWildEntity(pendingWildEntityId);
      }
      engineRef.current?.showCompanionReaction('♥');
      if (levelUpNotes.length > 0) {
        soundEngine.playLevelUp();
      }
      const destMsg = goesToParty
        ? `Caught ${sp.name}! Added to your Party.`
        : `Caught ${sp.name}! Sent to PC Storage Box.`;
      showToast(levelUpNotes.length > 0 ? `${destMsg} Level Up: ${levelUpNotes.join(' · ')}!` : destMsg);
      showRewardBanner(`Catch Rewards (${sp.name})`, catchBonusGold, catchDrops);
      if (firstPendingEvo) {
        const pending: {
          uid: string;
          fromSpeciesId: number;
          toSpeciesId: number;
          isShiny?: boolean;
          learnedMoves: string[];
          reason: string;
        } = firstPendingEvo;
        setCatchEvolution({
          targetUid: pending.uid,
          fromSpeciesId: pending.fromSpeciesId,
          toSpeciesId: pending.toSpeciesId,
          isShiny: pending.isShiny,
          learnedMoves: pending.learnedMoves,
          reason: `${pending.reason} (Catch EXP)`,
          requireConfirm: true,
        });
      }
    } else {
      updateSave((prev) => ({ ...prev, inventory: nextInv }), true);
    }

    setPendingWildEntityId(null);
    setOverlay(null);
    soundEngine.playMusic(ZONES[save.zoneId].musicTrack);
  };

  const handleBattleFinish = (res: {
    outcome: 'win' | 'lose' | 'flee';
    updatedParty: MonsterInstance[];
    updatedInventory: SaveData['inventory'];
    seenSpeciesIds: number[];
    goldEarned: number;
    rewardDrops?: RewardDrop[];
    bossDefeatedId?: string;
    trainerXpEarned?: number;
  }) => {
    if (!save || overlay?.type !== 'BATTLE') return;

    const trainer = overlay.trainer;
    let nextZone = save.zoneId;
    let nextX = save.x;
    let nextY = save.y;
    let nextParty = res.updatedParty;
    let nextBadges = [...save.badges];
    let nextDefeated = [...save.defeatedTrainers];
    let nextDefeatedBosses = [...(save.defeatedBosses ?? [])];
    let nextInv = res.updatedInventory;
    let nextChamp = save.isChampion;
    let nextGold = save.gold + res.goldEarned;
    let showVictoryModal = false;
    let nextTowerStreak = save.battleTowerStreak ?? 0;
    let nextTowerBest = save.battleTowerBest ?? 0;
    let nextTournamentsWon = [...(save.tournamentsWon ?? [])];
    let nextMastersDefeated = [...(save.masterTrainersDefeated ?? [])];
    let nextSecretBossDefeated = Boolean(save.secretBossDefeated);
    const activeChallenge = activeChallengeRef.current;
    activeChallengeRef.current = null;

    const evolvedSpeciesIds = nextParty.map((m) => m.speciesId);

    const xpRes =
      res.outcome === 'win' && (res.trainerXpEarned ?? 0) > 0
        ? grantTrainerXp(save, res.trainerXpEarned ?? 0)
        : {
            trainerXp: save.trainerXp ?? 0,
            trainerLevel: save.trainerLevel ?? 1,
            leveledUp: false,
          };

    if (res.outcome === 'win') {
      if (pendingWildEntityId && engineRef.current) {
        engineRef.current.removeWildEntity(pendingWildEntityId);
      }
      if (res.bossDefeatedId && !nextDefeatedBosses.includes(res.bossDefeatedId)) {
        nextDefeatedBosses.push(res.bossDefeatedId);
      }
      const collectedDrops: RewardDrop[] = [];
      if (res.rewardDrops && res.rewardDrops.length > 0) {
        for (const d of res.rewardDrops) {
          nextInv = addItemToInventory(nextInv, d.itemId, d.quantity);
          collectedDrops.push(d);
        }
      }
      if (xpRes.leveledUp) {
        nextGold += 400;
        nextInv = addItemToInventory(nextInv, 'rare_candy', 1);
        collectedDrops.push({ itemId: 'rare_candy', quantity: 1 });
        soundEngine.playLevelUp();
        showToast(`Trainer Level Up! You reached Lv.${xpRes.trainerLevel} (+400G & Rare Candy)!`);
      }
      if (trainer) {
        if (!nextDefeated.includes(trainer.id)) {
          nextDefeated.push(trainer.id);
        }
        if (trainer.badgeId && !nextBadges.includes(trainer.badgeId)) {
          nextBadges.push(trainer.badgeId);
          showToast(`Earned the ${trainer.badgeName}! (${nextBadges.length}/8 Badges)`);
        } else if (res.bossDefeatedId) {
          showToast(`Legendary Boss defeated! ${trainer.name} conquered! +${res.goldEarned}G`);
        } else if (!xpRes.leveledUp) {
          showToast(`Defeated ${trainer.name}! +${res.goldEarned}G`);
        }
        if (trainer.rewardItems && (res.bossDefeatedId || !save.defeatedTrainers.includes(trainer.id))) {
          for (const ri of trainer.rewardItems) {
            nextInv = addItemToInventory(nextInv, ri.itemId, ri.quantity);
            collectedDrops.push(ri);
          }
        }
        if (activeChallenge?.kind === 'tower') {
          nextTowerStreak += 1;
          nextTowerBest = Math.max(nextTowerBest, nextTowerStreak);
          showToast(`Battle Tower Floor ${nextTowerStreak} Cleared! Streak: ${nextTowerStreak}`);
        } else if (activeChallenge?.kind === 'tournament' && activeChallenge.metaId) {
          if (!nextTournamentsWon.includes(activeChallenge.metaId)) {
            nextTournamentsWon.push(activeChallenge.metaId);
          }
          showToast(`Tournament Cup Won! Trophy added to your profile!`);
        } else if (activeChallenge?.kind === 'master' && activeChallenge.metaId) {
          if (!nextMastersDefeated.includes(activeChallenge.metaId)) {
            nextMastersDefeated.push(activeChallenge.metaId);
          }
          showToast(`Master Trainer ${trainer.name} defeated!`);
        } else if (activeChallenge?.kind === 'secret') {
          nextSecretBossDefeated = true;
          showVictoryModal = true;
          soundEngine.playMusic('victory');
          showToast(`SECRET FINAL BOSS CONQUERED! You are the Eternal Legend!`);
        } else if (trainer.isChampion) {
          nextChamp = true;
          showVictoryModal = true;
          soundEngine.playMusic('victory');
        }
        showRewardBanner(`Battle Rewards (${trainer.name})`, res.goldEarned, collectedDrops);
      } else {
        showRewardBanner('Battle Rewards', res.goldEarned, collectedDrops);
      }
    } else if (res.outcome === 'lose') {
      if (activeChallenge?.kind === 'tower') {
        nextTowerStreak = 0;
      }
      // Return safely to Sunleaf Town Healing Center with restored party
      nextZone = 'starter_town';
      nextX = ZONES.starter_town.spawnX;
      nextY = ZONES.starter_town.spawnY;
      nextParty = healPartyFull(nextParty);
      engineRef.current?.teleportToTile(nextZone, nextX, nextY);
      showToast(
        activeChallenge?.kind === 'tower'
          ? 'Battle Tower streak ended. Returned safely to Sunleaf Town!'
          : 'Returned safely to Sunleaf Town and restored your team!'
      );
    }

    let nextRegionProgress = { ...(save.regionProgress ?? {}) };
    let nextUnlockedRegions = Array.from(
      new Set<WorldRegionId>(['kanto', ...(save.unlockedRegions ?? [])])
    );

    if (res.outcome === 'win' && trainer?.regionId) {
      const rid = trainer.regionId;
      const regMeta = NINE_REGIONS[rid];
      const cur = nextRegionProgress[rid] ?? {
        badgesEarned: [],
        gymLeadersDefeated: [],
        eliteFourDefeated: [],
        championDefeated: false,
        trophyEarned: false,
      };
      const nextRegBadges = [...cur.badgesEarned];
      const nextRegGyms = [...cur.gymLeadersDefeated];
      const nextRegElite = [...cur.eliteFourDefeated];
      let nextRegChamp = cur.championDefeated;
      let nextRegTrophy = cur.trophyEarned;

      if (trainer.isRegionGymLeader) {
        if (!nextRegGyms.includes(trainer.id)) nextRegGyms.push(trainer.id);
        if (trainer.regionBadgeId && !nextRegBadges.includes(trainer.regionBadgeId)) {
          nextRegBadges.push(trainer.regionBadgeId);
        }
      }
      if (trainer.isRegionElite && !nextRegElite.includes(trainer.id)) {
        nextRegElite.push(trainer.id);
      }
      if (trainer.isRegionChampion) {
        nextRegChamp = true;
        nextRegTrophy = true;
        if (regMeta.nextRegionId && !nextUnlockedRegions.includes(regMeta.nextRegionId)) {
          nextUnlockedRegions.push(regMeta.nextRegionId);
          showToast(
            `Champion Trophy Earned: ${regMeta.champion.trophyName}! Unlocked ${NINE_REGIONS[regMeta.nextRegionId].name} & Post-Game Legendaries!`
          );
        } else {
          showToast(`Champion Trophy Earned: ${regMeta.champion.trophyName}!`);
        }
      }
      nextRegionProgress[rid] = {
        ...cur,
        badgesEarned: nextRegBadges,
        gymLeadersDefeated: nextRegGyms,
        eliteFourDefeated: nextRegElite,
        championDefeated: nextRegChamp,
        trophyEarned: nextRegTrophy,
      };
    }

    const nextSave: SaveData = {
      ...save,
      zoneId: nextZone,
      x: nextX,
      y: nextY,
      gold: nextGold,
      party: nextParty,
      inventory: nextInv,
      badges: nextBadges,
      defeatedTrainers: nextDefeated,
      defeatedBosses: nextDefeatedBosses,
      battleTowerStreak: nextTowerStreak,
      battleTowerBest: nextTowerBest,
      tournamentsWon: nextTournamentsWon,
      masterTrainersDefeated: nextMastersDefeated,
      secretBossDefeated: nextSecretBossDefeated,
      trainerXp: xpRes.trainerXp,
      trainerLevel: xpRes.trainerLevel,
      isChampion: nextChamp,
      unlockedRegions: nextUnlockedRegions,
      regionProgress: nextRegionProgress,
      seenSpecies: Array.from(
        new Set([...save.seenSpecies, ...res.seenSpeciesIds, ...evolvedSpeciesIds])
      ),
      caughtSpecies: Array.from(new Set([...save.caughtSpecies, ...evolvedSpeciesIds])),
    };

    setSave(nextSave);
    persistSave(nextSave);
    setPendingWildEntityId(null);
    setBattle3DPair(null);

    if (showVictoryModal) {
      setOverlay({ type: 'CHAMPION_VICTORY' });
    } else {
      setOverlay(null);
      soundEngine.playMusic(ZONES[nextZone].musicTrack);
    }
  };

  const launchCustomTrainerBattle = useCallback(
    (trainerDef: TrainerDef, opts?: { boss?: LegendaryBossDef; doubleBattle?: boolean }) => {
      if (!save) return;
      const enemies: MonsterInstance[] = trainerDef.party.map((m) => {
        const inst = createMonsterInstance(m.speciesId, m.level, save.zoneId);
        if (m.moves && m.moves.length > 0) {
          const customMoves = m.moves
            .filter((id) => Boolean(MOVES[id]))
            .slice(0, 4)
            .map((id) => ({
              moveId: id,
              pp: MOVES[id].maxPp,
              maxPp: MOVES[id].maxPp,
            }));
          if (customMoves.length > 0) inst.moves = customMoves;
        }
        return inst;
      });
      soundEngine.playEncounter();
      setBattle3DPair(null);
      setOverlay({
        type: 'BATTLE',
        kind: 'trainer',
        trainer: trainerDef,
        enemyMonsters: enemies,
        canRun: false,
        doubleBattle: opts?.doubleBattle ?? trainerDef.doubleBattle,
        bossId: opts?.boss?.id ?? trainerDef.bossId,
      });
    },
    [save]
  );

  const handleBuyItem = (itemId: string, quantity = 1) => {
    const def = ITEMS[itemId];
    const totalCost = def ? def.price * quantity : 0;
    if (!def || !save || quantity <= 0 || save.gold < totalCost) return;
    updateSave(
      (prev) => ({
        ...prev,
        gold: prev.gold - totalCost,
        inventory: addItemToInventory(prev.inventory, itemId, quantity),
      }),
      true
    );
    showToast(quantity > 1 ? `Purchased ${quantity}× ${def.name}!` : `Purchased ${def.name}!`);
  };

  const handleFastTravel = (zoneId: ZoneId) => {
    const z = ZONES[zoneId];
    engineRef.current?.teleportToTile(zoneId, z.spawnX, z.spawnY);
    updateSave(
      (prev) => ({
        ...prev,
        zoneId,
        x: z.spawnX,
        y: z.spawnY,
        currentRegion: z.regionId ?? prev.currentRegion ?? 'kanto',
      }),
      true
    );
    setOverlay(null);
    showToast(`Fast traveled to ${z.name}`);
  };

  const handleTravelToRegion = (regionId: WorldRegionId, targetZone?: ZoneId) => {
    if (!save) return;
    const reg = NINE_REGIONS[regionId];
    const destZoneId = targetZone && ZONES[targetZone] ? targetZone : reg.hubZoneId;
    const destZone = ZONES[destZoneId];
    const prevReg = ZONES[save.zoneId]?.regionId ?? save.currentRegion;
    const savedPos = save.regionProgress?.[regionId];
    const spawnX =
      savedPos?.lastZoneId === destZoneId && typeof savedPos.lastX === 'number'
        ? savedPos.lastX
        : destZone.spawnX;
    const spawnY =
      savedPos?.lastZoneId === destZoneId && typeof savedPos.lastY === 'number'
        ? savedPos.lastY
        : destZone.spawnY;

    setOverlay(null);
    setZoneTransition({
      label: `Boarding ${reg.transit.carrierName} → ${reg.name}`,
      entering: false,
    });
    if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = window.setTimeout(() => setZoneTransition(null), 900);

    engineRef.current?.teleportToTile(destZoneId, spawnX, spawnY);
    updateSave(
      (prev) => {
        const nextProg = { ...(prev.regionProgress ?? {}) };
        if (prevReg) {
          const cur = nextProg[prevReg] ?? {
            badgesEarned: [],
            gymLeadersDefeated: [],
            eliteFourDefeated: [],
            championDefeated: false,
            trophyEarned: false,
          };
          nextProg[prevReg] = { ...cur, lastZoneId: prev.zoneId, lastX: prev.x, lastY: prev.y };
        }
        const destCur = nextProg[regionId] ?? {
          badgesEarned: [],
          gymLeadersDefeated: [],
          eliteFourDefeated: [],
          championDefeated: false,
          trophyEarned: false,
        };
        nextProg[regionId] = { ...destCur, lastZoneId: destZoneId, lastX: spawnX, lastY: spawnY };
        return {
          ...prev,
          zoneId: destZoneId,
          x: spawnX,
          y: spawnY,
          currentRegion: regionId,
          regionProgress: nextProg,
          discoveredZones: prev.discoveredZones.includes(destZoneId)
            ? prev.discoveredZones
            : [...prev.discoveredZones, destZoneId],
        };
      },
      true
    );
    showToast(`Arrived in ${reg.name} via ${reg.transit.carrierName}!`);
  };

  const handleChallengeRegionalLegendary = (regionId: WorldRegionId, legendaryId: string) => {
    if (!save) return;
    const reg = NINE_REGIONS[regionId];
    const leg = reg.legendaries.find((l) => l.id === legendaryId);
    if (!leg) return;
    const bossMon = createMonsterInstance(leg.speciesId, leg.level, reg.wildsZoneId);
    soundEngine.playEncounter();
    setOverlay({
      type: 'BATTLE',
      kind: 'wild',
      enemyMonsters: [bossMon],
      canRun: true,
    });
    updateSave((prev) => ({
      ...prev,
      seenSpecies: Array.from(new Set([...prev.seenSpecies, leg.speciesId])),
    }));
  };

  const handleActiveMonstersChange = useCallback(
    (playerMon: MonsterInstance, enemyMon: MonsterInstance) => {
      setBattle3DPair((prev) => {
        if (
          prev &&
          prev.playerSpeciesId === playerMon.speciesId &&
          prev.playerShiny === Boolean(playerMon.isShiny) &&
          prev.enemySpeciesId === enemyMon.speciesId &&
          prev.enemyShiny === Boolean(enemyMon.isShiny)
        ) {
          return prev;
        }
        return {
          playerSpeciesId: playerMon.speciesId,
          playerShiny: Boolean(playerMon.isShiny),
          enemySpeciesId: enemyMon.speciesId,
          enemyShiny: Boolean(enemyMon.isShiny),
        };
      });
    },
    []
  );

  const handleTrigger3DAttack = useCallback((fx: ArenaAttackFXPayload) => {
    engineRef.current?.triggerArenaAttackFX(fx);
  }, []);

  const handleTrigger3DStatus = useCallback((side: 'player' | 'enemy', colorHex?: string) => {
    engineRef.current?.triggerArenaStatusBurst(side, colorHex);
  }, []);

  const handleCatchVisualSync = useCallback(
    (phase: CatchPhase, ballColor: string, targetXNorm: number) => {
      engineRef.current?.updateCatchVisual(phase, ballColor, targetXNorm);
    },
    []
  );

  const bridgeState = useMemo<World3DBridgeState | null>(() => {
    if (!save) return null;
    const lead = save.party.find((m) => m.currentHp > 0) ?? save.party[0];
    return {
      zoneId: save.zoneId,
      playerX: save.x,
      playerY: save.y,
      playerCustomization: save.player,
      companionSpeciesId: lead?.speciesId ?? save.player.starterId,
      companionShiny: lead?.isShiny,
      collectedWorldItems: save.collectedWorldItems,
      badgesCount: save.badges.length,
      defeatedTrainers: save.defeatedTrainers,
      paused: overlay !== null,
      showFollower: settings.showFollower !== false,
      dynamicDayNight: settings.dynamicDayNight !== false,
      graphicsQuality: settings.graphicsQuality ?? 'auto',
    };
  }, [save, overlay, settings.showFollower, settings.dynamicDayNight, settings.graphicsQuality]);

  const firstAliveSpeciesId = useMemo(() => {
    if (!save) return undefined;
    const mon = save.party.find((m) => m.currentHp > 0) ?? save.party[0];
    return mon?.speciesId;
  }, [save]);

  const firstAliveShiny = useMemo(() => {
    if (!save) return false;
    const mon = save.party.find((m) => m.currentHp > 0) ?? save.party[0];
    return Boolean(mon?.isShiny);
  }, [save]);

  const arenaState = useMemo<Arena3DState>(() => {
    if (!save) return { mode: 'overworld', biome: 'town' };
    const biome = ZONES[save.zoneId].biome;
    if (overlay?.type === 'BATTLE') {
      const fallbackEnemy = overlay.enemyMonsters[0];
      return {
        mode: 'battle',
        biome,
        playerSpeciesId: battle3DPair?.playerSpeciesId ?? firstAliveSpeciesId,
        playerShiny: battle3DPair?.playerShiny ?? firstAliveShiny,
        enemySpeciesId: battle3DPair?.enemySpeciesId ?? fallbackEnemy?.speciesId,
        enemyShiny: battle3DPair?.enemyShiny ?? Boolean(fallbackEnemy?.isShiny),
      };
    }
    if (overlay?.type === 'CATCH') {
      return {
        mode: 'catch',
        biome,
        enemySpeciesId: overlay.wildMonster.speciesId,
        enemyShiny: Boolean(overlay.wildMonster.isShiny),
        catchPhase: 'aim',
        catchBallColor: '#EF4444',
        catchTargetX: 0,
      };
    }
    return { mode: 'overworld', biome };
  }, [save?.zoneId, overlay, battle3DPair, firstAliveSpeciesId, firstAliveShiny]);

  if (screen === 'TITLE') {
    return (
      <TitleScreen
        existingSave={existingSave}
        muted={settings.muted}
        onToggleMute={handleToggleMute}
        onContinue={handleContinue}
        onNewGame={() => setScreen('NEW_GAME')}
      />
    );
  }

  if (screen === 'NEW_GAME') {
    return (
      <NewGameModal
        onCancel={() => setScreen('TITLE')}
        onConfirm={handleStartNewGame}
      />
    );
  }

  if (!save || !bridgeState) return null;

  const zone = ZONES[save.zoneId];
  const lead = save.party[0];
  const leadSp = SPECIES_BY_ID[lead.speciesId];
  const timeOfDay = normalizeTimeOfDay(envStatus.timeLabel);

  const openMenu = (tab: MenuTab) => {
    soundEngine.playUiClick();
    setOverlay({ type: 'MENU', tab });
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Isolated 3D WebGL Canvas (Overworld + Live 3D Battle & Catch Arena) */}
      <World3DCanvas
        bridgeState={bridgeState}
        arenaState={arenaState}
        onEngineReady={(engine) => {
          engineRef.current = engine;
        }}
        callbacks={{
          onZoneChanged: handleZoneChanged,
          onZoneTransition: (targetLabel, enteringBuilding) => {
            soundEngine.playUiClick();
            setZoneTransition({ label: targetLabel, entering: enteringBuilding });
            if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
            transitionTimerRef.current = window.setTimeout(() => setZoneTransition(null), 520);
          },
          onPlayerMoved: handlePlayerMoved,
          onInteractNpc: handleInteractNpc,
          onPickupItem: handlePickupItem,
          onWildEncounter: handleWildEncounter,
          onHealPad: handleHealPad,
          onPortalBlocked: (msg) => showToast(msg),
          onPauseRequest: () => openMenu('team'),
          onMapRequest: () => {
            soundEngine.playUiClick();
            setOverlay({
              type: 'WORLD_ATLAS',
              initialRegion: save?.currentRegion ?? 'kanto',
              focusTab: 'map',
            });
          },
          onInteractHintChange: setInteractHint,
          onCompanionReactionChange: setCompanionReaction,
          onEnvironmentChange: (timeLabel, weatherLabel, seasonLabel) =>
            setEnvStatus({ timeLabel, weatherLabel, seasonLabel }),
          onVehicleChange: setVehicleMode,
        }}
      />

      {/* Minimal Low-Occlusion Perimeter HUD (>=85% unobstructed 3D viewport, no backdrop-filter) */}
      {overlay?.type !== 'BATTLE' && overlay?.type !== 'CATCH' && (
        <div className="fixed inset-x-0 top-0 z-20 p-2.5 sm:p-3 flex items-start justify-between gap-2 pointer-events-none">
          {/* Top-Left Region & Companion Strip */}
          <div className="bg-slate-950/90 border border-slate-700/80 rounded-lg px-2.5 py-1.5 shadow-lg pointer-events-auto max-w-[260px] sm:max-w-sm">
            <div className="flex items-center gap-2">
              <div className="relative shrink-0">
                <PokemonSprite
                  speciesId={leadSp.id}
                  variant="icon"
                  shiny={lead.isShiny}
                  alt={leadSp.name}
                  className="w-8 h-8"
                />
                {companionReaction && (
                  <span className="absolute -top-1 -right-1 px-1 py-0.2 rounded-full bg-amber-400 text-slate-950 font-display font-extrabold text-[9px] leading-none shadow">
                    {companionReaction}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display font-bold text-xs text-slate-50 truncate">{zone.name}</span>
                  <span className="px-1 py-0.2 rounded bg-amber-500/20 border border-amber-400/40 font-mono-num text-[9px] font-bold text-amber-300 shrink-0">
                    T.Lv.{save.trainerLevel ?? 1}
                  </span>
                </div>
                <div className="text-[10px] font-mono-num text-slate-300 flex flex-wrap items-center gap-1.5">
                  <span>{save.badges.length}/8</span>
                  <span aria-hidden="true">·</span>
                  <span>{save.caughtSpecies.length}/{MONSTER_SPECIES.length}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300">{save.gold.toLocaleString()}G</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-sky-300 font-sans">
                    {envStatus.timeLabel} · {envStatus.weatherLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = engineRef.current?.cycleSeason();
                      if (next) {
                        const label = next.charAt(0).toUpperCase() + next.slice(1);
                        showToast(`Season changed to ${label}`);
                      }
                    }}
                    title="Click (or press V) to cycle season"
                    className={`font-sans font-semibold cursor-pointer underline-offset-2 hover:underline ${
                      envStatus.seasonLabel === 'Spring'
                        ? 'text-pink-300'
                        : envStatus.seasonLabel === 'Summer'
                        ? 'text-emerald-300'
                        : envStatus.seasonLabel === 'Autumn'
                        ? 'text-orange-300'
                        : 'text-cyan-200'
                    }`}
                  >
                    {envStatus.seasonLabel}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Top-Right Quick Controls (Legends, Map, Vehicle, Camera, Pad, Mute) */}
          <div className="flex flex-wrap items-center justify-end gap-1 pointer-events-auto">
            <button
              onClick={() => {
                soundEngine.playUiClick();
                setOverlay({ type: 'LEGENDS_HUB' });
              }}
              title="Open Legendary Boss Sanctum & 2v2 Double Battle Stadium"
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/90 hover:bg-amber-400 border border-amber-200/80 text-[11px] font-display font-black text-slate-950 cursor-pointer whitespace-nowrap shadow"
            >
              <Trophy className="w-3 h-3" />
              <span>Legends</span>
            </button>
            <button
              onClick={() => {
                soundEngine.playUiClick();
                setOverlay({
                  type: 'WORLD_ATLAS',
                  initialRegion: save?.currentRegion ?? 'kanto',
                  focusTab: 'map',
                });
              }}
              title="Open 9 Regions Map (M)"
              aria-label="Open 9 Regions Map"
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-slate-950/90 hover:bg-slate-800 border border-sky-400/50 text-[11px] font-display font-bold text-sky-300 cursor-pointer whitespace-nowrap shadow"
            >
              <MapIcon className="w-3 h-3" />
              <span>Map</span>
            </button>
            <button
              onClick={() => {
                const next = engineRef.current?.cycleVehicleMode();
                if (next) {
                  showToast(
                    next === 'bike'
                      ? 'Mounted Bicycle! (B)'
                      : next === 'car'
                      ? 'Driving Cruiser Car! (B)'
                      : 'Walking on foot'
                  );
                }
              }}
              title="Switch Vehicle: Foot / Bike / Car (B)"
              aria-label="Switch Vehicle"
              className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-display font-bold cursor-pointer ${
                vehicleMode === 'car'
                  ? 'bg-rose-500 border-rose-300 text-white'
                  : vehicleMode === 'bike'
                  ? 'bg-sky-500 border-sky-300 text-slate-950'
                  : 'bg-slate-950/90 hover:bg-slate-800 border-slate-700/80 text-emerald-300'
              }`}
            >
              {vehicleMode === 'car' ? (
                <Car className="w-3 h-3" />
              ) : vehicleMode === 'bike' ? (
                <Bike className="w-3 h-3" />
              ) : (
                <Footprints className="w-3 h-3" />
              )}
              <span className="hidden sm:inline">
                {vehicleMode === 'car' ? 'Car' : vehicleMode === 'bike' ? 'Bike' : 'Walk'}
              </span>
            </button>
            <button
              onClick={() => {
                soundEngine.playUiClick();
                engineRef.current?.cycleCameraAngle();
              }}
              title="Rotate 3D Camera (C)"
              aria-label="Rotate 3D Camera"
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-slate-950/90 hover:bg-slate-800 border border-slate-700/80 text-[11px] font-display font-bold text-sky-300 cursor-pointer"
            >
              <Camera className="w-3 h-3" />
              <span className="hidden sm:inline">Cam</span>
            </button>
            <button
              onClick={() => {
                soundEngine.playUiClick();
                setSettings((s) => ({ ...s, showTouchControls: !s.showTouchControls }));
              }}
              title="Toggle On-Screen Joystick"
              aria-label="Toggle On-Screen Joystick"
              aria-pressed={settings.showTouchControls}
              className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-display font-bold cursor-pointer ${
                settings.showTouchControls
                  ? 'bg-amber-400 border-amber-200 text-slate-950'
                  : 'bg-slate-950/90 hover:bg-slate-800 border-slate-700/80 text-slate-200'
              }`}
            >
              <Gamepad2 className="w-3 h-3" />
              <span className="hidden sm:inline">Pad</span>
            </button>
            <button
              onClick={handleToggleMute}
              aria-label={settings.muted ? 'Unmute' : 'Mute'}
              className="p-1.5 rounded-md bg-slate-950/90 hover:bg-slate-800 border border-slate-700/80 text-slate-100 cursor-pointer"
            >
              {settings.muted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-amber-300" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Nearby Interact Prompt (bottom-center over 3D overworld) */}
      {overlay === null && interactHint && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none ${
            settings.showTouchControls ? 'bottom-20 sm:bottom-6' : 'bottom-4'
          }`}
        >
          <div className="px-3 py-1.5 rounded-lg bg-slate-950/92 border border-sky-400/70 text-sky-200 font-display font-bold text-[11px] shadow-xl whitespace-nowrap">
            {interactHint}
          </div>
        </div>
      )}

      {/* Smooth Door / Zone Transition Curtain */}
      {zoneTransition && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 pointer-events-none flex items-center justify-center transition-opacity duration-300"
        >
          <div className="px-6 py-3 rounded-xl bg-slate-900 border border-amber-400/50 shadow-2xl text-center">
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
              {zoneTransition.entering ? 'Entering Building' : 'Stepping Outside'}
            </div>
            <div className="font-display font-black text-lg text-white mt-0.5">
              {zoneTransition.label}
            </div>
          </div>
        </div>
      )}

      {/* Transient Toast Banner */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[92vw]">
          <div className="px-5 py-2 rounded-xl bg-slate-950/95 border border-amber-400/70 text-amber-200 font-display font-bold text-xs sm:text-sm shadow-xl text-center">
            {toast}
          </div>
        </div>
      )}

      {/* Post-Battle / Post-Catch Item Reward Loot Banner */}
      {rewardBanner && overlay === null && (
        <div className="fixed top-32 left-1/2 -translate-x-1/2 z-30 max-w-[92vw] w-fit pointer-events-auto">
          <div
            onClick={() => setRewardBanner(null)}
            role="status"
            title="Tap to dismiss"
            className="px-4 py-2.5 rounded-xl bg-slate-950/95 border border-emerald-400/70 shadow-2xl cursor-pointer"
          >
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-display font-bold text-emerald-300 mb-1">
              <Gift className="w-3.5 h-3.5" />
              <span>{rewardBanner.title}</span>
              {rewardBanner.gold > 0 && (
                <span className="font-mono-num text-amber-300 ml-1">
                  +{rewardBanner.gold.toLocaleString()}G
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {rewardBanner.drops.map((d) => {
                const def = ITEMS[d.itemId];
                if (!def) return null;
                return (
                  <span
                    key={d.itemId}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[11px] font-mono-num font-bold text-slate-100"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: def.color }}
                    />
                    {d.quantity}× {def.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 360-Degree Analog Joystick & Action Controls */}
      {settings.showTouchControls && overlay === null && (
        <MobileControls
          onMove={(dx, dy, sprint) => engineRef.current?.setVirtualInput(dx, dy, sprint)}
          onInteract={() => engineRef.current?.triggerInteract()}
          onOpenMenu={() => openMenu('team')}
          onJump={() => engineRef.current?.triggerJump()}
          onCycleCamera={() => {
            soundEngine.playUiClick();
            engineRef.current?.cycleCameraAngle();
          }}
        />
      )}

      {/* Active Overlays */}
      {overlay?.type === 'DIALOGUE' && (
        <DialogueBox
          speaker={overlay.speaker}
          lines={overlay.lines}
          actions={overlay.actions}
          onAction={handleDialogueAction}
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay?.type === 'CATCH' && (
        <CatchMinigame
          wildMonster={overlay.wildMonster}
          inventory={save.inventory}
          onVisualSync={handleCatchVisualSync}
          onSwitchToBattle={() => {
            setBattle3DPair(null);
            setOverlay({
              type: 'BATTLE',
              kind: 'wild',
              enemyMonsters: [overlay.wildMonster],
              canRun: true,
            });
          }}
          onComplete={(result) => handleCatchComplete(overlay.wildMonster, result)}
        />
      )}

      {overlay?.type === 'BATTLE' && (
        <BattleOverlay
          kind={overlay.kind}
          trainer={overlay.trainer}
          party={save.party}
          enemyParty={overlay.enemyMonsters}
          inventory={save.inventory}
          canRun={overlay.canRun}
          doubleBattle={overlay.doubleBattle}
          bossId={overlay.bossId}
          expShareEnabled={settings.expShareEnabled}
          timeOfDay={timeOfDay}
          reduceBattleEffects={Boolean(settings.reduceBattleEffects)}
          onToggleExpShare={() =>
            setSettings((s) => ({ ...s, expShareEnabled: !s.expShareEnabled }))
          }
          onActiveMonstersChange={handleActiveMonstersChange}
          onTrigger3DAttack={handleTrigger3DAttack}
          onTrigger3DStatus={handleTrigger3DStatus}
          onStatsIncrement={(patch) => {
            updateSave((prev) => ({
              ...prev,
              megaEvolutionsUsed: (prev.megaEvolutionsUsed ?? 0) + (patch.mega ?? 0),
              zMovesUsed: (prev.zMovesUsed ?? 0) + (patch.zmove ?? 0),
              dynamaxUsed: (prev.dynamaxUsed ?? 0) + (patch.dynamax ?? 0),
            }), true);
          }}
          onAttemptCatchWild={(weakenedEnemy, updatedParty, updatedInventory) => {
            updateSave(
              (prev) => ({ ...prev, party: updatedParty, inventory: updatedInventory }),
              true
            );
            setBattle3DPair(null);
            setOverlay({
              type: 'CATCH',
              wildMonster: weakenedEnemy,
              overworldEntityId: pendingWildEntityId ?? undefined,
            });
          }}
          onFinish={handleBattleFinish}
        />
      )}

      {overlay?.type === 'LEGENDS_HUB' && (
        <LegendsHubModal
          save={save}
          onClose={() => setOverlay(null)}
          onStartBossBattle={(boss, trainerDef) => {
            activeChallengeRef.current = null;
            launchCustomTrainerBattle(trainerDef, { boss });
          }}
          onStartDoubleBattle={(trainerDef) => {
            activeChallengeRef.current = null;
            launchCustomTrainerBattle(trainerDef, { doubleBattle: true });
          }}
          onStartTrainerChallenge={(trainerDef, kind, metaId) => {
            activeChallengeRef.current = { kind, metaId };
            launchCustomTrainerBattle(trainerDef);
          }}
        />
      )}

      {overlay?.type === 'MENU' && (
        <GameMenus
          initialTab={overlay.tab}
          save={save}
          settings={settings}
          timeOfDay={timeOfDay}
          onClose={() => setOverlay(null)}
          onUpdateSave={(updater) => updateSave(updater, true)}
          onUpdateSettings={setSettings}
          onSaveGame={() => {
            persistSave(saveRef.current ?? save);
            soundEngine.playHeal();
          }}
          onFastTravel={handleFastTravel}
          onOpenWorldAtlas={(regionId, focusTab) => {
            setOverlay({
              type: 'WORLD_ATLAS',
              initialRegion: regionId ?? save.currentRegion ?? 'kanto',
              focusTab: focusTab ?? 'map',
            });
          }}
          onNewGamePlus={() => {
            const ngSave = createNewGamePlusSave(saveRef.current ?? save);
            setSave(ngSave);
            setExistingSave(ngSave);
            persistSave(ngSave);
            engineRef.current?.teleportToTile(ngSave.zoneId, ngSave.x, ngSave.y);
            setOverlay(null);
            soundEngine.playLevelUp();
            showToast(`New Game Plus #${ngSave.ngPlusCount} started! Collection & cosmetics preserved!`);
          }}
          onReturnTitle={() => {
            setOverlay(null);
            setScreen('TITLE');
          }}
        />
      )}

      {overlay?.type === 'WORLD_ATLAS' && (
        <WorldAtlasModal
          save={save}
          initialRegion={overlay.initialRegion}
          focusTab={overlay.focusTab}
          onClose={() => setOverlay(null)}
          onFastTravelZone={handleFastTravel}
          onTravelToRegion={handleTravelToRegion}
          onChallengeLegendary={handleChallengeRegionalLegendary}
          onChallengeTrainer={(trainerId) => {
            if (TRAINERS[trainerId]) {
              startTrainerBattle(trainerId);
            }
          }}
        />
      )}

      {overlay?.type === 'SHOP' && (
        <ShopOverlay
          merchantName={overlay.merchantName}
          gold={save.gold}
          inventory={save.inventory}
          onBuy={handleBuyItem}
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay?.type === 'CHAMPION_VICTORY' && (
        <ChampionVictoryModal
          save={save}
          onContinueExploring={() => {
            setOverlay(null);
            soundEngine.playMusic(ZONES[save.zoneId].musicTrack);
          }}
        />
      )}

      {catchEvolution && (
        <EvolutionModal
          data={catchEvolution}
          onComplete={(didEvolve) => {
            if (didEvolve && catchEvolution.targetUid) {
              const targetUid = catchEvolution.targetUid;
              const toId = catchEvolution.toSpeciesId;
              updateSave((prev) => {
                const idx = prev.party.findIndex((m) => m.uid === targetUid);
                if (idx === -1) return prev;
                const evolved = confirmMonsterEvolution(prev.party[idx], toId);
                if (!evolved) return prev;
                showToast(`${evolved.evolvedFrom.name} evolved into ${evolved.evolvedTo.name}!`);
                return {
                  ...prev,
                  party: prev.party.map((m, i) => (i === idx ? evolved.updated : m)),
                  caughtSpecies: Array.from(new Set([...prev.caughtSpecies, evolved.evolvedTo.id])),
                  seenSpecies: Array.from(new Set([...prev.seenSpecies, evolved.evolvedTo.id])),
                };
              }, true);
            }
            setCatchEvolution(null);
          }}
        />
      )}
    </div>
  );
}
