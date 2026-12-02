import React, { useState } from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';

export const CumulativeWaterChart: React.FC = () => {
  const { records, currentDat, setCurrentDat, config, metrics } = useSimulatorStore(
    useShallow((s) => ({ records: s.records, currentDat: s.currentDat, setCurrentDat: s.setCurrentDat, config: s.config, metrics: s.metrics }))
  );
  const [hoverDat, setHoverDat] = useState<number | null>(null);

  const activeDat = hoverDat !== null ? hoverDat : currentDat;
  const activeRecord = records[activeDat] || records[0];

  const totalDays = config.field.growthDurationDays;
  const width = 900;
  const height = 280;
  const padding = { top: 25, right: 35, bottom: 40, left: 60 };

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const maxWaterMm = Math.max(1400, Math.ceil(metrics.totalConvWaterMm / 100) * 100);

  const getX = (dat: number) => padding.left + (dat / totalDays) * plotWidth;
  const getY = (valMm: number) =>
    padding.top + plotHeight - (Math.min(maxWaterMm, valMm) / maxWaterMm) * plotHeight;

  const pathAwd = records
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${getX(r.dat).toFixed(1)} ${getY(r.cumulativeWaterAwdMm).toFixed(1)}`)
    .join(' ');

  const pathConv = records
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${getX(r.dat).toFixed(1)} ${getY(r.cumulativeWaterConvMm).toFixed(1)}`)
    .join(' ');

  // Current savings delta at activeDat
  const savedMmAtDat = Math.max(0, activeRecord.cumulativeWaterConvMm - activeRecord.cumulativeWaterAwdMm);
  const savedPctAtDat =
    activeRecord.cumulativeWaterConvMm > 0
      ? ((savedMmAtDat / activeRecord.cumulativeWaterConvMm) * 100).toFixed(1)
      : '0.0';

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const normalized = (clickX - (padding.left / width) * rect.width) / ((plotWidth / width) * rect.width);
    const targetDat = Math.round(normalized * totalDays);
    if (targetDat >= 0 && targetDat <= totalDays) {
      setHoverDat(targetDat);
    }
  };

  const yTicks = [0, 300, 600, 900, 1200, maxWaterMm];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col gap-3">
      {/* Header & Dynamic Savings Callout */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-2.5">
        <div>
          <h3 className="text-sm font-bold text-white">
            Cumulative Water Applied: Automated AWD vs. Conventional Flooding
          </h3>
          <p className="text-[11px] text-slate-400">
            Head-to-head water consumption tracking over the 157-day BRRI dhan29 season
          </p>
        </div>

        {/* Dynamic Highlight Banner */}
        <div className="flex items-center gap-3 bg-slate-950/80 px-3.5 py-1.5 rounded-xl border border-slate-800 text-xs font-mono">
          <div>
            <span className="text-slate-400 text-[10px] block">AWD Applied:</span>
            <span className="text-sky-400 font-bold">{activeRecord.cumulativeWaterAwdMm} mm</span>
          </div>
          <div className="border-l border-slate-800 pl-3">
            <span className="text-slate-400 text-[10px] block">Conv Flooding:</span>
            <span className="text-rose-400 font-bold">{activeRecord.cumulativeWaterConvMm} mm</span>
          </div>
          <div className="border-l border-slate-800 pl-3">
            <span className="text-slate-400 text-[10px] block">Conserved:</span>
            <span className="text-emerald-400 font-extrabold">
              {savedMmAtDat.toFixed(1)} mm ({savedPctAtDat}%)
            </span>
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full aspect-[21/8] min-h-[220px] select-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full cursor-crosshair overflow-visible"
          onClick={() => setCurrentDat(activeDat)}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverDat(null)}
        >
          {/* Shaded Area of Water Savings between Conv and AWD */}
          <path
            d={`${pathConv} L ${getX(totalDays)} ${getY(records[records.length - 1].cumulativeWaterAwdMm)} ${records
              .slice()
              .reverse()
              .map((r) => `L ${getX(r.dat).toFixed(1)} ${getY(r.cumulativeWaterAwdMm).toFixed(1)}`)
              .join(' ')} Z`}
            fill="#10b981"
            fillOpacity="0.12"
          />

          {/* Grid lines */}
          {yTicks.map((val) => {
            const y = getY(val);
            return (
              <g key={val}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={padding.left + plotWidth}
                  y2={y}
                  stroke="#334155"
                  strokeWidth="0.6"
                  strokeDasharray="3,3"
                  strokeOpacity="0.5"
                />
                <text
                  x={padding.left - 8}
                  y={y + 3.5}
                  fill="#94a3b8"
                  fontSize="9.5"
                  fontFamily="monospace"
                  textAnchor="end"
                >
                  {val} mm
                </text>
              </g>
            );
          })}

          {/* Conventional Flooding Trace (Dashed Rose/Red) */}
          <path
            d={pathConv}
            fill="none"
            stroke="#f43f5e"
            strokeWidth="2.4"
            strokeDasharray="6,4"
            strokeLinecap="round"
          />

          {/* AWD Automated Trace (Solid Sky Blue) */}
          <path
            d={pathAwd}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3.0"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* X Axis DAT Labels */}
          {[0, 20, 40, 60, 80, 100, 120, 140, totalDays].map((datVal) => (
            <text
              key={datVal}
              x={getX(datVal)}
              y={padding.top + plotHeight + 20}
              fill="#94a3b8"
              fontSize="10"
              fontFamily="monospace"
              textAnchor="middle"
            >
              DAT {datVal}
            </text>
          ))}

          {/* Cursor */}
          <line
            x1={getX(activeDat)}
            y1={padding.top}
            x2={getX(activeDat)}
            y2={padding.top + plotHeight}
            stroke="#10b981"
            strokeWidth="1.5"
            strokeDasharray="3,3"
          />
          <circle
            cx={getX(activeDat)}
            cy={getY(activeRecord.cumulativeWaterAwdMm)}
            r="4.5"
            fill="#38bdf8"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <circle
            cx={getX(activeDat)}
            cy={getY(activeRecord.cumulativeWaterConvMm)}
            r="4.5"
            fill="#f43f5e"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    </div>
  );
};
