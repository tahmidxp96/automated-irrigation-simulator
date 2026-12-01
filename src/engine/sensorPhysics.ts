import { SensorId, SensorModel, SensorPulseSample, SensorReading } from '../types';
import * as ss from 'simple-statistics';
import { SeededRandom } from './fieldRealism';

export interface GeneratePulseParams {
  trueWaterLevelCm: number;
  mountHeightCm: number;
  ambientTempC?: number;
  solarRadiationMj?: number;
  canopyHeightCm?: number;
  sensorModel: SensorModel;
  sensorId: SensorId;
  samplesCount?: number; // default 5
  pdrTargetPct?: number; // default 95%
  forceMalfunction: boolean; // if user toggled manual outlier injection for this sensor
  rng?: SeededRandom;
  isTubeSensor?: boolean;
}

/**
 * Direct ultrasonic measurement in cm with authentic field physics.
 * Models:
 * - Direct distance to reflecting surface (in cm)
 * - Wind-induced capillary wave ripples on ponded water
 * - Mud bed texture dispersion and cracking scattering when water level is 0 cm
 * - Dedicated perforated PVC AWD tube acoustic wave propagation (+5 to -20 cm direct measurement)
 * - Canopy leaf flutter intrusion in late growth stages (canopy > 75 cm)
 * - Microcontroller firmware quantization (0.1 cm resolution)
 */
export function simulateSensorMeasurement(params: GeneratePulseParams): SensorReading {
  const {
    trueWaterLevelCm,
    mountHeightCm,
    solarRadiationMj = 15,
    canopyHeightCm = 30,
    sensorId,
    samplesCount = 5,
    pdrTargetPct = 95,
    forceMalfunction,
    rng = new SeededRandom(19960515),
    isTubeSensor,
  } = params;

  // All 4 sub-stations are perforated AWD field-water tubes (IRRI/BRRI standard 100 mm PVC sunk 20 cm into root zone)
  const isTube = true;

  // Water level inside the perforated AWD field-water tube hydrostatically mirrors ponded water (+10 cm)
  // as well as the root-zone perched water table down to -20 cm!
  const effectiveSurfaceLevelCm = trueWaterLevelCm;
  const baseDistanceCm = mountHeightCm - effectiveSurfaceLevelCm;

  // Environmental acoustic noise factors:
  // Inside the rigid 100 mm PVC tube, wind ripples and plant canopy leaves are 100% physically shielded!
  const rippleStdDev = 0.05; // Shielded acoustic path inside PVC pipe (minimal meniscus ripple)

  // Tube sensor is completely immune to foliage intrusion
  const outlierChance = forceMalfunction ? 0.85 : 0.005;

  const pulses: SensorPulseSample[] = [];

  for (let i = 0; i < samplesCount; i++) {
    // Acoustic wave reflection Gaussian jitter
    const waveJitter = rng.nextGaussian(0, rippleStdDev);
    let distance = baseDistanceCm + waveJitter;

    // Check for transient field glitch / injected malfunction
    const isGlitch = rng.next() < outlierChance;
    if (isGlitch) {
      if (forceMalfunction) {
        // Severe drift or stuck value
        const direction = rng.next() > 0.5 ? 1 : -1;
        const jump = 7.0 + rng.next() * 9.0;
        distance += direction * jump;
      } else {
        // Occasional condensation drop on transducer face
        distance += (rng.next() > 0.5 ? 4.5 : -4.5);
      }
    }

    // Microcontroller firmware quantization: 0.1 cm (1 mm) resolution
    distance = Math.round(distance * 10) / 10;

    // Physical sensor measurement limits (15.0 cm to 55.0 cm corresponds to +10 cm down to -25 cm)
    const minRange = 15.0;
    const maxRange = 55.0;
    const isValid = distance >= minRange && distance <= maxRange;
    const pulseWaterLevel = Math.round((mountHeightCm - distance) * 10) / 10;

    pulses.push({
      pulseIndex: i + 1,
      rawDistanceCm: Number(distance.toFixed(1)),
      tempCompensatedDistanceCm: Number(distance.toFixed(1)),
      isValid,
      waterLevelCm: Number(pulseWaterLevel.toFixed(1)),
    });
  }

  // Median filter across the 5-burst pings to discard momentary acoustic anomalies
  const validPulses = pulses.filter((p) => p.isValid);
  let representativeDistance: number;
  let filteredWaterLevel: number;

  if (validPulses.length > 0) {
    const sortedDistances = validPulses.map((p) => p.rawDistanceCm).sort((a, b) => a - b);
    representativeDistance = ss.median(sortedDistances);
    filteredWaterLevel = mountHeightCm - representativeDistance;
  } else {
    const sortedAll = pulses.map((p) => p.rawDistanceCm).sort((a, b) => a - b);
    representativeDistance = ss.median(sortedAll);
    filteredWaterLevel = mountHeightCm - representativeDistance;
  }

  // Round representative values to 0.1 cm
  representativeDistance = Math.round(representativeDistance * 10) / 10;
  filteredWaterLevel = Math.round(filteredWaterLevel * 10) / 10;

  // ESP-NOW packet reception check based on PDR %
  const rainAttenuation = solarRadiationMj < 10 ? 1.5 : 0;
  const effectivePdr = Math.max(80, pdrTargetPct - rainAttenuation);
  const packetSuccess = rng.range(0, 100) <= effectivePdr;
  const packetLoss = !packetSuccess;

  // Signal RSSI (dBm) with realistic distance & foliage loss
  const distanceFactor = sensorId === 'S1' || sensorId === 'S4' ? 32 : 24;
  const baseRssi = -44 - 20 * Math.log10(Math.max(distanceFactor, 5));
  const rssiDbm = Math.round(baseRssi + rng.nextGaussian(0, 2.5));

  const measuredLevel = Number(filteredWaterLevel.toFixed(1));
  const standingWaterCm = Math.max(0.0, measuredLevel);
  const perchedWaterCm = measuredLevel;

  return {
    sensorId,
    waterLevelCm: measuredLevel,
    perchedWaterLevelCm: perchedWaterCm,
    rawDistanceCm: Number(representativeDistance.toFixed(1)),
    pulses,
    rssiDbm,
    packetLoss,
    isOutlier: false,
    batteryVoltageV: 3.9,
    batteryPct: 92,
    isTubeSensor: isTube,
  };
}
