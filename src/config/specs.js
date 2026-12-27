/**
 * FlexTrace Engineering Parameters & Conceptual Design Specifications
 * Units in Three.js world space: 1 unit = 100 mm (0.1 m) -> so 1 mm = 0.01 units.
 * All electrical values and pin assignments are clearly marked as conceptual/illustrative.
 */

export const MM = 0.01;

export const DIMENSIONS = {
  baseplate: { width: 280 * MM, depth: 160 * MM, thickness: 8 * MM },
  enclosure: { width: 175 * MM, depth: 125 * MM, height: 56 * MM, wall: 2.5 * MM },
  pcb: { width: 144 * MM, depth: 96 * MM, thickness: 1.6 * MM },
  cable: { span: 185 * MM, outerDiameter: 9.5 * MM, coreDiameter: 1.8 * MM },
  encoder: { diameter: 38 * MM, length: 34 * MM },
  motor: { size: 42 * MM, length: 48 * MM },
  shaft: { diameter: 8 * MM }
};

export const SIGNAL_COLORS = {
  encoder: 0x00e5ff,      // Cyan: Encoder -> RA6E2 MCU
  diagnostic: 0x00ff88,   // Emerald: Cable Loop -> Comparator -> MCU
  fault: 0xff3b5c,        // Crimson: Fault / Open Loop Interrupt
  adc: 0xb388ff,          // Violet: ADC Conditioning -> MCU
  motor: 0xff9100,        // Amber/Orange: MCU -> Motor Driver -> Motor
  usb: 0x448aff           // Blue: MCU -> USB -> Laptop
};

