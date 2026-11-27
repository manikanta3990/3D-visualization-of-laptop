import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import type { SubsystemId } from './types';

export interface ExplodableLayer {
  id: SubsystemId;
  group: THREE.Group;
  basePos: THREE.Vector3;
  explodeDelta: THREE.Vector3;
}

export interface BuiltLaptopModel {
  root: THREE.Group;
  lidAnchor: THREE.Group;
  layers: Record<SubsystemId, ExplodableLayer>;
  fanImpellers: THREE.Object3D[];
  guideLines: THREE.LineSegments;
  updateExplode: (amount: number, lidOpenAngleRad: number) => void;
  dispose: () => void;
}

const W = 3.12;
const D = 2.18;
const LID_H = 2.02;

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function tagSubsystem(obj: THREE.Object3D, id: SubsystemId) {
  obj.userData.subsystemId = id;
  obj.traverse((child) => {
    child.userData.subsystemId = id;
    child.layers.enable(1);
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function buildLaptopModel(materials: MaterialLibrary): BuiltLaptopModel {
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const root = new THREE.Group();
  root.name = 'MotoBook60Root';

  const lidAnchor = new THREE.Group();
  lidAnchor.name = 'LidAnchor';
  // Positioned at rear hinge axis when assembled
  const hingeBasePos = new THREE.Vector3(0, 0.142, -D / 2 + 0.08);
  lidAnchor.position.copy(hingeBasePos);
  root.add(lidAnchor);

  // =========================================================
  // 01. OLED DISPLAY PANEL & COVER GLASS (inside lidAnchor)
  // =========================================================
  const displayPanelGroup = new THREE.Group();
  const panelShape = createRoundedRectShape(W - 0.06, LID_H - 0.06, 0.06);
  const panelBackGeo = trackGeo(
    new THREE.ExtrudeGeometry(panelShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    })
  );
  panelBackGeo.translate(0, LID_H / 2, -0.006);
  const panelBezelMesh = new THREE.Mesh(panelBackGeo, materials.bezel);
  displayPanelGroup.add(panelBezelMesh);

  // Top-center subtle webcam notch bump matching Moto Book 60 photo
  const notchShape = createRoundedRectShape(0.56, 0.045, 0.012);
  const notchGeo = trackGeo(
    new THREE.ExtrudeGeometry(notchShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    })
  );
  notchGeo.translate(0, LID_H - 0.01, -0.009);
  displayPanelGroup.add(new THREE.Mesh(notchGeo, materials.bezel));

  // Webcam lens + IR sensors in bezel top center
  const camLensGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 16));
  camLensGeo.rotateX(Math.PI / 2);
  const camLens = new THREE.Mesh(camLensGeo, materials.siliconDie);
  camLens.position.set(0, LID_H - 0.036, 0.011);
  displayPanelGroup.add(camLens);

  // Active 16:10 OLED emissive surface
  const screenW = W - 0.16;
  const screenH = LID_H - 0.18;
  const screenGeo = trackGeo(new THREE.PlaneGeometry(screenW, screenH));
  const screenMesh = new THREE.Mesh(screenGeo, materials.oledPanel);
  screenMesh.position.set(0, LID_H / 2 - 0.005, 0.01);
  displayPanelGroup.add(screenMesh);

  // Laminated optical cover glass (outer layer)
  const glassGeo = trackGeo(new THREE.PlaneGeometry(W - 0.08, LID_H - 0.08));
  const glassMesh = new THREE.Mesh(glassGeo, materials.displayGlass);
  glassMesh.position.set(0, LID_H / 2, 0.014);
  glassMesh.renderOrder = 4;
  displayPanelGroup.add(glassMesh);

  // Inner magnesium-alloy display midframe backing plate
  const midframeGeo = trackGeo(new THREE.BoxGeometry(W - 0.24, LID_H - 0.24, 0.006));
  const midframeMesh = new THREE.Mesh(midframeGeo, materials.heatsinkFin);
  midframeMesh.position.set(0, LID_H / 2, -0.014);
  displayPanelGroup.add(midframeMesh);

  tagSubsystem(displayPanelGroup, 'display_panel');
  lidAnchor.add(displayPanelGroup);

  // =========================================================
  // 02. CNC ALUMINUM REAR LID (A-COVER) (inside lidAnchor)
  // =========================================================
  const displayLidGroup = new THREE.Group();
  const lidShape = createRoundedRectShape(W, LID_H, 0.075);
  const lidGeo = trackGeo(
    new THREE.ExtrudeGeometry(lidShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3,
    })
  );
  lidGeo.translate(0, LID_H / 2, -0.042);
  const lidMesh = new THREE.Mesh(lidGeo, materials.chassis);
  displayLidGroup.add(lidMesh);

  // Subtle recessed Motorola circular emblem on back of lid
  const emblemRingGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.006, 32));
  emblemRingGeo.rotateX(Math.PI / 2);
  const emblemRing = new THREE.Mesh(emblemRingGeo, materials.chassisAccent);
  emblemRing.position.set(0, LID_H * 0.56, -0.048);
  displayLidGroup.add(emblemRing);

  const emblemInnerGeo = trackGeo(new THREE.TorusGeometry(0.125, 0.008, 12, 32));
  const emblemInner = new THREE.Mesh(emblemInnerGeo, materials.emblemWhite);
  emblemInner.position.set(0, LID_H * 0.56, -0.052);
  displayLidGroup.add(emblemInner);

  // Stylized batwing emblem silhouette on back lid
  const batShape = new THREE.Shape();
  batShape.moveTo(-0.072, -0.045);
  batShape.lineTo(-0.032, 0.065);
  batShape.lineTo(0, -0.005);
  batShape.lineTo(0.032, 0.065);
  batShape.lineTo(0.072, -0.045);
  batShape.lineTo(0.03, -0.02);
  batShape.lineTo(0, -0.045);
  batShape.lineTo(-0.03, -0.02);
  batShape.closePath();
  const batGeo = trackGeo(new THREE.ExtrudeGeometry(batShape, { depth: 0.005, bevelEnabled: false }));
  const batMesh = new THREE.Mesh(batGeo, materials.emblemWhite);
  batMesh.rotation.y = Math.PI;
  batMesh.position.set(0, LID_H * 0.56, -0.052);
  displayLidGroup.add(batMesh);

  tagSubsystem(displayLidGroup, 'display_lid');
  lidAnchor.add(displayLidGroup);

  // =========================================================
  // 03. KEYBOARD & HAPTIC C-DECK
  // =========================================================
  const topDeckGroup = new THREE.Group();
  const deckShape = createRoundedRectShape(W, D, 0.08);
  // Cut out keyboard well and trackpad well via holes? Simpler & cleaner: beveled outer deck + dark recessed well
  const deckGeo = trackGeo(
    new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3,
    })
  );
  deckGeo.rotateX(Math.PI / 2);
  deckGeo.translate(0, 0.142, 0);
  topDeckGroup.add(new THREE.Mesh(deckGeo, materials.chassis));

  // Recessed dark keyboard tray well
  const kbWellGeo = trackGeo(new THREE.BoxGeometry(2.14, 0.012, 0.88));
  const kbWell = new THREE.Mesh(kbWellGeo, materials.keycapWell);
  kbWell.position.set(0, 0.143, -0.26);
  topDeckGroup.add(kbWell);

  // 78 sculpted chiclet keycaps using InstancedMesh
  const keycapGeo = trackGeo(new THREE.BoxGeometry(1, 0.014, 1));
  const keyRows = [
    { z: -0.63, count: 14, h: 0.088, widths: Array(14).fill(0.132) }, // Fn row
    { z: -0.50, count: 14, h: 0.118, widths: [...Array(13).fill(0.132), 0.21] }, // Number row
    { z: -0.365, count: 14, h: 0.118, widths: [0.19, ...Array(12).fill(0.132), 0.15] }, // QWERTY
    { z: -0.23, count: 13, h: 0.118, widths: [0.22, ...Array(11).fill(0.132), 0.26] }, // ASDF
    { z: -0.095, count: 12, h: 0.118, widths: [0.29, ...Array(10).fill(0.132), 0.32] }, // ZXCV
    { z: 0.04, count: 8, h: 0.122, widths: [0.16, 0.14, 0.14, 0.72, 0.14, 0.14, 0.14, 0.16] }, // Space row
  ];

  const totalKeys = keyRows.reduce((sum, r) => sum + r.widths.length, 0);
  const keyInstanced = new THREE.InstancedMesh(keycapGeo, materials.keycap, totalKeys);
  const dummy = new THREE.Object3D();
  let keyIdx = 0;
  for (const row of keyRows) {
    const gap = 0.016;
    const totalRowW = row.widths.reduce((a, b) => a + b, 0) + gap * (row.widths.length - 1);
    let cursorX = -totalRowW / 2;
    for (const kw of row.widths) {
      const cx = cursorX + kw / 2;
      dummy.position.set(cx, 0.152, row.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(kw, 1, row.h);
      dummy.updateMatrix();
      keyInstanced.setMatrixAt(keyIdx++, dummy.matrix);
      cursorX += kw + gap;
    }
  }
  keyInstanced.instanceMatrix.needsUpdate = true;
  keyInstanced.computeBoundingSphere();
  topDeckGroup.add(keyInstanced);

  // Dual perforated speaker grilles flanking keyboard (exact match to photo)
  const grilleGeo = trackGeo(new THREE.PlaneGeometry(0.24, 0.84));
  grilleGeo.rotateX(-Math.PI / 2);
  const leftGrille = new THREE.Mesh(grilleGeo, materials.speakerGrille);
  leftGrille.position.set(-1.28, 0.152, -0.26);
  topDeckGroup.add(leftGrille);

  const rightGrille = new THREE.Mesh(grilleGeo, materials.speakerGrille);
  rightGrille.position.set(1.28, 0.152, -0.26);
  topDeckGroup.add(rightGrille);

  // Precision Glass Trackpad centered in palm rest
  const tpShape = createRoundedRectShape(1.04, 0.64, 0.025);
  const tpGeo = trackGeo(
    new THREE.ExtrudeGeometry(tpShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    })
  );
  tpGeo.rotateX(Math.PI / 2);
  tpGeo.translate(0, 0.151, 0.56);
  topDeckGroup.add(new THREE.Mesh(tpGeo, materials.trackpadGlass));

  tagSubsystem(topDeckGroup, 'top_deck');
  root.add(topDeckGroup);

  // =========================================================
  // 04. DUAL-FAN HEATPIPE THERMAL ARRAY
  // =========================================================
  const thermalGroup = new THREE.Group();
  const fanImpellers: THREE.Object3D[] = [];

  // CNC copper SoC cold plate
  const coldPlateGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.022, 0.38));
  const coldPlate = new THREE.Mesh(coldPlateGeo, materials.copper);
  coldPlate.position.set(-0.08, 0.108, -0.42);
  thermalGroup.add(coldPlate);

  // Secondary VRM copper bridge
  const vrmPlateGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.016, 0.18));
  const vrmPlate = new THREE.Mesh(vrmPlateGeo, materials.copper);
  vrmPlate.position.set(0.32, 0.105, -0.44);
  thermalGroup.add(vrmPlate);

  // Twin curved sintered copper heatpipes using TubeGeometry
  const pipeCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.92, 0.11, -0.78),
    new THREE.Vector3(-0.52, 0.115, -0.58),
    new THREE.Vector3(-0.08, 0.118, -0.44),
    new THREE.Vector3(0.45, 0.115, -0.55),
    new THREE.Vector3(0.92, 0.11, -0.78),
  ]);
  const pipeGeo1 = trackGeo(new THREE.TubeGeometry(pipeCurve1, 40, 0.022, 12, false));
  thermalGroup.add(new THREE.Mesh(pipeGeo1, materials.copper));

  const pipeCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.84, 0.11, -0.84),
    new THREE.Vector3(-0.42, 0.116, -0.48),
    new THREE.Vector3(-0.04, 0.118, -0.36),
    new THREE.Vector3(0.52, 0.115, -0.46),
    new THREE.Vector3(0.84, 0.11, -0.84),
  ]);
  const pipeGeo2 = trackGeo(new THREE.TubeGeometry(pipeCurve2, 40, 0.019, 12, false));
  thermalGroup.add(new THREE.Mesh(pipeGeo2, materials.copper));

  // Dual blower fans (Left & Right) + skived fin stacks
  const blowerPositions = [-0.76, 0.76];
  const finGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.036, 0.12));
  const bladeGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.018, 0.026));

  blowerPositions.forEach((bx) => {
    const fanAssembly = new THREE.Group();
    fanAssembly.position.set(bx, 0.095, -0.66);

    // Circular blower housing shroud
    const shroudGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.036, 28, 1, false));
    const shroud = new THREE.Mesh(shroudGeo, materials.speakerHousing);
    fanAssembly.add(shroud);

    // Top brushed ring trim
    const ringGeo = trackGeo(new THREE.RingGeometry(0.18, 0.26, 28));
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, materials.heatsinkFin);
    ring.position.y = 0.019;
    fanAssembly.add(ring);

    // Rotating impeller hub + 16 radial blades via InstancedMesh
    const impellerGroup = new THREE.Group();
    impellerGroup.position.y = 0.006;
    const hubGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.022, 20));
    impellerGroup.add(new THREE.Mesh(hubGeo, materials.chromePort));

    const bladeCount = 18;
    const bladesMesh = new THREE.InstancedMesh(bladeGeo, materials.fanBlade, bladeCount);
    for (let i = 0; i < bladeCount; i++) {
      const ang = (i / bladeCount) * Math.PI * 2;
      dummy.position.set(Math.cos(ang) * 0.145, 0, Math.sin(ang) * 0.145);
      dummy.rotation.set(0, -ang + 0.35, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bladesMesh.setMatrixAt(i, dummy.matrix);
    }
    bladesMesh.instanceMatrix.needsUpdate = true;
    bladesMesh.computeBoundingSphere();
    impellerGroup.add(bladesMesh);

    fanImpellers.push(impellerGroup);
    fanAssembly.add(impellerGroup);

    // Skived aluminum exhaust fin array along rear vent
    const finCount = 18;
    const finsMesh = new THREE.InstancedMesh(finGeo, materials.heatsinkFin, finCount);
    for (let f = 0; f < finCount; f++) {
      dummy.position.set(-0.22 + f * 0.026, 0, -0.24);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      finsMesh.setMatrixAt(f, dummy.matrix);
    }
    finsMesh.instanceMatrix.needsUpdate = true;
    finsMesh.computeBoundingSphere();
    fanAssembly.add(finsMesh);

    thermalGroup.add(fanAssembly);
  });

  tagSubsystem(thermalGroup, 'thermal_system');
  root.add(thermalGroup);

  // =========================================================
  // 05. INTEL CORE LOGIC BOARD (PCB)
  // =========================================================
  const moboGroup = new THREE.Group();
  const pcbShape = createRoundedRectShape(2.42, 0.92, 0.04);
  const pcbGeo = trackGeo(
    new THREE.ExtrudeGeometry(pcbShape, {
      depth: 0.016,
      bevelEnabled: false,
    })
  );
  pcbGeo.rotateX(Math.PI / 2);
  pcbGeo.translate(0, 0.072, -0.48);
  moboGroup.add(new THREE.Mesh(pcbGeo, materials.pcb));

  // Intel Core Ultra Silicon Package + Substrate
  const cpuSubstrateGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.01, 0.32));
  const cpuSubstrate = new THREE.Mesh(cpuSubstrateGeo, materials.pcb);
  cpuSubstrate.position.set(-0.08, 0.079, -0.42);
  moboGroup.add(cpuSubstrate);

  const cpuDieGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.008, 0.18));
  const cpuDie = new THREE.Mesh(cpuDieGeo, materials.siliconDie);
  cpuDie.position.set(-0.08, 0.086, -0.42);
  moboGroup.add(cpuDie);

  // Dual LPDDR5X DRAM packages
  const ramGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.01, 0.16));
  [-0.44, -0.44].forEach((_, idx) => {
    const ram = new THREE.Mesh(ramGeo, materials.bezel);
    ram.position.set(-0.42, 0.079, -0.32 - idx * 0.20);
    moboGroup.add(ram);
  });

  // M.2 2280 NVMe SSD module + gold connector
  const ssdGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.014, 0.21));
  const ssd = new THREE.Mesh(ssdGeo, materials.bezel);
  ssd.position.set(0.62, 0.081, -0.34);
  moboGroup.add(ssd);

  const ssdLabelGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.002, 0.16));
  const ssdLabel = new THREE.Mesh(ssdLabelGeo, materials.copper);
  ssdLabel.position.set(0.62, 0.089, -0.34);
  moboGroup.add(ssdLabel);

  // Wi-Fi 7 M.2 2230 module + antenna RF shield
  const wifiGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.012, 0.26));
  const wifi = new THREE.Mesh(wifiGeo, materials.heatsinkFin);
  wifi.position.set(0.95, 0.08, -0.62);
  moboGroup.add(wifi);

  // VRM Inductors (Chokes) row
  const chokeGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.016, 0.06));
  for (let c = 0; c < 6; c++) {
    const choke = new THREE.Mesh(chokeGeo, materials.fanBlade);
    choke.position.set(0.18 + c * 0.075, 0.082, -0.58);
    moboGroup.add(choke);
  }

  // Side I/O Port Housings (USB-C Thunderbolt 4 & HDMI on Left, USB-A/Audio on Right)
  const usbcGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.028, 0.095));
  [-0.38, -0.54].forEach((pz) => {
    const port = new THREE.Mesh(usbcGeo, materials.chromePort);
    port.position.set(-1.26, 0.078, pz);
    moboGroup.add(port);
  });
  const hdmiGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.032, 0.145));
  const hdmi = new THREE.Mesh(hdmiGeo, materials.chromePort);
  hdmi.position.set(-1.26, 0.078, -0.72);
  moboGroup.add(hdmi);

  const usbaGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.034, 0.14));
  const usba = new THREE.Mesh(usbaGeo, materials.chromePort);
  usba.position.set(1.26, 0.078, -0.45);
  moboGroup.add(usba);

  tagSubsystem(moboGroup, 'motherboard');
  root.add(moboGroup);

  // =========================================================
  // 06. 60Wh LI-POLYMER BATTERY PACK (Front Cavity)
  // =========================================================
  const batteryGroup = new THREE.Group();
  const batteryShape = createRoundedRectShape(2.04, 0.82, 0.03);
  const batBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(batteryShape, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
  );
  batBodyGeo.rotateX(Math.PI / 2);
  batBodyGeo.translate(0, 0.084, 0.48);
  batteryGroup.add(new THREE.Mesh(batBodyGeo, materials.battery));

  // BMS protective strip + Kapton tape accent
  const bmsGeo = trackGeo(new THREE.BoxGeometry(1.96, 0.012, 0.065));
  const bmsMesh = new THREE.Mesh(bmsGeo, materials.kapton);
  bmsMesh.position.set(0, 0.088, 0.09);
  batteryGroup.add(bmsMesh);

  tagSubsystem(batteryGroup, 'battery_pack');
  root.add(batteryGroup);

  // =========================================================
  // 07. DOLBY ATMOS STEREO SPEAKERS (Left & Right Front Flanks)
  // =========================================================
  const speakersGroup = new THREE.Group();
  [-1.26, 1.26].forEach((sx) => {
    const spkBodyGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.048, 0.86));
    const spkBody = new THREE.Mesh(spkBodyGeo, materials.speakerHousing);
    spkBody.position.set(sx, 0.064, 0.44);
    speakersGroup.add(spkBody);

    // Copper driver cone ring
    const coneGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.07, 0.012, 24));
    const cone = new THREE.Mesh(coneGeo, materials.copper);
    cone.position.set(sx, 0.09, 0.36);
    speakersGroup.add(cone);

    const domeGeo = trackGeo(new THREE.SphereGeometry(0.038, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2));
    const dome = new THREE.Mesh(domeGeo, materials.bezel);
    dome.position.set(sx, 0.094, 0.36);
    speakersGroup.add(dome);
  });

  tagSubsystem(speakersGroup, 'speakers');
  root.add(speakersGroup);

  // =========================================================
  // 08. ZERO-GAP TORQUE HINGE & eDP HARNESS
  // =========================================================
  const hingeGroup = new THREE.Group();
  const mainBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.08, 24));
  mainBarrelGeo.rotateZ(Math.PI / 2);
  const mainBarrel = new THREE.Mesh(mainBarrelGeo, materials.hingeMetal);
  mainBarrel.position.set(0, 0.132, -D / 2 + 0.08);
  hingeGroup.add(mainBarrel);

  // Left & Right cam clutch brackets
  [-0.86, 0.86].forEach((hx) => {
    const camGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.045, 0.11));
    const cam = new THREE.Mesh(camGeo, materials.fastenerSteel);
    cam.position.set(hx, 0.125, -D / 2 + 0.11);
    hingeGroup.add(cam);
  });

  // Flat shielded eDP ribbon cable
  const ribbonGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.004, 0.18));
  const ribbon = new THREE.Mesh(ribbonGeo, materials.kapton);
  ribbon.position.set(-0.22, 0.115, -D / 2 + 0.16);
  hingeGroup.add(ribbon);

  tagSubsystem(hingeGroup, 'hinge_assembly');
  root.add(hingeGroup);

  // =========================================================
  // 09. PRECISION UNIBODY BOTTOM CHASSIS (D-COVER)
  // =========================================================
  const bottomChassisGroup = new THREE.Group();
  const botShape = createRoundedRectShape(W, D, 0.08);
  const botGeo = trackGeo(
    new THREE.ExtrudeGeometry(botShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
    })
  );
  botGeo.rotateX(Math.PI / 2);
  botGeo.translate(0, 0.036, 0);
  bottomChassisGroup.add(new THREE.Mesh(botGeo, materials.chassis));

  // Side chassis wall rails creating recessed internal cavity
  const rearWallGeo = trackGeo(new THREE.BoxGeometry(W - 0.16, 0.068, 0.045));
  const rearWall = new THREE.Mesh(rearWallGeo, materials.chassisAccent);
  rearWall.position.set(0, 0.068, -D / 2 + 0.04);
  bottomChassisGroup.add(rearWall);

  const frontLipGeo = trackGeo(new THREE.BoxGeometry(W - 0.24, 0.042, 0.035));
  const frontLip = new THREE.Mesh(frontLipGeo, materials.chassisAccent);
  frontLip.position.set(0, 0.056, D / 2 - 0.035);
  bottomChassisGroup.add(frontLip);

  // Recessed bottom intake vent grille
  const ventGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.008, 0.28));
  const vent = new THREE.Mesh(ventGeo, materials.keycapWell);
  vent.position.set(0, 0.006, -0.58);
  bottomChassisGroup.add(vent);

  // 4 Elastomer anti-slip feet touching y = 0
  const footGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 0.012, 20));
  const footCoords: [number, number][] = [
    [-1.25, -0.85],
    [1.25, -0.85],
    [-1.25, 0.85],
    [1.25, 0.85],
  ];
  footCoords.forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, materials.rubberFoot);
    foot.position.set(fx, 0.006, fz);
    bottomChassisGroup.add(foot);
  });

  tagSubsystem(bottomChassisGroup, 'bottom_chassis');
  root.add(bottomChassisGroup);

  // =========================================================
  // 10. T5 TORX PERIMETER FASTENERS (InstancedMesh)
  // =========================================================
  const fastenersGroup = new THREE.Group();
  const screwPositions: [number, number][] = [
    [-1.42, -0.96],
    [-0.48, -0.96],
    [0.48, -0.96],
    [1.42, -0.96],
    [-1.44, 0.0],
    [1.44, 0.0],
    [-1.42, 0.96],
    [-0.48, 0.96],
    [0.48, 0.96],
    [1.42, 0.96],
  ];
  const screwGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.01, 0.042, 12));
  const screwInstanced = new THREE.InstancedMesh(
    screwGeo,
    materials.fastenerSteel,
    screwPositions.length
  );
  screwPositions.forEach(([sx, sz], i) => {
    dummy.position.set(sx, 0.012, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    screwInstanced.setMatrixAt(i, dummy.matrix);
  });
  screwInstanced.instanceMatrix.needsUpdate = true;
  screwInstanced.computeBoundingSphere();
  fastenersGroup.add(screwInstanced);

  tagSubsystem(fastenersGroup, 'fasteners');
  root.add(fastenersGroup);

  // =========================================================
  // EXPLOSION LEADER GUIDE LINES (corner alignment axes)
  // =========================================================
  const guideCorners: [number, number][] = [
    [-1.44, -0.96],
    [1.44, -0.96],
    [-1.44, 0.96],
    [1.44, 0.96],
  ];
  const guidePositions = new Float32Array(guideCorners.length * 6);
  const guideGeo = trackGeo(new THREE.BufferGeometry());
  guideGeo.setAttribute('position', new THREE.BufferAttribute(guidePositions, 3));
  const guideMat = new THREE.LineBasicMaterial({
    color: 0x8194e8,
    transparent: true,
    opacity: 0.0,
  });
  const guideLines = new THREE.LineSegments(guideGeo, guideMat);
  root.add(guideLines);

  // =========================================================
  // LAYER REGISTRY & EXPLODE KINEMATICS
  // =========================================================
  const layers: Record<SubsystemId, ExplodableLayer> = {
    display_panel: {
      id: 'display_panel',
      group: displayPanelGroup,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(0, 0, 0.46),
    },
    display_lid: {
      id: 'display_lid',
      group: displayLidGroup,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(0, 0, -0.34),
    },
    top_deck: {
      id: 'top_deck',
      group: topDeckGroup,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(0, 0.92, 0),
    },
    thermal_system: {
      id: 'thermal_system',
      group: thermalGroup,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(0, 0.46, 0),
    },
    motherboard: {
      id: 'motherboard',
      group: moboGroup,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(0, 0.08, 0),
    },
    battery_pack: {
      id: 'battery_pack',
      group: batteryGroup,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(0, -0.24, 0.16),
    },
    speakers: {
      id: 'speakers',
      group: speakersGroup,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(0, -0.26, 0.08),
    },
    hinge_assembly: {
      id: 'hinge_assembly',
      group: hingeGroup,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(0, 0.56, -0.24),
    },
    bottom_chassis: {
      id: 'bottom_chassis',
      group: bottomChassisGroup,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(0, -0.62, 0),
    },
    fasteners: {
      id: 'fasteners',
      group: fastenersGroup,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(0, -0.96, 0),
    },
  };

  const updateExplode = (amount: number, lidOpenAngleRad: number) => {
    const t = THREE.MathUtils.clamp(amount, 0, 1);

    // Lift root gracefully so lower fasteners stay above studio floor (y = 0)
    root.position.y = t * 1.08;

    // Lid anchor lifts cleanly above rising top_deck & separates slightly back
    lidAnchor.position.set(
      hingeBasePos.x,
      hingeBasePos.y + t * 1.02,
      hingeBasePos.z - t * 0.28
    );
    lidAnchor.rotation.x = lidOpenAngleRad;

    (Object.values(layers) as ExplodableLayer[]).forEach((layer) => {
      layer.group.position.set(
        layer.basePos.x + layer.explodeDelta.x * t,
        layer.basePos.y + layer.explodeDelta.y * t,
        layer.basePos.z + layer.explodeDelta.z * t
      );
    });

    // Update corner alignment guide lines
    const posAttr = guideGeo.getAttribute('position') as THREE.BufferAttribute;
    const minY = -0.94 * t;
    const maxY = 0.14 + 0.92 * t;
    guideCorners.forEach(([cx, cz], idx) => {
      posAttr.setXYZ(idx * 2, cx, minY, cz);
      posAttr.setXYZ(idx * 2 + 1, cx, maxY, cz);
    });
    posAttr.needsUpdate = true;
    guideMat.opacity = t > 0.04 ? Math.min(0.32, (t - 0.04) * 0.45) : 0;
    guideLines.visible = t > 0.04;
  };

  // Initialize assembled state (lid open at 108 deg -> -0.314 rad tilt back from vertical)
  updateExplode(0, -0.314);

  return {
    root,
    lidAnchor,
    layers,
    fanImpellers,
    guideLines,
    updateExplode,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      guideMat.dispose();
    },
  };
}
