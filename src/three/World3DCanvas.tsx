import { useEffect, useRef } from 'react';
import { Arena3DState, World3DBridgeState, World3DCallbacks, World3DEngine } from './World3DEngine';

interface World3DCanvasProps {
  bridgeState: World3DBridgeState;
  arenaState: Arena3DState;
  callbacks: World3DCallbacks;
  onEngineReady: (engine: World3DEngine) => void;
}

export function World3DCanvas({
  bridgeState,
  arenaState,
  callbacks,
  onEngineReady,
}: World3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<World3DEngine | null>(null);
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    if (!mountRef.current) return;

    const engine = new World3DEngine(mountRef.current, bridgeState, {
      onZoneChanged: (z, x, y) => callbacksRef.current.onZoneChanged(z, x, y),
      onPlayerMoved: (x, y) => callbacksRef.current.onPlayerMoved(x, y),
      onInteractNpc: (npc) => callbacksRef.current.onInteractNpc(npc),
      onPickupItem: (item) => callbacksRef.current.onPickupItem(item),
      onWildEncounter: (spId, lvl, eid) => callbacksRef.current.onWildEncounter(spId, lvl, eid),
      onHealPad: () => callbacksRef.current.onHealPad(),
      onPortalBlocked: (msg) => callbacksRef.current.onPortalBlocked(msg),
      onPauseRequest: () => callbacksRef.current.onPauseRequest(),
      onMapRequest: () => callbacksRef.current.onMapRequest(),
      onInteractHintChange: (hint) => callbacksRef.current.onInteractHintChange(hint),
      onCompanionReactionChange: (sym) => callbacksRef.current.onCompanionReactionChange(sym),
      onEnvironmentChange: (t, w, s) => callbacksRef.current.onEnvironmentChange?.(t, w, s),
      onVehicleChange: (mode) => callbacksRef.current.onVehicleChange?.(mode),
    });

    engineRef.current = engine;
    onEngineReady(engine);

    const ro = new ResizeObserver(() => {
      window.dispatchEvent(new Event('resize'));
    });
    ro.observe(mountRef.current);

    return () => {
      ro.disconnect();
      engineRef.current = null;
      engine.dispose();
    };
    // Mount WebGL canvas once per play session; updates flow through bridgeState & arenaState
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.updateBridgeState(bridgeState);
    }
  }, [bridgeState]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setArenaState(arenaState);
    }
  }, [arenaState]);

  return <div ref={mountRef} className="w-full h-full overflow-hidden bg-slate-950" />;
}
