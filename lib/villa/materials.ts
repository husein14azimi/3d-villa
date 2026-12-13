import * as THREE from 'three';
import {
  createArtworkTexture,
  createGrassTexture,
  createMarbleFloorTexture,
  createPersianRugTexture,
  createPlasterBumpTexture,
  createTerrazzoFloorTexture,
  createTileTexture,
  createWaterTexture,
  createWoodFloorTexture,
} from './textures';
import type { FloorStyle, WallTone } from './types';

export interface VillaMaterialLibrary {
  floorMain: THREE.MeshStandardMaterial;
  wallMain: THREE.MeshStandardMaterial;
  wallAccent: THREE.MeshStandardMaterial;
  oakWood: THREE.MeshStandardMaterial;
  darkWalnut: THREE.MeshStandardMaterial;
  brassMetal: THREE.MeshPhysicalMaterial;
  chromeMetal: THREE.MeshPhysicalMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  glassClear: THREE.MeshPhysicalMaterial;
  glassFrosted: THREE.MeshPhysicalMaterial;
  sofaFabricWarm: THREE.MeshStandardMaterial;
  sofaFabricTeal: THREE.MeshStandardMaterial;
  bedLinen: THREE.MeshStandardMaterial;
  bedThrow: THREE.MeshStandardMaterial;
  kitchenTile: THREE.MeshStandardMaterial;
  bathTile: THREE.MeshStandardMaterial;
  counterMarble: THREE.MeshStandardMaterial;
  ceramicWhite: THREE.MeshStandardMaterial;
  rugCrimson: THREE.MeshStandardMaterial;
  rugTeal: THREE.MeshStandardMaterial;
  rugSand: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  foliageOlive: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  grassGround: THREE.MeshStandardMaterial;
  poolWater: THREE.MeshPhysicalMaterial;
  patioStone: THREE.MeshStandardMaterial;
  roofConcrete: THREE.MeshStandardMaterial;
  artworkMaterials: THREE.MeshStandardMaterial[];
  setFloorStyle: (style: FloorStyle) => void;
  setWallTone: (tone: WallTone) => void;
  dispose: () => void;
}

