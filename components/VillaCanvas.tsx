'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  PLAYER_EYE_HEIGHT,
  ROOMS,
  buildVillaColliders,
  computeResponsiveFov,
  detectRoom,
  hasLineOfSight,
  resolveMovement,
  type RoomId,
} from '@/lib/villa/floorPlan';
import { createVillaMaterials } from '@/lib/villa/materials';
import { buildArchitecture } from '@/lib/villa/buildArchitecture';
import { buildRoomsAndProps } from '@/lib/villa/buildRoomsAndProps';
import { villaAudio } from '@/lib/villa/audio';
import type {
  CameraMode,
  FloorStyle,
  GamePhase,
  InteractableItem,
  LensMode,
  RoofMode,
  TimeOfDay,
  VillaEngineHandle,
  VillaHUDState,
  WallTone,
} from '@/lib/villa/types';

interface VillaCanvasProps {
  gamePhase: GamePhase;
  promptButtonRef: RefObject<HTMLButtonElement | null>;
  onHUDUpdate: (patch: Partial<VillaHUDState>) => void;
  onEngineReady: (handle: VillaEngineHandle) => void;
  onRequestPause: () => void;
}

const TIME_PRESETS: Record<
  TimeOfDay,
  {
    skyHex: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensityOn: number;
    hemiIntensityOff: number;
    envOn: number;
    envOff: number;
    exposureOn: number;
    exposureOff: number;
    nightFactor: number;
  }
> = {
  morning: {
    skyHex: 0xcbe3f5,
    sunColor: 0xfff5e4,
    sunIntensity: 2.55,
    sunPos: [15, 20, 12],
    hemiSky: 0xe0f2fe,
    hemiGround: 0x8b7d6b,
    hemiIntensityOn: 0.86,
    hemiIntensityOff: 0.78,
    envOn: 0.88,
    envOff: 0.82,
    exposureOn: 1.12,
    exposureOff: 1.08,
    nightFactor: 0.08,
  },
  golden: {
    skyHex: 0xefc99b,
    sunColor: 0xffa44d,
    sunIntensity: 2.75,
    sunPos: [-16, 7.5, 15],
    hemiSky: 0xfde68a,
    hemiGround: 0x5c4738,
    hemiIntensityOn: 0.64,
    hemiIntensityOff: 0.54,
    envOn: 0.7,
    envOff: 0.56,
    exposureOn: 1.1,
    exposureOff: 1.02,
    nightFactor: 0.38,
  },
  twilight: {
    skyHex: 0x2c3858,
    sunColor: 0x7aa2f7,
    sunIntensity: 0.72,
    sunPos: [-12, 10, -14],
    hemiSky: 0x475569,
    hemiGround: 0x1a202c,
    hemiIntensityOn: 0.44,
    hemiIntensityOff: 0.26,
    envOn: 0.36,
    envOff: 0.16,
    exposureOn: 1.06,
    exposureOff: 0.94,
    nightFactor: 0.8,
  },
  night: {
    skyHex: 0x090d18,
    sunColor: 0x8ea8ff,
    sunIntensity: 0.32,
    sunPos: [10, 16, -12],
    hemiSky: 0x1e293b,
    hemiGround: 0x070a12,
    hemiIntensityOn: 0.24,
    hemiIntensityOff: 0.1,
    envOn: 0.24,
    envOff: 0.05,
    exposureOn: 1.06,
    exposureOff: 0.88,
    nightFactor: 1.0,
  },
};

