export type SensorModel = 'JSN-SR04T' | 'HC-SR04' | 'MaxBotix MB7389';

export type OutlierMethod = 'Median Filter' | 'Mean ± 2σ' | 'IQR' | 'Z-Score';

export type SensorPlacement = 'Corner Quadrants' | 'Center + 3 Corners' | 'Along Diagonal' | 'Custom';

export type IrrigationMethod = 'AWD' | 'Conventional' | 'Compare Both';

export type FSMState =
  | 'STATE_INACTIVE'
  | 'STATE_IDLE'
  | 'STATE_PRE_CHECKS'
  | 'STATE_ACTUATION'
  | 'STATE_SETTLEMENT'
  | 'STATE_FAULT';

export interface StageWaterFulfillment {
  stageId: string;
  stageName: string;
  datStart: number;
  datEnd: number;
  days: number;
  dailyRequirementMm: number;
  requiredWaterMm: number;
  rainfallMm: number;
  irrigationAwdMm: number;
  totalDeliveredAwdMm: number;
  fulfillmentPct: number;
  isMet: boolean;
  standingTargetDisplay: string;
  stageDescription: string;
}

export interface GrowthStageThreshold {
  id: string;
  stageName: string;
  datStart: number;
  datEnd: number;
  triggerCm: number | null; // null for Ripening (terminal drain)
  targetMinCm: number;
  targetMaxCm: number;
  targetDisplay: string;
  color: string;
  dailyWaterRequirementMm: number;
  stageWaterRequirementMm: number;
  stageDescription?: string;
}

export interface PumpConfig {
  hp: number; // 1-10 HP, def 3.0
  pumpEfficiency: number; // 30-100 %, def 65
  motorEfficiency: number; // 50-100 %, def 85
  electricityCost: number; // BDT/kWh, def 8.5
  flowRate: number; // m3/h, def 30
  totalHead: number; // m, def 12
}

export interface SensorNetworkConfig {
  sensorModel: SensorModel;
  transmissionIntervalMin: number; // 5-120 min, def 30
  espNowChannel: number; // 1-14, def 1
  targetPdr: number; // 50-100 %, def 95
  antennaHeight: number; // 0.5-3.0 m, def 1.5
  mountHeightCm: number; // def 30 cm above soil
}

export interface OutlierConfig {
  method: OutlierMethod;
  samplesPerCycle: number; // 5-15, def 9
  outlierThresholdPct: number; // 10-50%, def 30
  minValidSensors: number; // 1-4, def 3
  excludeSensorOnFault: boolean; // def true (>50% outlier rate)
}

export interface FieldConfig {
  plotAreaM2: number; // 100-10000 m2, def 500
  growthDurationDays: number; // 150-165, def 157
  transplantingDate: string; // def "2026-01-15"
  irrigationMethod: IrrigationMethod;
  sensorPlacement: SensorPlacement;
  percolationMmDay?: number; // Ponded percolation + seepage baseline shared by both plots (mm/day)
  customCoordinates?: Array<{ x: number; y: number }>;
}

export interface PowerConfig {
  batteryCapacityMah: number; // 1000-10000, def 2600
  solarPanelWatts: number; // 0.5-10, def 2.0
  sleepCurrentUa: number; // 5-100 uA, def 20
  activeCurrentMa: number; // 50-200 mA, def 85
  activeTimeSec: number; // 0.1-5.0 s, def 0.6
}

export interface SafetyConfig {
  maxPumpRuntimeMin: number; // 15-120, def 45
  antiCyclingMin: number; // 30-240, def 120
  dadTriggerEnabled?: boolean; // Days-After-Disappearance backup trigger (3-DAD tillering, 2-DAD grain filling)
  commFailsafeHours: number; // def 1.5
  dryRunProtection: boolean; // def true
  overflowPrevention: boolean; // def true
}

export interface SimulatorConfig {
  pump: PumpConfig;
  sensorNetwork: SensorNetworkConfig;
  outlier: OutlierConfig;
  field: FieldConfig;
  power: PowerConfig;
  safety: SafetyConfig;
  thresholds: GrowthStageThreshold[];
}

export interface SensorPulseSample {
  pulseIndex: number;
  rawDistanceCm: number;
  tempCompensatedDistanceCm: number;
  isValid: boolean;
  waterLevelCm: number;
}

export type SensorId = 'S1' | 'S2' | 'S3' | 'S4';

export interface SensorReading {
  sensorId: SensorId;
  waterLevelCm: number; // Physical acoustic reading inside perforated AWD tube (+10 cm flooded to -20 cm root-zone meniscus)
  perchedWaterLevelCm: number; // Sub-surface perched water table depth (cm) inside tube
  rawDistanceCm: number;
  pulses: SensorPulseSample[];
  rssiDbm: number;
  packetLoss: boolean;
  isOutlier: boolean;
  outlierReason?: string;
  batteryVoltageV: number;
  batteryPct: number;
  isTubeSensor?: boolean;
}

