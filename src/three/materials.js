import * as THREE from 'three';

/**
 * Procedural PBR Materials & High-Resolution PCB / Protractor / Silkscreen Textures
 */

function createBrushedMetalTexture(baseHex = '#b8c0c8', streakAlpha = 0.08) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1800; i++) {
    const y = Math.random() * 512;
    const len = 40 + Math.random() * 260;
    const x = Math.random() * 512;
    const bright = Math.random() > 0.5 ? 255 : 0;
    ctx.strokeStyle = `rgba(${bright},${bright},${bright},${Math.random() * streakAlpha})`;
    ctx.lineWidth = 0.5 + Math.random() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBaseplateDialTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Brushed aluminium background
  ctx.fillStyle = '#aeb6bf';
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 2400; i++) {
    const y = Math.random() * 512;
    const x = Math.random() * 1024;
    const w = 30 + Math.random() * 180;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, w, 1);
  }

  // Subtle fixture grid lines
  ctx.strokeStyle = 'rgba(30,40,50,0.14)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 1024; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 32; y < 512; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Engraved protractor around rotating clamp zone (right side of baseplate)
  const cx = 775;
  const cy = 256;
  ctx.strokeStyle = '#1e272e';
  ctx.fillStyle = '#1e272e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 130, -Math.PI * 0.72, Math.PI * 0.72);
  ctx.stroke();

  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let deg = -120; deg <= 120; deg += 10) {
    const rad = ((deg - 90) * Math.PI) / 180;
    const r1 = deg % 30 === 0 ? 112 : 120;
    const r2 = 130;
    ctx.lineWidth = deg % 30 === 0 ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
    ctx.lineTo(cx + Math.cos(rad) * r2, cy + Math.sin(rad) * r2);
    ctx.stroke();

    if (deg % 30 === 0) {
      const rl = 96;
      ctx.fillText(`${deg > 0 ? '+' : ''}${deg}°`, cx + Math.cos(rad) * rl, cy + Math.sin(rad) * rl);
    }
  }

  // Engraved plate branding
  ctx.font = 'bold 18px "Inter", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#222f3e';
  ctx.fillText('FLEXTRACE MECHANICAL TEST FIXTURE', 42, 468);
  ctx.font = '13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#3d4d5c';
  ctx.fillText('BASEPLATE: 6061-T6 AL (280x160x8mm) | LOOPBACK CONTINUITY RIG', 42, 488);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createPCBTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1365;
  const ctx = canvas.getContext('2d');

  // Deep matte emerald/teal industrial solder mask
  ctx.fillStyle = '#09342a';
  ctx.fillRect(0, 0, 2048, 1365);

  // Subtle FR4 weave / ground plane pour tint
  ctx.fillStyle = '#0c4235';
  ctx.fillRect(36, 36, 1140, 1293); // Low-voltage diagnostic & MCU ground plane
  ctx.fillRect(1260, 36, 752, 1293); // Motor power & driver plane

  // Isolation Keepout Barrier between Low-Voltage Diagnostic and Motor Power
  ctx.fillStyle = '#18241f';
  ctx.fillRect(1188, 30, 60, 1305);
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.moveTo(1218, 45);
  ctx.lineTo(1218, 1320);
  ctx.stroke();
  ctx.setLineDash([]);

  // Silkscreen barrier label
  ctx.save();
  ctx.translate(1218, 680);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ISOLATION KEEPOUT • LV SENSE | MOTOR PWR', 0, -10);
  ctx.restore();

  // Conceptual copper traces (visual representation, clearly conceptual)
  const drawTrace = (pts, color = '#19755a', width = 6) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  };

  // Traces from Cable Test Terminal (bottom-left) to Comparator & ADC to RA6E2 MCU
  for (let i = 0; i < 4; i++) {
    const yOff = i * 26;
    drawTrace([[180, 1140 + yOff], [290, 1140 + yOff], [360, 950 + yOff * 0.6], [360, 820]], '#208c6c', 7);
  }
  // Comparator & ADC buses -> MCU center-left
  for (let i = 0; i < 6; i++) {
    drawTrace([[460 + i * 22, 740], [580 + i * 18, 670], [740, 670 + i * 10]], '#229a76', 5);
  }
  // Encoder -> MCU
  for (let i = 0; i < 4; i++) {
    drawTrace([[190, 290 + i * 24], [480, 290 + i * 24], [640, 460 + i * 14], [760, 560]], '#229a76', 5);
  }
  // USB -> MCU
  for (let i = 0; i < 3; i++) {
    drawTrace([[160, 620 + i * 18], [460, 620 + i * 18], [720, 620 + i * 12]], '#27a982', 5);
  }
  // MCU -> Motor Driver (crossing isolated control bridge)
  for (let i = 0; i < 3; i++) {
    drawTrace([[960, 630 + i * 24], [1290, 630 + i * 24], [1480, 680 + i * 24]], '#27a982', 6);
  }
  // High-current Motor Power traces (thick copper pour paths on right)
  drawTrace([[1780, 240], [1780, 540], [1640, 660]], '#2da57e', 16);
  drawTrace([[1850, 240], [1850, 560], [1720, 660]], '#2da57e', 16);
  drawTrace([[1640, 880], [1780, 1020], [1780, 1180]], '#2da57e', 18);
  drawTrace([[1720, 880], [1850, 1000], [1850, 1180]], '#2da57e', 18);

  // Gold ENIG pads around MCU footprint
  ctx.fillStyle = '#e5c158';
  const mcx = 840;
  const mcy = 630;
  for (let i = -7; i <= 7; i++) {
    const off = i * 16;
    ctx.fillRect(mcx + off - 4, mcy - 140, 8, 20);
    ctx.fillRect(mcx + off - 4, mcy + 120, 8, 20);
    ctx.fillRect(mcx - 140, mcy + off - 4, 20, 8);
    ctx.fillRect(mcx + 120, mcy + off - 4, 20, 8);
  }

  // Mounting hole rings
  const holes = [[72, 72], [1976, 72], [72, 1293], [1976, 1293]];
  holes.forEach(([hx, hy]) => {
    ctx.fillStyle = '#e5c158';
    ctx.beginPath();
    ctx.arc(hx, hy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#05080a';
    ctx.beginPath();
    ctx.arc(hx, hy, 18, 0, Math.PI * 2);
    ctx.fill();
  });

  // Silkscreen outlines & clear section labels
  ctx.strokeStyle = 'rgba(245, 250, 252, 0.85)';
  ctx.fillStyle = 'rgba(245, 250, 252, 0.92)';
  ctx.lineWidth = 3;

  const drawBoxLabel = (x, y, w, h, label, sub = '') => {
    ctx.strokeRect(x, y, w, h);
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 12, y + 28);
    if (sub) {
      ctx.font = '15px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(210, 240, 230, 0.85)';
      ctx.fillText(sub, x + 12, y + 50);
      ctx.fillStyle = 'rgba(245, 250, 252, 0.92)';
    }
  };

  drawBoxLabel(640, 420, 400, 420, 'U1: RENESAS RA6E2', 'CONCEPTUAL PINOUT');
  drawBoxLabel(240, 720, 340, 250, 'DIAGNOSTIC SENSE', 'COMPARATOR + TVS');
  drawBoxLabel(240, 995, 340, 240, 'ADC CONDITIONING', 'RESISTANCE TREND');
  drawBoxLabel(120, 120, 340, 260, 'J2: ENCODER IN', 'A / B / Z + FILTER');
  drawBoxLabel(80, 500, 230, 200, 'J3: USB-C', 'TELEMETRY');
  drawBoxLabel(70, 1040, 150, 220, 'J1: TEST LOOP', 'PAIR A-B');
  drawBoxLabel(650, 100, 460, 240, 'STATUS OLED & LEDS', 'PWR / OK / FAULT');
  drawBoxLabel(1320, 120, 620, 320, 'POWER REGULATION', '24V -> 5V BUCK -> 3.3V LDO');
  drawBoxLabel(1320, 520, 620, 420, 'MOTOR DRIVER STAGE', 'ISOLATED PWR + HEATSINK');
  drawBoxLabel(1520, 1020, 420, 240, 'J4: MOTOR & 24V PWR', 'DO NOT SHARE W/ SENSE');

  // Board Title Silkscreen
  ctx.font = 'bold 30px "Inter", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('FLEXTRACE MAINBOARD — CONCEPTUAL PCB REV 0.1', 500, 1300);
  ctx.font = '18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#ffd54f';
  ctx.fillText('NOTE: CONCEPTUAL LAYOUT — EXACT RA6E2 PIN MAPPING UNVERIFIED', 500, 1332);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createMaterialLibrary() {
  const brushedTex = createBrushedMetalTexture('#c2cad2', 0.09);
  const darkMetalTex = createBrushedMetalTexture('#242a32', 0.07);

  return {
    aluminium: new THREE.MeshStandardMaterial({
      map: brushedTex,
      color: 0xd0d7de,
      metalness: 0.85,
      roughness: 0.34
    }),
    darkAnodized: new THREE.MeshStandardMaterial({
      map: darkMetalTex,
      color: 0x262d36,
      metalness: 0.78,
      roughness: 0.38
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xdde3ea,
      metalness: 0.92,
      roughness: 0.22
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.88,
      roughness: 0.28
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xd87a4a,
      metalness: 0.9,
      roughness: 0.26
    }),
    pcbBoard: new THREE.MeshStandardMaterial({
      map: createPCBTexture(),
      roughness: 0.52,
      metalness: 0.15
    }),
    pcbEdge: new THREE.MeshStandardMaterial({
      color: 0x164a3b,
      roughness: 0.65,
      metalness: 0.1
    }),
    icEpoxy: new THREE.MeshStandardMaterial({
      color: 0x15181c,
      roughness: 0.42,
      metalness: 0.08
    }),
    ceramicCap: new THREE.MeshStandardMaterial({
      color: 0xb88b58,
      roughness: 0.38,
      metalness: 0.15
    }),
    resistorBody: new THREE.MeshStandardMaterial({
      color: 0x1e3557,
      roughness: 0.45,
      metalness: 0.1
    }),
    connectorGreen: new THREE.MeshStandardMaterial({
      color: 0x16804a,
      roughness: 0.45,
      metalness: 0.05
    }),
    connectorWhite: new THREE.MeshStandardMaterial({
      color: 0xebeef2,
      roughness: 0.42,
      metalness: 0.02
    }),
    rubberBlack: new THREE.MeshStandardMaterial({
      color: 0x171a1e,
      roughness: 0.86,
      metalness: 0.02
    }),
    cableJacket: new THREE.MeshStandardMaterial({
      color: 0x20262e,
      roughness: 0.65,
      metalness: 0.08
    }),
    cableJacketCutaway: new THREE.MeshPhysicalMaterial({
      color: 0x2a3440,
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    }),
    enclosureLidGlass: new THREE.MeshPhysicalMaterial({
      color: 0x89a8c6,
      roughness: 0.12,
      metalness: 0.05,
      transmission: 0.62,
      transparent: true,
      opacity: 0.36,
      ior: 1.48,
      thickness: 0.04,
      depthWrite: false
    }),
    enclosureLidSolid: new THREE.MeshStandardMaterial({
      map: darkMetalTex,
      color: 0x2d3540,
      metalness: 0.72,
      roughness: 0.4
    }),
    baseplateTop: new THREE.MeshStandardMaterial({
      map: createBaseplateDialTexture(),
      metalness: 0.78,
      roughness: 0.36
    }),
    heatsinkBlue: new THREE.MeshStandardMaterial({
      color: 0x1f5f9e,
      metalness: 0.82,
      roughness: 0.32
    }),
    baseRubber: new THREE.MeshStandardMaterial({
      color: 0x121417,
      roughness: 0.9,
      metalness: 0.0
    })
  };
}
