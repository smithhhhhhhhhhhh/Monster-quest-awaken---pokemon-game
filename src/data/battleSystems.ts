import { getTypeEffectiveness } from './elements';
import { SPECIES_BY_ID } from './monsters';
import { MOVES } from './moves';
import { ElementType, MonsterInstance, MonsterStats, MoveDef, TrainerDef, ZoneId } from '../types/game';

/* =========================================================
   1. MEGA EVOLUTION SYSTEM
   Temporary battle transformation with stat boosts, type
   shifts, upgraded abilities, aura colors, and form names.
   ========================================================= */
export interface MegaFormDef {
  id: string;
  speciesId: number;
  label: string;
  name: string;
  stoneName: string;
  primaryType: ElementType;
  secondaryType?: ElementType;
  abilityName: string;
  auraColor: string;
  accentColor: string;
  statMultipliers: Partial<Record<keyof MonsterStats, number>>;
  description: string;
  /** Optional PokéAPI showdown/artwork slug ID for official Mega sprite */
  pokeApiFormId?: number;
}

export const MEGA_FORMS: MegaFormDef[] = [
  {
    id: 'mega_charizard_x',
    speciesId: 6,
    label: 'Mega X',
    name: 'Mega Charizard X',
    stoneName: 'Charizardite X',
    primaryType: 'Fire',
    secondaryType: 'Dragon',
    abilityName: 'Tough Claws',
    auraColor: '#38BDF8',
    accentColor: '#0EA5E9',
    statMultipliers: { atk: 1.54, def: 1.42, spAtk: 1.2, spd: 1.08 },
    description: 'Ignites blue-black dragon flames. Physical contact moves hit much harder.',
    pokeApiFormId: 10034,
  },
  {
    id: 'mega_charizard_y',
    speciesId: 6,
    label: 'Mega Y',
    name: 'Mega Charizard Y',
    stoneName: 'Charizardite Y',
    primaryType: 'Fire',
    secondaryType: 'Flying',
    abilityName: 'Drought',
    auraColor: '#F97316',
    accentColor: '#FACC15',
    statMultipliers: { atk: 1.24, spAtk: 1.46, spDef: 1.35, spd: 1.08 },
    description: 'Summons scorching Drought sunlight to supercharge Fire attacks.',
    pokeApiFormId: 10035,
  },
  {
    id: 'mega_venusaur',
    speciesId: 3,
    label: 'Mega',
    name: 'Mega Venusaur',
    stoneName: 'Venusaurite',
    primaryType: 'Grass',
    secondaryType: 'Poison',
    abilityName: 'Thick Fat',
    auraColor: '#22C55E',
    accentColor: '#F472B6',
    statMultipliers: { atk: 1.22, def: 1.48, spAtk: 1.22, spDef: 1.2 },
    description: 'Massive jungle canopy grants superior defense against Fire and Ice.',
    pokeApiFormId: 10033,
  },
  {
    id: 'mega_blastoise',
    speciesId: 9,
    label: 'Mega',
    name: 'Mega Blastoise',
    stoneName: 'Blastoisinite',
    primaryType: 'Water',
    abilityName: 'Mega Launcher',
    auraColor: '#3B82F6',
    accentColor: '#93C5FD',
    statMultipliers: { atk: 1.24, def: 1.2, spAtk: 1.58, spDef: 1.1 },
    description: 'Twin mega cannons amplify beam & pulse blasts dramatically.',
    pokeApiFormId: 10036,
  },
  {
    id: 'mega_alakazam',
    speciesId: 65,
    label: 'Mega',
    name: 'Mega Alakazam',
    stoneName: 'Alakazite',
    primaryType: 'Psychic',
    abilityName: 'Trace',
    auraColor: '#F472B6',
    accentColor: '#E879F9',
    statMultipliers: { def: 1.44, spAtk: 1.3, spDef: 1.1, spd: 1.25 },
    description: 'Levitates effortlessly with razor-sharp psychic supremacy.',
    pokeApiFormId: 10037,
  },
  {
    id: 'mega_gengar',
    speciesId: 94,
    label: 'Mega',
    name: 'Mega Gengar',
    stoneName: 'Gengarite',
    primaryType: 'Ghost',
    secondaryType: 'Poison',
    abilityName: 'Shadow Tag',
    auraColor: '#A855F7',
    accentColor: '#F43F5E',
    statMultipliers: { def: 1.33, spAtk: 1.32, spDef: 1.26, spd: 1.18 },
    description: 'Phases through dimensions with immense Special Attack and Speed.',
    pokeApiFormId: 10038,
  },
  {
    id: 'mega_gyarados',
    speciesId: 130,
    label: 'Mega',
    name: 'Mega Gyarados',
    stoneName: 'Gyaradosite',
    primaryType: 'Water',
    secondaryType: 'Dark',
    abilityName: 'Mold Breaker',
    auraColor: '#6366F1',
    accentColor: '#EF4444',
    statMultipliers: { atk: 1.24, def: 1.38, spDef: 1.3 },
    description: 'Enraged abyssal serpent that crushes opposing defenses.',
    pokeApiFormId: 10041,
  },
  {
    id: 'mega_aerodactyl',
    speciesId: 142,
    label: 'Mega',
    name: 'Mega Aerodactyl',
    stoneName: 'Aerodactylite',
    primaryType: 'Rock',
    secondaryType: 'Flying',
    abilityName: 'Tough Claws',
    auraColor: '#94A3B8',
    accentColor: '#FACC15',
    statMultipliers: { atk: 1.29, def: 1.3, spDef: 1.26, spd: 1.15 },
    description: 'Awakens ancient jagged stone fangs and blistering speed.',
    pokeApiFormId: 10042,
  },
  {
    id: 'mega_mewtwo_x',
    speciesId: 150,
    label: 'Mega X',
    name: 'Mega Mewtwo X',
    stoneName: 'Mewtwonite X',
    primaryType: 'Psychic',
    secondaryType: 'Fighting',
    abilityName: 'Steadfast',
    auraColor: '#C084FC',
    accentColor: '#38BDF8',
    statMultipliers: { atk: 1.72, def: 1.11, spDef: 1.11 },
    description: 'Channels limitless psychic aura into overwhelming physical power.',
    pokeApiFormId: 10043,
  },
  {
    id: 'mega_mewtwo_y',
    speciesId: 150,
    label: 'Mega Y',
    name: 'Mega Mewtwo Y',
    stoneName: 'Mewtwonite Y',
    primaryType: 'Psychic',
    abilityName: 'Insomnia',
    auraColor: '#E879F9',
    accentColor: '#F8FAFC',
    statMultipliers: { atk: 1.36, spAtk: 1.26, spDef: 1.33, spd: 1.08 },
    description: 'Pure transcendent telekinesis with unmatched Special Attack.',
    pokeApiFormId: 10044,
  },
  {
    id: 'mega_scizor',
    speciesId: 163,
    label: 'Mega',
    name: 'Mega Scizor',
    stoneName: 'Scizorite',
    primaryType: 'Bug',
    secondaryType: 'Steel',
    abilityName: 'Technician',
    auraColor: '#EF4444',
    accentColor: '#CBD5E1',
    statMultipliers: { atk: 1.15, def: 1.4, spDef: 1.25, spd: 1.15 },
    description: 'Reinforced chrome armor supercharges Priority steel strikes.',
    pokeApiFormId: 10046,
  },
  {
    id: 'mega_tyranitar',
    speciesId: 167,
    label: 'Mega',
    name: 'Mega Tyranitar',
    stoneName: 'Tyranitarite',
    primaryType: 'Rock',
    secondaryType: 'Dark',
    abilityName: 'Sand Stream',
    auraColor: '#10B981',
    accentColor: '#EF4444',
    statMultipliers: { atk: 1.22, def: 1.36, spDef: 1.2, spd: 1.16 },
    description: 'Summons raging sandstorms as its armored dorsal plates erupt.',
    pokeApiFormId: 10049,
  },
  {
    id: 'mega_sceptile',
    speciesId: 172,
    label: 'Mega',
    name: 'Mega Sceptile',
    stoneName: 'Sceptilite',
    primaryType: 'Grass',
    secondaryType: 'Dragon',
    abilityName: 'Lightning Rod',
    auraColor: '#22C55E',
    accentColor: '#FACC15',
    statMultipliers: { atk: 1.29, def: 1.15, spAtk: 1.38, spd: 1.2 },
    description: 'Launches its sharpened tail like a draconic forest missile.',
    pokeApiFormId: 10065,
  },
  {
    id: 'mega_blaziken',
    speciesId: 175,
    label: 'Mega',
    name: 'Mega Blaziken',
    stoneName: 'Blazikenite',
    primaryType: 'Fire',
    secondaryType: 'Fighting',
    abilityName: 'Speed Boost',
    auraColor: '#EF4444',
    accentColor: '#FACC15',
    statMultipliers: { atk: 1.33, def: 1.14, spAtk: 1.18, spDef: 1.14, spd: 1.25 },
    description: 'Roaring flame plumes turn every martial strike into a blur.',
    pokeApiFormId: 10050,
  },
  {
    id: 'mega_swampert',
    speciesId: 178,
    label: 'Mega',
    name: 'Mega Swampert',
    stoneName: 'Swampertite',
    primaryType: 'Water',
    secondaryType: 'Ground',
    abilityName: 'Swift Swim',
    auraColor: '#0EA5E9',
    accentColor: '#F97316',
    statMultipliers: { atk: 1.36, def: 1.22, spDef: 1.22, spd: 1.16 },
    description: 'Titanic strength that accelerates dramatically under heavy Rain.',
    pokeApiFormId: 10064,
  },
  {
    id: 'mega_gardevoir',
    speciesId: 181,
    label: 'Mega',
    name: 'Mega Gardevoir',
    stoneName: 'Gardevoirite',
    primaryType: 'Psychic',
    secondaryType: 'Fairy',
    abilityName: 'Pixilate',
    auraColor: '#F9A8D4',
    accentColor: '#F8FAFC',
    statMultipliers: { atk: 1.3, spAtk: 1.32, spDef: 1.17, spd: 1.25 },
    description: 'Radiant fairy gown amplifies devastating moonlit blasts.',
    pokeApiFormId: 10051,
  },
  {
    id: 'mega_metagross',
    speciesId: 184,
    label: 'Mega',
    name: 'Mega Metagross',
    stoneName: 'Metagrossite',
    primaryType: 'Steel',
    secondaryType: 'Psychic',
    abilityName: 'Tough Claws',
    auraColor: '#60A5FA',
    accentColor: '#FACC15',
    statMultipliers: { atk: 1.08, def: 1.15, spDef: 1.22, spd: 1.57 },
    description: 'Supercomputer fusion ignites blazing speed and iron claws.',
    pokeApiFormId: 10076,
  },
  {
    id: 'mega_rayquaza',
    speciesId: 185,
    label: 'Mega',
    name: 'Mega Rayquaza',
    stoneName: 'Dragon Ascent',
    primaryType: 'Dragon',
    secondaryType: 'Flying',
    abilityName: 'Delta Stream',
    auraColor: '#10B981',
    accentColor: '#FACC15',
    statMultipliers: { atk: 1.2, def: 1.11, spAtk: 1.2, spDef: 1.11, spd: 1.21 },
    description: 'Golden celestial ribbons stir Delta Stream winds across the sky.',
    pokeApiFormId: 10079,
  },
  {
    id: 'mega_lucario',
    speciesId: 196,
    label: 'Mega',
    name: 'Mega Lucario',
    stoneName: 'Lucarionite',
    primaryType: 'Fighting',
    secondaryType: 'Steel',
    abilityName: 'Adaptability',
    auraColor: '#38BDF8',
    accentColor: '#EF4444',
    statMultipliers: { atk: 1.32, def: 1.25, spAtk: 1.22, spd: 1.24 },
    description: 'Overflowing Aura energy supercharges STAB strikes to 2× power!',
    pokeApiFormId: 10059,
  },
  {
    id: 'mega_garchomp',
    speciesId: 199,
    label: 'Mega',
    name: 'Mega Garchomp',
    stoneName: 'Garchompite',
    primaryType: 'Dragon',
    secondaryType: 'Ground',
    abilityName: 'Sand Force',
    auraColor: '#F43F5E',
    accentColor: '#FACC15',
    statMultipliers: { atk: 1.3, def: 1.21, spAtk: 1.5, spDef: 1.12 },
    description: 'Twin scythe arms shred through stone, steel, and storms.',
    pokeApiFormId: 10058,
  },
];

