'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  GOLDEN_KEYS,
  PLAYER_EYE_HEIGHT,
  ROOMS,
  buildVillaColliders,
  computeResponsiveFov,
  detectRoom,
  resolveMovement,
  toPersianDigits,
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
  onHUDUpdate: (patch: Partial<VillaHUDState>) => void;
  onVictory: (elapsedSeconds: number) => void;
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
    hemiIntensity: number;
    nightFactor: number;
  }
> = {
  morning: {
    skyHex: 0xcbe3f5,
    sunColor: 0xfff3db,
    sunIntensity: 1.9,
    sunPos: [14, 18, 10],
    hemiSky: 0xdbeafe,
    hemiGround: 0x8b7d6b,
    hemiIntensity: 0.78,
    nightFactor: 0.1,
  },
  golden: {
    skyHex: 0xefd0a8,
    sunColor: 0xffb86b,
    sunIntensity: 2.1,
    sunPos: [-16, 10, 14],
    hemiSky: 0xfde68a,
    hemiGround: 0x6b5b4d,
    hemiIntensity: 0.68,
    nightFactor: 0.35,
  },
  twilight: {
    skyHex: 0x3b496b,
    sunColor: 0x93c5fd,
    sunIntensity: 0.85,
    sunPos: [-12, 9, -12],
    hemiSky: 0x64748b,
    hemiGround: 0x262933,
    hemiIntensity: 0.52,
    nightFactor: 0.78,
  },
  night: {
    skyHex: 0x101521,
    sunColor: 0x9db4ff,
    sunIntensity: 0.5,
    sunPos: [10, 16, -12],
    hemiSky: 0x334155,
    hemiGround: 0x111827,
    hemiIntensity: 0.36,
    nightFactor: 1.0,
  },
};

