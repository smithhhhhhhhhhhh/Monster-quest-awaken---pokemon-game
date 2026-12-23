import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Camera, Menu, Sparkles, Zap } from 'lucide-react';

interface MobileControlsProps {
  onMove: (dx: number, dy: number, sprint: boolean) => void;
  onInteract: () => void;
  onOpenMenu: () => void;
  onCycleCamera?: () => void;
  onJump?: () => void;
}

const BASE_RADIUS = 44; // px outer tracking radius
const PUCK_MAX_DIST = 30; // px visual puck clamp
const DEADZONE = 0.14;
const SPRINT_THRESHOLD = 0.74;

export function MobileControls({
  onMove,
  onInteract,
  onOpenMenu,
  onCycleCamera,
  onJump,
}: MobileControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const lastVecRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const [puckPos, setPuckPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [sprintLocked, setSprintLocked] = useState(false);
  const [autoSprint, setAutoSprint] = useState(false);

  const emitStop = useCallback(() => {
    pointerIdRef.current = null;
    lastVecRef.current = { dx: 0, dy: 0 };
    setDragging(false);
    setAutoSprint(false);
    setPuckPos({ x: 0, y: 0 });
    onMove(0, 0, false);
  }, [onMove]);

  const updateStickFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const el = baseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      const rawDx = clientX - cx;
      const rawDy = clientY - cy;
      const dist = Math.hypot(rawDx, rawDy);
      const normDist = Math.min(1, dist / BASE_RADIUS);

      const clampedVis = Math.min(PUCK_MAX_DIST, dist);
      const angle = Math.atan2(rawDy, rawDx);
      setPuckPos({
        x: dist > 0.5 ? Math.cos(angle) * clampedVis : 0,
        y: dist > 0.5 ? Math.sin(angle) * clampedVis : 0,
      });

      if (normDist < DEADZONE) {
        lastVecRef.current = { dx: 0, dy: 0 };
        setAutoSprint(false);
        onMove(0, 0, false);
        return;
      }

      // Rescale cleanly from [DEADZONE..1] -> [0.25..1] for responsive analog control
      const scaledMag = 0.25 + ((normDist - DEADZONE) / (1 - DEADZONE)) * 0.75;
      const dx = Math.cos(angle) * scaledMag;
      const dy = Math.sin(angle) * scaledMag;
      const sprinting = sprintLocked || normDist >= SPRINT_THRESHOLD;

      lastVecRef.current = { dx, dy };
      setAutoSprint(normDist >= SPRINT_THRESHOLD);
      onMove(dx, dy, sprinting);
    },
    [onMove, sprintLocked]
  );

  // Sync sprint lock changes while stick is already tilted
  useEffect(() => {
    if (dragging && (lastVecRef.current.dx !== 0 || lastVecRef.current.dy !== 0)) {
      onMove(lastVecRef.current.dx, lastVecRef.current.dy, sprintLocked || autoSprint);
    }
  }, [sprintLocked, dragging, autoSprint, onMove]);

  // Safety reset on window blur / unmount
  useEffect(() => {
    window.addEventListener('blur', emitStop);
    return () => {
      window.removeEventListener('blur', emitStop);
      onMove(0, 0, false);
    };
  }, [emitStop, onMove]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    emitStop();
  };

  const isSprinting = sprintLocked || autoSprint;

  return (
    <div className="fixed inset-x-0 bottom-3 z-20 flex items-end justify-between px-3 sm:px-5 pointer-events-none select-none touch-none">
      {/* Left-Side Compact 360-Degree Analog Virtual Joystick */}
      <div className="flex flex-col items-center gap-1 pointer-events-auto">
        <div
          ref={baseRef}
          role="slider"
          aria-label="Movement Joystick"
          aria-valuetext={isSprinting ? 'Running' : dragging ? 'Walking' : 'Idle'}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className={`relative w-24 h-24 rounded-full bg-slate-950/88 border-2 shadow-xl touch-none cursor-grab active:cursor-grabbing flex items-center justify-center transition-colors ${
            isSprinting && dragging
              ? 'border-amber-400/90'
              : dragging
              ? 'border-sky-400/80'
              : 'border-slate-600/80'
          }`}
        >
          {/* Inner Sprint Threshold Guide Ring (74% radius) */}
          <div
            className={`absolute w-[68px] h-[68px] rounded-full border border-dashed pointer-events-none transition-colors ${
              isSprinting && dragging ? 'border-amber-400/70' : 'border-slate-700/80'
            }`}
          />

          {/* Subtle Crosshair Axis Guides */}
          <div className="absolute w-16 h-px bg-slate-800/80 pointer-events-none" />
          <div className="absolute h-16 w-px bg-slate-800/80 pointer-events-none" />

          {/* Cardinal Ticks */}
          <span className="absolute top-1 text-[7px] font-display font-bold text-slate-500 pointer-events-none">
            ▲
          </span>
          <span className="absolute bottom-1 text-[7px] font-display font-bold text-slate-500 pointer-events-none">
            ▼
          </span>
          <span className="absolute left-1.5 text-[7px] font-display font-bold text-slate-500 pointer-events-none">
            ◀
          </span>
          <span className="absolute right-1.5 text-[7px] font-display font-bold text-slate-500 pointer-events-none">
            ▶
          </span>

          {/* Draggable Analog Thumb Puck */}
          <div
            style={{
              transform: `translate3d(${puckPos.x}px, ${puckPos.y}px, 0) scale(${dragging ? 1.06 : 1})`,
              transition: dragging ? 'none' : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className={`w-9 h-9 rounded-full border-2 shadow-md flex items-center justify-center pointer-events-none ${
              isSprinting && dragging
                ? 'bg-amber-400 border-amber-100 text-slate-950'
                : dragging
                ? 'bg-sky-400 border-sky-100 text-slate-950'
                : 'bg-slate-800 border-slate-400 text-slate-200'
            }`}
          >
            <div
              className={`w-3.5 h-3.5 rounded-full border ${
                dragging ? 'border-slate-950/35 bg-white/30' : 'border-slate-500/70 bg-slate-700'
              }`}
            />
          </div>
        </div>

        <span className="text-[9px] font-display font-semibold text-slate-400 bg-slate-950/80 px-2 py-0.5 rounded border border-slate-800">
          {isSprinting && dragging ? 'Run' : 'Move'}
        </span>
      </div>

      {/* Right Compact Action Cluster */}
      <div className="flex flex-col items-end gap-1.5 pointer-events-auto pb-0.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSprintLocked((v) => !v)}
            aria-pressed={sprintLocked}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg border font-display font-bold text-[10px] shadow-md cursor-pointer active:scale-95 transition-colors ${
              sprintLocked
                ? 'bg-amber-400 border-amber-200 text-slate-950'
                : 'bg-slate-950/90 border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Zap className="w-3 h-3" />
            <span>{sprintLocked ? 'Run On' : 'Run'}</span>
          </button>

          {onJump && (
            <button
              type="button"
              onClick={onJump}
              aria-label="Jump"
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/90 border border-slate-700 text-emerald-300 hover:bg-slate-800 font-display font-bold text-[10px] shadow-md cursor-pointer active:scale-95"
            >
              <ArrowUp className="w-3 h-3" />
              <span>Jump</span>
            </button>
          )}

          {onCycleCamera && (
            <button
              type="button"
              onClick={onCycleCamera}
              aria-label="Rotate 3D Camera"
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/90 border border-slate-700 text-sky-300 hover:bg-slate-800 font-display font-bold text-[10px] shadow-md cursor-pointer active:scale-95"
            >
              <Camera className="w-3 h-3" />
              <span>Cam</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open Game Menu"
            className="w-10 h-10 rounded-full bg-slate-900/92 hover:bg-slate-800 border border-slate-600 text-slate-100 font-display font-bold text-[9px] shadow-lg active:scale-95 cursor-pointer flex flex-col items-center justify-center leading-tight"
          >
            <Menu className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>

          <button
            type="button"
            onClick={onInteract}
            aria-label="Interact"
            className="w-11 h-11 rounded-full bg-amber-400 hover:bg-amber-300 border-2 border-amber-100 text-slate-950 font-display font-extrabold text-[10px] shadow-lg active:scale-95 cursor-pointer flex flex-col items-center justify-center leading-tight"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Act</span>
          </button>
        </div>
      </div>
    </div>
  );
}
