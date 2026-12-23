import { useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, Egg, Heart, Sparkles, Volume2, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getAvailableMegaForms, GIGANTAMAX_FORMS } from '../data/battleSystems';
import { ELEMENTS, ELEMENT_META, REGIONS } from '../data/elements';
import { applyHealingItemToMonster, canUseItemOnMonster, isRareCandyItem, ITEMS } from '../data/items';
import {
  applyExpAndLevelUp,
  canEvolveWithItem,
  confirmMonsterEvolution,
  createMonsterInstance,
  evolveMonsterWithItem,
  findPendingEvolution,
  getEvolutionChain,
  MONSTER_SPECIES,
  SPECIES_BY_ID,
} from '../data/monsters';
import { MOVES } from '../data/moves';
import {
  ACCESSORY_PRESETS,
  ACHIEVEMENTS,
  BACKPACK_PRESETS,
  createBreedingEgg,
  getTrainerRankTitle,
  HAIR_PRESETS,
  HAIRSTYLE_PRESETS,
  OUTFIT_PRESETS,
  SKIN_PRESETS,
  trainerXpForLevel,
} from '../data/progressionSystems';
import { COLLECTION_MILESTONES } from '../data/endgameSystems';
import {
  exportSaveJson,
  hasBackupSave,
  importSaveJson,
  restoreBackupSave,
} from '../utils/saveManager';
import { NINE_REGIONS, WORLD_REGION_ORDER } from '../data/nineRegionsMeta';
import { QUESTS, ZONES } from '../data/worldData';
import { PokemonSprite } from './PokemonSprite';
import {
  ElementType,
  GameSettings,
  GraphicsQualitySetting,
  MonsterInstance,
  PokemonEgg,
  RegionName,
  SaveData,
  TrainerAccessory,
  TrainerBackpack,
  TrainerHairStyle,
  WorldRegionId,
  ZoneId,
} from '../types/game';
import { detectOptimalGraphicsQuality } from '../three/World3DEngine';
import { EvolutionEventData, EvolutionModal } from './EvolutionModal';

export type MenuTab = 'team' | 'dex' | 'bag' | 'map' | 'quests' | 'daycare' | 'box' | 'settings';

interface GameMenusProps {
  initialTab: MenuTab;
  save: SaveData;
  settings: GameSettings;
  timeOfDay: 'Day' | 'Night';
  onClose: () => void;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onSaveGame: () => void;
  onFastTravel: (zoneId: ZoneId) => void;
  onReturnTitle: () => void;
  onOpenWorldAtlas?: (regionId?: WorldRegionId, focusTab?: 'main_map' | 'map' | 'submap' | 'transit' | 'league' | 'towns') => void;
  onNewGamePlus?: () => void;
}

const BADGE_INFO = [
  { id: 'badge_canopy', name: 'Canopy Badge', leader: 'Rowan', region: 'Green Forest', element: 'Grass' as ElementType },
  { id: 'badge_crystal', name: 'Prism Badge', leader: 'Petra', region: 'Crystal Cave', element: 'Rock' as ElementType },
  { id: 'badge_dynamo', name: 'Dynamo Badge', leader: 'Voltina', region: 'Electric City', element: 'Electric' as ElementType },
  { id: 'badge_cascade', name: 'Cascade Badge', leader: 'Marina', region: 'Waterfall Mts', element: 'Water' as ElementType },
  { id: 'badge_solar', name: 'Solar Badge', leader: 'Blaze', region: 'Desert Valley', element: 'Fire' as ElementType },
  { id: 'badge_glacier', name: 'Glacier Badge', leader: 'Freya', region: 'Snow Kingdom', element: 'Ice' as ElementType },
  { id: 'badge_sky', name: 'Tempest Badge', leader: 'Zephyr', region: 'Ancient Ruins', element: 'Flying' as ElementType },
  { id: 'badge_eclipse', name: 'Eclipse Badge', leader: 'Nyx', region: 'Ancient Ruins', element: 'Dark' as ElementType },
];

const BOX_CAPACITY = 30;

