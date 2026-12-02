# Automated AWD Irrigation Simulator

A browser-based simulator for a four-sensor **Safe Alternate Wetting and Drying (AWD)** irrigation controller for Boro rice (BRRI dhan29) in Mymensingh, Bangladesh. It runs a full season day by day, compares the controller with continuous flooding under the same weather and soil, and produces the figures, tables and manuscript for the accompanying thesis.

> **Simulation, not field data.** Seasonal water, energy and pumping results come from the model in `src/engine/`. The only measured data in the project are the 2021 lysimeter sensor calibration (see `docs-2021/`). Grain yield is an assumed constant, not a model output.

Live app: `https://tahmidxp96.github.io/automated-irrigation-simulator/` (once GitHub Pages is enabled; see below).

## What it does

- **Field & System:** live plot of the four field-water tube sensors, pump state and controller state machine.
- **Firmware:** the controller rules and a step-by-step log of each simulated day.
- **Charts, Energy & Cost, Results:** seasonal water balance, pump events, energy, cost and stage water supply.
- **Outliers:** every sensor reading rejected by the range gate or consensus filter, and why.
- **Figures / Paper:** publication figures and a working paper whose numbers update with the current settings; export to LaTeX, Word or PDF.

## Running locally

Requires Node.js 22.

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # engine unit tests (Vitest)
npm run lint       # oxlint
npm run typecheck  # tsc -b
npm run build      # production build in dist/
```

## Model in brief

| Part | Approach |
| --- | --- |
| Weather | ERA5 reanalysis daily data for Mymensingh, 2023–2024 (`src/data/mymensinghWeather.json`) |
| Crop water use | FAO-56 reference ET × stage crop coefficient |
| Field water | Daily single-bucket balance: rain + irrigation − ETc − seepage/percolation (default 1.6 mm/day, adjustable) |
| Sensors | Four ultrasonic sensors over perforated tubes; temperature-compensated speed of sound, per-model noise, packet loss, seeded faults |
| Filtering | Range gate (15–55 cm), then median band (default), mean ± 2σ, IQR or modified Z-score consensus |
| Controller | Six growth stages; Safe AWD (−15 cm) and mild AWD (−10 cm) triggers, days-after-drying backup trigger, 60-min pump watchdog, anti-cycling rest |
| Conventional reference | Same weather, soil and pump; re-flood to 6 cm whenever ponding falls to 2 cm |

Runs are deterministic: every random draw uses a seeded generator, so the same settings always give the same season.

## Regenerating the thesis

The thesis (`thesis/output/Thesis_Automated_AWD_Irrigation_Khan.docx`) is built entirely from simulator output.

```bash
pip install -r thesis/requirements.txt
npm run thesis
```

This exports the default run and a sensitivity analysis (6 planting dates × 3 percolation rates × DAD trigger on/off) to `thesis/simulation_data.json`, renders the equations and figures, and writes the Word document. Bracketed placeholders (supervisor, acknowledgements) need to be filled in by hand.

## Repository layout

```
src/engine/        simulation engine, sensor physics, outlier rejection, statistics (+ tests)
src/components/    React UI
src/data/          weather data and generated sensitivity summary
scripts/           data export for the thesis
thesis/            figure, equation and manuscript generators
firmware/          2021 prototype firmware (credentials removed)
docs-2021/         2021 prototype report and calibration data
```

## Deployment

- **CI** (`.github/workflows/ci.yml`) runs lint, type check, tests and a build on every pull request and on pushes to `main`.
- **GitHub Pages** (`.github/workflows/deploy-pages.yml`) builds with the repository name as the base path and deploys on every push to `main`. Enable it once under **Settings → Pages → Source: GitHub Actions**.

## Citation

Khan, M. T. H. (2026). *Automated AWD Irrigation Simulator* [Software]. Bangladesh Agricultural University. https://github.com/tahmidxp96/automated-irrigation-simulator
