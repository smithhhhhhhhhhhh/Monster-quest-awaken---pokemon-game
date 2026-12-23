import { MONSTER_SPECIES, SPECIES_BY_ID } from '../data/monsters';
import { SaveData } from '../types/game';
import { PokemonSprite } from './PokemonSprite';

interface ChampionVictoryModalProps {
  save: SaveData;
  onContinueExploring: () => void;
}

export function ChampionVictoryModal({ save, onContinueExploring }: ChampionVictoryModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-900 border-2 border-amber-400 rounded-2xl p-7 text-center shadow-2xl space-y-5">
        <div className="font-display text-xs uppercase tracking-widest text-amber-300 font-bold">
          Hall of Legends · Grand Champion Crowned
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-50">
          Congratulations, Champion {save.player.name}!
        </h1>
        <p className="text-sm text-slate-300 max-w-lg mx-auto">
          You conquered all 8 Elemental Gyms, overcame Rival Kael and the Elite Four, and defeated
          Grand Champion Aurelia atop the Celestial League!
        </p>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 py-2">
          {save.party.map((mon) => {
            const sp = SPECIES_BY_ID[mon.speciesId];
            return (
              <div key={mon.uid} className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                <PokemonSprite
                  speciesId={sp.id}
                  variant="front"
                  shiny={mon.isShiny}
                  alt={sp.name}
                  className="w-14 h-14 mx-auto"
                />
                <div className="text-xs font-bold text-slate-100 truncate mt-1">{sp.name}</div>
                <div className="text-[10px] font-mono-num text-amber-300">Lv.{mon.level}</div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-center gap-6 text-xs font-mono-num text-slate-300">
          <span>Badges: {save.badges.length}/8</span>
          <span>Pokédex: {save.caughtSpecies.length}/{MONSTER_SPECIES.length}</span>
          <span>Gold: {save.gold.toLocaleString()}G</span>
        </div>

        <button
          onClick={onContinueExploring}
          className="px-8 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base cursor-pointer"
        >
          Continue Post-Game & Complete Pokédex
        </button>
      </div>
    </div>
  );
}
