import * as THREE from 'three';
import './styles/main.css';
import { COMPONENT_INFO } from './config/specs.js';
import { createMaterialLibrary } from './three/materials.js';
import { SceneManager } from './three/SceneManager.js';
import { createLabEnvironment } from './three/models/LabEnvironment.js';
import { createEnclosureAndPCB } from './three/models/EnclosureAndPCB.js';
import { createTestFixture } from './three/models/TestFixture.js';
import { createLaptopUnit } from './three/models/LaptopUnit.js';
import { createWiringAndSignals } from './three/models/WiringAndSignals.js';
import { SimulationEngine } from './simulation/SimulationEngine.js';
import { DashboardUI } from './ui/Dashboard.js';
import { PresentationController } from './ui/PresentationController.js';
import { VideoExporter } from './ui/VideoExporter.js';

// ------------------------------------------------------------
// 1. INITIALIZE CORE SYSTEMS
// ------------------------------------------------------------
const canvasContainer = document.getElementById('canvas-container');
const labelsLayer = document.getElementById('labels-layer');

const sim = new SimulationEngine();
const dashboard = new DashboardUI(sim);

const selectComponent = (key) => {
  const info = COMPONENT_INFO[key];
  if (!info) return;
  const card = document.getElementById('inspector-card');
  card.innerHTML = `
    <div class="insp-cat">${info.category}</div>
    <div class="insp-title">${info.title}</div>
    <div class="insp-sub">${info.summary}</div>
    <ul class="insp-specs">${info.specs.map((s) => `<li>${s}</li>`).join('')}</ul>
  `;
};

const sceneManager = new SceneManager(canvasContainer, labelsLayer, selectComponent);
const materials = createMaterialLibrary();

// ------------------------------------------------------------
// 2. BUILD 3D PROTOTYPE ASSEMBLIES
// ------------------------------------------------------------
const labEnv = createLabEnvironment(materials);
sceneManager.scene.add(labEnv);

const enclosureUnit = createEnclosureAndPCB(materials, sceneManager);
sceneManager.scene.add(enclosureUnit.root);

const fixtureUnit = createTestFixture(materials, sceneManager);
sceneManager.scene.add(fixtureUnit.root);

const laptopUnit = createLaptopUnit(materials, sceneManager);
sceneManager.scene.add(laptopUnit.root);

const wiring = createWiringAndSignals(sceneManager.scene, enclosureUnit, fixtureUnit, laptopUnit);

// ------------------------------------------------------------
// 3. FLOATING ENGINEERING CALLOUTS
// ------------------------------------------------------------
let currentView = 'complete';
let currentPcbExplode = 0;
let targetPcbExplode = 0;
let currentFullExplode = 0;
let targetFullExplode = 0;

const showSystemLabels = () =>
  currentView === 'complete' ||
  currentView === 'mechanical' ||
  currentView === 'exploded-full' ||
  currentView === 'connections';

const showPcbLabels = () =>
  currentView === 'pcb-exploded' ||
  currentView === 'pcb-top' ||
  currentView === 'exploded-full' ||
  currentView === 'connections' ||
  currentPcbExplode > 0.25;

// System-level callouts
sceneManager.addCallout({
  obj: enclosureUnit.calloutAnchors.enclosure,
  offset: new THREE.Vector3(0, 0.14, 0),
  label: 'Portable Enclosure (Cutaway)',
  componentKey: 'enclosure',
  visibleFn: () => showSystemLabels() && !showPcbLabels()
});
sceneManager.addCallout({
  obj: fixtureUnit.calloutAnchors.baseplate,
  offset: new THREE.Vector3(-0.75, 0.08, 0.65),
  label: '6061-T6 Baseplate + Protractor',
  componentKey: 'baseplate',
  visibleFn: () => currentView === 'complete' || currentView === 'mechanical' || currentView === 'exploded-full'
});
sceneManager.addCallout({
  obj: fixtureUnit.calloutAnchors.fixedClamp,
  offset: new THREE.Vector3(0, 0.14, 0),
  label: 'Fixed Clamp + Test Breakout',
  componentKey: 'fixed-clamp',
  visibleFn: () => showSystemLabels()
});
sceneManager.addCallout({
  obj: fixtureUnit.calloutAnchors.rotatingClamp,
  offset: new THREE.Vector3(0, 0.13, 0),
  label: 'Rotating Clamp + Loopback Jumper',
  componentKey: 'rotating-clamp',
  visibleFn: () => showSystemLabels()
});
sceneManager.addCallout({
  obj: fixtureUnit.calloutAnchors.cable,
  offset: new THREE.Vector3(0, 0.14, 0),
  label: 'Flexible Multi-Core Cable (Test Loop)',
  componentKey: 'test-cable',
  visibleFn: () => showSystemLabels()
});
sceneManager.addCallout({
  obj: fixtureUnit.calloutAnchors.motor,
  offset: new THREE.Vector3(0.24, 0.04, 0.18),
  label: 'Geared Motor + Bracket',
  componentKey: 'motor',
  visibleFn: () => currentView === 'mechanical' || currentView === 'exploded-full' || currentView === 'connections'
});
sceneManager.addCallout({
  obj: fixtureUnit.calloutAnchors.encoder,
  offset: new THREE.Vector3(0, 0.14, 0),
  label: 'Incremental Rotary Encoder',
  componentKey: 'encoder',
  visibleFn: () => showSystemLabels()
});
sceneManager.addCallout({
  obj: laptopUnit.calloutAnchor,
  offset: new THREE.Vector3(0, 0.56, 0),
  label: 'Host Laptop (Dashboard)',
  componentKey: 'laptop',
  visibleFn: () => currentView === 'complete' || currentView === 'connections'
});