export const COMPONENT_INFO = {
  'ra6e2-mcu': {
    title: 'Renesas RA6E2 Microcontroller (Conceptual Mapping)',
    category: 'Electronic • Core Processing',
    summary: 'Arm Cortex-M33 MCU in LQFP-64 package (conceptual board integration). Captures high-speed comparator edge interrupts, samples quadrature encoder position, reads ADC loop voltage drop, drives motor control PWM/DIR, and streams packets via USB FS.',
    specs: [
      'Package: LQFP-64 (10 × 10 mm) on conceptual PCB',
      'Inputs: Quadrature Encoder A/B/Z, Comparator IRQ, ADC sense',
      'Outputs: Motor Driver Step/Dir/PWM, Status LEDs, I2C OLED, USB',
      'Status: Pinout & firmware mapping conceptual (unverified)'
    ]
  },
  'custom-pcb': {
    title: 'FlexTrace Custom PCB (Conceptual Rev 0.1)',
    category: 'Electronic • Mixed-Signal Carrier',
    summary: '144 × 96 × 1.6 mm FR4 board with physical silkscreen & copper keepout separating the Low-Voltage Diagnostic Sensing Zone (left) from the Higher-Current Motor Power & Driver Zone (right).',
    specs: [
      'Dimensions: 144 × 96 × 1.6 mm FR4, ENIG finish',
      'Isolation: Dedicated keepout barrier between 24V motor & 3.3V sense',
      'Mounting: 4× M3 brass standoffs inside aluminium enclosure',
      'Note: Conceptual layout — routing & pinout not finalized'
    ]
  },
  'comparator': {
    title: 'High-Speed Window / Threshold Comparator IC',
    category: 'Electronic • Fault Detection Front-End',
    summary: 'Monitors voltage across the cable loopback sensing divider. Any micro-interruption (> threshold) immediately toggles the digital comparator output to trigger an MCU hardware capture interrupt.',
    specs: [
      'Topology: Voltage divider + reference threshold comparator',
      'Purpose: Sub-millisecond transient open-circuit detection',
      'Protection: Series current-limiting resistor + TVS/Schottky clamp',
      'Status: Illustrative circuit topology'
    ]
  },
  'adc-circuit': {
    title: 'ADC Conditioning & Loop Resistance Sense Circuit',
    category: 'Electronic • Analog Measurement',
    summary: 'Precision shunt resistor, RC anti-aliasing filter, and buffer stage feeding the RA6E2 ADC to monitor gradual contact resistance drift (predictive wear indicator) before total wire fracture.',
    specs: [
      'Function: Measures mV drop across loopback pair',
      'Nominal Baseline: ~0.42 Ω simulated loop resistance',
      'Filtering: Low-pass RC stage to reject motor switching noise'
    ]
  },
  'motor-driver': {
    title: 'Isolated Motor Driver Stage + Heatsink',
    category: 'Electronic • Motion Actuation',
    summary: 'Receives low-voltage step/direction/PWM commands from the RA6E2 MCU and switches the 24V rail (assumed) to drive the geared test-fixture motor. Kept isolated from diagnostic loop current.',
    specs: [
      'Supply Rail: 24V DC (engineering assumption)',
      'Thermal: Extruded anodized aluminium heatsink',
      'Protection: Bulk electrolytic + flyback/snubber diodes'
    ]
  },
  'power-reg': {
    title: 'Multi-Rail Power Regulation (24V → 5V → 3.3V)',
    category: 'Electronic • Power Supply',
    summary: 'DC barrel/terminal input feeds a buck converter for 5V logic/encoder power and a clean low-noise 3.3V LDO for the RA6E2 MCU and analog diagnostic bridge.',
    specs: [
      'Input: 24V DC external supply (assumed)',
      'Rails: 24V Motor | 5V Encoder/Aux | 3.3V MCU & Analog Sense',
      'Indicators: Individual rail power status LEDs'
    ]
  },
  'usb-comm': {
    title: 'USB-C Telemetry Interface & ESD Protection',
    category: 'Electronic • Host Communication',
    summary: 'Streams motion-synchronized angle, cycle count, resistance trend, and fault timestamp packets from the MCU to the laptop monitoring dashboard.',
    specs: [
      'Connector: USB-C receptacle with ESD diode array',
      'Data: Real-time fault events & waveform stream'
    ]
  },
  'oled-display': {
    title: '0.96" Local Status OLED & Indicator LEDs',
    category: 'Electronic • Local HMI',
    summary: 'Displays live shaft angle, cycle count, and loop status directly on the portable instrument without needing to look at the laptop.',
    specs: [
      'Interface: I2C header on PCB',
      'LEDs: PWR, LOOP OK (Green), FAULT LATCH (Red), USB TX/RX'
    ]
  },
  'test-terminals': {
    title: 'External Cable Test Loopback Terminals (J1)',
    category: 'Electronic • Sensor I/O',
    summary: '4-pin pluggable terminal block connecting the two stationary ends of the cable-under-test loop into the diagnostic bridge. Never shares current paths with the motor.',
    specs: [
      'Topology: 2-core closed loopback (identifies faulty pair)',
      'Diagnostic Current: Low-voltage 3.3V mA-level test signal'
    ]
  },
  'baseplate': {
    title: 'CNC Aluminium Baseplate (280 × 160 × 8 mm)',
    category: 'Mechanical • Fixture Chassis',
    summary: 'Rigid brushed 6061-T6 aluminium baseplate with rubber isolation feet, M4 threaded mounting pattern, and engraved rotary angle protractor (-120° to +120°).',
    specs: [
      'Dimensions: 280 × 160 × 8 mm',
      'Purpose: Eliminates mechanical deflection between fixed & rotating clamps'
    ]
  },
  'fixed-clamp': {
    title: 'Fixed Cable Clamp & Stationary Breakout Block',
    category: 'Mechanical • Cable Anchor',
    summary: 'Machined two-piece saddle clamp bolted to the baseplate with rubber strain relief. Holds the stationary end of the cable and breaks out Core 1 & Core 2 to the FlexTrace diagnostic terminals.',
    specs: [
      'Fasteners: 2× M3 socket head cap screws',
      'Interface: Stationary test-lead terminal block'
    ]
  },
  'rotating-clamp': {
    title: 'Motorized Rotating Cable Clamp & Loopback Jumper',
    category: 'Mechanical • Dynamic End-Effector',
    summary: 'Clamps the moving end of the cable onto the rotary shaft hub and houses the loopback jumper that shorts Core 1 and Core 2 together to complete the electrical continuity loop.',
    specs: [
      'Motion: Programmable CW / CCW sweep up to ±120°',
      'Jumper: Bridges Core 1 ↔ Core 2 at rotating end'
    ]
  },
  'test-cable': {
    title: 'Flexible Multi-Core Industrial Cable Under Test',
    category: 'Mechanical / Electrical • Specimen',
    summary: 'Multi-core flexible cable subjected to repeated torsional & bending fatigue. Two active cores form the loopback pair monitored continuously for movement-dependent micro-interruptions.',
    specs: [
      'Span: ~185 mm active flex zone',
      'Topology: 2 cores active in loopback; spare cores & shield visible in cutaway',
      'Limitation: Loopback detects a faulty pair, not which single core failed'
    ]
  },
  'motor': {
    title: 'Geared Servo / Stepper Actuator + Mounting Bracket',
    category: 'Mechanical • Drive System',
    summary: 'Drives the rotary shaft through a rigid L-bracket and flexible jaw coupling. Mechanically rotates the cable fixture only — carries zero diagnostic test current.',
    specs: [
      'Frame: NEMA-17 / 42 mm geared actuator (illustrative)',
      'Mounting: Anodized L-bracket with stiffening gussets & M3 screws'
    ]
  },
  'encoder': {
    title: 'Incremental Rotary Encoder & Bracket',
    category: 'Mechanical / Sensor • Angle Feedback',
    summary: 'Coupled directly to the rotary shaft to measure instantaneous angular position and rotation direction, synchronizing every micro-fault event to an exact mechanical angle.',
    specs: [
      'Output: Quadrature A/B + Index Z pulses to RA6E2',
      'Resolution: Illustrative 1000+ PPR / 0.1° effective angular readout'
    ]
  },
  'enclosure': {
    title: 'Portable Aluminium & Acrylic Cutaway Enclosure',
    category: 'Mechanical • Instrument Housing',
    summary: 'Compact benchtop instrument housing (~175 × 125 × 56 mm) protecting the custom PCB, with labelled front/rear I/O ports and a removable transparent cutaway lid for inspection.',
    specs: [
      'Material: Brushed anodized aluminium + smoked polycarbonate cutaway',
      'Ports: 24V Power In, USB-C, Motor Out, Encoder In, Cable Test Loop'
    ]
  },
  'laptop': {
    title: 'Host Engineering Laptop & Monitoring Dashboard',
    category: 'System • Data Analysis & ML',
    summary: 'Receives USB telemetry from the RA6E2 MCU, plots live waveforms and angular fault clustering, logs event timestamps, and runs the simulated predictive-maintenance classifier.',
    specs: [
      'Connection: USB-C to FlexTrace enclosure',
      'Outputs: Faults/1,000 cycles, resistance trend, simulated ML health class'
    ]
  }
};