export function getAvailableMegaForms(speciesId: number): MegaFormDef[] {
  return MEGA_FORMS.filter((f) => f.speciesId === speciesId);
}

export function getMegaSpriteUrl(form: MegaFormDef, shiny = false, back = false): string | null {
  if (!form.pokeApiFormId) return null;
  const shinySeg = shiny ? 'shiny/' : '';
  const dir = back ? 'back/' : '';
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${dir}${shinySeg}${form.pokeApiFormId}.gif`;
}

export function getMegaArtworkUrl(form: MegaFormDef, shiny = false): string | null {
  if (!form.pokeApiFormId) return null;
  const shinySeg = shiny ? 'shiny/' : '';
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${shinySeg}${form.pokeApiFormId}.png`;
}

export function applyMegaTransformation(mon: MonsterInstance, form: MegaFormDef): MonsterInstance {
  const m = form.statMultipliers;
  return {
    ...mon,
    stats: {
      hp: mon.stats.hp,
      atk: Math.round(mon.stats.atk * (m.atk ?? 1)),
      def: Math.round(mon.stats.def * (m.def ?? 1)),
      spAtk: Math.round(mon.stats.spAtk * (m.spAtk ?? 1)),
      spDef: Math.round(mon.stats.spDef * (m.spDef ?? 1)),
      spd: Math.round(mon.stats.spd * (m.spd ?? 1)),
    },
  };
}

