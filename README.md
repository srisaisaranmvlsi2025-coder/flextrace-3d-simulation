# FlexTrace — 3D Engineering Prototype Simulation

**Motion-Synchronized Intermittent Cable Fault Detection & Predictive Maintenance System**

An interactive, cinematic Three.js / WebGL 3D engineering prototype simulation built to demonstrate the mechanical design, conceptual mixed-signal PCB architecture, loopback diagnostic wiring, real-time motion-synchronized fault capture, and industrial diagnostics console of **FlexTrace**.

---

## Running Locally

### Prerequisites
- Node.js v18+ (tested on v20.11.1)
- npm

### Installation & Start
```bash
npm install
npm run dev
```
Then open the local URL printed by Vite (typically `http://localhost:5173`) in any modern WebGL2-capable browser.

### Production Build
```bash
npm run build
npm run preview
```

---

## Public Deployment

The app builds to a self-contained static bundle in `dist/` with relative asset paths (`base: './'`) so it can be hosted publicly on any static provider:

- **Netlify (Drag & Drop or Git)**:
  - Fastest zero-CLI option: Run `npm run build`, go to [app.netlify.com/drop](https://app.netlify.com/drop), and drag the `dist/` folder onto the page to get a live public URL immediately.
  - Or connect your Git repo (`netlify.toml` is preconfigured with `npm run build` → `dist`).
- **GitHub Pages (Automated CI)**:
  - Push this folder to a GitHub repository on branch `main`.
  - In repository **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
  - `.github/workflows/deploy.yml` will automatically build and publish `dist/` to `https://<username>.github.io/<repo>/`.
- **Vercel / Cloudflare Pages**:
  - Import the repository (`vercel.json` is preconfigured), or deploy directly from CLI with `npx vercel --prod` (`npm run build`, output `dist`).

---

## Key Features Implemented

1. **Mechanical Cable Testing Fixture (`src/three/models/TestFixture.js`)**:
   - CNC-machined 6061-T6 aluminium baseplate (`280 × 160 × 8 mm` scaled) with engraved `-120°` to `+120°` protractor dial and M4 corner mounting bolts.
   - Fixed cable clamp with rubber strain relief boot and stationary breakout terminal block.
   - Geared servo/stepper motor inside an open aluminium mounting turret with flexible jaw coupler and rotary shaft.
   - Coaxial incremental rotary encoder with bridge mounting bracket.
   - Motorized rotating cable clamp housing the rotating-end loopback jumper (`Core 1 ↔ Core 2`).
   - Real-time dynamically deformed flexible multi-core industrial cable with a toggleable transparent jacket cutaway revealing the active loopback cores and spare cores.

2. **Portable Electronics Enclosure & Conceptual Custom PCB (`src/three/models/EnclosureAndPCB.js`)**:
   - Aluminium chassis with smoked polycarbonate cutaway lid (toggleable solid/cutaway), front engraved faceplate, and brass M3 standoffs.
   - Conceptual Rev 0.1 FR4 PCB (`144 × 96 × 1.6 mm` scaled) physically separating the **Low-Voltage Diagnostic & MCU Zone** from the **Isolated Motor Power & Driver Zone** with a keepout barrier.
   - Individual 3D component sub-assemblies: Renesas RA6E2 LQFP-64 MCU (conceptual mapping), crystal, decoupling caps, SWD header, Comparator + TVS diodes, ADC sense amplifier + shunt, Encoder JST interface, USB-C interface, Cable Test Loop terminal block, 0.96" live 3D I2C OLED display & status LEDs, 24V→5V→3.3V power regulation stage, and heatsinked motor driver.
   - Animated **PCB Exploded View** with vertical dashed guide lines and interactive callouts.

3. **Electrical Signal Flow & Loopback Topology (`src/three/models/WiringAndSignals.js`)**:
   - Color-coded animated pulses for all 5 paths:
     - **Encoder → RA6E2 MCU** (Cyan)
     - **Cable Diagnostic Loop → Comparator → MCU** (Emerald / Crimson on fault)
     - **ADC Measurement Circuit → MCU** (Violet)
     - **MCU → Motor Driver → Motor** (Orange)
     - **MCU → USB → Laptop** (Blue)
   - Conceptual circuit schematic modal (`Schematic & Assumptions`) clearly explaining that the 2-core loopback identifies a **faulty pair** rather than an individual conductor, and that motor power never carries diagnostic test current.

4. **Interactive Engineering Mode & Cinematic Presentation Mode**:
   - **Interactive Mode**: Start/Pause/Reset, speed (`15–180 °/s`), angular range (`±30°–±120°`), Healthy vs Intermittent Fault injection (selectable fault angle, direction `CW`/`CCW`/`BOTH`, and interruption duration), 6 camera/assembly views, component click-to-inspect, and full Laptop Diagnostics Console.
   - **Presentation Mode**: Automated ~2.5-minute, 8-scene guided demonstration with smooth camera transitions, narration cards, scene pills, play/pause, replay, and timeline scrubber.

---

## Engineering Disclaimers & Assumptions
- **Conceptual PCB Design**: Component placement, silkscreen, and Renesas RA6E2 pin/peripheral assignments are conceptual (Rev 0.1) and have not been routed or verified on physical hardware.
- **Simulated Telemetry & ML**: Loop resistance (`0.42 Ω` nominal), comparator pulse waveforms, fault durations, and the predictive-maintenance ML classification are illustrative simulated outputs rather than measurements from a physical test bench.
