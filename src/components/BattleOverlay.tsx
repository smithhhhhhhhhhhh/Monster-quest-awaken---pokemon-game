import { Backpack, Cloud, Crown, Flame, Footprints, Heart, RefreshCw, Sparkles, Swords, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  applyMegaTransformation,
  BattleWeather,
  getAbilityDefenseMultiplier,
  getAbilityOffenseMultiplier,
  getAutoWeatherFromAbility,
  getAvailableMegaForms,
  getGMaxSpriteUrl,
  getHeldItemBattleEffect,
  getMegaSpriteUrl,
  getWeatherDamageModifier,
  GIGANTAMAX_FORMS,
  GigantamaxFormDef,
  LEGENDARY_BOSS_BY_ID,
  MAX_MOVES_BY_ELEMENT,
  MegaFormDef,
  selectSmartEnemyMove,
  selectSmartEnemySwitch,
  WEATHER_META,
  Z_MOVES_BY_ELEMENT,
} from '../data/battleSystems';
import { ELEMENT_META, getTypeEffectiveness } from '../data/elements';
import {
  applyHealingItemToMonster,
  canUseItemOnMonster,
  formatRewardDrops,
  isRareCandyItem,
  ITEMS,
  RewardDrop,
  rollPostEncounterRewards,
} from '../data/items';
import {
  applyExpAndLevelUp,
  calculateBattleExpGain,
  confirmMonsterEvolution,
  SPECIES_BY_ID,
} from '../data/monsters';
import { CameraMode, getMoveAnimConfig } from '../data/moveAnimationRegistry';
import { MOVES } from '../data/moves';
import { preloadPokemonSprites } from '../data/pokemonSprites';
import { ArenaAttackFXPayload } from '../three/World3DEngine';
import { ElementType, InventorySlot, MonsterInstance, TrainerDef } from '../types/game';
import { ActiveBattleFX, BattleAttackFX, StatusFXOverlay } from './BattleAttackFX';
import { BattleCinematicCutIn, BattleWeatherOverlay } from './BattleWeatherOverlay';
import { EvolutionEventData, EvolutionModal } from './EvolutionModal';
import { PokemonSprite } from './PokemonSprite';

interface BattleOverlayProps {
  kind: 'wild' | 'trainer';
  trainer?: TrainerDef;
  party: MonsterInstance[];
  enemyParty: MonsterInstance[];
  inventory: InventorySlot[];
  canRun: boolean;
  doubleBattle?: boolean;
  bossId?: string;
  expShareEnabled: boolean;
  timeOfDay: 'Day' | 'Night';
  reduceBattleEffects?: boolean;
  onToggleExpShare?: () => void;
  onActiveMonstersChange: (playerMon: MonsterInstance, enemyMon: MonsterInstance) => void;
  onTrigger3DAttack: (fx: ArenaAttackFXPayload) => void;
  onTrigger3DStatus: (side: 'player' | 'enemy', colorHex?: string) => void;
  onStatsIncrement?: (patch: { mega?: number; zmove?: number; dynamax?: number }) => void;
  onAttemptCatchWild: (
    weakenedEnemy: MonsterInstance,
    updatedParty: MonsterInstance[],
    updatedInventory: InventorySlot[]
  ) => void;
  onFinish: (result: {
    outcome: 'win' | 'lose' | 'flee';
    updatedParty: MonsterInstance[];
    updatedInventory: InventorySlot[];
    seenSpeciesIds: number[];
    goldEarned: number;
    rewardDrops?: RewardDrop[];
    bossDefeatedId?: string;
    trainerXpEarned?: number;
  }) => void;
}

type BattleMenuTab = 'root' | 'fight' | 'bag' | 'switch';
type PokeAnimState =
  | 'idle'
  | 'prep'
  | 'lunge'
  | 'dash'
  | 'wheel'
  | 'jump-slam'
  | 'dive'
  | 'bite-lunge'
  | 'slash-sweep'
  | 'dig'
  | 'hit'
  | 'psi-lift'
  | 'electric-jolt'
  | 'burn-recoil'
  | 'freeze-shiver'
  | 'heavy-crater'
  | 'faint'
  | 'victory'
  | 'sendout';

