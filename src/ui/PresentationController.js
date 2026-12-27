/**
 * Cinematic 8-Scene Product Demonstration Controller (~2m 32s = 152s)
 * Automates smooth camera movement, exploded views, cable cutaway,
 * normal operation, fault injection at +60° CW, dashboard reveal, and final product pullback.
 */
export const PRESENTATION_SCENES = [
  {
    id: 1,
    name: 'Introduction',
    start: 0,
    end: 18,
    title: 'FlexTrace — Motion-Synchronized Cable Diagnostics',
    text: 'Meet FlexTrace: a compact benchtop instrument engineered to detect movement-dependent intermittent cable faults, synchronize them to exact shaft angle, and trend predictive wear.',
    camPos: [3.1, 2.2, 3.3],
    camTarget: [0.0, 0.35, -0.15],
    orbitSpeed: 0.12
  },
  {
    id: 2,
    name: 'Exploded Assembly',
    start: 18,
    end: 38,
    title: 'Complete Mechanical & Electronic Exploded Assembly',
    text: 'Every subsystem separates cleanly: CNC aluminium baseplate, motorized clamp rig, incremental encoder, protective cutaway housing, and the conceptual custom mixed-signal PCB.',
    camPos: [2.2, 2.3, 2.8],
    camTarget: [0.0, 0.65, 0.05]
  },
  {
    id: 3,
    name: 'Mechanical Assembly',
    start: 38,
    end: 58,
    title: 'Precision Mechanical Test Fixture',
    text: 'The fixed clamp anchors the stationary cable end, while a geared motor drives the rotary shaft, flexible jaw coupler, rotating clamp, and coaxial incremental rotary encoder.',
    camPos: [2.2, 1.4, 2.1],
    camTarget: [1.05, 0.42, 0.05]
  },
  {
    id: 4,
    name: 'Electronic & PCB Architecture',
    start: 58,
    end: 80,
    title: 'Conceptual Custom PCB & Loopback Signal Flow',
    text: 'Low-voltage diagnostic sensing (Comparator + ADC + RA6E2 MCU) is physically separated from the 24V motor driver zone. Diagnostic current circulates strictly through the 2-core cable loopback—never through the motor.',
    camPos: [-1.18, 1.65, 1.35],
    camTarget: [-1.18, 0.25, 0.08]
  },
  {
    id: 5,
    name: 'Normal Operation',
    start: 80,
    end: 98,
    title: 'Healthy Loopback Cycle & Real-Time Angle Tracking',
    text: 'During continuous CW and CCW sweeps, the cable flexes realistically while the encoder tracks shaft angle and the comparator confirms uninterrupted continuity through the rotating-end loopback jumper.',
    camPos: [1.65, 1.35, 2.05],
    camTarget: [0.82, 0.38, 0.05]
  },
  {
    id: 6,
    name: 'Fault Injection (+60° CW)',
    start: 98,
    end: 120,
    title: 'Capturing a Motion-Synchronized Intermittent Fault',
    text: 'An intermittent open-loop fault is injected at +60° during clockwise travel. At +60° CW, loop voltage collapses, the comparator fires an IRQ, and the RA6E2 latches the exact angle and timestamp.',
    camPos: [1.1, 1.25, 1.85],
    camTarget: [0.65, 0.38, 0.08]
  },
  {
    id: 7,
    name: 'Data Analysis & ML',
    start: 120,
    end: 138,
    title: 'Multi-Cycle Clustering & Simulated Predictive Maintenance',
    text: 'The laptop dashboard logs fault timestamps, interruption duration, resistance drift, and faults per 1,000 cycles—feeding a simulated ML classifier to flag localized strand fatigue.',
    camPos: [-0.85, 1.35, 1.25],
    camTarget: [-1.3, 0.42, -0.65]
  },
  {
    id: 8,
    name: 'Final Product',
    start: 138,
    end: 152,
    title: 'Complete Integrated FlexTrace Engineering Prototype',
    text: 'Portable electronics enclosure, precision mechanical test fixture, and real-time diagnostics console working together to catch elusive intermittent cable faults before catastrophic failure.',
    camPos: [2.85, 1.95, 2.95],
    camTarget: [-0.1, 0.35, -0.15]
  }
];

