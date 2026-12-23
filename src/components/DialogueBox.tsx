import { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { DialogueAction } from '../types/game';

interface DialogueBoxProps {
  speaker: string;
  lines: string[];
  actions?: DialogueAction[];
  onAction: (action: DialogueAction) => void;
  onClose: () => void;
}

export function DialogueBox({ speaker, lines, actions, onAction, onClose }: DialogueBoxProps) {
  const [lineIdx, setLineIdx] = useState(0);
  const isLastLine = lineIdx >= lines.length - 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        soundEngine.playUiClick();
        if (!isLastLine) {
          setLineIdx((i) => i + 1);
        } else if (!actions || actions.length === 0) {
          onClose();
        } else {
          onAction(actions[0]);
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLastLine, actions, onAction, onClose]);

  return (
    <div className="fixed inset-x-0 bottom-5 z-30 flex justify-center px-4 pointer-events-auto">
      <div className="w-full max-w-2xl bg-slate-900/95 border-2 border-amber-400/70 rounded-2xl p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-1.5">
          <span className="font-display font-bold text-sm text-amber-300">{speaker}</span>
          <span className="font-mono-num text-[11px] text-slate-400">
            {lineIdx + 1}/{lines.length}
          </span>
        </div>

        <p className="text-sm sm:text-base text-slate-100 leading-relaxed mb-4">{lines[lineIdx]}</p>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {!isLastLine ? (
            <button
              onClick={() => {
                soundEngine.playUiClick();
                setLineIdx((i) => i + 1);
              }}
              className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs cursor-pointer"
            >
              Next (Space)
            </button>
          ) : actions && actions.length > 0 ? (
            <>
              {actions.map((act) => (
                <button
                  key={act.label}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onAction(act);
                  }}
                  className={`px-4 py-2 rounded-lg font-display font-bold text-xs cursor-pointer ${
                    act.action === 'close'
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  {act.label}
                </button>
              ))}
            </>
          ) : (
            <button
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs cursor-pointer"
            >
              Continue (Space)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