export default function VillaCanvas({
  gamePhase,
  onHUDUpdate,
  onVictory,
  onEngineReady,
  onRequestPause,
}: VillaCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const phaseRef = useRef<GamePhase>(gamePhase);
  const callbacksRef = useRef({ onHUDUpdate, onVictory, onEngineReady, onRequestPause });

  useEffect(() => {
    phaseRef.current = gamePhase;
  }, [gamePhase]);

  useEffect(() => {
    callbacksRef.current = { onHUDUpdate, onVictory, onEngineReady, onRequestPause };
  }, [onHUDUpdate, onVictory, onEngineReady, onRequestPause]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader/llvmpipe) to keep rendering fluid everywhere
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
    renderer.toneMappingExposure = 1.12;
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
    scene.fog = new THREE.FogExp2(initialPreset.skyHex, 0.024);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const initialW = container.clientWidth || window.innerWidth;
    const initialH = container.clientHeight || window.innerHeight;
    let currentAspect = initialW / Math.max(1, initialH);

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

    // Warm/Cool Lighting Rig (1 shadow caster)
    const hemiLight = new THREE.HemisphereLight(
      initialPreset.hemiSky,
      initialPreset.hemiGround,
      initialPreset.hemiIntensity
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

    const collectedKeySet = new Set<string>();
    const visitedRoomSet = new Set<RoomId>(['lobby']);
    const triggeredSecretSet = new Set<string>();

    let toastCounter = 0;
    const emitToast = (msg: string) => {
      toastCounter += 1;
      callbacksRef.current.onHUDUpdate({ lastToast: msg, toastNonce: toastCounter });
    };

    const arch = buildArchitecture(mats, interactables);
    scene.add(arch.villaGroup);

    const propsCtrl = buildRoomsAndProps(
      scene,
      mats,
      interactables,
      (keyId, title) => {
        if (collectedKeySet.has(keyId)) return;
        collectedKeySet.add(keyId);
        const list = Array.from(collectedKeySet);
        callbacksRef.current.onHUDUpdate({ collectedKeys: list });
        emitToast(`${title} پیدا شد (${toPersianDigits(list.length)}/${toPersianDigits(GOLDEN_KEYS.length)})!`);
        if (list.length >= GOLDEN_KEYS.length) {
          villaAudio.playVictoryFanfare();
          callbacksRef.current.onVictory(Math.round(elapsedPlaySeconds));
        }
      },
      (secretId) => {
        if (!triggeredSecretSet.has(secretId)) {
          triggeredSecretSet.add(secretId);
          callbacksRef.current.onHUDUpdate({
            triggeredSecrets: Array.from(triggeredSecretSet),
          });
        }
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
    let activeTimeOfDay: TimeOfDay = 'golden';
    let activeRoofMode: RoofMode = 'auto';
    let currentRoomId: RoomId = 'lobby';
    let currentNearbyId: string | null = null;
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
      hemiLight.intensity = p.hemiIntensity;
      propsCtrl.setDayNightLights(p.nightFactor);
      callbacksRef.current.onHUDUpdate({ timeOfDay: time });
    };
    applyTimePreset('golden');

    // Input Tracking (Keyboard + Touch Joystick + Touch/Mouse Drag Look + Tap Raycast)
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
    const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

    const interactableMeshes = interactables.map((item) => item.mesh);

    const triggerBestNearby = () => {
      if (!currentNearbyId) return;
      const target = interactables.find((i) => i.id === currentNearbyId);
      if (target) {
        const msg = target.onInteract();
        emitToast(msg);
      }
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

      // Short tap -> raycast interactable 3D object directly!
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

    // Expose imperative controls to React HUD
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
        collectedKeySet.clear();
        visitedRoomSet.clear();
        visitedRoomSet.add('lobby');
        triggeredSecretSet.clear();
        elapsedPlaySeconds = 0;
        propsCtrl.resetCollectibles();
        const s = ROOMS.find((r) => r.id === 'lobby')!.spawn;
        playerPos.set(s.x, s.y, s.z);
        playerYaw = s.yaw;
        playerPitch = -0.04;
        activeCameraMode = 'walk';
        orbitControls.enabled = false;
        refreshTargetFov();
        syncRoofVisibility();
        callbacksRef.current.onHUDUpdate({
          currentRoomId: 'lobby',
          currentRoomName: 'لابی ورودی',
          currentRoomPersian: 'لابی ورودی',
          currentRoomArea: 2.5,
          visitedRooms: ['lobby'],
          collectedKeys: [],
          triggeredSecrets: [],
          cameraMode: 'walk',
          elapsedSeconds: 0,
          nearbyPrompt: null,
        });
      },
    };
    callbacksRef.current.onEngineReady(handle);

    // ResizeObserver for crisp viewport sizing & responsive portrait FOV
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      currentAspect = w / Math.max(1, h);
      camera.aspect = currentAspect;
      refreshTargetFov();
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation / Simulation Loop with software-WebGL pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let hudTimer = 0;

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

      // Reset held inputs when leaving playing & update responsive FOV target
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
        }
        prevPhase = phase;
        refreshTargetFov();
      }

      // Smoothly damp camera FOV when switching lens presets or aspect changes
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 10, dt);
        camera.updateProjectionMatrix();
      }

      // Animate doors smoothly
      for (let i = 0; i < arch.doors.length; i++) {
        const d = arch.doors[i];
        d.currentValue = THREE.MathUtils.damp(d.currentValue, d.targetValue, 9, dt);
        if (d.mode === 'swing') {
          d.pivot.rotation.y = d.currentValue;
        } else {
          d.pivot.position.z = d.currentValue;
        }
      }

      const nightFactor = TIME_PRESETS[activeTimeOfDay].nightFactor;
      propsCtrl.update(dt, elapsed, nightFactor);

      if (phase === 'title') {
        // Live World Camera Tour around the 3D villa!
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
          // Calculate movement vector from keyboard + virtual touch joystick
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

          // Jump / bob physics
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

        // Check Golden Key proximity pickup
        for (let i = 0; i < GOLDEN_KEYS.length; i++) {
          const k = GOLDEN_KEYS[i];
          if (collectedKeySet.has(k.id)) continue;
          const dist = Math.hypot(playerPos.x - k.x, playerPos.z - k.z);
          const dy = Math.abs(playerPos.y + 1.0 - k.y);
          if (dist < 1.05 && dy < 1.45) {
            propsCtrl.collectKey(k.id);
          }
        }

        // Throttled HUD updates (~8Hz) for room detection & nearby interact prompt
        hudTimer += dt;
        if (hudTimer >= 0.125) {
          hudTimer = 0;
          const room = detectRoom(playerPos.x, playerPos.y, playerPos.z);
          if (room.id !== currentRoomId) {
            currentRoomId = room.id;
            const isNew = !visitedRoomSet.has(room.id);
            if (isNew) visitedRoomSet.add(room.id);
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

          // Find closest interactable within reach
          let bestItem: InteractableItem | null = null;
          let bestDist = Infinity;
          for (let i = 0; i < interactables.length; i++) {
            const item = interactables[i];
            const d = Math.hypot(
              playerPos.x - item.worldPos.x,
              playerPos.z - item.worldPos.z
            );
            const dy = Math.abs(playerPos.y + 1.1 - item.worldPos.y);
            if (d < item.radius && dy < 1.8 && d < bestDist) {
              bestDist = d;
              bestItem = item;
            }
          }
          const nextNearbyId = bestItem ? bestItem.id : null;
          if (nextNearbyId !== currentNearbyId) {
            currentNearbyId = nextNearbyId;
            callbacksRef.current.onHUDUpdate({
              nearbyPrompt: bestItem
                ? { id: bestItem.id, label: bestItem.label, actionVerb: bestItem.actionVerb }
                : null,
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
