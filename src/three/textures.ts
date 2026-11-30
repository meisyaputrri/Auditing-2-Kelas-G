import * as THREE from 'three';

export interface ProceduralTextures {
  officeFloor: THREE.CanvasTexture;
  warehouseFloor: THREE.CanvasTexture;
  roadAsphalt: THREE.CanvasTexture;
  crateBox: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  screenSales: THREE.CanvasTexture;
  screenCredit: THREE.CanvasTexture;
  screenBilling: THREE.CanvasTexture;
  screenAccounting: THREE.CanvasTexture;
  roughnessNoise: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const aniso = Math.min(maxAnisotropy || 1, 8);

  // 1. Office Floor Tile (Architectural light limestone grid)
  const [officeCanvas, oCtx] = makeCanvas(256, 256);
  oCtx.fillStyle = '#f1f5f9';
  oCtx.fillRect(0, 0, 256, 256);
  oCtx.strokeStyle = '#cbd5e1';
  oCtx.lineWidth = 3;
  oCtx.strokeRect(2, 2, 124, 124);
  oCtx.strokeRect(130, 2, 124, 124);
  oCtx.strokeRect(2, 130, 124, 124);
  oCtx.strokeRect(130, 130, 124, 124);
  oCtx.fillStyle = 'rgba(148, 163, 184, 0.14)';
  for (let i = 0; i < 60; i++) {
    oCtx.fillRect((i * 47) % 256, (i * 83) % 256, 2, 2);
  }
  const officeFloor = finalizeColorTexture(officeCanvas, aniso, 4, 4);

  // 2. Warehouse Concrete Floor with safety yellow zone lines
  const [whCanvas, wCtx] = makeCanvas(512, 512);
  wCtx.fillStyle = '#dde3ea';
  wCtx.fillRect(0, 0, 512, 512);
  wCtx.strokeStyle = '#cbd5e1';
  wCtx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    wCtx.beginPath();
    wCtx.moveTo(x, 0);
    wCtx.lineTo(x, 512);
    wCtx.stroke();
    wCtx.beginPath();
    wCtx.moveTo(0, x);
    wCtx.lineTo(512, x);
    wCtx.stroke();
  }
  // Hazard border
  wCtx.strokeStyle = '#eab308';
  wCtx.lineWidth = 10;
  wCtx.strokeRect(16, 16, 480, 480);
  const warehouseFloor = finalizeColorTexture(whCanvas, aniso, 1, 1);

  // 3. Asphalt Dock Apron
  const [roadCanvas, rCtx] = makeCanvas(256, 256);
  rCtx.fillStyle = '#475569';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    rCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.12)';
    rCtx.fillRect((i * 37) % 256, (i * 71) % 256, 2, 2);
  }
  // Dashed dock parking lines
  rCtx.fillStyle = '#facc15';
  for (let y = 16; y < 240; y += 36) {
    rCtx.fillRect(20, y, 8, 20);
    rCtx.fillRect(228, y, 8, 20);
  }
  const roadAsphalt = finalizeColorTexture(roadCanvas, aniso, 1, 1);

  // 4. Cardboard Crate (PROD-A Consumer Goods)
  const [crateCanvas, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#d6a56e';
  cCtx.fillRect(0, 0, 256, 256);
  cCtx.strokeStyle = '#8b5a2b';
  cCtx.lineWidth = 8;
  cCtx.strokeRect(6, 6, 244, 244);
  // Packing tape band
  cCtx.fillStyle = '#e7c89a';
  cCtx.fillRect(0, 114, 256, 28);
  // Label sticker
  cCtx.fillStyle = '#ffffff';
  cCtx.fillRect(36, 32, 184, 68);
  cCtx.strokeStyle = '#1e293b';
  cCtx.lineWidth = 3;
  cCtx.strokeRect(36, 32, 184, 68);
  cCtx.fillStyle = '#0f172a';
  cCtx.font = 'bold 24px monospace';
  cCtx.fillText('PROD-A', 52, 62);
  cCtx.font = 'bold 14px sans-serif';
  cCtx.fillStyle = '#475569';
  cCtx.fillText('NUSANTARA DIST.', 52, 86);
  const crateBox = finalizeColorTexture(crateCanvas, aniso, 1, 1);

  // 5. Soft Radial Contact Shadow
  const [shadowCanvas, sCtx] = makeCanvas(128, 128);
  const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.2)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  // 6. Monitor Screen: Dept 1 Penjualan (ERP Sales Order)
  const screenSales = makeScreenTexture(
    '#0f172a',
    '#2563eb',
    'ERP SALES ORDER',
    'TERM: 2/10, n/30',
    'SO -> CREDIT CHECK',
    aniso
  );

  // 7. Monitor Screen: Dept 2 Kredit (PT Cahaya Utama Warning)
  const screenCredit = makeScreenTexture(
    '#1f1209',
    '#d97706',
    'LIMIT ALERT: SJ-1007',
    'PT CAHAYA UTAMA',
    'PLAFON 150M < 300M!',
    aniso
  );

  // 8. Monitor Screen: Dept 4 Billing (3-Way Match)
  const screenBilling = makeScreenTexture(
    '#140f26',
    '#7c3aed',
    '3-WAY MATCH: SJ-1004',
    'LIST: Rp75.000',
    'BILL: Rp85.000 (!)',
    aniso
  );

  // 9. Monitor Screen: Dept 5 Accounting (GL 4101 / AR 1102)
  const screenAccounting = makeScreenTexture(
    '#071b18',
    '#0d9488',
    'JURNAL 4101 / AR 1102',
    'SAMPEL: Rp625.000.000',
    'AUDIT: Rp435.000.000',
    aniso
  );

  // 10. Linear Roughness Noise Map (NoColorSpace)
  const [noiseCanvas, nCtx] = makeCanvas(128, 128);
  nCtx.fillStyle = '#999999';
  nCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const v = 130 + ((x * 13 + y * 29) % 45);
      nCtx.fillStyle = `rgb(${v},${v},${v})`;
      nCtx.fillRect(x, y, 2, 2);
    }
  }
  const roughnessNoise = new THREE.CanvasTexture(noiseCanvas);
  roughnessNoise.wrapS = THREE.RepeatWrapping;
  roughnessNoise.wrapT = THREE.RepeatWrapping;
  roughnessNoise.repeat.set(6, 6);
  roughnessNoise.needsUpdate = true;

  return {
    officeFloor,
    warehouseFloor,
    roadAsphalt,
    crateBox,
    contactShadow,
    screenSales,
    screenCredit,
    screenBilling,
    screenAccounting,
    roughnessNoise,
    dispose: () => {
      officeFloor.dispose();
      warehouseFloor.dispose();
      roadAsphalt.dispose();
      crateBox.dispose();
      contactShadow.dispose();
      screenSales.dispose();
      screenCredit.dispose();
      screenBilling.dispose();
      screenAccounting.dispose();
      roughnessNoise.dispose();
    },
  };
}

function makeScreenTexture(
  bg: string,
  headerColor: string,
  title: string,
  line1: string,
  line2: string,
  aniso: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = headerColor;
  ctx.fillRect(0, 0, 256, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(title, 14, 24);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 17px monospace';
  ctx.fillText(line1, 14, 78);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 17px monospace';
  ctx.fillText(line2, 14, 118);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 152);
  return finalizeColorTexture(canvas, aniso, 1, 1);
}
