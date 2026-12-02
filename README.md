<div align="center">

# 🌾 Automated AWD Irrigation Simulator

**A browser-based digital twin of a four-sensor Safe Alternate Wetting and Drying (AWD) irrigation controller for Boro rice in Bangladesh.**

[![CI](https://github.com/tahmidxp96/automated-irrigation-simulator/actions/workflows/ci.yml/badge.svg)](https://github.com/tahmidxp96/automated-irrigation-simulator/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/tahmidxp96/automated-irrigation-simulator/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/tahmidxp96/automated-irrigation-simulator/actions/workflows/deploy-pages.yml)
[![Live demo](https://img.shields.io/badge/demo-live-10b981?logo=githubpages&logoColor=white)](https://tahmidxp96.github.io/automated-irrigation-simulator/)
<br/>
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/tested_with-Vitest-6e9f18?logo=vitest&logoColor=white)
![ESP32 / ESP8266](https://img.shields.io/badge/firmware-ESP8266%20%2B%20ESP--NOW-e7352c?logo=espressif&logoColor=white)

### [▶ Open the live simulator](https://tahmidxp96.github.io/automated-irrigation-simulator/)

<br/>

<img src="docs/screenshots/field-system.png" alt="Field & System view of the simulator, showing the growth stage, weather, controller state and field topology" width="100%"/>

</div>

---

## Contents

- [Overview](#overview)
- [Key results](#key-results)
- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Architecture](#architecture)
- [Quick start](#quick-start)
- [The thesis](#the-thesis)
- [2021 prototype and firmware](#2021-prototype-and-firmware)
- [Repository layout](#repository-layout)
- [CI and deployment](#ci-and-deployment)
- [Contributing](#contributing)
- [Citation](#citation)
- [License](#license)

## Overview

Alternate Wetting and Drying lets a rice field dry down below the soil surface before it is re-flooded, which saves irrigation water without the yield penalty of continuous drought. The catch is that farmers have to walk out and read a perforated field-water tube by hand. This project designs a controller that does that automatically: **four ultrasonic sensors** sit over field-water tubes in the four corners of a plot, a **consensus filter** throws out faulty readings, and a **stage-aware state machine** decides when to switch the pump on and off.

The simulator runs a full 157-day Boro season for **BRRI dhan29** in **Mymensingh, Bangladesh**, one day at a time, on real ERA5 reanalysis weather. Every run compares the AWD controller against conventional continuous flooding under the same weather, soil and pump, then turns the result into charts, energy and cost figures, publication figures and a working paper that updates as you change the settings.

> [!IMPORTANT]
> **This is a simulation study, not a field trial.** Seasonal water, energy and pumping results come from the model in [`src/engine/`](src/engine). The only measured data in the project is the **2021 lysimeter calibration** of the prototype sensors (see [`docs-2021/`](docs-2021)). Grain yield is an assumed constant (7.2 t/ha for both methods), not a model output. A field season with the four-tube system is still needed to confirm the results.

## Key results

All figures below are simulation outputs for the default configuration (transplanting 15 Jan 2024, percolation 1.6 mm/day, seed `20240115`, days-after-disappearance backup trigger **on**).

| Metric | Automated AWD | Continuous flooding | Difference |
| --- | ---: | ---: | ---: |
| Irrigation water applied | 772.6 mm | 815.5 mm | **−42.9 mm (−5.3%)** |
| Pump events | 15 | 18 | −3 |
| Pump runtime | 12.5 h | 13.3 h | −0.8 h |
| Pump energy | 32.5 kWh | 34.6 kWh | −2.1 kWh (−6.1%) |
| Electricity cost (500 m² plot) | ৳276 | ৳294 | −৳18 |

**Sensitivity.** Across 18 runs (6 planting dates in 2023 and 2024 × 3 percolation rates of 1.6, 2.4 and 3.2 mm/day), water savings ranged from **1.2% to 10.8%** with the DAD backup trigger on, and from 6.2% to 15.1% with it off. The DAD rule re-floods earlier and more safely, so it trades some savings for a lower risk of crop stress.

**Measured calibration (2021).** In 14 readings against a meter scale in the BINA lysimeter, the ultrasonic sensor had a mean accuracy of 96.5% (range 89.7–99.7%) and an RMSE of 0.15 cm. The test covered only 2.9–4.1 cm of ponding, so a calibration over the full −20 to +10 cm operating range is still needed.

<p align="center">
  <img src="public/figures/fig1_seasonal_hydrology.png" alt="Seasonal hydrology: daily rainfall above, and the four tube sensors, consolidated water level, stage trigger thresholds and pump refill events below" width="90%"/>
  <br/><sub><i>Simulated 2024 season: ERA5 rainfall (top), the four tube sensors and consolidated perched water level with stage triggers and pump refills (bottom).</i></sub>
</p>

## Features

| | |
| --- | --- |
| 🛰️ **Field & System** | Live view of the four tube sensors, pump state and controller state machine, with interactive schematics of the sub-station circuit, gateway and contactor, telemetry data flow and decision-gate flowchart. |
| 💻 **Firmware** | The controller's rules and a step-by-step log of what the central station decided on each simulated day, and why. |
| 📈 **Charts** | Perched water table against all four sensors and rainfall, consolidated water balance, cumulative water use, sensor small multiples and a pumping Gantt chart. |
| ⚡ **Energy & Cost** | Pump energy and electricity cost per event, plus the solar and battery budget of the sensor nodes. |
| 🧪 **Outliers** | Every reading rejected by the range gate or consensus filter, which sensor it came from, and why it was rejected. Inject sensor faults from the toolbar to stress-test the filter. |
| 🏁 **Results** | Season KPIs and a head-to-head AWD vs conventional table, including stage-by-stage water supply against BRRI requirements. |
| 🖼️ **Figures** | Publication-quality figures generated from the current run. |
| 📄 **Paper** | A working IEEE-style manuscript whose numbers update with your settings. Export it to PDF, Word or a LaTeX ZIP. |
| 🎛️ **Everything is adjustable** | Pump, sensor network, outlier method, field, stage thresholds, safety rules and power settings live in the sidebar, with undo and redo, a season picker, side-by-side compare mode and CSV/PDF/ZIP export. |
| 🔁 **Deterministic** | Every random draw uses a seeded generator, so the same settings always reproduce the same season. |

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/charts.png" alt="Charts tab: perched water table against the four sensors and rainfall"/><p align="center"><sub><b>Charts</b>: water table, sensors and rainfall</sub></p></td>
    <td width="50%"><img src="docs/screenshots/results.png" alt="Results tab: key performance indicators"/><p align="center"><sub><b>Results</b>: season KPIs</sub></p></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/outliers.png" alt="Outliers tab: rejection distribution by sensor"/><p align="center"><sub><b>Outliers</b>: rejections by sub-station</sub></p></td>
    <td><img src="docs/screenshots/thesis.png" alt="Paper tab: live manuscript"/><p align="center"><sub><b>Paper</b>: live manuscript with PDF, Word and LaTeX export</sub></p></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/firmware.png" alt="Firmware tab: controller rules and daily decision log"/><p align="center"><sub><b>Firmware</b>: controller rules and daily log</sub></p></td>
    <td><img src="docs/screenshots/power.png" alt="Energy and Cost tab"/><p align="center"><sub><b>Energy & Cost</b>: pump and sensor-node energy</sub></p></td>
  </tr>
</table>

## How it works

Each simulated day runs through the same pipeline:

```mermaid
flowchart LR
    W["ERA5 weather<br/>Mymensingh 2023–24"] --> B["Daily water balance<br/>rain + irrigation − ETc − percolation"]
    B --> S["4 ultrasonic sensors<br/>noise, packet loss, faults"]
    S --> F["Outlier rejection<br/>range gate + consensus"]
    F --> C["Stage-aware FSM<br/>AWD trigger, DAD backup"]
    C -->|pump on / off| P["Pump model<br/>energy + cost"]
    P --> B
    B --> R["Conventional flooding<br/>reference run"]
```

| Part | Approach |
| --- | --- |
| **Weather** | ERA5 reanalysis daily data for Mymensingh, 2023–2024 ([`src/data/mymensinghWeather.json`](src/data/mymensinghWeather.json)) |
| **Crop water use** | FAO-56 reference ET × stage crop coefficient |
| **Field water** | Daily single-bucket balance: rain + irrigation − ETc − seepage/percolation (default 1.6 mm/day, adjustable) |
| **Sensors** | Four ultrasonic sensors over perforated tubes, with temperature-compensated speed of sound, per-model noise, packet loss and seeded faults |
| **Filtering** | Range gate (15–55 cm), then a median-band (default), mean ± 2σ, IQR or modified Z-score consensus |
| **Controller** | Six growth stages. Safe AWD (−15 cm) in tillering and grain filling, mild AWD (−10 cm) at panicle initiation, continuous shallow flood at establishment and flowering, drainage before harvest. A days-after-disappearance (DAD) backup trigger, a 60-minute pump watchdog and a 120-minute anti-cycling rest add safety. |
| **Conventional reference** | Same weather, soil and pump; re-flood to 6 cm whenever ponding falls to 2 cm |

The full set of equations is available in the app under **Equations** and in the thesis.

## Architecture

```mermaid
flowchart TB
    subgraph UI["React UI (src/components)"]
        NAV[Navbar and toolbar] --- SIDE[Sidebar parameters]
        TABS["Tabs: Field & System · Firmware · Charts · Energy & Cost<br/>Figures · Outliers · Results · Paper"]
    end
    STORE["Zustand store<br/>src/store/useSimulatorStore.ts<br/>config, undo/redo, active day"]
    subgraph ENGINE["Simulation engine (src/engine, pure TypeScript)"]
        SIM[simulationEngine.ts] --> PHYS[sensorPhysics.ts]
        SIM --> OUT[outlierRejection.ts]
        SIM --> FSM[fsm.ts]
        SIM --> REAL[fieldRealism.ts]
        SIM --> STATS[stats.ts]
    end
    DATA[("src/data<br/>ERA5 weather,<br/>sensitivity summary")]
    EXPORT["Exports<br/>PDF · Word · LaTeX · CSV · ZIP"]
    THESIS["thesis/ pipeline<br/>Python figures + .docx"]

    UI <--> STORE
    STORE --> SIM
    DATA --> SIM
    UI --> EXPORT
    SIM -. scripts/export_simulation_data.ts .-> THESIS
```

- **The engine is UI-free.** `src/engine/` is plain TypeScript with no React dependency, so the same code drives the browser app, the Vitest unit tests and the thesis data export.
- **State lives in one Zustand store**, which holds the configuration, undo/redo history and the current day. Results are recomputed from the configuration, so every view stays consistent.
- **The site is fully static.** There is no backend: the app is built by Vite and served from GitHub Pages, and exports are generated in the browser with jsPDF, JSZip and KaTeX.

**Tech stack:** React 19, TypeScript 6, Vite 8, Tailwind CSS 4, Zustand, KaTeX, jsPDF, JSZip, lucide-react, Vitest and oxlint. The thesis pipeline uses Python with matplotlib and python-docx.

## Quick start

Requires **Node.js 22**.

```bash
git clone https://github.com/tahmidxp96/automated-irrigation-simulator.git
cd automated-irrigation-simulator
npm ci
npm run dev          # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm test` | Run the engine unit tests (Vitest) |
| `npm run lint` | Lint with oxlint |
| `npm run typecheck` | Type-check with `tsc -b` |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run thesis` | Regenerate the thesis data, figures and Word document |

## The thesis

> **Design, Prototype Calibration and Simulation-Based Evaluation of a Multi-Sensor Controller for Safe Alternate Wetting and Drying in Boro Rice**
> Md. Tahmid Hassan Khan, Department of Farm Power and Machinery, Bangladesh Agricultural University

The thesis ([`thesis/output/Thesis_Automated_AWD_Irrigation_Khan.docx`](thesis/output/Thesis_Automated_AWD_Irrigation_Khan.docx)) is built entirely from simulator output, so every number in it can be traced back to the code. It reports two parts separately: the measured 2021 sensor calibration, and the simulated seasonal performance of the proposed field controller.

To regenerate it:

```bash
pip install -r thesis/requirements.txt
npm run thesis
```

This exports the default run and the sensitivity analysis (6 planting dates × 3 percolation rates × DAD trigger on/off) to `thesis/simulation_data.json`, renders the equations and figures, and writes the Word document. Bracketed placeholders (supervisor, acknowledgements) are filled in by hand.

## 2021 prototype and firmware

Before the simulator, a laboratory prototype was built and tested in a lysimeter at the Bangladesh Institute of Nuclear Agriculture (BINA), Mymensingh. The reports are in [`docs-2021/`](docs-2021) and the firmware is in [`firmware/2021-prototype/`](firmware/2021-prototype).

| File | Role |
| --- | --- |
| [`sub_station.ino`](firmware/2021-prototype/sub_station.ino) | Sensor node: ESP8266 with an ultrasonic distance sensor, sending readings to the gateway over **ESP-NOW** |
| [`main_station.ino`](firmware/2021-prototype/main_station.ino) | Central station: receives the four sensor readings, checks for stale data, drives the pump relay and OLED display, and connects to Blynk for remote monitoring and OTA updates |

Credentials have been removed from the firmware. Set your own Blynk token and Wi-Fi details before flashing. The simulator models the proposed field-scale version of this design (ESP32 central station, four tube sub-stations); that field version has not yet been deployed for a season.

## Repository layout

```
.
├── src/
│   ├── engine/          # simulation engine, sensor physics, outlier rejection, FSM, stats (+ tests)
│   ├── components/      # React UI: tabs, charts, schematics, modals, paper view
│   ├── store/           # Zustand store
│   ├── data/            # ERA5 weather and generated sensitivity summary
│   └── utils/           # Word manuscript export
├── public/figures/      # publication figures and schematics used by the app
├── scripts/             # thesis data export
├── thesis/              # figure, equation and manuscript generators, and the built thesis
├── firmware/            # 2021 prototype firmware (credentials removed)
├── docs-2021/           # 2021 prototype reports and calibration
├── docs/screenshots/    # README screenshots
└── .github/workflows/   # CI and GitHub Pages deployment
```

## CI and deployment

- **CI** ([`ci.yml`](.github/workflows/ci.yml)) runs lint, type check, unit tests and a production build on every pull request and every push to `main`.
- **Deploy** ([`deploy-pages.yml`](.github/workflows/deploy-pages.yml)) builds the site with the repository name as the base path and publishes it to **GitHub Pages** on every push to `main`. The live site is at **https://tahmidxp96.github.io/automated-irrigation-simulator/**.

## Contributing

Issues and pull requests are welcome, whether that is a bug in the model, a new outlier filter, better field data, or a UI improvement.

1. Fork the repo and create a branch from `main`.
2. Make your change. If you touch `src/engine/`, add or update a test in `src/engine/__tests__/`.
3. Run `npm run lint && npm run typecheck && npm test && npm run build` before opening the PR. CI runs the same checks.
4. Keep results honest: anything produced by the model should be labelled as simulated.

If you have measured field data for AWD in Boro rice that could be used to validate the model, please open an issue.

## Citation

If you use this simulator in your work, please cite:

```bibtex
@software{khan2026awd,
  author      = {Khan, Md. Tahmid Hassan},
  title       = {Automated AWD Irrigation Simulator},
  year        = {2026},
  institution = {Bangladesh Agricultural University},
  url         = {https://github.com/tahmidxp96/automated-irrigation-simulator}
}
```

## License

No license has been chosen yet, so all rights are reserved by the author for now. Please open an issue if you would like to reuse the code.

<div align="center">
<sub>Built for Boro rice farmers in Bangladesh 🇧🇩</sub>
</div>
