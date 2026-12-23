import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { ELEMENT_META } from '../data/elements';
import { SPECIES_BY_ID } from '../data/monsters';
import { drawCharacterCanvas } from '../phaser/pixelSprites';
import { PlayerCustomization } from '../types/game';
import { ASH_PLAYER_PROFILE } from '../utils/saveManager';
import { PokemonSprite } from './PokemonSprite';

interface NewGameModalProps {
  onCancel: () => void;
  onConfirm: (customization: PlayerCustomization) => void;
}

const STARTER_IDS = [25, 1, 4, 7]; // Pikachu (default), Bulbasaur, Charmander, Squirtle

export function NewGameModal({ onCancel, onConfirm }: NewGameModalProps) {
  const [starterId, setStarterId] = useState(25);
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sprite = drawCharacterCanvas(
      ASH_PLAYER_PROFILE.hairColor,
      ASH_PLAYER_PROFILE.outfitColor,
      ASH_PLAYER_PROFILE.skinColor,
      ASH_PLAYER_PROFILE.gender,
      'down',
      0
    );
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sprite, 0, 0, canvas.width, canvas.height);
  }, []);

  const selectedStarter = SPECIES_BY_ID[starterId];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playCry(selectedStarter.id, selectedStarter.element);
    onConfirm({
      ...ASH_PLAYER_PROFILE,
      starterId,
    });
  };

  return (
    <div className="w-full h-full bg-slate-950 flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-2xl p-6 sm:p-8 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-50">
              Begin Your Journey as Ash Ketchum
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Choose your first partner Pokémon to walk beside you across all 10 interconnected 3D regions.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            Back
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Fixed Main Protagonist — Ash Ketchum */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-950/80 border border-amber-400/50 rounded-2xl p-5 space-y-4 shadow-inner">
              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 rounded-xl bg-slate-800/90 flex items-center justify-center shrink-0 border border-amber-400/60 shadow-lg overflow-hidden">
                  <canvas ref={previewRef} width={96} height={96} className="pixelated w-20 h-20" />
                  {/* Iconic Red/White League Cap Crest */}
                  <span
                    className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-red-600 border border-white/80 text-[9px] font-display font-extrabold text-white tracking-wide shadow"
                    title="Ash's League Cap"
                  >
                    ASH
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    Protagonist
                  </div>
                  <h2 className="font-display text-xl font-extrabold text-slate-50 truncate">
                    {ASH_PLAYER_PROFILE.name}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Pallet Town Pokémon Trainer
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2">
                  <div className="text-slate-500">Hometown</div>
                  <div className="font-semibold text-slate-100">Sunleaf / Pallet</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2">
                  <div className="text-slate-500">Signature Look</div>
                  <div className="font-semibold text-sky-300">Red Cap & Blue Jacket</div>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Step out in Ash Ketchum’s signature red League cap and blue vest. Your chosen partner will walk dynamically beside you through towns, forests, caves, and battle arenas.
              </p>
            </div>
          </div>

          {/* Right: Starter Companion Selection */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <span className="block text-xs font-medium text-slate-400 mb-2.5">
                Choose Your Partner Pokémon
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                {STARTER_IDS.map((id) => {
                  const sp = SPECIES_BY_ID[id];
                  const active = starterId === id;
                  const meta = ELEMENT_META[sp.element];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setStarterId(id);
                        soundEngine.playCry(sp.id, sp.element);
                      }}
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'bg-slate-800 border-amber-400 ring-2 ring-amber-400/30'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <PokemonSprite
                        speciesId={sp.id}
                        variant="front"
                        alt={sp.name}
                        className="w-16 h-16 mx-auto animate-float-slow mb-1.5"
                      />
                      <div className="font-display font-bold text-sm text-slate-100">{sp.name}</div>
                      <div className={`text-xs font-medium ${meta.text}`}>
                        {sp.element}
                        {sp.secondaryElement ? ` / ${sp.secondaryElement}` : ''}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Starter Details */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-1.5">
                  <h3 className="font-display text-lg font-bold text-amber-300">
                    #{selectedStarter.dexNumber} {selectedStarter.name}
                  </h3>
                  <span className="text-xs text-slate-400 font-medium">
                    Ability: {selectedStarter.ability.name}
                  </span>
                </div>
                <p className="text-sm text-slate-300 mb-3">{selectedStarter.description}</p>
                <div className="grid grid-cols-6 gap-1.5 text-center font-mono-num text-xs">
                  <div className="bg-slate-900 rounded-lg py-1.5 px-1">
                    <div className="text-slate-500">HP</div>
                    <div className="text-slate-100 font-bold">{selectedStarter.baseStats.hp}</div>
                  </div>
                  <div className="bg-slate-900 rounded-lg py-1.5 px-1">
                    <div className="text-slate-500">ATK</div>
                    <div className="text-slate-100 font-bold">{selectedStarter.baseStats.atk}</div>
                  </div>
                  <div className="bg-slate-900 rounded-lg py-1.5 px-1">
                    <div className="text-slate-500">DEF</div>
                    <div className="text-slate-100 font-bold">{selectedStarter.baseStats.def}</div>
                  </div>
                  <div className="bg-slate-900 rounded-lg py-1.5 px-1">
                    <div className="text-slate-500">SP.A</div>
                    <div className="text-slate-100 font-bold">{selectedStarter.baseStats.spAtk}</div>
                  </div>
                  <div className="bg-slate-900 rounded-lg py-1.5 px-1">
                    <div className="text-slate-500">SP.D</div>
                    <div className="text-slate-100 font-bold">{selectedStarter.baseStats.spDef}</div>
                  </div>
                  <div className="bg-slate-900 rounded-lg py-1.5 px-1">
                    <div className="text-slate-500">SPD</div>
                    <div className="text-slate-100 font-bold">{selectedStarter.baseStats.spd}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="submit"
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base shadow-lg cursor-pointer transition-transform active:scale-95"
              >
                Start Adventure as Ash
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