export class PresentationController {
  constructor(callbacks) {
    this.callbacks = callbacks; // { applySceneState, moveCamera, setDashboardOpen }
    this.active = false;
    this.playing = false;
    this.time = 0;
    this.totalDuration = 152;
    this.currentSceneIdx = -1;

    this.bar = document.getElementById('presentation-bar');
    this.badge = document.getElementById('pres-scene-badge');
    this.title = document.getElementById('pres-title');
    this.text = document.getElementById('pres-text');
    this.playPauseBtn = document.getElementById('pres-play-pause');
    this.scrubber = document.getElementById('pres-scrubber');
    this.timeCur = document.getElementById('pres-time-cur');
    this.pillsWrap = document.getElementById('pres-scenes-pills');

    this.buildScenePills();
    this.bindEvents();
  }

  buildScenePills() {
    this.pillsWrap.innerHTML = '';
    this.pills = PRESENTATION_SCENES.map((sc, idx) => {
      const btn = document.createElement('button');
      btn.className = 'scene-pill';
      btn.textContent = `${sc.id}. ${sc.name}`;
      btn.addEventListener('click', () => this.jumpToScene(idx));
      this.pillsWrap.appendChild(btn);
      return btn;
    });
  }

  bindEvents() {
    this.playPauseBtn.addEventListener('click', () => {
      this.playing = !this.playing;
      this.playPauseBtn.textContent = this.playing ? '❚❚ Pause' : '▶ Play';
    });

    document.getElementById('pres-prev').addEventListener('click', () => {
      this.jumpToScene(Math.max(0, this.currentSceneIdx - 1));
    });

    document.getElementById('pres-next').addEventListener('click', () => {
      this.jumpToScene(Math.min(PRESENTATION_SCENES.length - 1, this.currentSceneIdx + 1));
    });

    document.getElementById('pres-replay').addEventListener('click', () => {
      this.time = 0;
      this.currentSceneIdx = -1;
      this.playing = true;
      this.playPauseBtn.textContent = '❚❚ Pause';
      this.syncScene(true);
    });

    this.scrubber.addEventListener('input', (e) => {
      this.time = Number(e.target.value);
      this.currentSceneIdx = -1;
      this.syncScene(true);
    });
  }

  start() {
    this.active = true;
    this.playing = true;
    this.time = 0;
    this.currentSceneIdx = -1;
    this.playPauseBtn.textContent = '❚❚ Pause';
    this.bar.classList.remove('hidden');
    this.syncScene(true);
  }

  stop() {
    this.active = false;
    this.playing = false;
    this.bar.classList.add('hidden');
    this.callbacks.setDashboardOpen(false);
  }

  jumpToScene(idx) {
    const sc = PRESENTATION_SCENES[idx];
    if (!sc) return;
    this.time = sc.start + 0.05;
    this.currentSceneIdx = -1;
    this.syncScene(true);
  }

  formatTime(sec) {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  }

  update(dt) {
    if (!this.active) return;

    if (this.playing) {
      this.time += dt;
      if (this.time >= this.totalDuration) {
        this.time = this.totalDuration;
        this.playing = false;
        this.playPauseBtn.textContent = '▶ Play';
      }
    }

    this.scrubber.value = this.time.toFixed(1);
    this.timeCur.textContent = this.formatTime(this.time);
    this.syncScene(false);
  }

  syncScene(force) {
    let idx = PRESENTATION_SCENES.findIndex((s) => this.time >= s.start && this.time < s.end);
    if (idx === -1) idx = PRESENTATION_SCENES.length - 1;

    if (force || idx !== this.currentSceneIdx) {
      this.currentSceneIdx = idx;
      const sc = PRESENTATION_SCENES[idx];
      this.badge.textContent = `SCENE ${sc.id} / ${PRESENTATION_SCENES.length} — ${sc.name.toUpperCase()}`;
      this.title.textContent = sc.title;
      this.text.textContent = sc.text;

      this.pills.forEach((p, i) => p.classList.toggle('active', i === idx));
      this.callbacks.moveCamera(sc.camPos, sc.camTarget, 1.4);
      this.callbacks.onSceneEnter(sc.id);
    }
  }
}
