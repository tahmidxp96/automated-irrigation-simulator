import * as ss from 'simple-statistics';
import { OutlierMethod, OutlierLogEntry, SensorId } from '../types';
import { SENSOR_MIN_RANGE_CM, SENSOR_MAX_RANGE_CM } from './sensorPhysics';

export interface RawSensorInput {
  sensorId: SensorId;
  waterLevelCm: number; // Standing water (>= 0 cm)
  perchedWaterLevelCm?: number; // Sub-surface perched water table (cm)
  rawDistanceCm: number;
  isValidPhysicalRange: boolean;
  packetLoss: boolean;
  batteryLow: boolean;
  isTubeSensor?: boolean;
}

export interface OutlierRejectionResult {
  consolidatedWaterLevelCm: number; // Standing surface water (>= 0 cm)
  consolidatedPerchedLevelCm: number; // Root-zone perched level (can be <= 0 cm)
  validSensors: SensorId[];
  rejectedSensors: {
    sensorId: SensorId;
    waterLevelCm: number;
    reason: 'Statistical Outlier' | 'Range Violation' | 'ESP-NOW Timeout' | 'Sensor Hardware Fault';
    detail: string;
  }[];
  confidenceLevel: 'HIGH' | 'MEDIUM (FALLBACK)' | 'LOW (SINGLE SENSOR)' | 'ZERO (FAULT)';
  triggerSensorId?: SensorId;
  isConservativeTrigger: boolean;
  outlierLogEntries: OutlierLogEntry[];
}

