import { ItemDef, MonsterInstance, Rarity } from '../types/game';

export const ITEMS: Record<string, ItemDef> = {
  capsule_ball: {
    id: 'capsule_ball',
    name: 'Poké Ball',
    category: 'capsule',
    price: 150,
    catchMultiplier: 1.0,
    description: 'A standard device for catching wild Pokémon.',
    color: '#EF4444',
  },
  great_capsule: {
    id: 'great_capsule',
    name: 'Great Ball',
    category: 'capsule',
    price: 400,
    catchMultiplier: 1.7,
    description: 'High-performance blue ball with a 1.7x catch rate.',
    color: '#3B82F6',
  },
  ultra_capsule: {
    id: 'ultra_capsule',
    name: 'Ultra Ball',
    category: 'capsule',
    price: 900,
    catchMultiplier: 2.6,
    description: 'Ultra-grade black & gold ball with a 2.6x catch rate.',
    color: '#F59E0B',
  },
  master_capsule: {
    id: 'master_capsule',
    name: 'Master Ball',
    category: 'capsule',
    price: 0,
    catchMultiplier: 255,
    description: 'The ultimate Poké Ball. Catches any wild Pokémon without fail.',
    color: '#A855F7',
  },
  potion: {
    id: 'potion',
    name: 'Potion',
    category: 'healing',
    price: 150,
    healAmount: 20,
    description: 'Restores 20 HP to one injured Pokémon.',
    color: '#10B981',
  },
  super_potion: {
    id: 'super_potion',
    name: 'Super Potion',
    category: 'healing',
    price: 420,
    healAmount: 60,
    description: 'Restores 60 HP to one injured Pokémon.',
    color: '#06B6D4',
  },
  hyper_potion: {
    id: 'hyper_potion',
    name: 'Hyper Potion',
    category: 'healing',
    price: 850,
    healAmount: 120,
    description: 'Restores 120 HP to one injured Pokémon.',
    color: '#EC4899',
  },
  max_potion: {
    id: 'max_potion',
    name: 'Max Potion',
    category: 'healing',
    price: 1500,
    healAmount: 99999,
    description: 'Fully restores the HP of a single Pokémon.',
    color: '#6366F1',
  },
  full_restore: {
    id: 'full_restore',
    name: 'Full Restore',
    category: 'healing',
    price: 2000,
    healAmount: 99999,
    cureStatus: true,
    description: 'Fully restores HP and cures all status conditions.',
    color: '#14B8A6',
  },
  antidote: {
    id: 'antidote',
    name: 'Antidote',
    category: 'healing',
    price: 100,
    specificStatus: 'Poison',
    description: 'Cures a Pokémon of Poison.',
    color: '#A855F7',
  },
  paralyze_heal: {
    id: 'paralyze_heal',
    name: 'Paralyze Heal',
    category: 'healing',
    price: 120,
    specificStatus: 'Paralyze',
    description: 'Cures a Pokémon of Paralysis.',
    color: '#FACC15',
  },
  burn_heal: {
    id: 'burn_heal',
    name: 'Burn Heal',
    category: 'healing',
    price: 150,
    specificStatus: 'Burn',
    description: 'Heals a Pokémon suffering from a Burn.',
    color: '#F97316',
  },
  ice_heal: {
    id: 'ice_heal',
    name: 'Ice Heal',
    category: 'healing',
    price: 150,
    specificStatus: 'Freeze',
    description: 'Defrosts a frozen Pokémon.',
    color: '#38BDF8',
  },
  awakening: {
    id: 'awakening',
    name: 'Awakening',
    category: 'healing',
    price: 150,
    specificStatus: 'Sleep',
    description: 'Wakes up a sleeping Pokémon.',
    color: '#60A5FA',
  },
  status_cure: {
    id: 'status_cure',
    name: 'Full Heal',
    category: 'healing',
    price: 300,
    cureStatus: true,
    description: 'Cures Burn, Freeze, Paralyze, Poison, or Sleep.',
    color: '#84CC16',
  },
  revive_crystal: {
    id: 'revive_crystal',
    name: 'Revive',
    category: 'healing',
    price: 800,
    revive: true,
    healAmount: 50,
    description: 'Revives a fainted Pokémon with half its max HP.',
    color: '#FDE047',
  },
  revive: {
    id: 'revive',
    name: 'Revive',
    category: 'healing',
    price: 800,
    revive: true,
    healAmount: 50,
    description: 'Revives a fainted Pokémon with half its max HP.',
    color: '#FDE047',
  },
  oran_berry: {
    id: 'oran_berry',
    name: 'Oran Berry',
    category: 'healing',
    price: 120,
    healAmount: 35,
    description: 'A sweet blue meadow berry that restores 35 HP.',
    color: '#38BDF8',
  },
  sitrus_berry: {
    id: 'sitrus_berry',
    name: 'Sitrus Berry',
    category: 'healing',
    price: 380,
    healAmount: 95,
    description: 'A plump golden berry harvested near trees that restores 95 HP.',
    color: '#FACC15',
  },
  lum_berry: {
    id: 'lum_berry',
    name: 'Lum Berry',
    category: 'healing',
    price: 350,
    healAmount: 25,
    cureStatus: true,
    description: 'A miraculous green berry that cures any status and restores 25 HP.',
    color: '#4ADE80',
  },
  fire_stone: {
    id: 'fire_stone',
    name: 'Fire Stone',
    category: 'evolution',
    price: 1500,
    description: 'Evolves Vulpix, Growlithe, or Eevee into Flareon.',
    color: '#F97316',
  },
  water_stone: {
    id: 'water_stone',
    name: 'Water Stone',
    category: 'evolution',
    price: 1500,
    description: 'Evolves Poliwhirl, Shellder, Staryu, or Eevee into Vaporeon.',
    color: '#38BDF8',
  },
  thunder_stone: {
    id: 'thunder_stone',
    name: 'Thunder Stone',
    category: 'evolution',
    price: 1500,
    description: 'Evolves Pikachu or Eevee into Jolteon.',
    color: '#FACC15',
  },
  leaf_stone: {
    id: 'leaf_stone',
    name: 'Leaf Stone',
    category: 'evolution',
    price: 1500,
    description: 'Evolves Gloom, Weepinbell, or Exeggcute.',
    color: '#22C55E',
  },
  moon_stone: {
    id: 'moon_stone',
    name: 'Moon Stone',
    category: 'evolution',
    price: 1600,
    description: 'Evolves Nidorina, Nidorino, Clefairy, Jigglypuff, or Eevee (Umbreon).',
    color: '#818CF8',
  },
  sun_stone: {
    id: 'sun_stone',
    name: 'Sun Stone',
    category: 'evolution',
    price: 1600,
    description: 'Evolves Eevee into Espeon/Sylveon or awakens radiant forms.',
    color: '#FB7185',
  },
  rare_candy: {
    id: 'rare_candy',
    name: 'Rare Candy',
    category: 'evolution',
    price: 1800,
    isRareCandy: true,
    description: 'Raises a Pokémon’s level by 1 and unlocks level evolutions.',
    color: '#FB923C',
  },
  sun_shard: {
    id: 'sun_shard',
    name: 'Rare Candy',
    category: 'evolution',
    price: 1800,
    isRareCandy: true,
    description: 'Raises a Pokémon’s level by 1 and unlocks level evolutions.',
    color: '#FB923C',
  },
  // === HELD BATTLE ITEMS ===
  leftovers: {
    id: 'leftovers',
    name: 'Leftovers',
    category: 'held',
    price: 2200,
    description: 'Held: Restores 8% max HP at the end of every battle turn.',
    color: '#4ADE80',
  },
  choice_band: {
    id: 'choice_band',
    name: 'Choice Band',
    category: 'held',
    price: 2500,
    description: 'Held: Boosts Physical move power by 35%.',
    color: '#EF4444',
  },
  choice_specs: {
    id: 'choice_specs',
    name: 'Choice Specs',
    category: 'held',
    price: 2500,
    description: 'Held: Boosts Special move power by 35%.',
    color: '#38BDF8',
  },
  life_orb: {
    id: 'life_orb',
    name: 'Life Orb',
    category: 'held',
    price: 2800,
    description: 'Held: Boosts all attack damage by 30%, at 8% HP recoil.',
    color: '#A855F7',
  },
  focus_sash: {
    id: 'focus_sash',
    name: 'Focus Sash',
    category: 'held',
    price: 2400,
    description: 'Held: Survives a KO hit from full HP with 1 HP remaining.',
    color: '#F59E0B',
  },
  expert_belt: {
    id: 'expert_belt',
    name: 'Expert Belt',
    category: 'held',
    price: 2300,
    description: 'Held: Boosts super-effective move damage by 25%.',
    color: '#F43F5E',
  },
  rocky_helmet: {
    id: 'rocky_helmet',
    name: 'Rocky Helmet',
    category: 'held',
    price: 2200,
    description: 'Held: Damages attackers on physical hits for 12% of their HP.',
    color: '#94A3B8',
  },
  shell_bell: {
    id: 'shell_bell',
    name: 'Shell Bell',
    category: 'held',
    price: 2400,
    description: 'Held: Heals the holder for 15% of damage dealt.',
    color: '#06B6D4',
  },
};

