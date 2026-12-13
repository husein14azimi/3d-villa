'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import VillaCanvas from './VillaCanvas';
import VillaHUD from './VillaHUD';
import BlueprintModal from './BlueprintModal';
import CustomizeDrawer from './CustomizeDrawer';
import { villaAudio } from '@/lib/villa/audio';
import type {
  GamePhase,
  VillaEngineHandle,
  VillaHUDState,
} from '@/lib/villa/types';

const INITIAL_HUD: VillaHUDState = {
  currentRoomId: 'lobby',
  currentRoomName: 'لابی ورودی',
  currentRoomPersian: 'لابی ورودی',
  currentRoomArea: 2.5,
  visitedRooms: ['lobby'],
  collectedKeys: [],
  triggeredSecrets: [],
  nearbyPrompt: null,
  lastToast: null,
  toastNonce: 0,
  cameraMode: 'walk',
  lensMode: 'normal',
  timeOfDay: 'golden',
  floorStyle: 'oak',
  wallTone: 'limestone',
  roofMode: 'auto',
  elapsedSeconds: 0,
};

export default function VillaApp() {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<VillaHUDState>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const engineRef = useRef<VillaEngineHandle | null>(null);

  const applyPhase = useCallback((next: GamePhase) => {
    setPhase(next);
    if (typeof document !== 'undefined') {
      document.body.dataset.state = next;
    }
  }, []);

  const handleStart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    applyPhase('playing');
  }, [applyPhase]);

  // Sync game state to body dataset & support ?autostart=1
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const id = window.setTimeout(() => applyPhase('playing'), 0);
      return () => clearTimeout(id);
    }
  }, [applyPhase]);

  useEffect(() => {
    if (phase !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, handleStart]);

  // Auto-dismiss transient toast
  useEffect(() => {
    if (!hud.lastToast) return;
    const t = window.setTimeout(() => {
      setHud((prev) => (prev.toastNonce === hud.toastNonce ? { ...prev, lastToast: null } : prev));
    }, 3200);
    return () => clearTimeout(t);
  }, [hud.lastToast, hud.toastNonce]);

  const handleHUDUpdate = useCallback((patch: Partial<VillaHUDState>) => {
    setHud((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleVictory = useCallback(
    (elapsedSeconds: number) => {
      setHud((prev) => ({ ...prev, elapsedSeconds }));
      applyPhase('gameover');
    },
    [applyPhase]
  );

  const handleRestart = useCallback(() => {
    engineRef.current?.resetRun();
    setMapOpen(false);
    setCustomizeOpen(false);
    applyPhase('playing');
  }, [applyPhase]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      villaAudio.setMuted(next);
      return next;
    });
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#14171c]">
      <VillaCanvas
        gamePhase={phase}
        onHUDUpdate={handleHUDUpdate}
        onVictory={handleVictory}
        onEngineReady={(handle) => {
          engineRef.current = handle;
        }}
        onRequestPause={() => {
          setMapOpen(false);
          setCustomizeOpen(false);
          applyPhase('paused');
        }}
      />

      <VillaHUD
        phase={phase}
        hud={hud}
        muted={muted}
        onStart={handleStart}
        onResume={() => applyPhase('playing')}
        onPause={() => {
          setMapOpen(false);
          setCustomizeOpen(false);
          applyPhase('paused');
        }}
        onRestart={handleRestart}
        onBackToTitle={() => {
          setMapOpen(false);
          setCustomizeOpen(false);
          applyPhase('title');
        }}
        onToggleMute={handleToggleMute}
        onToggleCameraMode={() => {
          const next = hud.cameraMode === 'walk' ? 'dollhouse' : 'walk';
          engineRef.current?.setCameraMode(next);
        }}
        onToggleLensMode={() => {
          const next = hud.lensMode === 'normal' ? 'wide' : 'normal';
          engineRef.current?.setLensMode(next);
        }}
        onOpenMap={() => {
          setCustomizeOpen(false);
          setMapOpen(true);
        }}
        onOpenCustomize={() => {
          setMapOpen(false);
          setCustomizeOpen(true);
        }}
        onInteract={() => engineRef.current?.triggerNearbyInteract()}
        onJump={() => engineRef.current?.jump()}
        onJoystickMove={(x, y) => engineRef.current?.setJoystick(x, y)}
        onContinueRoam={() => applyPhase('playing')}
      />

      <BlueprintModal
        open={mapOpen}
        currentRoomId={hud.currentRoomId}
        visitedRooms={hud.visitedRooms}
        collectedKeys={hud.collectedKeys}
        onSelectRoom={(roomId) => engineRef.current?.teleportToRoom(roomId)}
        onClose={() => setMapOpen(false)}
      />

      <CustomizeDrawer
        open={customizeOpen}
        lensMode={hud.lensMode}
        timeOfDay={hud.timeOfDay}
        floorStyle={hud.floorStyle}
        wallTone={hud.wallTone}
        roofMode={hud.roofMode}
        triggeredSecrets={hud.triggeredSecrets}
        onSetLensMode={(l) => engineRef.current?.setLensMode(l)}
        onSetTimeOfDay={(t) => engineRef.current?.setTimeOfDay(t)}
        onSetFloorStyle={(f) => engineRef.current?.setFloorStyle(f)}
        onSetWallTone={(w) => engineRef.current?.setWallTone(w)}
        onSetRoofMode={(r) => engineRef.current?.setRoofMode(r)}
        onClose={() => setCustomizeOpen(false)}
      />
    </main>
  );
}
