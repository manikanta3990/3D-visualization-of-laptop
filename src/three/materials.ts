import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import { FINISH_OPTIONS, type FinishId } from './types';

export interface MaterialLibrary {
  chassis: THREE.MeshPhysicalMaterial;
  chassisAccent: THREE.MeshPhysicalMaterial;
  hingeMetal: THREE.MeshStandardMaterial;
  trackpadGlass: THREE.MeshPhysicalMaterial;
  keycap: THREE.MeshStandardMaterial;
  keycapWell: THREE.MeshStandardMaterial;
  bezel: THREE.MeshStandardMaterial;
  oledPanel: THREE.MeshStandardMaterial;
  displayGlass: THREE.MeshPhysicalMaterial;
  speakerGrille: THREE.MeshStandardMaterial;
  pcb: THREE.MeshStandardMaterial;
  siliconDie: THREE.MeshPhysicalMaterial;
  copper: THREE.MeshPhysicalMaterial;
  heatsinkFin: THREE.MeshStandardMaterial;
  fanBlade: THREE.MeshStandardMaterial;
  battery: THREE.MeshStandardMaterial;
  kapton: THREE.MeshStandardMaterial;
  speakerHousing: THREE.MeshStandardMaterial;
  rubberFoot: THREE.MeshStandardMaterial;
  fastenerSteel: THREE.MeshStandardMaterial;
  emblemWhite: THREE.MeshStandardMaterial;
  chromePort: THREE.MeshStandardMaterial;
  setFinish: (finishId: FinishId) => void;
  setXrayShell: (enabled: boolean) => void;
  dispose: () => void;
}

export function createMaterialLibrary(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): MaterialLibrary {
  const initialFinish = FINISH_OPTIONS[0];

  const chassis = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialFinish.chassisHex),
    metalness: 0.78,
    roughness: 0.34,
    roughnessMap: textures.aluminumRoughnessMap,
    clearcoat: 0.14,
    clearcoatRoughness: 0.4,
  });

  const chassisAccent = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialFinish.accentHex),
    metalness: 0.72,
    roughness: 0.28,
    roughnessMap: textures.aluminumRoughnessMap,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
  });

  const hingeMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialFinish.hingeHex),
    metalness: 0.88,
    roughness: 0.26,
  });

  const trackpadGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialFinish.accentHex),
    metalness: 0.12,
    roughness: 0.18,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
  });

  const keycap = new THREE.MeshStandardMaterial({
    color: 0x1e222b,
    metalness: 0.05,
    roughness: 0.68,
  });

  const keycapWell = new THREE.MeshStandardMaterial({
    color: 0x10131a,
    metalness: 0.1,
    roughness: 0.78,
  });

  const bezel = new THREE.MeshStandardMaterial({
    color: 0x0d1016,
    metalness: 0.1,
    roughness: 0.42,
  });

  const oledPanel = new THREE.MeshStandardMaterial({
    map: textures.screenMap,
    emissiveMap: textures.screenMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.05,
  });

  const displayGlass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.9,
    transparent: true,
    opacity: isSoftwareGl ? 0.18 : 1.0,
    ior: 1.52,
    thickness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
  });

  const speakerGrille = new THREE.MeshStandardMaterial({
    map: textures.speakerGrilleAlphaMap,
    metalness: 0.65,
    roughness: 0.4,
  });

  const pcb = new THREE.MeshStandardMaterial({
    map: textures.pcbMap,
    roughnessMap: textures.pcbRoughnessMap,
    roughness: 0.62,
    metalness: 0.18,
  });

  const siliconDie = new THREE.MeshPhysicalMaterial({
    color: 0x1f2937,
    metalness: 0.92,
    roughness: 0.1,
    iridescence: 0.85,
    iridescenceIOR: 1.4,
    clearcoat: 1.0,
  });

  const copper = new THREE.MeshPhysicalMaterial({
    color: 0xd97745,
    metalness: 0.95,
    roughness: 0.22,
    anisotropy: 0.65,
  });

  const heatsinkFin = new THREE.MeshStandardMaterial({
    color: 0xb8c0cc,
    metalness: 0.88,
    roughness: 0.28,
  });

  const fanBlade = new THREE.MeshStandardMaterial({
    color: 0x262b36,
    metalness: 0.15,
    roughness: 0.52,
  });

  const battery = new THREE.MeshStandardMaterial({
    map: textures.batteryLabelMap,
    metalness: 0.22,
    roughness: 0.48,
  });

  const kapton = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.1,
    roughness: 0.3,
    transparent: true,
    opacity: 0.88,
  });

  const speakerHousing = new THREE.MeshStandardMaterial({
    color: 0x1b2029,
    metalness: 0.12,
    roughness: 0.64,
  });

  const rubberFoot = new THREE.MeshStandardMaterial({
    color: 0x16181f,
    metalness: 0.0,
    roughness: 0.92,
  });

  const fastenerSteel = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.92,
    roughness: 0.22,
  });

  const emblemWhite = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.85,
    roughness: 0.15,
  });

  const chromePort = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.95,
    roughness: 0.18,
  });

  const allMaterials: THREE.Material[] = [
    chassis,
    chassisAccent,
    hingeMetal,
    trackpadGlass,
    keycap,
    keycapWell,
    bezel,
    oledPanel,
    displayGlass,
    speakerGrille,
    pcb,
    siliconDie,
    copper,
    heatsinkFin,
    fanBlade,
    battery,
    kapton,
    speakerHousing,
    rubberFoot,
    fastenerSteel,
    emblemWhite,
    chromePort,
  ];

  const setFinish = (finishId: FinishId) => {
    const opt = FINISH_OPTIONS.find((f) => f.id === finishId) ?? FINISH_OPTIONS[0];
    chassis.color.set(opt.chassisHex);
    chassisAccent.color.set(opt.accentHex);
    trackpadGlass.color.set(opt.accentHex);
    hingeMetal.color.set(opt.hingeHex);
  };

  const setXrayShell = (enabled: boolean) => {
    [chassis, chassisAccent].forEach((mat) => {
      mat.transparent = enabled;
      mat.opacity = enabled ? 0.28 : 1.0;
      mat.depthWrite = !enabled;
      mat.needsUpdate = true;
    });
  };

  return {
    chassis,
    chassisAccent,
    hingeMetal,
    trackpadGlass,
    keycap,
    keycapWell,
    bezel,
    oledPanel,
    displayGlass,
    speakerGrille,
    pcb,
    siliconDie,
    copper,
    heatsinkFin,
    fanBlade,
    battery,
    kapton,
    speakerHousing,
    rubberFoot,
    fastenerSteel,
    emblemWhite,
    chromePort,
    setFinish,
    setXrayShell,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