export const SHOP_ITEM_IDS = [
  'capsule_ball',
  'great_capsule',
  'ultra_capsule',
  'potion',
  'super_potion',
  'hyper_potion',
  'max_potion',
  'full_restore',
  'revive',
  'antidote',
  'paralyze_heal',
  'burn_heal',
  'ice_heal',
  'awakening',
  'status_cure',
  'oran_berry',
  'sitrus_berry',
  'lum_berry',
  'fire_stone',
  'water_stone',
  'thunder_stone',
  'leaf_stone',
  'moon_stone',
  'sun_stone',
  'rare_candy',
  'leftovers',
  'choice_band',
  'choice_specs',
  'life_orb',
  'focus_sash',
  'expert_belt',
  'rocky_helmet',
  'shell_bell',
];

export function isRareCandyItem(item: ItemDef | undefined): boolean {
  return Boolean(item && (item.isRareCandy || item.id === 'rare_candy' || item.id === 'sun_shard'));
}

export function canUseItemOnMonster(
  item: ItemDef,
  mon: MonsterInstance
): { valid: boolean; reason?: string } {
  const maxHp = Math.max(1, Number.isFinite(Number(mon.maxHp)) ? Math.round(Number(mon.maxHp)) : 1);
  const currHp = Number.isFinite(Number(mon.currentHp)) ? Math.max(0, Math.min(maxHp, Math.round(Number(mon.currentHp)))) : 0;
  const level = Number.isFinite(Number(mon.level)) ? Math.round(Number(mon.level)) : 1;

  if (isRareCandyItem(item)) {
    if (currHp <= 0) return { valid: false, reason: 'Fainted (needs Revive first)' };
    if (level >= 100) return { valid: false, reason: 'Already Lv.100 Max' };
    return { valid: true };
  }

  if (item.revive) {
    if (currHp > 0) return { valid: false, reason: 'Already conscious' };
    return { valid: true };
  }

  if (currHp <= 0) {
    return { valid: false, reason: 'Fainted (needs Revive)' };
  }

  if (item.specificStatus) {
    if (mon.status !== item.specificStatus) {
      return { valid: false, reason: `Not ${item.specificStatus}` };
    }
    return { valid: true };
  }

  if (item.cureStatus && item.healAmount) {
    if (currHp >= maxHp && mon.status === 'None') {
      return { valid: false, reason: 'Full HP & Healthy' };
    }
    return { valid: true };
  }

  if (item.cureStatus) {
    if (mon.status === 'None') {
      return { valid: false, reason: 'No status to cure' };
    }
    return { valid: true };
  }

  if (item.healAmount) {
    if (currHp >= maxHp) {
      return { valid: false, reason: 'HP already full' };
    }
    return { valid: true };
  }

  return { valid: false, reason: 'Cannot use here' };
}

