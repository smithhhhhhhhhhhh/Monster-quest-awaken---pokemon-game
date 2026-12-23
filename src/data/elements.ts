import { ElementType, RegionName } from '../types/game';

export const ELEMENTS: ElementType[] = [
  'Normal',
  'Fire',
  'Water',
  'Grass',
  'Electric',
  'Ice',
  'Fighting',
  'Poison',
  'Ground',
  'Flying',
  'Psychic',
  'Bug',
  'Rock',
  'Ghost',
  'Dragon',
  'Dark',
  'Steel',
  'Fairy',
];

export const REGIONS: RegionName[] = [
  'Kanto',
  'Johto',
  'Hoenn',
  'Sinnoh',
  'Unova',
  'Kalos',
  'Alola',
  'Galar',
  'Paldea',
];

export const ELEMENT_META: Record<
  ElementType,
  { color: string; bg: string; border: string; text: string; short: string }
> = {
  Normal: {
    color: '#A8A77A',
    bg: 'bg-stone-500/20',
    border: 'border-stone-400/50',
    text: 'text-stone-300',
    short: 'NRM',
  },
  Fire: {
    color: '#F97316',
    bg: 'bg-orange-500/20',
    border: 'border-orange-500/50',
    text: 'text-orange-300',
    short: 'FIR',
  },
  Water: {
    color: '#38BDF8',
    bg: 'bg-sky-500/20',
    border: 'border-sky-500/50',
    text: 'text-sky-300',
    short: 'WTR',
  },
  Grass: {
    color: '#22C55E',
    bg: 'bg-emerald-500/20',
    border: 'border-emerald-500/50',
    text: 'text-emerald-300',
    short: 'GRS',
  },
  Electric: {
    color: '#FACC15',
    bg: 'bg-yellow-500/20',
    border: 'border-yellow-500/50',
    text: 'text-yellow-300',
    short: 'ELC',
  },
  Ice: {
    color: '#67E8F9',
    bg: 'bg-cyan-400/20',
    border: 'border-cyan-400/50',
    text: 'text-cyan-200',
    short: 'ICE',
  },
  Fighting: {
    color: '#EF4444',
    bg: 'bg-red-600/20',
    border: 'border-red-500/50',
    text: 'text-red-300',
    short: 'FGT',
  },
  Poison: {
    color: '#C084FC',
    bg: 'bg-purple-500/20',
    border: 'border-purple-500/50',
    text: 'text-purple-300',
    short: 'PSN',
  },
  Ground: {
    color: '#D97706',
    bg: 'bg-amber-600/20',
    border: 'border-amber-500/50',
    text: 'text-amber-300',
    short: 'GRD',
  },
  Flying: {
    color: '#93C5FD',
    bg: 'bg-indigo-400/20',
    border: 'border-indigo-400/50',
    text: 'text-indigo-200',
    short: 'FLY',
  },
  Psychic: {
    color: '#F472B6',
    bg: 'bg-pink-500/20',
    border: 'border-pink-500/50',
    text: 'text-pink-300',
    short: 'PSY',
  },
  Bug: {
    color: '#84CC16',
    bg: 'bg-lime-500/20',
    border: 'border-lime-500/50',
    text: 'text-lime-300',
    short: 'BUG',
  },
  Rock: {
    color: '#CA8A04',
    bg: 'bg-yellow-700/20',
    border: 'border-yellow-600/50',
    text: 'text-yellow-200',
    short: 'RCK',
  },
  Ghost: {
    color: '#818CF8',
    bg: 'bg-violet-600/20',
    border: 'border-violet-500/50',
    text: 'text-violet-300',
    short: 'GHO',
  },
  Dragon: {
    color: '#6366F1',
    bg: 'bg-indigo-600/20',
    border: 'border-indigo-500/50',
    text: 'text-indigo-300',
    short: 'DRG',
  },
  Dark: {
    color: '#64748B',
    bg: 'bg-slate-700/35',
    border: 'border-slate-500/50',
    text: 'text-slate-300',
    short: 'DRK',
  },
  Steel: {
    color: '#CBD5E1',
    bg: 'bg-slate-400/20',
    border: 'border-slate-300/50',
    text: 'text-slate-200',
    short: 'STL',
  },
  Fairy: {
    color: '#F9A8D4',
    bg: 'bg-rose-400/20',
    border: 'border-rose-300/50',
    text: 'text-rose-200',
    short: 'FRY',
  },
};

const CHART: Record<ElementType, Partial<Record<ElementType, number>>> = {
  Normal: { Rock: 0.5, Steel: 0.5, Ghost: 0 },
  Fire: { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 2, Bug: 2, Rock: 0.5, Dragon: 0.5, Steel: 2 },
  Water: { Fire: 2, Water: 0.5, Grass: 0.5, Ground: 2, Rock: 2, Dragon: 0.5 },
  Grass: { Fire: 0.5, Water: 2, Grass: 0.5, Poison: 0.5, Ground: 2, Flying: 0.5, Bug: 0.5, Rock: 2, Dragon: 0.5, Steel: 0.5 },
  Electric: { Water: 2, Grass: 0.5, Electric: 0.5, Ground: 0, Flying: 2, Dragon: 0.5 },
  Ice: { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 0.5, Ground: 2, Flying: 2, Dragon: 2, Steel: 0.5 },
  Fighting: { Normal: 2, Ice: 2, Poison: 0.5, Flying: 0.5, Psychic: 0.5, Bug: 0.5, Rock: 2, Ghost: 0, Dark: 2, Steel: 2, Fairy: 0.5 },
  Poison: { Grass: 2, Poison: 0.5, Ground: 0.5, Rock: 0.5, Ghost: 0.5, Steel: 0, Fairy: 2 },
  Ground: { Fire: 2, Grass: 0.5, Electric: 2, Poison: 2, Flying: 0, Bug: 0.5, Rock: 2, Steel: 2 },
  Flying: { Grass: 2, Electric: 0.5, Fighting: 2, Bug: 2, Rock: 0.5, Steel: 0.5 },
  Psychic: { Fighting: 2, Poison: 2, Psychic: 0.5, Dark: 0, Steel: 0.5 },
  Bug: { Fire: 0.5, Grass: 2, Fighting: 0.5, Poison: 0.5, Flying: 0.5, Psychic: 2, Ghost: 0.5, Dark: 2, Steel: 0.5, Fairy: 0.5 },
  Rock: { Fire: 2, Ice: 2, Fighting: 0.5, Ground: 0.5, Flying: 2, Bug: 2, Steel: 0.5 },
  Ghost: { Normal: 0, Psychic: 2, Ghost: 2, Dark: 0.5 },
  Dragon: { Dragon: 2, Steel: 0.5, Fairy: 0 },
  Dark: { Fighting: 0.5, Psychic: 2, Ghost: 2, Dark: 0.5, Fairy: 0.5 },
  Steel: { Fire: 0.5, Water: 0.5, Electric: 0.5, Ice: 2, Rock: 2, Steel: 0.5, Fairy: 2 },
  Fairy: { Fire: 0.5, Fighting: 2, Poison: 0.5, Dragon: 2, Dark: 2, Steel: 0.5 },
};

export function getTypeEffectiveness(
  moveElement: ElementType,
  defenderPrimary: ElementType,
  defenderSecondary?: ElementType
): number {
  const m1 = CHART[moveElement]?.[defenderPrimary] ?? 1;
  const m2 = defenderSecondary && defenderSecondary !== defenderPrimary ? CHART[moveElement]?.[defenderSecondary] ?? 1 : 1;
  return Number((m1 * m2).toFixed(2));
}
