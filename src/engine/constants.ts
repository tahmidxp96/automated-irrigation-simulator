import { GrowthStageThreshold, SimulatorConfig } from '../types';

export const BRRI_DEFAULT_THRESHOLDS: GrowthStageThreshold[] = [
  {
    id: 'establishment',
    stageName: 'Establishment',
    datStart: 0,
    datEnd: 14,
    triggerCm: 0.0,
    targetMinCm: 3.0,
    targetMaxCm: 5.0,
    targetDisplay: '+3 to +5 cm (No AWD)',
    color: '#38bdf8', // Light Blue
    dailyWaterRequirementMm: 5.0,
    stageWaterRequirementMm: 75,
    stageDescription: 'Transplant anchorage & weed suppression (Shallow ponding 2-5 cm; AWD disabled)',
  },
  {
    id: 'active_tillering',
    stageName: 'Active Tillering',
    datStart: 15,
    datEnd: 65,
    triggerCm: -15.0,
    targetMinCm: 3.0,
    targetMaxCm: 5.0,
    targetDisplay: '+5.0 cm (AWD-15)',
    color: '#34d399', // Emerald
    dailyWaterRequirementMm: 5.2,
    stageWaterRequirementMm: 265,
    stageDescription: 'Vegetative tiller expansion & rhizosphere aeration (Safe AWD-15 tube threshold)',
  },
  {
    id: 'panicle_initiation',
    stageName: 'Panicle Initiation',
    datStart: 66,
    datEnd: 90,
    triggerCm: -10.0,
    targetMinCm: 3.0,
    targetMaxCm: 4.0,
    targetDisplay: '+4.0 cm (Mild AWD-10)',
    color: '#fbbf24', // Amber
    dailyWaterRequirementMm: 7.5,
    stageWaterRequirementMm: 188,
    stageDescription: 'Panicle primordium differentiation & spikelet formation (Conservative mild AWD-10)',
  },
  {
    id: 'flowering',
    stageName: 'Flowering',
    datStart: 91,
    datEnd: 105,
    triggerCm: 2.0,
    targetMinCm: 4.0,
    targetMaxCm: 5.0,
    targetDisplay: '+5.0 cm (Continuous)',
    color: '#f43f5e', // Rose
    dailyWaterRequirementMm: 8.5,
    stageWaterRequirementMm: 128,
    stageDescription: 'Anthesis & pollination (Critical drought-sensitive stage; Continuous 5 cm flood; AWD suspended)',
  },
  {
    id: 'grain_filling',
    stageName: 'Grain Filling',
    datStart: 106,
    datEnd: 140,
    triggerCm: -15.0,
    targetMinCm: 3.0,
    targetMaxCm: 4.0,
    targetDisplay: '+4.0 cm (AWD-15)',
    color: '#a78bfa', // Purple
    dailyWaterRequirementMm: 6.0,
    stageWaterRequirementMm: 210,
    stageDescription: 'Milky to dough stage caryopsis starch filling (Resume Safe AWD-15 tube threshold)',
  },
  {
    id: 'ripening',
    stageName: 'Ripening',
    datStart: 141,
    datEnd: 157,
    triggerCm: null, // Terminal drain (N/A)
    targetMinCm: 0.0,
    targetMaxCm: 0.0,
    targetDisplay: 'Drain (Pre-Harvest)',
    color: '#eab308', // Yellow
    dailyWaterRequirementMm: 2.5,
    stageWaterRequirementMm: 43,
    stageDescription: 'Terminal field drainage 7-10 days pre-harvest for uniform grain ripening and harvest trafficability',
  },
];