// Detailed PCB Component Callouts
const pcbCallouts = [
  ['ra6e2', 'Renesas RA6E2 MCU (Conceptual)', 'ra6e2-mcu', [0, 0.12, 0]],
  ['comparator', 'Comparator + TVS Fault Sense', 'comparator', [0, 0.11, 0]],
  ['adc', 'ADC Resistance Conditioning', 'adc-circuit', [0, 0.10, 0]],
  ['encoderIf', 'J2: Encoder Interface', 'encoder', [0, 0.10, 0]],
  ['usb', 'J3: USB-C Telemetry', 'usb-comm', [0, 0.09, 0]],
  ['testTerm', 'J1: Cable Test Loop Terminals', 'test-terminals', [0, 0.10, 0]],
  ['oled', '0.96" I2C OLED & Status LEDs', 'oled-display', [0, 0.12, 0]],
  ['power', 'Power Reg (24V → 5V → 3.3V)', 'power-reg', [0, 0.12, 0]],
  ['motorDrv', 'Isolated Motor Driver + Heatsink', 'motor-driver', [0, 0.15, 0]]
];

pcbCallouts.forEach(([anchorKey, label, compKey, off]) => {
  sceneManager.addCallout({
    obj: enclosureUnit.calloutAnchors[anchorKey],
    offset: new THREE.Vector3(...off),
    label,
    type: 'pcb',
    componentKey: compKey,
    visibleFn: showPcbLabels
  });
});

// ------------------------------------------------------------
// 4. VIEW PRESETS & INTERACTIVE UI BINDINGS
// ------------------------------------------------------------
const viewButtons = document.querySelectorAll('.view-btn');
const chkCutawayLid = document.getElementById('chk-cutaway-lid');
const chkCableCut = document.getElementById('chk-cable-cutaway');
const chkLabels = document.getElementById('chk-labels');
const chkSignals = document.getElementById('chk-signals');

function applyView(viewName) {
  currentView = viewName;
  viewButtons.forEach((b) => b.classList.toggle('active', b.dataset.view === viewName));

  switch (viewName) {
    case 'complete':
      targetPcbExplode = 0;
      targetFullExplode = 0;
      sceneManager.moveCameraTo([3.0, 2.15, 3.2], [0.0, 0.35, -0.1]);
      break;
    case 'pcb-exploded':
      targetPcbExplode = 1.0;
      targetFullExplode = 0.35;
      chkCutawayLid.checked = true;
      enclosureUnit.setCutawayLid(true);
      sceneManager.moveCameraTo([-1.18, 1.85, 1.38], [-1.18, 0.55, 0.08]);
      break;
    case 'pcb-top':
      targetPcbExplode = 0.0;
      targetFullExplode = 0.0;
      chkCutawayLid.checked = true;
      enclosureUnit.setCutawayLid(true);
      sceneManager.moveCameraTo([-1.18, 1.85, 0.25], [-1.18, 0.18, 0.08]);
      break;
    case 'connections':
      targetPcbExplode = 0.0;
      targetFullExplode = 0.0;
      chkCutawayLid.checked = true;
      enclosureUnit.setCutawayLid(true);
      chkSignals.checked = true;
      wiring.setSignalsEnabled(true);
      chkCableCut.checked = true;
      fixtureUnit.setCableCutaway(true);
      sceneManager.moveCameraTo([0.25, 2.65, 2.55], [-0.15, 0.25, -0.1]);
      break;
    case 'mechanical':
      targetPcbExplode = 0.0;
      targetFullExplode = 0.0;
      sceneManager.moveCameraTo([2.25, 1.35, 2.1], [1.05, 0.4, 0.05]);
      break;
    case 'exploded-full':
      targetPcbExplode = 0.85;
      targetFullExplode = 1.0;
      chkCutawayLid.checked = true;
      enclosureUnit.setCutawayLid(true);
      sceneManager.moveCameraTo([2.4, 2.35, 3.1], [0.0, 0.65, 0.05]);
      break;
  }
}

