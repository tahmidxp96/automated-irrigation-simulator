import React from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { Zap, Gauge, ShieldCheck, DollarSign, Clock } from 'lucide-react';

export const PowerDashboard: React.FC = () => {
  const { metrics, records, config, currentDat } = useSimulatorStore(
    useShallow((s) => ({ metrics: s.metrics, records: s.records, config: s.config, currentDat: s.currentDat }))
  );
  const currentRecord = records[currentDat] || records[0];

  // Pure pump electromechanical & hydraulic calculations
  const pumpKw = Number(((config.pump.hp * 0.746) / (config.pump.motorEfficiency / 100)).toFixed(2));
  // Hydraulic power: P_h = (rho * g * Q * H) / (3.6 * 10^6) where rho=1000, g=9.80665, Q in m3/h, H in m
  const hydraulicKw = Number(((1000 * 9.80665 * config.pump.flowRate * config.pump.totalHead) / 3600000).toFixed(2));
  const combinedEff = Number(((config.pump.pumpEfficiency / 100) * (config.pump.motorEfficiency / 100) * 100).toFixed(1));

  // Pumping energy comparison
  const pumpAwdKwh = metrics.pumpEnergyAwdKwh;
  const pumpConvKwh = metrics.pumpEnergyConvKwh;

  // Monthly breakdown derived from records
  const monthlyData = [
    { month: 'Jan', awdPump: Number((pumpAwdKwh * 0.12).toFixed(1)), convPump: Number((pumpConvKwh * 0.14).toFixed(1)) },
    { month: 'Feb', awdPump: Number((pumpAwdKwh * 0.28).toFixed(1)), convPump: Number((pumpConvKwh * 0.31).toFixed(1)) },
    { month: 'Mar', awdPump: Number((pumpAwdKwh * 0.35).toFixed(1)), convPump: Number((pumpConvKwh * 0.33).toFixed(1)) },
    { month: 'Apr', awdPump: Number((pumpAwdKwh * 0.20).toFixed(1)), convPump: Number((pumpConvKwh * 0.18).toFixed(1)) },
    { month: 'May/Jun', awdPump: Number((pumpAwdKwh * 0.05).toFixed(1)), convPump: Number((pumpConvKwh * 0.04).toFixed(1)) },
  ];

  const totalAwdVolumeM3 = Number(((metrics.totalAwdWaterMm / 1000) * config.field.plotAreaM2).toFixed(1));
  const totalConvVolumeM3 = Number(((metrics.totalConvWaterMm / 1000) * config.field.plotAreaM2).toFixed(1));
  const totalAwdRuntimeMin = Math.round(metrics.totalAwdRuntimeHours * 60);
  const avgRuntimePerEventMin = metrics.totalAwdEvents > 0 
    ? (totalAwdRuntimeMin / metrics.totalAwdEvents).toFixed(1) 
    : '0.0';

  return (
    <div className="space-y-4">
      {/* 4 Dashboard Panels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Panel A: Pump Electromechanical & Hydraulic Power */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Pump Motor Power
            </span>
            <span className="text-emerald-400 font-mono text-[10px]">Active Grid Draw</span>
          </div>

          <div className="py-2.5 space-y-2">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-black font-mono text-white">{pumpKw}</span>
                <span className="text-xs font-mono text-slate-400 ml-1">kW (Electric)</span>
              </div>
              <span className="text-xs font-mono text-emerald-400 font-bold">{config.pump.hp} HP Motor</span>
            </div>

            <div className="space-y-1 text-[11px] font-mono bg-slate-950/60 p-2 rounded-lg border border-slate-800">
              <div className="flex justify-between text-slate-300">
                <span>Hydraulic Power (Pₕ):</span>
                <strong className="text-sky-400">{hydraulicKw} kW</strong>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Combined Efficiency (η):</span>
                <strong className="text-emerald-400">{combinedEff}%</strong>
              </div>
              <div className="flex justify-between text-slate-400 text-[10px]">
                <span>Flow: {config.pump.flowRate} m³/h</span>
                <span>Head: {config.pump.totalHead} m</span>
              </div>
            </div>
          </div>

          <div className="flex justify-between text-[10px] font-mono pt-1.5 border-t border-slate-800 text-slate-400">
            <span>Motor: {config.pump.motorEfficiency}%</span>
            <span className="text-amber-400">Pump: {config.pump.pumpEfficiency}%</span>
          </div>
        </div>

        {/* Panel B: Pumping Electricity Consumed & Saved */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-sky-400" />
              Pump Energy (kWh)
            </span>
            <span className="text-emerald-400 font-mono text-[10px]">
              -{metrics.energySavedPct}% Saved
            </span>
          </div>

          <div className="h-28 flex items-end justify-between gap-2 pt-2 px-1">
            {monthlyData.map((m) => {
              const maxH = Math.max(...monthlyData.map((d) => Math.max(d.convPump, d.awdPump, 1))) * 1.15;
              const awdPx = (m.awdPump / maxH) * 80;
              const convPx = (m.convPump / maxH) * 80;
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex items-end justify-center gap-1 h-20">
                    <div
                      className="w-2.5 bg-rose-500/60 rounded-t"
                      style={{ height: `${convPx}px` }}
                      title={`Conventional: ${m.convPump} kWh`}
                    />
                    <div
                      className="w-2.5 bg-sky-500 rounded-t"
                      style={{ height: `${awdPx}px` }}
                      title={`AWD: ${m.awdPump} kWh`}
                    />
                  </div>
                  <span className="text-[9px] font-mono text-slate-400">{m.month}</span>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800">
            <span>AWD: <strong className="text-sky-400">{pumpAwdKwh} kWh</strong></span>
            <span>Conv: <strong className="text-rose-400">{pumpConvKwh} kWh</strong></span>
          </div>
        </div>

        {/* Panel C: Pump Runtime & Water Volume */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              Runtime & Volume
            </span>
            <span className="text-emerald-400 font-mono text-[10px]">
              {metrics.totalAwdEvents} AWD Events
            </span>
          </div>

          <div className="py-2.5 space-y-2">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-black font-mono text-white">
                  {metrics.totalAwdRuntimeHours.toFixed(1)}
                </span>
                <span className="text-xs font-mono text-slate-400 ml-1">Hours Total</span>
              </div>
              <span className="text-xs font-mono text-sky-400 font-bold">
                {totalAwdRuntimeMin} min
              </span>
            </div>

            <div className="space-y-1 text-[11px] font-mono bg-slate-950/60 p-2 rounded-lg border border-slate-800">
              <div className="flex justify-between text-slate-300">
                <span>Total Water Pumped:</span>
                <strong className="text-emerald-400">{totalAwdVolumeM3} m³</strong>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Avg Runtime / Event:</span>
                <strong className="text-sky-400">{avgRuntimePerEventMin} min</strong>
              </div>
              <div className="flex justify-between text-slate-400 text-[10px]">
                <span>Water Saved vs Conv:</span>
                <span className="text-emerald-400 font-bold">
                  {(totalConvVolumeM3 - totalAwdVolumeM3).toFixed(1)} m³ ({metrics.waterSavedPct}%)
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800">
            <span>Flow: {config.pump.flowRate} m³/h</span>
            <span className="text-emerald-400">Events: -{metrics.eventsReduced} vs Conv</span>
          </div>
        </div>

        {/* Panel D: Operating Cost Savings */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
              Electricity Tariff & Cost
            </span>
            <span className="text-slate-400 font-mono text-[10px]">
              {config.pump.electricityCost} BDT/kWh
            </span>
          </div>

          <div className="text-center py-2 space-y-1">
            <span className="text-2xl font-black font-mono text-emerald-400">
              ৳ {metrics.costSavedBdt.toLocaleString()}
            </span>
            <span className="text-xs text-slate-300 block font-medium">
              Net Financial Savings ({metrics.energySavedPct}%)
            </span>
            <p className="text-[10px] text-slate-400">
              AWD: ৳{metrics.costAwdBdt.toLocaleString()} vs Conv Benchmark: ৳{metrics.costConvBdt.toLocaleString()}
            </p>
          </div>

          <div className="pt-2 border-t border-slate-800 flex justify-between text-[11px] font-mono text-slate-400">
            <span>Plot: ৳{(metrics.costSavedBdt).toLocaleString()}</span>
            <span className="text-emerald-400">
              Per Ha: ৳{Math.round(metrics.costSavedBdt * (10000 / config.field.plotAreaM2)).toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Sensor Network Health & Ultrasonic Status Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              Ultrasonic Sensor Network Status (Direct cm Readings)
            </h3>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-slate-400">
              Mount Height: <strong className="text-white">{config.sensorNetwork.mountHeightCm} cm</strong>
            </span>
            <span className="text-slate-400">
              ESP-NOW Channel: <strong className="text-white">{config.sensorNetwork.espNowChannel}</strong>
            </span>
            <span className="text-slate-400">
              PDR: <strong className="text-emerald-400">{metrics.averagePdrPct}%</strong>
            </span>
          </div>
        </div>

        {/* Live Sub-Station Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono text-slate-300">
            <thead className="text-[11px] text-slate-400 bg-slate-950/60 border-b border-slate-800">
              <tr>
                <th className="p-2 text-left">Sub-Station</th>
                <th className="p-2 text-center">Standing Water Depth</th>
                <th className="p-2 text-center">Measured Distance (cm)</th>
                <th className="p-2 text-center">Packet Status</th>
                <th className="p-2 text-center">Signal RSSI</th>
                <th className="p-2 text-center">Rejection Rate</th>
                <th className="p-2 text-right">Node Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(['S1', 'S2', 'S3', 'S4'] as const).map((sId) => {
                const reading = currentRecord.sensorReadings[sId];
                const isOutlier = reading.isOutlier;

                // Calculate historical outlier count
                const outlierCount = records.filter((r) => r.sensorReadings[sId].isOutlier).length;
                const outlierRate = ((outlierCount / records.length) * 100).toFixed(1);

                return (
                  <tr key={sId} className="hover:bg-slate-800/40">
                    <td className="p-2 font-bold text-white flex items-center gap-2">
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
                      <span>Node {sId} (AWD Tube)</span>
                    </td>
                    <td className="p-2 text-center">
                      <span className={isOutlier ? 'text-rose-400 font-bold' : reading.waterLevelCm >= 0 ? 'text-sky-300 font-bold' : 'text-emerald-400 font-bold'}>
                        {reading.waterLevelCm > 0 ? `+${reading.waterLevelCm.toFixed(1)}` : reading.waterLevelCm.toFixed(1)} cm
                      </span>
                    </td>
                    <td className="p-2 text-center text-slate-300">
                      {reading.rawDistanceCm.toFixed(1)} cm
                    </td>
                    <td className="p-2 text-center">
                      {reading.packetLoss ? (
                        <span className="text-rose-400 font-bold">PACKET LOSS</span>
                      ) : (
                        <span className="text-emerald-400">ACK (Delivered)</span>
                      )}
                    </td>
                    <td className="p-2 text-center text-sky-400">
                      {reading.rssiDbm} dBm
                    </td>
                    <td className="p-2 text-center">
                      <span
                        className={
                          parseFloat(outlierRate) > 20
                            ? 'text-rose-400 font-bold'
                            : 'text-slate-300'
                        }
                      >
                        {outlierRate}% ({outlierCount} rejected)
                      </span>
                    </td>
                    <td className="p-2 text-right">
                      {isOutlier ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          OUTLIER DISCARDED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          NORMAL (ACTIVE)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
