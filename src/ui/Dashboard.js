/**
 * Industrial Laptop Diagnostics Dashboard & Conceptual Schematic Overlay
 */
export class DashboardUI {
  constructor(simEngine) {
    this.sim = simEngine;
    this.modal = document.getElementById('dashboard-modal');
    this.schematicModal = document.getElementById('schematic-modal');

    this.scopeCanvas = document.getElementById('dash-scope-canvas');
    this.scopeCtx = this.scopeCanvas.getContext('2d');
    this.angleCanvas = document.getElementById('dash-angle-canvas');
    this.angleCtx = this.angleCanvas.getContext('2d');

    this.elHealth = document.getElementById('dash-health');
    this.elHealthSub = document.getElementById('dash-health-sub');
    this.elChannel = document.getElementById('dash-channel');
    this.elAngle = document.getElementById('dash-angle');
    this.elSpeed = document.getElementById('dash-speed');
    this.elCycles = document.getElementById('dash-cycles');
    this.elRange = document.getElementById('dash-range');
    this.elFaults = document.getElementById('dash-faults');
    this.elRate = document.getElementById('dash-rate');
    this.elCompState = document.getElementById('dash-comp-state');
    this.tbody = document.getElementById('dash-fault-tbody');

    // ML elements
    this.elMlClass = document.getElementById('ml-classification');
    this.elMlConf = document.getElementById('ml-confidence');
    this.elMlRate = document.getElementById('ml-rate');
    this.elMlDomAng = document.getElementById('ml-dom-angle');
    this.elMlStd = document.getElementById('ml-std');
    this.elMlDur = document.getElementById('ml-mean-dur');
    this.elMlDrift = document.getElementById('ml-drift');
    this.elMlAction = document.getElementById('ml-action');

    document.getElementById('dash-clear-log').addEventListener('click', () => {
      this.sim.clearEvents();
      this.lastRenderedFaultCount = -1;
      this.render(true);
    });

    this.lastRenderedFaultCount = -1;
    this.renderSchematicSVG();
  }

  open() {
    this.modal.classList.remove('hidden');
    this.render(true);
  }

  close() {
    this.modal.classList.add('hidden');
  }

  isOpen() {
    return !this.modal.classList.contains('hidden');
  }

  openSchematic() {
    this.schematicModal.classList.remove('hidden');
  }

  closeSchematic() {
    this.schematicModal.classList.add('hidden');
  }

  render(forceTable = false) {
    if (!this.isOpen()) return;
    const s = this.sim;

    // Health badge
    if (s.isFaultActive) {
      this.elHealth.textContent = 'TRANSIENT FAULT';
      this.elHealth.className = 'kpi-value fault-text';
      this.elHealthSub.textContent = 'Comparator triggered open-loop event!';
    } else if (s.faultCount > 0) {
      this.elHealth.textContent = 'DEGRADED (LOGGED)';
      this.elHealth.className = 'kpi-value warn-text';
      this.elHealthSub.textContent = `${s.faultCount} intermittent event(s) captured`;
    } else {
      this.elHealth.textContent = 'HEALTHY';
      this.elHealth.className = 'kpi-value ok-text';
      this.elHealthSub.textContent = 'Continuous closed loop verified';
    }

    this.elChannel.textContent = s.isFaultActive
      ? `OPEN / HIGH-R • ${s.loopResistance.toFixed(1)} Ω`
      : `CLOSED • ${s.loopResistance.toFixed(2)} Ω`;
    this.elChannel.className = `kpi-value mono ${s.isFaultActive ? 'fault-text' : ''}`;

    this.elAngle.textContent = `${s.angle >= 0 ? '+' : ''}${s.angle.toFixed(1)}° (${s.direction})`;
    this.elSpeed.textContent = `Speed: ${s.speedDegPerSec} °/s (${(s.speedDegPerSec / 6).toFixed(1)} RPM equiv.)`;
    this.elCycles.textContent = String(s.cycles);
    this.elRange.textContent = `Sweep: ±${s.angularRange}°`;
    this.elFaults.textContent = String(s.faultCount);

    const effCyc = Math.max(1, s.cycles + 1);
    const rate = (s.faultCount / effCyc) * 1000;
    this.elRate.textContent = `${rate.toFixed(1)} / 1,000 cycles`;

    this.elCompState.textContent = s.comparatorHigh ? 'COMP: HIGH (LOOP OK)' : 'COMP: LOW (IRQ TRIGGERED!)';
    this.elCompState.style.color = s.comparatorHigh ? '#00ff88' : '#ff3b5c';

    this.drawScope();
    this.drawAngleHistogram();

    if (forceTable || this.lastRenderedFaultCount !== s.faultCount) {
      this.lastRenderedFaultCount = s.faultCount;
      this.renderFaultTable();
      this.renderML();
    }
  }