viewButtons.forEach((btn) => {
  btn.addEventListener('click', () => applyView(btn.dataset.view));
});

// Prototype Operation Controls
const sliderSpeed = document.getElementById('slider-speed');
const valSpeed = document.getElementById('val-speed');
const sliderRange = document.getElementById('slider-range');
const valRange = document.getElementById('val-range');

document.getElementById('btn-start').addEventListener('click', () => sim.start());
document.getElementById('btn-pause').addEventListener('click', () => sim.pause());
document.getElementById('btn-reset').addEventListener('click', () => {
  sim.reset();
  syncFaultUI();
});

sliderSpeed.addEventListener('input', (e) => {
  sim.speedDegPerSec = Number(e.target.value);
  valSpeed.textContent = `${sim.speedDegPerSec} °/s`;
});

sliderRange.addEventListener('input', (e) => {
  sim.angularRange = Number(e.target.value);
  valRange.textContent = `±${sim.angularRange}°`;
});

// Fault Injection Controls
const btnHealthy = document.getElementById('btn-cable-healthy');
const btnFault = document.getElementById('btn-cable-fault');
const faultBox = document.getElementById('fault-config-box');
const sliderFaultAng = document.getElementById('slider-fault-angle');
const valFaultAng = document.getElementById('val-fault-angle');
const selectFaultDir = document.getElementById('select-fault-dir');
const sliderFaultDur = document.getElementById('slider-fault-duration');
const valFaultDur = document.getElementById('val-fault-dur');

function syncFaultUI() {
  btnHealthy.classList.toggle('active', !sim.faultEnabled);
  btnFault.classList.toggle('active', sim.faultEnabled);
  faultBox.classList.toggle('disabled-group', !sim.faultEnabled);
  sliderFaultAng.value = sim.faultAngle;
  valFaultAng.textContent = `${sim.faultAngle >= 0 ? '+' : ''}${sim.faultAngle}°`;
  selectFaultDir.value = sim.faultDirection;
  sliderFaultDur.value = sim.faultDurationMs;
  valFaultDur.textContent = `${sim.faultDurationMs.toFixed(1)} ms`;
}

btnHealthy.addEventListener('click', () => {
  sim.faultEnabled = false;
  syncFaultUI();
});

btnFault.addEventListener('click', () => {
  sim.faultEnabled = true;
  syncFaultUI();
});

sliderFaultAng.addEventListener('input', (e) => {
  sim.faultAngle = Number(e.target.value);
  valFaultAng.textContent = `${sim.faultAngle >= 0 ? '+' : ''}${sim.faultAngle}°`;
});

selectFaultDir.addEventListener('change', (e) => {
  sim.faultDirection = e.target.value;
});

sliderFaultDur.addEventListener('input', (e) => {
  sim.faultDurationMs = Number(e.target.value);
  valFaultDur.textContent = `${sim.faultDurationMs.toFixed(1)} ms`;
});

// Checkboxes
chkCutawayLid.addEventListener('change', (e) => enclosureUnit.setCutawayLid(e.target.checked));
chkCableCut.addEventListener('change', (e) => fixtureUnit.setCableCutaway(e.target.checked));
chkLabels.addEventListener('change', (e) => sceneManager.setLabelsVisible(e.target.checked));
chkSignals.addEventListener('change', (e) => wiring.setSignalsEnabled(e.target.checked));

// Dashboard & Schematic Modals
document.getElementById('btn-open-dashboard').addEventListener('click', () => dashboard.open());
document.getElementById('btn-close-dashboard').addEventListener('click', () => dashboard.close());
document.getElementById('btn-help-schematic').addEventListener('click', () => dashboard.openSchematic());
document.getElementById('btn-close-schematic').addEventListener('click', () => dashboard.closeSchematic());

// ------------------------------------------------------------
// 5. PRESENTATION MODE INTEGRATION
// ------------------------------------------------------------
const btnModeInt = document.getElementById('btn-mode-interactive');
const btnModePres = document.getElementById('btn-mode-presentation');
const controlPanel = document.getElementById('control-panel');
const inspectorPanel = document.getElementById('inspector-panel');