const HEAVY_MOVES = new Set([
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

function getPokeAnimClass(anim: PokeAnimState, side: 'player' | 'enemy'): string {
  switch (anim) {
    case 'prep':
      return 'animate-poke-prep';
    case 'lunge':
      return side === 'player' ? 'animate-poke-lunge-player' : 'animate-poke-lunge-enemy';
    case 'dash':
      return side === 'player' ? 'animate-poke-dash-player' : 'animate-poke-dash-enemy';
    case 'wheel':
      return side === 'player' ? 'animate-poke-wheel-player' : 'animate-poke-wheel-enemy';
    case 'jump-slam':
      return side === 'player' ? 'animate-poke-jump-slam-player' : 'animate-poke-jump-slam-enemy';
    case 'dive':
      return side === 'player' ? 'animate-poke-dive-player' : 'animate-poke-dive-enemy';
    case 'bite-lunge':
      return side === 'player' ? 'animate-poke-bite-lunge-player' : 'animate-poke-bite-lunge-enemy';
    case 'slash-sweep':
      return side === 'player' ? 'animate-poke-slash-sweep-player' : 'animate-poke-slash-sweep-enemy';
    case 'dig':
      return 'animate-poke-dig';
    case 'hit':
      return side === 'player' ? 'animate-poke-hit-player' : 'animate-poke-hit-enemy';
    case 'psi-lift':
      return 'animate-poke-psi-lift';
    case 'electric-jolt':
      return 'animate-poke-jolt-electric';
    case 'burn-recoil':
      return 'animate-poke-burn-recoil';
    case 'freeze-shiver':
      return 'animate-poke-freeze-shiver';
    case 'heavy-crater':
      return side === 'player' ? 'animate-poke-heavy-crater-player' : 'animate-poke-heavy-crater-enemy';
    case 'faint':
      return 'animate-poke-faint';
    case 'victory':
      return 'animate-poke-victory';
    case 'sendout':
      return 'animate-emu-sendout';
    default:
      return 'animate-poke-idle';
  }
}

export function BattleOverlay({
  kind,
  trainer,
  party: initialParty,
  enemyParty: initialEnemies,
  inventory: initialInventory,
  canRun,
  doubleBattle = false,
  bossId,
  expShareEnabled,
  timeOfDay,
  reduceBattleEffects = false,
  onToggleExpShare,
  onActiveMonstersChange,
  onTrigger3DAttack,
  onTrigger3DStatus,
  onStatsIncrement,
  onAttemptCatchWild,
  onFinish,
}: BattleOverlayProps) {
  const bossDef = bossId ? LEGENDARY_BOSS_BY_ID[bossId] : undefined;
  const isDouble = Boolean(doubleBattle || trainer?.doubleBattle);

  const [party, setParty] = useState<MonsterInstance[]>(() => initialParty.map((m) => ({ ...m })));
  const [enemies, setEnemies] = useState<MonsterInstance[]>(() =>
    initialEnemies.map((m, i) => {
      if (bossDef && i === 0) {
        const boostedHp = Math.round(m.maxHp * bossDef.bossHpMultiplier);
        return { ...m, maxHp: boostedHp, currentHp: boostedHp, stats: { ...m.stats, hp: boostedHp } };
      }
      return { ...m };
    })
  );
  const [inventory, setInventory] = useState<InventorySlot[]>(() => initialInventory.map((s) => ({ ...s })));

  const firstAliveIdx = Math.max(0, initialParty.findIndex((m) => m.currentHp > 0));
  const [activeIdx, setActiveIdx] = useState(firstAliveIdx);
  const [bagTargetIdx, setBagTargetIdx] = useState(firstAliveIdx);
  const [enemyIdx, setEnemyIdx] = useState(0);

  // Advanced battle systems state (temporary per battle)
  const [weather, setWeather] = useState<BattleWeather>(() => {
    if (bossDef) return bossDef.weatherOnStart;
    const pSp = SPECIES_BY_ID[initialParty[firstAliveIdx]?.speciesId ?? 1];
    const eSp = SPECIES_BY_ID[initialEnemies[0]?.speciesId ?? 1];
    return getAutoWeatherFromAbility(pSp?.ability.name ?? '') ?? getAutoWeatherFromAbility(eSp?.ability.name ?? '') ?? 'clear';
  });
  const [megaForm, setMegaForm] = useState<MegaFormDef | null>(null);
  const [megaUsed, setMegaUsed] = useState(false);
  const [megaPickerOpen, setMegaPickerOpen] = useState(false);
  const [zMoveUsed, setZMoveUsed] = useState(false);
  const [zMoveArmed, setZMoveArmed] = useState(false);
  const [dynamaxTurns, setDynamaxTurns] = useState(0);
  const [dynamaxUsed, setDynamaxUsed] = useState(false);
  const [activeGMax, setActiveGMax] = useState<GigantamaxFormDef | null>(null);
  const [bossPhase, setBossPhase] = useState<1 | 2 | 3>(1);
  const [cutInEvent, setCutInEvent] = useState<null | {
    kind: 'mega' | 'zmove' | 'dynamax' | 'boss_phase';
    title: string;
    subtitle: string;
    color: string;
    accent?: string;
  }>(null);
  const focusSashUsedRef = useRef<Set<string>>(new Set());
  const enemySwitchCooldownRef = useRef(0);
  const baseStatsSnapshotRef = useRef<Record<string, MonsterInstance['stats']>>({});
  const preDynamaxHpRef = useRef<{ maxHp: number; currentHp: number } | null>(null);

  const [tab, setTab] = useState<BattleMenuTab>('root');
  const [busy, setBusy] = useState(false);
  const [battleLog, setBattleLog] = useState<string>(() =>
    bossDef
      ? `${bossDef.name} (${bossDef.title}) awaits! ${bossDef.introLine}`
      : trainer
      ? `${trainer.title} ${trainer.name} challenges you! "${trainer.introLine}"`
      : `A wild ${SPECIES_BY_ID[initialEnemies[0].speciesId].name} appeared!`
  );
  const [seenIds, setSeenIds] = useState<number[]>(() => initialEnemies.map((e) => e.speciesId));
  const [playerAtkMult, setPlayerAtkMult] = useState(1);
  const [enemyAtkMult, setEnemyAtkMult] = useState(1);
  const [evolutionEvent, setEvolutionEvent] = useState<EvolutionEventData | null>(null);
  const evolutionResolveRef = useRef<((didEvolve: boolean) => void) | null>(null);

  const [playerAnim, setPlayerAnim] = useState<PokeAnimState>('idle');
  const [enemyAnim, setEnemyAnim] = useState<PokeAnimState>('idle');
  const [activeFx, setActiveFx] = useState<ActiveBattleFX | null>(null);
  const [stageShake, setStageShake] = useState<'none' | 'light' | 'heavy'>('none');
  const [cameraState, setCameraState] = useState<{ mode: CameraMode; side: 'player' | 'enemy' }>({
    mode: 'none',
    side: 'player',
  });
  const [critFlash, setCritFlash] = useState(false);
  const [impactBanner, setImpactBanner] = useState<{
    id: number;
    label: string;
    tone: 'crit' | 'super' | 'both';
    color?: string;
  } | null>(null);

  const [enemyCallout, setEnemyCallout] = useState<{
    id: number;
    text: string;
    tone: 'dmg' | 'super' | 'crit' | 'heal' | 'miss';
  } | null>(null);
  const [playerCallout, setPlayerCallout] = useState<{
    id: number;
    text: string;
    tone: 'dmg' | 'super' | 'crit' | 'heal' | 'miss';
  } | null>(null);
  const [hitFlashSide, setHitFlashSide] = useState<'player' | 'enemy' | null>(null);
  const [ballFlashSide, setBallFlashSide] = useState<'player' | 'enemy' | 'both' | null>('both');

  const triggerSendout = useCallback((side: 'player' | 'enemy' | 'both') => {
    setBallFlashSide(side);
    if (side === 'player' || side === 'both') setPlayerAnim('sendout');
    if (side === 'enemy' || side === 'both') setEnemyAnim('sendout');
    window.setTimeout(() => {
      setBallFlashSide((prev) => (prev === side ? null : prev));
      if (side === 'player' || side === 'both') {
        setPlayerAnim((prev) => (prev === 'sendout' ? 'idle' : prev));
      }
      if (side === 'enemy' || side === 'both') {
        setEnemyAnim((prev) => (prev === 'sendout' ? 'idle' : prev));
      }
    }, 480);
  }, []);

  const showCallout = useCallback(
    (side: 'player' | 'enemy', text: string, tone: 'dmg' | 'super' | 'crit' | 'heal' | 'miss') => {
      const entry = { id: Date.now() + Math.random(), text, tone };
      if (side === 'enemy') setEnemyCallout(entry);
      else setPlayerCallout(entry);
      if (tone !== 'heal' && tone !== 'miss') {
        setHitFlashSide(side);
        window.setTimeout(() => setHitFlashSide((prev) => (prev === side ? null : prev)), 360);
      }
    },
    []
  );

  const playerMon = party[activeIdx];
  const enemyMon = enemies[enemyIdx];
  const playerSp = SPECIES_BY_ID[playerMon.speciesId];
  const enemySp = SPECIES_BY_ID[enemyMon.speciesId];

  useEffect(() => {
    onActiveMonstersChange(playerMon, enemyMon);
  }, [playerMon, enemyMon, onActiveMonstersChange]);

  useEffect(() => {
    preloadPokemonSprites([
      ...party.map((m) => m.speciesId),
      ...enemies.map((e) => e.speciesId),
    ]);
  }, [party, enemies]);

  useEffect(() => {
    soundEngine.playMusic(trainer?.isChampion || trainer?.isElite ? 'champion' : 'battle');
    soundEngine.playCry(enemySp.id, enemySp.element);
    triggerSendout('both');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wait = (ms: number) => new Promise((res) => setTimeout(res, ms));

  const promptEvolutionModal = (ev: EvolutionEventData) =>
    new Promise<boolean>((resolve) => {
      evolutionResolveRef.current = resolve;
      setEvolutionEvent(ev);
    });

  const showCutIn = useCallback(
    async (ev: NonNullable<typeof cutInEvent>, durationMs = 1280) => {
      setCutInEvent(ev);
      await new Promise((r) => setTimeout(r, durationMs));
      setCutInEvent(null);
    },
    []
  );

  // Restore temporary Mega / Dynamax HP & base stats before committing party out of battle
  const revertTempBattleForms = useCallback((currParty: MonsterInstance[]): MonsterInstance[] => {
    return currParty.map((m) => {
      const snap = baseStatsSnapshotRef.current[m.uid];
      if (!snap) return m;
      const ratio = m.currentHp / Math.max(1, m.maxHp);
      const restoredMaxHp = snap.hp;
      const restoredCurrHp = m.currentHp > 0 ? Math.max(1, Math.min(restoredMaxHp, Math.round(restoredMaxHp * ratio))) : 0;
      return {
        ...m,
        maxHp: restoredMaxHp,
        currentHp: restoredCurrHp,
        stats: { ...snap },
      };
    });
  }, []);

  const finishBattle = useCallback(
    (payload: Parameters<typeof onFinish>[0]) => {
      const cleanParty = revertTempBattleForms(payload.updatedParty);
      onFinish({
        ...payload,
        updatedParty: cleanParty,
      });
    },
    [onFinish, revertTempBattleForms]
  );

  const executeSingleAttack = (
    attacker: MonsterInstance,
    defender: MonsterInstance,
    moveId: string,
    atkMult: number,
    defenderProtected = false,
    options?: {
      isZMove?: boolean;
      isMaxMove?: boolean;
      overrideName?: string;
      overridePower?: number;
      overrideElement?: ElementType;
      attackerMega?: MegaFormDef | null;
      defenderMega?: MegaFormDef | null;
    }
  ): {
    moveId: string;
    moveName: string;
    atkName: string;
    updatedDefender: MonsterInstance;
    newAtkMult: number;
    updatedAttacker: MonsterInstance;
    log: string;
    superEffective: boolean;
    element: ElementType;
    category: 'Physical' | 'Special' | 'Status';
    effectiveness: number;
    critical: boolean;
    missed: boolean;
    isHeal: boolean;
    isBoost: boolean;
    activatedProtect: boolean;
    damage: number;
    healAmount: number;
    recoil: number;
    drainHeal: number;
  } => {
    const move = MOVES[moveId] || MOVES.tackle;
    const atkSp = SPECIES_BY_ID[attacker.speciesId];
    const defSp = SPECIES_BY_ID[defender.speciesId];
    const isSpecialBurst = Boolean(options?.isZMove || options?.isMaxMove);
    const effElement: ElementType = options?.overrideElement ?? move.element;
    const effPower = options?.overridePower ?? move.power;
    const effName = options?.overrideName ?? move.name;

    const baseOut = {
      moveId: move.id,
      moveName: effName,
      atkName: options?.attackerMega ? options.attackerMega.name : atkSp.name,
      element: effElement,
      category: move.category === 'Status' && isSpecialBurst ? ('Special' as const) : move.category,
      effectiveness: 1,
      critical: false,
      missed: false,
      isHeal: false,
      isBoost: false,
      activatedProtect: false,
      damage: 0,
      healAmount: 0,
      recoil: 0,
      drainHeal: 0,
    };

    if (attacker.currentHp <= 0 || defender.currentHp <= 0) {
      return {
        ...baseOut,
        missed: true,
        updatedDefender: defender,
        newAtkMult: atkMult,
        updatedAttacker: attacker,
        log: 'Battle is over!',
        superEffective: false,
      };
    }

    if (attacker.status === 'Sleep') {
      if (Math.random() < 0.38) {
        attacker = { ...attacker, status: 'None' };
      } else {
        return {
          ...baseOut,
          missed: true,
          updatedDefender: defender,
          newAtkMult: atkMult,
          updatedAttacker: attacker,
          log: `${atkSp.name} is fast asleep!`,
          superEffective: false,
        };
      }
    }

    if (attacker.status === 'Freeze') {
      if (Math.random() < 0.35) {
        attacker = { ...attacker, status: 'None' };
      } else {
        return {
          ...baseOut,
          missed: true,
          updatedDefender: defender,
          newAtkMult: atkMult,
          updatedAttacker: attacker,
          log: `${atkSp.name} is frozen solid!`,
          superEffective: false,
        };
      }
    }

    if (attacker.status === 'Paralyze' && Math.random() < 0.25) {
      return {
        ...baseOut,
        missed: true,
        updatedDefender: defender,
        newAtkMult: atkMult,
        updatedAttacker: attacker,
        log: `${atkSp.name} is paralyzed and couldn't move!`,
        superEffective: false,
      };
    }

    if (move.isProtect) {
      return {
        ...baseOut,
        isBoost: true,
        activatedProtect: true,
        updatedDefender: defender,
        newAtkMult: atkMult,
        updatedAttacker: attacker,
        log: `${atkSp.name} used ${move.name} and raised a protective shield!`,
        superEffective: false,
      };
    }

    if (defenderProtected && move.category !== 'Status') {
      return {
        ...baseOut,
        missed: true,
        updatedDefender: defender,
        newAtkMult: atkMult,
        updatedAttacker: attacker,
        log: `${defSp.name} protected itself from ${move.name}!`,
        superEffective: false,
      };
    }

    if (!isSpecialBurst && Math.random() * 100 >= move.accuracy) {
      return {
        ...baseOut,
        missed: true,
        updatedDefender: defender,
        newAtkMult: atkMult,
        updatedAttacker: attacker,
        log: `${baseOut.atkName}'s ${effName} missed!`,
        superEffective: false,
      };
    }

    if (!isSpecialBurst && move.category === 'Status') {
      if (move.healFraction) {
        const heal = Math.max(1, Math.round(attacker.maxHp * move.healFraction));
        const healedHp = Math.min(attacker.maxHp, attacker.currentHp + heal);
        return {
          ...baseOut,
          isHeal: true,
          healAmount: heal,
          updatedDefender: defender,
          newAtkMult: atkMult,
          updatedAttacker: { ...attacker, currentHp: healedHp },
          log: `${atkSp.name} used ${move.name} and restored ${heal} HP!`,
          superEffective: false,
        };
      }
      if (move.atkBoost) {
        return {
          ...baseOut,
          isBoost: true,
          updatedDefender: defender,
          newAtkMult: Math.min(2.2, atkMult * move.atkBoost),
          updatedAttacker: attacker,
          log: `${atkSp.name} used ${move.name}! Attack power rose!`,
          superEffective: false,
        };
      }
      if (move.statusEffect && defender.status === 'None') {
        return {
          ...baseOut,
          updatedDefender: { ...defender, status: move.statusEffect },
          newAtkMult: atkMult,
          updatedAttacker: attacker,
          log: `${atkSp.name} used ${move.name}! ${defSp.name} was afflicted with ${move.statusEffect}!`,
          superEffective: false,
        };
      }
      return {
        ...baseOut,
        missed: true,
        updatedDefender: defender,
        newAtkMult: atkMult,
        updatedAttacker: attacker,
        log: `${atkSp.name} used ${move.name}, but it had no effect!`,
        superEffective: false,
      };
    }

    const atkType1 = options?.attackerMega?.primaryType ?? atkSp.element;
    const atkType2 = options?.attackerMega ? options.attackerMega.secondaryType : atkSp.secondaryElement;
    const defType1 = options?.defenderMega?.primaryType ?? defSp.element;
    const defType2 = options?.defenderMega ? options.defenderMega.secondaryType : defSp.secondaryElement;
    const atkAbility = options?.attackerMega?.abilityName ?? atkSp.ability.name;
    const defAbility = options?.defenderMega?.abilityName ?? defSp.ability.name;

    const eff = getTypeEffectiveness(effElement, defType1, defType2);
    const abilDef = getAbilityDefenseMultiplier(defAbility, { ...move, element: effElement }, defender);
    if (eff === 0 || abilDef.immune) {
      return {
        ...baseOut,
        effectiveness: 0,
        missed: true,
        updatedDefender: defender,
        newAtkMult: atkMult,
        updatedAttacker: attacker,
        log: abilDef.immune
          ? `${defSp.name}'s ${abilDef.label} absorbed ${effName}!`
          : `${baseOut.atkName} used ${effName}... It doesn't affect ${defSp.name}!`,
        superEffective: false,
      };
    }

    const usePhysical = (move.category === 'Status' ? 'Special' : move.category) === 'Physical';
    const offStat = usePhysical ? attacker.stats.atk : attacker.stats.spAtk;
    const burnPenalty = attacker.status === 'Burn' && usePhysical ? 0.7 : 1;
    const defStat = Math.max(
      10,
      usePhysical ? defender.stats.def : defender.stats.spDef ?? defender.stats.def
    );
    const isStab = atkType1 === effElement || atkType2 === effElement;
    const stab = isStab ? 1.5 : 1;
    const critChance = 0.0625 + (move.critBonus ?? 0) + (options?.isZMove ? 0.12 : 0);
    const isCrit = Math.random() < critChance;
    const crit = isCrit ? 1.5 : 1;
    const rand = 0.85 + Math.random() * 0.15;

    const weatherMult = getWeatherDamageModifier(weather, effElement, move.id);
    const abilOff = getAbilityOffenseMultiplier(atkAbility, { ...move, element: effElement }, attacker, isStab);
    const heldOff = getHeldItemBattleEffect(attacker.heldItemId, { ...move, element: effElement }, eff);

    const baseDmg = (((2 * attacker.level) / 5 + 2) * effPower * (offStat / defStat)) / 36 + 2;
    let rawDmg = Math.max(
      1,
      Math.floor(
        baseDmg *
          stab *
          eff *
          crit *
          rand *
          atkMult *
          burnPenalty *
          weatherMult *
          abilOff.mult *
          abilDef.mult *
          heldOff.dmgMult
      )
    );

    // Focus Sash saves defender once from full HP!
    let sashSaved = false;
    if (
      defender.heldItemId === 'focus_sash' &&
      defender.currentHp >= defender.maxHp &&
      rawDmg >= defender.currentHp &&
      !focusSashUsedRef.current.has(defender.uid)
    ) {
      rawDmg = Math.max(1, defender.currentHp - 1);
      focusSashUsedRef.current.add(defender.uid);
      sashSaved = true;
    }

    const actualDamage = Math.min(defender.currentHp, rawDmg);

    const moveRecoil = Math.floor(actualDamage * (move.recoil ?? 0));
    const lifeOrbRecoil = heldOff.extraRecoilFraction > 0 ? Math.max(1, Math.floor(attacker.maxHp * heldOff.extraRecoilFraction)) : 0;
    const rockyHelmetDmg =
      usePhysical && defender.heldItemId === 'rocky_helmet' ? Math.max(1, Math.floor(attacker.maxHp * 0.12)) : 0;
    const totalRecoil = Math.min(attacker.currentHp, moveRecoil + lifeOrbRecoil + rockyHelmetDmg);

    const drainFraction = (move.drain ?? 0) + heldOff.extraDrainFraction;
    const drainHeal = Math.min(attacker.maxHp - attacker.currentHp, Math.floor(actualDamage * drainFraction));

    let nextAtk = attacker;
    if (totalRecoil > 0 || drainHeal > 0) {
      const nextAtkHp = Math.max(0, Math.min(attacker.maxHp, attacker.currentHp - totalRecoil + drainHeal));
      nextAtk = { ...attacker, currentHp: nextAtkHp };
    }

    let nextDef = { ...defender, currentHp: Math.max(0, defender.currentHp - actualDamage) };
    let statusNote = '';
    if (nextDef.currentHp > 0 && move.statusEffect && move.statusChance && nextDef.status === 'None') {
      if (Math.random() < move.statusChance) {
        nextDef = { ...nextDef, status: move.statusEffect };
        statusNote = ` (${defSp.name} got ${move.statusEffect}!)`;
      }
    }

    const effNote = eff >= 1.5 ? " It's super effective!" : eff <= 0.6 ? " It's not very effective..." : '';
    const critNote = isCrit ? ' A critical hit!' : '';
    const extraTags: string[] = [];
    if (weatherMult > 1.05) extraTags.push(`${WEATHER_META[weather].label} boost!`);
    if (abilOff.label) extraTags.push(abilOff.label);
    if (abilDef.label) extraTags.push(abilDef.label);
    if (heldOff.label) extraTags.push(`${heldOff.label}!`);
    if (sashSaved) extraTags.push('Focus Sash held on!');
    if (rockyHelmetDmg > 0) extraTags.push(`Rocky Helmet -${rockyHelmetDmg}!`);
    const recoilNote = totalRecoil > 0 ? ` ${baseOut.atkName} took ${totalRecoil} recoil!` : '';
    const drainNote = drainHeal > 0 ? ` ${baseOut.atkName} recovered ${drainHeal} HP!` : '';
    const tagStr = extraTags.length > 0 ? ` [${extraTags.join(' · ')}]` : '';

    return {
      ...baseOut,
      effectiveness: eff,
      critical: isCrit,
      damage: actualDamage,
      recoil: totalRecoil,
      drainHeal,
      updatedDefender: nextDef,
      newAtkMult: atkMult,
      updatedAttacker: nextAtk,
      log: `${baseOut.atkName} used ${effName}! (-${actualDamage} HP)${critNote}${effNote}${tagStr}${recoilNote}${drainNote}${statusNote}`,
      superEffective: eff >= 1.5,
    };
  };

  /**
   * 8-Stage Authentic Attack Choreography Pipeline:
   * 1. Preparation -> 2. Attacker Movement -> 3/4. Projectile & FX -> 5/6. Impact & Hit Reaction -> 7. Smooth HP Drain -> 8. Reset
   */
  const triggerAndAwaitFX = async (
    attackerSide: 'player' | 'enemy',
    res: ReturnType<typeof executeSingleAttack>
  ) => {
    const defenderSide: 'player' | 'enemy' = attackerSide === 'player' ? 'enemy' : 'player';
    const setAttackerAnim = attackerSide === 'player' ? setPlayerAnim : setEnemyAnim;
    const setDefenderAnim = defenderSide === 'player' ? setPlayerAnim : setEnemyAnim;

    // Stage 1: Preparation
    setBattleLog(`${res.atkName} used ${res.moveName}!`);
    setAttackerAnim('prep');
    soundEngine.playAttackSfx(res.element, res.category, res.moveId);
    await wait(160);

    // Stage 2: Attacker Movement & Smooth Cinematic Camera Framing
    const animCfg = getMoveAnimConfig(res.moveId, res.element, res.category);
    if (!reduceBattleEffects && animCfg.cameraMode && animCfg.cameraMode !== 'none' && !res.isHeal && !res.isBoost && !res.activatedProtect) {
      setCameraState({ mode: animCfg.cameraMode, side: attackerSide });
    }
    if (res.isHeal || res.isBoost || res.activatedProtect) {
      setAttackerAnim('prep');
    } else if (animCfg.isUnderground || animCfg.attackerMotion === 'dig') {
      setAttackerAnim('dig');
    } else if (animCfg.attackerMotion === 'spin' || res.moveId === 'flame_wheel' || res.moveId === 'volt_tackle' || res.moveId === 'volt_dash' || res.moveId === 'flame_fang') {
      setAttackerAnim('wheel');
    } else if (animCfg.attackerMotion === 'dive') {
      setAttackerAnim('dive');
    } else if (animCfg.attackerMotion === 'jump_slam') {
      setAttackerAnim('jump-slam');
    } else if (animCfg.attackerMotion === 'bite_lunge') {
      setAttackerAnim('bite-lunge');
    } else if (animCfg.attackerMotion === 'slash_sweep') {
      setAttackerAnim('slash-sweep');
    } else if (animCfg.attackerMotion === 'dash') {
      setAttackerAnim('dash');
    } else if (animCfg.attackerMotion === 'charge' || res.category === 'Physical') {
      setAttackerAnim('lunge');
    }

    // Stages 3-4: Projectile / Elemental Effect + 3D Camera & Lights
    setActiveFx({
      id: Date.now() + Math.random(),
      moveId: res.moveId,
      element: res.element,
      category: res.category,
      attackerSide,
      effectiveness: res.effectiveness,
      isHeal: res.isHeal,
      isBoost: res.isBoost,
      isProtect: res.activatedProtect,
      missed: res.missed,
      critical: res.critical,
      recoil: res.recoil,
      drainHeal: res.drainHeal,
      statusInflicted: res.updatedDefender.status !== 'None' ? res.updatedDefender.status : undefined,
    });
    onTrigger3DAttack({
      attackerSide,
      moveId: res.moveId,
      element: res.element,
      category: res.category,
      isHeal: res.isHeal,
      isBoost: res.isBoost,
      effectiveness: res.effectiveness,
      critical: res.critical,
      missed: res.missed,
    });

    // Wait for the move's true charge + travel phases so GBA/DS/3DS sequences read cleanly
    const impactWaitMs = Math.max(220, animCfg.chargeMs + animCfg.travelMs);
    await wait(impactWaitMs);

    // Stages 5-6: Collision, Impact Effects, Gated Shake, Crit Flash, Effectiveness Callouts
    if (res.activatedProtect) {
      soundEngine.playLevelUp();
      showCallout(attackerSide, 'SHIELDED!', 'heal');
    } else if (res.isHeal) {
      soundEngine.playHeal();
      showCallout(attackerSide, `+${res.healAmount} HP`, 'heal');
    } else if (res.isBoost) {
      soundEngine.playLevelUp();
      showCallout(attackerSide, 'STAT UP!', 'heal');
    } else if (res.missed) {
      soundEngine.playUiClick();
      showCallout(defenderSide, res.effectiveness === 0 ? 'NO EFFECT!' : 'MISSED!', 'miss');
    } else {
      const isSuperEff = res.effectiveness >= 1.5;
      const isNotVeryEff = res.effectiveness > 0 && res.effectiveness <= 0.6;
      const isCritHit = Boolean(res.critical);
      const isHeavy = Boolean(isCritHit || isSuperEff || animCfg.shake === 'heavy' || HEAVY_MOVES.has(res.moveId));
      const shouldShake = isHeavy || animCfg.shake === 'light';

      soundEngine.playHit(isSuperEff || isCritHit);
      if (shouldShake && !reduceBattleEffects) {
        setStageShake(isHeavy ? 'heavy' : 'light');
        window.setTimeout(() => setStageShake('none'), isHeavy ? 420 : 260);
      } else if (isHeavy && reduceBattleEffects) {
        setStageShake('light');
        window.setTimeout(() => setStageShake('none'), 220);
      }
      if (!reduceBattleEffects && (isCritHit || isSuperEff || animCfg.flashOnImpact)) {
        setCritFlash(true);
        window.setTimeout(() => setCritFlash(false), isCritHit || isSuperEff ? 360 : 220);
      }
      if (isCritHit || isSuperEff || isNotVeryEff) {
        const bannerId = Date.now() + Math.random();
        const label =
          isCritHit && isSuperEff
            ? 'CRITICAL · SUPER EFFECTIVE!'
            : isCritHit
            ? 'CRITICAL HIT!'
            : isSuperEff
            ? 'SUPER EFFECTIVE!'
            : 'NOT VERY EFFECTIVE...';
        setImpactBanner({
          id: bannerId,
          label,
          tone: isCritHit && isSuperEff ? 'both' : isCritHit ? 'crit' : isSuperEff ? 'super' : 'super',
          color: isNotVeryEff ? '#94A3B8' : ELEMENT_META[res.element]?.color,
        });
        window.setTimeout(
          () => setImpactBanner((prev) => (prev?.id === bannerId ? null : prev)),
          isNotVeryEff ? 560 : 720
        );
      }

      const hitAnim: PokeAnimState =
        animCfg.hitReaction === 'levitate_throw' ||
        res.moveId === 'psychic' ||
        res.moveId === 'future_sight' ||
        res.moveId === 'confusion' ||
        res.moveId === 'astral_ruin'
          ? 'psi-lift'
          : animCfg.hitReaction === 'electric_jolt'
          ? 'electric-jolt'
          : animCfg.hitReaction === 'freeze_shiver'
          ? 'freeze-shiver'
          : animCfg.hitReaction === 'burn_recoil'
          ? 'burn-recoil'
          : animCfg.hitReaction === 'heavy_crater'
          ? 'heavy-crater'
          : 'hit';
      setDefenderAnim(hitAnim);

      const tags: string[] = [`-${res.damage} HP`];
      if (isCritHit) tags.push('CRIT!');
      if (isSuperEff) tags.push('SUPER EFFECTIVE!');
      else if (isNotVeryEff) tags.push('RESIST');
      const tone = isCritHit ? 'crit' : isSuperEff ? 'super' : 'dmg';
      showCallout(defenderSide, tags.join(' · '), tone);

      if (res.drainHeal > 0) {
        window.setTimeout(() => {
          soundEngine.playHeal();
          showCallout(attackerSide, `+${res.drainHeal} HP`, 'heal');
        }, 160);
      } else if (res.recoil > 0) {
        window.setTimeout(() => {
          showCallout(attackerSide, `-${res.recoil} RECOIL`, 'dmg');
        }, 160);
      }

      // Brief dramatic hit-stop on critical hits
      if (isCritHit) {
        await wait(140);
      }
    }

    // Hold for the move's impact decay phase before returning cleanly to idle
    await wait(Math.max(220, animCfg.impactMs));

    // Stage 8: Clear FX & Return Camera/Sprites to Idle (Stage 7 HP drain happens right as state commits)
    setActiveFx(null);
    setCameraState({ mode: 'none', side: 'player' });
    setAttackerAnim('idle');
    setDefenderAnim('idle');
  };

  const handlePlayerFainted = async (
    nextParty: MonsterInstance[],
    currInv: InventorySlot[]
  ) => {
    const faintedMon = nextParty[activeIdx];
    const pName = SPECIES_BY_ID[faintedMon.speciesId].name;
    setPlayerAnim('faint');
    setBattleLog(`${pName} fainted!`);
    await wait(700);
    const nextAlive = nextParty.findIndex((m) => m.currentHp > 0);
    if (nextAlive === -1) {
      setBattleLog('All your Pokémon fainted! Hurrying back to safety...');
      await wait(1000);
      finishBattle({
        outcome: 'lose',
        updatedParty: nextParty,
        updatedInventory: currInv,
        seenSpeciesIds: seenIds,
        goldEarned: 0,
      });
    } else {
      setActiveIdx(nextAlive);
      setBagTargetIdx(nextAlive);
      setPlayerAtkMult(1);
      setMegaForm(null);
      setDynamaxTurns(0);
      setActiveGMax(null);
      triggerSendout('player');
      const nextSp = SPECIES_BY_ID[nextParty[nextAlive].speciesId];
      onTrigger3DStatus('player', ELEMENT_META[nextSp.element].color);
      soundEngine.playCry(nextSp.id, nextSp.element);
      setBattleLog(`Go, ${nextSp.name}!`);
    }
  };

  const runEnemyTurn = async (
    currentParty: MonsterInstance[],
    currentActiveIdx: number,
    currentEnemies: MonsterInstance[],
    currentEnemyIdx: number,
    currEnemyAtkMult: number,
    currInv: InventorySlot[],
    chosenMoveId?: string,
    playerProtected = false
  ): Promise<{
    nextParty: MonsterInstance[];
    nextEnemies: MonsterInstance[];
    enemyProtected: boolean;
    playerFainted: boolean;
    enemyFainted: boolean;
  }> => {
    let pMon = currentParty[currentActiveIdx];
    let eMon = currentEnemies[currentEnemyIdx];
    if (eMon.currentHp <= 0 || pMon.currentHp <= 0) {
      return {
        nextParty: currentParty,
        nextEnemies: currentEnemies,
        enemyProtected: false,
        playerFainted: pMon.currentHp <= 0,
        enemyFainted: eMon.currentHp <= 0,
      };
    }

    const aiLevel = bossDef
      ? 'boss'
      : trainer?.isChampion || trainer?.isElite || trainer?.isRegionChampion || trainer?.isRegionElite
      ? 'elite'
      : trainer?.isGymLeader || trainer?.isRegionGymLeader
      ? 'gym'
      : trainer
      ? 'trainer'
      : 'wild';

    // Tactical AI switching for Gym Leaders, Elite Four, Champions, Master Trainers & Battle Tower
    if (!chosenMoveId && enemySwitchCooldownRef.current <= 0) {
      const switchIdx = selectSmartEnemySwitch(eMon, currentEnemies, currentEnemyIdx, pMon, aiLevel);
      if (switchIdx !== null) {
        enemySwitchCooldownRef.current = 3;
        const incoming = currentEnemies[switchIdx];
        const inName = SPECIES_BY_ID[incoming.speciesId]?.name ?? 'Pokémon';
        const outName = SPECIES_BY_ID[eMon.speciesId]?.name ?? 'Pokémon';
        setBattleLog(`${trainer?.name ?? 'Opponent'} withdrew ${outName} and sent out ${inName}!`);
        setEnemyAnim('faint');
        await wait(320);
        setEnemyIdx(switchIdx);
        setEnemyAtkMult(1);
        setEnemyAnim('prep');
        setBallFlashSide('enemy');
        window.setTimeout(() => setBallFlashSide(null), 320);
        await wait(420);
        setEnemyAnim('idle');
        return {
          nextParty: currentParty,
          nextEnemies: currentEnemies,
          enemyProtected: false,
          playerFainted: false,
          enemyFainted: false,
        };
      }
    } else if (enemySwitchCooldownRef.current > 0) {
      enemySwitchCooldownRef.current -= 1;
    }

    const moveIdToUse =
      chosenMoveId ?? selectSmartEnemyMove(eMon, pMon, weather, aiLevel);
    const eRes = executeSingleAttack(eMon, pMon, moveIdToUse, currEnemyAtkMult, playerProtected, {
      defenderMega: megaForm,
    });

    await triggerAndAwaitFX('enemy', eRes);
    setBattleLog(eRes.log);

    pMon = eRes.updatedDefender;
    eMon = eRes.updatedAttacker;
    setEnemyAtkMult(eRes.newAtkMult);

    // Status DoT + Leftovers + Weather Chip Damage
    const applyEndTurnEffects = (mon: MonsterInstance, side: 'player' | 'enemy'): MonsterInstance => {
      let m = mon;
      if (m.currentHp <= 0) return m;
      const sp = SPECIES_BY_ID[m.speciesId];
      if (m.status === 'Burn' || m.status === 'Poison') {
        const dot = Math.max(1, Math.round(m.maxHp * 0.08));
        m = { ...m, currentHp: Math.max(0, m.currentHp - dot) };
        onTrigger3DStatus(side, m.status === 'Burn' ? '#F97316' : '#A855F7');
      }
      if (m.currentHp > 0 && weather === 'sand') {
        const immune = ['Rock', 'Ground', 'Steel'].includes(sp.element) || (sp.secondaryElement && ['Rock', 'Ground', 'Steel'].includes(sp.secondaryElement));
        if (!immune) m = { ...m, currentHp: Math.max(0, m.currentHp - Math.max(1, Math.round(m.maxHp * 0.05))) };
      } else if (m.currentHp > 0 && weather === 'hail') {
        const immune = sp.element === 'Ice' || sp.secondaryElement === 'Ice';
        if (!immune) m = { ...m, currentHp: Math.max(0, m.currentHp - Math.max(1, Math.round(m.maxHp * 0.05))) };
      }
      if (m.currentHp > 0 && m.heldItemId === 'leftovers' && m.currentHp < m.maxHp) {
        const heal = Math.max(1, Math.round(m.maxHp * 0.08));
        m = { ...m, currentHp: Math.min(m.maxHp, m.currentHp + heal) };
        showCallout(side, `+${heal} Leftovers`, 'heal');
      }
      return m;
    };

    pMon = applyEndTurnEffects(pMon, 'player');
    eMon = applyEndTurnEffects(eMon, 'enemy');

    // Dynamax 3-turn countdown
    if (dynamaxTurns > 0) {
      const nextTurns = dynamaxTurns - 1;
      setDynamaxTurns(nextTurns);
      if (nextTurns === 0 && preDynamaxHpRef.current) {
        const ratio = pMon.currentHp / Math.max(1, pMon.maxHp);
        const oldMax = preDynamaxHpRef.current.maxHp;
        pMon = {
          ...pMon,
          maxHp: oldMax,
          currentHp: pMon.currentHp > 0 ? Math.max(1, Math.min(oldMax, Math.round(oldMax * ratio))) : 0,
        };
        preDynamaxHpRef.current = null;
        setActiveGMax(null);
      }
    }

    const nextParty = currentParty.map((m, i) => (i === currentActiveIdx ? pMon : m));
    const nextEnemies = currentEnemies.map((m, i) => (i === currentEnemyIdx ? eMon : m));
    setParty(nextParty);
    setEnemies(nextEnemies);

    // Stage 7: Smooth HP bar drain pause
    await wait(540);

    if (eMon.currentHp <= 0) {
      await handleEnemyDefeated(nextParty, nextEnemies, currInv);
      return {
        nextParty,
        nextEnemies,
        enemyProtected: eRes.activatedProtect,
        playerFainted: pMon.currentHp <= 0,
        enemyFainted: true,
      };
    }

    if (pMon.currentHp <= 0) {
      await handlePlayerFainted(nextParty, currInv);
      return {
        nextParty,
        nextEnemies,
        enemyProtected: eRes.activatedProtect,
        playerFainted: true,
        enemyFainted: false,
      };
    }

    return {
      nextParty,
      nextEnemies,
      enemyProtected: eRes.activatedProtect,
      playerFainted: false,
      enemyFainted: false,
    };
  };

  const handleEnemyDefeated = async (
    nextParty: MonsterInstance[],
    nextEnemies: MonsterInstance[],
    currInv: InventorySlot[]
  ) => {
    const defeated = nextEnemies[enemyIdx];
    const defSp = SPECIES_BY_ID[defeated.speciesId];
    const isTrainer = kind === 'trainer';
    const activeMon = nextParty[activeIdx];
    const activeExp = calculateBattleExpGain(defeated, isTrainer, activeMon.level);

    setEnemyAnim('faint');
    soundEngine.playCry(defSp.id, defSp.element);

    const shareSummary: string[] = [];
    const levelUps: string[] = [];
    const pendingEvos: Array<{
      partyIdx: number;
      uid: string;
      fromSpeciesId: number;
      toSpeciesId: number;
      isShiny?: boolean;
      learnedMoves: string[];
      reason: string;
    }> = [];

    let partyAfterExp = nextParty.map((m, i) => {
      if (m.currentHp <= 0) return m;
      const gain =
        i === activeIdx
          ? activeExp
          : expShareEnabled
          ? Math.max(10, Math.round(calculateBattleExpGain(defeated, isTrainer, m.level) * 0.5))
          : 0;
      if (gain <= 0) return m;

      const spName = SPECIES_BY_ID[m.speciesId].name;
      if (i !== activeIdx) shareSummary.push(`${spName} +${gain}`);

      const res = applyExpAndLevelUp(m, gain, { timeOfDay });
      if (res.leveledUp) {
        levelUps.push(
          `${spName} Lv.${res.newLevel}${res.learnedMoves.length ? ` (+${res.learnedMoves.join(', ')})` : ''}`
        );
      }
      if (res.pendingEvolution) {
        pendingEvos.push({
          partyIdx: i,
          uid: res.updated.uid,
          fromSpeciesId: res.pendingEvolution.fromSpeciesId,
          toSpeciesId: res.pendingEvolution.toSpeciesId,
          isShiny: res.updated.isShiny,
          learnedMoves: res.learnedMoves,
          reason: res.pendingEvolution.reason,
        });
      }
      return res.updated;
    });

    setBattleLog(
      `${defSp.name} fainted! ${SPECIES_BY_ID[activeMon.speciesId].name} gained ${activeExp} EXP!${
        shareSummary.length > 0 ? ` (EXP Share: ${shareSummary.join(', ')})` : ''
      }`
    );
    await wait(750);

    setParty(partyAfterExp);

    if (levelUps.length > 0) {
      soundEngine.playLevelUp();
      setPlayerAnim('victory');
      setBattleLog(`Level Up! ${levelUps.join(' · ')}!`);
      await wait(950);
      setPlayerAnim('idle');
    }

    for (const evo of pendingEvos) {
      const confirmed = await promptEvolutionModal({
        targetUid: evo.uid,
        fromSpeciesId: evo.fromSpeciesId,
        toSpeciesId: evo.toSpeciesId,
        isShiny: evo.isShiny,
        learnedMoves: evo.learnedMoves,
        reason: evo.reason,
        requireConfirm: true,
      });
      if (confirmed) {
        const evolved = confirmMonsterEvolution(partyAfterExp[evo.partyIdx], evo.toSpeciesId);
        if (evolved) {
          partyAfterExp = partyAfterExp.map((m, idx) =>
            idx === evo.partyIdx ? evolved.updated : m
          );
          setParty(partyAfterExp);
          setSeenIds((prev) => Array.from(new Set([...prev, evolved.evolvedTo.id])));
          setBattleLog(`${evolved.evolvedFrom.name} evolved into ${evolved.evolvedTo.name}!`);
        }
      } else {
        setBattleLog(`${SPECIES_BY_ID[evo.fromSpeciesId].name} stayed in its current form.`);
      }
    }

    const nextEnemyIndex = nextEnemies.findIndex((e, i) => i > enemyIdx && e.currentHp > 0);
    if (nextEnemyIndex !== -1) {
      const nextEnemy = nextEnemies[nextEnemyIndex];
      const nextSp = SPECIES_BY_ID[nextEnemy.speciesId];
      setEnemyIdx(nextEnemyIndex);
      setEnemyAtkMult(1);
      triggerSendout('enemy');
      setSeenIds((prev) => Array.from(new Set([...prev, nextSp.id])));
      soundEngine.playCry(nextSp.id, nextSp.element);
      setBattleLog(`${trainer?.name ?? 'Trainer'} sent out ${nextSp.name} (Lv.${nextEnemy.level})!`);
      await wait(700);
    } else {
      const rewardGold = trainer ? trainer.rewardGold : Math.round(defeated.level * 18);
      const topRarity =
        nextEnemies.some((e) => SPECIES_BY_ID[e.speciesId]?.rarity === 'Legendary')
          ? 'Legendary'
          : nextEnemies.some((e) => SPECIES_BY_ID[e.speciesId]?.rarity === 'Epic')
          ? 'Epic'
          : nextEnemies.some((e) => SPECIES_BY_ID[e.speciesId]?.rarity === 'Rare')
          ? 'Rare'
          : 'Common';
      const maxLvl = Math.max(...nextEnemies.map((e) => e.level));
      const rewardDrops = rollPostEncounterRewards({
        source: trainer ? 'trainer_battle' : 'wild_battle',
        enemyLevel: maxLvl,
        rarity: topRarity,
        isGymOrBoss: Boolean(trainer?.isGymLeader || trainer?.isElite || trainer?.isChampion),
        isShiny: nextEnemies.some((e) => Boolean(e.isShiny)),
      });
      const dropsLabel = formatRewardDrops(rewardDrops);
      const trainerXpEarned = bossDef ? bossDef.rewardXp : trainer?.isChampion ? 500 : trainer?.isGymLeader ? 180 : trainer ? 85 : 32;
      setPlayerAnim('victory');
      setBattleLog(
        trainer
          ? `${trainer.name}: "${trainer.defeatLine}" (+${rewardGold}G · +${trainerXpEarned} TXP · Loot: ${dropsLabel})`
          : `Victory! Earned +${rewardGold}G · +${trainerXpEarned} TXP · Loot: ${dropsLabel}!`
      );
      await wait(1400);
      finishBattle({
        outcome: 'win',
        updatedParty: partyAfterExp,
        updatedInventory: currInv,
        seenSpeciesIds: seenIds,
        goldEarned: rewardGold,
        rewardDrops,
        bossDefeatedId: bossDef?.id,
        trainerXpEarned,
      });
    }
  };

  const handleActivateMega = async (form: MegaFormDef) => {
    if (busy || megaUsed) return;
    setBusy(true);
    setMegaPickerOpen(false);
    soundEngine.playMegaEvolve();
    if (!baseStatsSnapshotRef.current[playerMon.uid]) {
      baseStatsSnapshotRef.current[playerMon.uid] = { ...playerMon.stats };
    }
    const transformed = applyMegaTransformation(playerMon, form);
    setParty((prev) => prev.map((m, i) => (i === activeIdx ? transformed : m)));
    setMegaForm(form);
    setMegaUsed(true);
    onStatsIncrement?.({ mega: 1 });
    const w = getAutoWeatherFromAbility(form.abilityName);
    if (w) setWeather(w);
    onTrigger3DStatus('player', form.auraColor);
    await showCutIn({
      kind: 'mega',
      title: form.name.toUpperCase(),
      subtitle: `${form.stoneName} · ${form.abilityName} Activated!`,
      color: form.auraColor,
      accent: form.accentColor,
    });
    setBattleLog(`${SPECIES_BY_ID[playerMon.speciesId].name} Mega Evolved into ${form.name}!`);
    setBusy(false);
  };

  const handleActivateDynamax = async () => {
    if (busy || dynamaxUsed || dynamaxTurns > 0) return;
    setBusy(true);
    soundEngine.playDynamax();
    if (!baseStatsSnapshotRef.current[playerMon.uid]) {
      baseStatsSnapshotRef.current[playerMon.uid] = { ...playerMon.stats };
    }
    preDynamaxHpRef.current = { maxHp: playerMon.maxHp, currentHp: playerMon.currentHp };
    const newMax = Math.round(playerMon.maxHp * 1.5);
    const newCurr = Math.min(newMax, Math.round(playerMon.currentHp * 1.5));
    setParty((prev) =>
      prev.map((m, i) => (i === activeIdx ? { ...m, maxHp: newMax, currentHp: newCurr } : m))
    );
    const gmax = GIGANTAMAX_FORMS[playerMon.speciesId] ?? null;
    setActiveGMax(gmax);
    setDynamaxTurns(3);
    setDynamaxUsed(true);
    onStatsIncrement?.({ dynamax: 1 });
    onTrigger3DStatus('player', '#F43F5E');
    await showCutIn({
      kind: 'dynamax',
      title: gmax ? gmax.name.toUpperCase() : 'DYNAMAX!',
      subtitle: gmax ? `G-Max Move Ready: ${gmax.gmaxMoveName} (3 Turns)` : 'HP Boosted 1.5× · Max Moves Unlocked (3 Turns)',
      color: '#F43F5E',
      accent: '#A855F7',
    });
    setBattleLog(`${SPECIES_BY_ID[playerMon.speciesId].name} grew colossal! (${gmax ? gmax.name : 'Dynamax'} · 3 Turns)`);
    setBusy(false);
  };

  const checkAndTriggerBossPhase = async (nextEnemyMon: MonsterInstance) => {
    if (!bossDef || nextEnemyMon.currentHp <= 0) return;
    const ratio = nextEnemyMon.currentHp / Math.max(1, nextEnemyMon.maxHp);
    if (bossPhase === 1 && ratio <= 0.6) {
      setBossPhase(2);
      if (bossDef.phase2Weather) setWeather(bossDef.phase2Weather);
      setEnemyAtkMult((m) => Math.min(2.2, m * 1.2));
      soundEngine.playBossPhaseShift();
      await showCutIn({
        kind: 'boss_phase',
        title: `${bossDef.name.toUpperCase()} · PHASE 2`,
        subtitle: bossDef.phase2Line,
        color: bossDef.accentColor,
      });
      setBattleLog(bossDef.phase2Line);
    } else if (bossPhase < 3 && ratio <= 0.3) {
      setBossPhase(3);
      setEnemyAtkMult((m) => Math.min(2.4, m * 1.22));
      soundEngine.playBossPhaseShift();
      await showCutIn({
        kind: 'boss_phase',
        title: `${bossDef.name.toUpperCase()} · ENRAGED`,
        subtitle: bossDef.phase3Line,
        color: '#EF4444',
      });
      setBattleLog(bossDef.phase3Line);
    }
  };

  const handleUseMove = useCallback(
    async (slotIdx: number) => {
      if (busy) return;
      const moveSlot = playerMon.moves[slotIdx];
      if (!moveSlot || moveSlot.pp <= 0) return;

      setBusy(true);
      setTab('root');

      const useZ = zMoveArmed && !zMoveUsed;
      const useMax = dynamaxTurns > 0 && !useZ;

      let currParty = party.map((m, i) =>
        i === activeIdx
          ? {
              ...m,
              moves: m.moves.map((mv, j) => (j === slotIdx ? { ...mv, pp: mv.pp - 1 } : mv)),
            }
          : m
      );
      let currEnemies = [...enemies];

      const pMoveDef = MOVES[moveSlot.moveId] || MOVES.tackle;
      const aiLevel = bossDef ? 'boss' : trainer?.isChampion || trainer?.isElite ? 'elite' : trainer?.isGymLeader ? 'gym' : trainer ? 'trainer' : 'wild';
      const eMoveId = selectSmartEnemyMove(currEnemies[enemyIdx], currParty[activeIdx], weather, aiLevel);
      const eMoveDef = MOVES[eMoveId] || MOVES.tackle;

      const attackOpts: Parameters<typeof executeSingleAttack>[5] = {
        attackerMega: megaForm,
      };

      if (useZ) {
        const zMove = Z_MOVES_BY_ELEMENT[pMoveDef.element];
        setZMoveUsed(true);
        setZMoveArmed(false);
        onStatsIncrement?.({ zmove: 1 });
        soundEngine.playZMove();
        await showCutIn({
          kind: 'zmove',
          title: zMove.name.toUpperCase(),
          subtitle: `${zMove.element} Z-Power · ${zMove.tagline}`,
          color: zMove.color,
          accent: zMove.accent,
        });
        attackOpts.isZMove = true;
        attackOpts.overrideName = zMove.name;
        attackOpts.overridePower = zMove.power;
        attackOpts.overrideElement = zMove.element;
      } else if (useMax) {
        const maxMeta = MAX_MOVES_BY_ELEMENT[pMoveDef.element];
        const isGMaxSig = activeGMax && activeGMax.element === pMoveDef.element;
        attackOpts.isMaxMove = true;
        attackOpts.overrideName = isGMaxSig ? activeGMax.gmaxMoveName : maxMeta.name;
        attackOpts.overridePower = isGMaxSig ? activeGMax.power : Math.max(130, pMoveDef.power + 35);
        attackOpts.overrideElement = pMoveDef.element;
        if (maxMeta.weather) setWeather(maxMeta.weather);
        if (maxMeta.atkBoost) setPlayerAtkMult((m) => Math.min(2.2, m * maxMeta.atkBoost!));
        if (maxMeta.healSelf) {
          currParty = currParty.map((m, i) =>
            i === activeIdx
              ? { ...m, currentHp: Math.min(m.maxHp, m.currentHp + Math.round(m.maxHp * maxMeta.healSelf!)) }
              : m
          );
        }
      }

      const pPriority = useZ ? 2 : pMoveDef.priority ?? 0;
      const ePriority = eMoveDef.priority ?? 0;
      const pSpeed = currParty[activeIdx].stats.spd * (currParty[activeIdx].status === 'Paralyze' ? 0.5 : 1);
      const eSpeed = currEnemies[enemyIdx].stats.spd * (currEnemies[enemyIdx].status === 'Paralyze' ? 0.5 : 1);
      const playerFirst = pPriority !== ePriority ? pPriority > ePriority : pSpeed >= eSpeed;

      if (playerFirst) {
        const res = executeSingleAttack(currParty[activeIdx], currEnemies[enemyIdx], moveSlot.moveId, playerAtkMult, false, attackOpts);
        await triggerAndAwaitFX('player', res);
        setBattleLog(res.log);

        currParty = currParty.map((m, i) => (i === activeIdx ? res.updatedAttacker : m));
        currEnemies = currEnemies.map((m, i) => (i === enemyIdx ? res.updatedDefender : m));
        setPlayerAtkMult(res.newAtkMult);
        setParty(currParty);
        setEnemies(currEnemies);

        // Stage 7: Smooth HP drain wait
        await wait(550);

        if (currEnemies[enemyIdx].currentHp <= 0) {
          await handleEnemyDefeated(currParty, currEnemies, inventory);
          setBusy(false);
          return;
        }

        if (currParty[activeIdx].currentHp <= 0) {
          await handlePlayerFainted(currParty, inventory);
          setBusy(false);
          return;
        }

        await checkAndTriggerBossPhase(currEnemies[enemyIdx]);

        await runEnemyTurn(
          currParty,
          activeIdx,
          currEnemies,
          enemyIdx,
          enemyAtkMult,
          inventory,
          eMoveId,
          res.activatedProtect
        );
      } else {
        const enemyTurnRes = await runEnemyTurn(
          currParty,
          activeIdx,
          currEnemies,
          enemyIdx,
          enemyAtkMult,
          inventory,
          eMoveId,
          false
        );

        currParty = enemyTurnRes.nextParty;
        currEnemies = enemyTurnRes.nextEnemies;

        if (!enemyTurnRes.enemyFainted && !enemyTurnRes.playerFainted && currParty[activeIdx]?.currentHp > 0) {
          const res = executeSingleAttack(
            currParty[activeIdx],
            currEnemies[enemyIdx],
            moveSlot.moveId,
            playerAtkMult,
            enemyTurnRes.enemyProtected,
            attackOpts
          );
          await triggerAndAwaitFX('player', res);
          setBattleLog(res.log);

          currParty = currParty.map((m, i) => (i === activeIdx ? res.updatedAttacker : m));
          currEnemies = currEnemies.map((m, i) => (i === enemyIdx ? res.updatedDefender : m));
          setPlayerAtkMult(res.newAtkMult);
          setParty(currParty);
          setEnemies(currEnemies);

          await wait(550);

          if (currEnemies[enemyIdx].currentHp <= 0) {
            await handleEnemyDefeated(currParty, currEnemies, inventory);
          } else if (currParty[activeIdx].currentHp <= 0) {
            await handlePlayerFainted(currParty, inventory);
          } else {
            await checkAndTriggerBossPhase(currEnemies[enemyIdx]);
          }
        }
      }

      setBusy(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [busy, playerMon, enemyMon, party, enemies, activeIdx, enemyIdx, playerAtkMult, enemyAtkMult, inventory, zMoveArmed, zMoveUsed, dynamaxTurns, activeGMax, megaForm, weather, bossPhase]
  );

  const handleUseItem = async (itemId: string, targetPartyIdx?: number) => {
    if (busy) return;
    const item = ITEMS[itemId];
    if (!item) return;

    if (item.category === 'capsule') {
      if (kind !== 'wild') {
        setBattleLog("You can't catch another trainer's Pokémon!");
        return;
      }
      onAttemptCatchWild(enemyMon, party, inventory);
      return;
    }

    const rawIdx = targetPartyIdx ?? bagTargetIdx ?? activeIdx;
    const idx = Math.max(0, Math.min(party.length - 1, rawIdx));
    const target = party[idx];
    if (!target) return;

    const check = canUseItemOnMonster(item, target);
    if (!check.valid) {
      setBattleLog(`${SPECIES_BY_ID[target.speciesId].name}: ${check.reason ?? 'Cannot use this item!'}`);
      return;
    }

    setBusy(true);
    setTab('root');

    const targetSpName = SPECIES_BY_ID[target.speciesId].name;
    const nextInv = inventory
      .map((s) => (s.itemId === itemId ? { ...s, quantity: s.quantity - 1 } : s))
      .filter((s) => s.quantity > 0);

    if (isRareCandyItem(item)) {
      soundEngine.playLevelUp();
      const prevLevel = target.level;
      const prevMaxHp = target.maxHp;
      const res = applyExpAndLevelUp(target, 0, { timeOfDay, exactLevelUp: true });
      let nextParty = party.map((m, i) => (i === idx ? res.updated : m));

      setParty(nextParty);
      setInventory(nextInv);
      onTrigger3DStatus('player', '#FACC15');
      if (idx === activeIdx) {
        setPlayerAnim('victory');
        showCallout('player', `LV.${res.newLevel}!`, 'heal');
      }
      setBattleLog(
        `Used ${item.name} on ${targetSpName}! Lv.${prevLevel} → Lv.${res.newLevel} (Max HP ${prevMaxHp} → ${res.updated.maxHp})${
          res.learnedMoves.length ? ` · Learned ${res.learnedMoves.join(', ')}!` : ''
        }`
      );
      await wait(1150);
      if (idx === activeIdx) setPlayerAnim('idle');

      if (res.pendingEvolution) {
        const confirmed = await promptEvolutionModal({
          targetUid: res.updated.uid,
          fromSpeciesId: res.pendingEvolution.fromSpeciesId,
          toSpeciesId: res.pendingEvolution.toSpeciesId,
          isShiny: res.updated.isShiny,
          learnedMoves: res.learnedMoves,
          reason: `Rare Candy raised ${targetSpName} to Lv.${res.newLevel}!`,
          requireConfirm: true,
        });
        if (confirmed) {
          const evolved = confirmMonsterEvolution(nextParty[idx], res.pendingEvolution.toSpeciesId);
          if (evolved) {
            nextParty = nextParty.map((m, i) => (i === idx ? evolved.updated : m));
            setParty(nextParty);
            setSeenIds((prev) => Array.from(new Set([...prev, evolved.evolvedTo.id])));
            setBattleLog(`${evolved.evolvedFrom.name} evolved into ${evolved.evolvedTo.name}!`);
            await wait(700);
          }
        }
      }

      await runEnemyTurn(nextParty, activeIdx, enemies, enemyIdx, enemyAtkMult, nextInv);
      setBusy(false);
      return;
    }

    soundEngine.playHeal();
    const prevHp = target.currentHp;
    const applied = applyHealingItemToMonster(item, target);
    const nextParty = party.map((m, i) => (i === idx ? applied.updated : m));

    setParty(nextParty);
    setInventory(nextInv);
    onTrigger3DAttack({
      attackerSide: 'player',
      element: playerSp.element,
      category: 'Status',
      isHeal: true,
    });
    if (idx === activeIdx) {
      if (applied.hpRestored > 0) {
        showCallout('player', `+${applied.hpRestored} HP`, 'heal');
      } else if (applied.statusCured) {
        showCallout('player', 'CURED!', 'heal');
      } else {
        showCallout('player', 'RESTORED!', 'heal');
      }
    }
    setBattleLog(
      `Used ${item.name} on ${targetSpName}!${
        applied.hpRestored > 0
          ? ` HP ${prevHp} → ${applied.updated.currentHp}/${applied.updated.maxHp} (+${applied.hpRestored})`
          : ''
      }${applied.statusCured ? ' (Status cured!)' : ''}`
    );
    await wait(1100);

    await runEnemyTurn(nextParty, activeIdx, enemies, enemyIdx, enemyAtkMult, nextInv);
    setBusy(false);
  };

  const handleSwitchMonster = async (newIdx: number) => {
    if (busy || newIdx === activeIdx || party[newIdx].currentHp <= 0) return;
    setBusy(true);
    setTab('root');
    setActiveIdx(newIdx);
    setBagTargetIdx(newIdx);
    setPlayerAtkMult(1);
    triggerSendout('player');
    const sp = SPECIES_BY_ID[party[newIdx].speciesId];
    soundEngine.playCry(sp.id, sp.element);
    onTrigger3DStatus('player', ELEMENT_META[sp.element].color);
    setBattleLog(`Go, ${sp.name}!`);
    await wait(600);
    await runEnemyTurn(party, newIdx, enemies, enemyIdx, enemyAtkMult, inventory);
    setBusy(false);
  };

  const handleRun = () => {
    if (busy) return;
    if (!canRun) {
      setBattleLog("You can't flee from a Trainer battle!");
      return;
    }
    soundEngine.playUiClick();
    finishBattle({
      outcome: 'flee',
      updatedParty: party,
      updatedInventory: inventory,
      seenSpeciesIds: seenIds,
      goldEarned: 0,
    });
  };

  const hpBarColor = (curr: number, max: number) => {
    const r = curr / Math.max(1, max);
    if (r > 0.5) return 'bg-emerald-400';
    if (r > 0.22) return 'bg-amber-400';
    return 'bg-rose-500 animate-emu-hp-low';
  };

  const shakeClass =
    stageShake === 'heavy'
      ? 'animate-arena-shake-heavy'
      : stageShake === 'light'
      ? 'animate-arena-shake-light'
      : '';

  const cameraClass =
    reduceBattleEffects || cameraState.mode === 'none'
      ? 'battle-cam-idle'
      : cameraState.mode === 'wide_area'
      ? 'battle-cam-wide-area'
      : cameraState.mode === 'legendary_pan'
      ? 'battle-cam-legendary'
      : cameraState.mode === 'attacker_zoom'
      ? cameraState.side === 'player'
        ? 'battle-cam-attacker-player'
        : 'battle-cam-attacker-enemy'
      : cameraState.mode === 'target_zoom'
      ? cameraState.side === 'player'
        ? 'battle-cam-target-enemy'
        : 'battle-cam-target-player'
      : cameraState.side === 'player'
      ? 'battle-cam-signature-player'
      : 'battle-cam-signature-enemy';

  return (
    <div className="fixed inset-x-0 top-0 h-dvh z-40 flex flex-col justify-between p-1.5 sm:p-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pointer-events-none overflow-hidden">
      {/* Weather Effects & Cinematic Cut-in Overlays */}
      <BattleWeatherOverlay weather={weather} />
      <BattleCinematicCutIn event={cutInEvent} />

      {/* Legendary Boss Wide Segmented HP Bar */}
      {bossDef && (
        <div className="w-full max-w-3xl mx-auto mb-0.5 sm:mb-1 shrink-0 pointer-events-auto z-30">
          <div
            className="bg-slate-950/92 rounded-xl px-2.5 py-1 sm:px-3 sm:py-1.5 border shadow-2xl"
            style={{ borderColor: `${bossDef.accentColor}99` }}
          >
            <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-display font-black tracking-wide">
              <span className="flex items-center gap-1 text-white min-w-0 truncate">
                <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" style={{ color: bossDef.accentColor }} />
                <span className="truncate">
                  {bossDef.name} · <span style={{ color: bossDef.accentColor }}>{bossDef.title}</span>
                </span>
              </span>
              <span className="font-mono-num text-[9px] sm:text-[10px] text-amber-300 shrink-0 whitespace-nowrap">
                P{bossPhase}/3 · {enemyMon.currentHp}/{enemyMon.maxHp}
              </span>
            </div>
            <div className="relative h-2 sm:h-2.5 mt-0.5 sm:mt-1 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className="h-full transition-all duration-500 ease-out"
                style={{
                  width: `${Math.max(0, (enemyMon.currentHp / Math.max(1, enemyMon.maxHp)) * 100)}%`,
                  background: `linear-gradient(90deg, ${bossDef.accentColor}, #EF4444)`,
                }}
              />
              <div className="absolute top-0 bottom-0 left-[30%] w-0.5 bg-white/70" />
              <div className="absolute top-0 bottom-0 left-[60%] w-0.5 bg-white/70" />
            </div>
          </div>
        </div>
      )}

      {/* Top Row: Enemy Pokémon Status Plate (Left) + Trainer/Encounter Banner (Right) */}
      <div className="w-full max-w-4xl mx-auto flex items-start justify-between gap-1.5 sm:gap-2 shrink-0 pointer-events-auto z-20">
        {/* Enemy Pokémon Status Plate */}
        <div
          className={`w-[56%] max-w-[17rem] sm:w-72 bg-slate-950/92 rounded-xl px-2 py-1 sm:px-3 sm:py-2 shadow-xl border transition-colors ${
            hitFlashSide === 'enemy' ? 'border-rose-400' : 'border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5 mb-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <PokemonSprite
                speciesId={enemySp.id}
                variant="icon"
                shiny={enemyMon.isShiny}
                alt={enemySp.name}
                className="w-6 h-6 shrink-0"
              />
              <span className="font-display font-bold text-xs sm:text-sm text-slate-100 truncate">
                {enemySp.name}
              </span>
              {enemyMon.isShiny && (
                <Sparkles className="w-3 h-3 text-amber-300 shrink-0" aria-label="Shiny" />
              )}
            </div>
            <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
              Lv.{enemyMon.level}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[10px] mb-1">
            <div className="truncate">
              <span className={ELEMENT_META[enemySp.element].text}>{enemySp.element}</span>
              {enemySp.secondaryElement && (
                <span className={ELEMENT_META[enemySp.secondaryElement].text}>
                  /{enemySp.secondaryElement}
                </span>
              )}
              {enemyMon.status !== 'None' && (
                <span className="ml-1.5 px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">
                  {enemyMon.status}
                </span>
              )}
            </div>
            {trainer && (
              <div className="flex items-center gap-1 shrink-0">
                {enemies.map((e, i) => (
                  <span
                    key={e.uid}
                    className={`w-2 h-2 rounded-full border border-slate-950 ${
                      e.currentHp > 0 ? 'bg-rose-500' : 'bg-slate-700'
                    }`}
                    title={`Opponent #${i + 1}`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <Heart className="w-2.5 h-2.5 text-rose-400 fill-rose-400 shrink-0" />
            <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700/70">
              <div
                className={`h-full transition-all duration-500 ease-out ${hpBarColor(
                  enemyMon.currentHp,
                  enemyMon.maxHp
                )}`}
                style={{ width: `${Math.max(0, (enemyMon.currentHp / enemyMon.maxHp) * 100)}%` }}
              />
            </div>
            <span className="font-mono-num text-[10px] text-slate-300 shrink-0">
              {enemyMon.currentHp}/{enemyMon.maxHp}
            </span>
          </div>
        </div>

        {/* Top-Right Encounter & Weather Pill */}
        <div className="max-w-[42%] sm:max-w-none bg-slate-950/90 border border-slate-700 rounded-lg px-2.5 py-1.5 shadow-lg text-right space-y-0.5">
          <div className="text-[11px] sm:text-xs font-display font-bold text-slate-100 truncate">
            {isDouble ? '2v2 · ' : ''}
            {trainer ? `${trainer.name}` : 'Wild Encounter'}
          </div>
          <div className="flex items-center justify-end gap-1.5 text-[10px] text-slate-400 font-mono-num">
            {weather !== 'clear' && (
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded font-sans font-bold ${WEATHER_META[weather].bg}`}
                style={{ color: WEATHER_META[weather].color }}
              >
                <Cloud className="w-2.5 h-2.5" />
                {WEATHER_META[weather].label}
              </span>
            )}
            <span>#{enemySp.dexNumber}</span>
          </div>
        </div>
      </div>

      {/* Center Live Pokémon Battle Stage (Sprites, Callouts, Status & Attack FX Over 3D Arena Floor) */}
      <div
        className={`relative w-full max-w-4xl flex-1 mx-auto my-0.5 sm:my-1 min-h-[112px] sm:min-h-[260px] pointer-events-none transition-transform duration-300 ease-out will-change-transform ${cameraClass} ${shakeClass}`}
      >
        {critFlash && (
          <div className="absolute inset-0 bg-white/45 animate-crit-flash z-40 rounded-2xl pointer-events-none" />
        )}
        {impactBanner && (
          <div
            key={impactBanner.id}
            className="absolute inset-x-0 top-3 flex justify-center z-40 pointer-events-none"
          >
            <div
              className={`animate-battle-callout px-4 py-1 rounded-lg font-display font-extrabold text-xs sm:text-sm tracking-wide shadow-2xl border ${
                impactBanner.tone === 'crit'
                  ? 'bg-amber-400 border-amber-100 text-slate-950'
                  : impactBanner.tone === 'both'
                  ? 'bg-gradient-to-r from-amber-400 via-rose-500 to-amber-300 border-white text-slate-950'
                  : 'bg-emerald-400 border-emerald-100 text-slate-950'
              }`}
            >
              {impactBanner.label}
            </div>
          </div>
        )}

        {/* Opponent Pokémon (Upper-Right) */}
        <div className="absolute right-[5%] sm:right-[13%] top-[3%] sm:top-[6%] flex flex-col items-center z-20">
          {enemyCallout && (
            <div
              key={enemyCallout.id}
              className={`absolute -top-5 left-1/2 -translate-x-1/2 z-30 animate-battle-callout px-2.5 py-0.5 rounded-md font-display font-extrabold text-[11px] shadow-lg border whitespace-nowrap ${
                enemyCallout.tone === 'crit'
                  ? 'bg-amber-400 border-amber-100 text-slate-950'
                  : enemyCallout.tone === 'super'
                  ? 'bg-emerald-500 border-emerald-200 text-slate-950'
                  : enemyCallout.tone === 'heal'
                  ? 'bg-emerald-400 border-emerald-100 text-slate-950'
                  : enemyCallout.tone === 'miss'
                  ? 'bg-slate-800 border-slate-600 text-slate-300'
                  : 'bg-rose-600 border-rose-300 text-white'
              }`}
            >
              {enemyCallout.text}
            </div>
          )}

          <div
            className={`relative w-24 h-24 sm:w-44 sm:h-44 md:w-52 md:h-52 max-h-[21vh] sm:max-h-[30vh] aspect-square flex items-center justify-center ${getPokeAnimClass(
              enemyAnim,
              'enemy'
            )}`}
          >
            {(ballFlashSide === 'enemy' || ballFlashSide === 'both') && (
              <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gradient-to-tr from-rose-300/80 via-white to-amber-100 shadow-[0_0_48px_rgba(255,255,255,0.95)] animate-emu-ball-flash" />
              </div>
            )}
            <PokemonSprite
              key={`enemy-${enemyMon.uid}-${enemyMon.speciesId}`}
              speciesId={enemySp.id}
              variant="front"
              shiny={enemyMon.isShiny}
              alt={enemySp.name}
              className="relative z-10 w-full h-full drop-shadow-[0_14px_24px_rgba(0,0,0,0.58)]"
            />
            <div className="absolute inset-0 z-20 pointer-events-none">
              <StatusFXOverlay status={enemyMon.status} reducedEffects={reduceBattleEffects} />
            </div>
          </div>
          {/* Luminous Let's Go / Anime Arena Platform Ring */}
          <div className="relative -mt-4 sm:-mt-5 w-32 sm:w-48 h-7 sm:h-9 rounded-[100%] bg-gradient-to-b from-white/18 via-sky-300/18 to-slate-950/65 border border-white/45 shadow-[0_0_24px_rgba(125,211,252,0.32),0_8px_18px_rgba(0,0,0,0.55)] pointer-events-none flex items-center justify-center">
            <div
              className="w-[74%] h-[58%] rounded-[100%] border border-white/30 animate-anime-aura"
              style={{
                background:
                  activeFx?.attackerSide === 'enemy'
                    ? `radial-gradient(circle, ${ELEMENT_META[activeFx.element]?.color ?? '#38bdf8'}55, transparent 70%)`
                    : 'rgba(15, 23, 42, 0.35)',
              }}
            />
          </div>
        </div>

        {/* Player Pokémon (Lower-Left) */}
        <div className="absolute left-[5%] sm:left-[12%] bottom-[1%] sm:bottom-[4%] flex flex-col items-center z-20">
          {playerCallout && (
            <div
              key={playerCallout.id}
              className={`absolute -top-5 left-1/2 -translate-x-1/2 z-30 animate-battle-callout px-2.5 py-0.5 rounded-md font-display font-extrabold text-[11px] shadow-lg border whitespace-nowrap ${
                playerCallout.tone === 'crit'
                  ? 'bg-amber-400 border-amber-100 text-slate-950'
                  : playerCallout.tone === 'super'
                  ? 'bg-rose-500 border-rose-200 text-white'
                  : playerCallout.tone === 'heal'
                  ? 'bg-emerald-400 border-emerald-100 text-slate-950'
                  : playerCallout.tone === 'miss'
                  ? 'bg-slate-800 border-slate-600 text-slate-300'
                  : 'bg-rose-600 border-rose-300 text-white'
              }`}
            >
              {playerCallout.text}
            </div>
          )}

          <div
            className={`relative w-28 h-28 sm:w-48 sm:h-48 md:w-56 md:h-56 max-h-[23vh] sm:max-h-[32vh] aspect-square flex items-center justify-center transition-transform duration-500 ${
              dynamaxTurns > 0 ? 'scale-125 animate-dynamax-aura' : ''
            } ${getPokeAnimClass(playerAnim, 'player')}`}
          >
            {(ballFlashSide === 'player' || ballFlashSide === 'both') && (
              <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
                <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-gradient-to-tr from-sky-300/80 via-white to-amber-100 shadow-[0_0_48px_rgba(255,255,255,0.95)] animate-emu-ball-flash" />
              </div>
            )}
            {megaForm && (
              <div
                className="absolute inset-2 rounded-full pointer-events-none animate-anime-aura z-0"
                style={{ boxShadow: `0 0 38px ${megaForm.auraColor}, inset 0 0 26px ${megaForm.accentColor}` }}
              />
            )}
            <PokemonSprite
              key={`player-${playerMon.uid}-${playerMon.speciesId}-${megaForm?.id ?? 'base'}-${activeGMax?.name ?? ''}`}
              speciesId={playerSp.id}
              variant="back"
              shiny={playerMon.isShiny}
              overrideUrl={
                activeGMax && dynamaxTurns > 0
                  ? getGMaxSpriteUrl(activeGMax, playerMon.isShiny, true)
                  : megaForm
                  ? getMegaSpriteUrl(megaForm, playerMon.isShiny, true)
                  : null
              }
              alt={megaForm ? megaForm.name : playerSp.name}
              className="relative z-10 w-full h-full drop-shadow-[0_14px_24px_rgba(0,0,0,0.58)]"
            />
            <div className="absolute inset-0 z-20 pointer-events-none">
              <StatusFXOverlay status={playerMon.status} reducedEffects={reduceBattleEffects} />
            </div>
          </div>
          {/* Luminous Let's Go / Anime Arena Platform Ring */}
          <div className="relative -mt-4 sm:-mt-5 w-36 sm:w-56 h-8 sm:h-10 rounded-[100%] bg-gradient-to-b from-white/18 via-amber-200/18 to-slate-950/65 border border-white/45 shadow-[0_0_24px_rgba(250,204,21,0.3),0_8px_18px_rgba(0,0,0,0.55)] pointer-events-none flex items-center justify-center">
            <div
              className="w-[74%] h-[58%] rounded-[100%] border border-white/30 animate-anime-aura"
              style={{
                background:
                  dynamaxTurns > 0
                    ? 'radial-gradient(circle, rgba(244,63,94,0.6), transparent 70%)'
                    : megaForm
                    ? `radial-gradient(circle, ${megaForm.auraColor}66, transparent 70%)`
                    : activeFx?.attackerSide === 'player'
                    ? `radial-gradient(circle, ${ELEMENT_META[activeFx.element]?.color ?? '#facc15'}55, transparent 70%)`
                    : 'rgba(15, 23, 42, 0.35)',
              }}
            />
          </div>
        </div>

        {/* Complementary Accent Impact SVG */}
        <BattleAttackFX fx={activeFx} reducedEffects={reduceBattleEffects} />
      </div>

      {/* Evolution Modal on Level-up / Friendship Evolution */}
      {evolutionEvent && (
        <EvolutionModal
          data={evolutionEvent}
          onComplete={(didEvolve) => {
            setEvolutionEvent(null);
            evolutionResolveRef.current?.(Boolean(didEvolve));
            evolutionResolveRef.current = null;
          }}
        />
      )}

      {/* Bottom: Player Pokémon Status Plate + Command Dock */}
      <div className="w-full max-w-3xl mx-auto space-y-1 sm:space-y-2 shrink-0 pointer-events-auto z-30">
        <div className="flex justify-end">
          <div
            className={`w-[64%] max-w-[18rem] sm:w-72 bg-slate-950/92 rounded-xl px-2 py-1 sm:px-3 sm:py-2 shadow-xl border transition-colors ${
              hitFlashSide === 'player' ? 'border-rose-400' : 'border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5 mb-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <PokemonSprite
                  speciesId={playerSp.id}
                  variant="icon"
                  shiny={playerMon.isShiny}
                  alt={playerSp.name}
                  className="w-6 h-6 shrink-0"
                />
                <span className="font-display font-bold text-xs sm:text-sm text-slate-100 truncate">
                  {playerSp.name}
                </span>
                {playerMon.isShiny && (
                  <Sparkles className="w-3 h-3 text-amber-300 shrink-0" aria-label="Shiny" />
                )}
              </div>
              <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
                Lv.{playerMon.level}
              </span>
            </div>

            <div className="flex items-center gap-1 text-[10px] mb-1 truncate">
              <span className={ELEMENT_META[playerSp.element].text}>{playerSp.element}</span>
              {playerSp.secondaryElement && (
                <span className={ELEMENT_META[playerSp.secondaryElement].text}>
                  /{playerSp.secondaryElement}
                </span>
              )}
              {playerMon.status !== 'None' && (
                <span className="ml-1 px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">
                  {playerMon.status}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Heart className="w-2.5 h-2.5 text-rose-400 fill-rose-400 shrink-0" />
              <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700/70">
                <div
                  className={`h-full transition-all duration-500 ease-out ${hpBarColor(
                    playerMon.currentHp,
                    playerMon.maxHp
                  )}`}
                  style={{ width: `${Math.max(0, (playerMon.currentHp / playerMon.maxHp) * 100)}%` }}
                />
              </div>
              <span className="font-mono-num text-[10px] text-slate-300 shrink-0">
                {playerMon.currentHp}/{playerMon.maxHp}
              </span>
            </div>

            <div className="mt-1 flex items-center gap-1.5">
              <span className="font-mono-num text-[9px] text-sky-400 font-bold">EXP</span>
              <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.round((playerMon.exp / playerMon.nextLevelExp) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/95 border border-slate-700 rounded-xl p-1.5 sm:p-2.5 shadow-2xl space-y-1 sm:space-y-1.5 max-h-[54dvh] overflow-y-auto overscroll-contain">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="flex-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] sm:text-xs text-slate-100 min-h-[26px] sm:min-h-[30px] flex items-center leading-tight">
              <span key={battleLog} className="battle-message">{battleLog}</span>
            </div>
            {onToggleExpShare && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onToggleExpShare();
                }}
                className={`px-2 py-1.5 rounded-lg border text-[10px] font-display font-bold whitespace-nowrap cursor-pointer shrink-0 ${
                  expShareEnabled
                    ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-300'
                    : 'bg-slate-950 border-slate-700 text-slate-400'
                }`}
                title="Toggle EXP Share for all conscious party members"
              >
                EXP Share: {expShareEnabled ? 'ON' : 'OFF'}
              </button>
            )}
          </div>

          {tab === 'root' && (
            <div className="grid grid-cols-4 gap-1.5">
              <button
                disabled={busy}
                onClick={() => {
                  soundEngine.playUiClick();
                  setTab('fight');
                }}
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-display font-bold text-[11px] cursor-pointer whitespace-nowrap"
              >
                <Swords className="w-3 h-3 shrink-0" />
                <span>Fight</span>
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  soundEngine.playUiClick();
                  setBagTargetIdx(activeIdx);
                  setTab('bag');
                }}
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-display font-bold text-[11px] cursor-pointer whitespace-nowrap"
              >
                <Backpack className="w-3 h-3 shrink-0" />
                <span>{kind === 'wild' ? 'Bag / Ball' : 'Bag'}</span>
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  soundEngine.playUiClick();
                  setTab('switch');
                }}
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-display font-bold text-[11px] cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3 h-3 shrink-0" />
                <span>Switch</span>
              </button>
              <button
                disabled={busy || !canRun}
                onClick={handleRun}
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-display font-bold text-[11px] cursor-pointer whitespace-nowrap"
              >
                <Footprints className="w-3 h-3 shrink-0" />
                <span>Run</span>
              </button>
            </div>
          )}

          {tab === 'fight' && (() => {
            const availMegas = getAvailableMegaForms(playerMon.speciesId);
            const hasGMax = Boolean(GIGANTAMAX_FORMS[playerMon.speciesId]);
            return (
            <div className="space-y-1 sm:space-y-1.5">
              {/* Awakening Bar: Mega Evolution · Z-Move · Dynamax/Gigantamax */}
              <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                {availMegas.length > 0 && (
                  megaPickerOpen ? (
                    availMegas.map((mf) => (
                      <button
                        key={mf.id}
                        type="button"
                        disabled={busy || megaUsed}
                        onClick={() => handleActivateMega(mf)}
                        className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md text-[10px] font-display font-black uppercase text-slate-950 cursor-pointer shadow"
                        style={{ backgroundColor: mf.auraColor }}
                      >
                        {mf.label}
                      </button>
                    ))
                  ) : (
                    <button
                      type="button"
                      disabled={busy || megaUsed}
                      onClick={() =>
                        availMegas.length === 1 ? handleActivateMega(availMegas[0]) : setMegaPickerOpen(true)
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md border text-[10px] font-display font-black uppercase cursor-pointer disabled:opacity-40 ${
                        megaForm
                          ? 'bg-cyan-400 border-white text-slate-950'
                          : 'bg-cyan-500/20 border-cyan-400/80 text-cyan-200 hover:bg-cyan-500/35'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      {megaForm ? megaForm.label : availMegas.length > 1 ? 'Mega X/Y' : 'Mega Evolve'}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={busy || zMoveUsed}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setZMoveArmed((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md border text-[10px] font-display font-black uppercase cursor-pointer disabled:opacity-40 ${
                    zMoveArmed
                      ? 'bg-amber-400 border-white text-slate-950 shadow-lg'
                      : 'bg-amber-500/20 border-amber-400/80 text-amber-200 hover:bg-amber-500/35'
                  }`}
                >
                  <Zap className="w-3 h-3" />
                  {zMoveUsed ? 'Z-Used' : zMoveArmed ? 'Z-Move Armed!' : 'Z-Move'}
                </button>

                <button
                  type="button"
                  disabled={busy || dynamaxUsed || dynamaxTurns > 0}
                  onClick={handleActivateDynamax}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md border text-[10px] font-display font-black uppercase cursor-pointer disabled:opacity-40 ${
                    dynamaxTurns > 0
                      ? 'bg-rose-500 border-white text-white'
                      : 'bg-rose-500/20 border-rose-400/80 text-rose-200 hover:bg-rose-500/35'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  {dynamaxTurns > 0
                    ? `${activeGMax ? 'G-Max' : 'Dynamax'} (${dynamaxTurns}T)`
                    : hasGMax
                    ? 'Gigantamax'
                    : 'Dynamax'}
                </button>

                {playerMon.heldItemId && (
                  <span className="ml-auto text-[10px] font-mono-num text-emerald-300 bg-emerald-500/10 border border-emerald-500/40 px-1.5 py-0.5 rounded">
                    Held: {ITEMS[playerMon.heldItemId]?.name}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1 sm:gap-1.5">
                {playerMon.moves.map((slot, idx) => {
                  const def = MOVES[slot.moveId] || MOVES.tackle;
                  const meta = ELEMENT_META[def.element];
                  const zMove = Z_MOVES_BY_ELEMENT[def.element];
                  const maxMeta = MAX_MOVES_BY_ELEMENT[def.element];
                  const isGMaxSlot = dynamaxTurns > 0 && activeGMax && activeGMax.element === def.element;
                  const displayName = zMoveArmed
                    ? zMove.name
                    : dynamaxTurns > 0
                    ? isGMaxSlot
                      ? activeGMax!.gmaxMoveName
                      : maxMeta.name
                    : def.name;
                  const displayPwr = zMoveArmed
                    ? zMove.power
                    : dynamaxTurns > 0
                    ? isGMaxSlot
                      ? activeGMax!.power
                      : Math.max(130, def.power + 35)
                    : def.power;
                  const eff =
                    def.category === 'Status' && !zMoveArmed && dynamaxTurns === 0
                      ? 1
                      : getTypeEffectiveness(def.element, enemySp.element, enemySp.secondaryElement);
                  return (
                    <button
                      key={slot.moveId}
                      disabled={busy || slot.pp <= 0}
                      onClick={() => handleUseMove(idx)}
                      className={`flex items-center justify-between px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg border text-left cursor-pointer disabled:opacity-40 ${
                        zMoveArmed
                          ? 'bg-amber-950/70 border-amber-400 hover:bg-amber-900/70'
                          : dynamaxTurns > 0
                          ? 'bg-rose-950/70 border-rose-400 hover:bg-rose-900/70'
                          : 'bg-slate-950 hover:bg-slate-800 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-display font-bold text-[11px] sm:text-xs text-slate-100 truncate">
                          {displayName}
                          {!zMoveArmed && def.priority && def.priority > 0 ? (
                            <span className="ml-1 text-[9px] text-amber-300 font-mono-num">+{def.priority} PRI</span>
                          ) : null}
                          {!zMoveArmed && def.recoil && def.recoil > 0 ? (
                            <span className="ml-1 text-[9px] text-rose-300 font-mono-num">RECOIL</span>
                          ) : null}
                          {!zMoveArmed && def.drain && def.drain > 0 ? (
                            <span className="ml-1 text-[9px] text-emerald-300 font-mono-num">DRAIN</span>
                          ) : null}
                        </div>
                        <div className="text-[9.5px] sm:text-[10px] text-slate-400 truncate">
                          <span className={meta.text}>{def.element}</span> ·{' '}
                          <span>{def.category === 'Physical' ? 'PHY' : def.category === 'Special' ? 'SPC' : 'STA'}</span> ·{' '}
                          {displayPwr > 0 ? `Pwr ${displayPwr}` : 'Status'}
                          {eff === 0 && <span className="text-slate-500"> · 0×</span>}
                          {eff >= 1.5 && <span className="text-emerald-400 font-semibold"> · {eff}×!</span>}
                          {eff > 0 && eff <= 0.6 && <span className="text-rose-400"> · {eff}×</span>}
                        </div>
                      </div>
                      <div className="font-mono-num text-[9.5px] sm:text-[10px] text-slate-300 ml-1 shrink-0">
                        {slot.pp}/{slot.maxPp}
                      </div>
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => {
                  setZMoveArmed(false);
                  setMegaPickerOpen(false);
                  setTab('root');
                }}
                className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                ← Back
              </button>
            </div>
            );
          })()}

          {tab === 'bag' && (
            <div className="space-y-1.5">
              {/* Target Teammate Selector for Healing & Revive Items */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                <span className="text-[10px] font-semibold text-slate-400 shrink-0 mr-1">Target:</span>
                {party.map((mon, idx) => {
                  const sp = SPECIES_BY_ID[mon.speciesId];
                  const selected = idx === bagTargetIdx;
                  return (
                    <button
                      key={mon.uid}
                      type="button"
                      onClick={() => setBagTargetIdx(idx)}
                      className={`px-2 py-0.5 rounded-md border text-[10px] whitespace-nowrap cursor-pointer shrink-0 ${
                        selected
                          ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {sp.name} ({mon.currentHp}/{mon.maxHp}
                      {mon.status !== 'None' ? ` · ${mon.status}` : ''})
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-28 overflow-y-auto">
                {inventory.map((slot) => {
                  const item = ITEMS[slot.itemId];
                  if (!item || (item.category !== 'healing' && item.category !== 'capsule' && !isRareCandyItem(item))) return null;
                  const targetMon = party[bagTargetIdx] ?? playerMon;
                  const isCapsule = item.category === 'capsule';
                  const check = isCapsule
                    ? kind === 'wild'
                      ? { valid: true }
                      : { valid: false, reason: 'Wild only' }
                    : canUseItemOnMonster(item, targetMon);
                  return (
                    <button
                      key={slot.itemId}
                      disabled={busy || !check.valid}
                      onClick={() => handleUseItem(slot.itemId, bagTargetIdx)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[11px] text-slate-100 truncate">
                          {item.name} ×{slot.quantity}
                        </span>
                        {!check.valid && check.reason && (
                          <span className="text-[9px] text-slate-500 shrink-0">{check.reason}</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{item.description}</div>
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setTab('root')}
                className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                ← Back
              </button>
            </div>
          )}

          {tab === 'switch' && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {party.map((mon, idx) => {
                  const sp = SPECIES_BY_ID[mon.speciesId];
                  const isCurrent = idx === activeIdx;
                  return (
                    <button
                      key={mon.uid}
                      disabled={busy || isCurrent || mon.currentHp <= 0}
                      onClick={() => handleSwitchMonster(idx)}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left cursor-pointer disabled:opacity-40"
                    >
                      <PokemonSprite
                        speciesId={sp.id}
                        variant="icon"
                        shiny={mon.isShiny}
                        alt={sp.name}
                        className="w-7 h-7 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-slate-100 truncate">
                          {sp.name} Lv.{mon.level}
                        </div>
                        <div className="text-[10px] font-mono-num text-slate-400">
                          HP {mon.currentHp}/{mon.maxHp}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setTab('root')}
                className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                ← Back
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
