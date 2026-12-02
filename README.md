# ClearTone — Research-Grounded Hearing Screening

[![CI & Deploy](https://github.com/atmtrujillo/ClearTone-HearingScreening/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/atmtrujillo/ClearTone-HearingScreening/actions/workflows/ci-cd.yml)
[![Live Site](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0d9488.svg)](https://atmtrujillo.github.io/ClearTone-HearingScreening/)
[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](./LICENSE)

**Live App:** https://atmtrujillo.github.io/ClearTone-HearingScreening/

**ClearTone** is a 100% client-side, accessible hearing screening web application built with React, TypeScript, Vite, Tailwind CSS, and the native **Web Audio API**. It screens each ear independently across standard audiometric frequencies (`250–8,000 Hz`) plus extended high frequencies (`10–16 kHz`) and compares estimated thresholds against **ISO 7029:2017** age- and sex-specific normative ranges.

> **Medical Disclaimer:** ClearTone is an educational hearing screening tool, not a medical diagnosis. Consumer headphones and home environments cannot replace acoustically calibrated clinical audiometry. If you experience sudden hearing loss, ear pain, tinnitus, dizziness, or noticeable ear asymmetry, please consult a licensed audiologist or physician.

---

## Demo (Silent Walkthrough)

![ClearTone Silent Walkthrough](./docs/cleartone-demo.gif)

*Silent 30-second walkthrough (no audio track): Setup Wizard → Calibration → Pure-Tone Screening → High-Frequency Check → Interactive ISO 7029:2017 SVG Audiogram.*  
*[Download / view full HD silent MP4 (`1280×780`, no sound)](./docs/cleartone-demo.mp4)*

---

## Features

- **5-Step Guided Setup Wizard**
  1. **User Profile:** Age (`18–90`, with graceful `<18` young-adult baseline handling) and biological sex (`Female`, `Male`, or `Combined average`) for ISO 7029:2017 reference curves.
  2. **Headphone & ANC Guidance:** Records listening hardware (`Over-ear ANC On/Off`, `In-ear ANC On/Off`, or `Speakers` with degraded-isolation warning) and advises disabling Spatial Audio / Dolby Atmos / custom EQ.
  3. **Ambient Noise Check:** Optional local microphone RMS room-noise meter (`AnalyserNode`) with *Quiet*, *Moderate*, and *Too Loud* states plus a one-click skip option.
  4. **Left / Right Stereo Isolation Check:** Hard-panned (`-1` / `+1`) melodic chimes to verify correct ear placement and stereo separation.
  5. **Relative Volume Calibration:** Anchors a soft pulsed `1,000 Hz` tone at 50% device volume to establish a personal baseline.
- **Two-Part Hearing Screening**
  - **Part A (Pure-Tone Screening):** Modified Hughson-Westlake staircase (`-10 dB` down / `+5 dB` up, ascending lock) across `1000, 2000, 4000, 6000, 8000, 500, 250 Hz` per ear, with randomized `1.5s–3.2s` inter-stimulus delays, silent catch trials, Spacebar shortcut, Pause, and always-visible Emergency Mute / Stop.
  - **Part B (Extended High-Frequency Check):** Steps through `10, 12, 14, and 16 kHz` at a safe capped reference level.
- **Click-Free Web Audio DSP & Safety Guardrails**
  - Smooth `28 ms` linear attack and release gain ramps (`setValueAtTime` + `linearRampToValueAtTime`) on every tone burst and smooth `25 ms` fade-out on mid-tone cancellation.
  - Hard master ceiling via `DynamicsCompressorNode` limiter (`-12 dB`, `20:1`) and clamped maximum linear gain (`<= 0.25`).
- **Custom Responsive SVG Audiogram & Insights**
  - Standard clinical layout (`-10` to `100 dB` inverted Y-axis, logarithmic `250–8,000 Hz` X-axis), Blue `X` (Left) and Red `O` (Right) traces.
  - Shaded ISO 7029:2017 10th–90th percentile band + dashed median line.
  - Toggleable **Speech Banana & Everyday Sounds** overlay, ear visibility controls, and interactive hover/tap point inspection.
  - Automatic detection of Left/Right asymmetry (`>= 15 dB` across `>= 2` adjacent frequencies), `4 kHz` notch patterns, and high-frequency roll-off.
  - Local `localStorage` history with session comparison, deletion, and clean `@media print` PDF/print summary export.

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run unit tests (Vitest)
npm test

# Type-check and build for production
npm run build
```

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`
- **Audio:** Native Web Audio API (`OscillatorNode`, `GainNode`, `StereoPannerNode`, `DynamicsCompressorNode`, `AnalyserNode`)
- **Testing:** Vitest

---

## License

This project is licensed under the **MIT License** — anyone is free to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the software. See [LICENSE](./LICENSE) for full details.