const presentation = new PresentationController({
  moveCamera: (pos, target, dur) => sceneManager.moveCameraTo(pos, target, dur),
  setDashboardOpen: (open) => (open ? dashboard.open() : dashboard.close()),
  onSceneEnter: (sceneId) => {
    switch (sceneId) {
      case 1: // Introduction
        dashboard.close();
        currentView = 'complete';
        targetPcbExplode = 0;
        targetFullExplode = 0;
        enclosureUnit.setCutawayLid(true);
        fixtureUnit.setCableCutaway(false);
        wiring.setSignalsEnabled(false);
        sim.faultEnabled = false;
        sim.pause();
        sim.angle = 0;
        break;
      case 2: // Exploded Assembly
        dashboard.close();
        currentView = 'exploded-full';
        targetPcbExplode = 0.85;
        targetFullExplode = 1.0;
        enclosureUnit.setCutawayLid(true);
        wiring.setSignalsEnabled(false);
        break;
      case 3: // Mechanical Assembly
        dashboard.close();
        currentView = 'mechanical';
        targetPcbExplode = 0;
        targetFullExplode = 0;
        fixtureUnit.setCableCutaway(false);
        wiring.setSignalsEnabled(false);
        sim.speedDegPerSec = 45;
        sim.start();
        break;
      case 4: // Electronic & PCB Architecture
        dashboard.close();
        currentView = 'pcb-exploded';
        targetPcbExplode = 0.72;
        targetFullExplode = 0.25;
        enclosureUnit.setCutawayLid(true);
        fixtureUnit.setCableCutaway(true);
        wiring.setSignalsEnabled(true);
        break;
      case 5: // Normal Operation
        dashboard.close();
        currentView = 'mechanical';
        targetPcbExplode = 0;
        targetFullExplode = 0;
        fixtureUnit.setCableCutaway(true);
        wiring.setSignalsEnabled(true);
        sim.faultEnabled = false;
        sim.speedDegPerSec = 65;
        sim.angularRange = 90;
        sim.start();
        break;
      case 6: // Fault Injection (+60 CW)
        dashboard.close();
        currentView = 'connections';
        targetPcbExplode = 0;
        targetFullExplode = 0;
        fixtureUnit.setCableCutaway(true);
        wiring.setSignalsEnabled(true);
        sim.faultEnabled = true;
        sim.faultAngle = 60;
        sim.faultDirection = 'CW';
        sim.faultDurationMs = 5.4;
        sim.speedDegPerSec = 50;
        sim.angle = 12;
        sim.lastMoveDir = 'CW';
        sim.faultCooldownTimer = 0;
        sim.start();
        break;
      case 7: // Data Analysis & ML
        sim.speedDegPerSec = 90;
        sim.start();
        dashboard.open();
        break;
      case 8: // Final Product
        dashboard.close();
        currentView = 'complete';
        targetPcbExplode = 0;
        targetFullExplode = 0;
        enclosureUnit.setCutawayLid(true);
        fixtureUnit.setCableCutaway(false);
        wiring.setSignalsEnabled(true);
        sim.speedDegPerSec = 60;
        sim.start();
        break;
    }
    syncFaultUI();
  }
});

btnModePres.addEventListener('click', () => {
  btnModePres.classList.add('active');
  btnModeInt.classList.remove('active');
  controlPanel.classList.add('hidden');
  inspectorPanel.classList.add('hidden');
  presentation.start();
});

btnModeInt.addEventListener('click', () => {
  btnModeInt.classList.add('active');
  btnModePres.classList.remove('active');
  presentation.stop();
  controlPanel.classList.remove('hidden');
  inspectorPanel.classList.remove('hidden');
  applyView('complete');
});

// ------------------------------------------------------------
// 5B. VIDEO EXPORTER (COMPOSITE .WEBM RECORDING & DOWNLOAD)
// ------------------------------------------------------------
const videoExporter = new VideoExporter(
  sceneManager.renderer.domElement,
  sceneManager,
  sim,
  presentation,
  dashboard
);

const btnExportTop = document.getElementById('btn-export-video');
const btnExportPres = document.getElementById('pres-export-video');

const updateExportButtons = (isRec) => {
  btnExportTop.classList.toggle('recording', isRec);
  btnExportPres.classList.toggle('recording', isRec);
  btnExportTop.textContent = isRec ? '⏹ Stop & Save Video' : '⬇ Export Video';
  btnExportPres.textContent = isRec
    ? '⏹ Stop & Save Video (.webm)'
    : '⬇ Record & Download Full Video (.webm)';
};

