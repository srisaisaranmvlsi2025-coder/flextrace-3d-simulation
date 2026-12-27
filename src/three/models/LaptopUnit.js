import * as THREE from 'three';

/**
 * Engineering Laptop Unit sitting on the ESD bench, displaying a live mirrored
 * 3D CanvasTexture of the FlexTrace telemetry & waveform interface.
 */
export function createLaptopUnit(materials, sceneManager) {
  const root = new THREE.Group();
  root.name = 'EngineeringLaptop';
  root.position.set(-1.35, 0.008, -1.02);
  root.rotation.y = 0.28;

  // Base chassis (sleek machined aluminium)
  const baseW = 1.48;
  const baseD = 1.02;
  const baseH = 0.045;
  const base = new THREE.Mesh(new THREE.BoxGeometry(baseW, baseH, baseD), materials.aluminium);
  base.position.y = baseH / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  // Keyboard recess & trackpad
  const kbRecess = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.006, 0.44),
    materials.rubberBlack
  );
  kbRecess.position.set(0, baseH + 0.001, -0.14);
  root.add(kbRecess);

  const trackpad = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.005, 0.28),
    materials.darkAnodized
  );
  trackpad.position.set(0, baseH + 0.001, 0.27);
  root.add(trackpad);

  // USB-C port on right edge of laptop base
  const usbPortAnchor = new THREE.Object3D();
  usbPortAnchor.position.set(baseW / 2, baseH / 2, 0.12);
  root.add(usbPortAnchor);

  // Hinged display lid angled toward viewer
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, baseH, -baseD / 2 + 0.02);
  lidPivot.rotation.x = -0.34; // tilted back ~110 deg open
  root.add(lidPivot);

  const scrW = 1.46;
  const scrH = 0.92;
  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(scrW, scrH, 0.024), materials.aluminium);
  lidBack.position.set(0, scrH / 2, -0.012);
  lidBack.castShadow = true;
  lidPivot.add(lidBack);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(scrW - 0.02, scrH - 0.02, 0.006), materials.rubberBlack);
  bezel.position.set(0, scrH / 2, 0.001);
  lidPivot.add(bezel);

  // Live 3D Screen CanvasTexture
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 640;
  screenCanvas.height = 400;
  const ctx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(scrW - 0.07, scrH - 0.08),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenMesh.position.set(0, scrH / 2 + 0.005, 0.006);
  lidPivot.add(screenMesh);

  sceneManager.registerInteractive(root, 'laptop');

  let lastDraw = -1;
  const updateScreen = (simState, time) => {
    if (time - lastDraw < 0.09) return;
    lastDraw = time;

    ctx.fillStyle = '#090e17';
    ctx.fillRect(0, 0, 640, 400);

    // Top bar
    ctx.fillStyle = '#111a28';
    ctx.fillRect(0, 0, 640, 42);
    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 17px "Inter", sans-serif';
    ctx.fillText('FLEXTRACE DIAGNOSTICS CONSOLE', 16, 26);

    ctx.fillStyle = simState.isFaultActive ? '#ff3b5c' : '#00ff88';
    ctx.font = 'bold 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(simState.isFaultActive ? '● FAULT DETECTED' : '● LOOP HEALTHY', 622, 26);
    ctx.textAlign = 'left';

    // KPI Cards
    const drawCard = (x, y, w, h, label, val, col = '#ffffff') => {
      ctx.fillStyle = '#121c2b';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#22324a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#7f93ad';
      ctx.font = '12px "Inter", sans-serif';
      ctx.fillText(label, x + 10, y + 20);
      ctx.fillStyle = col;
      ctx.font = 'bold 22px "JetBrains Mono", monospace';
      ctx.fillText(val, x + 10, y + 50);
    };

    drawCard(16, 56, 145, 68, 'ANGLE', `${simState.angle >= 0 ? '+' : ''}${simState.angle.toFixed(1)}°`, '#00e5ff');
    drawCard(171, 56, 145, 68, 'DIRECTION', simState.direction, '#e2e8f0');
    drawCard(326, 56, 145, 68, 'CYCLES', `${simState.cycles}`, '#e2e8f0');
    drawCard(481, 56, 143, 68, 'FAULTS', `${simState.faultCount}`, simState.faultCount > 0 ? '#ff3b5c' : '#00ff88');

    // Mini waveform plot on laptop screen
    ctx.fillStyle = '#0d1522';
    ctx.fillRect(16, 138, 608, 162);
    ctx.strokeStyle = '#1f2e45';
    ctx.strokeRect(16, 138, 608, 162);

    ctx.fillStyle = '#8fa4bd';
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText('DIAGNOSTIC LOOP VOLTAGE & COMPARATOR TRACE (SIMULATED)', 26, 158);

    const hist = simState.waveHistory;
    if (hist.length > 2) {
      // Loop Voltage trace (green/red)
      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const px = 26 + (i / (hist.length - 1)) * 588;
        const py = 240 - hist[i].loopV * 16;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Angle trace (cyan)
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const px = 26 + (i / (hist.length - 1)) * 588;
        const py = 245 - (hist[i].angle / 120) * 38;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Bottom status line / ML tag
    ctx.fillStyle = '#121c2b';
    ctx.fillRect(16, 314, 608, 70);
    ctx.fillStyle = '#b388ff';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText('SIMULATED ML CLASSIFIER:', 28, 338);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '15px "Inter", sans-serif';
    ctx.fillText(simState.ml.classification, 28, 366);

    screenTex.needsUpdate = true;
  };

  return {
    root,
    usbPortAnchor,
    calloutAnchor: lidBack,
    updateScreen
  };
}
