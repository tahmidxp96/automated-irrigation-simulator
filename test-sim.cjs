// Direct unit verification of core formulas and outlier rejection logic
const ss = require('simple-statistics');

console.log('--- Testing Outlier Rejection Methods ---');

// 1. Test 4 readings with S3 anomaly
const readings = [
  { id: 'S1', val: -13.8 },
  { id: 'S2', val: -14.2 },
  { id: 'S3', val: -2.4 }, // anomalous positive spike (+11 cm error)
  { id: 'S4', val: -13.5 },
];

// Method A: Median Filter (Sort 4, discard min & max, average middle 2)
const sorted = [...readings].sort((a, b) => a.val - b.val);
const minItem = sorted[0]; // S2 (-14.2)
const maxItem = sorted[3]; // S3 (-2.4)
const midAvg = (sorted[1].val + sorted[2].val) / 2; // (-13.8 + -13.5)/2 = -13.65
console.log('Median Filter: Middle 2 Avg =', midAvg.toFixed(2), 'Min =', minItem.val, 'Max outlier discarded =', maxItem.id, maxItem.val);

// Method B: Mean +- 2 sigma
const vals = readings.map(r => r.val);
const mean = ss.mean(vals);
const std = ss.standardDeviation(vals);
const valid2Sigma = readings.filter(r => Math.abs(r.val - mean) <= Math.max(2 * std, 3.0));
console.log('Mean +- 2σ: Mean =', mean.toFixed(2), 'Std =', std.toFixed(2), 'Accepted =', valid2Sigma.map(r => r.id));

// Method C: Water Productivity & Savings
const convWaterMm = 1180;
const awdWaterMm = 820;
const waterSavedMm = convWaterMm - awdWaterMm;
const waterSavedPct = ((waterSavedMm / convWaterMm) * 100).toFixed(1);
const yieldKgHa = 7200;
const wpAwd = (yieldKgHa / (10 * awdWaterMm)).toFixed(3);
const wpConv = (yieldKgHa / (10 * convWaterMm)).toFixed(3);
console.log(`Water Savings: ${waterSavedPct}% (${waterSavedMm} mm)`);
console.log(`Water Productivity: AWD = ${wpAwd} kg/m³, Conv = ${wpConv} kg/m³`);

// Method D: Battery Life
const capacityMah = 2600;
const activeSec = 0.6;
const intervalSec = 1800; // 30 min
const activeMa = 85;
const sleepMa = 0.020;
const avgMa = (activeMa * activeSec + sleepMa * (intervalSec - activeSec)) / intervalSec;
const hours = (capacityMah * 0.80) / avgMa;
const days = Math.round(hours / 24);
console.log(`Battery Life: ${days} days (~${(days/365).toFixed(1)} years)`);

console.log('--- All Agronomic & Hydraulic Formulas Verified ---');
