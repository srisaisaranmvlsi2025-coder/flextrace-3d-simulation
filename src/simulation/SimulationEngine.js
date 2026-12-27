/**
 * FlexTrace Motion-Synchronized Diagnostic Simulation Engine
 * Simulates rotary mechanical sweep, quadrature angle feedback,
 * loopback continuity voltage, comparator triggering, ADC resistance trend,
 * event logging, and simulated predictive-maintenance ML classification.
 */
export class SimulationEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.running = false;
    this.angle = 0;                 // Current mechanical angle in degrees
    this.direction = 'IDLE';        // 'CW' | 'CCW' | 'IDLE'
    this.lastMoveDir = 'CW';
    this.speedDegPerSec = 60;       // 15 .. 180 deg/s
    this.angularRange = 90;         // ±30 .. ±120 deg
    this.cycles = 0;
    this.halfCycleCount = 0;

    // Fault Injection Configuration (simulated)
    this.faultEnabled = false;
    this.faultAngle = 60;           // Target mechanical angle in degrees
    this.faultDirection = 'CW';     // 'CW' | 'CCW' | 'BOTH'
    this.faultDurationMs = 4.2;     // Illustrative interruption duration (ms)
    this.faultWindowDeg = 5.0;      // ±deg angular window where crack opens

    // Live electrical diagnostic state (illustrative simulated values)
    this.isFaultActive = false;
    this.faultCooldownTimer = 0;
    this.activeFaultPulseTimer = 0;
    this.loopVoltage = 3.30;        // Nominal 3.3V closed loopback sense
    this.comparatorHigh = true;     // HIGH = loop OK, LOW = fault triggered
    this.loopResistance = 0.42;     // Nominal 0.42 Ohm loopback pair
    this.baseResistance = 0.42;

    this.simElapsedSec = 0;
    this.faultEvents = [];          // Captured events
    this.angleHistogram = {};       // Bin by 5 deg: { bin: { cw: n, ccw: n } }
    this.waveHistory = [];          // Rolling waveform samples for scope & laptop

    this.ml = {
      classification: 'Nominal Baseline (No Flex-Fatigue Signature)',
      confidence: 98.4,
      ratePer1k: 0.0,
      dominantAngle: '—',
      angularStdDev: '—',
      meanDuration: '—',
      resistanceDrift: '+0.000 Ω/cyc',
      action: 'Continue Monitoring',
      severity: 'healthy'
    };

    // Seed initial flat waveform history
    for (let i = 0; i < 140; i++) {
      this.waveHistory.push({
        angle: 0,
        loopV: 3.3,
        comp: 1,
        res: 0.42
      });
    }
  }

  start() {
    this.running = true;
    if (this.direction === 'IDLE') {
      this.direction = this.lastMoveDir;
    }
  }

  pause() {
    this.running = false;
    this.direction = 'IDLE';
  }

  step(dt) {
    // Clamp dt for stability on tab switch
    const stepDt = Math.min(dt, 0.05);
    this.simElapsedSec += stepDt;

    if (this.faultCooldownTimer > 0) {
      this.faultCooldownTimer -= stepDt;
    }

    if (this.running) {
      const sign = this.lastMoveDir === 'CW' ? 1 : -1;
      this.direction = this.lastMoveDir;
      this.angle += sign * this.speedDegPerSec * stepDt;

      if (this.angle >= this.angularRange) {
        this.angle = this.angularRange;
        this.lastMoveDir = 'CCW';
        this.halfCycleCount++;
        if (this.halfCycleCount % 2 === 0) this.cycles++;
      } else if (this.angle <= -this.angularRange) {
        this.angle = -this.angularRange;
        this.lastMoveDir = 'CW';
        this.halfCycleCount++;
        if (this.halfCycleCount % 2 === 0) this.cycles++;
      }
    } else {
      this.direction = 'IDLE';
    }

    // Check intermittent fault condition at current angle + direction
    let triggerNow = false;
    if (this.running && this.faultEnabled) {
      const dirMatch =
        this.faultDirection === 'BOTH' || this.faultDirection === this.direction;
      const angleDiff = Math.abs(this.angle - this.faultAngle);

      if (dirMatch && angleDiff <= this.faultWindowDeg && this.faultCooldownTimer <= 0) {
        triggerNow = true;
        this.activeFaultPulseTimer = Math.max(0.22, this.faultDurationMs * 0.025); // visible pulse hold in 3D/HUD
        this.faultCooldownTimer = 0.45; // one trigger per pass across the crack angle
        this.recordFaultEvent();
      }
    }

    if (this.activeFaultPulseTimer > 0) {
      this.activeFaultPulseTimer -= stepDt;
      this.isFaultActive = true;
      this.comparatorHigh = false;
      this.loopVoltage = 0.08 + Math.random() * 0.08;
      this.loopResistance = 48.0 + Math.random() * 65.0; // Transient open/high-R spike
    } else {
      this.isFaultActive = false;
      this.comparatorHigh = true;
      // Subtle realistic ADC micro-noise + gradual simulated wear drift if fault enabled
      const wearDrift = this.faultEnabled ? Math.min(0.35, this.faultEvents.length * 0.008) : 0;
      this.baseResistance = 0.42 + wearDrift;
      this.loopResistance = this.baseResistance + (Math.random() - 0.5) * 0.015;
      this.loopVoltage = 3.30 - wearDrift * 0.12 + (Math.random() - 0.5) * 0.02;
    }

    // Sample rolling waveform history
    this.waveHistory.push({
      angle: this.angle,
      loopV: this.loopVoltage,
      comp: this.comparatorHigh ? 1 : 0,
      res: this.loopResistance
    });
    if (this.waveHistory.length > 160) {
      this.waveHistory.shift();
    }

    if (triggerNow) {
      this.updateSimulatedML();
    }
  }

  recordFaultEvent() {
    const jitterAngle = this.angle + (Math.random() - 0.5) * 1.4;
    const jitterDur = Math.max(0.6, this.faultDurationMs + (Math.random() - 0.5) * 0.9);
    const peakR = 55 + Math.random() * 140;

    const now = new Date();
    const ts =
      now.toTimeString().split(' ')[0] +
      '.' +
      String(now.getMilliseconds()).padStart(3, '0');

    const evt = {
      id: this.faultEvents.length + 1,
      timestamp: ts,
      cycle: this.cycles + 1,
      angle: Number(jitterAngle.toFixed(1)),
      direction: this.direction,
      durationMs: Number(jitterDur.toFixed(2)),
      peakR: Number(peakR.toFixed(1))
    };

    this.faultEvents.unshift(evt);
    if (this.faultEvents.length > 120) this.faultEvents.pop();

    // Update 5-degree histogram bin
    const bin = Math.round(evt.angle / 5) * 5;
    if (!this.angleHistogram[bin]) {
      this.angleHistogram[bin] = { cw: 0, ccw: 0 };
    }
    if (evt.direction === 'CW') this.angleHistogram[bin].cw++;
    else this.angleHistogram[bin].ccw++;
  }

  clearEvents() {
    this.faultEvents = [];
    this.angleHistogram = {};
    this.updateSimulatedML();
  }

  updateSimulatedML() {
    const n = this.faultEvents.length;
    const effCycles = Math.max(1, this.cycles + 1);
    const rate = (n / effCycles) * 1000;

    if (n === 0) {
      this.ml = {
        classification: 'Nominal Baseline (No Flex-Fatigue Signature)',
        confidence: 98.4,
        ratePer1k: 0.0,
        dominantAngle: '—',
        angularStdDev: '—',
        meanDuration: '—',
        resistanceDrift: '+0.000 Ω/cyc',
        action: 'Continue Monitoring',
        severity: 'healthy'
      };
      return;
    }

    const angles = this.faultEvents.map((e) => e.angle);
    const meanAng = angles.reduce((a, b) => a + b, 0) / n;
    const variance = angles.reduce((a, b) => a + (b - meanAng) ** 2, 0) / n;
    const stdDev = Math.sqrt(variance);
    const meanDur = this.faultEvents.reduce((a, b) => a + b.durationMs, 0) / n;
    const drift = (this.baseResistance - 0.42) / effCycles;

    let classification = 'Early Angularly-Locked Flex Fatigue';
    let action = 'Schedule Cable Harness Inspection';
    let severity = 'warning';
    let conf = Math.min(99.2, 82 + n * 2.1);

    if (n >= 4 || (n >= 2 && (meanDur > 7.5 || rate > 400))) {
      classification = 'Critical Intermittent Strand Fracture (Localized Bend)';
      action = 'Replace Cable Pair Immediately (Pre-Open Failure)';
      severity = 'critical';
      conf = Math.min(99.6, 89 + n * 1.1);
    }

    this.ml = {
      classification,
      confidence: Number(conf.toFixed(1)),
      ratePer1k: Number(rate.toFixed(1)),
      dominantAngle: `${meanAng >= 0 ? '+' : ''}${meanAng.toFixed(1)}° (${this.faultEvents[0].direction})`,
      angularStdDev: `±${stdDev.toFixed(2)}°`,
      meanDuration: `${meanDur.toFixed(2)} ms`,
      resistanceDrift: `+${drift.toFixed(4)} Ω/cyc`,
      action,
      severity
    };
  }

  get faultCount() {
    return this.faultEvents.length;
  }
}
