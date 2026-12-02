import React, { useState } from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { SensorId } from '../../types';
import * as ss from '../../engine/stats';

export const SensorSmallMultiples: React.FC = () => {
  const { records, currentDat, setCurrentDat, config } = useSimulatorStore(
    useShallow((s) => ({ records: s.records, currentDat: s.currentDat, setCurrentDat: s.setCurrentDat, config: s.config }))
  );
  const [hoverDat, setHoverDat] = useState<number | null>(null);

  const activeDat = hoverDat !== null ? hoverDat : currentDat;
  const totalDays = config.field.growthDurationDays;

  // Chart config
  const width = 440;
  const height = 180;
  const padding = { top: 20, right: 20, bottom: 30, left: 45 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const getX = (dat: number) => padding.left + (dat / totalDays) * plotWidth;
  const minY = -22;
  const maxY = 10;
  const getY = (valCm: number) => {
    const clamped = Math.max(minY, Math.min(maxY, valCm));
    return padding.top + plotHeight - ((clamped - minY) / (maxY - minY)) * plotHeight;
  };

  const sensorsConfig: { id: SensorId; name: string; color: string }[] = [
    { id: 'S1', name: 'Sub-Station S1 (NW Quadrant AWD Tube)', color: '#38bdf8' },
    { id: 'S2', name: 'Sub-Station S2 (NE Quadrant AWD Tube)', color: '#34d399' },
    { id: 'S3', name: 'Sub-Station S3 (SW Quadrant AWD Tube)', color: '#fbbf24' },
    { id: 'S4', name: 'Sub-Station S4 (SE Quadrant AWD Tube)', color: '#f43f5e' },
  ];

  // Helper to compute stats per sensor
  const computeSensorStats = (sensorId: SensorId) => {
    const levels = records.map((r) => r.sensorReadings[sensorId].waterLevelCm);
    const mean = ss.mean(levels);
    const std = ss.standardDeviation(levels);
    const outliers = records.filter((r) => r.sensorReadings[sensorId].isOutlier).length;
    const outlierRate = ((outliers / records.length) * 100).toFixed(1);
    return { mean: mean.toFixed(1), std: std.toFixed(2), outliers, outlierRate };
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const normalized = (clickX - (padding.left / width) * rect.width) / ((plotWidth / width) * rect.width);
    const targetDat = Math.round(normalized * totalDays);
    if (targetDat >= 0 && targetDat <= totalDays) {
      setHoverDat(targetDat);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div>
          <h3 className="text-sm font-bold text-white">
            Individual Sensor Water Levels (Small Multiples Grid)
          </h3>
          <p className="text-[11px] text-slate-400">
            Synchronized 2×2 grid showing S1–S4 perforated AWD field-water tube ultrasonic readings across 4 field quadrants. Red markers indicate rejected outliers.
          </p>
        </div>
        <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
          Sync Cursor: DAT {activeDat}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sensorsConfig.map(({ id, name, color }) => {
          const stats = computeSensorStats(id);
          const linePath = records
            .map(
              (r, i) =>
                `${i === 0 ? 'M' : 'L'} ${getX(r.dat).toFixed(1)} ${getY(
                  r.sensorReadings[id].waterLevelCm
                ).toFixed(1)}`
            )
            .join(' ');

          const activeVal = records[activeDat]?.sensorReadings[id]?.waterLevelCm || 0;
          const isCurrentOutlier = records[activeDat]?.sensorReadings[id]?.isOutlier;

          return (
            <div
              key={id}
              className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-3 flex flex-col justify-between shadow"
            >
              {/* Card Header & Sensor Stats */}
              <div className="flex items-center justify-between text-xs mb-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-white">{id}: {name}</span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[10px]">
                  <span className="text-slate-400">μ: {stats.mean}cm</span>
                  <span className="text-slate-400">σ: {stats.std}</span>
                  <span
                    className={`font-semibold ${
                      parseFloat(stats.outlierRate) > 15 ? 'text-rose-400' : 'text-slate-400'
                    }`}
                  >
                    Rej: {stats.outliers} ({stats.outlierRate}%)
                  </span>
                </div>
              </div>

              {/* Mini SVG Chart */}
              <div className="w-full aspect-[22/9]">
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="w-full h-full cursor-crosshair overflow-visible"
                  onClick={() => setCurrentDat(activeDat)}
                  onMouseMove={handleMouseMove}
                  onMouseLeave={() => setHoverDat(null)}
                >
                  {/* Zero Soil Level Reference */}
                  <line
                    x1={padding.left}
                    y1={getY(0)}
                    x2={padding.left + plotWidth}
                    y2={getY(0)}
                    stroke="#10b981"
                    strokeWidth="0.8"
                    strokeOpacity="0.4"
                  />

                  {/* Grid Lines */}
                  {[10, 0, -10, -20].map((val) => (
                    <g key={val}>
                      <line
                        x1={padding.left}
                        y1={getY(val)}
                        x2={padding.left + plotWidth}
                        y2={getY(val)}
                        stroke="#334155"
                        strokeWidth="0.5"
                        strokeDasharray="2,2"
                        strokeOpacity="0.5"
                      />
                      <text
                        x={padding.left - 6}
                        y={getY(val) + 3}
                        fill="#64748b"
                        fontSize="8.5"
                        fontFamily="monospace"
                        textAnchor="end"
                      >
                        {val}
                      </text>
                    </g>
                  ))}

                  {/* Outlier Shaded Spans */}
                  {records.map((r) => {
                    if (r.sensorReadings[id].isOutlier) {
                      return (
                        <circle
                          key={`outlier-${r.dat}`}
                          cx={getX(r.dat)}
                          cy={getY(r.sensorReadings[id].waterLevelCm)}
                          r="3"
                          fill="#f43f5e"
                          fillOpacity="0.7"
                        />
                      );
                    }
                    return null;
                  })}

                  {/* Sensor Reading Line */}
                  <path
                    d={linePath}
                    fill="none"
                    stroke={color}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Synchronized Vertical Cursor */}
                  <line
                    x1={getX(activeDat)}
                    y1={padding.top}
                    x2={getX(activeDat)}
                    y2={padding.top + plotHeight}
                    stroke="#94a3b8"
                    strokeWidth="1.2"
                    strokeDasharray="2,2"
                  />
                  <circle
                    cx={getX(activeDat)}
                    cy={getY(activeVal)}
                    r="4"
                    fill={isCurrentOutlier ? '#f43f5e' : color}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>

              {/* Bottom readout */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[11px] font-mono">
                <span className="text-slate-400">Reading at DAT {activeDat}:</span>
                <span
                  className={`font-bold ${isCurrentOutlier ? 'text-rose-400' : 'text-emerald-400'}`}
                >
                  {activeVal.toFixed(1)} cm {isCurrentOutlier ? '(Rejected Outlier)' : '(Valid)'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