/* =========================================================
   2. Z-MOVES SYSTEM (All 18 Types)
   ========================================================= */
export interface ZMoveDef {
  id: string;
  name: string;
  element: ElementType;
  power: number;
  tagline: string;
  color: string;
  accent: string;
}

export const Z_MOVES_BY_ELEMENT: Record<ElementType, ZMoveDef> = {
  Normal: { id: 'z_normal', name: 'Breakneck Blitz', element: 'Normal', power: 190, tagline: 'Hypersonic Kinetic Impact!', color: '#E2E8F0', accent: '#94A3B8' },
  Fire: { id: 'z_fire', name: 'Inferno Overdrive', element: 'Fire', power: 195, tagline: 'Solar Flame Cataclysm!', color: '#F97316', accent: '#FACC15' },
  Water: { id: 'z_water', name: 'Hydro Vortex', element: 'Water', power: 195, tagline: 'Abyssal Spiral Maelstrom!', color: '#38BDF8', accent: '#0284C7' },
  Grass: { id: 'z_grass', name: 'Bloom Doom', element: 'Grass', power: 195, tagline: 'Emerald Canopy Detonation!', color: '#22C55E', accent: '#86EFAC' },
  Electric: { id: 'z_electric', name: 'Gigavolt Havoc', element: 'Electric', power: 195, tagline: 'Supercharged Tempest Surge!', color: '#FACC15', accent: '#FFFFFF' },
  Ice: { id: 'z_ice', name: 'Subzero Slammer', element: 'Ice', power: 195, tagline: 'Absolute Zero Glacier Crash!', color: '#67E8F9', accent: '#E0F2FE' },
  Fighting: { id: 'z_fighting', name: 'All-Out Pummeling', element: 'Fighting', power: 195, tagline: 'Unstoppable Aura Flurry!', color: '#EF4444', accent: '#FDBA74' },
  Poison: { id: 'z_poison', name: 'Acid Downpour', element: 'Poison', power: 185, tagline: 'Venomous Eclipse Flood!', color: '#C084FC', accent: '#7E22CE' },
  Ground: { id: 'z_ground', name: 'Tectonic Rage', element: 'Ground', power: 195, tagline: 'Continental Rift Shatter!', color: '#D97706', accent: '#FDE68A' },
  Flying: { id: 'z_flying', name: 'Supersonic Skystrike', element: 'Flying', power: 190, tagline: 'Stratosphere Dive Bomb!', color: '#93C5FD', accent: '#FFFFFF' },
  Psychic: { id: 'z_psychic', name: 'Shattered Psyche', element: 'Psychic', power: 195, tagline: 'Dimensional Mind Warp!', color: '#F472B6', accent: '#E879F9' },
  Bug: { id: 'z_bug', name: 'Savage Spin-Out', element: 'Bug', power: 185, tagline: 'Chitin Cyclone Barrage!', color: '#84CC16', accent: '#ECFCCB' },
  Rock: { id: 'z_rock', name: 'Continental Crush', element: 'Rock', power: 195, tagline: 'Orbital Meteor Collapse!', color: '#CA8A04', accent: '#FEF08A' },
  Ghost: { id: 'z_ghost', name: 'Never-Ending Nightmare', element: 'Ghost', power: 190, tagline: 'Spectral Void Awakening!', color: '#818CF8', accent: '#312E81' },
  Dragon: { id: 'z_dragon', name: 'Devastating Drake', element: 'Dragon', power: 200, tagline: 'Apex Draconic Nova!', color: '#6366F1', accent: '#F472B6' },
  Dark: { id: 'z_dark', name: 'Black Hole Eclipse', element: 'Dark', power: 195, tagline: 'Event Horizon Collapse!', color: '#64748B', accent: '#A855F7' },
  Steel: { id: 'z_steel', name: 'Corkscrew Crash', element: 'Steel', power: 195, tagline: 'Titanium Drill Impact!', color: '#CBD5E1', accent: '#38BDF8' },
  Fairy: { id: 'z_fairy', name: 'Twinkle Tackle', element: 'Fairy', power: 195, tagline: 'Starlight Prism Burst!', color: '#F9A8D4', accent: '#FDE047' },
};

/* =========================================================
   3. DYNAMAX & GIGANTAMAX SYSTEM
   3-turn stadium growth, 1.5x HP boost, Max Moves & G-Max
   ========================================================= */
export interface GigantamaxFormDef {
  speciesId: number;
  name: string;
  gmaxMoveName: string;
  element: ElementType;
  power: number;
  bonusEffect: 'sun' | 'rain' | 'sand' | 'hail' | 'heal' | 'boost' | 'paralyze';
  auraColor: string;
  pokeApiFormId?: number;
}

