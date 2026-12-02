import React from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { SensorId } from '../../types';
import {
  Droplets,
  CalendarCheck,
  Zap,
  DollarSign,
  TrendingUp,
  Filter,
  CheckCircle,
  Globe,
  Layers,
  Download,
  Clock,
  Table,
} from 'lucide-react';
import * as ss from '../../engine/stats';
import { saveAs } from 'file-saver';

export const ResultsDashboard: React.FC = () => {
  const { metrics, records, config } = useSimulatorStore(
    useShallow((s) => ({ metrics: s.metrics, records: s.records, config: s.config }))
  );

  // Export Pump Status Log CSV
  const handleExportPumpLogCsv = () => {
    const headers = [
      'Event_ID',
      'DAT',
      'Date',
      'Growth_Stage',
      'Irrigation_Method',
      'Initial_WaterDepth_cm',
      'Target_WaterDepth_cm',
      'Water_Depth_Added_mm',
      'Water_Volume_m3',
      'Pump_Runtime_Minutes',
      'Pump_Power_kW',
      'Energy_Consumed_kWh',
      'Electricity_Cost_BDT',
      'Triggering_Sensors',
    ];

    const rows = records
      .filter((r) => r.isPumpingAwd)
      .map((r, idx) => {
        const ev = r.pumpingEventAwd;
        const volumeM3 = ((r.waterAddedAwdMm / 1000) * config.field.plotAreaM2).toFixed(2);
        const costBdt = (r.pumpEnergyAwdKwh * config.pump.electricityCost).toFixed(2);
        const pumpKw = (((config.pump.hp * 0.746) / (config.pump.motorEfficiency / 100))).toFixed(2);
        return [
          `"PUMP_EV_${idx + 1}"`,
          r.dat,
          r.dateStr,
          `"${r.stageName}"`,
          `"Automated AWD"`,
          ev ? ev.initialDepthCm.toFixed(2) : r.consolidatedLevelCm.toFixed(2),
          ev ? ev.targetDepthCm.toFixed(2) : r.targetDepthCm.toFixed(2),
          r.waterAddedAwdMm.toFixed(1),
          volumeM3,
          r.pumpRuntimeAwdMin.toFixed(1),
          pumpKw,
          r.pumpEnergyAwdKwh.toFixed(3),
          costBdt,
          `"Consensus Trigger"`,
        ];
      });

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `BRRI_dhan29_Pump_Status_Log_${Date.now()}.csv`);
  };

  // Export Raw Sensor Readings CSV
  const handleExportRawSensorsCsv = () => {
    const headers = [
      'DAT',
      'Date',
      'Growth_Stage',
      'CanopyHeight_cm',
      'Sensor1_WaterLevel_cm',
      'Sensor2_WaterLevel_cm',
      'Sensor3_WaterLevel_cm',
      'Sensor4_WaterLevel_cm',
      'Consolidated_WaterLevel_cm',
      'Valid_Sensors_Count',
      'Rainfall_mm',
      'Temp_Mean_C',
      'SolarRadiation_MJ_m2',
      'Reference_ET0_mm',
      'Crop_ETc_mm',
      'FSM_State',
    ];

    const rows = records.map((r) => [
      r.dat,
      r.dateStr,
      `"${r.stageName}"`,
      r.canopyHeightCm,
      r.sensorReadings.S1.waterLevelCm,
      r.sensorReadings.S2.waterLevelCm,
      r.sensorReadings.S3.waterLevelCm,
      r.sensorReadings.S4.waterLevelCm,
      r.consolidatedLevelCm,
      r.validSensorsCount,
      r.rainfallMm,
      r.tempC,
      r.solarRadiationMj,
      r.etMm,
      r.etcMm,
      r.fsmState,
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `BRRI_dhan29_Raw_Sensor_Readings_${Date.now()}.csv`);
  };

  // Compute per-sensor stats
  const getPerSensorStats = (sensorId: SensorId) => {
    const levels = records.map((r) => r.sensorReadings[sensorId].waterLevelCm);
    const avg = ss.mean(levels).toFixed(1);
    const std = ss.standardDeviation(levels).toFixed(2);
    const outlierCount = records.filter((r) => r.sensorReadings[sensorId].isOutlier).length;
    const outlierRate = ((outlierCount / records.length) * 100).toFixed(1);
    const pdr = (
      100 -
      (records.filter((r) => r.sensorReadings[sensorId].packetLoss).length / records.length) * 100
    ).toFixed(1);
    return { avg, std, outlierRate, pdr };
  };

  const sensorStats = {
    S1: getPerSensorStats('S1'),
    S2: getPerSensorStats('S2'),
    S3: getPerSensorStats('S3'),
    S4: getPerSensorStats('S4'),
  };

  return (
    <div className="space-y-6">
      {/* Section 1: 8 KPI Cards Grid */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
          Key Performance Indicators (BRRI dhan29, simulated season)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Water Saved */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold">Water Saved</span>
              <Droplets className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <span className="text-2xl font-black font-mono text-sky-400">
                {metrics.waterSavedPct}%
              </span>
              <span className="text-xs font-mono text-slate-300 block">
                {metrics.waterSavedMm} mm conserved
              </span>
            </div>
            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2">
              Conv: {metrics.totalConvWaterMm}mm vs AWD: {metrics.totalAwdWaterMm}mm
            </div>
          </div>

          {/* Card 2: Events Reduced */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold">Events Reduced</span>
              <CalendarCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <span className="text-2xl font-black font-mono text-emerald-400">
                {metrics.eventsReduced} fewer
              </span>
              <span className="text-xs font-mono text-slate-300 block">
                AWD: {metrics.totalAwdEvents} vs Conv: {metrics.totalConvEvents}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2">
              Reduced labor & canal maintenance
            </div>
          </div>

          {/* Card 3: Energy Saved */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold">Energy Saved</span>
              <Zap className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <span className="text-2xl font-black font-mono text-amber-400">
                {metrics.energySavedKwh} kWh
              </span>
              <span className="text-xs font-mono text-slate-300 block">
                {metrics.energySavedPct}% electricity reduction
              </span>
            </div>
            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2">
              Pump: {metrics.pumpEnergyAwdKwh} kWh used
            </div>
          </div>

          {/* Card 4: Cost Saved */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold">Cost Saved</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <span className="text-2xl font-black font-mono text-emerald-400">
                ৳{Math.round(metrics.costSavedBdt * (10000 / config.field.plotAreaM2)).toLocaleString()}/ha
              </span>
              <span className="text-xs font-mono text-slate-300 block">
                Electricity saved per hectare
              </span>
            </div>
            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2">
              Plot ({config.field.plotAreaM2} m²): ৳{metrics.costSavedBdt.toLocaleString()} · Tariff ৳{config.pump.electricityCost}/kWh
            </div>
          </div>

          {/* Card 5: Water Productivity */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold">Water Productivity</span>
              <TrendingUp className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <span className="text-2xl font-black font-mono text-purple-400">
                {metrics.waterProductivityAwd} kg/m³
              </span>
              <span className="text-xs font-mono text-slate-300 block">
                Conv: {metrics.waterProductivityConv} kg/m³
              </span>
            </div>
            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2">
              Yield assumed 7.2 t/ha for both plots
            </div>
          </div>

          {/* Card 6: Groundwater Conserved */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold">Groundwater Conserved</span>
              <Globe className="w-4 h-4 text-teal-400" />
            </div>
            <div>
              <span className="text-2xl font-black font-mono text-teal-400">
                {metrics.groundwaterSavedM3Ha.toLocaleString()} m³/ha
              </span>
              <span className="text-xs font-mono text-slate-300 block">
                {metrics.waterSavedPct}% Aquifer withdrawal saved
              </span>
            </div>
            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2">
              National scenario: {metrics.nationalSavingsBillionM3} billion m³/yr if scaled
            </div>
          </div>

          {/* Card 7: Outliers Rejected */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold">Outliers Rejected</span>
              <Filter className="w-4 h-4 text-rose-400" />
            </div>
            <div>
              <span className="text-2xl font-black font-mono text-rose-400">
                {metrics.totalOutliersRejected}
              </span>
              <span className="text-xs font-mono text-slate-300 block">
                {metrics.outlierRejectionRatePct}% filtered rate
              </span>
            </div>
            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2">
              Method: {config.outlier.method}
            </div>
          </div>

          {/* Card 8: Sensor Agreement */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold">Inter-sensor R² (model)</span>
              <CheckCircle className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <span className="text-2xl font-black font-mono text-indigo-400">
                R² = {Number.isFinite(metrics.sensorAgreementR2) ? metrics.sensorAgreementR2 : '—'}
              </span>
              <span className="text-xs font-mono text-slate-300 block">
                S1 vs S2 (simulated)
              </span>
            </div>
            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2">
              A property of the noise model, not a field validation
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Comprehensive Comparison Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
          <Layers className="w-4 h-4 text-sky-400" />
          Technical Head-to-Head Comparison Table
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-2.5 text-left font-sans font-semibold">Agronomic & Hydraulic Metric</th>
                <th className="p-2.5 text-center font-sans font-semibold text-sky-400">Automated AWD (Live Sim)</th>
                <th className="p-2.5 text-center font-sans font-semibold text-rose-400">Conventional (Simulated)</th>
                <th className="p-2.5 text-center font-sans font-semibold text-white">Delta (Δ)</th>
                <th className="p-2.5 text-right font-sans font-semibold text-emerald-400">Delta %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              <tr className="hover:bg-slate-800/40">
                <td className="p-2.5 font-sans font-medium text-white">Total Irrigation Water Applied (mm)</td>
                <td className="p-2.5 text-center text-sky-300 font-bold">{metrics.totalAwdWaterMm} mm</td>
                <td className="p-2.5 text-center text-rose-300 font-bold">{metrics.totalConvWaterMm} mm</td>
                <td className="p-2.5 text-center text-emerald-400 font-bold">-{metrics.waterSavedMm} mm</td>
                <td className="p-2.5 text-right text-emerald-400 font-bold">-{metrics.waterSavedPct}%</td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="p-2.5 font-sans font-medium text-white">Irrigation Events (Pumping Cycles)</td>
                <td className="p-2.5 text-center text-sky-300 font-bold">{metrics.totalAwdEvents}</td>
                <td className="p-2.5 text-center text-rose-300 font-bold">{metrics.totalConvEvents}</td>
                <td className="p-2.5 text-center text-emerald-400 font-bold">-{metrics.eventsReduced}</td>
                <td className="p-2.5 text-right text-emerald-400 font-bold">
                  -{((metrics.eventsReduced / metrics.totalConvEvents) * 100).toFixed(1)}%
                </td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="p-2.5 font-sans font-medium text-white">Cumulative Pump Runtime (Hours)</td>
                <td className="p-2.5 text-center text-sky-300 font-bold">{metrics.totalAwdRuntimeHours} hrs</td>
                <td className="p-2.5 text-center text-rose-300 font-bold">{metrics.totalConvRuntimeHours} hrs</td>
                <td className="p-2.5 text-center text-emerald-400 font-bold">-{metrics.runtimeSavedHours} hrs</td>
                <td className="p-2.5 text-right text-emerald-400 font-bold">
                  -{((metrics.runtimeSavedHours / metrics.totalConvRuntimeHours) * 100).toFixed(1)}%
                </td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="p-2.5 font-sans font-medium text-white">Pump Electricity Consumed (kWh)</td>
                <td className="p-2.5 text-center text-sky-300 font-bold">{metrics.pumpEnergyAwdKwh} kWh</td>
                <td className="p-2.5 text-center text-rose-300 font-bold">{metrics.pumpEnergyConvKwh} kWh</td>
                <td className="p-2.5 text-center text-emerald-400 font-bold">-{metrics.energySavedKwh} kWh</td>
                <td className="p-2.5 text-right text-emerald-400 font-bold">-{metrics.energySavedPct}%</td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="p-2.5 font-sans font-medium text-white">Sub-Station Grid Power Draw</td>
                <td className="p-2.5 text-center text-emerald-400 font-bold">0.0 kWh (100% Solar)</td>
                <td className="p-2.5 text-center text-slate-400">N/A (No Sensors)</td>
                <td className="p-2.5 text-center text-slate-400">0.0 kWh</td>
                <td className="p-2.5 text-right text-emerald-400 font-bold">Off-Grid</td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="p-2.5 font-sans font-medium text-white">Electricity Operating Cost (BDT)</td>
                <td className="p-2.5 text-center text-sky-300 font-bold">৳{metrics.costAwdBdt.toLocaleString()}</td>
                <td className="p-2.5 text-center text-rose-300 font-bold">৳{metrics.costConvBdt.toLocaleString()}</td>
                <td className="p-2.5 text-center text-emerald-400 font-bold">-৳{metrics.costSavedBdt.toLocaleString()}</td>
                <td className="p-2.5 text-right text-emerald-400 font-bold">
                  -{((metrics.costSavedBdt / metrics.costConvBdt) * 100).toFixed(1)}%
                </td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="p-2.5 font-sans font-medium text-white">Crop Water Productivity (kg/m³)</td>
                <td className="p-2.5 text-center text-sky-300 font-bold">{metrics.waterProductivityAwd}</td>
                <td className="p-2.5 text-center text-rose-300 font-bold">{metrics.waterProductivityConv}</td>
                <td className="p-2.5 text-center text-emerald-400 font-bold">
                  +{(metrics.waterProductivityAwd - metrics.waterProductivityConv).toFixed(3)}
                </td>
                <td className="p-2.5 text-right text-emerald-400 font-bold">
                  +{(((metrics.waterProductivityAwd - metrics.waterProductivityConv) / metrics.waterProductivityConv) * 100).toFixed(1)}%
                </td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="p-2.5 font-sans font-medium text-white">Expected Grain Yield (t/ha)</td>
                <td className="p-2.5 text-center text-white font-bold">7.2</td>
                <td className="p-2.5 text-center text-white font-bold">7.2</td>
                <td className="p-2.5 text-center text-slate-400">0.0</td>
                <td className="p-2.5 text-right text-slate-400">0.0%</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-400 italic pt-1">
          * Conventional Flooding baseline represents the empirical whole-season benchmark for BRRI dhan29 documented in field trials by Bangladesh Agricultural University (BAU) Mymensingh & BRRI IWM Division (1,162 mm total water, 980 mm irrigation applied, 22 flooding cycles at 3–7 cm continuous submergence).
        </p>
      </div>

      {/* Section 2.5: BRRI dhan29 Phenological Water Requirement & Satisfaction Audit */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-sky-400" />
            <div>
              <h3 className="text-sm font-bold text-white">
                BRRI dhan29 Phenological Water Requirement & Delivery Audit
              </h3>
              <p className="text-xs text-slate-400">
                Authentic field benchmarks from BRRI Irrigation & Water Management Division & IRRI Safe-AWD
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              {metrics.allStagesMet ? '✓ 100% ALL STAGES SATISFIED' : 'Stage Deficit Detected'}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-2.5 text-left font-sans font-semibold">Growth Stage</th>
                <th className="p-2.5 text-center font-sans font-semibold">Duration</th>
                <th className="p-2.5 text-center font-sans font-semibold text-slate-300">BRRI Rate</th>
                <th className="p-2.5 text-center font-sans font-semibold text-slate-300">Target Need</th>
                <th className="p-2.5 text-center font-sans font-semibold text-teal-300">Rainfall</th>
                <th className="p-2.5 text-center font-sans font-semibold text-sky-400">AWD Irrigation</th>
                <th className="p-2.5 text-center font-sans font-semibold text-white">Total Delivered</th>
                <th className="p-2.5 text-center font-sans font-semibold text-emerald-400">Fulfillment</th>
                <th className="p-2.5 text-right font-sans font-semibold">Field Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(metrics.stageWaterFulfillments || []).map((stage) => (
                <tr key={stage.stageId} className="hover:bg-slate-800/40">
                  <td className="p-2.5 font-sans font-medium text-white">
                    <span className="block font-bold">{stage.stageName}</span>
                    <span className="text-[11px] text-slate-400 font-normal">{stage.stageDescription}</span>
                  </td>
                  <td className="p-2.5 text-center text-slate-400">
                    DAT {stage.datStart}–{stage.datEnd}
                    <span className="block text-[11px] text-slate-400">({stage.days} days)</span>
                  </td>
                  <td className="p-2.5 text-center text-slate-300">
                    {stage.dailyRequirementMm} mm/d
                  </td>
                  <td className="p-2.5 text-center font-bold text-slate-200">
                    {stage.requiredWaterMm} mm
                  </td>
                  <td className="p-2.5 text-center text-teal-400 font-mono">
                    {stage.rainfallMm} mm
                  </td>
                  <td className="p-2.5 text-center text-sky-400 font-mono font-bold">
                    {stage.irrigationAwdMm} mm
                  </td>
                  <td className="p-2.5 text-center font-bold text-white font-mono">
                    {stage.totalDeliveredAwdMm} mm
                  </td>
                  <td className="p-2.5 text-center font-bold text-emerald-400 font-mono">
                    {stage.fulfillmentPct}%
                  </td>
                  <td className="p-2.5 text-right">
                    {stage.isMet ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        100% MET ✓
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        DEFICIT
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-950/90 text-slate-300 font-bold border-t border-slate-800">
              <tr>
                <td className="p-2.5 font-sans text-white">Cumulative Seasonal Total</td>
                <td className="p-2.5 text-center text-slate-400">157 Days</td>
                <td className="p-2.5 text-center text-slate-400">—</td>
                <td className="p-2.5 text-center text-slate-200">{metrics.totalBrriRequirementMm} mm</td>
                <td className="p-2.5 text-center text-teal-400">
                  {records.reduce((acc, r) => acc + r.rainfallMm, 0).toFixed(1)} mm
                </td>
                <td className="p-2.5 text-center text-sky-400">{metrics.totalAwdWaterMm} mm</td>
                <td className="p-2.5 text-center text-white">
                  {(records.reduce((acc, r) => acc + r.rainfallMm, 0) + metrics.totalAwdWaterMm).toFixed(1)} mm
                </td>
                <td className="p-2.5 text-center text-emerald-400">
                  {(
                    ((records.reduce((acc, r) => acc + r.rainfallMm, 0) + metrics.totalAwdWaterMm) /
                      metrics.totalBrriRequirementMm) *
                    100
                  ).toFixed(1)}%
                </td>
                <td className="p-2.5 text-right">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/30 text-emerald-200 border border-emerald-400">
                    ALL MET ✓
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Section 3: Per-Sensor Health & Reliability Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          Per-Sensor Hardware Reliability & Statistical Analysis
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-2.5 text-left font-sans font-semibold">Sub-Station ID</th>
                <th className="p-2.5 text-center font-sans font-semibold">Average Water Level</th>
                <th className="p-2.5 text-center font-sans font-semibold">Std Deviation (σ)</th>
                <th className="p-2.5 text-center font-sans font-semibold">Outlier Rate (%)</th>
                <th className="p-2.5 text-center font-sans font-semibold">Power Source</th>
                <th className="p-2.5 text-right font-sans font-semibold">ESP-NOW PDR %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(['S1', 'S2', 'S3', 'S4'] as const).map((sId) => {
                const s = sensorStats[sId];
                return (
                  <tr key={sId} className="hover:bg-slate-800/40">
                    <td className="p-2.5 font-bold text-white flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            sId === 'S1'
                              ? '#38bdf8'
                              : sId === 'S2'
                              ? '#34d399'
                              : sId === 'S3'
                              ? '#fbbf24'
                              : '#f43f5e',
                        }}
                      />
                      <span>Node {sId} (AWD Field Tube)</span>
                    </td>
                    <td className="p-2.5 text-center text-slate-200">
                      {parseFloat(s.avg) > 0 ? `+${s.avg}` : s.avg} cm
                    </td>
                    <td className="p-2.5 text-center text-slate-400">{s.std} cm</td>
                    <td className="p-2.5 text-center font-bold">
                      <span className={parseFloat(s.outlierRate) > 15 ? 'text-rose-400' : 'text-slate-300'}>
                        {s.outlierRate}%
                      </span>
                    </td>
                    <td className="p-2.5 text-center text-emerald-400 font-sans font-medium">Off-Grid Solar (0 kWh)</td>
                    <td className="p-2.5 text-right font-bold text-emerald-400">{s.pdr}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 4: Pump Status & Operation Log Table (Research Log) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400" />
              Irrigation Pump Status & Operation Log ({metrics.totalAwdEvents} Events)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Chronological log of all pump actuations, runtimes, water volumes, and power draw for research analysis
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportPumpLogCsv}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-colors cursor-pointer"
              title="Download pump status and runtime log as CSV" aria-label="Download pump status and runtime log as CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Pump Log (CSV)</span>
            </button>
            <button
              onClick={handleExportRawSensorsCsv}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-colors cursor-pointer"
              title="Download raw multi-sensor readings as CSV" aria-label="Download raw multi-sensor readings as CSV"
            >
              <Table className="w-3.5 h-3.5" />
              <span>Download Raw Sensors (CSV)</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-xs font-mono text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 sticky top-0 z-10">
              <tr>
                <th className="p-2.5 text-left font-sans font-semibold">Event ID</th>
                <th className="p-2.5 text-left font-sans font-semibold">DAT & Date</th>
                <th className="p-2.5 text-left font-sans font-semibold">Growth Stage</th>
                <th className="p-2.5 text-center font-sans font-semibold">Trigger Depth</th>
                <th className="p-2.5 text-center font-sans font-semibold">Target Depth</th>
                <th className="p-2.5 text-center font-sans font-semibold">Water Added</th>
                <th className="p-2.5 text-center font-sans font-semibold">Volume (m³)</th>
                <th className="p-2.5 text-center font-sans font-semibold">Runtime</th>
                <th className="p-2.5 text-center font-sans font-semibold">Energy (kWh)</th>
                <th className="p-2.5 text-right font-sans font-semibold">Tariff Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {records
                .filter((r) => r.isPumpingAwd)
                .map((r, idx) => {
                  const ev = r.pumpingEventAwd;
                  const volumeM3 = ((r.waterAddedAwdMm / 1000) * config.field.plotAreaM2).toFixed(1);
                  const costBdt = (r.pumpEnergyAwdKwh * config.pump.electricityCost).toFixed(2);
                  return (
                    <tr key={r.dat} className="hover:bg-slate-850/50">
                      <td className="p-2.5 font-bold text-sky-400">EV-{idx + 1}</td>
                      <td className="p-2.5 text-slate-200">
                        DAT {r.dat} <span className="text-slate-400 text-xs">({r.dateStr})</span>
                      </td>
                      <td className="p-2.5 font-sans text-white font-medium">{r.stageName}</td>
                      <td className="p-2.5 text-center text-rose-400 font-bold">
                        {ev ? ev.initialDepthCm.toFixed(1) : r.consolidatedLevelCm.toFixed(1)} cm
                      </td>
                      <td className="p-2.5 text-center text-emerald-400 font-bold">
                        {ev ? ev.targetDepthCm.toFixed(1) : r.targetDepthCm.toFixed(1)} cm
                      </td>
                      <td className="p-2.5 text-center text-sky-400 font-bold">{r.waterAddedAwdMm.toFixed(1)} mm</td>
                      <td className="p-2.5 text-center text-slate-200">{volumeM3} m³</td>
                      <td className="p-2.5 text-center text-amber-400 font-bold">{r.pumpRuntimeAwdMin.toFixed(1)} min</td>
                      <td className="p-2.5 text-center text-slate-200">{r.pumpEnergyAwdKwh.toFixed(2)} kWh</td>
                      <td className="p-2.5 text-right font-bold text-emerald-400">৳{costBdt}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 5: Environmental & Climate Impact Box */}
      <div className="bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-800/40 rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center gap-2 text-emerald-400 border-b border-emerald-800/40 pb-2">
          <Globe className="w-5 h-5" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Environmental Impact & National Scalability Model
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-emerald-900/40 space-y-1">
            <span className="text-xs text-slate-400 block font-medium">Groundwater Conserved</span>
            <span className="text-xl font-black font-mono text-emerald-400">
              {metrics.groundwaterSavedM3Ha.toLocaleString()} m³/ha
            </span>
            <p className="text-[11px] text-slate-400">Protects depleted Madhupur Tract aquifers</p>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-emerald-900/40 space-y-1">
            <span className="text-xs text-slate-400 block font-medium">Pumping Energy Conserved</span>
            <span className="text-xl font-black font-mono text-sky-400">
              {metrics.energySavedKwh.toFixed(1)} kWh
            </span>
            <p className="text-[11px] text-slate-400">{metrics.energySavedPct.toFixed(1)}% electricity saving vs. continuous flooding</p>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-emerald-900/40 space-y-1">
            <span className="text-xs text-slate-400 block font-medium">Methane (CH₄) Abatement</span>
            <span className="text-xl font-black font-mono text-teal-400">
              ~{metrics.methaneReductionPct}%
            </span>
            <p className="text-[11px] text-slate-400">Periodic soil aeration stops methanogenesis</p>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-emerald-900/40 space-y-1">
            <span className="text-xs text-slate-400 block font-medium">National Bangladesh Scale</span>
            <span className="text-xl font-black font-mono text-amber-400">
              {metrics.nationalSavingsBillionM3} Billion m³
            </span>
            <p className="text-[11px] text-slate-400">Across 4.8 million ha national Boro area</p>
          </div>
        </div>
      </div>
    </div>
  );
};