export function createVillaMaterials(
  anisotropy: number,
  isSoftwareGl: boolean
): VillaMaterialLibrary {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const oakTex = track(createWoodFloorTexture(anisotropy));
  const marbleTex = track(createMarbleFloorTexture(anisotropy));
  const terrazzoTex = track(createTerrazzoFloorTexture(anisotropy));
  const plasterBump = track(createPlasterBumpTexture(anisotropy));
  const kitchenTileTex = track(createTileTexture(anisotropy, '#f3efe7', '#c8c0b4', 6, 6, 4, 3));
  const bathTileTex = track(createTileTexture(anisotropy, '#d8e0e5', '#9aa8b2', 4, 4, 3, 3));
  const patioTileTex = track(createTileTexture(anisotropy, '#cfc7ba', '#9c9386', 4, 4, 8, 8));
  const rugCrimsonTex = track(createPersianRugTexture(anisotropy, 'crimson'));
  const rugTealTex = track(createPersianRugTexture(anisotropy, 'teal'));
  const rugSandTex = track(createPersianRugTexture(anisotropy, 'sand'));
  const grassTex = track(createGrassTexture(anisotropy));
  const waterTex = track(createWaterTexture(anisotropy));

  const floorMain = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: oakTex,
      roughness: 0.42,
      metalness: 0.04,
    })
  );

  const wallMain = track(
    new THREE.MeshStandardMaterial({
      color: 0xf0ebe1,
      bumpMap: plasterBump,
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  const wallAccent = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9cfc0,
      bumpMap: plasterBump,
      bumpScale: 0.015,
      roughness: 0.82,
      metalness: 0.0,
    })
  );

  const oakWood = track(
    new THREE.MeshStandardMaterial({
      color: 0xb07c49,
      roughness: 0.48,
      metalness: 0.03,
    })
  );

  const darkWalnut = track(
    new THREE.MeshStandardMaterial({
      color: 0x4d3321,
      roughness: 0.44,
      metalness: 0.05,
    })
  );

  const brassMetal = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd7a84f,
      metalness: 0.9,
      roughness: 0.22,
      clearcoat: 0.3,
    })
  );

  const chromeMetal = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6ebf0,
      metalness: 0.95,
      roughness: 0.14,
      clearcoat: 0.4,
    })
  );

  const darkSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0x242830,
      metalness: 0.78,
      roughness: 0.36,
    })
  );

  const glassClear = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcf2f9,
      metalness: 0.05,
      roughness: 0.06,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.28,
      ior: 1.5,
      depthWrite: false,
    })
  );

  const glassFrosted = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe3edf2,
      metalness: 0.02,
      roughness: 0.42,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );

  const sofaFabricWarm = track(
    new THREE.MeshStandardMaterial({
      color: 0xdccbb8,
      roughness: 0.88,
      metalness: 0.0,
    })
  );

  const sofaFabricTeal = track(
    new THREE.MeshStandardMaterial({
      color: 0x2c5c63,
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  const bedLinen = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4f0e8,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const bedThrow = track(
    new THREE.MeshStandardMaterial({
      color: 0x8b4a39,
      roughness: 0.85,
      metalness: 0.0,
    })
  );

  const kitchenTile = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: kitchenTileTex,
      roughness: 0.32,
      metalness: 0.05,
    })
  );

  const bathTile = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bathTileTex,
      roughness: 0.28,
      metalness: 0.06,
    })
  );

  const counterMarble = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: marbleTex,
      roughness: 0.22,
      metalness: 0.05,
    })
  );

  const ceramicWhite = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8f8f6,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.7,
    })
  );

  const rugCrimson = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rugCrimsonTex,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const rugTeal = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rugTealTex,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const rugSand = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rugSandTex,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const terracotta = track(
    new THREE.MeshStandardMaterial({
      color: 0xb66041,
      roughness: 0.78,
      metalness: 0.0,
    })
  );

  const foliageOlive = track(
    new THREE.MeshStandardMaterial({
      color: 0x557a46,
      roughness: 0.74,
      metalness: 0.0,
    })
  );

  const foliageDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x355832,
      roughness: 0.76,
      metalness: 0.0,
    })
  );

  const grassGround = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: grassTex,
      roughness: 0.94,
      metalness: 0.0,
    })
  );

  const poolWater = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x2ec4e6,
      map: waterTex,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.82,
      clearcoat: 0.9,
    })
  );

  const patioStone = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: patioTileTex,
      roughness: 0.72,
      metalness: 0.02,
    })
  );

  const roofConcrete = track(
    new THREE.MeshStandardMaterial({
      color: 0xd8d3c8,
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  const artworkMaterials = ([0, 1, 2] as const).map((variant) =>
    track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: track(createArtworkTexture(anisotropy, variant)),
        roughness: 0.45,
        metalness: 0.02,
      })
    )
  );

  const setFloorStyle = (style: FloorStyle) => {
    if (style === 'oak') {
      floorMain.map = oakTex;
      floorMain.roughness = 0.42;
    } else if (style === 'marble') {
      floorMain.map = marbleTex;
      floorMain.roughness = 0.2;
    } else {
      floorMain.map = terrazzoTex;
      floorMain.roughness = 0.34;
    }
    floorMain.needsUpdate = true;
  };

  const setWallTone = (tone: WallTone) => {
    if (tone === 'limestone') {
      wallMain.color.setHex(0xf0ebe1);
      wallAccent.color.setHex(0xd9cfc0);
    } else if (tone === 'sage') {
      wallMain.color.setHex(0xe2e8df);
      wallAccent.color.setHex(0x8a9c87);
    } else {
      wallMain.color.setHex(0xd7dbe0);
      wallAccent.color.setHex(0x3b4452);
    }
  };

  return {
    floorMain,
    wallMain,
    wallAccent,
    oakWood,
    darkWalnut,
    brassMetal,
    chromeMetal,
    darkSteel,
    glassClear,
    glassFrosted,
    sofaFabricWarm,
    sofaFabricTeal,
    bedLinen,
    bedThrow,
    kitchenTile,
    bathTile,
    counterMarble,
    ceramicWhite,
    rugCrimson,
    rugTeal,
    rugSand,
    terracotta,
    foliageOlive,
    foliageDark,
    grassGround,
    poolWater,
    patioStone,
    roofConcrete,
    artworkMaterials,
    setFloorStyle,
    setWallTone,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
