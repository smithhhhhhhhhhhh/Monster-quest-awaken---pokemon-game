import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ELEMENT_META } from '../data/elements';
import { SPECIES_BY_ID } from '../data/monsters';
import { PokemonSprite } from './PokemonSprite';

export interface EvolutionEventData {
  targetUid?: string;
  fromSpeciesId: number;
  toSpeciesId: number;
  isShiny?: boolean;
  learnedMoves?: string[];
  reason?: string;
  requireConfirm?: boolean;
}

interface EvolutionModalProps {
  data: EvolutionEventData;
  onComplete: (didEvolve?: boolean) => void;
}

export function EvolutionModal({ data, onComplete }: EvolutionModalProps) {
  const fromSp = SPECIES_BY_ID[data.fromSpeciesId] ?? SPECIES_BY_ID[1];
  const toSp = SPECIES_BY_ID[data.toSpeciesId] ?? SPECIES_BY_ID[1];
  const [stage, setStage] = useState<'confirm' | 'morphing' | 'revealed'>(
    data.requireConfirm ? 'confirm' : 'morphing'
  );

  useEffect(() => {
    if (stage === 'confirm') {
      soundEngine.playCry(fromSp.id, fromSp.element);
      return;
    }
    if (stage === 'morphing') {
      soundEngine.playCry(fromSp.id, fromSp.element);
      const t = window.setTimeout(() => {
        setStage('revealed');
        soundEngine.playEvolutionFanfare();
        soundEngine.playCry(toSp.id, toSp.element);
      }, 1450);
      return () => clearTimeout(t);
    }
  }, [stage, fromSp.id, fromSp.element, toSp.id, toSp.element]);

  const toMeta = ELEMENT_META[toSp.element];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 flex items-center justify-center p-4 pointer-events-auto">
      <div className="w-full max-w-md bg-slate-900 border-2 border-amber-400 rounded-2xl p-6 text-center shadow-2xl space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/50 text-amber-300 text-xs font-display font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {stage === 'confirm'
              ? 'Evolution Ready!'
              : stage === 'morphing'
              ? 'Evolution in Progress...'
              : 'Evolution Complete!'}
          </span>
        </div>

        <div className="relative mx-auto w-36 h-36 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden">
          {stage !== 'revealed' ? (
            <PokemonSprite
              speciesId={fromSp.id}
              variant="front"
              shiny={data.isShiny}
              alt={fromSp.name}
              className={`w-28 h-28 ${stage === 'morphing' ? 'animate-hit-flash' : 'animate-float-slow'}`}
            />
          ) : (
            <PokemonSprite
              speciesId={toSp.id}
              variant="front"
              shiny={data.isShiny}
              alt={toSp.name}
              className="w-28 h-28 animate-poke-victory"
            />
          )}
        </div>

        {stage === 'confirm' ? (
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-100">
                What? {fromSp.name} wants to evolve into {toSp.name}!
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {data.reason ?? `Evolution unlocked for ${fromSp.name}.`}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  onComplete(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-display font-bold text-sm cursor-pointer"
              >
                Hold Back
              </button>
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  setStage('morphing');
                }}
                className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
              >
                Evolve!
              </button>
            </div>
          </div>
        ) : stage === 'morphing' ? (
          <div>
            <h2 className="font-display text-xl font-bold text-slate-100">
              {fromSp.name} is evolving!
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {data.reason ?? 'Radiant energy surrounds your Pokémon...'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <h2 className="font-display text-xl font-bold text-amber-300">
              Congratulations! {fromSp.name} evolved into {toSp.name}!
            </h2>
            <div className="text-xs text-slate-300">
              #{toSp.dexNumber} · <span className={toMeta.text}>{toSp.element}</span>
              {toSp.secondaryElement && <span> / {toSp.secondaryElement}</span>} · {toSp.region}
            </div>
            {data.learnedMoves && data.learnedMoves.length > 0 && (
              <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-1.5">
                Learned: {data.learnedMoves.join(', ')}!
              </div>
            )}
            <button
              onClick={() => {
                soundEngine.playUiClick();
                onComplete(true);
              }}
              className="mt-2 w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Awesome!
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
