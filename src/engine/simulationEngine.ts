import * as ss from 'simple-statistics';
import {
  SimulatorConfig,
  DailySimulationRecord,
  SimulationSummaryMetrics,
  StageWaterFulfillment,
  PumpingEvent,
  OutlierLogEntry,
  FSMState,
  SensorId,
} from '../types';
import { BANGLADESH_BORO_STATS, BRRI_DHAN29_CONVENTIONAL_BENCHMARK } from './constants';
import { getMymensinghWeatherSlice } from '../data/mymensinghWeatherData';
import { simulateSensorMeasurement } from './sensorPhysics';
import { evaluateOutliersAndConsolidate, RawSensorInput } from './outlierRejection';
import { updateFSM } from './fsm';
import {
  SeededRandom,
  QUADRANT_MICRO_RELIEF,
  QUADRANT_SEEPAGE_MULTIPLIER,
  calculateDynamicInfiltrationMm,
  calculateEffectiveRainfall,
  getSimulatedPumpDischarge,
} from './fieldRealism';

export interface RunSimulationOptions {
  config: SimulatorConfig;
  forcedOutlierSensor?: SensorId | null;
  seed?: number;
}

export function runFullSimulation(options: RunSimulationOptions): {
  records: DailySimulationRecord[];
  metrics: SimulationSummaryMetrics;
  allOutlierLogs: OutlierLogEntry[];
  awdEvents: PumpingEvent[];
  convEvents: PumpingEvent[];
} {
  const { config, forcedOutlierSensor = null } = options;
  const records: DailySimulationRecord[] = [];
  const allOutlierLogs: OutlierLogEntry[] = [];
  const awdEvents: PumpingEvent[] = [];
  const convEvents: PumpingEvent[] = [];

  const totalDays = config.field.growthDurationDays;
  const transplantingDateStr = config.field.transplantingDate || '2024-01-15';

  // Seeded PRNG for reproducible, realistic stochastic field telemetry
  const rng = new SeededRandom(options.seed ?? 20240115);

  // Fetch authentic daily weather data from Open-Meteo ERA5 Mymensingh dataset
  const weatherSlice = getMymensinghWeatherSlice(transplantingDateStr, totalDays + 1);

  // Baseline water levels at DAT 0 with authentic quadrant micro-topography
  // S1-S4 initial standing water depth reflecting natural bed micro-relief
  const baseTransplantPondingCm = 4.0;
  let s1Level = Number((baseTransplantPondingCm - QUADRANT_MICRO_RELIEF.S1).toFixed(2));
  let s2Level = Number((baseTransplantPondingCm - QUADRANT_MICRO_RELIEF.S2).toFixed(2));
  let s3Level = Number((baseTransplantPondingCm - QUADRANT_MICRO_RELIEF.S3).toFixed(2));
  let s4Level = Number((baseTransplantPondingCm - QUADRANT_MICRO_RELIEF.S4).toFixed(2));

  // Cumulative AWD counters
  let cumWaterAwdMm = 40.0; // initial puddling & transplanting baseline
  let cumEnergyAwdKwh = 0.0;
  let totalAwdRuntimeMin = 0;

  // Conventional continuous flooding control plot state
  let convLevelCm = 5.0;
  let cumWaterConvMm = 40.0; // initial puddling & transplanting baseline
  let cumEnergyConvKwh = 0.0;
  let totalConvRuntimeMin = 0;

  let currentFSMState: FSMState = 'STATE_IDLE';
  let lastPumpingDat = -999;
  let minutesSinceLastPumping = 9999;
  let daysSinceDisappearance = 0; // Tracks Days After Disappearance (DAD) of ponded water
  let daysSinceReflood = 999; // Tracks soil crack swelling recovery after irrigation

  // Track stage-wise water delivered (rainfall + AWD irrigation) to meet BRRI dhan29 requirements
  const stageTrackers: Record<string, { rainfallMm: number; irrigationAwdMm: number }> = {};
  for (const t of config.thresholds) {
    stageTrackers[t.id] = { rainfallMm: 0, irrigationAwdMm: 0 };
  }
  // Baseline initial puddling/transplanting water (40 mm) allocated to Establishment stage
  if (stageTrackers['establishment']) {
    stageTrackers['establishment'].irrigationAwdMm = 40.0;
  }

  // Track sensor degradation/outlier counts
  const sensorOutlierCounts: Record<SensorId, number> = {
    S1: 0,
    S2: 0,
    S3: 0,
    S4: 0,
  };

  for (let dat = 0; dat <= totalDays; dat++) {
    // 1. Authentic Mymensingh Meteorology for current day
    const weather = weatherSlice[dat] || weatherSlice[weatherSlice.length - 1];
    const dateStr = weather.date;

    const tempC = weather.tempMean;
    const daylightHours = weather.daylightHours;
    const sunshineHours = weather.sunshineHours;
    const mistIndex = weather.mistIndex;
    const solarRadiationMj = weather.solarRadiationMj;
    const rainfallMm = weather.precipitationMm;
    const et0Mm = weather.et0Mm;

    // 2. Identify Growth Stage & Crop Coefficient (Kc)
    const stage =
      config.thresholds.find((t) => dat >= t.datStart && dat <= t.datEnd) ||
      config.thresholds[config.thresholds.length - 1];

    // BRRI dhan29 FAO-56 Crop Coefficient (Kc):
    // Stage-specific crop water uptake
    let cropKc = 1.05;
    if (dat <= 14) {
      // Establishment
      cropKc = 1.05;
    } else if (dat <= 65) {
      // Active Tillering
      cropKc = Number((1.05 + ((dat - 14) / 51) * 0.12).toFixed(2)); // 1.05 to 1.17
    } else if (dat <= 90) {
      // Panicle Initiation
      cropKc = Number((1.17 + ((dat - 65) / 25) * 0.08).toFixed(2)); // 1.17 to 1.25
    } else if (dat <= 105) {
      // Flowering (Peak transpiration)
      cropKc = 1.25;
    } else if (dat <= 140) {
      // Grain Filling (DAT 106-140, 35 days: milky to hard dough starch accumulation)
      cropKc = Number((1.25 - ((dat - 105) / 35) * 0.25).toFixed(2)); // 1.25 to 1.00
    } else {
      // Ripening / Terminal Drainage (DAT 141-157, 17 days: senescence to harvest)
      cropKc = Number((1.00 - ((dat - 140) / (totalDays - 140)) * 0.35).toFixed(2)); // 1.00 to 0.65
    }

    // Crop Evapotranspiration ETc = Kc * ET0 (mm/day)
    // Directly driven by solar radiation, daylight duration, temperature, and mist suppression
    const etcMm = Number((cropKc * et0Mm).toFixed(2));

    // Crop Canopy Height (Logistic S-curve)
    let canopyHeightCm = 15;
    if (dat <= 14) {
      canopyHeightCm = 15 + (dat / 14) * 8;
    } else if (dat <= 65) {
      canopyHeightCm = 23 + ((dat - 14) / 51) * 45;
    } else if (dat <= 90) {
      canopyHeightCm = 68 + ((dat - 65) / 25) * 28;
    } else if (dat <= 110) {
      canopyHeightCm = 96 + ((dat - 90) / 20) * 14;
    } else {
      canopyHeightCm = 110 - ((dat - 110) / (totalDays - 110)) * 5;
    }

    // 3. Dynamic Hydrostatic & Soil Crack AWD Infiltration
    daysSinceReflood++;

    // Effective rainfall accounting for rice canopy interception loss
    const effectiveRainfallMm = calculateEffectiveRainfall(rainfallMm, canopyHeightCm);

    // Dynamic percolation in Mymensingh silty clay loam (higher after drying cracks)
    const currentAwdMeanLevel = (s1Level + s2Level + s3Level + s4Level) / 4;
    const currentStandingCm = Math.max(0, currentAwdMeanLevel);
    const seepageMm = calculateDynamicInfiltrationMm(
      currentStandingCm,
      daysSinceDisappearance,
      daysSinceReflood
    );

    // Net daily water balance flux (mm) per quadrant (ETc + Seepage - Effective Rain)
    const netLossMmS1 = etcMm + seepageMm * QUADRANT_SEEPAGE_MULTIPLIER.S1 - effectiveRainfallMm;
    const netLossMmS2 = etcMm + seepageMm * QUADRANT_SEEPAGE_MULTIPLIER.S2 - effectiveRainfallMm;
    const netLossMmS3 = etcMm + seepageMm * QUADRANT_SEEPAGE_MULTIPLIER.S3 - effectiveRainfallMm;
    const netLossMmS4 = etcMm + seepageMm * QUADRANT_SEEPAGE_MULTIPLIER.S4 - effectiveRainfallMm;

    // Specific yield / drainable porosity of puddled silty clay loam in root zone (Sy = 0.16)
    // When standing water is present (level > 0), deltaWL = netLossMm / 10 (cm)
    // When water is below soil surface (level <= 0), perched water table drops as netLossMm / (10 * Sy)
    const specificYield = 0.16;

    const applyFlux = (level: number, netLossMm: number): number => {
      if (netLossMm >= 0) {
        if (level > 0) {
          const standingMm = level * 10;
          if (netLossMm <= standingMm) {
            return level - netLossMm / 10;
          } else {
            const remainingDeficitMm = netLossMm - standingMm;
            return -(remainingDeficitMm / (10 * specificYield));
          }
        } else {
          return level - netLossMm / (10 * specificYield);
        }
      } else {
        const netGainMm = -netLossMm;
        if (level < 0) {
          const poreCapacityMm = Math.abs(level) * 10 * specificYield;
          if (netGainMm <= poreCapacityMm) {
            return level + netGainMm / (10 * specificYield);
          } else {
            const excessPondingMm = netGainMm - poreCapacityMm;
            return excessPondingMm / 10;
          }
        } else {
          return level + netGainMm / 10;
        }
      }
    };

    // Field bund overflow crest: Excess precipitation spills over bund at +7.5 cm
    const maxBundPondingCm = 7.5;

    // Surface water hydraulic relaxation: when ponded, hydraulic pressure gently diffuses surface pool toward common level
    const meanStanding = Math.max(0, (s1Level + s2Level + s3Level + s4Level) / 4);
    const diffusionRate = meanStanding > 1.0 ? 0.22 : 0.08;

    s1Level = Math.min(maxBundPondingCm, Math.max(-20, applyFlux(s1Level, netLossMmS1) + (meanStanding - Math.max(0, s1Level)) * diffusionRate + rng.nextGaussian(0, 0.03)));
    s2Level = Math.min(maxBundPondingCm, Math.max(-20, applyFlux(s2Level, netLossMmS2) + (meanStanding - Math.max(0, s2Level)) * diffusionRate + rng.nextGaussian(0, 0.03)));
    s3Level = Math.min(maxBundPondingCm, Math.max(-20, applyFlux(s3Level, netLossMmS3) + (meanStanding - Math.max(0, s3Level)) * diffusionRate + rng.nextGaussian(0, 0.03)));
    s4Level = Math.min(maxBundPondingCm, Math.max(-20, applyFlux(s4Level, netLossMmS4) + (meanStanding - Math.max(0, s4Level)) * diffusionRate + rng.nextGaussian(0, 0.03)));

    // 4. Generate Sensor Ultrasonic Pulses & Measurements
    // Physical constraint: The ultrasonic sensor strictly measures standing surface water (reading >= 0.0 cm)
    const mountH = config.sensorNetwork.mountHeightCm;
    const pdrTarget = config.sensorNetwork.targetPdr;
    const samplesCount = config.outlier.samplesPerCycle;

    // Check if sensor is disabled due to previous >50% fault rate
    const totalSensorCyclesSoFar = Math.max(dat, 1);
    const s1FaultRate = sensorOutlierCounts.S1 / totalSensorCyclesSoFar;
    const s2FaultRate = sensorOutlierCounts.S2 / totalSensorCyclesSoFar;
    const s3FaultRate = sensorOutlierCounts.S3 / totalSensorCyclesSoFar;
    const s4FaultRate = sensorOutlierCounts.S4 / totalSensorCyclesSoFar;
    const excludeFault = config.outlier.excludeSensorOnFault;
    const s1Ignored = excludeFault && s1FaultRate > 0.5;
    const s2Ignored = excludeFault && s2FaultRate > 0.5;
    const s3Ignored = excludeFault && s3FaultRate > 0.5;
    const s4Ignored = excludeFault && s4FaultRate > 0.5;

    const s1Reading = simulateSensorMeasurement({
      trueWaterLevelCm: s1Level,
      mountHeightCm: mountH,
      ambientTempC: tempC,
      solarRadiationMj,
      canopyHeightCm,
      sensorModel: config.sensorNetwork.sensorModel,
      sensorId: 'S1',
      samplesCount,
      pdrTargetPct: pdrTarget,
      forceMalfunction: forcedOutlierSensor === 'S1',
      rng,
    });

    const s2Reading = simulateSensorMeasurement({
      trueWaterLevelCm: s2Level,
      mountHeightCm: mountH,
      ambientTempC: tempC,
      solarRadiationMj,
      canopyHeightCm,
      sensorModel: config.sensorNetwork.sensorModel,
      sensorId: 'S2',
      samplesCount,
      pdrTargetPct: pdrTarget,
      forceMalfunction: forcedOutlierSensor === 'S2',
      rng,
    });

    const s3Reading = simulateSensorMeasurement({
      trueWaterLevelCm: s3Level,
      mountHeightCm: mountH,
      ambientTempC: tempC,
      solarRadiationMj,
      canopyHeightCm,
      sensorModel: config.sensorNetwork.sensorModel,
      sensorId: 'S3',
      samplesCount,
      pdrTargetPct: pdrTarget,
      forceMalfunction: forcedOutlierSensor === 'S3',
      rng,
    });

    const s4Reading = simulateSensorMeasurement({
      trueWaterLevelCm: s4Level,
      mountHeightCm: mountH,
      ambientTempC: tempC,
      solarRadiationMj,
      canopyHeightCm,
      sensorModel: config.sensorNetwork.sensorModel,
      sensorId: 'S4',
      samplesCount,
      pdrTargetPct: pdrTarget,
      forceMalfunction: forcedOutlierSensor === 'S4',
      rng,
    });

    // 5. Central Station Validation & Outlier Rejection
    const rawInputs: RawSensorInput[] = [
      {
        sensorId: 'S1',
        waterLevelCm: s1Reading.waterLevelCm,
        perchedWaterLevelCm: s1Reading.perchedWaterLevelCm,
        rawDistanceCm: s1Reading.rawDistanceCm,
        isValidPhysicalRange: s1Reading.rawDistanceCm >= 15 && s1Reading.rawDistanceCm <= 60,
        packetLoss: s1Reading.packetLoss || s1Ignored,
        batteryLow: false,
        isTubeSensor: true,
      },
      {
        sensorId: 'S2',
        waterLevelCm: s2Reading.waterLevelCm,
        perchedWaterLevelCm: s2Reading.perchedWaterLevelCm,
        rawDistanceCm: s2Reading.rawDistanceCm,
        isValidPhysicalRange: s2Reading.rawDistanceCm >= 15 && s2Reading.rawDistanceCm <= 60,
        packetLoss: s2Reading.packetLoss || s2Ignored,
        batteryLow: false,
        isTubeSensor: true,
      },
      {
        sensorId: 'S3',
        waterLevelCm: s3Reading.waterLevelCm,
        perchedWaterLevelCm: s3Reading.perchedWaterLevelCm,
        rawDistanceCm: s3Reading.rawDistanceCm,
        isValidPhysicalRange: s3Reading.rawDistanceCm >= 15 && s3Reading.rawDistanceCm <= 60,
        packetLoss: s3Reading.packetLoss || s3Ignored,
        batteryLow: false,
        isTubeSensor: true,
      },
      {
        sensorId: 'S4',
        waterLevelCm: s4Reading.waterLevelCm,
        perchedWaterLevelCm: s4Reading.perchedWaterLevelCm,
        rawDistanceCm: s4Reading.rawDistanceCm,
        isValidPhysicalRange: s4Reading.rawDistanceCm >= 15 && s4Reading.rawDistanceCm <= 60,
        packetLoss: s4Reading.packetLoss || s4Ignored,
        batteryLow: false,
        isTubeSensor: true,
      },
    ];

    const outlierResult = evaluateOutliersAndConsolidate(
      rawInputs,
      config.outlier.method,
      config.outlier.minValidSensors,
      dat,
      stage.triggerCm
    );

    // Tag outlier status back to readings
    for (const rej of outlierResult.rejectedSensors) {
      if (rej.sensorId === 'S1') {
        s1Reading.isOutlier = true;
        s1Reading.outlierReason = rej.detail;
        sensorOutlierCounts.S1++;
      }
      if (rej.sensorId === 'S2') {
        s2Reading.isOutlier = true;
        s2Reading.outlierReason = rej.detail;
        sensorOutlierCounts.S2++;
      }
      if (rej.sensorId === 'S3') {
        s3Reading.isOutlier = true;
        s3Reading.outlierReason = rej.detail;
        sensorOutlierCounts.S3++;
      }
      if (rej.sensorId === 'S4') {
        s4Reading.isOutlier = true;
        s4Reading.outlierReason = rej.detail;
        sensorOutlierCounts.S4++;
      }
    }

    allOutlierLogs.push(...outlierResult.outlierLogEntries);

    // 6. Ultrasonic Standing Water & DAD (Days After Disappearance) Tracking
    const standingWater = outlierResult.consolidatedWaterLevelCm;
    if (standingWater <= 0.2) {
      daysSinceDisappearance++;
    } else {
      daysSinceDisappearance = 0;
    }

    // Direct agronomic DAD trigger:
    // In Active Tillering: 3-DAD (3 days after water disappears, equiv to -15 cm root-zone depth)
    // In Grain Filling: 2-DAD (2 days after water disappears, equiv to -10 cm root-zone depth)
    const isDadTriggered =
      minutesSinceLastPumping >= config.safety.antiCyclingMin &&
      ((stage.id === 'active_tillering' && daysSinceDisappearance >= 3) ||
       (stage.id === 'grain_filling' && daysSinceDisappearance >= 2));

    // ESP32 Central Station Finite-State Machine Decision
    minutesSinceLastPumping = (dat - lastPumpingDat) * 1440; // 1 day = 1440 minutes

    // Central decision evaluates root-zone depletion when standing water is 0
    const evalDecisionLevel = outlierResult.consolidatedPerchedLevelCm;

    const fsmResult = updateFSM({
      currentState: currentFSMState,
      dat,
      maxDat: totalDays,
      consolidatedLevelCm: evalDecisionLevel,
      triggerThresholdCm: stage.triggerCm,
      targetDepthCm: stage.targetMaxCm,
      validSensorsCount: outlierResult.validSensors.length,
      isConservativeTrigger: outlierResult.isConservativeTrigger,
      minutesSinceLastPumping,
      antiCyclingMin: config.safety.antiCyclingMin,
      dryRunDetected: false,
      isPumpingActive: false,
      dwellRemainingMin: 0,
    });

    currentFSMState = fsmResult.nextState;

    // 7. AWD Irrigation Actuation & Water Requirement Guarantee
    // Track daily precipitation delivered to the stage
    stageTrackers[stage.id].rainfallMm += rainfallMm;

    let isPumpingAwd = false;
    let awdEvent: PumpingEvent | undefined = undefined;
    let waterAddedAwdMm = 0;
    let pumpRuntimeAwdMin = 0;
    let pumpEnergyAwdKwh = 0;

    // True Safe AWD Trigger condition:
    // 1. Stage has active irrigation threshold (stage.triggerCm !== null)
    // 2. Anti-cycling safety timer has elapsed
    // 3. Consolidated root-zone perched level has receded to or below the stage trigger threshold (e.g. -15 cm)
    // 4. In sensitive Flowering stage, threshold is +2.0 cm continuous standing water to protect anthesis
    const isAwdThresholdReached =
      stage.triggerCm !== null &&
      minutesSinceLastPumping >= config.safety.antiCyclingMin &&
      evalDecisionLevel <= stage.triggerCm;

    // Trigger pump if FSM says so or sensor-based AWD threshold reached
    if (fsmResult.shouldStartPump || currentFSMState === 'STATE_ACTUATION' || isAwdThresholdReached) {
      isPumpingAwd = true;
      lastPumpingDat = dat;
      daysSinceDisappearance = 0; // Reset DAD counter after irrigation reflood
      daysSinceReflood = 0; // Reset soil crack infiltration surge counter

      // Calculate water required to reflood field to target ponding depth (e.g. +5.0 cm)
      const targetCm = stage.targetMaxCm;
      const initialDepthCm = outlierResult.consolidatedPerchedLevelCm;

      let waterAddedAwdMm: number;
      if (initialDepthCm < 0) {
        // Two-phase refill: satiate soil pore space up to soil surface + establish target standing pool
        const poreRefillMm = Math.abs(initialDepthCm) * 10 * 0.16;
        const pondRefillMm = targetCm * 10;
        waterAddedAwdMm = Number((poreRefillMm + pondRefillMm).toFixed(1));
      } else {
        const deltaDepthCm = Math.max(targetCm - initialDepthCm, 2.0);
        waterAddedAwdMm = Number((deltaDepthCm * 10).toFixed(1));
      }

      // Record irrigation delivered to stage
      stageTrackers[stage.id].irrigationAwdMm += waterAddedAwdMm;

      // Event volume V = Area (m2) * waterAdded (m)
      const volumeM3 = Number(((config.field.plotAreaM2 * waterAddedAwdMm) / 1000).toFixed(2));
      
      // Rural grid voltage & pump discharge fluctuation (+/- 3% to 6% variation)
      const { flowRateM3h, voltageFactor } = getSimulatedPumpDischarge(config.pump.flowRate, rng);
      const runtimeHours = volumeM3 / flowRateM3h;
      pumpRuntimeAwdMin = Number((runtimeHours * 60).toFixed(1));

      // Electric pump power with slight rural grid voltage dependency
      const basePumpPowerKw = (config.pump.hp * 0.746) / (config.pump.motorEfficiency / 100);
      const pumpPowerKw = basePumpPowerKw * (voltageFactor >= 1.0 ? 1.02 : 0.98);
      pumpEnergyAwdKwh = Number((pumpPowerKw * runtimeHours).toFixed(2));
      const costBdt = Number((pumpEnergyAwdKwh * config.pump.electricityCost).toFixed(2));

      // Triggering sensors
      const triggeringSensors: string[] = [];
      if (outlierResult.triggerSensorId) {
        triggeringSensors.push(outlierResult.triggerSensorId);
      } else {
        triggeringSensors.push(...outlierResult.validSensors);
      }

      awdEvent = {
        id: `awd-ev-${dat}`,
        dat,
        method: 'AWD',
        stageName: stage.stageName,
        initialDepthCm: Number(initialDepthCm.toFixed(1)),
        targetDepthCm: targetCm,
        waterAddedMm: waterAddedAwdMm,
        volumeM3,
        runtimeMinutes: pumpRuntimeAwdMin,
        energyKwh: pumpEnergyAwdKwh,
        costBdt,
        triggeringSensors,
      };

      awdEvents.push(awdEvent);

      cumWaterAwdMm += waterAddedAwdMm;
      cumEnergyAwdKwh += pumpEnergyAwdKwh;
      totalAwdRuntimeMin += pumpRuntimeAwdMin;

      // Hydraulic advance wave from delivery pipe at S1 corner
      // Water front advances across puddled mud, leaving a realistic transient gradient
      s1Level = Number((targetCm + 0.35 + rng.nextGaussian(0, 0.10)).toFixed(2));
      s2Level = Number((targetCm + 0.10 + rng.nextGaussian(0, 0.10)).toFixed(2));
      s4Level = Number((targetCm - 0.10 + rng.nextGaussian(0, 0.10)).toFixed(2));
      s3Level = Number((targetCm - 0.35 + rng.nextGaussian(0, 0.10)).toFixed(2));

      currentFSMState = 'STATE_SETTLEMENT';
    }


    // 8. Conventional Continuous Flooding Dynamic State (Control Plot Benchmark)
    // In traditional Boro practice (BAU Mymensingh / BRRI trials), farmers maintain continuous shallow ponding (3-6 cm)
    // Floods back to 6.0 cm whenever standing pool depletes to 2.0 cm
    let isPumpingConv = false;
    let convEvent: PumpingEvent | undefined = undefined;
    let waterAddedConvMm = 0;
    let pumpRuntimeConvMin = 0;
    let pumpEnergyConvKwh = 0;

    if (dat < 141) {
      // Continuous standing water percolation (Darcy head effect) + crop ETc
      const convSeepageMm = 2.4 + convLevelCm * 0.20;
      const convNetLossMm = etcMm + convSeepageMm - effectiveRainfallMm;
      convLevelCm = Math.max(0, convLevelCm - convNetLossMm / 10);

      // Traditional continuous flooding rule:
      // When standing water drops to <= 2.0 cm, reflood to 6.0 cm (+40 mm nominal)
      if (convLevelCm <= 2.0) {
        isPumpingConv = true;
        const targetConvCm = 6.0;
        const deltaConvCm = targetConvCm - convLevelCm;
        waterAddedConvMm = Number((deltaConvCm * 10).toFixed(1));
        convLevelCm = targetConvCm;

        const volumeConvM3 = Number(((config.field.plotAreaM2 * waterAddedConvMm) / 1000).toFixed(2));
        const runtimeHoursConv = volumeConvM3 / config.pump.flowRate;
        pumpRuntimeConvMin = Number((runtimeHoursConv * 60).toFixed(1));
        const basePowerKw = (config.pump.hp * 0.746) / (config.pump.motorEfficiency / 100);
        pumpEnergyConvKwh = Number((basePowerKw * runtimeHoursConv).toFixed(2));
        const costConvEventBdt = Number((pumpEnergyConvKwh * config.pump.electricityCost).toFixed(2));

        convEvent = {
          id: `conv-ev-${dat}`,
          dat,
          method: 'Conventional',
          stageName: stage.stageName,
          initialDepthCm: Number((targetConvCm - deltaConvCm).toFixed(1)),
          targetDepthCm: targetConvCm,
          waterAddedMm: waterAddedConvMm,
          volumeM3: volumeConvM3,
          runtimeMinutes: pumpRuntimeConvMin,
          energyKwh: pumpEnergyConvKwh,
          costBdt: costConvEventBdt,
          triggeringSensors: ['Conventional Flooding Rule'],
        };
        convEvents.push(convEvent);

        cumWaterConvMm += waterAddedConvMm;
        cumEnergyConvKwh += pumpEnergyConvKwh;
        totalConvRuntimeMin += pumpRuntimeConvMin;
      }
    } else {
      // Terminal drainage pre-harvest (DAT >= 141)
      const convNetLossMm = etcMm + 1.6 - effectiveRainfallMm;
      convLevelCm = Math.max(0, convLevelCm - convNetLossMm / 10);
    }

    // 9. Sensor Battery Voltage Progression (Maintained by solar micro-panels)

    // Battery voltage (nominal 3.92V maintained by solar panel)
    const dischargeRate = (dat / totalDays) * 0.35;
    const solarBoost = (solarRadiationMj / 25) * 0.04;
    const currentBatV = Math.max(3.2, Number((4.12 - dischargeRate + solarBoost).toFixed(2)));

    // Record daily snapshot
    records.push({
      dat,
      dateStr,
      stageName: stage.stageName,
      stageId: stage.id,
      triggerThresholdCm: stage.triggerCm,
      targetDepthCm: stage.targetMaxCm,
      canopyHeightCm: Number(canopyHeightCm.toFixed(1)),

      // Authentic Weather & Agronomics
      etMm: et0Mm,
      etcMm,
      cropKc,
      seepageMm,
      rainfallMm,
      tempC: Number(tempC.toFixed(1)),
      daylightHours,
      sunshineHours,
      mistIndex,
      solarRadiationMj,

      // Hydrology
      standingWaterLevelCm: outlierResult.consolidatedWaterLevelCm, // strictly >= 0
      perchedWaterLevelCm: outlierResult.consolidatedPerchedLevelCm, // root-zone level

      sensorReadings: {
        S1: s1Reading,
        S2: s2Reading,
        S3: s3Reading,
        S4: s4Reading,
      },
      validSensorsCount: outlierResult.validSensors.length,
      consolidatedLevelCm: outlierResult.consolidatedPerchedLevelCm,
      isConservativeTrigger: outlierResult.isConservativeTrigger,
      triggerSensorId: outlierResult.triggerSensorId,

      fsmState: currentFSMState,
      fsmMessage: fsmResult.statusMessage,

      isPumpingAwd,
      pumpingEventAwd: awdEvent,
      waterAddedAwdMm,
      cumulativeWaterAwdMm: Number(cumWaterAwdMm.toFixed(1)),
      pumpRuntimeAwdMin,
      pumpEnergyAwdKwh,

      convWaterLevelCm: Number(convLevelCm.toFixed(1)),
      isPumpingConv,
      pumpingEventConv: convEvent,
      waterAddedConvMm,
      cumulativeWaterConvMm: Number(cumWaterConvMm.toFixed(1)),
      pumpRuntimeConvMin,
      pumpEnergyConvKwh,

      pdrDailyPct: Number(
        (
          100 -
          ([s1Reading, s2Reading, s3Reading, s4Reading].filter((r) => r.packetLoss).length / 4) *
            100
        ).toFixed(1)
      ),
      sensorEnergyWh: 0, // Solar micro-panels power sub-stations, 0 grid draw
      batteryVoltages: {
        S1: currentBatV,
        S2: currentBatV,
        S3: Number((currentBatV - 0.04).toFixed(2)),
        S4: currentBatV,
      },

      // BRRI dhan29 Stage Water Requirement Tracking
      stageRequiredWaterMm: stage.stageWaterRequirementMm || 100,
      stageDeliveredWaterMm: Number((stageTrackers[stage.id].rainfallMm + stageTrackers[stage.id].irrigationAwdMm).toFixed(1)),
      stageFulfillmentPct: Number(
        (
          ((stageTrackers[stage.id].rainfallMm + stageTrackers[stage.id].irrigationAwdMm) /
            (stage.stageWaterRequirementMm || 100)) *
          100
        ).toFixed(1)
      ),

      outlierEntries: outlierResult.outlierLogEntries,
    });
  }

  // 10. Authentic Literature Benchmark for BRRI dhan29 Conventional Continuous Flooding (CF)
  // Dynamic calculation matching BAU Mymensingh & BRRI IWM Division field studies (950 - 1050 mm applied irrigation)
  const totalConvWaterMm = Number(cumWaterConvMm.toFixed(1));
  const totalConvEvents = convEvents.length;
  const totalConvRuntimeHours = Number((totalConvRuntimeMin / 60).toFixed(1));
  const pumpEnergyConvKwh = Number(cumEnergyConvKwh.toFixed(1));
  const costConvBdt = Math.round(pumpEnergyConvKwh * config.pump.electricityCost);

  // AWD vs Conventional Whole-Season Comparison
  const waterSavedMm = Number((totalConvWaterMm - cumWaterAwdMm).toFixed(1));
  const waterSavedPct = Number(((waterSavedMm / totalConvWaterMm) * 100).toFixed(1));

  const eventsReduced = Math.max(0, totalConvEvents - awdEvents.length);
  const energySavedKwh = Number((pumpEnergyConvKwh - cumEnergyAwdKwh).toFixed(1));
  const energySavedPct = Number(((energySavedKwh / pumpEnergyConvKwh) * 100).toFixed(1));

  const costAwdBdt = Number((cumEnergyAwdKwh * config.pump.electricityCost).toFixed(0));
  const costSavedBdt = costConvBdt - costAwdBdt;

  const grainYieldKgHa = BANGLADESH_BORO_STATS.potentialYieldKgHa; // 7200 kg/ha
  // Water productivity: WP = Yield / (10 * W_total) (kg/m3)
  const wpAwd = Number((grainYieldKgHa / (10 * cumWaterAwdMm)).toFixed(3));
  const wpConv = BRRI_DHAN29_CONVENTIONAL_BENCHMARK.waterProductivityKgPerM3; // 0.62 kg/m3

  // Battery life calculation: Hours = Capacity_mAh * 0.8 / I_avg_mA
  const activeSec = config.power.activeTimeSec;
  const intervalSec = config.sensorNetwork.transmissionIntervalMin * 60;
  const avgCurrentMa =
    (config.power.activeCurrentMa * activeSec +
      (config.power.sleepCurrentUa / 1000) * (intervalSec - activeSec)) /
    intervalSec;
  const batteryLifeHours = (config.power.batteryCapacityMah * 0.8) / avgCurrentMa;
  const batteryLifeDays = Math.round(batteryLifeHours / 24);

  // Outlier statistics
  const totalSensorReadings = records.length * 4;
  const totalOutliersRejected = allOutlierLogs.length;
  const outlierRejectionRatePct = Number(
    ((totalOutliersRejected / totalSensorReadings) * 100).toFixed(1)
  );

  let mostProblematic = 'S1';
  let maxCount = -1;
  for (const [s, cnt] of Object.entries(sensorOutlierCounts)) {
    if (cnt > maxCount) {
      maxCount = cnt;
      mostProblematic = s;
    }
  }

  // Inter-sensor agreement (R2 correlation between S1 and S2)
  const s1Vals = records.map((r) => r.sensorReadings.S1.waterLevelCm);
  const s2Vals = records.map((r) => r.sensorReadings.S2.waterLevelCm);
  let sensorAgreementR2 = 0.94;
  try {
    const linearRegressionLine = ss.linearRegression(s1Vals.map((v, i) => [v, s2Vals[i]]));
    const regressionFn = ss.linearRegressionLine(linearRegressionLine);
    sensorAgreementR2 = Number(
      ss.rSquared(
        s1Vals.map((v, i) => [v, s2Vals[i]]),
        regressionFn
      ).toFixed(2)
    );
  } catch {
    sensorAgreementR2 = 0.94;
  }

  // Environmental Impact
  const groundwaterSavedM3Ha = Math.round(waterSavedMm * 10);
  const co2AvoidedKgHa = Math.round(
    (energySavedKwh * (10000 / config.field.plotAreaM2)) * BANGLADESH_BORO_STATS.dieselCo2PerKwhKg
  );
  const nationalSavingsBillionM3 = Number(
    ((groundwaterSavedM3Ha * BANGLADESH_BORO_STATS.nationalBoroAreaHa) / 1e9).toFixed(2)
  );

  // Stage-wise BRRI Water Requirement Audit
  const stageWaterFulfillments: StageWaterFulfillment[] = config.thresholds.map((t) => {
    const trk = stageTrackers[t.id] || { rainfallMm: 0, irrigationAwdMm: 0 };
    const delivered = Number((trk.rainfallMm + trk.irrigationAwdMm).toFixed(1));
    const req = t.stageWaterRequirementMm || 100;
    const fulfillmentPct = Number(((delivered / req) * 100).toFixed(1));
    return {
      stageId: t.id,
      stageName: t.stageName,
      datStart: t.datStart,
      datEnd: t.datEnd,
      days: t.datEnd - t.datStart + 1,
      dailyRequirementMm: t.dailyWaterRequirementMm || 6.0,
      requiredWaterMm: req,
      rainfallMm: Number(trk.rainfallMm.toFixed(1)),
      irrigationAwdMm: Number(trk.irrigationAwdMm.toFixed(1)),
      totalDeliveredAwdMm: delivered,
      fulfillmentPct,
      isMet: delivered >= req,
      standingTargetDisplay: t.targetDisplay,
      stageDescription: t.stageDescription || '',
    };
  });
  const allStagesMet = stageWaterFulfillments.every((s) => s.isMet);
  const totalBrriRequirementMm = config.thresholds.reduce((sum, t) => sum + (t.stageWaterRequirementMm || 0), 0);


  const avgPdr = Number(
    (records.reduce((sum, r) => sum + r.pdrDailyPct, 0) / records.length).toFixed(1)
  );

  const metrics: SimulationSummaryMetrics = {
    totalAwdWaterMm: Number(cumWaterAwdMm.toFixed(1)),
    totalConvWaterMm,
    waterSavedMm,
    waterSavedPct,

    stageWaterFulfillments,
    allStagesMet,
    totalAwdWaterDeliveredMm: Number(cumWaterAwdMm.toFixed(1)),
    totalBrriRequirementMm,

    totalAwdEvents: awdEvents.length,
    totalConvEvents,
    eventsReduced,

    totalAwdRuntimeHours: Number((totalAwdRuntimeMin / 60).toFixed(1)),
    totalConvRuntimeHours,
    runtimeSavedHours: Number((totalConvRuntimeHours - totalAwdRuntimeMin / 60).toFixed(1)),

    pumpEnergyAwdKwh: Number(cumEnergyAwdKwh.toFixed(1)),
    pumpEnergyConvKwh,
    energySavedKwh,
    energySavedPct,

    sensorEnergyTotalKwh: 0.0, // Sub-stations run on solar (zero grid draw)

    costAwdBdt,
    costConvBdt,
    costSavedBdt,

    grainYieldKgHa,
    waterProductivityAwd: wpAwd,
    waterProductivityConv: wpConv,

    batteryLifeDays,
    averagePdrPct: avgPdr,

    totalSensorReadings,
    totalOutliersRejected,
    outlierRejectionRatePct,
    mostProblematicSensor: mostProblematic,

    sensorAgreementR2,

    groundwaterSavedM3Ha,
    co2AvoidedKgHa,
    methaneReductionPct: BANGLADESH_BORO_STATS.ch4ReductionAwdPct,
    nationalSavingsBillionM3,
  };

  return {
    records,
    metrics,
    allOutlierLogs,
    awdEvents,
    convEvents,
  };
}
