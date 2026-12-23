import { useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { MONSTER_SPECIES } from '../data/monsters';
import { SaveData } from '../types/game';

interface TitleScreenProps {
  existingSave: SaveData | null;
  muted: boolean;
  onToggleMute: () => void;
  onContinue: () => void;
  onNewGame: () => void;
}

export function TitleScreen({
  existingSave,
  muted,
  onToggleMute,
  onContinue,
  onNewGame,
}: TitleScreenProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playUiClick();
        if (existingSave) {
          onContinue();
        } else {
          onNewGame();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [existingSave, onContinue, onNewGame]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 select-none">
      {/* Key Art Backdrop */}
      <img
        src="/src/assets/images/title_key_art_1794755386968.jpg"
        alt="Monster Quest: Legends Awaken world panorama"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Measured scrim over calm left third for crisp contrast */}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/50 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/90 to-transparent" />

      {/* Top-right Audio Toggle */}
      <div className="absolute top-5 right-6 z-20">
        <button
          onClick={() => {
            soundEngine.unlock();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/85 border border-slate-700/80 text-slate-100 hover:bg-slate-800 transition-colors text-xs font-medium cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
          <span>{muted ? 'Audio Off' : '8-Bit Audio'}</span>
        </button>
      </div>

      {/* Left-third Title Lockup & Actions */}
      <div className="relative z-10 h-full flex flex-col justify-center px-8 sm:px-14 max-w-xl">
        {/* Bespoke SVG Title Lockup */}
        <div className="mb-6">
          <svg
            viewBox="0 0 460 148"
            className="w-full max-w-[440px] h-auto drop-shadow-[0_6px_22px_rgba(0,0,0,0.65)]"
            role="img"
            aria-label="Monster Quest: Legends Awaken"
          >
            <defs>
              <linearGradient id="mqGold" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
              <linearGradient id="mqCyan" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#A5F3FC" />
              </linearGradient>
              <linearGradient id="mqDome" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="55%" stopColor="#EF4444" />
                <stop offset="100%" stopColor="#991B1B" />
              </linearGradient>
            </defs>

            {/* Emblem Crest */}
            <circle cx="34" cy="48" r="25" fill="#0F172A" stroke="url(#mqGold)" strokeWidth="4" />
            <path d="M13 48 A21 21 0 0 1 55 48 Z" fill="url(#mqDome)" />
            <path d="M13 48 A21 21 0 0 0 55 48 Z" fill="#E2E8F0" />
            <path d="M11 48 H57" stroke="#0F172A" strokeWidth="5" />
            <path d="M18 39 A15 15 0 0 1 35 30" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
            <circle cx="34" cy="48" r="9" fill="#0F172A" stroke="url(#mqGold)" strokeWidth="2.5" />
            <path d="M36 42 L31 48 H34.5 L32 54 L38 47 H34.5 Z" fill="#FEF08A" />

            <text
              x="72"
              y="56"
              fill="url(#mqGold)"
              stroke="#0F172A"
              strokeWidth="6"
              paintOrder="stroke"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="44"
              letterSpacing="1"
            >
              MONSTER QUEST
            </text>
            <text
              x="74"
              y="98"
              fill="url(#mqCyan)"
              stroke="#0F172A"
              strokeWidth="4.5"
              paintOrder="stroke"
              fontFamily="Outfit, sans-serif"
              fontWeight="700"
              fontSize="26"
              letterSpacing="3.5"
            >
              LEGENDS AWAKEN
            </text>
            <line x1="74" y1="114" x2="368" y2="114" stroke="#FACC15" strokeWidth="2.5" strokeOpacity="0.65" />
            <text
              x="74"
              y="134"
              fill="#E2E8F0"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
              fontSize="13.5"
              letterSpacing="0.5"
            >
              {MONSTER_SPECIES.length} Pokémon · 9 Regions · 8 Gyms
            </text>
          </svg>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
          {existingSave && (
            <button
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                onContinue();
              }}
              className="px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base shadow-lg shadow-amber-500/20 transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
            >
              Continue Adventure
            </button>
          )}
          <button
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playUiClick();
              onNewGame();
            }}
            className={`px-7 py-3.5 rounded-xl font-display font-bold text-base transition-transform active:scale-95 cursor-pointer whitespace-nowrap ${
              existingSave
                ? 'bg-slate-900/90 hover:bg-slate-800 text-slate-100 border border-slate-600'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-500/25'
            }`}
          >
            {existingSave ? 'New Game' : 'Start Adventure'}
          </button>
        </div>

        {existingSave && (
          <p className="mt-3 text-xs text-slate-300 font-mono-num">
            Saved Trainer: {existingSave.player.name} · {existingSave.badges.length}/8 Badges ·{' '}
            {existingSave.caughtSpecies.length}/{MONSTER_SPECIES.length} Caught
          </p>
        )}
      </div>

      {/* Single flat control-hint line */}
      <div className="absolute bottom-4 inset-x-0 z-10 flex justify-center px-4 pointer-events-none">
        <p className="text-xs sm:text-sm text-slate-300 font-medium tracking-wide text-center">
          WASD / Arrows Move · Shift Run · Drag / Q R Rotate Camera · Scroll Zoom · Space / E Interact · M Map · Esc Menu
        </p>
      </div>
    </div>
  );
}
