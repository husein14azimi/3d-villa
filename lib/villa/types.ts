import type * as THREE from 'three';
import type { RoomId } from './floorPlan';

export type GamePhase = 'title' | 'playing' | 'paused';
export type CameraMode = 'walk' | 'dollhouse';
export type LensMode = 'normal' | 'wide';
export type TimeOfDay = 'morning' | 'golden' | 'twilight' | 'night';
export type FloorStyle = 'oak' | 'marble' | 'terrazzo';
export type WallTone = 'limestone' | 'sage' | 'slate';
export type RoofMode = 'auto' | 'show' | 'cutaway';

export interface InteractableItem {
  id: string;
  label: string;
  actionVerb: string;
  roomId: RoomId;
  mesh: THREE.Object3D;
  worldPos: THREE.Vector3;
  anchorPos: THREE.Vector3; // Top of object for world-projected button
  radius: number;
  secretId?: string;
  onInteract: () => string;
}

export interface VillaHUDState {
  currentRoomId: RoomId;
  currentRoomName: string;
  currentRoomPersian: string;
  currentRoomArea: number;
  visitedRooms: RoomId[];
  triggeredSecrets: string[];
  nearbyPrompt: { id: string; label: string; actionVerb: string } | null;
  lastToast: string | null;
  toastNonce: number;
  cameraMode: CameraMode;
  lensMode: LensMode;
  timeOfDay: TimeOfDay;
  houseFuseOn: boolean;
  floorStyle: FloorStyle;
  wallTone: WallTone;
  roofMode: RoofMode;
  elapsedSeconds: number;
}

export interface VillaEngineHandle {
  teleportToRoom: (roomId: RoomId) => void;
  setCameraMode: (mode: CameraMode) => void;
  setLensMode: (mode: LensMode) => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  setHouseFuse: (on: boolean) => void;
  setFloorStyle: (style: FloorStyle) => void;
  setWallTone: (tone: WallTone) => void;
  setRoofMode: (mode: RoofMode) => void;
  triggerNearbyInteract: () => void;
  jump: () => void;
  setJoystick: (x: number, y: number) => void;
  resetRun: () => void;
}