export interface OutlierLogEntry {
  id: string;
  dat: number;
  timeStr: string;
  sensorId: SensorId;
  rawReadingCm: number;
  reason: 'Statistical Outlier' | 'Range Violation' | 'ESP-NOW Timeout' | 'Sensor Hardware Fault';
  consolidatedResultCm: number;
  methodUsed: OutlierMethod;
}

export interface PumpingEvent {
  id: string;
  dat: number;
  method: 'AWD' | 'Conventional';
  stageName: string;
  initialDepthCm: number;
  targetDepthCm: number;
  waterAddedMm: number;
  volumeM3: number;
  runtimeMinutes: number;
  energyKwh: number;
  costBdt: number;
  triggeringSensors: string[];
}

export interface DailySimulationRecord {
  dat: number;
  dateStr: string;
  stageName: string;
  stageId: string;
  triggerThresholdCm: number | null;
  targetDepthCm: number;
  canopyHeightCm: number;
  
  // Authentic Mymensingh Weather & Agronomics
  etMm: number; // Reference ET0 (mm/day)
  etcMm: number; // Crop Evapotranspiration Kc * ET0 (mm/day)
  cropKc: number; // Crop coefficient for growth stage
  seepageMm: number; // Dynamic percolation
  rainfallMm: number; // Authentic precipitation (mm)
  tempC: number;
  daylightHours: number;
  sunshineHours: number;
  mistIndex: number;
  solarRadiationMj: number;

  // Hydrology (Standing vs Perched root-zone)
  standingWaterLevelCm: number; // Surface ponding (>= 0 cm)
  perchedWaterLevelCm: number; // Water table in root-zone (-15 to +5 cm)

  // Sensor data
  sensorReadings: Record<SensorId, SensorReading>;
  validSensorsCount: number;
  consolidatedLevelCm: number;
  isConservativeTrigger: boolean;
  triggerSensorId?: string;

  // State
  fsmState: FSMState;
  fsmMessage: string;
  
  // AWD Pumping
  isPumpingAwd: boolean;
  pumpingEventAwd?: PumpingEvent;
  waterAddedAwdMm: number;
  cumulativeWaterAwdMm: number;
  pumpRuntimeAwdMin: number;
  pumpEnergyAwdKwh: number;

  // Conventional (CF) baseline
  convWaterLevelCm: number;
  isPumpingConv: boolean;
  pumpingEventConv?: PumpingEvent;
  waterAddedConvMm: number;
  cumulativeWaterConvMm: number;
  pumpRuntimeConvMin: number;
  pumpEnergyConvKwh: number;

  // Network & Power
  pdrDailyPct: number;
  sensorEnergyWh: number;
  batteryVoltages: Record<SensorId, number>;
  
  // BRRI dhan29 Stage Water Requirement Tracking
  stageRequiredWaterMm: number;
  stageDeliveredWaterMm: number;
  stageFulfillmentPct: number;

  // Outliers
  outlierEntries: OutlierLogEntry[];
}

export interface SimulationSummaryMetrics {
  totalAwdWaterMm: number;
  totalConvWaterMm: number;
  waterSavedMm: number;
  waterSavedPct: number;
  
  // BRRI dhan29 Stage Water Requirement Audit
  stageWaterFulfillments: StageWaterFulfillment[];
  allStagesMet: boolean;
  totalAwdWaterDeliveredMm: number;
  totalBrriRequirementMm: number;

  totalAwdEvents: number;
  totalConvEvents: number;
  eventsReduced: number;
  
  totalAwdRuntimeHours: number;
  totalConvRuntimeHours: number;
  runtimeSavedHours: number;

  pumpEnergyAwdKwh: number;
  pumpEnergyConvKwh: number;
  energySavedKwh: number;
  energySavedPct: number;

  sensorEnergyTotalKwh: number;

  costAwdBdt: number;
  costConvBdt: number;
  costSavedBdt: number;

  grainYieldKgHa: number; // 7200 kg/ha
  waterProductivityAwd: number; // kg/m3
  waterProductivityConv: number; // kg/m3
  
  batteryLifeDays: number;
  averagePdrPct: number;
  
  totalSensorReadings: number;
  totalOutliersRejected: number;
  outlierRejectionRatePct: number;
  mostProblematicSensor: string;

  sensorAgreementR2: number; // Inter-sensor R2 correlation
  
  // Environmental Impact
  groundwaterSavedM3Ha: number;
  co2AvoidedKgHa: number;
  methaneReductionPct: number;
  nationalSavingsBillionM3: number; // Based on 4.8 million ha Boro rice in Bangladesh
}
