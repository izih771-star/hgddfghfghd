import * as THREE from 'three';

export interface ProceduralTextures {
  asphalt: THREE.CanvasTexture;
  marblePlaza: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  buildingWindows: THREE.CanvasTexture;
  buildingWindowsDark: THREE.CanvasTexture;
  runway: THREE.CanvasTexture;
  cabinCarpet: THREE.CanvasTexture;
  mahogany: THREE.CanvasTexture;
  cabinWall: THREE.CanvasTexture;
  cockpitAvionics: THREE.CanvasTexture;
  worldMap: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  fsbBadge: THREE.CanvasTexture;
  curtainWall: THREE.CanvasTexture;
  fsbFacade: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finishTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  rx = 1,
  ry = 1,
  srgb = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAniso: number): ProceduralTextures {
  // 1. Asphalt with subtle grain & dashed lines
  const [ac, ax] = makeCanvas(256, 256);
  ax.fillStyle = '#2d323a';
  ax.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const v = 34 + Math.floor(Math.random() * 28);
    ax.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ax.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphalt = finishTexture(ac, maxAniso, 12, 12);

  // 2. Presidential marble courtyard tiles
  const [mc, mx] = makeCanvas(256, 256);
  mx.fillStyle = '#dfd8cb';
  mx.fillRect(0, 0, 256, 256);
  mx.strokeStyle = '#c4baa8';
  mx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    mx.beginPath();
    mx.moveTo(i, 0);
    mx.lineTo(i, 256);
    mx.stroke();
    mx.beginPath();
    mx.moveTo(0, i);
    mx.lineTo(256, i);
    mx.stroke();
  }
  for (let i = 0; i < 900; i++) {
    const alpha = Math.random() * 0.08;
    mx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(140,128,112,${alpha})`;
    mx.fillRect(Math.random() * 256, Math.random() * 256, 8, 2);
  }
  const marblePlaza = finishTexture(mc, maxAniso, 8, 8);

  // 3. Manicured lawn grass
  const [gc, gx] = makeCanvas(256, 256);
  gx.fillStyle = '#3f6a3c';
  gx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    gx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    gx.fillRect(i * 32, 0, 32, 256);
  }
  for (let i = 0; i < 2400; i++) {
    gx.fillStyle = Math.random() > 0.5 ? '#4c7b46' : '#355c33';
    gx.fillRect(Math.random() * 256, Math.random() * 256, 2, 4);
  }
  const grass = finishTexture(gc, maxAniso, 20, 20);

  // 4. Light architectural windows
  const [wc, wx] = makeCanvas(256, 256);
  wx.fillStyle = '#d7d1c5';
  wx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 4; c++) {
      const lit = (r * 7 + c * 3) % 5 === 0;
      wx.fillStyle = lit ? '#f2dfb3' : '#415d7a';
      wx.fillRect(14 + c * 60, 12 + r * 40, 38, 26);
      wx.fillStyle = 'rgba(255,255,255,0.16)';
      wx.fillRect(14 + c * 60, 12 + r * 40, 38, 6);
    }
  }
  const buildingWindows = finishTexture(wc, maxAniso, 1, 1);

  // 5. Glass tower dark facade
  const [dc, dx] = makeCanvas(256, 256);
  dx.fillStyle = '#1f2b3b';
  dx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 4; c++) {
      const warm = (r + c * 5) % 4 === 0;
      dx.fillStyle = warm ? '#e2c587' : '#3a5d80';
      dx.fillRect(8 + c * 62, 6 + r * 30, 50, 20);
      dx.fillStyle = 'rgba(180,220,255,0.12)';
      dx.fillRect(8 + c * 62, 6 + r * 30, 50, 5);
    }
  }
  const buildingWindowsDark = finishTexture(dc, maxAniso, 1, 2);

  // 6. Airport runway markings
  const [rc, rx] = makeCanvas(256, 512);
  rx.fillStyle = '#333840';
  rx.fillRect(0, 0, 256, 512);
  rx.fillStyle = '#e8e5dd';
  rx.fillRect(12, 0, 8, 512);
  rx.fillRect(236, 0, 8, 512);
  for (let y = 16; y < 512; y += 64) {
    rx.fillRect(122, y, 12, 34);
  }
  for (let i = 0; i < 6; i++) {
    rx.fillRect(42 + i * 28, 430, 14, 58);
  }
  const runway = finishTexture(rc, maxAniso, 1, 2);

  // 7. Air Force One luxury carpet
  const [cc, cx] = makeCanvas(256, 256);
  cx.fillStyle = '#172a45';
  cx.fillRect(0, 0, 256, 256);
  cx.strokeStyle = 'rgba(212,175,95,0.18)';
  cx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      cx.beginPath();
      cx.moveTo(x + 16, y + 4);
      cx.lineTo(x + 28, y + 16);
      cx.lineTo(x + 16, y + 28);
      cx.lineTo(x + 4, y + 16);
      cx.closePath();
      cx.stroke();
    }
  }
  const cabinCarpet = finishTexture(cc, maxAniso, 3, 12);

  // 8. Mahogany wood grain
  const [wc2, wx2] = makeCanvas(256, 256);
  wx2.fillStyle = '#4e2716';
  wx2.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const shade = Math.sin(y * 0.14) * 14 + Math.random() * 8;
    wx2.fillStyle = `rgb(${Math.round(78 + shade)},${Math.round(39 + shade * 0.5)},${Math.round(22 + shade * 0.3)})`;
    wx2.fillRect(0, y, 256, 3);
  }
  const mahogany = finishTexture(wc2, maxAniso, 2, 2);

  // 9. Cream leather aircraft cabin panel
  const [pwc, pwx] = makeCanvas(256, 256);
  pwx.fillStyle = '#e7dfd1';
  pwx.fillRect(0, 0, 256, 256);
  pwx.strokeStyle = '#c8beab';
  pwx.lineWidth = 3;
  pwx.strokeRect(4, 4, 248, 248);
  const cabinWall = finishTexture(pwc, maxAniso, 2, 2);

  // 10. Cockpit glass avionics (PFD / ND / EICAS)
  const [avc, avx] = makeCanvas(512, 256);
  avx.fillStyle = '#090f18';
  avx.fillRect(0, 0, 512, 256);
  // Left PFD
  avx.fillStyle = '#185b9c';
  avx.fillRect(20, 24, 140, 100);
  avx.fillStyle = '#6c4923';
  avx.fillRect(20, 124, 140, 96);
  avx.strokeStyle = '#f2f6fa';
  avx.lineWidth = 3;
  avx.beginPath();
  avx.moveTo(24, 124);
  avx.lineTo(156, 124);
  avx.stroke();
  avx.fillStyle = '#43e08f';
  avx.font = 'bold 16px monospace';
  avx.fillText('IAS 460', 26, 48);
  avx.fillText('ALT 10200', 26, 206);
  // Center radar ND
  avx.fillStyle = '#061522';
  avx.fillRect(184, 24, 144, 196);
  avx.strokeStyle = '#38d39f';
  avx.lineWidth = 2;
  avx.beginPath();
  avx.arc(256, 170, 90, Math.PI, 0);
  avx.stroke();
  avx.beginPath();
  avx.arc(256, 170, 52, Math.PI, 0);
  avx.stroke();
  avx.strokeStyle = '#f06292';
  avx.beginPath();
  avx.moveTo(256, 170);
  avx.lineTo(290, 62);
  avx.stroke();
  // Right engine EICAS
  avx.fillStyle = '#0c1926';
  avx.fillRect(352, 24, 140, 196);
  for (let i = 0; i < 4; i++) {
    avx.fillStyle = '#2cd48b';
    avx.fillRect(366 + i * 30, 60, 18, 120);
    avx.fillStyle = '#f6e7c1';
    avx.font = '12px monospace';
    avx.fillText(`E${i + 1}`, 368 + i * 30, 202);
  }
  const cockpitAvionics = finishTexture(avc, maxAniso, 1, 1);

  // 11. World route map screen for negotiation room
  const [wmc, wmx] = makeCanvas(512, 256);
  wmx.fillStyle = '#0e1d33';
  wmx.fillRect(0, 0, 512, 256);
  wmx.strokeStyle = 'rgba(130,175,230,0.2)';
  wmx.lineWidth = 1;
  for (let x = 0; x <= 512; x += 42) {
    wmx.beginPath();
    wmx.moveTo(x, 0);
    wmx.lineTo(x, 256);
    wmx.stroke();
  }
  for (let y = 0; y <= 256; y += 36) {
    wmx.beginPath();
    wmx.moveTo(0, y);
    wmx.lineTo(512, y);
    wmx.stroke();
  }
  // Stylized continents
  wmx.fillStyle = '#244061';
  wmx.beginPath();
  wmx.ellipse(115, 110, 62, 48, 0.2, 0, Math.PI * 2);
  wmx.ellipse(145, 180, 26, 44, -0.1, 0, Math.PI * 2);
  wmx.ellipse(275, 92, 56, 36, 0, 0, Math.PI * 2);
  wmx.ellipse(275, 160, 36, 48, 0, 0, Math.PI * 2);
  wmx.ellipse(390, 108, 72, 44, 0, 0, Math.PI * 2);
  wmx.ellipse(425, 188, 30, 18, 0, 0, Math.PI * 2);
  wmx.fill();
  // Flight arcs in brass gold
  wmx.strokeStyle = '#e5be6a';
  wmx.lineWidth = 2.5;
  const hubs = [
    [292, 82],
    [255, 86],
    [438, 105],
    [328, 128],
    [388, 102],
    [136, 94],
    [332, 90],
  ];
  for (let i = 1; i < hubs.length; i++) {
    wmx.beginPath();
    wmx.moveTo(hubs[0][0], hubs[0][1]);
    wmx.quadraticCurveTo(
      (hubs[0][0] + hubs[i][0]) / 2,
      Math.min(hubs[0][1], hubs[i][1]) - 36,
      hubs[i][0],
      hubs[i][1],
    );
    wmx.stroke();
    wmx.fillStyle = '#f5d88b';
    wmx.beginPath();
    wmx.arc(hubs[i][0], hubs[i][1], 5, 0, Math.PI * 2);
    wmx.fill();
  }
  const worldMap = finishTexture(wmc, maxAniso, 1, 1);

  // 12. Soft radial contact shadow disc
  const [sc, sx] = makeCanvas(128, 128);
  const grad = sx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sx.fillStyle = grad;
  sx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sc);
  contactShadow.needsUpdate = true;

  // 13. Open Red Leather FSB / Presidential ID Booklet Texture
  const [bc, bx] = makeCanvas(512, 256);
  // Leather border
  bx.fillStyle = '#5c141a';
  bx.fillRect(0, 0, 512, 256);
  // Left cream inner page (photo + emblem)
  bx.fillStyle = '#f3ebda';
  bx.fillRect(18, 16, 230, 224);
  // Right cream inner page (title + ID text)
  bx.fillStyle = '#f3ebda';
  bx.fillRect(264, 16, 230, 224);
  // Center spine shadow
  bx.fillStyle = '#2d090c';
  bx.fillRect(248, 0, 16, 256);
  // Photo box
  bx.fillStyle = '#c8d4e0';
  bx.fillRect(36, 46, 86, 112);
  bx.strokeStyle = '#6c7682';
  bx.lineWidth = 2;
  bx.strokeRect(36, 46, 86, 112);
  // Stylized officer silhouette
  bx.fillStyle = '#182233';
  bx.beginPath();
  bx.arc(79, 86, 22, 0, Math.PI * 2);
  bx.fill();
  bx.beginPath();
  bx.moveTo(42, 158);
  bx.lineTo(54, 116);
  bx.lineTo(104, 116);
  bx.lineTo(116, 158);
  bx.closePath();
  bx.fill();
  // Blue official round stamp over corner of photo
  bx.strokeStyle = 'rgba(28,74,158,0.68)';
  bx.lineWidth = 3;
  bx.beginPath();
  bx.arc(118, 148, 28, 0, Math.PI * 2);
  bx.stroke();
  bx.beginPath();
  bx.arc(118, 148, 21, 0, Math.PI * 2);
  bx.stroke();
  // Gold FSB shield emblem on left page
  bx.fillStyle = '#c9a044';
  bx.beginPath();
  bx.moveTo(188, 52);
  bx.lineTo(222, 66);
  bx.lineTo(216, 114);
  bx.lineTo(188, 134);
  bx.lineTo(160, 114);
  bx.lineTo(154, 66);
  bx.closePath();
  bx.fill();
  bx.fillStyle = '#162844';
  bx.beginPath();
  bx.arc(188, 92, 14, 0, Math.PI * 2);
  bx.fill();
  bx.fillStyle = '#f2cf78';
  bx.font = 'bold 14px sans-serif';
  bx.textAlign = 'center';
  bx.fillText('★', 188, 97);
  // Left page serial
  bx.fillStyle = '#7c1d24';
  bx.font = 'bold 15px monospace';
  bx.fillText('№ 001-ФСБ', 132, 206);
  // Right page crisp Russian official headers
  bx.fillStyle = '#7c1d24';
  bx.font = 'bold 17px sans-serif';
  bx.fillText('ФСБ РОССИИ', 379, 52);
  bx.fillStyle = '#1e2736';
  bx.font = 'bold 14px sans-serif';
  bx.fillText('УДОСТОВЕРЕНИЕ', 379, 80);
  bx.fillStyle = '#2d3748';
  bx.font = 'bold 12px sans-serif';
  bx.fillText('НАЧАЛЬНИК УПРАВЛЕНИЯ', 379, 116);
  bx.fillText('ГЕНЕРАЛ-ПОЛКОВНИК', 379, 138);
  bx.fillStyle = '#1c4a9e';
  bx.fillRect(284, 158, 190, 2);
  bx.fillStyle = '#475569';
  bx.font = '11px monospace';
  bx.fillText('ДОПУСК: ОСОБОЙ ВАЖНОСТИ', 379, 182);
  bx.fillText('ДЕЙСТВИТЕЛЬНО: БЕССРОЧНО', 379, 206);
  const fsbBadge = finishTexture(bc, maxAniso, 1, 1);
  fsbBadge.wrapS = THREE.ClampToEdgeWrapping;
  fsbBadge.wrapT = THREE.ClampToEdgeWrapping;

  // 14. Modern High-Rise Curtain-Wall Glass Skyscraper Facade (no blocky flat cubes!)
  const [cwc, cwx] = makeCanvas(256, 512);
  cwx.fillStyle = '#182433';
  cwx.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    // Horizontal aluminum spandrel band
    cwx.fillStyle = '#263547';
    cwx.fillRect(0, y, 256, 8);
    cwx.fillStyle = 'rgba(200,225,255,0.16)';
    cwx.fillRect(0, y + 6, 256, 2);
    for (let col = 0; col < 8; col++) {
      const x = col * 32;
      const hash = (row * 13 + col * 7) % 11;
      if (hash === 0 || hash === 4) {
        cwx.fillStyle = '#f2d99d'; // warm lit executive office
      } else if (hash === 2 || hash === 7) {
        cwx.fillStyle = '#7bb0d9'; // cool daylight reflection
      } else if (hash === 9) {
        cwx.fillStyle = '#43698d';
      } else {
        cwx.fillStyle = '#243c54';
      }
      cwx.fillRect(x + 3, y + 9, 26, 21);
      // Diagonal sky reflection highlight
      cwx.fillStyle = 'rgba(255,255,255,0.12)';
      cwx.fillRect(x + 3, y + 9, 12, 21);
    }
  }
  const curtainWall = finishTexture(cwc, maxAniso, 1, 2);

  // 15. Classic Monumental FSB HQ Ochre-Limestone & Granite Facade
  const [fc, fx] = makeCanvas(256, 256);
  fx.fillStyle = '#c8a978';
  fx.fillRect(0, 0, 256, 256);
  // Subtle masonry horizontal bands
  fx.fillStyle = 'rgba(92,70,40,0.18)';
  for (let y = 0; y < 256; y += 16) {
    fx.fillRect(0, y, 256, 2);
  }
  // Darker rusticated lower granite plinth band
  fx.fillStyle = '#5c534c';
  fx.fillRect(0, 198, 256, 58);
  // Tall arched official windows
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const wx = 18 + c * 60;
      const wy = 18 + r * 62;
      fx.fillStyle = '#1e2c3d';
      fx.fillRect(wx, wy, 28, 42);
      fx.strokeStyle = '#e5dccb';
      fx.lineWidth = 3;
      fx.strokeRect(wx, wy, 28, 42);
      if ((r + c) % 3 === 0) {
        fx.fillStyle = 'rgba(245,214,142,0.55)';
        fx.fillRect(wx + 3, wy + 3, 22, 36);
      }
    }
  }
  const fsbFacade = finishTexture(fc, maxAniso, 2, 1);

  const all = [
    asphalt,
    marblePlaza,
    grass,
    buildingWindows,
    buildingWindowsDark,
    runway,
    cabinCarpet,
    mahogany,
    cabinWall,
    cockpitAvionics,
    worldMap,
    contactShadow,
    fsbBadge,
    curtainWall,
    fsbFacade,
  ];

  return {
    asphalt,
    marblePlaza,
    grass,
    buildingWindows,
    buildingWindowsDark,
    runway,
    cabinCarpet,
    mahogany,
    cabinWall,
    cockpitAvionics,
    worldMap,
    contactShadow,
    fsbBadge,
    curtainWall,
    fsbFacade,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}

/**
 * Generates a crisp high-contrast Cyrillic 3D sign texture for buildings,
 * banks, shops, police checkpoints, KPZ wing, and business center offices.
 */
export function makeSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  fgHex: string,
  accentHex: string,
  maxAniso = 4,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 152);
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 64 : 80);
  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(subtitle, 256, 118);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = Math.min(maxAniso, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