export default function VillaCanvas({
  gamePhase,
  promptButtonRef,
  onHUDUpdate,
  onEngineReady,
  onRequestPause,
}: VillaCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const phaseRef = useRef<GamePhase>(gamePhase);
  const callbacksRef = useRef({ onHUDUpdate, onEngineReady, onRequestPause });
  const promptBtnElRef = useRef(promptButtonRef);

  useEffect(() => {
    phaseRef.current = gamePhase;
  }, [gamePhase]);

  useEffect(() => {
    callbacksRef.current = { onHUDUpdate, onEngineReady, onRequestPause };
  }, [onHUDUpdate, onEngineReady, onRequestPause]);

  useEffect(() => {
    promptBtnElRef.current = promptButtonRef;
  }, [promptButtonRef]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Scene & Studio Environment Map
    const scene = new THREE.Scene();
    const initialPreset = TIME_PRESETS.golden;
    scene.background = new THREE.Color(initialPreset.skyHex);
    scene.fog = new THREE.FogExp2(initialPreset.skyHex, 0.022);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = initialPreset.envOn;
    pmremGenerator.dispose();

    let viewW = container.clientWidth || window.innerWidth;
    let viewH = container.clientHeight || window.innerHeight;
    let currentAspect = viewW / Math.max(1, viewH);

    const camera = new THREE.PerspectiveCamera(
      computeResponsiveFov(currentAspect, 'walk', 'normal'),
      currentAspect,
      0.1,
      95
    );

    const orbitControls = new OrbitControls(camera, canvas);
    orbitControls.enableDamping = !isSoftwareGl;
    orbitControls.dampingFactor = 0.08;
    orbitControls.maxPolarAngle = Math.PI * 0.47;
    orbitControls.minDistance = 4;
    orbitControls.maxDistance = 26;
    orbitControls.target.set(0, 1.0, 0);
    orbitControls.enabled = false;

    const hemiLight = new THREE.HemisphereLight(
      initialPreset.hemiSky,
      initialPreset.hemiGround,
      initialPreset.hemiIntensityOn
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initialPreset.sunColor, initialPreset.sunIntensity);
    sunLight.position.set(...initialPreset.sunPos);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 48;
    sunLight.shadow.camera.left = -14;
    sunLight.shadow.camera.right = 14;
    sunLight.shadow.camera.top = 14;
    sunLight.shadow.camera.bottom = -14;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    // Build Villa Architecture & Props
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const mats = createVillaMaterials(maxAniso, isSoftwareGl);
    const interactables: InteractableItem[] = [];
    const colliders = buildVillaColliders();

    const visitedRoomSet = new Set<RoomId>(['lobby']);
    const triggeredSecretSet = new Set<string>();

    let toastCounter = 0;
    const emitToast = (msg: string) => {
      toastCounter += 1;
      callbacksRef.current.onHUDUpdate({ lastToast: msg, toastNonce: toastCounter });
    };

    const arch = buildArchitecture(mats, interactables);
    scene.add(arch.villaGroup);

    let activeTimeOfDay: TimeOfDay = 'golden';

    const syncSceneLighting = (time: TimeOfDay, fuseOn: boolean) => {
      const p = TIME_PRESETS[time];
      (scene.background as THREE.Color).setHex(p.skyHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(p.skyHex);
      }
      sunLight.color.setHex(p.sunColor);
      sunLight.intensity = p.sunIntensity;
      sunLight.position.set(...p.sunPos);
      hemiLight.color.setHex(p.hemiSky);
      hemiLight.groundColor.setHex(p.hemiGround);
      hemiLight.intensity = fuseOn ? p.hemiIntensityOn : p.hemiIntensityOff;
      scene.environmentIntensity = fuseOn ? p.envOn : p.envOff;
      renderer.toneMappingExposure = fuseOn ? p.exposureOn : p.exposureOff;
      propsCtrl.setDayNightLights(p.nightFactor);
    };

    const propsCtrl = buildRoomsAndProps(
      scene,
      mats,
      interactables,
      isSoftwareGl,
      (secretId) => {
        if (!triggeredSecretSet.has(secretId)) {
          triggeredSecretSet.add(secretId);
          callbacksRef.current.onHUDUpdate({
            triggeredSecrets: Array.from(triggeredSecretSet),
          });
        }
      },
      (fuseOn) => {
        syncSceneLighting(activeTimeOfDay, fuseOn);
        callbacksRef.current.onHUDUpdate({ houseFuseOn: fuseOn });
      }
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Player & Engine Mutable State
    const lobbySpawn = ROOMS.find((r) => r.id === 'lobby')!.spawn;
    const playerPos = new THREE.Vector3(lobbySpawn.x, lobbySpawn.y, lobbySpawn.z);
    let playerYaw = lobbySpawn.yaw;
    let playerPitch = -0.04;
    let verticalVel = 0;
    let jumpOffset = 0;
    let stepAccumulator = 0;
    let elapsedPlaySeconds = 0;
    let activeCameraMode: CameraMode = 'walk';
    let activeLensMode: LensMode = 'normal';
    let targetFov = computeResponsiveFov(currentAspect, activeCameraMode, activeLensMode);
    let activeRoofMode: RoofMode = 'auto';
    let currentRoomId: RoomId = 'lobby';
    let currentNearbyItem: InteractableItem | null = null;
    let prevPhase: GamePhase = phaseRef.current;

    const refreshTargetFov = () => {
      const effectiveMode: CameraMode = phaseRef.current === 'title' ? 'dollhouse' : activeCameraMode;
      targetFov = computeResponsiveFov(currentAspect, effectiveMode, activeLensMode);
    };
    refreshTargetFov();

    const syncRoofVisibility = () => {
      if (activeRoofMode === 'show') {
        arch.roofGroup.visible = true;
      } else if (activeRoofMode === 'cutaway') {
        arch.roofGroup.visible = false;
      } else {
        arch.roofGroup.visible = activeCameraMode !== 'dollhouse';
      }
    };

    const applyTimePreset = (time: TimeOfDay) => {
      activeTimeOfDay = time;
      syncSceneLighting(time, propsCtrl.isHouseFuseOn());
      callbacksRef.current.onHUDUpdate({ timeOfDay: time });
    };
    applyTimePreset('golden');

    // Input Tracking
    const keysPressed = new Set<string>();
    const joystick = { x: 0, y: 0 };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phaseRef.current === 'playing') {
          callbacksRef.current.onRequestPause();
        }
        return;
      }
      keysPressed.add(e.code);
      if (phaseRef.current === 'playing' && activeCameraMode === 'walk') {
        if (e.code === 'KeyE') {
          triggerBestNearby();
        }
        if (e.code === 'Space' && jumpOffset <= 0.01) {
          verticalVel = 4.2;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.delete(e.code);
    };

    const handleBlur = () => {
      keysPressed.clear();
      joystick.x = 0;
      joystick.y = 0;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleBlur);

    // Scratch math objects (Zero GC inside loop!)
    const _raycaster = new THREE.Raycaster();
    const _ndc = new THREE.Vector2();
    const _forward = new THREE.Vector3();
    const _right = new THREE.Vector3();
    const _camDir = new THREE.Vector3();
    const _toObj = new THREE.Vector3();
    const _projVec = new THREE.Vector3();
    const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

    const interactableMeshes = interactables.map((item) => item.mesh);

    const projectAnchorToScreen = (anchor: THREE.Vector3): { x: number; y: number; inFront: boolean } => {
      _projVec.copy(anchor).project(camera);
      const inFront = _projVec.z >= -1 && _projVec.z < 1;
      const rawX = (_projVec.x * 0.5 + 0.5) * viewW;
      const rawY = (-_projVec.y * 0.5 + 0.5) * viewH;
      return {
        x: Math.max(76, Math.min(viewW - 76, rawX)),
        y: Math.max(82, Math.min(viewH - 132, rawY)),
        inFront,
      };
    };

    const triggerBestNearby = () => {
      if (!currentNearbyItem) return;
      const msg = currentNearbyItem.onInteract();
      emitToast(msg);
    };

    // Pointer drag-to-look + tap-to-interact
    let dragPointerId: number | null = null;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let totalDragDist = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing') return;
      if (dragPointerId !== null) return;
      dragPointerId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      totalDragDist = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing') return;
      if (e.pointerId !== dragPointerId) return;
      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      totalDragDist += Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY);

      if (activeCameraMode === 'walk') {
        const sens = 0.0042;
        playerYaw -= dx * sens;
        playerPitch = Math.max(-1.15, Math.min(1.15, playerPitch - dy * sens));
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== dragPointerId) return;
      dragPointerId = null;

      if (phaseRef.current === 'playing' && totalDragDist < 16) {
        const rect = canvas.getBoundingClientRect();
        _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_ndc, camera);
        const hits = _raycaster.intersectObjects(interactableMeshes, false);
        if (hits.length > 0 && hits[0].distance < 12) {
          const hitMesh = hits[0].object;
          const found = interactables.find((it) => it.mesh === hitMesh);
          if (found) {
            const msg = found.onInteract();
            emitToast(msg);
          }
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const syncWalkCamera = () => {
      camera.position.set(
        playerPos.x,
        playerPos.y + PLAYER_EYE_HEIGHT + jumpOffset,
        playerPos.z
      );
      _euler.set(playerPitch, playerYaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(_euler);
    };

    // Imperative controls exposed to React HUD
    const handle: VillaEngineHandle = {
      teleportToRoom: (roomId: RoomId) => {
        const room = ROOMS.find((r) => r.id === roomId);
        if (!room) return;
        playerPos.set(room.spawn.x, room.spawn.y, room.spawn.z);
        playerYaw = room.spawn.yaw;
        playerPitch = -0.05;
        jumpOffset = 0;
        verticalVel = 0;
        if (activeCameraMode === 'dollhouse') {
          orbitControls.target.set(room.spawn.x, room.spawn.y + 0.8, room.spawn.z);
          orbitControls.update();
        } else {
          syncWalkCamera();
        }
        if (!visitedRoomSet.has(room.id)) {
          visitedRoomSet.add(room.id);
        }
        currentRoomId = room.id;
        callbacksRef.current.onHUDUpdate({
          currentRoomId: room.id,
          currentRoomName: room.name,
          currentRoomPersian: room.persianName,
          currentRoomArea: room.areaSqm,
          visitedRooms: Array.from(visitedRoomSet),
        });
        emitToast(`ورود به ${room.name}`);
        renderer.render(scene, camera);
      },
      setCameraMode: (mode: CameraMode) => {
        activeCameraMode = mode;
        orbitControls.enabled = mode === 'dollhouse';
        if (mode === 'dollhouse' && currentNearbyItem) {
          currentNearbyItem = null;
          callbacksRef.current.onHUDUpdate({ nearbyPrompt: null });
        }
        refreshTargetFov();
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
        if (mode === 'dollhouse') {
          const distScale = currentAspect < 1 ? 1.18 : 1.0;
          camera.position.set(10.5 * distScale, 11.8 * distScale, 11.5 * distScale);
          orbitControls.target.set(0, 0.8, 0);
          orbitControls.update();
        } else {
          syncWalkCamera();
        }
        syncRoofVisibility();
        callbacksRef.current.onHUDUpdate({ cameraMode: mode });
        renderer.render(scene, camera);
      },
      setLensMode: (mode: LensMode) => {
        activeLensMode = mode;
        refreshTargetFov();
        callbacksRef.current.onHUDUpdate({ lensMode: mode });
        emitToast(mode === 'wide' ? 'لنز عریض فعال شد' : 'نمای استاندارد فعال شد');
      },
      setTimeOfDay: (time: TimeOfDay) => {
        applyTimePreset(time);
        renderer.render(scene, camera);
      },
      setHouseFuse: (on: boolean) => {
        propsCtrl.setHouseFuse(on);
        villaAudio.playClick(on);
        emitToast(on ? 'فیوز اصلی وصل شد — چراغ‌های خانه روشن شدند' : 'فیوز اصلی قطع شد — چراغ‌های خانه خاموش شدند');
        renderer.render(scene, camera);
      },
      setFloorStyle: (style: FloorStyle) => {
        mats.setFloorStyle(style);
        callbacksRef.current.onHUDUpdate({ floorStyle: style });
        renderer.render(scene, camera);
      },
      setWallTone: (tone: WallTone) => {
        mats.setWallTone(tone);
        callbacksRef.current.onHUDUpdate({ wallTone: tone });
        renderer.render(scene, camera);
      },
      setRoofMode: (mode: RoofMode) => {
        activeRoofMode = mode;
        syncRoofVisibility();
        callbacksRef.current.onHUDUpdate({ roofMode: mode });
        renderer.render(scene, camera);
      },
      triggerNearbyInteract: () => triggerBestNearby(),
      jump: () => {
        if (activeCameraMode === 'walk' && jumpOffset <= 0.01) {
          verticalVel = 4.2;
        }
      },
      setJoystick: (x: number, y: number) => {
        joystick.x = x;
        joystick.y = y;
      },
      resetRun: () => {
        visitedRoomSet.clear();
        visitedRoomSet.add('lobby');
        triggeredSecretSet.clear();
        elapsedPlaySeconds = 0;
        currentNearbyItem = null;
        propsCtrl.setHouseFuse(true);
        const s = ROOMS.find((r) => r.id === 'lobby')!.spawn;
        playerPos.set(s.x, s.y, s.z);
        playerYaw = s.yaw;
        playerPitch = -0.04;
        activeCameraMode = 'walk';
        orbitControls.enabled = false;
        refreshTargetFov();
        syncRoofVisibility();
        syncSceneLighting(activeTimeOfDay, true);
        callbacksRef.current.onHUDUpdate({
          currentRoomId: 'lobby',
          currentRoomName: 'لابی ورودی',
          currentRoomPersian: 'لابی ورودی',
          currentRoomArea: 2.5,
          visitedRooms: ['lobby'],
          triggeredSecrets: [],
          houseFuseOn: true,
          cameraMode: 'walk',
          elapsedSeconds: 0,
          nearbyPrompt: null,
        });
      },
    };
    callbacksRef.current.onEngineReady(handle);

    const resizeObserver = new ResizeObserver(() => {
      viewW = container.clientWidth || window.innerWidth;
      viewH = container.clientHeight || window.innerHeight;
      currentAspect = viewW / Math.max(1, viewH);
      camera.aspect = currentAspect;
      refreshTargetFov();
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
      renderer.setSize(viewW, viewH);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let hudTimer = 0;
    let targetTimer = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = clock.elapsedTime;
      const phase = phaseRef.current;

      if (prevPhase !== phase) {
        if (phase === 'playing' && prevPhase === 'title') {
          activeCameraMode = 'walk';
          orbitControls.enabled = false;
          syncRoofVisibility();
        }
        if (phase !== 'playing') {
          keysPressed.clear();
          joystick.x = 0;
          joystick.y = 0;
          if (currentNearbyItem) {
            currentNearbyItem = null;
            callbacksRef.current.onHUDUpdate({ nearbyPrompt: null });
          }
        }
        prevPhase = phase;
        refreshTargetFov();
      }

      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 10, dt);
        camera.updateProjectionMatrix();
      }

      // Animate doors & WC privacy curtain smoothly
      for (let i = 0; i < arch.doors.length; i++) {
        const d = arch.doors[i];
        d.currentValue = THREE.MathUtils.damp(d.currentValue, d.targetValue, 9, dt);
        if (d.mode === 'swing') {
          d.pivot.rotation.y = d.currentValue;
        } else {
          d.pivot.position.z = d.currentValue;
        }
      }
      arch.updateCurtain(playerPos.x, playerPos.z, dt);

      const nightFactor = TIME_PRESETS[activeTimeOfDay].nightFactor;
      propsCtrl.update(dt, elapsed, nightFactor);

      if (phase === 'title') {
        const tourAngle = elapsed * 0.16 + 0.65;
        const dist = currentAspect < 1 ? 15.2 : 13.5;
        camera.position.set(
          Math.cos(tourAngle) * dist,
          6.2 + Math.sin(elapsed * 0.3) * 0.8,
          Math.sin(tourAngle) * dist
        );
        camera.lookAt(0, 1.3, 0);
      } else if (phase === 'playing') {
        elapsedPlaySeconds += dt;

        if (activeCameraMode === 'walk') {
          let moveForward = joystick.y;
          let moveRight = joystick.x;
          if (keysPressed.has('KeyW') || keysPressed.has('ArrowUp')) moveForward += 1;
          if (keysPressed.has('KeyS') || keysPressed.has('ArrowDown')) moveForward -= 1;
          if (keysPressed.has('KeyD') || keysPressed.has('ArrowRight')) moveRight += 1;
          if (keysPressed.has('KeyA') || keysPressed.has('ArrowLeft')) moveRight -= 1;

          const mag = Math.hypot(moveForward, moveRight);
          if (mag > 0.05) {
            const normF = moveForward / Math.max(1, mag);
            const normR = moveRight / Math.max(1, mag);
            const speed = 3.15 * dt;

            _forward.set(-Math.sin(playerYaw), 0, -Math.cos(playerYaw));
            _right.set(Math.cos(playerYaw), 0, -Math.sin(playerYaw));

            const dx = (_forward.x * normF + _right.x * normR) * speed;
            const dz = (_forward.z * normF + _right.z * normR) * speed;

            const next = resolveMovement(playerPos, dx, dz, colliders, arch.openDoorMap);
            const movedDist = Math.hypot(next.x - playerPos.x, next.z - playerPos.z);
            playerPos.x = next.x;
            playerPos.z = next.z;
            playerPos.y = THREE.MathUtils.damp(playerPos.y, next.y, 14, dt);

            stepAccumulator += movedDist;
            if (stepAccumulator > 0.72) {
              stepAccumulator = 0;
              villaAudio.playFootstep(playerPos.y > 0.1 || Math.abs(playerPos.x) < 5);
            }
          }

          if (jumpOffset > 0 || verticalVel !== 0) {
            jumpOffset += verticalVel * dt;
            verticalVel -= 12.5 * dt;
            if (jumpOffset <= 0) {
              jumpOffset = 0;
              verticalVel = 0;
            }
          }

          const headBob = mag > 0.1 && jumpOffset === 0 ? Math.sin(elapsed * 10) * 0.025 : 0;
          camera.position.set(
            playerPos.x,
            playerPos.y + PLAYER_EYE_HEIGHT + jumpOffset + headBob,
            playerPos.z
          );
          _euler.set(playerPitch, playerYaw, 0, 'YXZ');
          camera.quaternion.setFromEuler(_euler);
        } else {
          orbitControls.update();
        }

        // Strict Proximity + Facing/Looking + Wall Sightline Target Selection (~15Hz)
        targetTimer += dt;
        if (targetTimer >= 0.065) {
          targetTimer = 0;
          let bestItem: InteractableItem | null = null;
          if (activeCameraMode === 'walk') {
            camera.getWorldDirection(_camDir);
            let bestScore = -Infinity;
            for (let i = 0; i < interactables.length; i++) {
              const item = interactables[i];
              const d = Math.hypot(
                playerPos.x - item.worldPos.x,
                playerPos.z - item.worldPos.z
              );
              const dy = Math.abs(playerPos.y + 1.15 - item.worldPos.y);
              if (d >= item.radius || dy >= 1.8) continue;

              // Check player is facing/looking toward object
              _toObj.subVectors(item.worldPos, camera.position).normalize();
              const lookDot = _camDir.dot(_toObj);
              if (lookDot < 0.72) continue;

              // Check line-of-sight is not blocked by opaque walls or closed doors
              if (!hasLineOfSight(playerPos.x, playerPos.z, item.worldPos.x, item.worldPos.z, colliders, arch.openDoorMap)) {
                continue;
              }

              const score = lookDot * 2.0 - d * 0.35;
              if (score > bestScore) {
                bestScore = score;
                bestItem = item;
              }
            }
          }

          const nextId = bestItem ? bestItem.id : null;
          const prevId = currentNearbyItem ? currentNearbyItem.id : null;
          if (nextId !== prevId) {
            currentNearbyItem = bestItem;
            callbacksRef.current.onHUDUpdate({
              nearbyPrompt: bestItem
                ? { id: bestItem.id, label: bestItem.label, actionVerb: bestItem.actionVerb }
                : null,
            });
          }
        }

        // Continuously anchor the floating button to the top of the targeted 3D object at 60fps
        const btnEl = promptBtnElRef.current.current;
        if (currentNearbyItem && activeCameraMode === 'walk' && btnEl) {
          const proj = projectAnchorToScreen(currentNearbyItem.anchorPos);
          if (proj.inFront) {
            btnEl.style.opacity = '1';
            btnEl.style.pointerEvents = 'auto';
            btnEl.style.transform = `translate3d(${proj.x.toFixed(1)}px, ${proj.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            btnEl.style.opacity = '0';
            btnEl.style.pointerEvents = 'none';
          }
        }

        // Throttled Room Detection HUD Update (~8Hz)
        hudTimer += dt;
        if (hudTimer >= 0.125) {
          hudTimer = 0;
          const room = detectRoom(playerPos.x, playerPos.y, playerPos.z);
          if (room.id !== currentRoomId) {
            currentRoomId = room.id;
            if (!visitedRoomSet.has(room.id)) visitedRoomSet.add(room.id);
            callbacksRef.current.onHUDUpdate({
              currentRoomId: room.id,
              currentRoomName: room.name,
              currentRoomPersian: room.persianName,
              currentRoomArea: room.areaSqm,
              visitedRooms: Array.from(visitedRoomSet),
              elapsedSeconds: Math.round(elapsedPlaySeconds),
            });
          } else {
            callbacksRef.current.onHUDUpdate({
              elapsedSeconds: Math.round(elapsedPlaySeconds),
            });
          }
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      orbitControls.dispose();
      envTex.dispose();
      mats.dispose();
      propsCtrl.dispose();
      arch.disposables.forEach((g) => g.dispose());
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#14171c] text-[#f5f1e8] p-6 text-center">
        <div className="max-w-sm space-y-3">
          <h2 className="font-display text-2xl font-semibold">نمای سه‌بعدی در دسترس نیست</h2>
          <p className="text-sm text-[#b9b2a4]">
            دسترسی WebGL دستگاه شما موقتاً متوقف شد. برای ورود دوباره به ویلا، صفحه را بازنشانی کنید.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="villa-canvas-container"
      className="fixed inset-0 w-full h-full overflow-hidden"
    />
  );
}