export function applyHealingItemToMonster(
  item: ItemDef,
  mon: MonsterInstance
): { updated: MonsterInstance; hpRestored: number; statusCured: boolean } {
  const maxHp = Math.max(1, Number.isFinite(Number(mon.maxHp)) ? Math.round(Number(mon.maxHp)) : 1);
  const startHp = Number.isFinite(Number(mon.currentHp)) ? Math.max(0, Math.min(maxHp, Math.round(Number(mon.currentHp)))) : 0;
  let nextHp = startHp;
  let nextStatus = mon.status;
  let statusCured = false;

  if (item.revive) {
    nextHp = Math.max(1, Math.min(maxHp, Math.round(maxHp * 0.5)));
    if (nextStatus !== 'None') statusCured = true;
    nextStatus = 'None';
  } else {
    if (item.healAmount && startHp < maxHp) {
      nextHp = Math.min(maxHp, startHp + Math.max(0, Math.round(item.healAmount)));
    }
    if (item.specificStatus && mon.status === item.specificStatus) {
      nextStatus = 'None';
      statusCured = true;
    } else if (item.cureStatus && mon.status !== 'None') {
      nextStatus = 'None';
      statusCured = true;
    }
  }

  const hpRestored = Math.max(0, nextHp - startHp);
  const nextFriendship = Math.min(255, (mon.friendship ?? 70) + 3);

  return {
    updated: {
      ...mon,
      maxHp,
      currentHp: nextHp,
      status: nextStatus,
      friendship: nextFriendship,
    },
    hpRestored,
    statusCured,
  };
}

export interface RewardDrop {
  itemId: string;
  quantity: number;
}

export interface RewardRollParams {
  source: 'catch' | 'wild_battle' | 'trainer_battle';
  enemyLevel: number;
  rarity?: Rarity;
  isGymOrBoss?: boolean;
  isShiny?: boolean;
}