export function GameMenus({
  initialTab,
  save,
  settings,
  timeOfDay,
  onClose,
  onUpdateSave,
  onUpdateSettings,
  onSaveGame,
  onFastTravel,
  onReturnTitle,
  onOpenWorldAtlas,
  onNewGamePlus,
}: GameMenusProps) {
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<MenuTab>(initialTab);
  const [selectedPartyIdx, setSelectedPartyIdx] = useState(0);
  const [dexFilter, setDexFilter] = useState<ElementType | 'All'>('All');
  const [regionFilter, setRegionFilter] = useState<RegionName | 'All'>('All');
  const [rarityFilter, setRarityFilter] = useState<string>('All');
  const [dexFormFilter, setDexFormFilter] = useState<'All' | 'Base' | 'Alolan' | 'Galarian' | 'Hisuian' | 'Paldean'>('All');
  const [dexPage, setDexPage] = useState(0);
  const [dexPreviewShiny, setDexPreviewShiny] = useState(false);
  const [dexSearch, setDexSearch] = useState('');
  const [selectedDexId, setSelectedDexId] = useState<number>(save.party[0]?.speciesId ?? 1);
  const [selectedItemForUse, setSelectedItemForUse] = useState<string | null>(null);
  const [recentItemFeedback, setRecentItemFeedback] = useState<{ uid: string; text: string } | null>(null);
  const [boxPage, setBoxPage] = useState(0);
  const [breedParentAIdx, setBreedParentAIdx] = useState(0);
  const [breedParentBIdx, setBreedParentBIdx] = useState(1);
  const [evolutionEvent, setEvolutionEvent] = useState<EvolutionEventData | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 3800);
  };

  const flashItemFeedback = (uid: string, text: string) => {
    setRecentItemFeedback({ uid, text });
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setRecentItemFeedback(null), 2400);
  };

  const filteredDex = useMemo(() => {
    const q = dexSearch.trim().toLowerCase();
    return MONSTER_SPECIES.filter((sp) => {
      if (regionFilter !== 'All' && sp.region !== regionFilter) {
        return false;
      }
      if (rarityFilter !== 'All' && sp.rarity !== rarityFilter) {
        return false;
      }
      if (dexFormFilter === 'Base' && sp.formTag) {
        return false;
      }
      if (dexFormFilter !== 'All' && dexFormFilter !== 'Base' && sp.formTag !== dexFormFilter) {
        return false;
      }
      if (dexFilter !== 'All' && sp.element !== dexFilter && sp.secondaryElement !== dexFilter) {
        return false;
      }
      if (q && !sp.name.toLowerCase().includes(q) && !sp.dexNumber.includes(q)) {
        return false;
      }
      return true;
    });
  }, [dexFilter, regionFilter, rarityFilter, dexFormFilter, dexSearch]);

  const ownedShinySpecies = useMemo(() => {
    const s = new Set<number>();
    for (const m of save.party) if (m.isShiny) s.add(m.speciesId);
    for (const m of save.storageBox) if (m.isShiny) s.add(m.speciesId);
    return s;
  }, [save.party, save.storageBox]);

  const setLeadMonster = (idx: number) => {
    if (idx === 0 || idx >= save.party.length) return;
    soundEngine.playUiClick();
    onUpdateSave((prev) => {
      const next = [...prev.party];
      const [picked] = next.splice(idx, 1);
      next.unshift(picked);
      return { ...prev, party: next };
    });
    setSelectedPartyIdx(0);
    showNotice(`${SPECIES_BY_ID[save.party[idx].speciesId].name} is now your lead partner!`);
  };

  const handleUseBagItemOnParty = (itemId: string, partyIdx: number) => {
    const item = ITEMS[itemId];
    const mon = save.party[partyIdx];
    if (!item || !mon) return;
    const sp = SPECIES_BY_ID[mon.speciesId];
    const slotQty = save.inventory.find((s) => s.itemId === itemId)?.quantity ?? 0;
    if (slotQty <= 0) {
      setSelectedItemForUse(null);
      showNotice(`No ${item.name} left in Bag.`);
      return;
    }

    const consumeAndKeepPicker = () => {
      if (slotQty <= 1) setSelectedItemForUse(null);
    };

    // Rare Candy (exact +1 level, resets EXP bar cleanly)
    if (isRareCandyItem(item)) {
      const check = canUseItemOnMonster(item, mon);
      if (!check.valid) {
        showNotice(`${sp.name}: ${check.reason ?? 'Cannot use Rare Candy.'}`);
        return;
      }
      soundEngine.playLevelUp();
      const prevLevel = mon.level;
      const prevMaxHp = mon.maxHp;
      const res = applyExpAndLevelUp(mon, 0, { timeOfDay, exactLevelUp: true });
      const targetUid = mon.uid;
      onUpdateSave((prev) => ({
        ...prev,
        party: prev.party.map((m) => (m.uid === targetUid ? res.updated : m)),
        inventory: prev.inventory
          .map((s) => (s.itemId === itemId ? { ...s, quantity: s.quantity - 1 } : s))
          .filter((s) => s.quantity > 0),
      }));
      flashItemFeedback(targetUid, `Lv.${prevLevel} → Lv.${res.newLevel}!`);
      consumeAndKeepPicker();
      if (res.pendingEvolution) {
        setSelectedItemForUse(null);
        setEvolutionEvent({
          targetUid: res.updated.uid,
          fromSpeciesId: res.pendingEvolution.fromSpeciesId,
          toSpeciesId: res.pendingEvolution.toSpeciesId,
          isShiny: res.updated.isShiny,
          learnedMoves: res.learnedMoves,
          reason: `Rare Candy raised ${sp.name} to Lv.${res.newLevel}!`,
          requireConfirm: true,
        });
      } else {
        showNotice(
          `${sp.name} leveled up: Lv.${prevLevel} → Lv.${res.newLevel}! (Max HP ${prevMaxHp} → ${res.updated.maxHp})${
            res.learnedMoves.length ? ` Learned ${res.learnedMoves.join(', ')}!` : ''
          }`
        );
      }
      return;
    }

    // Evolution Stones
    if (item.category === 'evolution') {
      const evoRes = evolveMonsterWithItem(mon, itemId);
      if (!evoRes) {
        showNotice(`${sp.name} cannot evolve with ${item.name}.`);
        return;
      }
      const targetUid = mon.uid;
      onUpdateSave((prev) => ({
        ...prev,
        party: prev.party.map((m) => (m.uid === targetUid ? evoRes.updated : m)),
        caughtSpecies: Array.from(new Set([...prev.caughtSpecies, evoRes.evolvedTo.id])),
        seenSpecies: Array.from(new Set([...prev.seenSpecies, evoRes.evolvedTo.id])),
        inventory: prev.inventory
          .map((s) => (s.itemId === itemId ? { ...s, quantity: s.quantity - 1 } : s))
          .filter((s) => s.quantity > 0),
      }));
      setSelectedItemForUse(null);
      setEvolutionEvent({
        fromSpeciesId: evoRes.evolvedFrom.id,
        toSpeciesId: evoRes.evolvedTo.id,
        isShiny: evoRes.updated.isShiny,
        learnedMoves: evoRes.learnedMoves,
        reason: `Used ${item.name} on ${evoRes.evolvedFrom.name}!`,
        requireConfirm: false,
      });
      return;
    }

    const check = canUseItemOnMonster(item, mon);
    if (!check.valid) {
      showNotice(`${sp.name}: ${check.reason ?? 'Item would have no effect.'}`);
      return;
    }

    soundEngine.playHeal();
    const prevHp = mon.currentHp;
    const applied = applyHealingItemToMonster(item, mon);
    const targetUid = mon.uid;
    onUpdateSave((prev) => ({
      ...prev,
      party: prev.party.map((m) => (m.uid === targetUid ? applied.updated : m)),
      inventory: prev.inventory
        .map((s) => (s.itemId === itemId ? { ...s, quantity: s.quantity - 1 } : s))
        .filter((s) => s.quantity > 0),
    }));
    const badgeParts: string[] = [];
    if (applied.hpRestored > 0) badgeParts.push(`+${applied.hpRestored} HP`);
    if (applied.statusCured) badgeParts.push('Cured!');
    flashItemFeedback(targetUid, badgeParts.join(' · ') || 'Used!');
    consumeAndKeepPicker();
    showNotice(
      `Used ${item.name} on ${sp.name}!${
        applied.hpRestored > 0
          ? ` HP ${prevHp} → ${applied.updated.currentHp}/${applied.updated.maxHp} (+${applied.hpRestored})`
          : ''
      }${applied.statusCured ? ' (Status cured!)' : ''}`
    );
  };

  const movePartyToBox = (idx: number) => {
    if (save.party.length <= 1) {
      showNotice('You must keep at least 1 Pokémon in your active party!');
      return;
    }
    const target = save.party[idx];
    const sp = SPECIES_BY_ID[target.speciesId];
    soundEngine.playUiClick();
    onUpdateSave((prev) => {
      const nextParty = [...prev.party];
      const [removed] = nextParty.splice(idx, 1);
      if (!removed) return prev;
      return { ...prev, party: nextParty, storageBox: [removed, ...prev.storageBox] };
    });
    if (selectedPartyIdx >= save.party.length - 1) {
      setSelectedPartyIdx(Math.max(0, save.party.length - 2));
    }
    showNotice(`Sent ${sp?.name ?? 'Pokémon'} to PC Storage Box.`);
  };

  const moveBoxToParty = (boxIdx: number) => {
    if (save.party.length >= 6) {
      showNotice('Party is full (max 6)! Deposit a Pokémon first.');
      return;
    }
    const target = save.storageBox[boxIdx];
    if (!target) return;
    const sp = SPECIES_BY_ID[target.speciesId];
    soundEngine.playUiClick();
    onUpdateSave((prev) => {
      if (prev.party.length >= 6) return prev;
      const nextBox = [...prev.storageBox];
      const [picked] = nextBox.splice(boxIdx, 1);
      if (!picked) return prev;
      return { ...prev, party: [...prev.party, picked], storageBox: nextBox };
    });
    showNotice(`Added ${sp?.name ?? 'Pokémon'} to your Party!`);
  };

  const getQuestProgress = (qId: string): { done: boolean; progressText: string } => {
    const q = QUESTS.find((x) => x.id === qId);
    if (!q) return { done: false, progressText: '' };
    if (q.type === 'catch_count') {
      const target = Number(q.targetValue);
      const curr = save.caughtSpecies.length;
      return { done: curr >= target, progressText: `${Math.min(curr, target)}/${target} Caught` };
    }
    if (q.type === 'defeat_trainer') {
      const won = save.defeatedTrainers.includes(String(q.targetValue));
      return { done: won, progressText: won ? 'Completed' : 'In Progress' };
    }
    if (q.type === 'collect_badges') {
      const target = Number(q.targetValue);
      return { done: save.badges.length >= target, progressText: `${save.badges.length}/${target} Badges` };
    }
    return { done: false, progressText: '' };
  };

  const claimQuestReward = (qId: string) => {
    const q = QUESTS.find((x) => x.id === qId);
    if (!q || save.completedQuests.includes(qId)) return;
    soundEngine.playLevelUp();
    onUpdateSave((prev) => {
      const nextInv = prev.inventory.map((s) => ({ ...s }));
      for (const reward of q.rewardItems) {
        const existing = nextInv.find((s) => s.itemId === reward.itemId);
        if (existing) existing.quantity += reward.quantity;
        else nextInv.push({ ...reward });
      }
      return {
        ...prev,
        gold: prev.gold + q.rewardGold,
        inventory: nextInv,
        completedQuests: [...prev.completedQuests, qId],
      };
    });
    showNotice(`Quest complete! +${q.rewardGold}G and rewards added to Bag!`);
  };

  const handleEquipHeldItem = (monUid: string, nextItemId: string) => {
    const mon = save.party.find((m) => m.uid === monUid);
    if (!mon) return;
    const prevItemId = mon.heldItemId;
    if ((prevItemId ?? '') === nextItemId) return;

    soundEngine.playUiClick();
    onUpdateSave((prev) => {
      const nextInv = prev.inventory.map((s) => ({ ...s }));
      if (prevItemId) {
        const ex = nextInv.find((s) => s.itemId === prevItemId);
        if (ex) ex.quantity += 1;
        else nextInv.push({ itemId: prevItemId, quantity: 1 });
      }
      if (nextItemId) {
        const targetSlot = nextInv.find((s) => s.itemId === nextItemId);
        if (!targetSlot || targetSlot.quantity <= 0) return prev;
        targetSlot.quantity -= 1;
      }
      return {
        ...prev,
        inventory: nextInv.filter((s) => s.quantity > 0),
        party: prev.party.map((m) =>
          m.uid === monUid ? { ...m, heldItemId: nextItemId || undefined } : m
        ),
      };
    });
    const spName = SPECIES_BY_ID[mon.speciesId]?.name ?? 'Pokémon';
    showNotice(
      nextItemId
        ? `${spName} equipped ${ITEMS[nextItemId]?.name ?? nextItemId}!`
        : `${spName} unequipped ${ITEMS[prevItemId ?? '']?.name ?? 'held item'}.`
    );
  };

  const handlePetMonster = (monUid: string) => {
    const mon = save.party.find((m) => m.uid === monUid);
    if (!mon) return;
    const sp = SPECIES_BY_ID[mon.speciesId];
    soundEngine.playCry(sp.id, sp.element);
    onUpdateSave((prev) => ({
      ...prev,
      party: prev.party.map((m) =>
        m.uid === monUid
          ? {
              ...m,
              friendship: Math.min(255, (m.friendship ?? 70) + 10),
              affection: Math.min(100, (m.affection ?? 0) + 12),
            }
          : m
      ),
    }));
    showNotice(`${sp.name} loved the attention! (+10 Friendship, +12 Affection)`);
  };

  const handleClaimAchievement = (achId: string) => {
    const ach = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach || (save.claimedAchievements ?? []).includes(achId)) return;
    if (ach.getProgress(save) < ach.goal) return;
    soundEngine.playLevelUp();
    onUpdateSave((prev) => {
      const nextInv = prev.inventory.map((s) => ({ ...s }));
      for (const reward of ach.rewardItems) {
        const existing = nextInv.find((s) => s.itemId === reward.itemId);
        if (existing) existing.quantity += reward.quantity;
        else nextInv.push({ ...reward });
      }
      return {
        ...prev,
        gold: prev.gold + ach.rewardGold,
        inventory: nextInv,
        claimedAchievements: [...(prev.claimedAchievements ?? []), achId],
      };
    });
    showNotice(`Achievement unlocked: ${ach.title}! +${ach.rewardGold.toLocaleString()}G & rewards!`);
  };

  const handleCreateEgg = () => {
    if (save.party.length < 2) {
      showNotice('You need at least 2 Pokémon in your Party to breed an Egg.');
      return;
    }
    if ((save.eggs ?? []).length >= 6) {
      showNotice('Day Care incubator is full (max 6 eggs). Hatch one first!');
      return;
    }
    const idxA = Math.min(breedParentAIdx, save.party.length - 1);
    const idxB = Math.min(breedParentBIdx, save.party.length - 1);
    if (idxA === idxB) {
      showNotice('Choose two different Pokémon as parents.');
      return;
    }
    const parentA = save.party[idxA];
    const parentB = save.party[idxB];
    const egg = createBreedingEgg(parentA, parentB);
    soundEngine.playHeal();
    onUpdateSave((prev) => ({
      ...prev,
      eggs: [...(prev.eggs ?? []), egg],
    }));
    const childName = SPECIES_BY_ID[egg.speciesId]?.name ?? 'Pokémon';
    showNotice(`New ${childName} Egg placed in Day Care! Walk or incubate to hatch it.`);
  };

  const handleQuickIncubateEgg = (eggId: string) => {
    const cost = 100;
    if (save.gold < cost) {
      showNotice('Need 100G for Quick Incubate!');
      return;
    }
    soundEngine.playUiClick();
    onUpdateSave((prev) => ({
      ...prev,
      gold: prev.gold - cost,
      eggs: (prev.eggs ?? []).map((e) =>
        e.id === eggId ? { ...e, stepsRemaining: Math.max(0, e.stepsRemaining - 20) } : e
      ),
    }));
    showNotice('Egg warmed up! -20 steps remaining.');
  };

  const handleHatchEgg = (egg: PokemonEgg) => {
    if (egg.stepsRemaining > 0) return;
    const sp = SPECIES_BY_ID[egg.speciesId];
    if (!sp) return;
    const hatched = createMonsterInstance(egg.speciesId, 5, save.zoneId, 'egg');
    hatched.isShiny = Math.random() < egg.shinyChance;
    hatched.friendship = 120;
    hatched.affection = 30;
    if (egg.ivBonus && egg.ivBonus > 1.001) {
      const m = egg.ivBonus;
      hatched.stats = {
        hp: Math.round(hatched.stats.hp * m),
        atk: Math.round(hatched.stats.atk * m),
        def: Math.round(hatched.stats.def * m),
        spAtk: Math.round(hatched.stats.spAtk * m),
        spDef: Math.round(hatched.stats.spDef * m),
        spd: Math.round(hatched.stats.spd * m),
      };
      hatched.maxHp = hatched.stats.hp;
      hatched.currentHp = hatched.maxHp;
    }
    const inheritedMoves = egg.inheritedMoveIds
      .filter((id) => Boolean(MOVES[id]))
      .slice(0, 4)
      .map((id) => ({
        moveId: id,
        pp: MOVES[id].maxPp,
        maxPp: MOVES[id].maxPp,
      }));
    if (inheritedMoves.length > 0) {
      hatched.moves = inheritedMoves;
    }
    soundEngine.playEggHatch();
    const goesToParty = save.party.length < 6;
    onUpdateSave((prev) => ({
      ...prev,
      eggs: (prev.eggs ?? []).filter((e) => e.id !== egg.id),
      eggsHatched: (prev.eggsHatched ?? 0) + 1,
      party: goesToParty ? [...prev.party, hatched] : prev.party,
      storageBox: goesToParty ? prev.storageBox : [hatched, ...prev.storageBox],
      caughtSpecies: Array.from(new Set([...prev.caughtSpecies, hatched.speciesId])),
      seenSpecies: Array.from(new Set([...prev.seenSpecies, hatched.speciesId])),
    }));
    showNotice(
      `Congratulations! ${hatched.isShiny ? 'SHINY ' : ''}${sp.name} hatched from the Egg${
        goesToParty ? ' and joined your Party!' : ' and was sent to PC Box!'
      }`
    );
  };

  const renderEvolutionSummary = (speciesId: number) => {
    const sp = SPECIES_BY_ID[speciesId];
    if (!sp) return null;
    const chain = getEvolutionChain(speciesId);
    const hasNext = Boolean((sp.evolutions && sp.evolutions.length > 0) || sp.evolvesTo);
    const stageLabel = hasNext ? `Stage ${sp.stage}` : `Stage ${sp.stage} · Final Stage`;
    const formatRule = (rule?: {
      level?: number;
      item?: string;
      friendship?: number;
      timeOfDay?: 'Day' | 'Night';
      location?: string;
      condition?: string;
    }) => {
      if (!rule) return '';
      if (rule.item) return ITEMS[rule.item]?.name ?? rule.item;
      if (rule.location) return `At ${ZONES[rule.location as ZoneId]?.name ?? rule.location}`;
      if (rule.friendship) return `Friendship ${rule.friendship}${rule.timeOfDay ? ` (${rule.timeOfDay})` : ''}`;
      if (rule.level) return `Lv.${rule.level}${rule.timeOfDay ? ` (${rule.timeOfDay})` : ''}`;
      return rule.condition ?? '';
    };

    return (
      <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-slate-200">Evolution Chain</span>
          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
            {stageLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {chain.stages.map((layer, layerIdx) => (
            <div key={layerIdx} className="flex items-center gap-1.5">
              {layerIdx > 0 && <span className="text-slate-500 font-bold">→</span>}
              <div className="flex flex-wrap gap-1.5">
                {layer.map((node) => {
                  const nSp = SPECIES_BY_ID[node.speciesId];
                  if (!nSp) return null;
                  const isCurrent = node.speciesId === speciesId;
                  const req = formatRule(node.rule);
                  return (
                    <button
                      key={node.speciesId}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setSelectedDexId(nSp.id);
                      }}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <PokemonSprite speciesId={nSp.id} variant="icon" alt={nSp.name} className="w-6 h-6 shrink-0" />
                      <div className="text-left leading-tight">
                        <div className="text-[11px] font-bold">{nSp.name}</div>
                        {req && <div className="text-[9px] text-slate-400">{req}</div>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const totalBoxes = Math.max(4, Math.ceil(save.storageBox.length / BOX_CAPACITY) + 1);
  const safeBoxPage = Math.min(boxPage, totalBoxes - 1);
  const currentBoxStart = safeBoxPage * BOX_CAPACITY;
  const currentBoxMonsters = save.storageBox.slice(currentBoxStart, currentBoxStart + BOX_CAPACITY);

  const activeEggs = save.eggs ?? [];
  const tabs: Array<{ id: MenuTab; label: string }> = [
    { id: 'team', label: `Party (${save.party.length}/6)` },
    { id: 'dex', label: `Pokédex (${save.caughtSpecies.length}/${MONSTER_SPECIES.length})` },
    { id: 'bag', label: 'Bag' },
    { id: 'map', label: 'Regions Map' },
    { id: 'quests', label: `Badges & Profile (${save.badges.length}/8)` },
    { id: 'daycare', label: `Day Care (${activeEggs.length})` },
    { id: 'box', label: `PC Boxes (${save.storageBox.length})` },
    { id: 'settings', label: 'Save & Settings' },
  ];

  const selectedMon: MonsterInstance | undefined = save.party[selectedPartyIdx] ?? save.party[0];
  const selectedDexSpecies = SPECIES_BY_ID[selectedDexId] ?? MONSTER_SPECIES[0];

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/90 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header & Tabs */}
        <div className="bg-slate-950 border-b border-slate-800 px-5 pt-4 pb-3 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <h2 className="font-display font-bold text-xl text-slate-50">Trainer Menu</h2>
              <span className="font-mono-num text-xs text-amber-300 font-semibold">
                {save.gold.toLocaleString()} G
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onSaveGame();
                  showNotice('Progress saved to browser storage!');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                Save Game
              </button>
              <button
                onClick={onClose}
                aria-label="Close Menu"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  soundEngine.playUiClick();
                  setTab(t.id);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  tab === t.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <div className="bg-emerald-500/20 border-b border-emerald-500/40 px-5 py-2 text-xs font-semibold text-emerald-200">
            {notice}
          </div>
        )}

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TEAM TAB */}
          {tab === 'team' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5">
                <div className="text-xs text-slate-300">
                  <strong className="text-slate-100 font-display">EXP Share:</strong>{' '}
                  {settings.expShareEnabled
                    ? 'ON — Active Pokémon gains 100% EXP; conscious party earns 50% EXP.'
                    : 'OFF — Only the active Pokémon earns battle EXP.'}
                </div>
                <button
                  onClick={() => {
                    soundEngine.playUiClick();
                    onUpdateSettings({ ...settings, expShareEnabled: !settings.expShareEnabled });
                  }}
                  className={`px-3 py-1 rounded-lg border text-xs font-display font-bold cursor-pointer ${
                    settings.expShareEnabled
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  EXP Share: {settings.expShareEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-2.5">
                {save.party.map((mon, idx) => {
                  const sp = SPECIES_BY_ID[mon.speciesId];
                  const active = idx === selectedPartyIdx;
                  return (
                    <button
                      key={mon.uid}
                      onClick={() => setSelectedPartyIdx(idx)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                        active
                          ? 'bg-slate-800 border-amber-400'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <PokemonSprite
                        speciesId={sp.id}
                        variant="icon"
                        shiny={mon.isShiny}
                        alt={sp.name}
                        className="w-12 h-12 animate-float-slow shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-display font-bold text-sm text-slate-100 truncate">
                            {sp.name} {idx === 0 && <span className="text-amber-300 text-xs">· Lead</span>}
                          </span>
                          <span className="font-mono-num text-xs text-slate-300">Lv.{mon.level}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden my-1.5">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${Math.max(0, (mon.currentHp / mon.maxHp) * 100)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] font-mono-num text-slate-400">
                          <span>
                            {sp.element}
                            {sp.secondaryElement ? `/${sp.secondaryElement}` : ''}
                          </span>
                          <span>
                            HP {mon.currentHp}/{mon.maxHp}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedMon && (
                <div className="lg:col-span-7 bg-slate-950/70 border border-slate-800 rounded-xl p-5 space-y-4">
                  {(() => {
                    const sp = SPECIES_BY_ID[selectedMon.speciesId];
                    const meta = ELEMENT_META[sp.element];
                    return (
                      <>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <PokemonSprite
                              speciesId={sp.id}
                              variant="artwork"
                              shiny={selectedMon.isShiny}
                              alt={sp.name}
                              className="w-24 h-24 animate-float-slow bg-slate-900 rounded-xl p-2 border border-slate-800 shrink-0"
                            />
                            <div>
                              <h3 className="font-display font-bold text-xl text-slate-50">
                                #{sp.dexNumber} {sp.name}
                              </h3>
                              <div className="text-xs text-slate-400 mt-0.5">
                                <span className={meta.text}>{sp.element}</span>
                                {sp.secondaryElement && (
                                  <span className={ELEMENT_META[sp.secondaryElement].text}> / {sp.secondaryElement}</span>
                                )}{' '}
                                · {sp.region} · {sp.rarity}
                              </div>
                              <div className="text-xs text-slate-300 mt-1">
                                Ability: <span className="text-amber-300 font-semibold">{sp.ability.name}</span> —{' '}
                                {sp.ability.description}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col gap-2">
                            {selectedPartyIdx !== 0 && (
                              <button
                                onClick={() => setLeadMonster(selectedPartyIdx)}
                                className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                              >
                                Set Lead Partner
                              </button>
                            )}
                            <button
                              onClick={() => soundEngine.playCry(sp.id, sp.element)}
                              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <Volume2 className="w-3.5 h-3.5" /> Cry
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-6 gap-2 text-center font-mono-num text-xs">
                          <div className="bg-slate-900 rounded-lg p-2">
                            <div className="text-slate-500">HP</div>
                            <div className="font-bold text-slate-100">{selectedMon.maxHp}</div>
                          </div>
                          <div className="bg-slate-900 rounded-lg p-2">
                            <div className="text-slate-500">ATK</div>
                            <div className="font-bold text-slate-100">{selectedMon.stats.atk}</div>
                          </div>
                          <div className="bg-slate-900 rounded-lg p-2">
                            <div className="text-slate-500">DEF</div>
                            <div className="font-bold text-slate-100">{selectedMon.stats.def}</div>
                          </div>
                          <div className="bg-slate-900 rounded-lg p-2">
                            <div className="text-slate-500">SP.A</div>
                            <div className="font-bold text-slate-100">{selectedMon.stats.spAtk}</div>
                          </div>
                          <div className="bg-slate-900 rounded-lg p-2">
                            <div className="text-slate-500">SP.D</div>
                            <div className="font-bold text-slate-100">{selectedMon.stats.spDef ?? selectedMon.stats.def}</div>
                          </div>
                          <div className="bg-slate-900 rounded-lg p-2">
                            <div className="text-slate-500">SPD</div>
                            <div className="font-bold text-slate-100">{selectedMon.stats.spd}</div>
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-semibold text-slate-400 mb-2">Known Moves</div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {selectedMon.moves.map((slot) => {
                              const mv = MOVES[slot.moveId];
                              if (!mv) return null;
                              return (
                                <div key={slot.moveId} className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                                  <div className="flex justify-between text-xs font-bold text-slate-100">
                                    <span>
                                      {mv.name}
                                      {mv.priority && mv.priority > 0 ? (
                                        <span className="ml-1 text-[10px] text-amber-300">+{mv.priority} PRI</span>
                                      ) : null}
                                    </span>
                                    <span className="font-mono-num text-slate-400">
                                      PP {slot.pp}/{slot.maxPp}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-400 mt-0.5">
                                    <span className={ELEMENT_META[mv.element].text}>{mv.element}</span> ·{' '}
                                    {mv.category} · {mv.power > 0 ? `Power ${mv.power}` : 'Status'}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div>
                            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                              <span>
                                EXP:{' '}
                                <span className="font-mono-num text-slate-200">
                                  {selectedMon.level >= 100
                                    ? 'MAX LEVEL'
                                    : `${selectedMon.exp}/${selectedMon.nextLevelExp}`}
                                </span>
                              </span>
                              <span className="font-mono-num text-[11px] text-sky-300">
                                {selectedMon.level >= 100
                                  ? '100%'
                                  : `${Math.min(
                                      100,
                                      Math.round(
                                        (selectedMon.exp / Math.max(1, selectedMon.nextLevelExp)) * 100
                                      )
                                    )}%`}
                              </span>
                            </div>
                            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-sky-400 transition-all duration-300"
                                style={{
                                  width: `${
                                    selectedMon.level >= 100
                                      ? 100
                                      : Math.min(
                                          100,
                                          Math.max(
                                            0,
                                            (selectedMon.exp / Math.max(1, selectedMon.nextLevelExp)) * 100
                                          )
                                        )
                                  }%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                            <span>
                              Friendship:{' '}
                              <span className="font-mono-num text-rose-300">
                                ♥ {selectedMon.friendship ?? 70}
                              </span>
                            </span>
                            <span>
                              Affection:{' '}
                              <span className="font-mono-num text-pink-300">
                                ★ {selectedMon.affection ?? 0}/100
                              </span>
                            </span>
                            {selectedMon.status !== 'None' && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                                {selectedMon.status}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handlePetMonster(selectedMon.uid)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 font-bold text-[11px] cursor-pointer"
                            >
                              <Heart className="w-3 h-3" /> Pet / Play
                            </button>
                          </div>

                          {/* Mega / G-Max eligibility + Held Item equip */}
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                              {getAvailableMegaForms(sp.id).length > 0 && (
                                <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-cyan-300">
                                  Mega Eligible ({getAvailableMegaForms(sp.id).length})
                                </span>
                              )}
                              {GIGANTAMAX_FORMS[sp.id] && (
                                <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-300">
                                  Gigantamax Form
                                </span>
                              )}
                              {selectedMon.isShiny && (
                                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300">
                                  Shiny
                                </span>
                              )}
                            </div>
                            <label className="flex items-center gap-2 text-xs text-slate-300">
                              <span className="text-slate-400 text-[11px]">Held Item:</span>
                              <select
                                value={selectedMon.heldItemId ?? ''}
                                onChange={(e) => handleEquipHeldItem(selectedMon.uid, e.target.value)}
                                className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-700 text-xs text-amber-200"
                              >
                                <option value="">None</option>
                                {selectedMon.heldItemId && (
                                  <option value={selectedMon.heldItemId}>
                                    {ITEMS[selectedMon.heldItemId]?.name ?? selectedMon.heldItemId} (Equipped)
                                  </option>
                                )}
                                {save.inventory
                                  .filter((s) => ITEMS[s.itemId]?.category === 'held' && s.itemId !== selectedMon.heldItemId)
                                  .map((s) => (
                                    <option key={s.itemId} value={s.itemId}>
                                      {ITEMS[s.itemId].name} (×{s.quantity})
                                    </option>
                                  ))}
                              </select>
                            </label>
                          </div>
                          {(() => {
                            const readyEvo = findPendingEvolution(selectedMon, timeOfDay, save.zoneId);
                            if (!readyEvo) return null;
                            const targetSp = SPECIES_BY_ID[readyEvo.toSpeciesId];
                            return (
                              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/70">
                                <div className="text-xs text-amber-200">
                                  <strong>{sp.name}</strong> is ready to evolve into{' '}
                                  <strong className="text-white">{targetSp?.name}</strong>! ({readyEvo.reason})
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playUiClick();
                                    setEvolutionEvent({
                                      targetUid: selectedMon.uid,
                                      fromSpeciesId: readyEvo.fromSpeciesId,
                                      toSpeciesId: readyEvo.toSpeciesId,
                                      isShiny: selectedMon.isShiny,
                                      learnedMoves: [],
                                      reason: readyEvo.reason,
                                      requireConfirm: true,
                                    });
                                  }}
                                  className="px-3 py-1 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                                >
                                  Evolve Now
                                </button>
                              </div>
                            );
                          })()}
                          {renderEvolutionSummary(sp.id)}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
              </div>
            </div>
          )}

          {/* POKÉDEX (FULL GEN 1-9 NATIONAL DEX + REGIONAL FORMS) */}
          {tab === 'dex' && (() => {
            const DEX_PAGE_SIZE = 60;
            const totalDexPages = Math.max(1, Math.ceil(filteredDex.length / DEX_PAGE_SIZE));
            const safeDexPage = Math.min(dexPage, totalDexPages - 1);
            const pagedDex = filteredDex.slice(safeDexPage * DEX_PAGE_SIZE, (safeDexPage + 1) * DEX_PAGE_SIZE);
            const selHasShiny = ownedShinySpecies.has(selectedDexSpecies.id);

            const claimedCol = save.claimedCollectionRewards ?? [];
            const shinyCount = [...save.party, ...save.storageBox].filter((m) => m.isShiny).length;
            const legendCaught = save.caughtSpecies.filter((id) =>
              Boolean(SPECIES_BY_ID[id]?.isLegendary || SPECIES_BY_ID[id]?.isMythical)
            ).length;

            return (
              <div className="space-y-4">
                {/* Collection Milestones Summary Strip */}
                <div className="rounded-xl p-3 bg-slate-950/85 border border-slate-800 space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="rounded-lg bg-slate-900 border border-slate-800 p-2">
                      <div className="text-[10px] text-slate-400">National Dex</div>
                      <div className="font-mono-num font-bold text-sm text-sky-300">
                        {save.caughtSpecies.length}/{MONSTER_SPECIES.length}
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-900 border border-slate-800 p-2">
                      <div className="text-[10px] text-slate-400">Shinies Owned</div>
                      <div className="font-mono-num font-bold text-sm text-amber-300">{shinyCount}</div>
                    </div>
                    <div className="rounded-lg bg-slate-900 border border-slate-800 p-2">
                      <div className="text-[10px] text-slate-400">Legendaries</div>
                      <div className="font-mono-num font-bold text-sm text-fuchsia-300">{legendCaught}</div>
                    </div>
                    <div className="rounded-lg bg-slate-900 border border-slate-800 p-2">
                      <div className="text-[10px] text-slate-400">Regions Unlocked</div>
                      <div className="font-mono-num font-bold text-sm text-emerald-300">
                        {WORLD_REGION_ORDER.length}/9
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {COLLECTION_MILESTONES.map((ms) => {
                      const val = ms.getValue(save);
                      const done = val >= ms.goal;
                      const claimed = claimedCol.includes(ms.id);
                      if (claimed) return null;
                      return (
                        <button
                          key={ms.id}
                          type="button"
                          disabled={!done}
                          onClick={() => {
                            if (!done) return;
                            soundEngine.playLevelUp();
                            onUpdateSave((prev) => {
                              const nextInv = [...prev.inventory];
                              for (const ri of ms.rewardItems) {
                                const slot = nextInv.find((s) => s.itemId === ri.itemId);
                                if (slot) slot.quantity += ri.quantity;
                                else nextInv.push({ ...ri });
                              }
                              return {
                                ...prev,
                                gold: prev.gold + ms.rewardGold,
                                inventory: nextInv,
                                claimedCollectionRewards: [...(prev.claimedCollectionRewards ?? []), ms.id],
                              };
                            });
                            showNotice(`Claimed ${ms.label} (+${ms.rewardGold.toLocaleString()}G)!`);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                            done
                              ? 'bg-emerald-400 text-slate-950 border-emerald-200 cursor-pointer animate-pulse'
                              : 'bg-slate-900 text-slate-400 border-slate-800 cursor-default'
                          }`}
                        >
                          {ms.label} ({Math.min(val, ms.goal)}/{ms.goal}){done ? ' · CLAIM!' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={dexSearch}
                      onChange={(e) => {
                        setDexSearch(e.target.value);
                        setDexPage(0);
                      }}
                      placeholder={`Search ${MONSTER_SPECIES.length} Pokémon by name or #...`}
                      className="flex-1 min-w-[150px] px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                    />
                    <select
                      value={regionFilter}
                      onChange={(e) => {
                        setRegionFilter(e.target.value as RegionName | 'All');
                        setDexPage(0);
                      }}
                      className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100"
                    >
                      <option value="All">All Regions</option>
                      {REGIONS.map((reg) => (
                        <option key={reg} value={reg}>
                          {reg}
                        </option>
                      ))}
                    </select>
                    <select
                      value={dexFilter}
                      onChange={(e) => {
                        setDexFilter(e.target.value as ElementType | 'All');
                        setDexPage(0);
                      }}
                      className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100"
                    >
                      <option value="All">All Types</option>
                      {ELEMENTS.map((el) => (
                        <option key={el} value={el}>
                          {el}
                        </option>
                      ))}
                    </select>
                    <select
                      value={rarityFilter}
                      onChange={(e) => {
                        setRarityFilter(e.target.value);
                        setDexPage(0);
                      }}
                      className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100"
                    >
                      <option value="All">All Rarity</option>
                      <option value="Common">Common</option>
                      <option value="Uncommon">Uncommon</option>
                      <option value="Rare">Rare</option>
                      <option value="Epic">Epic</option>
                      <option value="Legendary">Legendary</option>
                    </select>
                    <select
                      value={dexFormFilter}
                      onChange={(e) => {
                        setDexFormFilter(e.target.value as typeof dexFormFilter);
                        setDexPage(0);
                      }}
                      className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100"
                    >
                      <option value="All">All Forms</option>
                      <option value="Base">Base Forms</option>
                      <option value="Alolan">Alolan</option>
                      <option value="Galarian">Galarian</option>
                      <option value="Hisuian">Hisuian</option>
                      <option value="Paldean">Paldean</option>
                    </select>
                  </div>

                  {/* Pagination bar */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Showing <strong className="text-slate-200">{pagedDex.length}</strong> of{' '}
                      <strong className="text-amber-300">{filteredDex.length}</strong> species
                      {ownedShinySpecies.size > 0 && (
                        <span className="ml-2 text-amber-300">· ★ {ownedShinySpecies.size} Shiny Owned</span>
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeDexPage <= 0}
                        onClick={() => setDexPage((p) => Math.max(0, p - 1))}
                        className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 disabled:opacity-40 text-slate-200 font-bold cursor-pointer"
                      >
                        Prev
                      </button>
                      <span className="font-mono-num">
                        {safeDexPage + 1}/{totalDexPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeDexPage >= totalDexPages - 1}
                        onClick={() => setDexPage((p) => Math.min(totalDexPages - 1, p + 1))}
                        className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 disabled:opacity-40 text-slate-200 font-bold cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[54vh] overflow-y-auto pr-1">
                    {pagedDex.map((sp) => {
                      const caught = save.caughtSpecies.includes(sp.id);
                      const seen = save.seenSpecies.includes(sp.id) || caught;
                      const isShinyOwned = ownedShinySpecies.has(sp.id);
                      const active = selectedDexId === sp.id;
                      const hasMega = getAvailableMegaForms(sp.id).length > 0;
                      const hasGmax = Boolean(GIGANTAMAX_FORMS[sp.id]);
                      return (
                        <button
                          key={sp.id}
                          onClick={() => {
                            setSelectedDexId(sp.id);
                            setDexPreviewShiny(false);
                            soundEngine.playCry(sp.id, sp.element);
                          }}
                          className={`relative p-2.5 rounded-xl border text-center cursor-pointer transition-colors ${
                            active
                              ? 'bg-slate-800 border-amber-400'
                              : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          {(hasMega || hasGmax || isShinyOwned) && (
                            <div className="absolute top-1.5 right-1.5 flex gap-0.5 text-[8px] font-black">
                              {isShinyOwned && (
                                <span className="px-1 rounded bg-amber-500/30 text-amber-200 border border-amber-400/60">
                                  ★
                                </span>
                              )}
                              {hasMega && (
                                <span className="px-1 rounded bg-cyan-500/30 text-cyan-200 border border-cyan-400/50">
                                  M
                                </span>
                              )}
                              {hasGmax && (
                                <span className="px-1 rounded bg-rose-500/30 text-rose-200 border border-rose-400/50">
                                  G
                                </span>
                              )}
                            </div>
                          )}
                          <PokemonSprite
                            speciesId={sp.id}
                            variant="icon"
                            shiny={isShinyOwned && dexPreviewShiny}
                            alt={sp.name}
                            className={`w-12 h-12 mx-auto ${seen ? '' : 'opacity-35 grayscale'}`}
                          />
                          <div className="font-mono-num text-[10px] text-slate-500">
                            #{sp.dexNumber} · {sp.formTag ?? sp.region}
                          </div>
                          <div className="text-xs font-bold text-slate-100 truncate">{sp.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {caught ? (isShinyOwned ? 'Caught ★' : 'Caught') : seen ? 'Seen' : 'Uncharted'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center gap-4">
                    <PokemonSprite
                      speciesId={selectedDexSpecies.id}
                      variant="artwork"
                      shiny={dexPreviewShiny}
                      alt={selectedDexSpecies.name}
                      className="w-28 h-28 animate-float-slow bg-slate-900 rounded-xl p-2 border border-slate-800 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-mono-num text-xs text-slate-400 flex flex-wrap items-center gap-1.5">
                        <span>#{selectedDexSpecies.dexNumber} · {selectedDexSpecies.region}</span>
                        {selectedDexSpecies.formTag && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[9px] font-bold">
                            {selectedDexSpecies.formTag}
                          </span>
                        )}
                        {selectedDexSpecies.isMythical && (
                          <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/25 text-fuchsia-300 text-[9px] font-bold">
                            Mythical
                          </span>
                        )}
                        {!selectedDexSpecies.isMythical && selectedDexSpecies.isLegendary && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-300 text-[9px] font-bold">
                            Legendary
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-xl text-slate-50 truncate">
                        {selectedDexSpecies.name}
                      </h3>
                      <div className="text-xs mt-0.5">
                        <span className={ELEMENT_META[selectedDexSpecies.element].text}>
                          {selectedDexSpecies.element}
                        </span>
                        {selectedDexSpecies.secondaryElement && (
                          <span className={ELEMENT_META[selectedDexSpecies.secondaryElement].text}>
                            {' '}
                            / {selectedDexSpecies.secondaryElement}
                          </span>
                        )}
                        <span className="text-slate-400"> · {selectedDexSpecies.rarity}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <button
                          onClick={() => soundEngine.playCry(selectedDexSpecies.id, selectedDexSpecies.element)}
                          className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-amber-300 font-semibold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Cry
                        </button>
                        <button
                          type="button"
                          onClick={() => setDexPreviewShiny((v) => !v)}
                          className={`px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                            dexPreviewShiny
                              ? 'bg-amber-400 text-slate-950 border-amber-200'
                              : 'bg-slate-900 text-amber-200 border-slate-700 hover:border-amber-400'
                          }`}
                        >
                          ★ {dexPreviewShiny ? 'Shiny View' : 'Normal View'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Height, Weight & Catch/Shiny Status */}
                  <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-xs">
                    <div className="bg-slate-900 rounded-lg p-2 border border-slate-800">
                      <div className="text-slate-500 text-[10px]">HEIGHT</div>
                      <div className="font-bold text-slate-100">
                        {selectedDexSpecies.heightM ? `${selectedDexSpecies.heightM.toFixed(1)} m` : '—'}
                      </div>
                    </div>
                    <div className="bg-slate-900 rounded-lg p-2 border border-slate-800">
                      <div className="text-slate-500 text-[10px]">WEIGHT</div>
                      <div className="font-bold text-slate-100">
                        {selectedDexSpecies.weightKg ? `${selectedDexSpecies.weightKg.toFixed(1)} kg` : '—'}
                      </div>
                    </div>
                    <div className="bg-slate-900 rounded-lg p-2 border border-slate-800">
                      <div className="text-slate-500 text-[10px]">STATUS</div>
                      <div className={`font-bold ${selHasShiny ? 'text-amber-300' : save.caughtSpecies.includes(selectedDexSpecies.id) ? 'text-emerald-300' : 'text-slate-400'}`}>
                        {selHasShiny
                          ? 'Shiny ★'
                          : save.caughtSpecies.includes(selectedDexSpecies.id)
                          ? 'Caught'
                          : save.seenSpecies.includes(selectedDexSpecies.id)
                          ? 'Seen'
                          : 'Unseen'}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">{selectedDexSpecies.description}</p>

                  <div className="text-xs text-slate-400">
                    <strong className="text-slate-200">Ability:</strong> {selectedDexSpecies.ability.name} —{' '}
                    {selectedDexSpecies.ability.description}
                  </div>

                  <div className="text-xs text-slate-400">
                    <strong className="text-slate-200">Habitats:</strong>{' '}
                    {selectedDexSpecies.habitats.map((h) => ZONES[h]?.name).filter(Boolean).join(', ')}
                  </div>

                  {renderEvolutionSummary(selectedDexSpecies.id)}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400">
                    <span>BASE STATS</span>
                    <span className="text-amber-300 font-bold">
                      BST{' '}
                      {selectedDexSpecies.baseStats.hp +
                        selectedDexSpecies.baseStats.atk +
                        selectedDexSpecies.baseStats.def +
                        selectedDexSpecies.baseStats.spAtk +
                        selectedDexSpecies.baseStats.spDef +
                        selectedDexSpecies.baseStats.spd}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 text-center font-mono-num text-xs">
                    <div className="bg-slate-900 rounded-lg p-2">
                      <div className="text-slate-500">HP</div>
                      <div className="font-bold">{selectedDexSpecies.baseStats.hp}</div>
                    </div>
                    <div className="bg-slate-900 rounded-lg p-2">
                      <div className="text-slate-500">ATK</div>
                      <div className="font-bold">{selectedDexSpecies.baseStats.atk}</div>
                    </div>
                    <div className="bg-slate-900 rounded-lg p-2">
                      <div className="text-slate-500">DEF</div>
                      <div className="font-bold">{selectedDexSpecies.baseStats.def}</div>
                    </div>
                    <div className="bg-slate-900 rounded-lg p-2">
                      <div className="text-slate-500">SP.A</div>
                      <div className="font-bold">{selectedDexSpecies.baseStats.spAtk}</div>
                    </div>
                    <div className="bg-slate-900 rounded-lg p-2">
                      <div className="text-slate-500">SP.D</div>
                      <div className="font-bold">{selectedDexSpecies.baseStats.spDef}</div>
                    </div>
                    <div className="bg-slate-900 rounded-lg p-2">
                      <div className="text-slate-500">SPD</div>
                      <div className="font-bold">{selectedDexSpecies.baseStats.spd}</div>
                    </div>
                  </div>
                </div>
              </div>
              </div>
              </div>
            );
          })()}

          {/* BAG / INVENTORY */}
          {tab === 'bag' && (
            <div className="space-y-4">
              {selectedItemForUse && (
                <div className="sticky top-0 z-20 bg-slate-950 border border-amber-400/70 rounded-xl p-4 space-y-2.5 shadow-2xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-amber-300">
                      Choose a Pokémon for {ITEMS[selectedItemForUse]?.name}{' '}
                      <span className="font-mono-num text-xs text-slate-300">
                        (×{save.inventory.find((s) => s.itemId === selectedItemForUse)?.quantity ?? 0} left)
                      </span>
                    </span>
                    <button
                      onClick={() => setSelectedItemForUse(null)}
                      className="text-xs px-2 py-1 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {save.party.map((mon, idx) => {
                      const sp = SPECIES_BY_ID[mon.speciesId];
                      const selectedDef = ITEMS[selectedItemForUse];
                      const isCandy = isRareCandyItem(selectedDef);
                      const isStone = selectedDef?.category === 'evolution' && !isCandy;
                      const evoTarget = isStone ? canEvolveWithItem(mon, selectedItemForUse) : null;
                      const check = isStone
                        ? evoTarget
                          ? { valid: true }
                          : { valid: false, reason: 'No effect' }
                        : selectedDef
                        ? canUseItemOnMonster(selectedDef, mon)
                        : { valid: false, reason: 'Invalid' };
                      const feedback = recentItemFeedback?.uid === mon.uid ? recentItemFeedback.text : null;
                      const hpPct = Math.max(0, Math.min(100, (mon.currentHp / Math.max(1, mon.maxHp)) * 100));
                      return (
                        <button
                          key={mon.uid}
                          disabled={!check.valid}
                          onClick={() => handleUseBagItemOnParty(selectedItemForUse, idx)}
                          className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                            feedback
                              ? 'bg-emerald-500/20 border-emerald-400'
                              : evoTarget
                              ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400'
                              : 'bg-slate-900 hover:bg-slate-800 border-slate-700'
                          }`}
                        >
                          <PokemonSprite
                            speciesId={sp.id}
                            variant="icon"
                            shiny={mon.isShiny}
                            alt={sp.name}
                            className="w-9 h-9 shrink-0"
                          />
                          <div className="text-xs min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-slate-100 truncate">
                                {sp.name} Lv.{mon.level}
                              </span>
                              {feedback && (
                                <span className="text-[10px] font-mono-num font-bold text-emerald-300 shrink-0">
                                  {feedback}
                                </span>
                              )}
                            </div>
                            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all duration-300 ${
                                  hpPct > 50 ? 'bg-emerald-400' : hpPct > 20 ? 'bg-amber-400' : 'bg-rose-500'
                                }`}
                                style={{ width: `${hpPct}%` }}
                              />
                            </div>
                            {isStone ? (
                              <div className={evoTarget ? 'text-amber-300 font-semibold' : 'text-slate-500'}>
                                {evoTarget ? `→ ${evoTarget.name}` : 'No effect'}
                              </div>
                            ) : (
                              <div className="font-mono-num text-[11px] text-slate-300 truncate">
                                HP {mon.currentHp}/{mon.maxHp}
                                {mon.status !== 'None' ? ` · ${mon.status}` : ''}
                                {isCandy && check.valid ? ` · Lv.${mon.level}→${mon.level + 1}` : ''}
                                {!check.valid && check.reason ? (
                                  <span className="text-slate-500"> · {check.reason}</span>
                                ) : null}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {save.inventory.map((slot) => {
                  const def = ITEMS[slot.itemId];
                  if (!def) return null;
                  const usable = def.category === 'healing' || def.category === 'evolution';
                  return (
                    <div
                      key={slot.itemId}
                      className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-display font-bold text-sm text-slate-100">{def.name}</span>
                          <span className="font-mono-num text-xs font-bold text-amber-300">×{slot.quantity}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">{def.description}</div>
                      </div>
                      {usable && (
                        <button
                          onClick={() => setSelectedItemForUse(slot.itemId)}
                          className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 cursor-pointer self-start"
                        >
                          {def.isRareCandy
                            ? 'Use Candy'
                            : def.category === 'evolution'
                            ? 'Use Stone'
                            : 'Use Item'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MAIN MAP + ALL NINE REGIONS SUB-MAPS */}
          {tab === 'map' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display font-bold text-sm sm:text-base text-slate-50">
                    Main Map &amp; All 9 Regions Sub-Maps
                  </div>
                  <div className="text-xs text-slate-400 tabular-nums mt-0.5">
                    12 Main Areas · {WORLD_REGION_ORDER.length}/9 Regions Unlocked · 109 Iconic Towns &amp; Instant Fast Travel
                  </div>
                </div>
                {onOpenWorldAtlas && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onOpenWorldAtlas(save.currentRegion ?? 'kanto', 'main_map');
                      }}
                      className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Open Main Map
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onOpenWorldAtlas(save.currentRegion ?? 'kanto', 'map');
                      }}
                      className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      All Regions Map
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onOpenWorldAtlas(save.currentRegion ?? 'kanto', 'transit');
                      }}
                      className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Transit Terminal
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {WORLD_REGION_ORDER.map((rid) => {
                  const r = NINE_REGIONS[rid];
                  const isCurrentRegion = (save.currentRegion ?? 'kanto') === rid;
                  const badges = r.gyms.filter(
                    (g) =>
                      save.badges.includes(g.badgeId) ||
                      (save.regionProgress?.[rid]?.badgesEarned ?? []).includes(g.badgeId)
                  ).length;
                  const targetZone = save.regionProgress?.[rid]?.lastZoneId ?? r.hubZoneId;
                  return (
                    <div
                      key={rid}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                        isCurrentRegion
                          ? 'bg-slate-800/90 border-amber-400'
                          : 'bg-slate-950/80 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono-num text-slate-400">Gen {r.gen}</span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              isCurrentRegion
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            }`}
                          >
                            {isCurrentRegion ? 'Current' : 'Unlocked'}
                          </span>
                        </div>
                        <div className="font-display font-bold text-base text-slate-50">{r.name}</div>
                        <div className="text-xs text-slate-400">{r.tagline}</div>
                        <div className="text-[11px] text-slate-300 tabular-nums pt-0.5">
                          {r.towns.length} Towns · Badges {badges}/8 · {r.transit.mode}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {onOpenWorldAtlas && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playUiClick();
                                onOpenWorldAtlas(rid, 'submap');
                              }}
                              className="flex-1 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                            >
                              Sub-Map
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playUiClick();
                                onOpenWorldAtlas(rid, 'league');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              League
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiClick();
                            onFastTravel(targetZone);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Travel
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* BADGES, PROFILE, CUSTOMIZATION, ACHIEVEMENTS & QUESTS */}
          {tab === 'quests' && (() => {
            const tLevel = save.trainerLevel ?? 1;
            const tXp = save.trainerXp ?? 0;
            const tNeed = trainerXpForLevel(tLevel);
            const tRank = getTrainerRankTitle(tLevel);
            const tPct = Math.min(100, Math.round((tXp / Math.max(1, tNeed)) * 100));
            const claimedAch = save.claimedAchievements ?? [];

            return (
              <div className="space-y-6">
                {/* Trainer Level & Character Customization */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-slate-950/85 border border-amber-500/40 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display font-extrabold text-base text-white flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-amber-400" />
                          <span>{save.player.name}</span>
                        </div>
                        <div className="text-xs text-amber-300 font-semibold">{tRank}</div>
                      </div>
                      <div className="text-right font-mono-num">
                        <div className="text-lg font-black text-white">Lv.{tLevel}</div>
                        <div className="text-[10px] text-slate-400">
                          {tXp}/{tNeed} XP
                        </div>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-400 transition-all" style={{ width: `${tPct}%` }} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono-num">
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                        <div className="text-slate-400 text-[10px]">Bosses</div>
                        <div className="font-bold text-rose-300">{(save.defeatedBosses ?? []).length}/12</div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                        <div className="text-slate-400 text-[10px]">Megas / Z</div>
                        <div className="font-bold text-cyan-300">
                          {save.megaEvolutionsUsed ?? 0} / {save.zMovesUsed ?? 0}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                        <div className="text-slate-400 text-[10px]">Eggs Hatched</div>
                        <div className="font-bold text-emerald-300">{save.eggsHatched ?? 0}</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-4 space-y-2.5">
                    <div className="font-display font-bold text-sm text-slate-100">
                      Trainer Customization
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-slate-400 w-12">Outfit</span>
                      {OUTFIT_PRESETS.map((o) => (
                        <button
                          key={o.color}
                          type="button"
                          title={o.label}
                          onClick={() =>
                            onUpdateSave((prev) => ({
                              ...prev,
                              player: { ...prev.player, outfitColor: o.color },
                            }))
                          }
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            save.player.outfitColor === o.color ? 'border-amber-300 scale-110' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: o.color }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-slate-400 w-12">Hair</span>
                      {HAIR_PRESETS.map((h) => (
                        <button
                          key={h.color}
                          type="button"
                          title={h.label}
                          onClick={() =>
                            onUpdateSave((prev) => ({
                              ...prev,
                              player: { ...prev.player, hairColor: h.color },
                            }))
                          }
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            save.player.hairColor === h.color ? 'border-amber-300 scale-110' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: h.color }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-slate-400 w-12">Skin</span>
                      {SKIN_PRESETS.map((sk) => (
                        <button
                          key={sk.color}
                          type="button"
                          title={sk.label}
                          onClick={() =>
                            onUpdateSave((prev) => ({
                              ...prev,
                              player: { ...prev.player, skinColor: sk.color },
                            }))
                          }
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            save.player.skinColor === sk.color ? 'border-amber-300 scale-110' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: sk.color }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-slate-400 mr-1">Accessory</span>
                      {ACCESSORY_PRESETS.map((acc) => {
                        const selected = (save.player.accessory ?? 'cap') === acc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playUiClick();
                              onUpdateSave((prev) => ({
                                ...prev,
                                player: { ...prev.player, accessory: acc.id as TrainerAccessory },
                              }));
                            }}
                            title={acc.desc}
                            className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                              selected
                                ? 'bg-amber-400 text-slate-950 border-amber-200'
                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            {acc.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-slate-400 mr-1">Hairstyle</span>
                      {HAIRSTYLE_PRESETS.map((hs) => {
                        const selected = (save.player.hairStyle ?? (save.player.gender === 'girl' ? 'ponytail' : 'spiky')) === hs.id;
                        return (
                          <button
                            key={hs.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playUiClick();
                              onUpdateSave((prev) => ({
                                ...prev,
                                player: { ...prev.player, hairStyle: hs.id as TrainerHairStyle },
                              }));
                            }}
                            title={hs.desc}
                            className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                              selected
                                ? 'bg-sky-400 text-slate-950 border-sky-200'
                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            {hs.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-slate-400 mr-1">Backpack</span>
                      {BACKPACK_PRESETS.map((bp) => {
                        const selected = (save.player.backpack ?? 'explorer') === bp.id;
                        return (
                          <button
                            key={bp.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playUiClick();
                              onUpdateSave((prev) => ({
                                ...prev,
                                player: { ...prev.player, backpack: bp.id as TrainerBackpack },
                              }));
                            }}
                            title={bp.desc}
                            className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                              selected
                                ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            {bp.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Gym Badges */}
                <div>
                  <h3 className="font-display font-bold text-base text-slate-100 mb-3">
                    Gym Badges ({save.badges.length} / 8)
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {BADGE_INFO.map((b) => {
                      const earned = save.badges.includes(b.id);
                      const meta = ELEMENT_META[b.element];
                      return (
                        <div
                          key={b.id}
                          className={`p-3.5 rounded-xl border ${
                            earned ? 'bg-slate-800/90 border-amber-400/70' : 'bg-slate-950/60 border-slate-800 opacity-60'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-display font-bold text-sm text-slate-100">{b.name}</span>
                            <span className={`text-xs font-bold ${meta.text}`}>{b.element}</span>
                          </div>
                          <div className="text-xs text-slate-400">
                            {b.leader} · {b.region}
                          </div>
                          <div className={`text-[11px] font-semibold mt-1 ${earned ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {earned ? 'Earned' : 'Not Yet Earned'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Achievements */}
                <div>
                  <h3 className="font-display font-bold text-base text-slate-100 mb-3 flex items-center gap-2">
                    <Award className="w-4 h-4 text-amber-400" />
                    <span>Achievements ({claimedAch.length}/{ACHIEVEMENTS.length})</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ACHIEVEMENTS.map((ach) => {
                      const prog = Math.min(ach.goal, ach.getProgress(save));
                      const done = prog >= ach.goal;
                      const claimed = claimedAch.includes(ach.id);
                      return (
                        <div
                          key={ach.id}
                          className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
                            claimed
                              ? 'bg-emerald-950/30 border-emerald-500/40'
                              : done
                              ? 'bg-amber-950/30 border-amber-400/60'
                              : 'bg-slate-950/80 border-slate-800'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-display font-bold text-sm text-slate-100 flex items-center gap-1.5">
                              {claimed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                              <span className="truncate">{ach.title}</span>
                              <span className="font-mono-num text-[10px] text-slate-400 shrink-0">
                                {prog}/{ach.goal}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400">{ach.description}</div>
                            <div className="text-[10px] text-amber-300/90 mt-1">
                              +{ach.rewardGold.toLocaleString()}G
                              {ach.rewardItems.map((ri) => ` · ${ri.quantity}× ${ITEMS[ri.itemId]?.name ?? ri.itemId}`).join('')}
                            </div>
                          </div>
                          {claimed ? (
                            <span className="text-xs font-bold text-emerald-400 shrink-0">Claimed</span>
                          ) : done ? (
                            <button
                              type="button"
                              onClick={() => handleClaimAchievement(ach.id)}
                              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                            >
                              Claim
                            </button>
                          ) : (
                            <span className="text-[11px] font-mono-num text-slate-500 shrink-0">
                              {Math.round((prog / Math.max(1, ach.goal)) * 100)}%
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Campaign & Side Quests */}
                <div>
                  <h3 className="font-display font-bold text-base text-slate-100 mb-3">
                    Campaign &amp; Side Quests
                  </h3>
                  <div className="space-y-2.5">
                    {QUESTS.map((q) => {
                      const claimed = save.completedQuests.includes(q.id);
                      const { done, progressText } = getQuestProgress(q.id);
                      return (
                        <div
                          key={q.id}
                          className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="font-display font-bold text-sm text-slate-100">
                              {q.title}{' '}
                              <span className="text-xs font-normal text-slate-400">· {progressText}</span>
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">{q.description}</div>
                          </div>
                          {claimed ? (
                            <span className="text-xs font-bold text-emerald-400 shrink-0">Claimed</span>
                          ) : done ? (
                            <button
                              onClick={() => claimQuestReward(q.id)}
                              className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                            >
                              Claim +{q.rewardGold}G
                            </button>
                          ) : (
                            <span className="text-xs text-slate-500 shrink-0">Reward: {q.rewardGold}G</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* DAY CARE — BREEDING & EGG HATCHING */}
          {tab === 'daycare' && (
            <div className="space-y-5">
              <div className="bg-slate-950/85 border border-pink-500/40 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Egg className="w-5 h-5 text-pink-300" />
                  <h3 className="font-display font-extrabold text-base text-white">
                    Breeding Nursery &amp; Egg Hatching
                  </h3>
                </div>
                <p className="text-xs text-slate-400">
                  Pair two Pokémon from your Party to produce an Egg that inherits their moves with boosted Shiny odds (10%–22%). Walk in the 3D world or Quick-Incubate to hatch!
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                  <label className="block text-xs text-slate-300 space-y-1">
                    <span className="text-slate-400">Parent A (Species)</span>
                    <select
                      value={Math.min(breedParentAIdx, save.party.length - 1)}
                      onChange={(e) => setBreedParentAIdx(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      {save.party.map((m, i) => (
                        <option key={m.uid} value={i}>
                          {SPECIES_BY_ID[m.speciesId]?.name} Lv.{m.level} {m.isShiny ? '★' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs text-slate-300 space-y-1">
                    <span className="text-slate-400">Parent B (Moves)</span>
                    <select
                      value={Math.min(breedParentBIdx, save.party.length - 1)}
                      onChange={(e) => setBreedParentBIdx(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      {save.party.map((m, i) => (
                        <option key={m.uid} value={i}>
                          {SPECIES_BY_ID[m.speciesId]?.name} Lv.{m.level} {m.isShiny ? '★' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={handleCreateEgg}
                    className="py-2 px-4 rounded-lg bg-pink-500 hover:bg-pink-400 text-slate-950 font-display font-black text-xs cursor-pointer"
                  >
                    Create Egg
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-display font-bold text-sm text-slate-200 mb-2.5">
                  Active Eggs ({activeEggs.length}/6) · Total Hatched: {save.eggsHatched ?? 0}
                </h4>
                {activeEggs.length === 0 ? (
                  <div className="p-8 rounded-xl border border-slate-800 bg-slate-950/60 text-center text-xs text-slate-400">
                    No Eggs incubating yet. Pick two parents above to start breeding!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {activeEggs.map((egg) => {
                      const sp = SPECIES_BY_ID[egg.speciesId];
                      const donePct = Math.round(
                        ((egg.maxSteps - egg.stepsRemaining) / Math.max(1, egg.maxSteps)) * 100
                      );
                      const ready = egg.stepsRemaining <= 0;
                      return (
                        <div
                          key={egg.id}
                          className={`rounded-xl p-4 border space-y-2.5 ${
                            ready
                              ? 'bg-emerald-950/40 border-emerald-400'
                              : 'bg-slate-950/85 border-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                              <Egg className={`w-6 h-6 ${ready ? 'text-emerald-300 animate-bounce' : 'text-pink-300'}`} />
                            </div>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-sm text-white truncate">
                                {sp?.name ?? 'Mystery'} Egg
                              </div>
                              <div className="text-[10px] font-mono-num text-slate-400">
                                Shiny odds: {Math.round(egg.shinyChance * 100)}%
                                {egg.comboTag && (
                                  <span className="block text-[10px] text-emerald-300 font-bold mt-0.5">
                                    {egg.comboTag}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] font-mono-num text-slate-300 mb-1">
                              <span>{ready ? 'Ready to Hatch!' : `${egg.stepsRemaining} steps left`}</span>
                              <span>{donePct}%</span>
                            </div>
                            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all ${ready ? 'bg-emerald-400' : 'bg-pink-400'}`}
                                style={{ width: `${donePct}%` }}
                              />
                            </div>
                          </div>
                          {ready ? (
                            <button
                              type="button"
                              onClick={() => handleHatchEgg(egg)}
                              className="w-full py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-black text-xs cursor-pointer"
                            >
                              Hatch Egg!
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleQuickIncubateEgg(egg.id)}
                              className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs cursor-pointer"
                            >
                              Quick Incubate (-20 steps · 100G)
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PC STORAGE BOXES */}
          {tab === 'box' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-200 mb-2.5">
                  Active Party ({save.party.length}/6) — Click to Deposit
                </h3>
                <div className="space-y-2">
                  {save.party.map((mon, idx) => {
                    const sp = SPECIES_BY_ID[mon.speciesId];
                    return (
                      <button
                        key={mon.uid}
                        onClick={() => movePartyToBox(idx)}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <PokemonSprite
                            speciesId={sp.id}
                            variant="icon"
                            shiny={mon.isShiny}
                            alt={sp.name}
                            className="w-10 h-10 shrink-0"
                          />
                          <div>
                            <div className="text-sm font-bold text-slate-100">{sp.name}</div>
                            <div className="text-xs text-slate-400">
                              Lv.{mon.level} · {sp.element}
                              {sp.secondaryElement ? `/${sp.secondaryElement}` : ''}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs text-slate-400">Deposit →</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-slate-200">
                    PC Box {safeBoxPage + 1} ({currentBoxMonsters.length}/{BOX_CAPACITY})
                  </h3>
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {Array.from({ length: totalBoxes }, (_, i) => (
                      <button
                        key={i}
                        onClick={() => setBoxPage(i)}
                        className={`px-2.5 py-1 rounded-md text-xs font-mono-num font-bold cursor-pointer ${
                          safeBoxPage === i
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        B{i + 1}
                      </button>
                    ))}
                  </div>
                </div>

                {currentBoxMonsters.length === 0 ? (
                  <div className="p-8 rounded-xl border border-slate-800 bg-slate-950/60 text-center text-xs text-slate-400">
                    PC Box {safeBoxPage + 1} is empty. Catch Pokémon with a full party, set Catch Destination to Always Box in Settings, or deposit from Party!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 max-h-[55vh] overflow-y-auto">
                    {currentBoxMonsters.map((mon, localIdx) => {
                      const sp = SPECIES_BY_ID[mon.speciesId];
                      return (
                        <button
                          key={mon.uid}
                          onClick={() => moveBoxToParty(currentBoxStart + localIdx)}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left cursor-pointer"
                        >
                          <PokemonSprite
                            speciesId={sp.id}
                            variant="icon"
                            shiny={mon.isShiny}
                            alt={sp.name}
                            className="w-10 h-10 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-100 truncate">{sp.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono-num">
                              Lv.{mon.level} · {sp.element}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SETTINGS & SAVE */}
          {tab === 'settings' && (
            <div className="max-w-xl space-y-5">
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-slate-100">Audio & Controls</h3>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm text-slate-300">Mute All Audio</span>
                  <input
                    type="checkbox"
                    checked={settings.muted}
                    onChange={(e) => onUpdateSettings({ ...settings, muted: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Music Volume</span>
                    <span className="font-mono-num">{Math.round(settings.musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.6}
                    step={0.02}
                    value={settings.musicVolume}
                    onChange={(e) => onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>SFX Volume</span>
                    <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.8}
                    step={0.05}
                    value={settings.sfxVolume}
                    onChange={(e) => onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm text-slate-300">Show On-Screen Touch D-Pad</span>
                  <input
                    type="checkbox"
                    checked={settings.showTouchControls}
                    onChange={(e) => onUpdateSettings({ ...settings, showTouchControls: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-sm text-slate-300">EXP Share (Party-Wide EXP)</div>
                    <div className="text-[11px] text-slate-500">
                      Conscious teammates gain 50% battle &amp; catch EXP alongside active Pokémon.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.expShareEnabled}
                    onChange={(e) => onUpdateSettings({ ...settings, expShareEnabled: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-sm text-slate-300">Pokémon Follower Companion</div>
                    <div className="text-[11px] text-slate-500">
                      Let your lead party Pokémon follow you smoothly through the 3D world.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showFollower !== false}
                    onChange={(e) => onUpdateSettings({ ...settings, showFollower: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-sm text-slate-300">Dynamic Day / Night Cycle</div>
                    <div className="text-[11px] text-slate-500">
                      Toggle smooth sunrise, daylight, sunset, and night lighting transitions.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.dynamicDayNight !== false}
                    onChange={(e) => onUpdateSettings({ ...settings, dynamicDayNight: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-sm text-slate-300">Reduce Battle Effects</div>
                    <div className="text-[11px] text-slate-500">
                      Lower screen flashes, camera zooms, and particle density in battles.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.reduceBattleEffects)}
                    onChange={(e) => onUpdateSettings({ ...settings, reduceBattleEffects: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div>
                    <div className="text-sm text-slate-300">3D Graphics Quality</div>
                    <div className="text-[11px] text-slate-500">
                      Adjust shadows, draw distance, sky effects, and resolution scale.
                      {(settings.graphicsQuality ?? 'auto') === 'auto'
                        ? ` Detected: ${detectOptimalGraphicsQuality().toUpperCase()}.`
                        : ''}
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(['auto', 'low', 'medium', 'high', 'ultra'] as GraphicsQualitySetting[]).map((preset) => {
                      const active = (settings.graphicsQuality ?? 'auto') === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            soundEngine.playUiClick();
                            onUpdateSettings({ ...settings, graphicsQuality: preset });
                          }}
                          className={`px-2 py-2 rounded-lg text-[11px] font-semibold capitalize border cursor-pointer transition-colors ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div>
                    <div className="text-sm text-slate-300">Caught Pokémon Destination</div>
                    <div className="text-[11px] text-slate-500">
                      Choose whether newly caught Pokémon join your Party first or go straight to PC Storage Box.
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onUpdateSettings({ ...settings, catchDestination: 'party_first' });
                      }}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        settings.catchDestination !== 'always_box'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      Party First (Box at 6/6)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onUpdateSettings({ ...settings, catchDestination: 'always_box' });
                      }}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        settings.catchDestination === 'always_box'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      Always Send to PC Box
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => {
                    onSaveGame();
                    showNotice('Adventure saved successfully (backup created)!');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs sm:text-sm cursor-pointer"
                >
                  Save Adventure Now
                </button>
                <button
                  onClick={() => {
                    try {
                      const json = exportSaveJson(save);
                      const blob = new Blob([json], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `monster-quest-save-v3-${Date.now()}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      showNotice('Save file exported to JSON!');
                    } catch {
                      showNotice('Could not export save file.');
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-display font-bold text-xs sm:text-sm cursor-pointer"
                >
                  Export Save (.json)
                </button>
                <button
                  onClick={() => importInputRef.current?.click()}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-display font-bold text-xs sm:text-sm cursor-pointer"
                >
                  Import Save
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const imported = importSaveJson(String(reader.result ?? ''));
                      if (imported) {
                        onUpdateSave(() => imported);
                        showNotice('Save imported and migrated successfully!');
                      } else {
                        showNotice('Invalid save JSON file.');
                      }
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  }}
                />
                {hasBackupSave() && (
                  <button
                    onClick={() => {
                      const restored = restoreBackupSave();
                      if (restored) {
                        onUpdateSave(() => restored);
                        showNotice('Restored rolling backup save!');
                      } else {
                        showNotice('No valid backup found.');
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-display font-bold text-xs sm:text-sm cursor-pointer"
                  >
                    Restore Backup
                  </button>
                )}
                {save.isChampion && onNewGamePlus && (
                  <button
                    onClick={() => {
                      onNewGamePlus();
                      showNotice('New Game Plus started!');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 font-display font-black text-xs sm:text-sm cursor-pointer"
                  >
                    Start New Game+ (NG+{(save.ngPlusCount ?? 0) + 1})
                  </button>
                )}
                <button
                  onClick={() => {
                    onSaveGame();
                    onReturnTitle();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-display font-bold text-xs sm:text-sm cursor-pointer"
                >
                  Save &amp; Return to Title
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {evolutionEvent && (
        <EvolutionModal
          data={evolutionEvent}
          onComplete={(didEvolve) => {
            if (evolutionEvent.requireConfirm && evolutionEvent.targetUid && didEvolve) {
              const targetUid = evolutionEvent.targetUid;
              const targetSpeciesId = evolutionEvent.toSpeciesId;
              const currentMon = save.party.find((m) => m.uid === targetUid);
              const evolvedPreview = currentMon ? confirmMonsterEvolution(currentMon, targetSpeciesId) : null;
              onUpdateSave((prev) => {
                const idx = prev.party.findIndex((m) => m.uid === targetUid);
                if (idx === -1) return prev;
                const evolved = confirmMonsterEvolution(prev.party[idx], targetSpeciesId);
                if (!evolved) return prev;
                return {
                  ...prev,
                  party: prev.party.map((m, i) => (i === idx ? evolved.updated : m)),
                  caughtSpecies: Array.from(new Set([...prev.caughtSpecies, evolved.evolvedTo.id])),
                  seenSpecies: Array.from(new Set([...prev.seenSpecies, evolved.evolvedTo.id])),
                };
              });
              if (evolvedPreview) {
                showNotice(`${evolvedPreview.evolvedFrom.name} evolved into ${evolvedPreview.evolvedTo.name}!`);
              }
            }
            setEvolutionEvent(null);
          }}
        />
      )}
    </div>
  );
}
