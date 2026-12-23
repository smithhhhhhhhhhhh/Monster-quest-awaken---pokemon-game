import { Heart, Sparkles, Swords } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { ELEMENT_META } from '../data/elements';
import { ITEMS } from '../data/items';
import { SPECIES_BY_ID } from '../data/monsters';
import { preloadPokemonSprites } from '../data/pokemonSprites';
import { InventorySlot, MonsterInstance } from '../types/game';
import { PokemonSprite } from './PokemonSprite';

export type CatchPhase = 'aim' | 'throwing' | 'wobbling' | 'caught' | 'broke_free';

interface CatchMinigameProps {
  wildMonster: MonsterInstance;
  inventory: InventorySlot[];
  onVisualSync: (phase: CatchPhase, ballColor: string, targetXNorm: number) => void;
  onSwitchToBattle: () => void;
  onComplete: (result: {
    caught: boolean;
    usedBallId: string;
    ballsSpent: Record<string, number>;
  }) => void;
}

export function CatchMinigame({
  wildMonster,
  inventory,
  onVisualSync,
  onSwitchToBattle,
  onComplete,
}: CatchMinigameProps) {
  const species = SPECIES_BY_ID[wildMonster.speciesId];
  const elMeta = ELEMENT_META[species.element];

  const availableBalls = useMemo(
    () => inventory.filter((s) => ITEMS[s.itemId]?.category === 'capsule' && s.quantity > 0),
    [inventory]
  );

  const [selectedBallId, setSelectedBallId] = useState<string>(
    availableBalls[0]?.itemId ?? 'capsule_ball'
  );
  const [ballsSpent, setBallsSpent] = useState<Record<string, number>>({});
  const [phase, setPhase] = useState<CatchPhase>('aim');
  const [statusText, setStatusText] = useState(
    `Wild ${species.name} appeared! Time your 3D throw inside the shrinking ring!`
  );
  const [wobbleCount, setWobbleCount] = useState(0);
  const [ringRadius, setRingRadius] = useState(100);
  const [targetNorm, setTargetNorm] = useState(0); // -1..1

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(performance.now());

  const getRemainingCount = useCallback(
    (ballId: string) => {
      const base = inventory.find((s) => s.itemId === ballId)?.quantity ?? 0;
      return Math.max(0, base - (ballsSpent[ballId] ?? 0));
    },
    [inventory, ballsSpent]
  );

  useEffect(() => {
    if (getRemainingCount(selectedBallId) <= 0) {
      const next = availableBalls.find((b) => getRemainingCount(b.itemId) > 0);
      if (next) setSelectedBallId(next.itemId);
    }
  }, [availableBalls, getRemainingCount, selectedBallId]);

  useEffect(() => {
    preloadPokemonSprites([species.id]);
  }, [species.id]);

  useEffect(() => {
    onVisualSync(phase, ITEMS[selectedBallId]?.color || '#EF4444', targetNorm);
  }, [phase, selectedBallId, targetNorm, onVisualSync]);

  useEffect(() => {
    if (phase !== 'aim') return;
    const speedFactor = species.rarity === 'Legendary' ? 1.7 : species.rarity === 'Rare' ? 1.35 : 1.0;

    const tick = (now: number) => {
      const elapsed = (now - startTimeRef.current) / 1000;
      const cycle = (elapsed * 0.85 * speedFactor) % 1;
      setRingRadius(Math.max(14, 100 - cycle * 88));
      setTargetNorm(Math.sin(elapsed * 2.1 * speedFactor));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [phase, species.rarity]);

  const handleThrow = useCallback(() => {
    if (phase !== 'aim') return;
    if (getRemainingCount(selectedBallId) <= 0) {
      setStatusText('Out of Poké Balls of that type!');
      return;
    }

    const ballDef = ITEMS[selectedBallId];
    soundEngine.playThrow();
    setBallsSpent((prev) => ({ ...prev, [selectedBallId]: (prev[selectedBallId] ?? 0) + 1 }));

    let timingBonus = 1.0;
    let throwLabel = 'Nice Throw!';
    if (ringRadius <= 34) {
      timingBonus = 2.1;
      throwLabel = 'EXCELLENT Throw!';
    } else if (ringRadius <= 58) {
      timingBonus = 1.5;
      throwLabel = 'GREAT Throw!';
    } else if (ringRadius > 82) {
      timingBonus = 0.75;
      throwLabel = 'Early Throw!';
    }

    const hpRatio = wildMonster.currentHp / wildMonster.maxHp;
    const hpBonus = 1 + (1 - hpRatio) * 1.4;
    const rawChance =
      (species.catchRate / 255) * (ballDef.catchMultiplier ?? 1) * timingBonus * hpBonus * 0.85;
    const catchProb = ballDef.id === 'master_capsule' ? 1 : Math.min(0.96, Math.max(0.1, rawChance));
    const willCatch = Math.random() < catchProb;

    setPhase('throwing');
    setStatusText(`${throwLabel} Throwing ${ballDef.name}...`);

    setTimeout(() => {
      setPhase('wobbling');
      setWobbleCount(1);
      soundEngine.playWobble();

      setTimeout(() => {
        setWobbleCount(2);
        soundEngine.playWobble();

        setTimeout(() => {
          setWobbleCount(3);
          soundEngine.playWobble();

          setTimeout(() => {
            if (willCatch) {
              soundEngine.playCatchSuccess();
              setPhase('caught');
              setStatusText(`Gotcha! ${species.name} was caught!`);
            } else {
              setPhase('broke_free');
              setStatusText(`Oh no! ${species.name} broke free! Weakening it in battle helps!`);
              setTimeout(() => {
                setPhase('aim');
                setWobbleCount(0);
              }, 1100);
            }
          }, 550);
        }, 550);
      }, 550);
    }, 450);
  }, [phase, getRemainingCount, selectedBallId, ringRadius, wildMonster, species]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (phase === 'aim') handleThrow();
        else if (phase === 'caught') {
          onComplete({ caught: true, usedBallId: selectedBallId, ballsSpent });
        }
      } else if (e.key === 'Escape') {
        onComplete({ caught: false, usedBallId: selectedBallId, ballsSpent });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, handleThrow, onComplete, selectedBallId, ballsSpent]);

  const anyBallsLeft = availableBalls.some((b) => getRemainingCount(b.itemId) > 0);

  const selectedBall = ITEMS[selectedBallId];

  const pokemonReactionClass =
    phase === 'aim'
      ? 'animate-float-slow'
      : phase === 'throwing'
      ? 'scale-95 -translate-y-2 transition-all duration-300'
      : phase === 'wobbling'
      ? 'animate-wobble scale-90 brightness-110 transition-all duration-300'
      : phase === 'caught'
      ? 'animate-poke-victory scale-105 transition-all duration-300'
      : 'animate-hit-flash scale-105 transition-all duration-200';

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-between p-3 sm:p-6 pointer-events-none overflow-hidden">
      {/* Top Compact Pokémon-Style Monster Info Bar */}
      <div className="w-full max-w-2xl mx-auto flex items-center justify-between gap-2 sm:gap-3 bg-slate-950/90 border border-slate-700 rounded-xl px-3 sm:px-3.5 py-2 shadow-xl pointer-events-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <PokemonSprite
            speciesId={species.id}
            variant="icon"
            shiny={wildMonster.isShiny}
            alt={species.name}
            className="w-10 h-10 animate-float-slow shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm text-slate-50 truncate">{species.name}</span>
              {wildMonster.isShiny && (
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-label="Shiny" />
              )}
              <span className={`text-[10px] font-semibold ${elMeta.text}`}>
                {species.element}
                {species.secondaryElement ? `/${species.secondaryElement}` : ''}
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-amber-300 font-mono-num font-bold">
                Lv.{wildMonster.level}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <Heart className="w-2.5 h-2.5 text-rose-400 fill-rose-400 shrink-0" />
              <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${Math.max(0, (wildMonster.currentHp / wildMonster.maxHp) * 100)}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-300 font-mono-num">
                {wildMonster.currentHp}/{wildMonster.maxHp}
              </span>
              <span className="hidden sm:inline text-[10px] text-slate-500">· {species.rarity}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {phase === 'aim' && (
            <button
              onClick={onSwitchToBattle}
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-rose-600/90 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
            >
              <Swords className="w-3 h-3 shrink-0" />
              <span>Fight</span>
            </button>
          )}
          <button
            onClick={() => onComplete({ caught: false, usedBallId: selectedBallId, ballsSpent })}
            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold cursor-pointer"
          >
            Flee
          </button>
        </div>
      </div>

      {/* Center Wild Pokémon Arena Stage + Targeting Reticle + Wobble Status */}
      <div className="flex-1 flex flex-col items-center justify-center relative min-h-0">
        <div
          className="relative flex flex-col items-center justify-center transition-transform duration-75"
          style={{
            transform:
              phase === 'aim'
                ? `translateX(calc(${targetNorm.toFixed(3)} * min(13vw, 72px)))`
                : 'translateX(0px)',
          }}
        >
          <div className="relative w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 max-h-[38vh] aspect-square flex items-center justify-center">
            {/* Subtle elemental/capture aura behind the wild Pokémon */}
            {phase === 'wobbling' && (
              <div
                className="absolute inset-4 rounded-full blur-xl opacity-45 animate-pulse pointer-events-none"
                style={{ backgroundColor: selectedBall?.color || '#EF4444' }}
              />
            )}
            {phase === 'caught' && (
              <div className="absolute inset-2 rounded-full bg-emerald-400/25 border-2 border-emerald-300/70 blur-[1px] animate-pulse pointer-events-none" />
            )}

            {/* Wild Pokémon Sprite (Always visible through aiming, throwing, wobbling, caught, broke_free) */}
            <div className={`relative z-10 w-full h-full flex items-center justify-center ${pokemonReactionClass}`}>
              <PokemonSprite
                speciesId={species.id}
                variant="front"
                shiny={wildMonster.isShiny}
                alt={species.name}
                className="w-full h-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.68)]"
              />
              {wildMonster.isShiny && (
                <Sparkles className="absolute top-2 right-2 w-5 h-5 text-amber-300 animate-pulse drop-shadow pointer-events-none" />
              )}
            </div>

            {/* Shrinking Timing Ring Surrounding the Pokémon Without Hiding It */}
            {phase === 'aim' && (
              <div className="absolute inset-0 rounded-full border-2 border-white/35 flex items-center justify-center pointer-events-none z-20">
                <div
                  className="rounded-full border-4 transition-colors"
                  style={{
                    width: `${Math.max(18, ringRadius)}%`,
                    height: `${Math.max(18, ringRadius)}%`,
                    borderColor:
                      ringRadius <= 34
                        ? '#22C55E'
                        : ringRadius <= 58
                        ? '#FACC15'
                        : '#F8FAFC',
                    boxShadow:
                      ringRadius <= 34
                        ? '0 0 18px rgba(34, 197, 94, 0.55)'
                        : ringRadius <= 58
                        ? '0 0 14px rgba(250, 204, 21, 0.45)'
                        : '0 0 10px rgba(248, 250, 252, 0.25)',
                  }}
                />
              </div>
            )}
          </div>

          {/* Ground Contact Shadow */}
          <div className="w-32 sm:w-44 h-4 -mt-3 rounded-full bg-black/50 blur-[5px] pointer-events-none" />

          {/* Wobble / Capture Status Pill Below Pokémon */}
          {phase === 'wobbling' && (
            <div className="mt-2 px-4 py-1 rounded-lg bg-slate-950/90 border border-amber-400/60 text-xs font-mono-num font-bold text-amber-300 shadow-lg z-30">
              Wobble {wobbleCount} / 3...
            </div>
          )}
          {phase === 'caught' && (
            <div className="mt-2 px-4 py-1 rounded-lg bg-emerald-500/95 border border-emerald-200 text-xs font-display font-extrabold text-slate-950 shadow-lg z-30 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gotcha! {species.name} was caught!</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Compact Controls Dock */}
      <div className="w-full max-w-2xl mx-auto p-3 bg-slate-900/95 border border-slate-700 rounded-xl shadow-2xl space-y-2 pointer-events-auto">
        <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 font-medium">
          {statusText}
        </div>

        {phase === 'caught' ? (
          <button
            onClick={() => onComplete({ caught: true, usedBallId: selectedBallId, ballsSpent })}
            className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
          >
            Continue Adventure (Enter)
          </button>
        ) : (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {availableBalls.map((slot) => {
                const item = ITEMS[slot.itemId];
                const rem = getRemainingCount(slot.itemId);
                if (rem <= 0) return null;
                const active = selectedBallId === slot.itemId;
                return (
                  <button
                    key={slot.itemId}
                    disabled={phase !== 'aim'}
                    onClick={() => setSelectedBallId(slot.itemId)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                      active
                        ? 'bg-slate-800 border-amber-400 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {item.name} ({rem})
                  </button>
                );
              })}
              {!anyBallsLeft && (
                <span className="text-[11px] text-rose-400 py-1">
                  No Poké Balls left! Visit a Shop.
                </span>
              )}
            </div>

            <button
              disabled={phase !== 'aim' || !anyBallsLeft}
              onClick={handleThrow}
              className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-display font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              Throw Poké Ball (Space)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