btnExportTop.addEventListener('click', () => {
  if (videoExporter.recording) {
    videoExporter.stopRecording();
    return;
  }
  // If user clicks Export Video from Interactive mode, switch to Presentation Mode & record full 8-scene demo
  if (!presentation.active) {
    btnModePres.click();
  } else {
    presentation.start();
  }
  videoExporter.startRecording({
    autoPresentation: true,
    speedMultiplier: 1,
    onStateChange: updateExportButtons
  });
});

btnExportPres.addEventListener('click', () => {
  if (videoExporter.recording) {
    videoExporter.stopRecording();
    return;
  }
  presentation.start();
  videoExporter.startRecording({
    autoPresentation: true,
    speedMultiplier: 1,
    onStateChange: updateExportButtons
  });
});

// ------------------------------------------------------------
// 6. HUD TELEMETRY UPDATER & MAIN ANIMATION LOOP
// ------------------------------------------------------------
const elPillHealth = document.getElementById('pill-health');
const elPillText = document.getElementById('pill-health-text');
const elPillAngle = document.getElementById('pill-angle');
const hudAngle = document.getElementById('hud-angle');
const hudDir = document.getElementById('hud-dir');
const hudCycles = document.getElementById('hud-cycles');
const hudFaults = document.getElementById('hud-faults');
const hudRes = document.getElementById('hud-res');
const hudComp = document.getElementById('hud-comp');

function updateHUD() {
  const angStr = `${sim.angle >= 0 ? '+' : ''}${sim.angle.toFixed(1)}°`;
  elPillAngle.textContent = `${angStr} | ${sim.direction}`;

  const dot = elPillHealth.querySelector('.dot');
  if (sim.isFaultActive) {
    dot.className = 'dot fault';
    elPillText.textContent = 'FAULT DETECTED!';
    elPillText.style.color = '#ff3b5c';
  } else if (sim.faultCount > 0) {
    dot.className = 'dot fault';
    elPillText.textContent = `LOGGED (${sim.faultCount})`;
    elPillText.style.color = '#ffb300';
  } else {
    dot.className = 'dot healthy';
    elPillText.textContent = 'LOOP HEALTHY';
    elPillText.style.color = '#00ff88';
  }

  hudAngle.textContent = angStr;
  hudDir.textContent = sim.direction;
  hudCycles.textContent = String(sim.cycles);
  hudFaults.textContent = String(sim.faultCount);
  hudRes.textContent = `${sim.loopResistance.toFixed(2)} Ω`;
  hudComp.textContent = sim.comparatorHigh ? 'HIGH (OK)' : 'LOW (FAULT)';
  hudComp.style.color = sim.comparatorHigh ? '#00ff88' : '#ff3b5c';
}

const clock = new THREE.Clock();
let totalTime = 0;

// Start in a subtle idle pose or running slowly? Start paused at 0° ready, or gentle idle?
// Let's start with motor running gently in healthy mode so the prototype immediately feels alive!
sim.start();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  totalTime += dt;

  // Step simulation physics & electrical fault state
  sim.step(dt);

  // Smoothly damp exploded view animations
  currentPcbExplode = THREE.MathUtils.lerp(currentPcbExplode, targetPcbExplode, 1 - Math.exp(-6 * dt));
  currentFullExplode = THREE.MathUtils.lerp(currentFullExplode, targetFullExplode, 1 - Math.exp(-6 * dt));

  enclosureUnit.setExplodeProgress(currentPcbExplode, currentFullExplode);
  fixtureUnit.setExplodeProgress(currentFullExplode);

  // Update dynamic 3D cable deformation & fault visuals
  fixtureUnit.updateCableDeformation(sim.angle, sim.isFaultActive);

  // Update 3D OLED, Status LEDs & Laptop Screen texture
  enclosureUnit.updateOLED(sim, totalTime);
  laptopUnit.updateScreen(sim, totalTime);

  // Update animated electrical signal pulses
  wiring.update(dt, sim);

  // Update presentation timeline if active
  presentation.update(dt);

  // Subtle slow studio orbit in Presentation Scene 1
  if (presentation.active && presentation.playing && presentation.currentSceneIdx === 0 && !sceneManager.camAnim) {
    const angle = dt * 0.14;
    const pos = sceneManager.camera.position;
    const x = pos.x * Math.cos(angle) - pos.z * Math.sin(angle);
    const z = pos.x * Math.sin(angle) + pos.z * Math.cos(angle);
    pos.x = x;
    pos.z = z;
  }

  // Update UI overlays
  updateHUD();
  dashboard.render(false);

  // Render WebGL frame
  sceneManager.update(dt);

  // Composite & capture frame if recording video
  videoExporter.captureFrame();
}

animate();