export const GIGANTAMAX_FORMS: Record<number, GigantamaxFormDef> = {
  3: { speciesId: 3, name: 'G-Max Venusaur', gmaxMoveName: 'G-Max Vine Lash', element: 'Grass', power: 145, bonusEffect: 'heal', auraColor: '#22C55E', pokeApiFormId: 10195 },
  6: { speciesId: 6, name: 'G-Max Charizard', gmaxMoveName: 'G-Max Wildfire', element: 'Fire', power: 150, bonusEffect: 'sun', auraColor: '#EF4444', pokeApiFormId: 10196 },
  9: { speciesId: 9, name: 'G-Max Blastoise', gmaxMoveName: 'G-Max Cannonade', element: 'Water', power: 145, bonusEffect: 'rain', auraColor: '#38BDF8', pokeApiFormId: 10197 },
  25: { speciesId: 25, name: 'G-Max Pikachu', gmaxMoveName: 'G-Max Volt Crash', element: 'Electric', power: 145, bonusEffect: 'paralyze', auraColor: '#FACC15', pokeApiFormId: 10199 },
  68: { speciesId: 68, name: 'G-Max Machamp', gmaxMoveName: 'G-Max Chi Strike', element: 'Fighting', power: 145, bonusEffect: 'boost', auraColor: '#F97316', pokeApiFormId: 10201 },
  94: { speciesId: 94, name: 'G-Max Gengar', gmaxMoveName: 'G-Max Terror', element: 'Ghost', power: 145, bonusEffect: 'boost', auraColor: '#A855F7', pokeApiFormId: 10202 },
  131: { speciesId: 131, name: 'G-Max Lapras', gmaxMoveName: 'G-Max Resonance', element: 'Ice', power: 145, bonusEffect: 'hail', auraColor: '#67E8F9', pokeApiFormId: 10204 },
  133: { speciesId: 133, name: 'G-Max Eevee', gmaxMoveName: 'G-Max Cuddle', element: 'Normal', power: 135, bonusEffect: 'heal', auraColor: '#FBBF24', pokeApiFormId: 10205 },
  143: { speciesId: 143, name: 'G-Max Snorlax', gmaxMoveName: 'G-Max Replenish', element: 'Normal', power: 145, bonusEffect: 'heal', auraColor: '#4ADE80', pokeApiFormId: 10206 },
  231: { speciesId: 231, name: 'G-Max Corviknight', gmaxMoveName: 'G-Max Wind Rage', element: 'Flying', power: 140, bonusEffect: 'boost', auraColor: '#93C5FD', pokeApiFormId: 10212 },
  232: { speciesId: 232, name: 'G-Max Toxtricity', gmaxMoveName: 'G-Max Stun Shock', element: 'Electric', power: 145, bonusEffect: 'paralyze', auraColor: '#C084FC', pokeApiFormId: 10219 },
};

export interface MaxMoveMeta {
  name: string;
  weather?: BattleWeather;
  atkBoost?: number;
  healSelf?: number;
}

export const MAX_MOVES_BY_ELEMENT: Record<ElementType, MaxMoveMeta> = {
  Normal: { name: 'Max Strike', atkBoost: 1.15 },
  Fire: { name: 'Max Flare', weather: 'sun' },
  Water: { name: 'Max Geyser', weather: 'rain' },
  Grass: { name: 'Max Overgrowth', healSelf: 0.14 },
  Electric: { name: 'Max Lightning', atkBoost: 1.15 },
  Ice: { name: 'Max Hailstorm', weather: 'hail' },
  Fighting: { name: 'Max Knuckle', atkBoost: 1.25 },
  Poison: { name: 'Max Ooze', atkBoost: 1.2 },
  Ground: { name: 'Max Quake', atkBoost: 1.15 },
  Flying: { name: 'Max Airstream', atkBoost: 1.2 },
  Psychic: { name: 'Max Mindstorm', healSelf: 0.1 },
  Bug: { name: 'Max Flutterby', atkBoost: 1.15 },
  Rock: { name: 'Max Rockfall', weather: 'sand' },
  Ghost: { name: 'Max Phantasm', atkBoost: 1.15 },
  Dragon: { name: 'Max Wyrmwind', atkBoost: 1.18 },
  Dark: { name: 'Max Darkness', atkBoost: 1.15 },
  Steel: { name: 'Max Steelspike', atkBoost: 1.18 },
  Fairy: { name: 'Max Starfall', healSelf: 0.12 },
};

