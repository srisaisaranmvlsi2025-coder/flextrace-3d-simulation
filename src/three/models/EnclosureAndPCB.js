import * as THREE from 'three';
import { DIMENSIONS } from '../../config/specs.js';

/**
 * Portable FlexTrace Electronics Enclosure + Detailed Conceptual Custom PCB
 * Supports full exploded assembly, PCB-only component explosion with guide lines,
 * transparent cutaway lid, and live 3D OLED + status LED updates.
 */
export function createEnclosureAndPCB(materials, sceneManager) {
  const root = new THREE.Group();
  root.name = 'FlexTraceElectronicsUnit';
  // Positioned on the left side of the ESD mat
  root.position.set(-1.18, 0.008, 0.08);

  const encW = DIMENSIONS.enclosure.width;
  const encD = DIMENSIONS.enclosure.depth;
  const encH = DIMENSIONS.enclosure.height;
  const wall = DIMENSIONS.enclosure.wall;

  const pcbW = DIMENSIONS.pcb.width;
  const pcbD = DIMENSIONS.pcb.depth;
  const pcbT = DIMENSIONS.pcb.thickness;

  // Helper to convert PCB pixel coords (2048x1365) to local PCB X/Z
  const uvToXZ = (u, v) => ({
    x: (u / 2048 - 0.5) * pcbW,
    z: (v / 1365 - 0.5) * pcbD
  });

  // ------------------------------------------------------------
  // 1. ENCLOSURE BASE (Machined / Folded Aluminium Chassis)
  // ------------------------------------------------------------
  const baseGroup = new THREE.Group();
  baseGroup.name = 'EnclosureBase';
  root.add(baseGroup);

  const footH = 0.04;
  // 4 rubber feet
  const footGeo = new THREE.CylinderGeometry(0.055, 0.065, footH, 20);
  [[-0.72, -0.48], [0.72, -0.48], [-0.72, 0.48], [0.72, 0.48]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, materials.rubberBlack);
    foot.position.set(fx, footH / 2, fz);
    foot.castShadow = true;
    baseGroup.add(foot);
  });

  const floorY = footH;
  const bottomPlate = new THREE.Mesh(
    new THREE.BoxGeometry(encW, wall, encD),
    materials.darkAnodized
  );
  bottomPlate.position.set(0, floorY + wall / 2, 0);
  bottomPlate.castShadow = true;
  bottomPlate.receiveShadow = true;
  baseGroup.add(bottomPlate);

  // Side walls (lower chassis rim so PCB is clearly visible in cutaway)
  const wallH = encH - wall;
  const wallMidY = floorY + wall + wallH / 2;

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(encW, wallH * 0.72, wall), materials.darkAnodized);
  frontWall.position.set(0, floorY + wall + (wallH * 0.72) / 2, encD / 2 - wall / 2);
  frontWall.castShadow = true;
  baseGroup.add(frontWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(encW, wallH, wall), materials.darkAnodized);
  backWall.position.set(0, wallMidY, -encD / 2 + wall / 2);
  backWall.castShadow = true;
  baseGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wall, wallH * 0.75, encD - wall * 2), materials.darkAnodized);
  leftWall.position.set(-encW / 2 + wall / 2, floorY + wall + (wallH * 0.75) / 2, 0);
  leftWall.castShadow = true;
  baseGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wall, wallH * 0.75, encD - wall * 2), materials.darkAnodized);
  rightWall.position.set(encW / 2 - wall / 2, floorY + wall + (wallH * 0.75) / 2, 0);
  rightWall.castShadow = true;
  baseGroup.add(rightWall);

  // Front engraved aluminium nameplate badge
  const plateCanvas = document.createElement('canvas');
  plateCanvas.width = 512;
  plateCanvas.height = 96;
  const pctx = plateCanvas.getContext('2d');
  pctx.fillStyle = '#19212b';
  pctx.fillRect(0, 0, 512, 96);
  pctx.strokeStyle = '#00e5ff';
  pctx.lineWidth = 3;
  pctx.strokeRect(4, 4, 504, 88);
  pctx.fillStyle = '#ffffff';
  pctx.font = 'bold 28px "Inter", sans-serif';
  pctx.fillText('FLEXTRACE DIAGNOSTIC UNIT', 22, 42);
  pctx.fillStyle = '#7cd4ff';
  pctx.font = '18px "JetBrains Mono", monospace';
  pctx.fillText('RA6E2 CONTROLLER • LOOP SENSE + MOTOR DRV', 22, 74);
  const plateTex = new THREE.CanvasTexture(plateCanvas);
  plateTex.colorSpace = THREE.SRGBColorSpace;
  const frontBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 0.2),
    new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4, metalness: 0.3 })
  );
  frontBadge.position.set(0, floorY + 0.21, encD / 2 + 0.002);
  baseGroup.add(frontBadge);

  // 4x M3 Brass Standoffs
  const standoffH = 0.085;
  const standoffGeo = new THREE.CylinderGeometry(0.022, 0.022, standoffH, 6);
  const pcbBaseY = floorY + wall + standoffH;
  const pcbHoleOffsets = [
    [-pcbW / 2 + 0.05, -pcbD / 2 + 0.05],
    [pcbW / 2 - 0.05, -pcbD / 2 + 0.05],
    [-pcbW / 2 + 0.05, pcbD / 2 - 0.05],
    [pcbW / 2 - 0.05, pcbD / 2 - 0.05]
  ];
  pcbHoleOffsets.forEach(([hx, hz]) => {
    const so = new THREE.Mesh(standoffGeo, materials.brass);
    so.position.set(hx, floorY + wall + standoffH / 2, hz);
    baseGroup.add(so);
  });

  sceneManager.registerInteractive(baseGroup, 'enclosure');

  // ------------------------------------------------------------
  // 2. ENCLOSURE TOP LID (Cutaway Acrylic / Solid Aluminium)
  // ------------------------------------------------------------
  const lidGroup = new THREE.Group();
  lidGroup.name = 'EnclosureLid';
  const lidBaseY = floorY + encH;
  lidGroup.position.set(0, lidBaseY, 0);
  root.add(lidGroup);

  const lidTop = new THREE.Mesh(
    new THREE.BoxGeometry(encW + 0.01, wall, encD + 0.01),
    materials.enclosureLidGlass
  );
  lidTop.position.set(0, wall / 2, 0);
  lidGroup.add(lidTop);

  // Aluminium edge bezel frame on lid
  const frameMat = materials.aluminium;
  const fThick = 0.035;
  const fFront = new THREE.Mesh(new THREE.BoxGeometry(encW + 0.015, 0.03, fThick), frameMat);
  fFront.position.set(0, 0, encD / 2 - fThick / 2);
  const fBack = fFront.clone();
  fBack.position.z = -encD / 2 + fThick / 2;
  lidGroup.add(fFront, fBack);

  sceneManager.registerInteractive(lidGroup, 'enclosure');

  // ------------------------------------------------------------
  // 3. CUSTOM CONCEPTUAL PCB CARRIER
  // ------------------------------------------------------------
  const pcbAssembly = new THREE.Group();
  pcbAssembly.name = 'CustomPCBAssembly';
  pcbAssembly.position.set(0, pcbBaseY, 0);
  root.add(pcbAssembly);

  const pcbMesh = new THREE.Mesh(
    new THREE.BoxGeometry(pcbW, pcbT, pcbD),
    [
      materials.pcbEdge,
      materials.pcbEdge,
      materials.pcbBoard,
      materials.pcbEdge,
      materials.pcbEdge,
      materials.pcbEdge
    ]
  );
  pcbMesh.position.y = pcbT / 2;
  pcbMesh.castShadow = true;
  pcbMesh.receiveShadow = true;
  pcbAssembly.add(pcbMesh);
  sceneManager.registerInteractive(pcbMesh, 'custom-pcb');

  // Helper to create exploded-capable PCB sub-modules with vertical dashed guide lines
  const pcbModules = [];
  const registerPCBModule = (name, componentKey, u, v, explodeH, buildFn) => {
    const { x, z } = uvToXZ(u, v);
    const modGroup = new THREE.Group();
    modGroup.name = name;
    modGroup.position.set(x, pcbT, z);
    buildFn(modGroup);
    pcbAssembly.add(modGroup);
    sceneManager.registerInteractive(modGroup, componentKey);

    // Dashed vertical guide line from PCB pad to exploded height
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, pcbT, z),
      new THREE.Vector3(x, pcbT + explodeH, z)
    ]);
    const lineMat = new THREE.LineDashedMaterial({
      color: 0x5ce1e6,
      dashSize: 0.025,
      gapSize: 0.018,
      transparent: true,
      opacity: 0.0
    });
    const guideLine = new THREE.Line(lineGeo, lineMat);
    guideLine.computeLineDistances();
    pcbAssembly.add(guideLine);

    pcbModules.push({
      group: modGroup,
      baseY: pcbT,
      explodeH,
      guideLine,
      lineMat
    });
    return modGroup;
  };

  // --- Helper builders for realistic SMD & Through-Hole components ---
  const addSMDRes = (parent, x, z, rotY = 0, w = 0.032, d = 0.016) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.01, d), materials.resistorBody);
    body.position.set(x, 0.005, z);
    body.rotation.y = rotY;
    const cap1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, 0.011, d * 1.04), materials.steel);
    cap1.position.set(-w * 0.4, 0, 0);
    const cap2 = cap1.clone();
    cap2.position.x = w * 0.4;
    body.add(cap1, cap2);
    parent.add(body);
  };

  const addSMDCap = (parent, x, z, rotY = 0, w = 0.03, d = 0.016) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), materials.ceramicCap);
    body.position.set(x, 0.006, z);
    body.rotation.y = rotY;
    const cap1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.2, 0.0125, d * 1.04), materials.steel);
    cap1.position.set(-w * 0.41, 0, 0);
    const cap2 = cap1.clone();
    cap2.position.x = w * 0.41;
    body.add(cap1, cap2);
    parent.add(body);
  };

  const addICPackage = (parent, x, z, w, h, d, pinsPerSide = 4, labelText = '') => {
    const ic = new THREE.Group();
    ic.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), materials.icEpoxy);
    body.position.y = h / 2 + 0.004;
    body.castShadow = true;
    ic.add(body);

    // Gull-wing silver leads
    const pinW = 0.006;
    const pinL = 0.016;
    for (let i = 0; i < pinsPerSide; i++) {
      const t = pinsPerSide === 1 ? 0 : (i / (pinsPerSide - 1) - 0.5) * (w * 0.78);
      const pTop = new THREE.Mesh(new THREE.BoxGeometry(pinW, 0.004, pinL), materials.steel);
      pTop.position.set(t, 0.003, -d / 2 - pinL * 0.35);
      const pBot = pTop.clone();
      pBot.position.z = d / 2 + pinL * 0.35;
      ic.add(pTop, pBot);
    }

    if (labelText) {
      const lc = document.createElement('canvas');
      lc.width = 256;
      lc.height = 256;
      const lctx = lc.getContext('2d');
      lctx.fillStyle = '#15181c';
      lctx.fillRect(0, 0, 256, 256);
      lctx.fillStyle = '#d6dde5';
      lctx.font = 'bold 28px "JetBrains Mono", monospace';
      lctx.textAlign = 'center';
      const lines = labelText.split('\n');
      lines.forEach((ln, idx) => lctx.fillText(ln, 128, 96 + idx * 36));
      // Pin-1 dot
      lctx.fillStyle = '#e0e6ed';
      lctx.beginPath();
      lctx.arc(36, 36, 10, 0, Math.PI * 2);
      lctx.fill();
      const ltex = new THREE.CanvasTexture(lc);
      ltex.colorSpace = THREE.SRGBColorSpace;
      const topLbl = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.92, d * 0.92),
        new THREE.MeshBasicMaterial({ map: ltex })
      );
      topLbl.rotation.x = -Math.PI / 2;
      topLbl.position.y = h + 0.0045;
      ic.add(topLbl);
    }
    parent.add(ic);
    return ic;
  };

  const addElectrolyticCap = (parent, x, z, r = 0.036, h = 0.088) => {
    const cap = new THREE.Group();
    cap.position.set(x, 0, z);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, h, 24),
      new THREE.MeshStandardMaterial({ color: 0x162438, roughness: 0.35, metalness: 0.3 })
    );
    body.position.y = h / 2 + 0.005;
    body.castShadow = true;
    const topVent = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.003, 24), materials.aluminium);
    topVent.position.y = h + 0.005;
    cap.add(body, topVent);
    parent.add(cap);
  };

  const addTerminalBlock = (parent, x, z, pins = 4, mat = materials.connectorGreen, rotY = 0) => {
    const tb = new THREE.Group();
    tb.position.set(x, 0, z);
    tb.rotation.y = rotY;
    const pitch = 0.038;
    const bw = pins * pitch + 0.02;
    const bh = 0.072;
    const bd = 0.068;
    const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    body.position.y = bh / 2;
    body.castShadow = true;
    tb.add(body);
    for (let i = 0; i < pins; i++) {
      const px = (i - (pins - 1) / 2) * pitch;
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 12), materials.brass);
      screw.position.set(px, bh + 0.002, 0);
      tb.add(screw);
    }
    parent.add(tb);
    return tb;
  };

  // --- MODULE 1: Renesas RA6E2 MCU Section ---
  const mcuGroup = registerPCBModule('RA6E2_MCU', 'ra6e2-mcu', 840, 630, 0.44, (g) => {
    // LQFP-64 Package
    addICPackage(g, 0, 0, 0.145, 0.018, 0.145, 14, 'RENESAS\nRA6E2\nLQFP-64');
    // Left & right pins too
    for (let i = 0; i < 14; i++) {
      const t = (i / 13 - 0.5) * (0.145 * 0.78);
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.004, 0.006), materials.steel);
      pL.position.set(-0.078, 0.003, t);
      const pR = pL.clone();
      pR.position.x = 0.078;
      g.add(pL, pR);
    }
    // 12 MHz / 24 MHz Crystal Oscillator
    const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.028), materials.steel);
    xtal.position.set(-0.115, 0.007, -0.045);
    g.add(xtal);
    // Decoupling capacitors around MCU
    addSMDCap(g, -0.105, 0.03);
    addSMDCap(g, -0.105, 0.06);
    addSMDCap(g, 0.105, -0.05);
    addSMDCap(g, 0.105, 0.04);
    addSMDCap(g, 0.02, -0.105, Math.PI / 2);
    addSMDCap(g, -0.03, 0.105, Math.PI / 2);
    // SWD Debug Header (2x5)
    const swd = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.035), materials.rubberBlack);
    swd.position.set(0.08, 0.022, 0.11);
    g.add(swd);
    // Reset Tactile Button
    const btnBase = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.014, 0.038), materials.steel);
    btnBase.position.set(-0.09, 0.007, 0.11);
    const btnCap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 16), materials.rubberBlack);
    btnCap.position.set(-0.09, 0.018, 0.11);
    g.add(btnBase, btnCap);
  });

  // --- MODULE 2: Comparator & Diagnostic Fault Sensing ---
  const compGroup = registerPCBModule('ComparatorCircuit', 'comparator', 410, 845, 0.34, (g) => {
    addICPackage(g, 0.02, -0.01, 0.085, 0.016, 0.048, 7, 'COMP\nIC');
    addSMDRes(g, -0.075, -0.035);
    addSMDRes(g, -0.075, 0.0);
    addSMDRes(g, -0.075, 0.035);
    addSMDRes(g, 0.08, 0.045);
    addSMDCap(g, 0.02, 0.055);
    // TVS Protection Diodes
    const diode1 = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.016, 0.022), materials.icEpoxy);
    diode1.position.set(-0.035, 0.008, 0.05);
    const diode2 = diode1.clone();
    diode2.position.x = 0.01;
    g.add(diode1, diode2);
  });

  // --- MODULE 3: ADC Measurement Conditioning Circuit ---
  const adcGroup = registerPCBModule('ADCCircuit', 'adc-circuit', 410, 1115, 0.30, (g) => {
    addICPackage(g, 0.02, 0.0, 0.064, 0.015, 0.046, 4, 'ADC\nAMP');
    // Precision current-sense shunt resistor (larger 2512)
    const shunt = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.016, 0.028), materials.darkAnodized);
    shunt.position.set(-0.065, 0.008, -0.02);
    g.add(shunt);
    addSMDRes(g, -0.065, 0.025);
    addSMDCap(g, 0.075, -0.025);
    addSMDCap(g, 0.075, 0.02);
  });

  // --- MODULE 4: Encoder Interface (J2) ---
  const encIfGroup = registerPCBModule('EncoderInterface', 'encoder', 290, 250, 0.28, (g) => {
    // White 5-pin JST-XH connector
    const jst = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.05), materials.connectorWhite);
    jst.position.set(-0.04, 0.027, -0.02);
    g.add(jst);
    addICPackage(g, 0.06, 0.02, 0.045, 0.014, 0.035, 3, 'ESD');
    addSMDRes(g, -0.04, 0.04);
    addSMDRes(g, 0.0, 0.04);
    addSMDCap(g, 0.04, -0.035);
  });

  // --- MODULE 5: USB Communication Interface (J3) ---
  const usbGroup = registerPCBModule('USBComm', 'usb-comm', 180, 600, 0.28, (g) => {
    const usbShell = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.078), materials.steel);
    usbShell.position.set(-0.04, 0.018, 0);
    const usbTongue = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.052), materials.rubberBlack);
    usbTongue.position.set(-0.08, 0.018, 0);
    g.add(usbShell, usbTongue);
    addICPackage(g, 0.04, 0.01, 0.038, 0.012, 0.032, 3);
    addSMDRes(g, 0.04, -0.035);
  });

  // --- MODULE 6: External Cable Test Terminals (J1) ---
  const testTermGroup = registerPCBModule('CableTestTerminals', 'test-terminals', 145, 1150, 0.32, (g) => {
    addTerminalBlock(g, 0, 0, 4, materials.connectorGreen, Math.PI / 2);
  });

  // --- MODULE 7: Status OLED Display + Indicator LEDs ---
  const oledCanvas = document.createElement('canvas');
  oledCanvas.width = 256;
  oledCanvas.height = 128;
  const oledCtx = oledCanvas.getContext('2d');
  const oledTex = new THREE.CanvasTexture(oledCanvas);
  oledTex.colorSpace = THREE.SRGBColorSpace;

  const ledOkMat = new THREE.MeshStandardMaterial({
    color: 0x00ff88,
    emissive: 0x00ff88,
    emissiveIntensity: 1.8
  });
  const ledFaultMat = new THREE.MeshStandardMaterial({
    color: 0x441118,
    emissive: 0xff2244,
    emissiveIntensity: 0.05
  });
  const ledUsbMat = new THREE.MeshStandardMaterial({
    color: 0x448aff,
    emissive: 0x448aff,
    emissiveIntensity: 1.2
  });

  const oledGroup = registerPCBModule('StatusOLED', 'oled-display', 880, 220, 0.48, (g) => {
    // 0.96" OLED carrier PCB + glass screen
    const carrier = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.14), new THREE.MeshStandardMaterial({ color: 0x0f325c, roughness: 0.45 }));
    carrier.position.set(0, 0.055, 0);
    g.add(carrier);
    // 4 header pins
    for (let i = 0; i < 4; i++) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.055, 8), materials.brass);
      pin.position.set(-0.045 + i * 0.03, 0.027, -0.052);
      g.add(pin);
    }
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.21, 0.105),
      new THREE.MeshBasicMaterial({ map: oledTex })
    );
    screen.rotation.x = -Math.PI / 2;
    screen.position.set(0, 0.062, 0.006);
    g.add(screen);

    // Status LEDs (PWR / LOOP OK / FAULT / USB)
    const ledGeo = new THREE.BoxGeometry(0.024, 0.014, 0.016);
    const ledOk = new THREE.Mesh(ledGeo, ledOkMat);
    ledOk.position.set(-0.07, 0.007, 0.095);
    const ledFault = new THREE.Mesh(ledGeo, ledFaultMat);
    ledFault.position.set(0.0, 0.007, 0.095);
    const ledUsb = new THREE.Mesh(ledGeo, ledUsbMat);
    ledUsb.position.set(0.07, 0.007, 0.095);
    g.add(ledOk, ledFault, ledUsb);
  });

  // --- MODULE 8: Power Regulation Section (24V -> 5V Buck -> 3.3V LDO) ---
  const pwrGroup = registerPCBModule('PowerRegulation', 'power-reg', 1630, 280, 0.38, (g) => {
    // Shielded Buck Inductor
    const inductor = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.045, 0.085), materials.darkAnodized);
    inductor.position.set(-0.05, 0.022, -0.02);
    inductor.castShadow = true;
    g.add(inductor);
    // Buck Regulator IC
    addICPackage(g, -0.05, 0.055, 0.05, 0.016, 0.042, 4, 'BUCK');
    // Bulk Electrolytic Capacitors
    addElectrolyticCap(g, 0.075, -0.035, 0.034, 0.088);
    addElectrolyticCap(g, 0.075, 0.048, 0.028, 0.072);
    // 3.3V LDO (SOT-223)
    addICPackage(g, -0.145, 0.02, 0.052, 0.015, 0.036, 3, '3.3V');
  });

  // --- MODULE 9: Motor Driver Stage + Aluminium Heatsink ---
  const drvGroup = registerPCBModule('MotorDriver', 'motor-driver', 1630, 730, 0.46, (g) => {
    // Driver module carrier
    const drvPCB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.14), new THREE.MeshStandardMaterial({ color: 0x3b1218, roughness: 0.45 }));
    drvPCB.position.y = 0.035;
    g.add(drvPCB);
    // Blue anodized finned heatsink
    const hsBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.11), materials.heatsinkBlue);
    hsBase.position.y = 0.052;
    g.add(hsBase);
    for (let i = -3; i <= 3; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.052, 0.11), materials.heatsinkBlue);
      fin.position.set(i * 0.019, 0.084, 0);
      fin.castShadow = true;
      g.add(fin);
    }
    addElectrolyticCap(g, 0.135, -0.03, 0.032, 0.085);
    addSMDRes(g, -0.13, 0.02);
    addSMDRes(g, -0.13, -0.02);
  });

  // --- MODULE 10: Motor Out & 24V Power Input Terminals (J4) ---
  const mtrTermGroup = registerPCBModule('MotorPowerTerminals', 'motor-driver', 1730, 1140, 0.30, (g) => {
    addTerminalBlock(g, -0.05, 0, 4, materials.connectorGreen, 0);
    // DC 24V Barrel Jack
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.058, 0.095), materials.rubberBlack);
    barrel.position.set(0.085, 0.029, 0);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 16), materials.steel);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.085, 0.029, 0.048);
    g.add(barrel, ring);
  });

  // 4x PCB M3 Mounting Screws (lift even higher during exploded view)
  const screwMeshes = [];
  pcbHoleOffsets.forEach(([hx, hz]) => {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12), materials.steel);
    screw.position.set(hx, pcbT + 0.011, hz);
    pcbAssembly.add(screw);
    screwMeshes.push({ mesh: screw, baseY: pcbT + 0.011 });
  });

  // ------------------------------------------------------------
  // 4. REGISTER FLOATING COMPONENT CALLOUTS
  // ------------------------------------------------------------
  const calloutAnchors = {
    ra6e2: mcuGroup,
    comparator: compGroup,
    adc: adcGroup,
    encoderIf: encIfGroup,
    usb: usbGroup,
    testTerm: testTermGroup,
    oled: oledGroup,
    power: pwrGroup,
    motorDrv: drvGroup,
    enclosure: lidGroup
  };

  // Expose world-space port anchors for wiring connections
  const portAnchors = {
    usbPort: new THREE.Object3D(),
    testLoopPort: new THREE.Object3D(),
    encoderPort: new THREE.Object3D(),
    motorOutPort: new THREE.Object3D(),
    mcuCenter: new THREE.Object3D(),
    compCenter: new THREE.Object3D(),
    adcCenter: new THREE.Object3D(),
    drvCenter: new THREE.Object3D()
  };
  portAnchors.usbPort.position.set(-0.08, 0.02, 0);
  usbGroup.add(portAnchors.usbPort);

  portAnchors.testLoopPort.position.set(-0.04, 0.035, 0);
  testTermGroup.add(portAnchors.testLoopPort);

  portAnchors.encoderPort.position.set(-0.04, 0.03, -0.02);
  encIfGroup.add(portAnchors.encoderPort);

  portAnchors.motorOutPort.position.set(-0.05, 0.04, 0.03);
  mtrTermGroup.add(portAnchors.motorOutPort);

  portAnchors.mcuCenter.position.set(0, 0.02, 0);
  mcuGroup.add(portAnchors.mcuCenter);

  portAnchors.compCenter.position.set(0, 0.02, 0);
  compGroup.add(portAnchors.compCenter);

  portAnchors.adcCenter.position.set(0, 0.02, 0);
  adcGroup.add(portAnchors.adcCenter);

  portAnchors.drvCenter.position.set(0, 0.04, 0);
  drvGroup.add(portAnchors.drvCenter);

  // Dynamic state update methods
  let lastOledUpdate = -1;
  const updateOLED = (simState, time) => {
    // Update LEDs immediately on fault state
    if (simState.isFaultActive) {
      ledOkMat.emissiveIntensity = 0.05;
      ledFaultMat.emissiveIntensity = 3.2;
      ledFaultMat.color.setHex(0xff2244);
    } else {
      ledOkMat.emissiveIntensity = 1.6;
      ledFaultMat.emissiveIntensity = 0.04;
      ledFaultMat.color.setHex(0x441118);
    }
    ledUsbMat.emissiveIntensity = simState.running ? 0.8 + 0.8 * Math.sin(time * 18) : 0.6;

    if (time - lastOledUpdate < 0.08) return;
    lastOledUpdate = time;

    oledCtx.fillStyle = '#040911';
    oledCtx.fillRect(0, 0, 256, 128);
    oledCtx.strokeStyle = simState.isFaultActive ? '#ff3b5c' : '#00e5ff';
    oledCtx.lineWidth = 3;
    oledCtx.strokeRect(4, 4, 248, 120);

    oledCtx.fillStyle = '#00e5ff';
    oledCtx.font = 'bold 18px "JetBrains Mono", monospace';
    oledCtx.fillText('FLEXTRACE v0.1', 14, 28);

    oledCtx.fillStyle = '#ffffff';
    oledCtx.font = 'bold 30px "JetBrains Mono", monospace';
    const angStr = `${simState.angle >= 0 ? '+' : ''}${simState.angle.toFixed(1)}°`;
    oledCtx.fillText(angStr, 14, 68);

    oledCtx.font = 'bold 18px "JetBrains Mono", monospace';
    oledCtx.fillStyle = simState.isFaultActive ? '#ff3b5c' : '#00ff88';
    oledCtx.fillText(simState.isFaultActive ? 'FAULT! LOOP OPEN' : 'LOOP OK  CYC:' + simState.cycles, 14, 106);

    oledTex.needsUpdate = true;
  };

  /**
   * Apply exploded animation progress:
   * pcbExplode in [0..1] lifts PCB components & guides
   * fullExplode in [0..1] lifts enclosure lid & PCB out of enclosure base
   */
  const setExplodeProgress = (pcbExplode, fullExplode) => {
    const lidLift = fullExplode * 0.92 + pcbExplode * 0.85;
    lidGroup.position.y = lidBaseY + lidLift;

    const pcbLift = fullExplode * 0.42;
    pcbAssembly.position.y = pcbBaseY + pcbLift;

    for (const mod of pcbModules) {
      mod.group.position.y = mod.baseY + pcbExplode * mod.explodeH;
      mod.guideLine.visible = pcbExplode > 0.02;
      mod.lineMat.opacity = pcbExplode * 0.72;
    }
    for (const sc of screwMeshes) {
      sc.mesh.position.y = sc.baseY + pcbExplode * 0.56;
    }
  };

  const setCutawayLid = (isCutaway) => {
    lidTop.material = isCutaway ? materials.enclosureLidGlass : materials.enclosureLidSolid;
  };

  return {
    root,
    pcbAssembly,
    lidGroup,
    baseGroup,
    calloutAnchors,
    portAnchors,
    updateOLED,
    setExplodeProgress,
    setCutawayLid
  };
}