const EVOLUTION_STONE_IDS = [
  'fire_stone',
  'water_stone',
  'thunder_stone',
  'leaf_stone',
  'moon_stone',
  'sun_stone',
] as const;

export function mergeRewardDrops(drops: RewardDrop[]): RewardDrop[] {
  const map = new Map<string, number>();
  for (const d of drops) {
    if (!ITEMS[d.itemId] || d.quantity <= 0) continue;
    map.set(d.itemId, (map.get(d.itemId) ?? 0) + d.quantity);
  }
  return Array.from(map.entries()).map(([itemId, quantity]) => ({ itemId, quantity }));
}

export function formatRewardDrops(drops: RewardDrop[]): string {
  return mergeRewardDrops(drops)
    .map((d) => `${d.quantity}× ${ITEMS[d.itemId]?.name ?? d.itemId}`)
    .join(', ');
}

/**
 * Generates post-battle and post-catch item rewards:
 * Poké Balls, Potions/Berries/Revives, Rare Candies, and occasional Evolution Stones.
 */
export function rollPostEncounterRewards({
  source,
  enemyLevel,
  rarity = 'Common',
  isGymOrBoss = false,
  isShiny = false,
}: RewardRollParams): RewardDrop[] {
  const drops: RewardDrop[] = [];
  const lvl = Math.max(1, enemyLevel);

  // 1) Guaranteed Poké Ball refill drop (scales up with level, trainers & rarity)
  if (rarity === 'Legendary') {
    drops.push({ itemId: 'ultra_capsule', quantity: 2 });
    if (Math.random() < 0.35) drops.push({ itemId: 'master_capsule', quantity: 1 });
  } else if (isGymOrBoss || (source === 'trainer_battle' && lvl >= 18)) {
    drops.push({ itemId: 'ultra_capsule', quantity: 2 });
  } else if (lvl >= 12 || source === 'trainer_battle' || rarity === 'Rare' || rarity === 'Epic') {
    drops.push({ itemId: 'great_capsule', quantity: source === 'trainer_battle' ? 2 : 1 });
    if (Math.random() < 0.5) drops.push({ itemId: 'capsule_ball', quantity: 1 });
  } else {
    drops.push({ itemId: 'capsule_ball', quantity: Math.random() < 0.45 ? 2 : 1 });
  }

  // 2) Guaranteed Healing / Berry / Revive drop
  if (isGymOrBoss || rarity === 'Legendary') {
    drops.push({ itemId: 'full_restore', quantity: 1 });
    drops.push({ itemId: 'revive', quantity: 1 });
  } else if (lvl >= 20) {
    drops.push({ itemId: Math.random() < 0.4 ? 'max_potion' : 'hyper_potion', quantity: 1 });
    if (Math.random() < 0.35) drops.push({ itemId: 'revive', quantity: 1 });
  } else if (lvl >= 10) {
    drops.push({ itemId: Math.random() < 0.45 ? 'sitrus_berry' : 'super_potion', quantity: 1 });
    if (Math.random() < 0.35) drops.push({ itemId: 'lum_berry', quantity: 1 });
  } else {
    drops.push({ itemId: Math.random() < 0.5 ? 'oran_berry' : 'potion', quantity: 1 });
    if (Math.random() < 0.3) drops.push({ itemId: 'status_cure', quantity: 1 });
  }

  // 3) Rare Candy drop (guaranteed on trainers/bosses/rare/epic/legendary/shiny, frequent otherwise!)
  const guaranteedCandy =
    source === 'trainer_battle' ||
    isGymOrBoss ||
    isShiny ||
    rarity === 'Epic' ||
    rarity === 'Legendary';
  if (guaranteedCandy) {
    drops.push({ itemId: 'rare_candy', quantity: isGymOrBoss || rarity === 'Legendary' ? 2 : 1 });
  } else if (rarity === 'Rare' ? Math.random() < 0.65 : Math.random() < 0.4) {
    drops.push({ itemId: 'rare_candy', quantity: 1 });
  }

  // 4) Bonus Evolution Stone drop on bosses, rare finds, or lucky victories
  const stoneChance = isGymOrBoss
    ? 0.55
    : rarity === 'Legendary' || rarity === 'Epic' || isShiny
    ? 0.45
    : source === 'trainer_battle'
    ? 0.25
    : 0.14;
  if (Math.random() < stoneChance) {
    const stoneId = EVOLUTION_STONE_IDS[Math.floor(Math.random() * EVOLUTION_STONE_IDS.length)];
    drops.push({ itemId: stoneId, quantity: 1 });
  }

  return mergeRewardDrops(drops);
}

