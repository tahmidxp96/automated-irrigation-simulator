import React from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';

export const CompareView: React.FC = () => {
  const { records, currentDat, metrics, config } = useSimulatorStore(
    useShallow((s) => ({ records: s.records, currentDat: s.currentDat, metrics: s.metrics, config: s.config }))
  );
  const currentRecord = records[currentDat] || records[0];

  const awdLevel = currentRecord.perchedWaterLevelCm;
  const standingWater = currentRecord.standingWaterLevelCm;

  return (
    <div className="space-y-4">
      {/* Comparison Delta Banner */}
      <div className="bg-gradient-to-r from-sky-950/60 via-slate-900 to-rose-950/60 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-wrap items-center justify-around gap-4 text-center">
        <div>
          <span className="text-[11px] text-slate-400 block uppercase tracking-wider font-semibold">Water Savings</span>
          <span className="text-2xl font-black font-mono text-emerald-400">
            {metrics.waterSavedPct}%
          </span>
          <span className="text-[10px] text-slate-400 block font-mono">({metrics.waterSavedMm} mm less water)</span>
        </div>

        <div className="border-l border-slate-800 pl-4">
          <span className="text-[11px] text-slate-400 block uppercase tracking-wider font-semibold">Pump Actuations</span>
          <span className="text-2xl font-black font-mono text-sky-400">
            -{metrics.eventsReduced} Events
          </span>
          <span className="text-[10px] text-slate-400 block font-mono">({metrics.totalAwdEvents} AWD vs {metrics.totalConvEvents} Conv)</span>
        </div>

        <div className="border-l border-slate-800 pl-4">
          <span className="text-[11px] text-slate-400 block uppercase tracking-wider font-semibold">Electricity Saved</span>
          <span className="text-2xl font-black font-mono text-amber-400">
            {metrics.energySavedPct}%
          </span>
          <span className="text-[10px] text-slate-400 block font-mono">({metrics.energySavedKwh} kWh saved)</span>
        </div>

        <div className="border-l border-slate-800 pl-4">
          <span className="text-[11px] text-slate-400 block uppercase tracking-wider font-semibold">Cost Conserved</span>
          <span className="text-2xl font-black font-mono text-emerald-400">
            ৳{metrics.costSavedBdt.toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-400 block font-mono">(@ ৳{config.pump.electricityCost}/kWh)</span>
        </div>
      </div>

      {/* Split Screen Container */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left Side: Automated AWD */}
        <div className="bg-slate-900 border-2 border-sky-500/40 rounded-2xl p-5 shadow-2xl flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-sky-400 animate-pulse" />
              <h3 className="text-base font-bold text-white">Automated AWD Precision Regime</h3>
            </div>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
              4x Ultrasonic Mesh
            </span>
          </div>

          {/* Current Status Box */}
          <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800 font-mono text-xs">
            <div>
              <span className="text-slate-400 text-[10px] block">Water Level:</span>
              <span
                className={`text-xl font-bold ${
                  awdLevel <= (currentRecord.triggerThresholdCm ?? -99)
                    ? 'text-rose-400'
                    : 'text-sky-400'
                }`}
              >
                {awdLevel > 0 ? `+${awdLevel.toFixed(1)}` : awdLevel.toFixed(1)} cm
              </span>
              <span className="text-[10px] text-slate-400 block font-mono">
                {standingWater > 0 ? `+${standingWater.toFixed(1)} cm ponded` : `0.0 cm ponded`}
              </span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] block">Safe AWD Trigger:</span>
              <span className="text-xl font-bold text-amber-400">
                {currentRecord.triggerThresholdCm !== null
                  ? `${currentRecord.triggerThresholdCm} cm`
                  : 'Drain'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] block">Cumulative Water:</span>
              <span className="text-slate-200 font-bold text-sm">
                {currentRecord.cumulativeWaterAwdMm} mm
              </span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] block">Pump Status:</span>
              <span
                className={`font-bold text-sm ${
                  currentRecord.isPumpingAwd ? 'text-sky-400 animate-pulse' : 'text-slate-400'
                }`}
              >
                {currentRecord.isPumpingAwd ? 'PUMPING' : 'IDLE'}
              </span>
            </div>
          </div>

          {/* Graphical Water Column Visualization */}
          <div className="space-y-1">
            <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
              Field Water Layer Profile (Soil Surface at 0 cm)
            </span>
            <div className="relative h-28 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
              {/* Subterranean soil shading (below 0 cm line) */}
              <div className="absolute top-[40%] bottom-0 left-0 right-0 bg-amber-950/20 pointer-events-none" />

              {/* Dynamic Water Volume (0 cm = 60% height, exactly flush with top: 40% soil line) */}
              <div
                className="absolute bottom-0 left-0 right-0 w-full bg-sky-500/40 transition-all duration-300 border-t-2 border-sky-300"
                style={{
                  height: `${Math.max(4, Math.min(96, 60 + awdLevel * 3))}%`,
                }}
              >
                <div className="absolute top-1 right-2 text-[10px] font-mono text-sky-200">
                  {awdLevel > 0
                    ? `+${awdLevel.toFixed(1)} cm standing water`
                    : awdLevel === 0
                    ? `0.0 cm at soil surface`
                    : `${awdLevel.toFixed(1)} cm perched water (root-zone)`}
                </div>
              </div>

              {/* Zero Soil Line */}
              <div className="absolute top-[40%] left-0 right-0 border-b border-dashed border-emerald-500/70 z-10 flex justify-between px-2">
                <span className="text-[9px] text-emerald-400 font-mono bg-slate-950/90 px-1.5 py-0.5 rounded border border-emerald-500/30">
                  0 cm (Soil Surface)
                </span>
              </div>

              {/* Trigger Threshold Line */}
              {currentRecord.triggerThresholdCm !== null && (
                <div
                  className="absolute left-0 right-0 border-b border-rose-500/80 z-10 flex justify-end px-2"
                  style={{
                    top: `${Math.max(4, Math.min(96, 40 - currentRecord.triggerThresholdCm * 3))}%`,
                  }}
                >
                  <span className="text-[9px] text-rose-400 font-mono bg-slate-950/90 px-1.5 py-0.5 rounded border border-rose-500/40">
                    Trigger: {currentRecord.triggerThresholdCm} cm
                  </span>
                </div>
              )}

              {/* Subterranean Root Zone Indicator */}
              <span className="absolute bottom-1 left-2 text-[8px] text-slate-500 font-mono pointer-events-none">
                Root Zone (-20 cm)
              </span>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 italic">
            Allows soil to dry until threshold (-15 cm in tillering) before reflooding to +5 cm, oxygenating root rhizosphere and halting methanogenesis.
          </div>
        </div>

        {/* Right Side: Conventional Continuous Flooding (Literature Benchmark) */}
        <div className="bg-slate-900 border-2 border-rose-500/40 rounded-2xl p-5 shadow-2xl flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-400" />
              <h3 className="text-base font-bold text-white">Conventional Flooding Baseline</h3>
            </div>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
              BAU / BRRI Empirical Benchmark
            </span>
          </div>

          {/* Benchmark Overview Box */}
          <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800 font-mono text-xs">
            <div>
              <span className="text-slate-400 text-[10px] block">Total Water Consumed:</span>
              <span className="text-xl font-bold text-rose-400">
                1,162 mm
              </span>
              <span className="text-[10px] text-slate-500 block">110.2–122.2 cm BAU Trials</span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] block">Applied Irrigation:</span>
              <span className="text-xl font-bold text-slate-200">
                {metrics.totalConvWaterMm} mm
              </span>
              <span className="text-[10px] text-slate-500 block">Whole season net water</span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] block">Flooding Cycles:</span>
              <span className="text-slate-200 font-bold text-sm">
                {metrics.totalConvEvents} Events (every 4–5d)
              </span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] block">Pumping Energy:</span>
              <span className="text-rose-400 font-bold text-sm">
                {metrics.pumpEnergyConvKwh} kWh (৳{metrics.costConvBdt})
              </span>
            </div>
          </div>

          {/* Graphical Benchmark Regime Visual */}
          <div className="space-y-1">
            <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
              Continuous Submergence Regime (3.0 – 7.0 cm Standing Ponding)
            </span>
            <div className="relative h-28 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
              {/* Soil Profile subterranean shading */}
              <div className="absolute top-[40%] bottom-0 left-0 right-0 bg-amber-950/20 pointer-events-none" />

              {/* Static Benchmark Ponding Volume (+5 cm => 60 + 5*3 = 75% height, top: 25%) */}
              <div
                className="absolute bottom-0 left-0 right-0 w-full bg-rose-500/30 transition-all duration-300 border-t-2 border-rose-400"
                style={{ height: '75%' }}
              >
                <div className="absolute top-1 right-2 text-[10px] font-mono text-rose-200">
                  +5.0 cm continuous flooding (BAU/BRRI standard practice)
                </div>
              </div>

              {/* Zero Soil Line */}
              <div className="absolute top-[40%] left-0 right-0 border-b border-dashed border-emerald-500/70 z-10 flex justify-between px-2">
                <span className="text-[9px] text-emerald-400 font-mono bg-slate-950/90 px-1.5 py-0.5 rounded border border-emerald-500/30">
                  0 cm (Soil Surface)
                </span>
              </div>

              {/* Benchmark Ponding Range Line (+3 to +7 cm: average top: 25%) */}
              <div
                className="absolute left-0 right-0 border-b border-rose-500/60 z-10 flex justify-end px-2"
                style={{ top: '25%' }}
              >
                <span className="text-[9px] text-rose-400 font-mono bg-slate-950/90 px-1.5 py-0.5 rounded border border-rose-500/30">
                  Benchmark Ponding: +3 to +7 cm
                </span>
              </div>

              {/* Subterranean Root Zone Indicator */}
              <span className="absolute bottom-1 left-2 text-[8px] text-slate-500 font-mono pointer-events-none">
                Root Zone (-20 cm)
              </span>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 bg-slate-950/60 p-2 rounded-lg border border-slate-800 space-y-1">
            <div className="flex justify-between font-mono text-[10px]">
              <span>Water Productivity: <strong className="text-slate-300">{metrics.waterProductivityConv} kg/m³</strong></span>
              <span className="text-emerald-400">AWD: <strong>{metrics.waterProductivityAwd} kg/m³</strong> (+{(((metrics.waterProductivityAwd - metrics.waterProductivityConv) / metrics.waterProductivityConv) * 100).toFixed(0)}%)</span>
            </div>
            <p className="text-[10px] text-slate-500 italic">
              Literature sources: Bangladesh Agricultural University (BAU) Mymensingh, BRRI IWM Division (Sattar & Biswas 2018), and IRRI Safe-AWD (Lampayan et al. 2015).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