export function getGMaxSpriteUrl(gmax: GigantamaxFormDef, shiny = false, back = false): string | null {
  if (!gmax.pokeApiFormId) return null;
  const shinySeg = shiny ? 'shiny/' : '';
  const dir = back ? 'back/' : '';
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${dir}${shinySeg}${gmax.pokeApiFormId}.gif`;
}

/* =========================================================
   4. WEATHER, ABILITIES & HELD ITEMS
   ========================================================= */
export type BattleWeather = 'clear' | 'sun' | 'rain' | 'sand' | 'hail';

export const WEATHER_META: Record<BattleWeather, { label: string; color: string; bg: string; desc: string }> = {
  clear: { label: 'Clear Sky', color: '#CBD5E1', bg: 'bg-slate-800/70', desc: 'Standard battle conditions.' },
  sun: { label: 'Harsh Sun', color: '#FACC15', bg: 'bg-amber-500/25', desc: 'Fire +40% · Water -35% · Solar Beam boosts' },
  rain: { label: 'Heavy Rain', color: '#38BDF8', bg: 'bg-sky-500/25', desc: 'Water +40% · Fire -35% · Thunder boosts' },
  sand: { label: 'Sandstorm', color: '#D97706', bg: 'bg-amber-700/30', desc: 'Rock SpDef up · Chips non-Rock/Ground/Steel' },
  hail: { label: 'Snow / Hail', color: '#67E8F9', bg: 'bg-cyan-500/25', desc: 'Ice boosted · Chips non-Ice Pokémon' },
};

export function getWeatherDamageModifier(weather: BattleWeather, element: ElementType, moveId: string): number {
  if (weather === 'sun') {
    if (element === 'Fire') return 1.4;
    if (element === 'Water') return 0.65;
    if (moveId === 'solar_beam') return 1.25;
  } else if (weather === 'rain') {
    if (element === 'Water') return 1.4;
    if (element === 'Fire') return 0.65;
  } else if (weather === 'hail' && element === 'Ice') {
    return 1.2;
  } else if (weather === 'sand' && (element === 'Rock' || element === 'Ground')) {
    return 1.15;
  }
  return 1;
}

export function getAutoWeatherFromAbility(abilityName: string): BattleWeather | null {
  switch (abilityName) {
    case 'Drought':
    case 'Orichalcum Pulse':
      return 'sun';
    case 'Drizzle':
      return 'rain';
    case 'Sand Stream':
      return 'sand';
    case 'Snow Warning':
      return 'hail';
    default:
      return null;
  }
}

export function getAbilityOffenseMultiplier(
  abilityName: string,
  move: MoveDef,
  attacker: MonsterInstance,
  isStab: boolean
): { mult: number; label?: string } {
  const hpRatio = attacker.currentHp / Math.max(1, attacker.maxHp);
  if (abilityName === 'Overgrow' && move.element === 'Grass' && hpRatio <= 0.35) {
    return { mult: 1.5, label: 'Overgrow!' };
  }
  if (abilityName === 'Blaze' && move.element === 'Fire' && hpRatio <= 0.35) {
    return { mult: 1.5, label: 'Blaze!' };
  }
  if (abilityName === 'Torrent' && move.element === 'Water' && hpRatio <= 0.35) {
    return { mult: 1.5, label: 'Torrent!' };
  }
  if (abilityName === 'Swarm' && move.element === 'Bug' && hpRatio <= 0.35) {
    return { mult: 1.5, label: 'Swarm!' };
  }
  if (abilityName === 'Tough Claws' && move.category === 'Physical') {
    return { mult: 1.3, label: 'Tough Claws!' };
  }
  if (abilityName === 'Sheer Force' && move.statusChance && move.statusChance > 0) {
    return { mult: 1.25, label: 'Sheer Force!' };
  }
  if (abilityName === 'Iron Fist' && (move.id.includes('punch') || move.id === 'close_combat')) {
    return { mult: 1.25, label: 'Iron Fist!' };
  }
  if (abilityName === 'Technician' && move.power > 0 && move.power <= 60) {
    return { mult: 1.4, label: 'Technician!' };
  }
  if (abilityName === 'Mega Launcher' && (move.id.includes('pulse') || move.id.includes('beam') || move.id === 'aura_sphere')) {
    return { mult: 1.35, label: 'Mega Launcher!' };
  }
  if (abilityName === 'Adaptability' && isStab) {
    return { mult: 1.33, label: 'Adaptability!' };
  }
  if (abilityName === 'Punk Rock' && (move.id === 'bug_buzz' || move.id === 'thunderbolt')) {
    return { mult: 1.25, label: 'Punk Rock!' };
  }
  if (abilityName === 'Pixilate' && move.element === 'Normal') {
    return { mult: 1.2, label: 'Pixilate!' };
  }
  if (abilityName === 'Reckless' && move.recoil && move.recoil > 0) {
    return { mult: 1.25, label: 'Reckless!' };
  }
  if (abilityName === 'Orichalcum Pulse' && move.category === 'Physical') {
    return { mult: 1.2, label: 'Orichalcum Pulse!' };
  }
  if (abilityName === 'Hadron Engine' && move.category === 'Special') {
    return { mult: 1.2, label: 'Hadron Engine!' };
  }
  return { mult: 1 };
}

export function getAbilityDefenseMultiplier(
  abilityName: string,
  move: MoveDef,
  defender: MonsterInstance
): { mult: number; immune?: boolean; label?: string } {
  if (abilityName === 'Levitate' && move.element === 'Ground') {
    return { mult: 0, immune: true, label: 'Levitate!' };
  }
  if (abilityName === 'Flash Fire' && move.element === 'Fire') {
    return { mult: 0, immune: true, label: 'Flash Fire!' };
  }
  if (abilityName === 'Lightning Rod' && move.element === 'Electric') {
    return { mult: 0, immune: true, label: 'Lightning Rod!' };
  }
  if (abilityName === 'Multiscale' && defender.currentHp >= defender.maxHp) {
    return { mult: 0.65, label: 'Multiscale!' };
  }
  if (abilityName === 'Thick Fat' && (move.element === 'Fire' || move.element === 'Ice')) {
    return { mult: 0.55, label: 'Thick Fat!' };
  }
  if (abilityName === 'Delta Stream' && move.element === 'Electric') {
    return { mult: 0.7, label: 'Delta Stream!' };
  }
  return { mult: 1 };
}

export function getHeldItemBattleEffect(
  heldItemId: string | undefined,
  move: MoveDef,
  effectiveness: number
): { dmgMult: number; extraRecoilFraction: number; extraDrainFraction: number; label?: string } {
  if (!heldItemId) return { dmgMult: 1, extraRecoilFraction: 0, extraDrainFraction: 0 };
  if (heldItemId === 'choice_band' && move.category === 'Physical') {
    return { dmgMult: 1.35, extraRecoilFraction: 0, extraDrainFraction: 0, label: 'Choice Band' };
  }
  if (heldItemId === 'choice_specs' && move.category === 'Special') {
    return { dmgMult: 1.35, extraRecoilFraction: 0, extraDrainFraction: 0, label: 'Choice Specs' };
  }
  if (heldItemId === 'life_orb') {
    return { dmgMult: 1.3, extraRecoilFraction: 0.08, extraDrainFraction: 0, label: 'Life Orb' };
  }
  if (heldItemId === 'expert_belt' && effectiveness >= 1.5) {
    return { dmgMult: 1.25, extraRecoilFraction: 0, extraDrainFraction: 0, label: 'Expert Belt' };
  }
  if (heldItemId === 'shell_bell') {
    return { dmgMult: 1, extraRecoilFraction: 0, extraDrainFraction: 0.15, label: 'Shell Bell' };
  }
  return { dmgMult: 1, extraRecoilFraction: 0, extraDrainFraction: 0 };
}

/* =========================================================
   5. INTELLIGENT TRAINER / BOSS AI
   ========================================================= */
export function selectSmartEnemyMove(
  attacker: MonsterInstance,
  defender: MonsterInstance,
  weather: BattleWeather,
  intelligence: 'wild' | 'trainer' | 'gym' | 'elite' | 'boss'
): string {
  const usable = attacker.moves.filter((m) => m.pp > 0 && MOVES[m.moveId]);
  if (usable.length === 0) return attacker.moves[0]?.moveId ?? 'tackle';
  if (intelligence === 'wild' && Math.random() < 0.7) {
    return usable[Math.floor(Math.random() * usable.length)].moveId;
  }

  const atkSp = SPECIES_BY_ID[attacker.speciesId];
  const defSp = SPECIES_BY_ID[defender.speciesId];
  if (!atkSp || !defSp) return usable[0].moveId;

  const hpRatio = attacker.currentHp / Math.max(1, attacker.maxHp);
  const scored = usable.map((slot) => {
    const mv = MOVES[slot.moveId];
    let score = 10;

    if (mv.category === 'Status') {
      if (mv.healFraction && hpRatio < 0.48) score += 75;
      else if (mv.healFraction) score -= 25;
      else if (mv.atkBoost && hpRatio > 0.65) score += 34;
      else if (mv.statusEffect && defender.status === 'None' && defender.currentHp / defender.maxHp > 0.5) score += 42;
      else if (mv.isProtect && hpRatio < 0.3) score += 26;
      else score -= 18;
      return { moveId: slot.moveId, score };
    }

    const eff = getTypeEffectiveness(mv.element, defSp.element, defSp.secondaryElement);
    if (eff === 0) return { moveId: slot.moveId, score: -100 };

    const stab = atkSp.element === mv.element || atkSp.secondaryElement === mv.element ? 1.5 : 1;
    const weatherMult = getWeatherDamageModifier(weather, mv.element, mv.id);
    const off = mv.category === 'Physical' ? attacker.stats.atk : attacker.stats.spAtk;
    const def = mv.category === 'Physical' ? defender.stats.def : defender.stats.spDef;
    const estPower = mv.power * stab * eff * weatherMult * (off / Math.max(10, def)) * (mv.accuracy / 100);
    score = estPower;

    if (eff >= 2) score += 25;
    if (mv.drain && hpRatio < 0.6) score += 18;
    if (mv.recoil && hpRatio < 0.35) score -= 22;
    if ((mv.priority ?? 0) > 0 && defender.currentHp / defender.maxHp < 0.32) score += 30;
    if (intelligence === 'trainer') score += (Math.random() - 0.5) * 35;
    if (intelligence === 'gym') score += (Math.random() - 0.5) * 16;

    return { moveId: slot.moveId, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].moveId;
}

/**
 * Strategic switching AI for Gym Leaders, Elite Four, Champions, Master Trainers & Battle Tower.
 * Switches out if the active Pokémon suffers >= 2x weakness and a healthy resistant teammate exists.
 */
export function selectSmartEnemySwitch(
  activeEnemy: MonsterInstance,
  enemies: MonsterInstance[],
  currentIdx: number,
  playerMon: MonsterInstance,
  intelligence: 'wild' | 'trainer' | 'gym' | 'elite' | 'boss'
): number | null {
  if (intelligence === 'wild' || intelligence === 'trainer' || intelligence === 'boss') return null;
  if (enemies.length <= 1) return null;

  const hpRatio = activeEnemy.currentHp / Math.max(1, activeEnemy.maxHp);
  if (hpRatio < 0.22 || hpRatio > 0.85) return null; // Only switch tactically mid-fight

  const pSp = SPECIES_BY_ID[playerMon.speciesId];
  const eSp = SPECIES_BY_ID[activeEnemy.speciesId];
  if (!pSp || !eSp) return null;

  const threatToActive = Math.max(
    getTypeEffectiveness(pSp.element, eSp.element, eSp.secondaryElement),
    pSp.secondaryElement ? getTypeEffectiveness(pSp.secondaryElement, eSp.element, eSp.secondaryElement) : 0
  );
  if (threatToActive < 2) return null;

  const switchChance = intelligence === 'elite' ? 0.45 : 0.28;
  if (Math.random() > switchChance) return null;

  let bestIdx: number | null = null;
  let bestScore = 0;

  for (let i = 0; i < enemies.length; i++) {
    if (i === currentIdx) continue;
    const cand = enemies[i];
    if (cand.currentHp <= 0 || cand.currentHp / Math.max(1, cand.maxHp) < 0.45) continue;
    const cSp = SPECIES_BY_ID[cand.speciesId];
    if (!cSp) continue;

    const defThreat = Math.max(
      getTypeEffectiveness(pSp.element, cSp.element, cSp.secondaryElement),
      pSp.secondaryElement ? getTypeEffectiveness(pSp.secondaryElement, cSp.element, cSp.secondaryElement) : 0
    );
    const offEdge = Math.max(
      getTypeEffectiveness(cSp.element, pSp.element, pSp.secondaryElement),
      cSp.secondaryElement ? getTypeEffectiveness(cSp.secondaryElement, pSp.element, pSp.secondaryElement) : 0
    );
    const score = offEdge * 2 - defThreat;
    if (defThreat <= 1 && offEdge >= 1.5 && score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/* =========================================================
   6. LEGENDARY BOSS BATTLES (All 12 Requested Icons)
   Multi-phase encounters with weather shifts, boss HP bar
   phases, signature moves, and rare loot rewards.
   ========================================================= */
export interface LegendaryBossDef {
  id: string;
  speciesId: number;
  name: string;
  title: string;
  regionLabel: string;
  zoneId: ZoneId;
  level: number;
  bossHpMultiplier: number;
  weatherOnStart: BattleWeather;
  phase2Weather?: BattleWeather;
  phase2Line: string;
  phase3Line: string;
  accentColor: string;
  moves: string[];
  rewardGold: number;
  rewardXp: number;
  rewardItems: Array<{ itemId: string; quantity: number }>;
  introLine: string;
  defeatLine: string;
}

export const LEGENDARY_BOSSES: LegendaryBossDef[] = [
  {
    id: 'boss_mewtwo',
    speciesId: 150,
    name: 'Mewtwo',
    title: 'Genetic Overlord',
    regionLabel: 'Crystal Cave Depth',
    zoneId: 'crystal_cave',
    level: 52,
    bossHpMultiplier: 2.1,
    weatherOnStart: 'clear',
    phase2Weather: 'sand',
    phase2Line: 'Mewtwo unleashed a psychic storm! Sp.Atk surged!',
    phase3Line: 'Mewtwo entered MEGA OVERDRIVE — brace for Astral Ruin!',
    accentColor: '#C084FC',
    moves: ['psychic', 'shadow_ball', 'aura_sphere', 'future_sight'],
    rewardGold: 4500,
    rewardXp: 320,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'rare_candy', quantity: 3 }, { itemId: 'choice_specs', quantity: 1 }],
    introLine: 'A colossal psychic presence shatters the silence. Can you prove your bond?',
    defeatLine: 'Mewtwo bows in quiet respect and leaves behind a glowing artifact.',
  },
  {
    id: 'boss_rayquaza',
    speciesId: 185,
    name: 'Rayquaza',
    title: 'Sky High Sovereign',
    regionLabel: 'Sky Pillar Peak',
    zoneId: 'waterfall_mountains',
    level: 56,
    bossHpMultiplier: 2.2,
    weatherOnStart: 'clear',
    phase2Weather: 'rain',
    phase2Line: 'Rayquaza tore through the ozone layer — Delta winds howl!',
    phase3Line: 'Rayquaza blazes with emerald energy — Dragon Ascent intensifies!',
    accentColor: '#10B981',
    moves: ['dragon_claw', 'air_slash', 'draco_meteor', 'brave_bird'],
    rewardGold: 5000,
    rewardXp: 360,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 4 }, { itemId: 'rare_candy', quantity: 3 }, { itemId: 'life_orb', quantity: 1 }],
    introLine: 'Emerald scales pierce the storm clouds as Rayquaza descends!',
    defeatLine: 'The skies calm as the Dragon Sovereign acknowledges your strength.',
  },
  {
    id: 'boss_arceus',
    speciesId: 248,
    name: 'Arceus',
    title: 'The Original One',
    regionLabel: 'Hall of Origin',
    zoneId: 'ancient_ruins',
    level: 65,
    bossHpMultiplier: 2.6,
    weatherOnStart: 'sun',
    phase2Weather: 'sand',
    phase2Line: 'Arceus shifted its Judgment Plate! Ancient energy floods the arena!',
    phase3Line: 'The heavens open! Arceus prepares its final cosmic Judgment!',
    accentColor: '#FACC15',
    moves: ['hyper_beam', 'psychic', 'earthquake', 'draco_meteor'],
    rewardGold: 10000,
    rewardXp: 650,
    rewardItems: [{ itemId: 'master_capsule', quantity: 1 }, { itemId: 'rare_candy', quantity: 5 }, { itemId: 'leftovers', quantity: 1 }],
    introLine: 'Time itself stops. The Creator of Legends stands before you.',
    defeatLine: 'A radiant chime echoes across every region. You have passed the divine trial!',
  },
  {
    id: 'boss_giratina',
    speciesId: 202,
    name: 'Giratina',
    title: 'Lord of Distortion',
    regionLabel: 'Shadow Rift Ruins',
    zoneId: 'ancient_ruins',
    level: 58,
    bossHpMultiplier: 2.3,
    weatherOnStart: 'clear',
    phase2Weather: 'hail',
    phase2Line: 'Reality warps as Giratina tears open the Distortion World!',
    phase3Line: 'Dark shadows surge around the arena — phase three begun!',
    accentColor: '#818CF8',
    moves: ['shadow_ball', 'shadow_claw', 'dragon_pulse', 'outrage'],
    rewardGold: 5200,
    rewardXp: 380,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 4 }, { itemId: 'rare_candy', quantity: 3 }, { itemId: 'focus_sash', quantity: 1 }],
    introLine: 'Gravity tilts sideways as Giratina emerges from the mirror realm!',
    defeatLine: 'The rift seals shut as Giratina concedes the battle.',
  },
  {
    id: 'boss_dialga',
    speciesId: 200,
    name: 'Dialga',
    title: 'Temporal Deity',
    regionLabel: 'Spear Pillar North',
    zoneId: 'ancient_ruins',
    level: 57,
    bossHpMultiplier: 2.25,
    weatherOnStart: 'sand',
    phase2Weather: 'hail',
    phase2Line: 'Clockhands reverse! Dialga accelerates its temporal roar!',
    phase3Line: 'Temporal energy peaks! Every strike echoes through time!',
    accentColor: '#38BDF8',
    moves: ['flash_cannon', 'dragon_pulse', 'draco_meteor', 'earthquake'],
    rewardGold: 5000,
    rewardXp: 360,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 3 }, { itemId: 'rare_candy', quantity: 3 }, { itemId: 'rocky_helmet', quantity: 1 }],
    introLine: 'The heartbeat of time resounds as Dialga takes the field!',
    defeatLine: 'Time resumes its gentle flow. Dialga grants you its blessing.',
  },
  {
    id: 'boss_palkia',
    speciesId: 201,
    name: 'Palkia',
    title: 'Spatial Deity',
    regionLabel: 'Spear Pillar South',
    zoneId: 'waterfall_mountains',
    level: 57,
    bossHpMultiplier: 2.25,
    weatherOnStart: 'rain',
    phase2Weather: 'clear',
    phase2Line: 'Space folds violently around the stadium!',
    phase3Line: 'Palkia glows pearl-violet — Spatial Rend surges!',
    accentColor: '#F472B6',
    moves: ['surf', 'hydro_pump', 'dragon_pulse', 'draco_meteor'],
    rewardGold: 5000,
    rewardXp: 360,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 3 }, { itemId: 'rare_candy', quantity: 3 }, { itemId: 'shell_bell', quantity: 1 }],
    introLine: 'Stars shimmer through cracked skies as Palkia warps onto the arena!',
    defeatLine: 'Space stabilizes smoothly. Palkia respects your mastery.',
  },
  {
    id: 'boss_lugia',
    speciesId: 168,
    name: 'Lugia',
    title: 'Guardian of the Seas',
    regionLabel: 'Whirl Island Depths',
    zoneId: 'waterfall_mountains',
    level: 54,
    bossHpMultiplier: 2.15,
    weatherOnStart: 'rain',
    phase2Weather: 'rain',
    phase2Line: 'A thunderous sea squall intensifies around Lugia!',
    phase3Line: 'Lugia spreads silver wings for an Aeroblast finale!',
    accentColor: '#60A5FA',
    moves: ['air_slash', 'surf', 'psychic', 'future_sight'],
    rewardGold: 4600,
    rewardXp: 330,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 4 }, { itemId: 'rare_candy', quantity: 2 }, { itemId: 'leftovers', quantity: 1 }],
    introLine: 'Silver waves rise high as the Ocean Guardian awakens!',
    defeatLine: 'The storm recedes into a gleaming sunrise over the falls.',
  },
  {
    id: 'boss_hooh',
    speciesId: 169,
    name: 'Ho-Oh',
    title: 'Rainbow Phoenix',
    regionLabel: 'Bell Tower Summit',
    zoneId: 'pine_highlands',
    level: 54,
    bossHpMultiplier: 2.15,
    weatherOnStart: 'sun',
    phase2Weather: 'sun',
    phase2Line: 'Sacred seven-colored flames bathe the battlefield in sunlight!',
    phase3Line: 'Ho-Oh erupts in rainbow fire — attack power skyrockets!',
    accentColor: '#F97316',
    moves: ['flamethrower', 'brave_bird', 'fire_blast', 'solar_beam'],
    rewardGold: 4600,
    rewardXp: 330,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 4 }, { itemId: 'rare_candy', quantity: 2 }, { itemId: 'expert_belt', quantity: 1 }],
    introLine: 'A dazzling rainbow pierces the sky as Ho-Oh descends!',
    defeatLine: 'A golden feather drifts safely into your hands.',
  },
  {
    id: 'boss_groudon',
    speciesId: 244,
    name: 'Groudon',
    title: 'Continent Shaper',
    regionLabel: 'Magma Caldera',
    zoneId: 'desert_valley',
    level: 55,
    bossHpMultiplier: 2.2,
    weatherOnStart: 'sun',
    phase2Weather: 'sun',
    phase2Line: 'Drought intensifies! Lava fissures crack open beneath you!',
    phase3Line: 'Primal heat surges — Groudon unleashes maximum force!',
    accentColor: '#DC2626',
    moves: ['earthquake', 'fire_blast', 'stone_edge', 'solar_beam'],
    rewardGold: 4800,
    rewardXp: 340,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 3 }, { itemId: 'rare_candy', quantity: 3 }, { itemId: 'choice_band', quantity: 1 }],
    introLine: 'The earth trembles violently as Groudon rises from magma!',
    defeatLine: 'The magma cools quietly as the Continent Shaper yields.',
  },
  {
    id: 'boss_kyogre',
    speciesId: 245,
    name: 'Kyogre',
    title: 'Ocean Sovereign',
    regionLabel: 'Abyssal Trench',
    zoneId: 'waterfall_mountains',
    level: 55,
    bossHpMultiplier: 2.2,
    weatherOnStart: 'rain',
    phase2Weather: 'rain',
    phase2Line: 'Torrential Drizzle drowns the arena in crashing tides!',
    phase3Line: 'Primal blue light explodes — Kyogre charges Hydro Pump!',
    accentColor: '#2563EB',
    moves: ['hydro_pump', 'surf', 'ice_beam', 'thunder'],
    rewardGold: 4800,
    rewardXp: 340,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 3 }, { itemId: 'rare_candy', quantity: 3 }, { itemId: 'choice_specs', quantity: 1 }],
    introLine: 'Dark storm clouds gather instantly as Kyogre surfaces!',
    defeatLine: 'The waves part calmly, revealing shining treasures.',
  },
  {
    id: 'boss_zekrom',
    speciesId: 247,
    name: 'Zekrom',
    title: 'Dragon of Ideals',
    regionLabel: 'Thunder Spire',
    zoneId: 'electric_city',
    level: 56,
    bossHpMultiplier: 2.2,
    weatherOnStart: 'rain',
    phase2Weather: 'rain',
    phase2Line: 'Zekrom’s turbine roars with blinding azure lightning!',
    phase3Line: 'High-voltage overdrive surges across the whole arena!',
    accentColor: '#38BDF8',
    moves: ['thunderbolt', 'dragon_claw', 'thunder', 'outrage'],
    rewardGold: 4900,
    rewardXp: 350,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 3 }, { itemId: 'rare_candy', quantity: 3 }, { itemId: 'life_orb', quantity: 1 }],
    introLine: 'Thunder cracks the horizon as Zekrom challenges your ideals!',
    defeatLine: 'Sparks dance gently as Zekrom salutes a worthy Trainer.',
  },
  {
    id: 'boss_reshiram',
    speciesId: 246,
    name: 'Reshiram',
    title: 'Dragon of Truth',
    regionLabel: 'Blazing Altar',
    zoneId: 'desert_valley',
    level: 56,
    bossHpMultiplier: 2.2,
    weatherOnStart: 'sun',
    phase2Weather: 'sun',
    phase2Line: 'Reshiram’s tail blazes white-hot, superheating the air!',
    phase3Line: 'Truth flares into an unstoppable inferno!',
    accentColor: '#F97316',
    moves: ['flamethrower', 'fire_blast', 'dragon_pulse', 'draco_meteor'],
    rewardGold: 4900,
    rewardXp: 350,
    rewardItems: [{ itemId: 'ultra_capsule', quantity: 3 }, { itemId: 'rare_candy', quantity: 3 }, { itemId: 'expert_belt', quantity: 1 }],
    introLine: 'Roaring flames illuminate the sky as Reshiram lands before you!',
    defeatLine: 'Warm embers sparkle softly as Reshiram grants your victory.',
  },
];

export const LEGENDARY_BOSS_BY_ID: Record<string, LegendaryBossDef> = Object.fromEntries(
  LEGENDARY_BOSSES.map((b) => [b.id, b])
);

export function buildBossTrainerDef(boss: LegendaryBossDef): TrainerDef {
  return {
    id: boss.id,
    name: boss.name,
    title: `LEGENDARY BOSS · ${boss.title}`,
    rewardGold: boss.rewardGold,
    rewardItems: boss.rewardItems,
    introLine: boss.introLine,
    defeatLine: boss.defeatLine,
    bossId: boss.id,
    isChampion: false,
    spritePalette: { hair: boss.accentColor, outfit: '#0F172A', skin: '#E2E8F0' },
    party: [{ speciesId: boss.speciesId, level: boss.level, moves: boss.moves }],
  };
}

export const DOUBLE_BATTLE_TRAINER: TrainerDef = {
  id: 'double_arena_champs',
  name: 'Duo Aria & Leon',
  title: '2v2 Double Battle Aces',
  doubleBattle: true,
  rewardGold: 3200,
  rewardItems: [
    { itemId: 'ultra_capsule', quantity: 3 },
    { itemId: 'rare_candy', quantity: 2 },
    { itemId: 'leftovers', quantity: 1 },
  ],
  introLine: 'Welcome to the 2v2 Double Battle Stadium! Show us your teamwork!',
  defeatLine: 'What incredible synergy between your two Pokémon! Respect!',
  spritePalette: { hair: '#F472B6', outfit: '#2563EB', skin: '#FED7AA' },
  party: [
    { speciesId: 6, level: 34, moves: ['flamethrower', 'dragon_claw', 'air_slash', 'fire_blast'] },
    { speciesId: 196, level: 34, moves: ['aura_sphere', 'flash_cannon', 'close_combat', 'bullet_punch'] },
    { speciesId: 181, level: 35, moves: ['psychic', 'moonblast', 'shadow_ball', 'calm_mind'] },
    { speciesId: 199, level: 35, moves: ['earthquake', 'dragon_claw', 'crunch', 'stone_edge'] },
  ],
};
