import { useMemo } from 'react';
import { BattleWeather } from '../data/battleSystems';

interface BattleWeatherOverlayProps {
  weather: BattleWeather;
}

export function BattleWeatherOverlay({ weather }: BattleWeatherOverlayProps) {
  const rainDrops = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        left: `${(i * 4.3 + (i % 3) * 1.9) % 100}%`,
        delay: `${(i * 0.09) % 0.85}s`,
        duration: `${0.65 + (i % 4) * 0.12}s`,
      })),
    []
  );

  const snowFlakes = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        left: `${(i * 5.2 + (i % 5) * 1.1) % 100}%`,
        delay: `${(i * 0.25) % 4}s`,
        size: i % 3 === 0 ? 5 : 3,
      })),
    []
  );

  if (weather === 'clear') return null;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
      {weather === 'sun' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 82% 14%, rgba(250, 204, 21, 0.28) 0%, rgba(249, 115, 22, 0.12) 38%, transparent 72%)',
          }}
        />
      )}

      {weather === 'rain' && (
        <>
          <div className="absolute inset-0 bg-sky-950/20" />
          {rainDrops.map((d, i) => (
            <div
              key={i}
              className="absolute top-0 w-[1.5px] h-10 bg-gradient-to-b from-transparent via-sky-300/75 to-sky-100/90 animate-weather-rain"
              style={{
                left: d.left,
                animationDelay: d.delay,
                animationDuration: d.duration,
              }}
            />
          ))}
        </>
      )}

      {weather === 'sand' && (
        <>
          <div className="absolute inset-0 bg-amber-900/20" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="absolute h-1 rounded-full bg-gradient-to-r from-transparent via-amber-400/50 to-transparent animate-weather-sand"
              style={{
                top: `${16 + i * 16}%`,
                width: '48vw',
                animationDelay: `${i * 0.45}s`,
              }}
            />
          ))}
        </>
      )}

      {weather === 'hail' && (
        <>
          <div className="absolute inset-0 bg-cyan-950/18" />
          {snowFlakes.map((f, i) => (
            <div
              key={i}
              className="absolute top-0 rounded-full bg-cyan-100/85 shadow-[0_0_6px_rgba(103,232,249,0.85)] animate-weather-snow"
              style={{
                left: f.left,
                width: f.size,
                height: f.size,
                animationDelay: f.delay,
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}

interface CinematicCutInProps {
  event:
    | null
    | {
        kind: 'mega' | 'zmove' | 'dynamax' | 'boss_phase';
        title: string;
        subtitle: string;
        color: string;
        accent?: string;
      };
}

export function BattleCinematicCutIn({ event }: CinematicCutInProps) {
  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center overflow-hidden">
      {/* Screen tint pulse */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background:
            event.kind === 'mega'
              ? `radial-gradient(circle, ${event.color}40 0%, rgba(15,23,42,0.55) 75%)`
              : event.kind === 'dynamax'
              ? 'radial-gradient(circle, rgba(244,63,94,0.42) 0%, rgba(88,28,135,0.58) 75%)'
              : event.kind === 'boss_phase'
              ? `radial-gradient(circle, ${event.color}44 0%, rgba(2,6,23,0.68) 75%)`
              : `linear-gradient(135deg, ${event.color}55 0%, rgba(2,6,23,0.72) 55%, ${event.accent ?? event.color}55 100%)`,
        }}
      />

      {event.kind === 'mega' && (
        <div
          className="absolute w-72 h-72 rounded-full border-4 border-white/80 animate-mega-surge"
          style={{
            boxShadow: `0 0 60px ${event.color}, inset 0 0 40px ${event.accent ?? '#FACC15'}`,
          }}
        />
      )}

      {event.kind === 'dynamax' && (
        <div
          className="absolute w-80 h-80 rounded-full border-[6px] border-rose-400/90 animate-mega-surge"
          style={{
            boxShadow: '0 0 80px rgba(244,63,94,0.9), inset 0 0 50px rgba(168,85,247,0.85)',
          }}
        />
      )}

      <div
        className="relative w-full max-w-2xl px-6 py-4 text-center border-y-2 shadow-2xl animate-z-cutin"
        style={{
          backgroundColor: 'rgba(2, 6, 23, 0.9)',
          borderColor: event.color,
          boxShadow: `0 0 45px ${event.color}88`,
        }}
      >
        <div
          className="font-display font-black tracking-[0.2em] uppercase text-xl sm:text-3xl text-white drop-shadow"
          style={{ textShadow: `0 0 18px ${event.color}` }}
        >
          {event.title}
        </div>
        <div className="mt-1 font-display font-bold text-xs sm:text-sm tracking-wide text-slate-200">
          {event.subtitle}
        </div>
      </div>
    </div>
  );
}
