import { useState } from 'react';
import { Award, CheckCircle2, Crown, Flame, Lock, Shield, Sparkles, Swords, Trophy, Users, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  buildBossTrainerDef,
  DOUBLE_BATTLE_TRAINER,
  LEGENDARY_BOSSES,
  LegendaryBossDef,
  MEGA_FORMS,
  WEATHER_META,
} from '../data/battleSystems';
import {
  buildBattleTowerTrainer,
  getBattleTowerTierInfo,
  MASTER_TRAINERS,
  SECRET_FINAL_BOSS,
  TOURNAMENTS,
} from '../data/endgameSystems';
import { ITEMS } from '../data/items';
import { SaveData, TrainerDef } from '../types/game';
import { PokemonSprite } from './PokemonSprite';

type HubTab = 'raids' | 'tower' | 'tournaments' | 'masters' | 'secret';

interface LegendsHubModalProps {
  save: SaveData;
  onClose: () => void;
  onStartBossBattle: (boss: LegendaryBossDef, trainerDef: TrainerDef) => void;
  onStartDoubleBattle: (trainerDef: TrainerDef) => void;
  onStartTrainerChallenge?: (trainerDef: TrainerDef, kind: 'tower' | 'tournament' | 'master' | 'secret', metaId?: string) => void;
}

