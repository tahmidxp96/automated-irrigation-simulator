/**
 * Exports the default simulation run plus a planting-date x trigger-rule x percolation
 * sensitivity analysis to thesis/simulation_data.json. The thesis generator reads every
 * number it reports from this file. Run with: npm run thesis:data
 */
import fs from 'fs';
import path from 'path';
import { runFullSimulation } from '../src/engine/simulationEngine';
import { BRRI_DEFAULT_CONFIG } from '../src/engine/constants';
import type { SimulatorConfig } from '../src/types';

const PLANTING_DATES = ['2023-01-05', '2023-01-15', '2023-01-25', '2024-01-05', '2024-01-15', '2024-01-25'];
const PERCOLATION_MM_DAY = [1.6, 2.4, 3.2];

const withOverrides = (date: string, dad: boolean, perc: number): SimulatorConfig => ({
  ...BRRI_DEFAULT_CONFIG,
  safety: { ...BRRI_DEFAULT_CONFIG.safety, dadTriggerEnabled: dad },
  field: { ...BRRI_DEFAULT_CONFIG.field, transplantingDate: date, percolationMmDay: perc },
});

const result = runFullSimulation({ config: BRRI_DEFAULT_CONFIG, forcedOutlierSensor: null });

const sensitivity = [] as Array<Record<string, number | string | boolean>>;
for (const dad of [true, false]) {
  for (const perc of PERCOLATION_MM_DAY) {
    for (const date of PLANTING_DATES) {
      const m = runFullSimulation({ config: withOverrides(date, dad, perc) }).metrics;
      sensitivity.push({
        plantingDate: date,
        dadTriggerEnabled: dad,
        percolationMmDay: perc,
        awdWaterMm: m.totalAwdWaterMm,
        convWaterMm: m.totalConvWaterMm,
        waterSavedPct: m.waterSavedPct,
        awdEvents: m.totalAwdEvents,
        convEvents: m.totalConvEvents,
        energySavedPct: m.energySavedPct,
      });
    }
  }
}

const exportRecords = result.records.map((r) => ({
  ...r,
  s1: r.sensorReadings.S1.waterLevelCm,
  s2: r.sensorReadings.S2.waterLevelCm,
  s3: r.sensorReadings.S3.waterLevelCm,
  s4: r.sensorReadings.S4.waterLevelCm,
  sensorReadings: undefined,
  outlierEntries: undefined,
}));

const out = {
  generatedFrom: 'src/engine/simulationEngine.ts (default BRRI configuration, seed 20240115)',
  config: BRRI_DEFAULT_CONFIG,
  metrics: result.metrics,
  awdEvents: result.awdEvents,
  convEvents: result.convEvents,
  outlierCount: result.allOutlierLogs.length,
  records: exportRecords,
  sensitivity,
};

const target = path.resolve(process.cwd(), 'thesis/simulation_data.json');
fs.writeFileSync(target, JSON.stringify(out, null, 1));
console.log(`Wrote ${target}: ${result.awdEvents.length} AWD events, ${result.metrics.waterSavedPct}% saved`);

// Small summary the in-app paper imports, so its sensitivity statements stay in sync.
const range = (dad: boolean) => {
  const v = sensitivity.filter((r) => r.dadTriggerEnabled === dad).map((r) => r.waterSavedPct as number);
  return { minPct: Math.min(...v), maxPct: Math.max(...v), runs: v.length };
};
const summary = {
  plantingDates: PLANTING_DATES,
  percolationMmDay: PERCOLATION_MM_DAY,
  dadOn: range(true),
  dadOff: range(false),
};
const summaryTarget = path.resolve(process.cwd(), 'src/data/sensitivitySummary.json');
fs.writeFileSync(summaryTarget, JSON.stringify(summary, null, 2) + '\n');
console.log(`Wrote ${summaryTarget}`);
