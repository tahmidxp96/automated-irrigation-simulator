import React from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import {
  RotateCw,
  Sun,
  CloudRain,
  CloudFog,
  Clock,
  Droplet,
  Compass,
} from 'lucide-react';

export const GrowthWidget: React.FC = () => {
  const { records, currentDat, config } = useSimulatorStore(
    useShallow((s) => ({ records: s.records, currentDat: s.currentDat, config: s.config }))
  );
  const currentRecord = records[currentDat] || records[0];
  const maxDat = config.field.growthDurationDays;

  // Circular progress math
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const progressPct = Math.min(100, (currentDat / maxDat) * 100);
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
      {/* Left: Circular Progress Wheel & Stage info */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r={radius} fill="none" stroke="#1e293b" strokeWidth="6" />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#10b981"
              strokeWidth="6"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute text-center">
            <span className="text-xs font-mono font-bold text-white">DAT {currentDat}</span>
            <span className="text-[9px] text-slate-400 block -mt-0.5">of {maxDat}d</span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm sm:text-base font-bold text-white">{currentRecord.stageName}</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              {currentRecord.triggerThresholdCm !== null
                ? `Safe AWD: ${currentRecord.triggerThresholdCm} cm`
                : 'Terminal Drain'}
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20 flex items-center gap-1">
              <Droplet className="w-2.5 h-2.5 text-sky-400" />
              <span>BRRI Req: <strong>{currentRecord.stageDeliveredWaterMm}</strong>/{currentRecord.stageRequiredWaterMm} mm ({currentRecord.stageFulfillmentPct}% {currentRecord.stageFulfillmentPct >= 100 ? '✓' : ''})</span>
            </span>
          </div>
          <div className="text-xs text-slate-400 font-mono flex flex-wrap gap-x-3 gap-y-0.5">
            <span>Canopy: <strong className="text-slate-200">{currentRecord.canopyHeightCm} cm</strong></span>
            <span>Uptake (ETc): <strong className="text-emerald-400">{currentRecord.etcMm} mm/d</strong> (Kc={currentRecord.cropKc})</span>
            <span>Seepage: <strong className="text-slate-200">{currentRecord.seepageMm} mm/d</strong></span>
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="text-[11px] text-slate-400">AWD Tubes:</span>
            {(['S1', 'S2', 'S3', 'S4'] as const).map((sId) => {
              const isOutlier = currentRecord.sensorReadings[sId].isOutlier;
              return (
                <div
                  key={sId}
                  className={`flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-mono font-bold ${
                    isOutlier
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  }`}
                  title={`Sensor ${sId}: ${currentRecord.sensorReadings[sId].waterLevelCm} cm ${isOutlier ? '(Outlier Rejected)' : '(Valid)'}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isOutlier ? 'bg-rose-400 animate-ping' : 'bg-emerald-400'
                    }`}
                  />
                  <span>{sId}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Middle: Authentic Mymensingh Climate Snapshot for Current DAT */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 px-3 flex-1 flex flex-wrap items-center justify-between gap-2.5 text-xs font-mono">
        {/* Date & Location */}
        <div className="flex items-center gap-1.5 text-slate-300">
          <Compass className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[11px] text-slate-400">Mymensingh:</span>
          <strong className="text-white">{currentRecord.dateStr}</strong>
        </div>

        {/* Solar Radiation */}
        <div className="flex items-center gap-1 text-amber-400" title="Daily Shortwave Solar Radiation (ERA5)">
          <Sun className="w-3.5 h-3.5" />
          <span>{currentRecord.solarRadiationMj} MJ/m²</span>
        </div>

        {/* Daylight & Sunshine */}
        <div className="flex items-center gap-1 text-teal-400" title="Daylight Photoperiod vs Sunshine Duration">
          <Clock className="w-3.5 h-3.5" />
          <span>{currentRecord.daylightHours}h ({currentRecord.sunshineHours}h sun)</span>
        </div>

        {/* Mist Index */}
        <div className="flex items-center gap-1 text-purple-400" title="Morning Mist / Fog Extinction Factor (0=Clear, 1=Dense Mist)">
          <CloudFog className="w-3.5 h-3.5" />
          <span>Mist: {(currentRecord.mistIndex * 100).toFixed(0)}%</span>
        </div>

        {/* Rainfall */}
        <div className="flex items-center gap-1 text-sky-400" title="Authentic Precipitation">
          <CloudRain className="w-3.5 h-3.5" />
          <span>Rain: {currentRecord.rainfallMm} mm</span>
        </div>

        {/* Temperature */}
        <div className="text-rose-400">
          <span>{currentRecord.tempC}°C</span>
        </div>
      </div>

      {/* Right: Pump Status & Water Depletion Summary */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="text-right font-mono hidden lg:block">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider">Perched Level</div>
          <div className={`text-sm font-bold ${currentRecord.perchedWaterLevelCm <= (currentRecord.triggerThresholdCm || -99) ? 'text-rose-400' : 'text-emerald-400'}`}>
            {currentRecord.perchedWaterLevelCm.toFixed(1)} cm
          </div>
        </div>

        <div
          className={`px-3 py-2 rounded-xl border flex items-center gap-2 font-mono text-xs ${
            currentRecord.isPumpingAwd
              ? 'bg-sky-500/20 text-sky-400 border-sky-500/40 shadow-lg shadow-sky-950/50 animate-pulse'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}
        >
          <RotateCw className={`w-4 h-4 ${currentRecord.isPumpingAwd ? 'animate-spin' : ''}`} />
          <div className="text-left">
            <span className="block text-[10px] text-slate-400 uppercase">AWD Pump</span>
            <strong className="text-white">
              {currentRecord.isPumpingAwd ? 'RUNNING' : 'IDLE'}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
};
