import * as THREE from 'three';
import { DIMENSIONS } from '../../config/specs.js';

/**
 * Mechanical Cable Testing Fixture:
 * - CNC Aluminium Baseplate (280 x 160 x 8 mm) with engraved angle protractor
 * - Fixed Cable Clamp + Stationary Breakout Block
 * - Geared Servo/Stepper Motor + L-Bracket
 * - Rotary Shaft + Coupler + Pillow Bearing
 * - Incremental Rotary Encoder + Mounting Bracket
 * - Rotating Cable Clamp + Loopback Jumper Cap (joins Core 1 & Core 2)
 * - Real-time Deforming Flexible Multi-Core Cable Under Test (with Jacket Cutaway showing 2 active cores + spare cores)
 */
export function createTestFixture(materials, sceneManager) {
  const root = new THREE.Group();
  root.name = 'MechanicalTestFixture';
  // Positioned on center-right of ESD bench mat
  root.position.set(1.05, 0.008, 0.05);

  const bpW = DIMENSIONS.baseplate.width;     // 2.80
  const bpD = DIMENSIONS.baseplate.depth;     // 1.60
  const bpT = DIMENSIONS.baseplate.thickness; // 0.08

  // ------------------------------------------------------------
  // 1. CNC ALUMINIUM BASEPLATE
  // ------------------------------------------------------------
  const baseplateGroup = new THREE.Group();
  baseplateGroup.name = 'BaseplateGroup';
  root.add(baseplateGroup);

  const footH = 0.032;
  const footGeo = new THREE.CylinderGeometry(0.055, 0.062, footH, 20);
  [[-1.22, -0.64], [1.22, -0.64], [-1.22, 0.64], [1.22, 0.64]].forEach(([fx, fz]) => {
    const f = new THREE.Mesh(footGeo, materials.rubberBlack);
    f.position.set(fx, footH / 2, fz);
    baseplateGroup.add(f);
  });

  const plateY = footH + bpT / 2;
  const topY = footH + bpT;
  const plateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(bpW, bpT, bpD),
    [
      materials.aluminium,
      materials.aluminium,
      materials.baseplateTop,
      materials.aluminium,
      materials.aluminium,
      materials.aluminium
    ]
  );
  plateMesh.position.y = plateY;
  plateMesh.castShadow = true;
  plateMesh.receiveShadow = true;
  baseplateGroup.add(plateMesh);

  // Corner M4 mounting bolts
  [[-1.3, -0.71], [1.3, -0.71], [-1.3, 0.71], [1.3, 0.71]].forEach(([bx, bz]) => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 12), materials.steel);
    bolt.position.set(bx, topY + 0.008, bz);
    baseplateGroup.add(bolt);
  });
  sceneManager.registerInteractive(baseplateGroup, 'baseplate');

  // Cable centerline height above topY
  const cableAxisY = topY + 0.34;
  const fixedClampX = -0.92;
  const rotPivotX = 0.74; // matches protractor center on texture (775/1024 -> +0.72..+0.74)

  // ------------------------------------------------------------
  // 2. FIXED CABLE CLAMP + STATIONARY BREAKOUT TERMINAL
  // ------------------------------------------------------------
  const fixedClampGroup = new THREE.Group();
  fixedClampGroup.name = 'FixedCableClamp';
  fixedClampGroup.position.set(fixedClampX, topY, 0);
  root.add(fixedClampGroup);

  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.34), materials.darkAnodized);
  pedBase.position.y = 0.0175;
  pedBase.castShadow = true;
  fixedClampGroup.add(pedBase);

  const pedPillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.18), materials.darkAnodized);
  pedPillar.position.y = 0.175;
  pedPillar.castShadow = true;
  fixedClampGroup.add(pedPillar);

  // Two-piece saddle clamp + rubber strain relief boot
  const lowerSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.2), materials.aluminium);
  lowerSaddle.position.y = 0.315;
  const upperSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.2), materials.aluminium);
  upperSaddle.position.y = 0.375;
  upperSaddle.castShadow = true;
  fixedClampGroup.add(lowerSaddle, upperSaddle);

  // M3 Socket cap bolts on clamp
  [[-0.055, -0.068], [-0.055, 0.068], [0.055, -0.068], [0.055, 0.068]].forEach(([sx, sz]) => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.025, 12), materials.steel);
    bolt.position.set(sx, 0.408, sz);
    fixedClampGroup.add(bolt);
  });

  // Strain relief boot extending toward flex zone
  const strainBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.11, 20), materials.rubberBlack);
  strainBoot.rotation.z = Math.PI / 2;
  strainBoot.position.set(0.12, 0.34, 0);
  fixedClampGroup.add(strainBoot);

  // Stationary Test Breakout Terminal Block (connects Core 1 & Core 2 to FlexTrace PCB)
  const breakoutBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.18), materials.darkAnodized);
  breakoutBox.position.set(-0.22, 0.08, 0.12);
  breakoutBox.castShadow = true;
  const breakoutTerm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.09), materials.connectorGreen);
  breakoutTerm.position.set(-0.22, 0.15, 0.12);
  fixedClampGroup.add(breakoutBox, breakoutTerm);

  // Short breakout tail from clamp rear into breakout block
  const tailCable = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 16), materials.cableJacket);
  tailCable.rotation.z = Math.PI / 2;
  tailCable.position.set(-0.18, 0.34, 0);
  fixedClampGroup.add(tailCable);

  const fixedBreakoutPort = new THREE.Object3D();
  fixedBreakoutPort.position.set(-0.28, 0.15, 0.12);
  fixedClampGroup.add(fixedBreakoutPort);

  sceneManager.registerInteractive(fixedClampGroup, 'fixed-clamp');

  // ------------------------------------------------------------
  // 3. GEARED MOTOR + L-BRACKET + SHAFT + ENCODER ASSEMBLY
  // ------------------------------------------------------------
  const driveTrainGroup = new THREE.Group();
  driveTrainGroup.name = 'MotorAndEncoderDrive';
  driveTrainGroup.position.set(rotPivotX, topY, 0);
  root.add(driveTrainGroup);

  // Vertical rotary axis alignment!
  // Let's orient the rotary shaft vertically around Y at rotPivotX so the rotating clamp swings horizontally
  // across the engraved protractor dial (-120° to +120°)! That makes the protractor dial & cable flexing
  // dramatically visible from every 3D camera angle!
  // Wait: let's double check!
  // If the rotary shaft axis is vertical (Y-axis) at (rotPivotX, topY, 0):
  // - The protractor engraved on the baseplate around (rotPivotX, 0) aligns 1:1 with the rotating arm!
  // - Below/above or coupled coaxially:
  //   - Bottom/Side: Geared Motor mounted vertically under/beside a raised drive bridge OR upright motor beneath/behind a precision bearing turret, driving the vertical shaft + rotary arm at cableAxisY, with the Incremental Rotary Encoder mounted coaxially on top/bottom of the shaft!
  //   - Even cleaner & super realistic like an industrial lab rig:
  //     An upright aluminium Motor & Bearing Turret at (rotPivotX, topY, 0):
  //     - Lower flanged L-bracket + NEMA-17 Geared Servo/Stepper mounted vertically inside an open rigid frame so you can see the motor body, cooling fins, and mounting screws!
  //     - Flexible jaw shaft coupler visible in the open window between motor shaft and upper pillow-block bearing!
  //     - Vertical stainless steel rotary shaft extending up through the bearing to the Rotating Cable Clamp Arm (at y = 0.34 above baseplate, matching the fixed clamp height!).
  //     - On the rear/top extension (or upper encoder bridge bracket directly above the hub), the Incremental Rotary Encoder (38mm anodized cylinder) couples coaxially to the shaft so you clearly see the encoder, its bracket, and its shaft rotating synchronously!
  // That looks SO clean, industrial, and geometrically matches the horizontal protractor on the baseplate!

  // Open-frame machined aluminium Drive Turret / Motor Mounting Bracket
  const motorBracket = new THREE.Group();
  motorBracket.name = 'MotorMountingBracket';
  driveTrainGroup.add(motorBracket);

  const turretBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.42), materials.darkAnodized);
  turretBase.position.y = 0.015;
  turretBase.castShadow = true;
  motorBracket.add(turretBase);

  // 4 corner pillars forming an open inspection cage around motor + coupler + bearing
  const pillarH = 0.25;
  [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(([px, pz]) => {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, pillarH, 16), materials.steel);
    pil.position.set(px, 0.03 + pillarH / 2, pz);
    pil.castShadow = true;
    motorBracket.add(pil);
  });

  // Top bearing plate of motor bracket
  const bearingPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.028, 0.42), materials.aluminium);
  bearingPlate.position.y = 0.03 + pillarH + 0.014;
  bearingPlate.castShadow = true;
  motorBracket.add(bearingPlate);

  // Geared Servo / Stepper Motor sitting on bottom plate inside the open cage
  const motorGroup = new THREE.Group();
  motorGroup.name = 'GearedMotor';
  motorGroup.position.set(0, 0.03, 0);
  driveTrainGroup.add(motorGroup);

  const motorBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), materials.darkAnodized);
  motorBody.position.y = 0.08;
  motorBody.castShadow = true;
  motorGroup.add(motorBody);

  // Planetary gearbox cylindrical nose
  const gearbox = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.055, 24), materials.aluminium);
  gearbox.position.y = 0.185;
  motorGroup.add(gearbox);

  // Motor power connector port on side
  const motorPortHousing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.07), materials.connectorWhite);
  motorPortHousing.position.set(0.135, 0.06, 0);
  motorGroup.add(motorPortHousing);

  const motorWirePort = new THREE.Object3D();
  motorWirePort.position.set(0.16, 0.06, 0);
  motorGroup.add(motorWirePort);

  // Flexible Jaw Shaft Coupler visible between gearbox and top bearing plate
  const coupler = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.065, 20), materials.aluminium);
  coupler.position.y = 0.245;
  const couplerSpider = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 12), new THREE.MeshStandardMaterial({ color: 0xd63031, roughness: 0.6 }));
  couplerSpider.position.y = 0.245;
  motorGroup.add(coupler, couplerSpider);

  sceneManager.registerInteractive(motorGroup, 'motor');
  sceneManager.registerInteractive(motorBracket, 'motor');

  // ------------------------------------------------------------
  // 4. ROTATING SHAFT & ROTATING CABLE CLAMP + LOOPBACK JUMPER
  // ------------------------------------------------------------
  const rotaryAssembly = new THREE.Group();
  rotaryAssembly.name = 'RotaryShaftAndClamp';
  rotaryAssembly.position.set(0, 0, 0);
  driveTrainGroup.add(rotaryAssembly);

  // Vertical stainless rotary shaft from coupler through bearing to clamp & encoder
  const shaftMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 20), materials.steel);
  shaftMesh.position.y = 0.42;
  rotaryAssembly.add(shaftMesh);

  // Rotating pointer arrow hovering just above the baseplate protractor
  const pointerArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.022), new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x005577, roughness: 0.35 }));
  pointerArm.position.set(-0.22, 0.33, 0);
  rotaryAssembly.add(pointerArm);

  // Rotating Cable Clamp Saddle mounted at cableAxisY offset (-0.18 along -X at 0°)
  const rotClampGroup = new THREE.Group();
  rotClampGroup.name = 'RotatingCableClamp';
  rotClampGroup.position.set(-0.16, 0.34, 0);
  rotaryAssembly.add(rotClampGroup);

  const hubCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.07, 24), materials.darkAnodized);
  hubCollar.position.set(0.16, 0, 0);
  rotClampGroup.add(hubCollar);

  const rotArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.14), materials.aluminium);
  rotArm.position.set(0.06, -0.025, 0);
  rotArm.castShadow = true;
  rotClampGroup.add(rotArm);

  const rotSaddleLower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.15), materials.darkAnodized);
  rotSaddleLower.position.set(-0.02, 0.01, 0);
  const rotSaddleUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.038, 0.15), materials.aluminium);
  rotSaddleUpper.position.set(-0.02, 0.056, 0);
  rotSaddleUpper.castShadow = true;
  rotClampGroup.add(rotSaddleLower, rotSaddleUpper);

  // Clamp bolts
  [[-0.06, -0.048], [-0.06, 0.048], [0.02, -0.048], [0.02, 0.048]].forEach(([bx, bz]) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.02, 10), materials.steel);
    b.position.set(bx, 0.082, bz);
    rotClampGroup.add(b);
  });

  // Rotating-End Loopback Jumper Cap (visibly bridges Core 1 <-> Core 2)
  const jumperCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.055, 0.095),
    new THREE.MeshStandardMaterial({ color: 0x00a86b, roughness: 0.4, metalness: 0.15 })
  );
  jumperCap.position.set(0.085, 0.035, 0);
  rotClampGroup.add(jumperCap);

  // Copper/emerald U-loop jumper wire visible on top of jumperCap
  const uCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.065, 0.055, -0.022),
    new THREE.Vector3(0.115, 0.072, -0.016),
    new THREE.Vector3(0.115, 0.072, 0.016),
    new THREE.Vector3(0.065, 0.055, 0.022)
  ]);
  const jumperBridgeMat = new THREE.MeshStandardMaterial({
    color: 0x00ff88,
    emissive: 0x00ff88,
    emissiveIntensity: 0.65,
    metalness: 0.4,
    roughness: 0.3
  });
  const jumperWire = new THREE.Mesh(new THREE.TubeGeometry(uCurve, 16, 0.008, 8, false), jumperBridgeMat);
  rotClampGroup.add(jumperWire);

  // Anchor representing cable attachment tip on rotating clamp
  const cableRotTip = new THREE.Object3D();
  cableRotTip.position.set(-0.09, 0.03, 0);
  rotClampGroup.add(cableRotTip);

  sceneManager.registerInteractive(rotClampGroup, 'rotating-clamp');

  // ------------------------------------------------------------
  // 5. INCREMENTAL ROTARY ENCODER + BRIDGE MOUNTING BRACKET
  // ------------------------------------------------------------
  const encoderGroup = new THREE.Group();
  encoderGroup.name = 'IncrementalEncoder';
  driveTrainGroup.add(encoderGroup);

  // Static U-shaped Encoder Mounting Bracket spanning over the rotating clamp hub
  const encBracketL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.08), materials.darkAnodized);
  encBracketL.position.set(0, 0.43, -0.20);
  const encBracketR = encBracketL.clone();
  encBracketR.position.z = 0.20;
  const encBracketTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.48), materials.darkAnodized);
  encBracketTop.position.set(0, 0.55, 0);
  encBracketTop.castShadow = true;
  encoderGroup.add(encBracketL, encBracketR, encBracketTop);

  // Anodized 38mm Optical Incremental Encoder Body
  const encBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.15, 28),
    new THREE.MeshStandardMaterial({ color: 0x1e2c3a, metalness: 0.72, roughness: 0.32 })
  );
  encBody.position.set(0, 0.64, 0);
  encBody.castShadow = true;
  encoderGroup.add(encBody);

  // Silver encoder mounting flange + rotating optical disc indicator cap
  const encFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 28), materials.aluminium);
  encFlange.position.set(0, 0.57, 0);
  encoderGroup.add(encFlange);

  const encCableGland = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 12), materials.rubberBlack);
  encCableGland.rotation.z = Math.PI / 2;
  encCableGland.position.set(-0.16, 0.65, 0);
  encoderGroup.add(encCableGland);

  const encoderPort = new THREE.Object3D();
  encoderPort.position.set(-0.19, 0.65, 0);
  encoderGroup.add(encoderPort);

  sceneManager.registerInteractive(encoderGroup, 'encoder');

  // ------------------------------------------------------------
  // 6. DYNAMICALLY DEFORMING FLEXIBLE MULTI-CORE CABLE UNDER TEST
  // ------------------------------------------------------------
  const cableGroup = new THREE.Group();
  cableGroup.name = 'FlexibleTestCable';
  root.add(cableGroup);

  const cableSegs = 36;
  const cableOuterMat = materials.cableJacket;
  const cableCutMat = materials.cableJacketCutaway;

  // Dynamic mesh geometries rebuilt smoothly per angle change
  let outerCableMesh = new THREE.Mesh(new THREE.BufferGeometry(), cableOuterMat);
  outerCableMesh.castShadow = true;
  cableGroup.add(outerCableMesh);

  // Internal 2 active test cores (Core 1 = Emerald/Red-striped, Core 2 = Cyan/Copper) + 2 spare cores
  const core1Mat = new THREE.MeshStandardMaterial({
    color: 0x00ff88,
    emissive: 0x00aa55,
    emissiveIntensity: 0.45,
    roughness: 0.35
  });
  const core2Mat = new THREE.MeshStandardMaterial({
    color: 0x38d9a9,
    emissive: 0x008855,
    emissiveIntensity: 0.45,
    roughness: 0.35
  });
  const spareCoreMat = new THREE.MeshStandardMaterial({ color: 0x74808c, roughness: 0.6 });

  const core1Mesh = new THREE.Mesh(new THREE.BufferGeometry(), core1Mat);
  const core2Mesh = new THREE.Mesh(new THREE.BufferGeometry(), core2Mat);
  const spare1Mesh = new THREE.Mesh(new THREE.BufferGeometry(), spareCoreMat);
  const spare2Mesh = new THREE.Mesh(new THREE.BufferGeometry(), spareCoreMat);
  cableGroup.add(core1Mesh, core2Mesh, spare1Mesh, spare2Mesh);

  // Fault micro-arc / stress highlight sphere at peak bend zone
  const faultStressMat = new THREE.MeshBasicMaterial({
    color: 0xff3b5c,
    transparent: true,
    opacity: 0.0
  });
  const faultHighlight = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), faultStressMat);
  cableGroup.add(faultHighlight);

  sceneManager.registerInteractive(cableGroup, 'test-cable');

  let lastCableAngle = NaN;
  let lastCutaway = false;

  const updateCableDeformation = (angleDeg, isFaultActive, force = false) => {
    // Update fault color feedback on jumper & active cores
    if (isFaultActive) {
      core1Mat.color.setHex(0xff3b5c);
      core1Mat.emissive.setHex(0xff2244);
      core1Mat.emissiveIntensity = 1.6;
      core2Mat.color.setHex(0xff6b81);
      core2Mat.emissive.setHex(0xff2244);
      core2Mat.emissiveIntensity = 1.3;
      jumperBridgeMat.color.setHex(0xff3b5c);
      jumperBridgeMat.emissive.setHex(0xff2244);
      faultStressMat.opacity = 0.72;
    } else {
      core1Mat.color.setHex(0x00ff88);
      core1Mat.emissive.setHex(0x00aa55);
      core1Mat.emissiveIntensity = 0.45;
      core2Mat.color.setHex(0x38d9a9);
      core2Mat.emissive.setHex(0x008855);
      core2Mat.emissiveIntensity = 0.45;
      jumperBridgeMat.color.setHex(0x00ff88);
      jumperBridgeMat.emissive.setHex(0x00ff88);
      faultStressMat.opacity = 0.0;
    }

    if (!force && Math.abs(angleDeg - lastCableAngle) < 0.05) return;
    lastCableAngle = angleDeg;

    const rad = (angleDeg * Math.PI) / 180;
    // Rotate the shaft & clamp around Y (clockwise looking down = negative Y rotation)
    rotaryAssembly.rotation.y = -rad;

    // Fixed end starts at strain relief exit
    const p0 = new THREE.Vector3(fixedClampX + 0.17, cableAxisY, 0);
    // Moving end is at cableRotTip relative to rotPivotX, rotated by -rad
    const armOffset = new THREE.Vector3(-0.25, 0.03, 0);
    armOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -rad);
    const p3 = new THREE.Vector3(rotPivotX + armOffset.x, cableAxisY + 0.02, armOffset.z);

    // Tangent vectors: fixed end points +X; rotating end points along rotated arm
    const t0 = new THREE.Vector3(0.45, 0, 0);
    const tEndDir = new THREE.Vector3(-1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rad);

    // Realistic flex bowing: when arm rotates, slack produces subtle outward arc
    const bowZ = Math.sin(-rad) * 0.18;
    const p1 = new THREE.Vector3(
      THREE.MathUtils.lerp(p0.x, p3.x, 0.34),
      cableAxisY + 0.025 + Math.abs(Math.sin(rad)) * 0.035,
      bowZ * 0.45
    );
    const p2 = new THREE.Vector3(
      p3.x + tEndDir.x * 0.34,
      cableAxisY + 0.025 + Math.abs(Math.sin(rad)) * 0.04,
      p3.z + tEndDir.z * 0.34
    );

    const mainCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);

    // Rebuild outer jacket geometry
    outerCableMesh.geometry.dispose();
    outerCableMesh.geometry = new THREE.TubeGeometry(mainCurve, cableSegs, 0.048, 16, false);

    // Build twisted internal cores along the curve
    const buildOffsetCore = (mesh, phaseOffset, radiusOffset = 0.017) => {
      const pts = [];
      for (let i = 0; i <= cableSegs; i++) {
        const u = i / cableSegs;
        const pt = mainCurve.getPoint(u);
        const tangent = mainCurve.getTangent(u);
        const up = new THREE.Vector3(0, 1, 0);
        const binorm = new THREE.Vector3().crossVectors(tangent, up).normalize();
        const norm = new THREE.Vector3().crossVectors(binorm, tangent).normalize();
        const twistAngle = u * Math.PI * 5 + phaseOffset + rad * 0.65 * u;
        pt.addScaledVector(binorm, Math.cos(twistAngle) * radiusOffset);
        pt.addScaledVector(norm, Math.sin(twistAngle) * radiusOffset);
        pts.push(pt);
      }
      mesh.geometry.dispose();
      mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), cableSegs, 0.0095, 8, false);
    };

    buildOffsetCore(core1Mesh, 0);
    buildOffsetCore(core2Mesh, Math.PI);
    buildOffsetCore(spare1Mesh, Math.PI * 0.5);
    buildOffsetCore(spare2Mesh, Math.PI * 1.5);

    // Position stress highlight near maximum bend region (u ~ 0.68)
    const stressPt = mainCurve.getPoint(0.68);
    faultHighlight.position.copy(stressPt);
  };

  const setCableCutaway = (enabled) => {
    lastCutaway = enabled;
    outerCableMesh.material = enabled ? cableCutMat : cableOuterMat;
    core1Mesh.visible = enabled;
    core2Mesh.visible = enabled;
    spare1Mesh.visible = enabled;
    spare2Mesh.visible = enabled;
  };

  // Exploded assembly offsets for the Mechanical Fixture
  const setExplodeProgress = (fullExplode) => {
    fixedClampGroup.position.y = topY + fullExplode * 0.36;
    motorGroup.position.y = 0.03 + fullExplode * 0.16;
    motorBracket.position.y = fullExplode * 0.42;
    rotaryAssembly.position.y = fullExplode * 0.65;
    encoderGroup.position.y = fullExplode * 0.98;
    cableGroup.position.y = fullExplode * 0.52;
  };

  // Initial pose
  setCableCutaway(false);
  updateCableDeformation(0, false, true);

  const calloutAnchors = {
    baseplate: plateMesh,
    fixedClamp: upperSaddle,
    rotatingClamp: rotSaddleUpper,
    cable: faultHighlight,
    motor: motorBody,
    encoder: encBody
  };

  const portAnchors = {
    fixedBreakoutPort,
    motorWirePort,
    encoderPort
  };

  return {
    root,
    calloutAnchors,
    portAnchors,
    updateCableDeformation,
    setCableCutaway,
    setExplodeProgress
  };
}
