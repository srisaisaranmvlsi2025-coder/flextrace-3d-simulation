/**
 * Composite 2D+3D Video Exporter for FlexTrace
 * Captures the Three.js WebGL canvas along with live component callout badges,
 * HUD telemetry, Presentation Mode narration overlays, and the Dashboard canvases
 * onto a 1280x720 HD offscreen canvas and downloads a .webm video via MediaRecorder.
 */
export class VideoExporter {
  constructor(rendererCanvas, sceneManager, simEngine, presentation, dashboard) {
    this.glCanvas = rendererCanvas;
    this.sceneManager = sceneManager;
    this.sim = simEngine;
    this.presentation = presentation;
    this.dashboard = dashboard;

    this.recordCanvas = document.createElement('canvas');
    this.recordCanvas.width = 1280;
    this.recordCanvas.height = 720;
    this.ctx = this.recordCanvas.getContext('2d');

    this.recording = false;
    this.recorder = null;
    this.chunks = [];
    this.autoPresentation = false;
    this.exportSpeedMultiplier = 1;
    this.onStateChange = null;
  }

  getBestMimeType() {
    const candidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    for (const mime of candidates) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    }
    return '';
  }

  startRecording({ autoPresentation = false, speedMultiplier = 1, onStateChange = null } = {}) {
    if (this.recording) return;
    if (typeof MediaRecorder === 'undefined' || !this.recordCanvas.captureStream) {
      alert('Video recording (MediaRecorder / captureStream) is not supported in this browser.');
      return;
    }

    this.autoPresentation = autoPresentation;
    this.exportSpeedMultiplier = speedMultiplier;
    this.onStateChange = onStateChange;
    this.chunks = [];

    const stream = this.recordCanvas.captureStream(30);
    const mimeType = this.getBestMimeType();
    this.recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 4_500_000
    });

    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        this.chunks.push(e.data);
      }
    };

    this.recorder.onstop = () => {
      const blob = new Blob(this.chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      a.download = `FlexTrace_3D_Simulation_${stamp}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      this.recording = false;
      this.autoPresentation = false;
      this.exportSpeedMultiplier = 1;
      if (this.onStateChange) this.onStateChange(false);
    };

    this.recording = true;
    this.recorder.start(500);
    if (this.onStateChange) this.onStateChange(true);
  }

  stopRecording() {
    if (!this.recording || !this.recorder) return;
    if (this.recorder.state !== 'inactive') {
      this.recorder.stop();
    }
  }

  /**
   * Called every animation frame right after WebGLRenderer.render()
   */
  captureFrame() {
    if (!this.recording) return;

    const ctx = this.ctx;
    const W = this.recordCanvas.width;
    const H = this.recordCanvas.height;

    // 1. Draw WebGL 3D scene preserving aspect ratio (cover)
    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, W, H);
    const glW = this.glCanvas.width || W;
    const glH = this.glCanvas.height || H;
    const scale = Math.max(W / glW, H / glH);
    const dw = glW * scale;
    const dh = glH * scale;
    const dx = (W - dw) / 2;
    const dy = (H - dh) / 2;
    ctx.drawImage(this.glCanvas, dx, dy, dw, dh);

    // 2. Draw visible 3D component callout badges
    if (this.sceneManager.labelsEnabled) {
      const srcW = this.glCanvas.clientWidth || W;
      const srcH = this.glCanvas.clientHeight || H;
      const sx = dw / srcW;
      const sy = dh / srcH;

      for (const c of this.sceneManager.callouts) {
        if (c.el.style.display === 'none') continue;
        const rect = c.el.getBoundingClientRect();
        const canvasRect = this.glCanvas.getBoundingClientRect();
        const cx = dx + (rect.left - canvasRect.left + rect.width / 2) * sx;
        const cy = dy + (rect.top - canvasRect.top + rect.height / 2) * sy;
        const bw = Math.max(90, rect.width * sx);
        const bh = 22;

        ctx.save();
        ctx.fillStyle = 'rgba(10, 16, 26, 0.85)';
        ctx.strokeStyle = c.type === 'pcb' ? 'rgba(0, 255, 136, 0.65)' : 'rgba(0, 229, 255, 0.6)';
        ctx.lineWidth = 1.2;
        this.roundRect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 11);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.type === 'pcb' ? '#00ff88' : '#00e5ff';
        ctx.beginPath();
        ctx.arc(cx - bw / 2 + 11, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#eef6ff';
        ctx.font = 'bold 11px "Inter", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.label, cx - bw / 2 + 19, cy + 0.5);
        ctx.restore();
      }
    }

    // 3. Draw Top Telemetry Banner
    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 24, 0.84)';
    ctx.strokeStyle = 'rgba(92, 145, 204, 0.35)';
    this.roundRect(ctx, 18, 14, W - 36, 46, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillText('FLEXTRACE', 34, 35);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px "Inter", sans-serif';
    ctx.fillText('Motion-Synchronized Intermittent Cable Fault Detection & Predictive Maintenance', 34, 50);

    // Right status pill on banner
    const angStr = `${this.sim.angle >= 0 ? '+' : ''}${this.sim.angle.toFixed(1)}° | ${this.sim.direction} | CYC ${this.sim.cycles}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = this.sim.isFaultActive ? '#ff3b5c' : '#00ff88';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText(this.sim.isFaultActive ? `● FAULT DETECTED  •  ${angStr}` : `● LOOP HEALTHY  •  ${angStr}`, W - 34, 41);
    ctx.restore();

    // 4. If Dashboard modal is open (e.g. Scene 7), composite the Dashboard UI onto video frame
    if (this.dashboard.isOpen()) {
      this.drawDashboardOverlay(ctx, W, H);
    }

    // 5. If Presentation Mode is active, draw the cinematic narration bar
    if (this.presentation.active) {
      const scIdx = Math.max(0, this.presentation.currentSceneIdx);
      const boxH = 104;
      const boxY = H - boxH - 16;

      ctx.save();
      ctx.fillStyle = 'rgba(10, 16, 26, 0.90)';
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.45)';
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, 90, boxY, W - 180, boxH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#00e5ff';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText(this.presentation.badge.textContent, 110, boxY + 22);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px "Inter", sans-serif';
      ctx.fillText(this.presentation.title.textContent, 110, boxY + 45);

      ctx.fillStyle = '#cbd7e6';
      ctx.font = '12px "Inter", sans-serif';
      this.wrapText(ctx, this.presentation.text.textContent, 110, boxY + 66, W - 220, 16);

      // Progress bar
      const prog = Math.min(1, this.presentation.time / this.presentation.totalDuration);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(110, boxY + boxH - 12, W - 220, 4);
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(110, boxY + boxH - 12, (W - 220) * prog, 4);
      ctx.restore();

      // Auto-stop when presentation completes during auto-export
      if (this.autoPresentation && this.presentation.time >= this.presentation.totalDuration) {
        this.stopRecording();
      }
    }
  }

  drawDashboardOverlay(ctx, W, H) {
    const padX = 90;
    const padY = 74;
    const boxW = W - 180;
    const boxH = H - 208;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 16, 25, 0.95)';
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.5)';
    ctx.lineWidth = 2;
    this.roundRect(ctx, padX, padY, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 14px "Inter", sans-serif';
    ctx.fillText('FLEXTRACE INDUSTRIAL DIAGNOSTICS CONSOLE (USB TELEMETRY — SIMULATED)', padX + 18, padY + 26);

    // KPI summary strip
    const s = this.sim;
    const kpis = [
      ['HEALTH', s.isFaultActive ? 'FAULT' : s.faultCount > 0 ? 'DEGRADED' : 'HEALTHY'],
      ['ANGLE', `${s.angle >= 0 ? '+' : ''}${s.angle.toFixed(1)}° (${s.direction})`],
      ['CYCLES', `${s.cycles}`],
      ['FAULTS', `${s.faultCount}`],
      ['ML CLASS', s.ml.classification.slice(0, 26)]
    ];
    kpis.forEach(([k, v], i) => {
      const kx = padX + 18 + i * 212;
      const ky = padY + 42;
      ctx.fillStyle = '#111b2a';
      ctx.fillRect(kx, ky, 200, 48);
      ctx.fillStyle = '#8ea3be';
      ctx.font = '10px "Inter", sans-serif';
      ctx.fillText(k, kx + 10, ky + 16);
      ctx.fillStyle = k === 'FAULTS' && s.faultCount > 0 ? '#ff3b5c' : '#ffffff';
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.fillText(v, kx + 10, ky + 36);
    });

    // Draw live oscilloscope & angular clustering canvases directly
    ctx.drawImage(this.dashboard.scopeCanvas, padX + 18, padY + 104, 670, 240);
    ctx.drawImage(this.dashboard.angleCanvas, padX + 704, padY + 104, 378, 240);

    // ML note
    ctx.fillStyle = '#ffd54f';
    ctx.font = '11px "Inter", sans-serif';
    ctx.fillText(
      `Simulated ML Output (${s.ml.confidence.toFixed(1)}% conf): ${s.ml.classification} | Faults/1k cyc: ${s.ml.ratePer1k.toFixed(1)} | Dom. Angle: ${s.ml.dominantAngle}`,
      padX + 18,
      padY + boxH - 18
    );
    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        ctx.fillText(line, x, curY);
        line = words[n] + ' ';
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, curY);
  }
}
