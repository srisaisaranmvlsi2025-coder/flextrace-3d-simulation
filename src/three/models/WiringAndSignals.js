import * as THREE from 'three';
import { SIGNAL_COLORS } from '../../config/specs.js';

/**
 * Physical Interconnect Harnesses + Animated Electrical Signal Flow Pulses
 * Demonstrates all 5 required signal & power paths accurately:
 * 1. Encoder -> RA6E2 MCU (Cyan)
 * 2. Cable Diagnostic Loop -> Comparator -> MCU (Emerald / Red on Fault)
 * 3. ADC Measurement Circuit -> MCU (Violet)
 * 4. MCU -> Motor Driver -> Motor (Orange - mechanically drives fixture, carries NO diagnostic current)
 * 5. MCU -> USB -> Laptop (Blue)
 */
export function createWiringAndSignals(scene, enclosureUnit, fixtureUnit, laptopUnit) {
  const group = new THREE.Group();
  group.name = 'WiringAndSignals';
  scene.add(group);

  // External 24V Power Adapter brick sitting behind enclosure
  const psuGroup = new THREE.Group();
  const psuBrick = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.16, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.7 })
  );
  psuBrick.position.set(-1.68, 0.088, -0.45);
  psuBrick.castShadow = true;
  const psuLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.015, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x00ff88 })
  );
  psuLed.position.set(-1.55, 0.17, -0.40);
  psuGroup.add(psuBrick, psuLed);
  group.add(psuGroup);

  const worldPos = (obj) => {
    obj.updateWorldMatrix(true, false);
    const v = new THREE.Vector3();
    obj.getWorldPosition(v);
    return v;
  };

  // Build physical external cables + glowing animated signal pipes
  const harnessMat = (hex) =>
    new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, metalness: 0.1 });

  // External physical cable tubes (rebuilt if exploded/moved, or built after initial layout)
  scene.updateMatrixWorld(true);

  const makeCurveFromAnchors = (pts) => new THREE.CatmullRomCurve3(pts);

  // Anchor points
  const encOut = worldPos(fixtureUnit.portAnchors.encoderPort);
  const encIn = worldPos(enclosureUnit.portAnchors.encoderPort);

  const loopOut = worldPos(fixtureUnit.portAnchors.fixedBreakoutPort);
  const loopIn = worldPos(enclosureUnit.portAnchors.testLoopPort);

  const mtrOut = worldPos(enclosureUnit.portAnchors.motorOutPort);
  const mtrIn = worldPos(fixtureUnit.portAnchors.motorWirePort);

  const usbOut = worldPos(enclosureUnit.portAnchors.usbPort);
  const usbIn = worldPos(laptopUnit.usbPortAnchor);

  const mcuPt = worldPos(enclosureUnit.portAnchors.mcuCenter);
  const compPt = worldPos(enclosureUnit.portAnchors.compCenter);
  const adcPt = worldPos(enclosureUnit.portAnchors.adcCenter);
  const drvPt = worldPos(enclosureUnit.portAnchors.drvCenter);

  // 1. Physical Harnesses sitting naturally on the ESD mat
  const addPhysicalCable = (pts, radius, colorHex) => {
    const curve = makeCurveFromAnchors(pts);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, radius, 10, false), harnessMat(colorHex));
    mesh.castShadow = true;
    group.add(mesh);
    return curve;
  };

  // Encoder shielded cable (Fixture Encoder -> Enclosure J2)
  const encCurve = addPhysicalCable(
    [
      encOut,
      new THREE.Vector3(encOut.x - 0.35, 0.55, encOut.z - 0.35),
      new THREE.Vector3(0.05, 0.04, -0.58),
      new THREE.Vector3(-1.1, 0.04, -0.55),
      new THREE.Vector3(encIn.x - 0.12, encIn.y + 0.02, -0.45),
      encIn
    ],
    0.017,
    0x1b2634
  );

  // Cable Diagnostic Loopback Harness (Fixed Breakout -> Enclosure J1)
  const diagExtCurve = addPhysicalCable(
    [
      loopOut,
      new THREE.Vector3(loopOut.x - 0.18, 0.05, 0.42),
      new THREE.Vector3(-0.35, 0.03, 0.56),
      new THREE.Vector3(loopIn.x - 0.08, 0.05, 0.56),
      loopIn
    ],
    0.019,
    0x173a2c
  );

  // Motor Power Harness (Enclosure J4 -> Fixture Motor)
  const motorExtCurve = addPhysicalCable(
    [
      mtrOut,
      new THREE.Vector3(mtrOut.x + 0.05, 0.03, 0.68),
      new THREE.Vector3(0.45, 0.03, 0.72),
      new THREE.Vector3(1.55, 0.03, 0.58),
      new THREE.Vector3(mtrIn.x + 0.18, 0.12, 0.25),
      mtrIn
    ],
    0.022,
    0x332215
  );

  // USB-C Telemetry Cable (Enclosure J3 -> Laptop)
  const usbCurve = addPhysicalCable(
    [
      usbOut,
      new THREE.Vector3(usbOut.x - 0.28, usbOut.y, usbOut.z - 0.04),
      new THREE.Vector3(-2.15, 0.03, -0.18),
      new THREE.Vector3(-2.0, 0.03, -0.82),
      usbIn
    ],
    0.016,
    0x1b2436
  );

  // 24V PSU to Enclosure Barrel Jack
  addPhysicalCable(
    [
      new THREE.Vector3(-1.45, 0.08, -0.45),
      new THREE.Vector3(-0.95, 0.04, -0.35),
      new THREE.Vector3(mtrOut.x + 0.12, 0.16, mtrOut.z)
    ],
    0.018,
    0x16181c
  );

  // 2. Signal Flow Animated Beams & Traveling Pulses (On-PCB + Inter-Unit)
  const signalGroup = new THREE.Group();
  signalGroup.name = 'SignalFlowAnimations';
  group.add(signalGroup);

  const signalTracks = [];

  const addSignalTrack = (id, pts, colorHex, speed = 0.55, count = 4, tubeRadius = 0.008) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.42
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, tubeRadius, 8, false), tubeMat);
    signalGroup.add(tube);

    const particles = [];
    const pGeo = new THREE.SphereGeometry(tubeRadius * 2.5, 12, 12);
    const pMat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      signalGroup.add(m);
      particles.push({ mesh: m, phase: i / count });
    }

    signalTracks.push({ id, curve, tubeMat, pMat, particles, speed });
  };

  // Path 1: Encoder -> PCB Encoder Interface -> RA6E2 MCU (Cyan)
  addSignalTrack(
    'encoder',
    [...encCurve.getPoints(12), new THREE.Vector3(mcuPt.x - 0.08, mcuPt.y + 0.04, mcuPt.z - 0.06)],
    SIGNAL_COLORS.encoder,
    0.45,
    5
  );

  // Path 2: Cable Diagnostic Loop -> Comparator -> RA6E2 MCU (Emerald / Red on Fault)
  addSignalTrack(
    'diagnostic',
    [
      ...diagExtCurve.getPoints(10),
      new THREE.Vector3(compPt.x, compPt.y + 0.04, compPt.z),
      new THREE.Vector3(mcuPt.x - 0.08, mcuPt.y + 0.04, mcuPt.z + 0.04)
    ],
    SIGNAL_COLORS.diagnostic,
    0.65,
    6
  );

  // Path 3: ADC Measurement Circuit -> RA6E2 MCU (Violet)
  addSignalTrack(
    'adc',
    [
      new THREE.Vector3(loopIn.x, loopIn.y + 0.03, loopIn.z),
      new THREE.Vector3(adcPt.x, adcPt.y + 0.05, adcPt.z),
      new THREE.Vector3(mcuPt.x - 0.04, mcuPt.y + 0.05, mcuPt.z + 0.07)
    ],
    SIGNAL_COLORS.adc,
    0.55,
    3
  );

  // Path 4: RA6E2 MCU -> Motor Driver -> Motor (Orange)
  addSignalTrack(
    'motor',
    [
      new THREE.Vector3(mcuPt.x + 0.08, mcuPt.y + 0.05, mcuPt.z + 0.02),
      new THREE.Vector3(drvPt.x, drvPt.y + 0.05, drvPt.z),
      ...motorExtCurve.getPoints(10)
    ],
    SIGNAL_COLORS.motor,
    0.48,
    5
  );

  // Path 5: RA6E2 MCU -> USB -> Laptop (Blue)
  addSignalTrack(
    'usb',
    [
      new THREE.Vector3(mcuPt.x - 0.09, mcuPt.y + 0.04, mcuPt.z),
      ...usbCurve.getPoints(10)
    ],
    SIGNAL_COLORS.usb,
    0.52,
    4
  );

  let enabled = true;
  const tmpPt = new THREE.Vector3();

  const update = (dt, simState) => {
    signalGroup.visible = enabled;
    if (!enabled) return;

    const speedFactor = simState.running ? 1.0 : 0.35;

    for (const track of signalTracks) {
      // Diagnostic path flashes Crimson on fault!
      if (track.id === 'diagnostic') {
        const targetCol = simState.isFaultActive ? SIGNAL_COLORS.fault : SIGNAL_COLORS.diagnostic;
        track.tubeMat.color.setHex(targetCol);
        track.pMat.color.setHex(targetCol);
      }

      for (const p of track.particles) {
        p.phase = (p.phase + dt * track.speed * speedFactor) % 1;
        track.curve.getPointAt(p.phase, tmpPt);
        p.mesh.position.copy(tmpPt);
      }
    }
  };

  const setSignalsEnabled = (val) => {
    enabled = val;
    signalGroup.visible = val;
  };

  return {
    group,
    update,
    setSignalsEnabled
  };
}