export function LegendsHubModal({
  save,
  onClose,
  onStartBossBattle,
  onStartDoubleBattle,
  onStartTrainerChallenge,
}: LegendsHubModalProps) {
  const [tab, setTab] = useState<HubTab>('raids');
  const defeatedBosses = save.defeatedBosses ?? [];
  const towerStreak = save.battleTowerStreak ?? 0;
  const towerBest = save.battleTowerBest ?? 0;
  const nextFloor = towerStreak + 1;
  const towerInfo = getBattleTowerTierInfo(nextFloor);
  const towerTrainer = buildBattleTowerTrainer(nextFloor);
  const wonTournaments = save.tournamentsWon ?? [];
  const beatenMasters = save.masterTrainersDefeated ?? [];

  const tabs: Array<{ id: HubTab; label: string }> = [
    { id: 'raids', label: `Raids (${defeatedBosses.length}/${LEGENDARY_BOSSES.length})` },
    { id: 'tower', label: `Battle Tower (F${nextFloor})` },
    { id: 'tournaments', label: `Tournaments (${wonTournaments.length}/${TOURNAMENTS.length})` },
    { id: 'masters', label: `Masters (${beatenMasters.length}/${MASTER_TRAINERS.length})` },
    { id: 'secret', label: '2v2 & Secret Boss' },
  ];

  const launchChallenge = (tDef: TrainerDef, kind: 'tower' | 'tournament' | 'master' | 'secret', metaId?: string) => {
    soundEngine.playEncounter();
    if (onStartTrainerChallenge) onStartTrainerChallenge(tDef, kind, metaId);
    else onStartDoubleBattle(tDef);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/88 overflow-y-auto">
      <div className="w-full max-w-5xl max-h-[94dvh] sm:max-h-[92dvh] bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-3.5 sm:px-6 py-3 bg-slate-950/90 border-b border-slate-800 flex items-start sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <h2 className="font-display font-black text-base sm:text-xl text-white tracking-tight leading-tight">
                Legends Arena &amp; Endgame Hub
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-snug">
              Legendary Raids, Battle Tower, Special Tournaments, Master Trainers, 2v2 Stadium &amp; Secret Final Boss.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close Legends Arena"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs - wraps cleanly so every option is always visible */}
        <div
          role="tablist"
          aria-label="Legends Arena Sections"
          className="shrink-0 flex flex-wrap gap-1.5 px-3 sm:px-5 py-2.5 bg-slate-950/70 border-b border-slate-800"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => {
                soundEngine.playUiClick();
                setTab(t.id);
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-display font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                tab === t.id
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 pb-6 space-y-5">
          {/* === TAB 1: LEGENDARY BOSS RAIDS === */}
          {tab === 'raids' && (
            <>
              <div className="rounded-xl p-3.5 bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-amber-300 font-display font-extrabold text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>Mega ({MEGA_FORMS.length}) · Z-Moves (18 Types) · Dynamax (11 G-Max)</span>
                </div>
                <span className="text-[11px] font-mono-num text-slate-400">
                  {defeatedBosses.length}/{LEGENDARY_BOSSES.length} Defeated · Lead Lv.{save.party[0]?.level ?? '—'}
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <Flame className="w-4 h-4 text-rose-400" />
                  <h3 className="font-display font-extrabold text-sm text-white uppercase tracking-wider">
                    12 Legendary Boss Raids (Multi-Phase)
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {LEGENDARY_BOSSES.map((boss) => {
                    const cleared = defeatedBosses.includes(boss.id);
                    const wMeta = WEATHER_META[boss.weatherOnStart];
                    return (
                      <div
                        key={boss.id}
                        className="rounded-xl p-3 bg-slate-950/85 border flex flex-col justify-between gap-2.5"
                        style={{
                          borderColor: cleared ? 'rgba(52, 211, 153, 0.5)' : `${boss.accentColor}66`,
                        }}
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className="w-16 h-16 rounded-xl bg-slate-900 border flex items-center justify-center shrink-0 overflow-hidden"
                            style={{ borderColor: `${boss.accentColor}80` }}
                          >
                            <PokemonSprite speciesId={boss.speciesId} variant="artwork" alt={boss.name} className="w-14 h-14 drop-shadow-lg" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-1.5">
                              <span className="font-display font-extrabold text-sm text-white leading-tight break-words">{boss.name}</span>
                              {cleared ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <span className="font-mono-num text-[10px] font-bold text-amber-300 shrink-0 mt-0.5">Lv.{boss.level}</span>
                              )}
                            </div>
                            <div className="text-[10px] font-bold leading-snug break-words" style={{ color: boss.accentColor }}>{boss.title}</div>
                            <div className="text-[10px] text-slate-400 leading-snug mt-0.5 break-words">{boss.regionLabel}</div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[9px] font-mono-num text-slate-300">
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">{wMeta.label}</span>
                              <span className="text-amber-300">+{boss.rewardGold.toLocaleString()}G</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {boss.rewardItems.map((ri) => (
                            <span key={ri.itemId} className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[9px] text-slate-300">
                              {ri.quantity}× {ITEMS[ri.itemId]?.name ?? ri.itemId}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playEncounter();
                            onStartBossBattle(boss, buildBossTrainerDef(boss));
                          }}
                          className="w-full py-2 px-3 rounded-lg font-display font-bold text-xs text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer shadow"
                          style={{ backgroundColor: cleared ? '#34D399' : boss.accentColor }}
                        >
                          <Shield className="w-3.5 h-3.5" />
                          <span>{cleared ? 'Rematch Boss' : 'Challenge Boss'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* === TAB 2: BATTLE TOWER === */}
          {tab === 'tower' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl p-4 bg-slate-950 border border-sky-500/40 text-center">
                  <div className="text-xs text-slate-400">Current Streak</div>
                  <div className="font-mono-num font-black text-3xl text-sky-300 mt-1">{towerStreak}</div>
                </div>
                <div className="rounded-xl p-4 bg-slate-950 border border-amber-500/40 text-center">
                  <div className="text-xs text-slate-400">All-Time Best Floor</div>
                  <div className="font-mono-num font-black text-3xl text-amber-300 mt-1">{towerBest}</div>
                </div>
                <div className="rounded-xl p-4 bg-slate-950 border border-emerald-500/40 text-center">
                  <div className="text-xs text-slate-400">Next Reward</div>
                  <div className="font-mono-num font-black text-lg text-emerald-300 mt-1">
                    +{towerInfo.rewardGold.toLocaleString()}G
                  </div>
                  {towerInfo.rewardItem && (
                    <div className="text-[10px] text-slate-300">
                      +{towerInfo.rewardItem.quantity}× {ITEMS[towerInfo.rewardItem.itemId]?.name ?? towerInfo.rewardItem.itemId}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl p-5 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950/60 border border-sky-400/40 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-sky-300 uppercase tracking-wider">{towerInfo.title}</div>
                    <h3 className="font-display font-black text-xl text-white">
                      Floor {nextFloor}: {towerTrainer.name}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-700 font-mono-num text-xs text-amber-300 font-bold">
                    Avg Lv.{towerInfo.level}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {towerTrainer.party.map((pm, idx) => (
                    <div key={idx} className="w-16 h-16 rounded-xl bg-slate-950/80 border border-slate-700 flex flex-col items-center justify-center">
                      <PokemonSprite speciesId={pm.speciesId} variant="icon" alt="Tower Foe" className="w-11 h-11" />
                      <span className="text-[9px] font-mono-num text-slate-400">Lv.{pm.level}</span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => launchChallenge(towerTrainer, 'tower', String(nextFloor))}
                  className="w-full py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-display font-black text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Swords className="w-4 h-4" />
                  <span>Challenge Floor {nextFloor}</span>
                </button>
              </div>
            </div>
          )}

          {/* === TAB 3: SPECIAL TOURNAMENTS === */}
          {tab === 'tournaments' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {TOURNAMENTS.map((cup) => {
                const won = wonTournaments.includes(cup.id);
                return (
                  <div
                    key={cup.id}
                    className="rounded-2xl p-4 bg-slate-950 border flex flex-col justify-between gap-3"
                    style={{ borderColor: won ? 'rgba(52,211,153,0.55)' : `${cup.accentColor}66` }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display font-black text-base text-white">{cup.name}</h3>
                          <p className="text-[11px] text-slate-400">{cup.subtitle}</p>
                        </div>
                        {won && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                      </div>

                      <div className="space-y-1.5 pt-1">
                        {cup.trainers.map((tr, rIdx) => (
                          <div key={tr.id} className="rounded-lg p-2 bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[10px] font-bold text-slate-400">Round {rIdx + 1}</div>
                              <div className="text-xs font-bold text-white leading-tight break-words">{tr.name}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => launchChallenge(tr, 'tournament', rIdx === cup.trainers.length - 1 ? cup.id : undefined)}
                              className="px-2.5 py-1 rounded-md text-[10px] font-bold text-slate-950 cursor-pointer shrink-0"
                              style={{ backgroundColor: cup.accentColor }}
                            >
                              Battle
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-300 flex items-center justify-between">
                      <span>Cup Prize:</span>
                      <span className="font-mono-num font-bold text-amber-300">+{cup.rewardGold.toLocaleString()}G</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* === TAB 4: MASTER TRAINERS === */}
          {tab === 'masters' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {MASTER_TRAINERS.map((mt) => {
                const beaten = beatenMasters.includes(mt.id);
                return (
                  <div
                    key={mt.id}
                    className={`rounded-2xl p-4 bg-slate-950 border flex flex-col justify-between gap-3 ${
                      beaten ? 'border-emerald-500/50' : 'border-amber-500/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-amber-300 text-xs font-bold">
                          <Award className="w-4 h-4" />
                          <span>{mt.title}</span>
                        </div>
                        <h3 className="font-display font-black text-lg text-white mt-0.5">{mt.name}</h3>
                        <p className="text-[11px] text-slate-400 mt-1">{mt.introLine}</p>
                      </div>
                      {beaten && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {mt.party.map((pm, idx) => (
                        <div key={idx} className="w-12 h-12 rounded-lg bg-slate-900 border border-slate-700 flex flex-col items-center justify-center shrink-0">
                          <PokemonSprite speciesId={pm.speciesId} variant="icon" alt="Master" className="w-9 h-9" />
                          <span className="text-[8px] font-mono-num text-slate-400">Lv.{pm.level}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => launchChallenge(mt, 'master', mt.id)}
                      className={`w-full py-2.5 rounded-xl font-display font-black text-xs text-slate-950 cursor-pointer ${
                        beaten ? 'bg-emerald-400 hover:bg-emerald-300' : 'bg-amber-400 hover:bg-amber-300'
                      }`}
                    >
                      {beaten ? 'Rematch Master' : 'Challenge Master'} (+{mt.rewardGold.toLocaleString()}G)
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* === TAB 5: 2V2 DOUBLE BATTLE & SECRET FINAL BOSS === */}
          {tab === 'secret' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Existing 2v2 Stadium */}
              <div className="rounded-2xl p-5 bg-gradient-to-br from-sky-950/80 via-slate-900 to-indigo-950/80 border border-sky-400/40 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sky-300 font-display font-extrabold text-sm">
                    <Users className="w-4 h-4" />
                    <span>2v2 Double Battle Stadium</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    Deploy two Pokémon at once against <span className="font-bold text-white">{DOUBLE_BATTLE_TRAINER.name}</span>.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    {DOUBLE_BATTLE_TRAINER.party.map((m, idx) => (
                      <div key={idx} className="w-12 h-12 rounded-lg bg-slate-950/70 border border-slate-700 flex items-center justify-center shrink-0">
                        <PokemonSprite speciesId={m.speciesId} variant="icon" alt="Opponent" className="w-10 h-10" />
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playEncounter();
                    onStartDoubleBattle(DOUBLE_BATTLE_TRAINER);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Swords className="w-4 h-4" />
                  <span>Start 2v2 Double Battle</span>
                </button>
              </div>

              {/* Secret Final Boss */}
              <div className="rounded-2xl p-5 bg-gradient-to-br from-purple-950/90 via-slate-950 to-amber-950/60 border border-amber-400/50 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-amber-300 font-display font-black text-sm">
                      <Crown className="w-4 h-4 shrink-0" />
                      <span className="leading-tight break-words">{SECRET_FINAL_BOSS.name}</span>
                    </div>
                    {save.secretBossDefeated && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    {save.isChampion
                      ? SECRET_FINAL_BOSS.introLine
                      : 'Unlock by conquering the Champion League first.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    {SECRET_FINAL_BOSS.party.map((m, idx) => (
                      <div key={idx} className="w-12 h-12 rounded-lg bg-slate-950/80 border border-amber-400/40 flex flex-col items-center justify-center shrink-0">
                        <PokemonSprite speciesId={m.speciesId} variant="icon" alt="Arbiter" className="w-9 h-9" />
                        <span className="text-[8px] font-mono-num text-amber-300">Lv.{m.level}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!save.isChampion}
                  onClick={() => launchChallenge(SECRET_FINAL_BOSS, 'secret', SECRET_FINAL_BOSS.id)}
                  className={`w-full py-2.5 px-4 rounded-xl font-display font-black text-sm flex items-center justify-center gap-2 ${
                    save.isChampion
                      ? 'bg-gradient-to-r from-amber-400 to-fuchsia-400 text-slate-950 cursor-pointer hover:brightness-110'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {save.isChampion ? <Crown className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  <span>
                    {!save.isChampion
                      ? 'Become Champion to Unlock'
                      : save.secretBossDefeated
                      ? 'Rematch Secret Boss'
                      : 'Challenge Secret Final Boss'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
