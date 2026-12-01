import fs from 'fs';
import path from 'path';
import { runFullSimulation } from './src/engine/simulationEngine';
import { BRRI_DEFAULT_CONFIG } from './src/engine/constants';

console.log('Running simulation with Safe AWD-15 and 4 distributed AWD tube sub-stations...');
const result = runFullSimulation({
  config: BRRI_DEFAULT_CONFIG,
  forcedOutlierSensor: null,
});

console.log('Simulation complete!');
console.log('Records count:', result.records.length);
console.log('AWD Events count:', result.awdEvents.length);
console.log('Water saved %:', result.metrics.waterSavedPct);
console.log('Water saved mm:', result.metrics.waterSavedMm);
console.log('Outlier rejection rate %:', result.metrics.outlierRejectionRatePct);

// Preserve all original record properties while adding flat sensor helpers
const exportRecords = result.records.map((r) => ({
  ...r,
  s1: r.sensorReadings.S1.waterLevelCm,
  s2: r.sensorReadings.S2.waterLevelCm,
  s3: r.sensorReadings.S3.waterLevelCm,
  s4: r.sensorReadings.S4.waterLevelCm,
  s1_outlier: r.sensorReadings.S1.isOutlier,
  s2_outlier: r.sensorReadings.S2.isOutlier,
  s3_outlier: r.sensorReadings.S3.isOutlier,
  s4_outlier: r.sensorReadings.S4.isOutlier,
}));

const outData = {
  metrics: result.metrics,
  awdEvents: result.awdEvents,
  convEvents: result.convEvents,
  allOutlierLogs: result.allOutlierLogs,
  records: exportRecords,
};

const targetPath = path.resolve(process.cwd(), 'field_experiment_data.json');
fs.writeFileSync(targetPath, JSON.stringify(outData, null, 2), 'utf-8');
console.log('Successfully wrote complete updated data to:', targetPath);
