import React, { useMemo, useState } from 'react';
import {
  Compass,
  MapPin,
  Plane,
  Ship,
  Train,
  Trophy,
  X,
  CheckCircle2,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  NINE_REGIONS,
  REGION_ID_TO_NAME,
  WORLD_REGION_ORDER,
} from '../data/nineRegionsMeta';
import { ZONES, ZONE_ORDER } from '../data/worldData';
import { MONSTER_SPECIES } from '../data/monsters';
import { SaveData, WorldRegionId, ZoneId } from '../types/game';
import { PokemonSprite } from './PokemonSprite';
import { soundEngine } from '../audio/soundEngine';

interface WorldAtlasModalProps {
  save: SaveData;
  initialRegion?: WorldRegionId;
  focusTab?: 'main_map' | 'map' | 'submap' | 'transit' | 'league' | 'towns';
  onClose: () => void;
  onFastTravelZone?: (zoneId: ZoneId) => void;
  onTravelToRegion: (regionId: WorldRegionId, targetZone?: ZoneId) => void;
  onChallengeLegendary: (regionId: WorldRegionId, legendaryId: string) => void;
  onChallengeTrainer: (trainerId: string) => void;
}

type AtlasTab = 'main_map' | 'map' | 'submap' | 'league' | 'transit';

function getTransitIcon(mode: string) {
  if (mode === 'Airport' || mode === 'Regional Terminal') return <Plane className="w-4 h-4 shrink-0" />;
  if (mode === 'Train Station') return <Train className="w-4 h-4 shrink-0" />;
  return <Ship className="w-4 h-4 shrink-0" />;
}