export function evaluateOutliersAndConsolidate(
  inputs: RawSensorInput[],
  method: OutlierMethod,
  minValidSensors: number = 3,
  dat: number = 0,
  triggerThresholdCm: number | null = null
): OutlierRejectionResult {
  const rejectedSensors: OutlierRejectionResult['rejectedSensors'] = [];
  const outlierLogEntries: OutlierLogEntry[] = [];
  const nowTime = `DAT ${dat} 08:00`;

  // Step 1: Physical validation & packet communication checks
  const physicallyValidInputs: RawSensorInput[] = [];

  for (const s of inputs) {
    if (s.packetLoss) {
      rejectedSensors.push({
        sensorId: s.sensorId,
        waterLevelCm: s.waterLevelCm,
        reason: 'ESP-NOW Timeout',
        detail: 'Packet dropped or RSSI below receiver sensitivity threshold',
      });
      outlierLogEntries.push({
        id: `outlier-${dat}-${s.sensorId}-${outlierLogEntries.length}`,
        dat,
        timeStr: nowTime,
        sensorId: s.sensorId,
        rawReadingCm: s.waterLevelCm,
        reason: 'ESP-NOW Timeout',
        consolidatedResultCm: 0,
        methodUsed: method,
      });
      continue;
    }

    if (!s.isValidPhysicalRange) {
      rejectedSensors.push({
        sensorId: s.sensorId,
        waterLevelCm: s.waterLevelCm,
        reason: 'Range Violation',
        detail: `Physical ultrasonic distance ${s.rawDistanceCm.toFixed(1)} cm outside limits (${SENSOR_MIN_RANGE_CM}-${SENSOR_MAX_RANGE_CM} cm)`,
      });
      outlierLogEntries.push({
        id: `outlier-${dat}-${s.sensorId}-${outlierLogEntries.length}`,
        dat,
        timeStr: nowTime,
        sensorId: s.sensorId,
        rawReadingCm: s.waterLevelCm,
        reason: 'Range Violation',
        consolidatedResultCm: 0,
        methodUsed: method,
      });
      continue;
    }

    physicallyValidInputs.push(s);
  }

  // If 0 physically valid sensors
  if (physicallyValidInputs.length === 0) {
    // No trustworthy reading: never fall back to a rejected sensor. The caller holds the last
    // valid value and the FSM enters STATE_FAULT (pump blocked).
    return {
      consolidatedWaterLevelCm: 0,
      consolidatedPerchedLevelCm: 0,
      validSensors: [],
      rejectedSensors,
      confidenceLevel: 'ZERO (FAULT)',
      isConservativeTrigger: false,
      outlierLogEntries,
    };
  }

  // Step 2: Statistical outlier rejection based on selected method
  const candidateList = [...physicallyValidInputs];
  const validSensorIds: SensorId[] = [];
  let consolidatedLevel = 0;

  if (candidateList.length === 1) {
    // Only 1 sensor available
    validSensorIds.push(candidateList[0].sensorId);
    consolidatedLevel = candidateList[0].waterLevelCm;
  } else if (candidateList.length === 2) {
    // 2 sensors: cannot reliably discard min/max without discarding all, take mean
    validSensorIds.push(candidateList[0].sensorId, candidateList[1].sensorId);
    consolidatedLevel = (candidateList[0].waterLevelCm + candidateList[1].waterLevelCm) / 2;
  } else {
    // 3 or 4 sensors
    const values = candidateList.map((c) => c.waterLevelCm);

    switch (method) {
      case 'Median Filter': {
        if (candidateList.length === 4) {
          // Sort 4 readings, discard min and max, average middle 2
          const sorted = [...candidateList].sort((a, b) => a.waterLevelCm - b.waterLevelCm);
          const minItem = sorted[0];
          const maxItem = sorted[3];
          const middleItems = [sorted[1], sorted[2]];

          // Check if min or max is a true deviation
          const midAvg = (middleItems[0].waterLevelCm + middleItems[1].waterLevelCm) / 2;
          const minDev = Math.abs(minItem.waterLevelCm - midAvg);
          const maxDev = Math.abs(maxItem.waterLevelCm - midAvg);

          // In standard 4-sensor median filter: discard extremes
          // If deviation is meaningful (> 3.5 cm deviation from middle average to avoid micro-topography false positives)
          if (minDev > 3.5) {
            rejectedSensors.push({
              sensorId: minItem.sensorId,
              waterLevelCm: minItem.waterLevelCm,
              reason: 'Statistical Outlier',
              detail: `Deviated by ${minDev.toFixed(1)} cm below median band (threshold 3.5 cm)`,
            });
            outlierLogEntries.push({
              id: `outlier-${dat}-${minItem.sensorId}-${outlierLogEntries.length}`,
              dat,
              timeStr: nowTime,
              sensorId: minItem.sensorId,
              rawReadingCm: minItem.waterLevelCm,
              reason: 'Statistical Outlier',
              consolidatedResultCm: 0,
              methodUsed: method,
            });
          } else {
            middleItems.push(minItem);
          }

          if (maxDev > 3.5) {
            rejectedSensors.push({
              sensorId: maxItem.sensorId,
              waterLevelCm: maxItem.waterLevelCm,
              reason: 'Statistical Outlier',
              detail: `Deviated by ${maxDev.toFixed(1)} cm above median band (threshold 3.5 cm)`,
            });
            outlierLogEntries.push({
              id: `outlier-${dat}-${maxItem.sensorId}-${outlierLogEntries.length}`,
              dat,
              timeStr: nowTime,
              sensorId: maxItem.sensorId,
              rawReadingCm: maxItem.waterLevelCm,
              reason: 'Statistical Outlier',
              consolidatedResultCm: 0,
              methodUsed: method,
            });
          } else {
            middleItems.push(maxItem);
          }

          for (const item of middleItems) {
            validSensorIds.push(item.sensorId);
          }
          consolidatedLevel =
            middleItems.reduce((acc, curr) => acc + curr.waterLevelCm, 0) / middleItems.length;
        } else {
          // 3 sensors: median is middle value
          const sorted = [...candidateList].sort((a, b) => a.waterLevelCm - b.waterLevelCm);
          const medianVal = sorted[1].waterLevelCm;
          for (const item of sorted) {
            if (Math.abs(item.waterLevelCm - medianVal) > 4.0) {
              rejectedSensors.push({
                sensorId: item.sensorId,
                waterLevelCm: item.waterLevelCm,
                reason: 'Statistical Outlier',
                detail: `Exceeded median tolerance (>4.0 cm deviation)`,
              });
              outlierLogEntries.push({
                id: `outlier-${dat}-${item.sensorId}-${outlierLogEntries.length}`,
                dat,
                timeStr: nowTime,
                sensorId: item.sensorId,
                rawReadingCm: item.waterLevelCm,
                reason: 'Statistical Outlier',
                consolidatedResultCm: 0,
                methodUsed: method,
              });
            } else {
              validSensorIds.push(item.sensorId);
            }
          }
          const validItems = candidateList.filter((c) => validSensorIds.includes(c.sensorId));
          consolidatedLevel =
            validItems.length > 0
              ? validItems.reduce((sum, c) => sum + c.waterLevelCm, 0) / validItems.length
              : medianVal;
        }
        break;
      }

      case 'Mean ± 2σ': {
        const mean = ss.mean(values);
        const stdDev = ss.standardDeviation(values);

        // If standard deviation is trivial (<0.2 cm), all readings agree
        if (stdDev < 0.2) {
          for (const item of candidateList) {
            validSensorIds.push(item.sensorId);
          }
          consolidatedLevel = mean;
        } else {
          // Reject readings outside Mean ± 2*stdDev (or at least ±2.5 cm if std is small)
          const thresholdBand = Math.max(2 * stdDev, 3.0);
          for (const item of candidateList) {
            const diff = Math.abs(item.waterLevelCm - mean);
            if (diff > thresholdBand) {
              rejectedSensors.push({
                sensorId: item.sensorId,
                waterLevelCm: item.waterLevelCm,
                reason: 'Statistical Outlier',
                detail: `Outside ±2σ band (diff ${diff.toFixed(1)} cm > band ${thresholdBand.toFixed(1)} cm)`,
              });
              outlierLogEntries.push({
                id: `outlier-${dat}-${item.sensorId}-${outlierLogEntries.length}`,
                dat,
                timeStr: nowTime,
                sensorId: item.sensorId,
                rawReadingCm: item.waterLevelCm,
                reason: 'Statistical Outlier',
                consolidatedResultCm: 0,
                methodUsed: method,
              });
            } else {
              validSensorIds.push(item.sensorId);
            }
          }

          const accepted = candidateList.filter((c) => validSensorIds.includes(c.sensorId));
          consolidatedLevel =
            accepted.length > 0
              ? ss.mean(accepted.map((c) => c.waterLevelCm))
              : mean;
        }
        break;
      }

      case 'IQR': {
        // Calculate Q1, Q3, IQR
        const sortedVals = [...values].sort((a, b) => a - b);
        const q1 = ss.quantile(sortedVals, 0.25);
        const q3 = ss.quantile(sortedVals, 0.75);
        const iqr = q3 - q1;
        const lowerBound = q1 - Math.max(1.5 * iqr, 2.5);
        const upperBound = q3 + Math.max(1.5 * iqr, 2.5);

        for (const item of candidateList) {
          if (item.waterLevelCm < lowerBound || item.waterLevelCm > upperBound) {
            rejectedSensors.push({
              sensorId: item.sensorId,
              waterLevelCm: item.waterLevelCm,
              reason: 'Statistical Outlier',
              detail: `Outside [${lowerBound.toFixed(1)}, ${upperBound.toFixed(1)}] IQR fence`,
            });
            outlierLogEntries.push({
              id: `outlier-${dat}-${item.sensorId}-${outlierLogEntries.length}`,
              dat,
              timeStr: nowTime,
              sensorId: item.sensorId,
              rawReadingCm: item.waterLevelCm,
              reason: 'Statistical Outlier',
              consolidatedResultCm: 0,
              methodUsed: method,
            });
          } else {
            validSensorIds.push(item.sensorId);
          }
        }

        const accepted = candidateList.filter((c) => validSensorIds.includes(c.sensorId));
        consolidatedLevel =
          accepted.length > 0
            ? ss.mean(accepted.map((c) => c.waterLevelCm))
            : ss.median(values);
        break;
      }

      case 'Z-Score': {
        // Robust Modified Z-Score using Median Absolute Deviation (MAD)
        const med = ss.median(values);
        const absDevs = values.map((v) => Math.abs(v - med));
        const mad = ss.median(absDevs);

        for (const item of candidateList) {
          const modZ = mad > 0.05 ? (0.6745 * Math.abs(item.waterLevelCm - med)) / mad : Math.abs(item.waterLevelCm - med) / 1.5;
          if (modZ > 2.2 && Math.abs(item.waterLevelCm - med) > 2.5) {
            rejectedSensors.push({
              sensorId: item.sensorId,
              waterLevelCm: item.waterLevelCm,
              reason: 'Statistical Outlier',
              detail: `Modified Z-Score |z| = ${modZ.toFixed(2)} > 2.2`,
            });
            outlierLogEntries.push({
              id: `outlier-${dat}-${item.sensorId}-${outlierLogEntries.length}`,
              dat,
              timeStr: nowTime,
              sensorId: item.sensorId,
              rawReadingCm: item.waterLevelCm,
              reason: 'Statistical Outlier',
              consolidatedResultCm: 0,
              methodUsed: method,
            });
          } else {
            validSensorIds.push(item.sensorId);
          }
        }

        const accepted = candidateList.filter((c) => validSensorIds.includes(c.sensorId));
        consolidatedLevel =
          accepted.length > 0
            ? ss.mean(accepted.map((c) => c.waterLevelCm))
            : med;
        break;
      }
    }
  }

  // Calculate consolidated root-zone perched level:
  // All 4 sub-stations (S1-S4) are perforated AWD field-water tubes.
  // The consensus median across healthy tubes directly measures the perched water table meniscus!
  const validItems = candidateList.filter((c) => validSensorIds.includes(c.sensorId));
  const validPerchedVals = validItems.map((c) => c.perchedWaterLevelCm ?? c.waterLevelCm);

  const consolidatedPerched =
    validPerchedVals.length > 0
      ? ss.median(validPerchedVals)
      : consolidatedLevel;

  // Update consolidated result in outlier log entries
  for (const log of outlierLogEntries) {
    log.consolidatedResultCm = Number(consolidatedLevel.toFixed(2));
  }

  // Determine Confidence Level
  let confidence: OutlierRejectionResult['confidenceLevel'] = 'HIGH';
  if (validSensorIds.length >= minValidSensors) {
    confidence = 'HIGH';
  } else if (validSensorIds.length >= 2) {
    confidence = 'MEDIUM (FALLBACK)';
  } else if (validSensorIds.length === 1) {
    confidence = 'LOW (SINGLE SENSOR)';
  } else {
    confidence = 'ZERO (FAULT)';
  }

  // Decision rule: Conservative approach - if ANY valid sensor <= trigger threshold -> trigger pump
  let isConservativeTrigger = false;
  let triggerSensorId: SensorId | undefined = undefined;

  if (triggerThresholdCm !== null) {
    // If trigger threshold is below soil (< 0 cm, e.g. -15 cm AWD), evaluate perched root-zone level
    // If trigger threshold is >= 0 cm (e.g. 0.0 cm surface dry or +2 cm ponding), evaluate standing water
    let lowestVal = Infinity;
    for (const r of validItems) {
      const evalLevel = triggerThresholdCm < 0 ? (r.perchedWaterLevelCm ?? r.waterLevelCm) : r.waterLevelCm;
      if (evalLevel <= triggerThresholdCm && evalLevel < lowestVal) {
        lowestVal = evalLevel;
        triggerSensorId = r.sensorId;
        isConservativeTrigger = true;
      }
    }
  }

  return {
    consolidatedWaterLevelCm: Number(Math.max(0, consolidatedLevel).toFixed(2)),
    consolidatedPerchedLevelCm: Number(consolidatedPerched.toFixed(2)),
    validSensors: validSensorIds,
    rejectedSensors,
    confidenceLevel: confidence,
    triggerSensorId,
    isConservativeTrigger,
    outlierLogEntries,
  };
}