  drawScope() {
    const ctx = this.scopeCtx;
    const w = this.scopeCanvas.width;
    const h = this.scopeCanvas.height;
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = 'rgba(100, 140, 190, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const hist = this.sim.waveHistory;
    if (hist.length < 2) return;

    const plotLine = (color, width, yFn) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const px = (i / (hist.length - 1)) * (w - 20) + 10;
        const py = yFn(hist[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    // 1. Diagnostic Loop Voltage (3.3V -> drops to ~0.1V on fault)
    plotLine('#00ff88', 2.2, (pt) => 68 - (pt.loopV / 3.5) * 44);
    // 2. Comparator Digital State (1 or 0)
    plotLine('#ff9100', 1.8, (pt) => (pt.comp ? 96 : 122));
    // 3. ADC Resistance Trend (capped visually at 60 Ohm for chart scale)
    plotLine('#b388ff', 2.0, (pt) => 176 - Math.min(1, pt.res / 55) * 42);
    // 4. Encoder Mechanical Angle (-120 to +120)
    plotLine('#00e5ff', 1.8, (pt) => 206 - (pt.angle / 125) * 24);

    // Channel Labels
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#00ff88';
    ctx.fillText('CH1: LOOP SENSE (3.3V)', 14, 18);
    ctx.fillStyle = '#ff9100';
    ctx.fillText('CH2: COMPARATOR IRQ', 195, 18);
    ctx.fillStyle = '#b388ff';
    ctx.fillText('CH3: ADC RESISTANCE (Ω)', 375, 18);
    ctx.fillStyle = '#00e5ff';
    ctx.fillText('CH4: ENCODER ANGLE (°)', 575, 18);
  }

  drawAngleHistogram() {
    const ctx = this.angleCtx;
    const w = this.angleCanvas.width;
    const h = this.angleCanvas.height;
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, w, h);

    // Axis
    const baseY = h - 34;
    ctx.strokeStyle = 'rgba(150, 180, 210, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, baseY);
    ctx.lineTo(w - 18, baseY);
    ctx.stroke();

    // Center 0° tick
    const midX = w / 2;
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.3)';
    ctx.beginPath();
    ctx.moveTo(midX, 24);
    ctx.lineTo(midX, baseY);
    ctx.stroke();

    // Degree axis labels
    ctx.fillStyle = '#8fa4bd';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    [-120, -60, 0, 60, 120].forEach((deg) => {
      const px = midX + (deg / 125) * (w * 0.43);
      ctx.fillText(`${deg > 0 ? '+' : ''}${deg}°`, px, h - 14);
    });
    ctx.textAlign = 'left';

    const bins = this.sim.angleHistogram;
    let maxCount = 1;
    for (const k of Object.keys(bins)) {
      maxCount = Math.max(maxCount, bins[k].cw + bins[k].ccw);
    }

    for (const k of Object.keys(bins)) {
      const deg = Number(k);
      const { cw, ccw } = bins[k];
      const px = midX + (deg / 125) * (w * 0.43);
      const cwH = (cw / maxCount) * (baseY - 40);
      const ccwH = (ccw / maxCount) * (baseY - 40);

      if (cw > 0) {
        ctx.fillStyle = '#ff3b5c';
        ctx.fillRect(px - 5, baseY - cwH, 10, cwH);
      }
      if (ccw > 0) {
        ctx.fillStyle = '#ff9100';
        ctx.fillRect(px - 5, baseY - cwH - ccwH, 10, ccwH);
      }
    }

    // Legend
    ctx.fillStyle = '#ff3b5c';
    ctx.fillRect(18, 12, 10, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('CW Faults', 34, 21);

    ctx.fillStyle = '#ff9100';
    ctx.fillRect(120, 12, 10, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('CCW Faults', 136, 21);
  }

  renderFaultTable() {
    const events = this.sim.faultEvents;
    if (events.length === 0) {
      this.tbody.innerHTML =
        '<tr><td colspan="7" class="empty-row">No intermittent interruptions captured yet. Enable "Intermittent Fault" or run test cycles.</td></tr>';
      return;
    }

    this.tbody.innerHTML = events
      .slice(0, 35)
      .map(
        (e) => `
      <tr>
        <td class="mono">${e.id}</td>
        <td class="mono">${e.timestamp}</td>
        <td class="mono">${e.cycle}</td>
        <td class="mono fault-text">${e.angle >= 0 ? '+' : ''}${e.angle.toFixed(1)}°</td>
        <td class="mono">${e.direction}</td>
        <td class="mono">${e.durationMs.toFixed(2)} ms</td>
        <td class="mono">${e.peakR.toFixed(1)} Ω</td>
      </tr>`
      )
      .join('');
  }

  renderML() {
    const m = this.sim.ml;
    this.elMlClass.textContent = m.classification;
    this.elMlClass.className = `ml-class ${m.severity}`;
    this.elMlConf.textContent = `${m.confidence.toFixed(1)}%`;
    this.elMlRate.textContent = m.ratePer1k.toFixed(1);
    this.elMlDomAng.textContent = m.dominantAngle;
    this.elMlStd.textContent = m.angularStdDev;
    this.elMlDur.textContent = m.meanDuration;
    this.elMlDrift.textContent = m.resistanceDrift;
    this.elMlAction.textContent = m.action;
  }

  renderSchematicSVG() {
    const container = document.getElementById('schematic-svg-container');
    container.innerHTML = `
      <svg viewBox="0 0 960 460" width="100%" height="auto" xmlns="http://www.w3.org/2000/svg" style="background:#070c14;border-radius:8px;border:1px solid #1e2d42;">
        <defs>
          <marker id="arr-green" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#00ff88"/></marker>
          <marker id="arr-cyan" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#00e5ff"/></marker>
          <marker id="arr-orange" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#ff9100"/></marker>
          <marker id="arr-blue" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#448aff"/></marker>
          <marker id="arr-violet" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#b388ff"/></marker>
        </defs>

        <!-- Title Banner -->
        <text x="20" y="28" fill="#ffd54f" font-family="JetBrains Mono, monospace" font-size="13" font-weight="bold">
          CONCEPTUAL FLEXTRACE CIRCUIT &amp; LOOPBACK TOPOLOGY (PINOUT &amp; COMPONENT VALUES UNVERIFIED)
        </text>

        <!-- PCB Isolation Barrier -->
        <rect x="618" y="45" width="8" height="395" fill="#ffd54f" opacity="0.25"/>
        <line x1="622" y1="45" x2="622" y2="440" stroke="#ffd54f" stroke-width="2" stroke-dasharray="8 6"/>
        <text x="634" y="64" fill="#ffd54f" font-family="JetBrains Mono, monospace" font-size="11">ISOLATED MOTOR POWER ZONE (24V)</text>
        <text x="22" y="64" fill="#7cd4ff" font-family="JetBrains Mono, monospace" font-size="11">LOW-VOLTAGE DIAGNOSTIC &amp; MCU ZONE (3.3V)</text>

        <!-- Cable Under Test Loopback Block -->
        <rect x="24" y="100" width="210" height="145" rx="8" fill="#0f1d24" stroke="#00ff88" stroke-width="2"/>
        <text x="36" y="122" fill="#00ff88" font-family="JetBrains Mono, monospace" font-size="12" font-weight="bold">CABLE LOOPBACK PAIR</text>
        <text x="36" y="140" fill="#9fb3c8" font-family="Inter, sans-serif" font-size="11">Fixed Clamp → Flex Zone →</text>
        <text x="36" y="154" fill="#9fb3c8" font-family="Inter, sans-serif" font-size="11">Rotating-End Jumper</text>
        <path d="M234 176 L72 176 L72 212 L234 212" fill="none" stroke="#00ff88" stroke-width="3"/>
        <circle cx="72" cy="194" r="14" fill="#0b3b2c" stroke="#00ff88" stroke-width="2"/>
        <text x="72" y="198" fill="#00ff88" font-size="10" text-anchor="middle" font-family="JetBrains Mono">JMP</text>
        <text x="150" y="170" fill="#cbd5e1" font-size="10" font-family="JetBrains Mono">Core 1 (Sense +)</text>
        <text x="150" y="226" fill="#cbd5e1" font-size="10" font-family="JetBrains Mono">Core 2 (Return -)</text>

        <!-- Diagnostic Sense + Comparator -->
        <rect x="275" y="96" width="165" height="90" rx="6" fill="#121c2b" stroke="#00ff88" stroke-width="1.5"/>
        <text x="287" y="118" fill="#ffffff" font-family="JetBrains Mono" font-size="12" font-weight="bold">COMPARATOR + TVS</text>
        <text x="287" y="136" fill="#94a3b8" font-size="11">Divider + Vref Threshold</text>
        <text x="287" y="152" fill="#00ff88" font-size="11">Detects ms Open/Spike</text>
        <text x="287" y="170" fill="#ffd54f" font-size="10">R_pullup / Clamp (Assumed)</text>

        <!-- ADC Conditioning -->
        <rect x="275" y="202" width="165" height="72" rx="6" fill="#121c2b" stroke="#b388ff" stroke-width="1.5"/>
        <text x="287" y="224" fill="#ffffff" font-family="JetBrains Mono" font-size="12" font-weight="bold">ADC SENSE AMP</text>
        <text x="287" y="242" fill="#94a3b8" font-size="11">Shunt + RC Filter</text>
        <text x="287" y="258" fill="#b388ff" font-size="11">Measures Loop R Trend</text>

        <!-- Incremental Encoder -->
        <rect x="24" y="305" width="210" height="82" rx="6" fill="#121c2b" stroke="#00e5ff" stroke-width="1.5"/>
        <text x="36" y="328" fill="#00e5ff" font-family="JetBrains Mono" font-size="12" font-weight="bold">ROTARY ENCODER</text>
        <text x="36" y="348" fill="#cbd5e1" font-size="11">Coupled to Rotating Shaft</text>
        <text x="36" y="366" fill="#94a3b8" font-size="11">Outputs: A / B / Z + ESD Filter</text>

        <!-- RA6E2 MCU -->
        <rect x="475" y="140" width="125" height="190" rx="8" fill="#172436" stroke="#7cd4ff" stroke-width="2"/>
        <text x="537" y="168" fill="#ffffff" font-family="JetBrains Mono" font-size="13" font-weight="bold" text-anchor="middle">RENESAS</text>
        <text x="537" y="186" fill="#00e5ff" font-family="JetBrains Mono" font-size="14" font-weight="bold" text-anchor="middle">RA6E2 MCU</text>
        <text x="537" y="206" fill="#ffd54f" font-family="JetBrains Mono" font-size="10" text-anchor="middle">(Conceptual)</text>
        <text x="488" y="236" fill="#00ff88" font-size="10" font-family="JetBrains Mono">• IRQ Capture</text>
        <text x="488" y="254" fill="#b388ff" font-size="10" font-family="JetBrains Mono">• 12-bit ADC</text>
        <text x="488" y="272" fill="#00e5ff" font-size="10" font-family="JetBrains Mono">• QDEC Timer</text>
        <text x="488" y="290" fill="#ff9100" font-size="10" font-family="JetBrains Mono">• PWM / DIR</text>
        <text x="488" y="308" fill="#448aff" font-size="10" font-family="JetBrains Mono">• USB FS + OLED</text>

        <!-- Laptop -->
        <rect x="445" y="365" width="160" height="62" rx="6" fill="#121c2b" stroke="#448aff" stroke-width="1.5"/>
        <text x="525" y="390" fill="#448aff" font-family="JetBrains Mono" font-size="12" font-weight="bold" text-anchor="middle">LAPTOP DASHBOARD</text>
        <text x="525" y="410" fill="#cbd5e1" font-size="11" text-anchor="middle">Event Log + Simulated ML</text>

        <!-- Motor Driver + Motor -->
        <rect x="655" y="135" width="135" height="95" rx="6" fill="#211815" stroke="#ff9100" stroke-width="1.5"/>
        <text x="667" y="158" fill="#ff9100" font-family="JetBrains Mono" font-size="12" font-weight="bold">MOTOR DRIVER</text>
        <text x="667" y="178" fill="#cbd5e1" font-size="11">24V Bridge + Sink</text>
        <text x="667" y="196" fill="#94a3b8" font-size="10">No Sense Current!</text>

        <rect x="818" y="135" width="120" height="95" rx="6" fill="#211815" stroke="#ff9100" stroke-width="1.5"/>
        <text x="878" y="165" fill="#ffffff" font-family="JetBrains Mono" font-size="12" font-weight="bold" text-anchor="middle">GEARED MOTOR</text>
        <text x="878" y="185" fill="#cbd5e1" font-size="11" text-anchor="middle">Rotates Shaft</text>
        <text x="878" y="203" fill="#ff9100" font-size="10" text-anchor="middle">Mech. Link Only</text>

        <!-- Power Reg -->
        <rect x="655" y="270" width="283" height="82" rx="6" fill="#181b24" stroke="#94a3b8" stroke-width="1.2"/>
        <text x="670" y="294" fill="#ffffff" font-family="JetBrains Mono" font-size="12" font-weight="bold">POWER REGULATION (24V → 5V → 3.3V)</text>
        <text x="670" y="314" fill="#94a3b8" font-size="11">Buck Converter (5V Encoder) + Low-Noise LDO (3.3V MCU &amp; Sense)</text>
        <text x="670" y="334" fill="#ffd54f" font-size="10">Common GND Reference at Star Point Only</text>

        <!-- Signal Arrows -->
        <line x1="234" y1="145" x2="270" y2="145" stroke="#00ff88" stroke-width="2.2" marker-end="url(#arr-green)"/>
        <line x1="234" y1="215" x2="270" y2="230" stroke="#b388ff" stroke-width="2.2" marker-end="url(#arr-violet)"/>
        <line x1="440" y1="145" x2="470" y2="175" stroke="#00ff88" stroke-width="2.2" marker-end="url(#arr-green)"/>
        <line x1="440" y1="240" x2="470" y2="245" stroke="#b388ff" stroke-width="2.2" marker-end="url(#arr-violet)"/>
        <path d="M234 345 L420 345 L470 278" fill="none" stroke="#00e5ff" stroke-width="2.2" marker-end="url(#arr-cyan)"/>
        <line x1="537" y1="330" x2="537" y2="360" stroke="#448aff" stroke-width="2.2" marker-end="url(#arr-blue)"/>
        <line x1="600" y1="185" x2="650" y2="185" stroke="#ff9100" stroke-width="2.2" marker-end="url(#arr-orange)"/>
        <line x1="790" y1="185" x2="813" y2="185" stroke="#ff9100" stroke-width="2.2" marker-end="url(#arr-orange)"/>

        <!-- Mechanical Dashed Coupling from Motor to Cable & Encoder -->
        <path d="M878 230 L878 418 L128 418 L128 392" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 5"/>
        <text x="720" y="410" fill="#94a3b8" font-size="10" font-family="JetBrains Mono">MECHANICAL SHAFT COUPLING (NO DIAGNOSTIC CURRENT)</text>
      </svg>
    `;
  }
}