export const BRRI_DEFAULT_CONFIG: SimulatorConfig = {
  pump: {
    hp: 3.0,
    pumpEfficiency: 65,
    motorEfficiency: 85,
    electricityCost: 8.5, // BDT per kWh
    flowRate: 30, // m3/h
    totalHead: 12, // meters
  },
  sensorNetwork: {
    sensorModel: 'HC-SR04',
    transmissionIntervalMin: 30,
    espNowChannel: 1,
    targetPdr: 95,
    antennaHeight: 1.5,
    mountHeightCm: 35.0, // Stilling well sensor mounted 35cm above field surface (safe for max 7.5cm bund ponding)
  },
  outlier: {
    method: 'Median Filter',
    samplesPerCycle: 9,
    outlierThresholdPct: 30,
    minValidSensors: 3,
    excludeSensorOnFault: true,
  },
  field: {
    plotAreaM2: 500,
    growthDurationDays: 157,
    transplantingDate: '2024-01-15', // Authentic Mymensingh Boro Season 2024
    irrigationMethod: 'Compare Both',
    sensorPlacement: 'Corner Quadrants',
    percolationMmDay: 1.6,
  },
  power: {
    batteryCapacityMah: 2600,
    solarPanelWatts: 2.0,
    sleepCurrentUa: 20,
    activeCurrentMa: 85,
    activeTimeSec: 0.6,
  },
  safety: {
    maxPumpRuntimeMin: 60, // 60 minutes allows a full 50-minute refill of 25m3 on 500m2 plot
    antiCyclingMin: 120, // 2 hours anti-cycling
    dadTriggerEnabled: true,
    commFailsafeHours: 1.5,
    dryRunProtection: true,
    overflowPrevention: true,
  },
  thresholds: BRRI_DEFAULT_THRESHOLDS,
};

export const SENSOR_SPECS = {
  'HC-SR04': {
    name: 'HC-SR04 (Ultrasonic Sensor)',
    minDistanceCm: 2,
    maxDistanceCm: 400,
    resolutionMm: 3.0,
    beamAngleDeg: 15,
    operatingVoltage: '5V (3.3V Logic Compatible)',
    features: 'Dual Transducers (Tx/Rx), 2cm Blind Zone, 15° Beam Cone, Planar Waveguide Compatible',
  },
  'JSN-SR04T': {
    name: 'JSN-SR04T (Waterproof Ultrasonic)',
    minDistanceCm: 20,
    maxDistanceCm: 55,
    resolutionMm: 1.0,
    beamAngleDeg: 45,
    operatingVoltage: '3.3V - 5V',
    features: 'IP67 Sealed Probe, High Moisture Immunity, Standing Water Detection (>= 0cm)',
  },
  'MaxBotix MB7389': {
    name: 'MaxBotix HRXL-MaxSonar-WRLS',
    minDistanceCm: 30,
    maxDistanceCm: 80,
    resolutionMm: 1.0,
    beamAngleDeg: 25,
    operatingVoltage: '2.7V - 5.5V',
    features: 'Industrial IP67, Internal Temperature Compensation, Narrow Horn',
  },
};

export const BANGLADESH_BORO_STATS = {
  variety: 'BRRI dhan29',
  potentialYieldKgHa: 7200,
  season: 'Boro (Mymensingh 2023/2024)',
  location: 'Mymensingh, Bangladesh (24.7564° N, 90.4065° E, 20m elev)',
  standardConventionalWaterMm: 1162, // Typical continuous flooding requirement in Mymensingh (BAU trials)
  nationalBoroAreaHa: 4800000, // 4.8 million hectares in Bangladesh
  dieselCo2PerKwhKg: 0.72, // Grid/Diesel equivalent carbon factor in rural BD
  gridCo2PerKwhKg: 0.67, // Approximate Bangladesh national grid emission factor (kg CO2 per kWh) for electric pumps
  ch4ReductionAwdPct: 38.5, // 30-48% IPCC standard reduction in rice methane under AWD
};

export const BRRI_DHAN29_CONVENTIONAL_BENCHMARK = {
  variety: 'BRRI dhan29',
  source: 'BAU Mymensingh & BRRI IWM Division Empirical Field Studies',
  citations: [
    'Sattar, M.A. & Biswas, S.K. (2018). Bangladesh Rice Journal, 22(1), 1-14',
    'BAU Mymensingh Water Management Studies (BARC/BAU Annual Reports: 110.2 to 122.2 cm)',
    'Lampayan et al. (2015). Field Crops Research, 170, 95-108',
  ],
  totalWaterConsumptionMm: 1162, // 110.2 cm to 122.2 cm documented in BAU Mymensingh trials
  appliedIrrigationWaterMm: 980, // Net applied irrigation water under conventional flooding
  irrigationEventsCount: 22, // 20 to 25 flooding events under conventional continuous ponding (3-7 cm)
  regime: 'Continuous Submergence / Standing Flooding (3.0 to 7.0 cm)',
  yieldTonPerHa: 7.2,
  waterProductivityKgPerM3: 0.62, // kg grain per m3 of total water under continuous flooding
};

