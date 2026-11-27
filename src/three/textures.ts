import * as THREE from 'three';

export interface ProceduralTextureSet {
  screenMap: THREE.CanvasTexture;
  pcbMap: THREE.CanvasTexture;
  pcbRoughnessMap: THREE.CanvasTexture;
  aluminumRoughnessMap: THREE.CanvasTexture;
  batteryLabelMap: THREE.CanvasTexture;
  speakerGrilleAlphaMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function createScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1000;
  const ctx = canvas.getContext('2d')!;

  // Cool luminous ice-mint backdrop matching Moto Book 60 marketing display
  const bgGrad = ctx.createLinearGradient(0, 0, 1600, 1000);
  bgGrad.addColorStop(0, '#eef7f8');
  bgGrad.addColorStop(0.55, '#dff0f3');
  bgGrad.addColorStop(1, '#cde6eb');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1600, 1000);

  // Flowing blue & emerald silk ribbons
  ctx.save();

  // Deep royal-indigo lower wave
  const blueWave = ctx.createLinearGradient(120, 80, 1480, 620);
  blueWave.addColorStop(0, '#29489e');
  blueWave.addColorStop(0.45, '#4c74c9');
  blueWave.addColorStop(0.85, '#1e357a');
  blueWave.addColorStop(1, '#102255');
  ctx.fillStyle = blueWave;
  ctx.beginPath();
  ctx.moveTo(-40, 110);
  ctx.bezierCurveTo(380, 320, 740, 210, 1640, 240);
  ctx.lineTo(1640, 560);
  ctx.bezierCurveTo(1160, 440, 580, 520, -40, 290);
  ctx.closePath();
  ctx.fill();

  // Vibrant leaf-green sweeping silk ribbon
  const greenWave = ctx.createLinearGradient(0, 0, 1600, 860);
  greenWave.addColorStop(0, '#a6d93b');
  greenWave.addColorStop(0.35, '#72b832');
  greenWave.addColorStop(0.7, '#4c8e26');
  greenWave.addColorStop(1, '#2f6517');
  ctx.fillStyle = greenWave;
  ctx.beginPath();
  ctx.moveTo(220, -20);
  ctx.bezierCurveTo(640, 220, 1180, 360, 1620, 640);
  ctx.lineTo(1620, 840);
  ctx.bezierCurveTo(1220, 540, 760, 380, -40, 390);
  ctx.lineTo(-40, 230);
  ctx.bezierCurveTo(360, 380, 620, 280, 420, -20);
  ctx.closePath();
  ctx.fill();

  // Translucent cyan-blue highlight fold
  const highlightGrad = ctx.createLinearGradient(300, 120, 1300, 450);
  highlightGrad.addColorStop(0, 'rgba(130, 185, 255, 0.55)');
  highlightGrad.addColorStop(0.5, 'rgba(84, 130, 226, 0.45)');
  highlightGrad.addColorStop(1, 'rgba(30, 64, 150, 0.2)');
  ctx.fillStyle = highlightGrad;
  ctx.beginPath();
  ctx.moveTo(-40, 140);
  ctx.bezierCurveTo(420, 360, 980, 160, 1640, 310);
  ctx.lineTo(1640, 410);
  ctx.bezierCurveTo(960, 260, 440, 430, -40, 220);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Motorola circular emblem
  const logoCx = 310;
  const logoCy = 355;
  const logoR = 64;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoR, 0, Math.PI * 2);
  ctx.fill();

  // Stylized Motorola batwing M inside circle
  ctx.fillStyle = '#3353a8';
  ctx.beginPath();
  ctx.moveTo(logoCx - 38, logoCy + 28);
  ctx.lineTo(logoCx - 17, logoCy - 34);
  ctx.lineTo(logoCx, logoCy + 4);
  ctx.lineTo(logoCx + 17, logoCy - 34);
  ctx.lineTo(logoCx + 38, logoCy + 28);
  ctx.quadraticCurveTo(logoCx + 22, logoCy + 2, logoCx + 12, logoCy + 18);
  ctx.lineTo(logoCx, logoCy + 28);
  ctx.lineTo(logoCx - 12, logoCy + 18);
  ctx.quadraticCurveTo(logoCx - 22, logoCy + 2, logoCx - 38, logoCy + 28);
  ctx.closePath();
  ctx.fill();

  // "moto book 60" wordmark
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(12, 24, 52, 0.38)';
  ctx.shadowBlur = 18;
  ctx.font = '500 94px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('moto', 402, 355);

  ctx.font = '300 94px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText('book 60', 648, 355);
  ctx.shadowBlur = 0;

  // Bottom 4 spec feature tiles (matching the Moto Book 60 graphic layout)
  const cardY = 670;
  const cardW = 240;
  const cardH = 225;
  const gap = 38;
  const startX = (1600 - (cardW * 4 + gap * 3)) / 2;

  const features = [
    {
      title: 'OLED',
      sub1: '2.8K OLED',
      sub2: '120Hz Display',
      badgeColor: '#1e1b4b',
      accent: '#7c3aed',
    },
    {
      title: 'PANTONE',
      sub1: 'Pantone',
      sub2: 'Curated Color',
      badgeColor: '#6f82cf',
      accent: '#4f63b8',
    },
    {
      title: 'intel.',
      sub1: 'Intel Core',
      sub2: 'Processors',
      badgeColor: '#0284c7',
      accent: '#0369a1',
    },
    {
      title: 'SMART',
      sub1: 'Smart',
      sub2: 'Connect',
      badgeColor: '#0f766e',
      accent: '#14b8a6',
    },
  ];

  features.forEach((feat, i) => {
    const x = startX + i * (cardW + gap);
    // Crisp frosted light card
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.roundRect(x, cardY, cardW, cardH, 16);
    ctx.fill();

    // Badge square
    const bx = x + cardW / 2 - 40;
    const by = cardY + 26;
    ctx.fillStyle = feat.badgeColor;
    ctx.beginPath();
    ctx.roundRect(bx, by, 80, 80, i === 0 ? 40 : 12);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(feat.title, x + cardW / 2, by + 42);

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(feat.sub1, x + cardW / 2, cardY + 148);

    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(feat.sub2, x + cardW / 2, cardY + 180);
  });

  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createPcbTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep emerald-teal multi-layer motherboard solder mask
  ctx.fillStyle = '#0d362d';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle fiberglass weave grid
  ctx.strokeStyle = 'rgba(30, 95, 76, 0.35)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 1024; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y < 512; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // High-speed differential copper traces
  ctx.strokeStyle = '#1f705c';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const startY = 48 + (i % 14) * 30;
    const startX = 60 + Math.floor(i / 14) * 290;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + 110, startY);
    ctx.lineTo(startX + 145, startY + (i % 2 === 0 ? 22 : -22));
    ctx.lineTo(startX + 260, startY + (i % 2 === 0 ? 22 : -22));
    ctx.stroke();
  }

  // Gold ENIG pads & vias
  ctx.fillStyle = '#d4af37';
  for (let i = 0; i < 140; i++) {
    const vx = ((i * 73) % 960) + 32;
    const vy = ((i * 137) % 448) + 32;
    ctx.beginPath();
    ctx.arc(vx, vy, i % 5 === 0 ? 4 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silkscreen markings
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('MOTO-MB60 REV 2.4', 48, 44);
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText('PCIe 4.0 x4 NVMe', 690, 80);
  ctx.fillText('LPDDR5X-7467 DUAL CH', 390, 465);
  ctx.fillText('VRM 6+2 PHASE', 220, 74);

  // Roughness map (traces shinier than matte solder mask)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#999999';
  rCtx.fillRect(0, 0, 512, 256);
  rCtx.strokeStyle = '#444444';
  rCtx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const startY = 24 + (i % 14) * 15;
    const startX = 30 + Math.floor(i / 14) * 145;
    rCtx.beginPath();
    rCtx.moveTo(startX, startY);
    rCtx.lineTo(startX + 55, startY);
    rCtx.lineTo(startX + 72, startY + (i % 2 === 0 ? 11 : -11));
    rCtx.lineTo(startX + 130, startY + (i % 2 === 0 ? 11 : -11));
    rCtx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

function createAluminumRoughnessTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const imgData = ctx.createImageData(256, 256);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    // Micro-bead anodized roughness noise around ~0.32 - 0.42
    const val = 82 + Math.floor(Math.random() * 28);
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createBatteryLabelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Matte charcoal pouch foil
  ctx.fillStyle = '#1b1f28';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle cell separation channels (4 cells)
  ctx.fillStyle = '#11141a';
  [254, 510, 766].forEach((x) => {
    ctx.fillRect(x - 3, 18, 6, 476);
  });

  // Amber Kapton tape strip at top BMS edge
  ctx.fillStyle = 'rgba(217, 138, 22, 0.82)';
  ctx.fillRect(24, 16, 976, 36);

  // Technical battery spec print
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Li-Polymer Rechargeable Battery Pack', 54, 120);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText('MODEL: MB60-L460   |   15.48V ⎓ 3876mAh / 60Wh', 54, 170);
  ctx.fillText('CELL CONFIG: 4S1P   |   MAX CHARGE: 17.6V / 65W PD', 54, 206);

  // Clean polarity & recycling glyphs
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.strokeRect(54, 340, 260, 100);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('CE  UL2054  UN38.3', 76, 398);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSpeakerGrilleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7b8bd4';
  ctx.fillRect(0, 0, 256, 512);

  // Micro-drilled dark acoustic perforations
  ctx.fillStyle = '#13161f';
  const cols = 10;
  const rows = 36;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offset = r % 2 === 0 ? 0 : 10;
      const x = 22 + c * 21 + offset;
      const y = 18 + r * 13.5;
      if (x < 236) {
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 250);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const screenMap = createScreenTexture(maxAnisotropy);
  const { map: pcbMap, roughnessMap: pcbRoughnessMap } = createPcbTextures(maxAnisotropy);
  const aluminumRoughnessMap = createAluminumRoughnessTexture(maxAnisotropy);
  const batteryLabelMap = createBatteryLabelTexture(maxAnisotropy);
  const speakerGrilleAlphaMap = createSpeakerGrilleTexture(maxAnisotropy);
  const contactShadowMap = createContactShadowTexture();

  return {
    screenMap,
    pcbMap,
    pcbRoughnessMap,
    aluminumRoughnessMap,
    batteryLabelMap,
    speakerGrilleAlphaMap,
    contactShadowMap,
    dispose: () => {
      screenMap.dispose();
      pcbMap.dispose();
      pcbRoughnessMap.dispose();
      aluminumRoughnessMap.dispose();
      batteryLabelMap.dispose();
      speakerGrilleAlphaMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