export const WorldAtlasModal: React.FC<WorldAtlasModalProps> = ({
  save,
  initialRegion,
  focusTab,
  onClose,
  onFastTravelZone,
  onTravelToRegion,
  onChallengeLegendary,
  onChallengeTrainer,
}) => {
  const unlockedSet = useMemo(
    () => new Set<WorldRegionId>(WORLD_REGION_ORDER),
    []
  );

  const [selectedId, setSelectedId] = useState<WorldRegionId>(
    initialRegion ?? save.currentRegion ?? 'kanto'
  );
  const [tab, setTab] = useState<AtlasTab>(
    focusTab === 'towns' ? 'submap' : focusTab ?? 'map'
  );

  const travelToZone = (zoneId: ZoneId) => {
    soundEngine.playUiClick();
    if (onFastTravelZone) {
      onFastTravelZone(zoneId);
    } else {
      const rid = ZONES[zoneId]?.regionId ?? save.currentRegion ?? 'kanto';
      onTravelToRegion(rid, zoneId);
    }
  };

  const region = NINE_REGIONS[selectedId];
  const progress = save.regionProgress?.[selectedId];
  const isUnlocked = unlockedSet.has(selectedId);

  const speciesByRegion = useMemo(() => {
    const map: Record<WorldRegionId, { total: number; caught: number; legendTotal: number; legendCaught: number }> = {
      kanto: { total: 0, caught: 0, legendTotal: 0, legendCaught: 0 },
      johto: { total: 0, caught: 0, legendTotal: 0, legendCaught: 0 },
      hoenn: { total: 0, caught: 0, legendTotal: 0, legendCaught: 0 },
      sinnoh: { total: 0, caught: 0, legendTotal: 0, legendCaught: 0 },
      unova: { total: 0, caught: 0, legendTotal: 0, legendCaught: 0 },
      kalos: { total: 0, caught: 0, legendTotal: 0, legendCaught: 0 },
      alola: { total: 0, caught: 0, legendTotal: 0, legendCaught: 0 },
      galar: { total: 0, caught: 0, legendTotal: 0, legendCaught: 0 },
      paldea: { total: 0, caught: 0, legendTotal: 0, legendCaught: 0 },
    };
    const caughtSet = new Set(save.caughtSpecies);
    const nameToId: Record<string, WorldRegionId> = {};
    for (const rid of WORLD_REGION_ORDER) {
      nameToId[REGION_ID_TO_NAME[rid]] = rid;
    }
    for (const sp of MONSTER_SPECIES) {
      const rid = nameToId[sp.region];
      if (!rid) continue;
      map[rid].total += 1;
      const isCaught = caughtSet.has(sp.id);
      if (isCaught) map[rid].caught += 1;
      if (sp.isLegendary || sp.isMythical || sp.rarity === 'Legendary') {
        map[rid].legendTotal += 1;
        if (isCaught) map[rid].legendCaught += 1;
      }
    }
    return map;
  }, [save.caughtSpecies]);

  const getRegionStats = (rid: WorldRegionId) => {
    const r = NINE_REGIONS[rid];
    const p = save.regionProgress?.[rid];
    const gymCount = r.gyms.filter(
      (g) => save.defeatedTrainers.includes(g.id) || (p?.gymLeadersDefeated ?? []).includes(g.id)
    ).length;
    const badgeCount = r.gyms.filter(
      (g) => save.badges.includes(g.badgeId) || (p?.badgesEarned ?? []).includes(g.badgeId)
    ).length;
    const eliteCount = r.eliteFour.filter(
      (e) => save.defeatedTrainers.includes(e.id) || (p?.eliteFourDefeated ?? []).includes(e.id)
    ).length;
    const championWon =
      Boolean(p?.championDefeated) || save.defeatedTrainers.includes(r.champion.id);
    const trophyWon = Boolean(p?.trophyEarned) || championWon;
    return {
      gymCount,
      badgeCount,
      eliteCount,
      championWon,
      trophyWon,
      ...speciesByRegion[rid],
    };
  };

  const selStats = getRegionStats(selectedId);
  const totalTrophies = WORLD_REGION_ORDER.filter((id) => getRegionStats(id).trophyWon).length;
  const totalRegionalBadges = WORLD_REGION_ORDER.reduce((sum, id) => sum + getRegionStats(id).badgeCount, 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[94dvh] bg-slate-950 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Top Bar */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-900 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-xl text-slate-50 flex items-center gap-2">
              <Compass className="w-5 h-5 text-amber-400 shrink-0" />
              <span>Main Map &amp; 9 Regions Atlas</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              12 Main Areas · {unlockedSet.size}/9 Regions Unlocked · {totalRegionalBadges}/72 Badges · {totalTrophies}/9 Trophies
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close World Atlas"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs (Wrapped cleanly for mobile) */}
        <div className="px-3 sm:px-6 py-2 border-b border-slate-800 bg-slate-900/70 flex flex-wrap items-center gap-1.5 shrink-0">
          {(
            [
              { id: 'main_map', label: 'Main Map (12)' },
              { id: 'map', label: 'All Regions (9)' },
              { id: 'submap', label: `${region.name} Sub-Map` },
              { id: 'league', label: 'Gyms & League' },
              { id: 'transit', label: 'Transit' },
            ] as Array<{ id: AtlasTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setTab(item.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-6 pb-6 space-y-5">
          {tab === 'main_map' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Interactive 12-Zone Main Map */}
              <div className="lg:col-span-7 relative min-h-[320px] sm:min-h-[380px] rounded-xl bg-gradient-to-br from-sky-950 via-emerald-950/70 to-indigo-950 border border-slate-700 overflow-hidden p-3 sm:p-4">
                <div className="text-xs text-slate-200 mb-2 relative z-10 flex flex-wrap items-center justify-between gap-2">
                  <span>Tap any location on the Main Map to fast travel immediately.</span>
                  {ZONES[save.zoneId]?.isInterior && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 font-semibold whitespace-nowrap">
                      Inside: {ZONES[save.zoneId].name}
                    </span>
                  )}
                </div>
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {(() => {
                    const seenPairs = new Set<string>();
                    const lines: Array<{ key: string; x1: number; y1: number; x2: number; y2: number }> = [];
                    for (const zId of ZONE_ORDER) {
                      const z = ZONES[zId];
                      if (!z) continue;
                      for (const p of z.portals) {
                        const pairKey = [zId, p.targetZone].sort().join('--');
                        if (seenPairs.has(pairKey)) continue;
                        seenPairs.add(pairKey);
                        const tz = ZONES[p.targetZone];
                        if (!tz) continue;
                        lines.push({
                          key: pairKey,
                          x1: z.mapCoords.x,
                          y1: z.mapCoords.y,
                          x2: tz.mapCoords.x,
                          y2: tz.mapCoords.y,
                        });
                      }
                    }
                    return lines.map((l) => (
                      <line
                        key={l.key}
                        x1={l.x1}
                        y1={l.y1}
                        x2={l.x2}
                        y2={l.y2}
                        stroke="rgba(148, 163, 184, 0.5)"
                        strokeWidth="0.7"
                        strokeDasharray="1.8 1.2"
                      />
                    ));
                  })()}
                </svg>
                {ZONE_ORDER.map((zId) => {
                  const z = ZONES[zId];
                  if (!z) return null;
                  const isCurrent = save.zoneId === zId;
                  const discovered = save.discoveredZones.includes(zId);
                  return (
                    <button
                      key={zId}
                      type="button"
                      onClick={() => travelToZone(zId)}
                      style={{ left: `${z.mapCoords.x}%`, top: `${z.mapCoords.y}%` }}
                      title={`Travel to ${z.name}`}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg text-[10px] sm:text-[11px] font-display font-bold border transition-transform cursor-pointer whitespace-nowrap ${
                        isCurrent
                          ? 'bg-amber-400 text-slate-950 border-white scale-110 shadow-lg z-20'
                          : discovered
                          ? 'bg-slate-900/95 text-slate-100 border-emerald-400/70 hover:scale-105 hover:border-amber-400 z-10'
                          : 'bg-slate-900/90 text-slate-100 border-sky-400/60 hover:scale-105 hover:border-amber-400 z-10'
                      }`}
                    >
                      {z.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>

              {/* Fast Travel List */}
              <div className="lg:col-span-5 space-y-2 max-h-96 overflow-y-auto pr-1">
                {ZONE_ORDER.map((zId) => {
                  const z = ZONES[zId];
                  if (!z) return null;
                  const isCurrent = save.zoneId === zId;
                  return (
                    <div
                      key={zId}
                      className={`p-3 rounded-xl border ${
                        isCurrent
                          ? 'bg-slate-800 border-amber-400'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-slate-100 truncate">
                            {z.name}
                          </div>
                          <div className="text-xs text-slate-400 truncate">{z.subtitle}</div>
                        </div>
                        {isCurrent ? (
                          <span className="text-xs font-bold text-amber-300 shrink-0">Here</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => travelToZone(zId)}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer shrink-0"
                          >
                            Travel
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'map' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Interactive 9-Region SVG Map */}
              <div className="lg:col-span-7 relative min-h-[340px] rounded-xl bg-slate-900 border border-slate-800 overflow-hidden p-4">
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {/* Stylized ocean grid lines */}
                  {[20, 40, 60, 80].map((v) => (
                    <line
                      key={`h-${v}`}
                      x1="0"
                      y1={v}
                      x2="100"
                      y2={v}
                      stroke="rgba(148,163,184,0.08)"
                      strokeWidth="0.3"
                    />
                  ))}
                  {/* Regional transit routes */}
                  {WORLD_REGION_ORDER.slice(0, -1).map((rid, idx) => {
                    const a = NINE_REGIONS[rid];
                    const b = NINE_REGIONS[WORLD_REGION_ORDER[idx + 1]];
                    const active = unlockedSet.has(b.id);
                    return (
                      <line
                        key={`${a.id}-${b.id}`}
                        x1={a.mapCoords.x}
                        y1={a.mapCoords.y}
                        x2={b.mapCoords.x}
                        y2={b.mapCoords.y}
                        stroke={active ? 'rgba(250,204,21,0.55)' : 'rgba(148,163,184,0.28)'}
                        strokeWidth={active ? '0.8' : '0.5'}
                        strokeDasharray="2 1.4"
                      />
                    );
                  })}
                </svg>

                <div className="relative z-10 text-xs text-slate-400">
                  Select any region to inspect progression, towns, gyms, and transit options.
                </div>

                {WORLD_REGION_ORDER.map((rid) => {
                  const r = NINE_REGIONS[rid];
                  const stats = getRegionStats(rid);
                  const unlocked = unlockedSet.has(rid);
                  const isSel = selectedId === rid;
                  return (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setSelectedId(rid);
                      }}
                      style={{ left: `${r.mapCoords.x}%`, top: `${r.mapCoords.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-xl border text-left transition-transform cursor-pointer whitespace-nowrap ${
                        isSel
                          ? 'bg-slate-100 text-slate-950 border-amber-400 scale-110 z-20 shadow-lg'
                          : unlocked
                          ? 'bg-slate-950/95 text-slate-100 border-slate-600 hover:border-amber-400 z-10'
                          : 'bg-slate-950/80 text-slate-500 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-display font-bold">
                        {stats.trophyWon ? (
                          <Trophy className="w-3 h-3 text-amber-500 shrink-0" />
                        ) : (
                          <MapPin className="w-3 h-3 shrink-0" style={{ color: r.accentColor }} />
                        )}
                        <span>{r.name}</span>
                      </div>
                      <div className="text-[9px] tabular-nums opacity-80">
                        Gen {r.gen} · {stats.badgeCount}/8
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Region Summary Panel */}
              <div className="lg:col-span-5 rounded-xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-400">
                        Generation {region.gen} · {region.towns.length} Iconic Locations
                      </div>
                      <h3 className="font-display font-bold text-2xl text-slate-50">
                        {region.name}
                      </h3>
                      <p className="text-xs text-slate-300 mt-1">{region.identity}</p>
                    </div>
                    {selStats.trophyWon && (
                      <Trophy className="w-7 h-7 text-amber-400 shrink-0" aria-label="Trophy Earned" />
                    )}
                  </div>

                  {/* Per-Region Stats Grid */}
                  <div className="grid grid-cols-2 gap-3 text-xs tabular-nums border-t border-b border-slate-800 py-3">
                    <div>
                      <div className="text-slate-400">Badges / Trials</div>
                      <div className="text-base font-bold text-slate-100">{selStats.badgeCount} / 8</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Elite Four</div>
                      <div className="text-base font-bold text-slate-100">{selStats.eliteCount} / 4</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Pokédex Caught</div>
                      <div className="text-base font-bold text-slate-100">
                        {selStats.caught} / {selStats.total}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Legendaries</div>
                      <div className="text-base font-bold text-slate-100">
                        {selStats.legendCaught} / {selStats.legendTotal}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300">
                    <div>
                      <span className="text-slate-400">Champion: </span>
                      <span className="font-semibold text-slate-100">{region.champion.name}</span>
                      {' · '}
                      <span className={selStats.championWon ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
                        {selStats.championWon ? 'Defeated' : 'Undefeated'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Trophy: </span>
                      <span className="font-semibold text-slate-100">{region.champion.trophyName}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Transit: </span>
                      <span>
                        {region.transit.mode} — {region.transit.stationName}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onTravelToRegion(selectedId, progress?.lastZoneId ?? region.hubZoneId);
                      }}
                      className="px-3 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                    >
                      Travel to {region.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setTab('submap');
                      }}
                      className="px-3 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs cursor-pointer whitespace-nowrap"
                    >
                      Open Sub-Map
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setTab('league');
                      }}
                      className="px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs cursor-pointer whitespace-nowrap"
                    >
                      Gyms &amp; League
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'submap' && (
            <div className="space-y-4">
              {/* Quick 9-Region Sub-Map Switcher */}
              <div className="flex flex-wrap items-center gap-1.5">
                {WORLD_REGION_ORDER.map((rid) => {
                  const r = NINE_REGIONS[rid];
                  const active = rid === selectedId;
                  return (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setSelectedId(rid);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-display font-bold border cursor-pointer transition-colors ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {r.name}
                    </button>
                  );
                })}
              </div>

              {/* Interactive 3-Node Regional Sub-Map */}
              <div
                className="relative rounded-xl border bg-slate-900 p-4 sm:p-5 overflow-hidden"
                style={{ borderColor: `${region.accentColor}66` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4 relative z-10">
                  <div>
                    <div className="text-[11px] font-mono-num uppercase tracking-wider text-slate-400">
                      Gen {region.gen} Sub-Map · {region.towns.length} Iconic Locations
                    </div>
                    <h3 className="font-display font-bold text-lg sm:text-xl text-slate-50">
                      {region.name} Sub-Map
                    </h3>
                    <p className="text-xs text-slate-400">{region.tagline}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setTab('map');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    ← All Regions Map
                  </button>
                </div>

                {/* Connected Route Nodes */}
                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
                  {(
                    [
                      {
                        key: 'hub' as const,
                        label: 'Central Hub',
                        zoneId: region.hubZoneId,
                        desc: `Wild Lv.1–50 (Beginner–Advanced) · ${region.towns.filter((t) => t.targetZone === 'hub').length} towns`,
                      },
                      {
                        key: 'wilds' as const,
                        label: 'Wild Frontier',
                        zoneId: region.wildsZoneId,
                        desc: `Wild Lv.11–90 (Easy–Elite) · ${region.towns.filter((t) => t.targetZone === 'wilds').length} landmarks`,
                      },
                      {
                        key: 'league' as const,
                        label: 'League Summit',
                        zoneId: region.leagueZoneId,
                        desc: `Wild Lv.51–100 (Hard–Endgame) · Champ ${region.champion.name}`,
                      },
                    ]
                  ).map((node) => {
                    const isHere = save.zoneId === node.zoneId;
                    const z = ZONES[node.zoneId];
                    return (
                      <button
                        key={node.key}
                        type="button"
                        onClick={() => onTravelToRegion(selectedId, node.zoneId)}
                        className={`p-3.5 rounded-xl border text-left flex flex-col justify-between gap-2 cursor-pointer transition-transform hover:-translate-y-0.5 ${
                          isHere
                            ? 'bg-slate-800 border-amber-400 shadow-lg'
                            : 'bg-slate-950/90 border-slate-700 hover:border-amber-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-display font-bold text-slate-100">
                            <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: region.accentColor }} />
                            {node.label}
                          </span>
                          {isHere && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-bold">
                              Here
                            </span>
                          )}
                        </div>
                        <div className="font-display font-semibold text-sm text-amber-300">
                          {z?.name ?? `${region.name} ${node.label}`}
                        </div>
                        <div className="text-[11px] text-slate-400">{node.desc}</div>
                        <div className="mt-1 inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold">
                          {isHere ? 'Re-enter Area' : 'Fast Travel Here'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Iconic Towns & Landmarks inside this Region */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {region.towns.map((t) => {
                  const zoneId =
                    t.targetZone === 'hub'
                      ? region.hubZoneId
                      : t.targetZone === 'wilds'
                      ? region.wildsZoneId
                      : region.leagueZoneId;
                  return (
                    <div
                      key={t.name}
                      className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="text-[11px] text-slate-400">
                          {t.kind} · {t.targetZone === 'hub' ? 'Central Hub' : t.targetZone === 'wilds' ? 'Wild Frontier' : 'League Summit'}
                        </div>
                        <div className="font-display font-bold text-sm text-slate-100 mt-0.5">
                          {t.name}
                        </div>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{t.note}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTravelToRegion(selectedId, zoneId)}
                        className="mt-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 hover:text-white text-xs font-semibold text-amber-300 cursor-pointer self-start whitespace-nowrap transition-colors"
                      >
                        Travel to {t.targetZone === 'hub' ? 'Hub' : t.targetZone === 'wilds' ? 'Wilds' : 'League'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'league' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-100">
                    {region.name} Championship Circuit
                  </h3>
                  <p className="text-xs text-slate-400 tabular-nums">
                    {selStats.badgeCount}/8 Badges · {selStats.eliteCount}/4 Elite Four · Champion {region.champion.name}
                  </p>
                </div>
                <select
                  aria-label="Select region league"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value as WorldRegionId)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100"
                >
                  {WORLD_REGION_ORDER.map((rid) => (
                    <option key={rid} value={rid}>
                      Gen {NINE_REGIONS[rid].gen}: {NINE_REGIONS[rid].name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 8 Gyms / Trials */}
              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2">
                  Gym Leaders &amp; Trials ({selStats.gymCount}/8 Defeated)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {region.gyms.map((g, i) => {
                    const beaten =
                      save.defeatedTrainers.includes(g.id) ||
                      (progress?.gymLeadersDefeated ?? []).includes(g.id);
                    return (
                      <div
                        key={g.id}
                        className={`p-3 rounded-xl border ${
                          beaten ? 'bg-emerald-950/30 border-emerald-700/60' : 'bg-slate-900 border-slate-800'
                        } flex flex-col justify-between gap-2`}
                      >
                        <div>
                          <div className="text-[11px] text-slate-400 flex items-center justify-between">
                            <span>#{i + 1} · {g.element}</span>
                            {beaten && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                          </div>
                          <div className="font-display font-bold text-sm text-slate-100">{g.name}</div>
                          <div className="text-[11px] text-slate-400">{g.town} · {g.badgeName}</div>
                        </div>
                        <button
                          type="button"
                          disabled={!isUnlocked}
                          onClick={() => onChallengeTrainer(g.id)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-100 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <Swords className="w-3.5 h-3.5" />
                          {beaten ? 'Rematch' : 'Challenge'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Elite Four + Champion */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-slate-800">
                <div className="lg:col-span-7 space-y-2">
                  <h4 className="text-xs font-semibold text-slate-300">
                    Elite Four &amp; Regional Cup ({selStats.eliteCount}/4 Defeated)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {region.eliteFour.map((e) => {
                      const beaten = save.defeatedTrainers.includes(e.id);
                      const canFight = isUnlocked && selStats.badgeCount >= 8;
                      return (
                        <div
                          key={e.id}
                          className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-slate-100 truncate">
                              {e.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {e.element} · {beaten ? 'Cleared' : 'Pending'}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canFight}
                            onClick={() => onChallengeTrainer(e.id)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {beaten ? 'Rematch' : canFight ? 'Battle' : '8 Badges'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Final Champion */}
                <div className="lg:col-span-5 p-4 rounded-xl bg-slate-900 border border-amber-500/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-amber-300 font-semibold">
                      Final Championship Match · {region.champion.trophyName}
                    </div>
                    <h4 className="font-display font-bold text-xl text-slate-50 mt-0.5">
                      {region.champion.name}
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">{region.champion.trophyDesc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!isUnlocked || selStats.badgeCount < 8}
                    onClick={() => onChallengeTrainer(region.champion.id)}
                    className="w-full px-4 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                  >
                    {selStats.championWon
                      ? `Rematch Champion ${region.champion.name}`
                      : selStats.badgeCount < 8
                      ? `Earn 8 ${region.name} Badges (${selStats.badgeCount}/8)`
                      : `Challenge ${region.champion.name}`}
                  </button>
                </div>
              </div>

              {/* Post-Game Legendaries */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Post-Game Legendary Encounters ({selStats.championWon ? 'Unlocked' : `Defeat ${region.champion.name}`})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {region.legendaries.map((leg) => (
                    <div
                      key={leg.id}
                      className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3"
                    >
                      <PokemonSprite
                        speciesId={leg.speciesId}
                        variant="icon"
                        alt={leg.name}
                        className={`w-12 h-12 shrink-0 ${selStats.championWon ? '' : 'opacity-40 grayscale'}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-bold text-sm text-slate-100 truncate">
                          {leg.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          Lv.{leg.level} · {leg.locationName}
                        </div>
                        <button
                          type="button"
                          disabled={!selStats.championWon}
                          onClick={() => onChallengeLegendary(selectedId, leg.id)}
                          className="mt-1.5 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-amber-400 hover:text-slate-950 disabled:opacity-40 text-[11px] font-semibold text-amber-300 cursor-pointer whitespace-nowrap"
                        >
                          {selStats.championWon ? 'Encounter' : 'Post-Game'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'transit' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Depart via Ship, Ferry, Train Station, or Airport. Your last exact position in every region is saved automatically.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {WORLD_REGION_ORDER.map((rid) => {
                  const r = NINE_REGIONS[rid];
                  const stats = getRegionStats(rid);
                  const unlocked = unlockedSet.has(rid);
                  const lastZone = save.regionProgress?.[rid]?.lastZoneId;
                  return (
                    <div
                      key={rid}
                      className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                        unlocked ? 'bg-slate-900 border-slate-700' : 'bg-slate-950 border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            {getTransitIcon(r.transit.mode)}
                            {r.transit.mode}
                          </span>
                          <span className="tabular-nums">Gen {r.gen}</span>
                        </div>
                        <div className="font-display font-bold text-base text-slate-100">
                          {r.name}
                        </div>
                        <div className="text-xs text-slate-300">{r.transit.stationName}</div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          {r.transit.carrierName} · Badges {stats.badgeCount}/8 · {stats.trophyWon ? 'Trophy Earned' : lastZone ? 'Visited' : 'New'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onTravelToRegion(rid, lastZone ?? r.hubZoneId)}
                        className="w-full px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {unlocked ? `Board ${r.transit.carrierName}` : 'Unlock Previous Champion'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
