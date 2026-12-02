import React, { useState } from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';

export const ConsolidatedWaterChart: React.FC = () => {
  const { records, currentDat, setCurrentDat, config } = useSimulatorStore(
    useShallow((s) => ({ records: s.records, currentDat: s.currentDat, setCurrentDat: s.setCurrentDat, config: s.config }))
  );
  const [hoverDat, setHoverDat] = useState<number | null>(null);

  const activeDat = hoverDat !== null ? hoverDat : currentDat;
  const activeRecord = records[activeDat] || records[0];

  // Dimensions
  const width = 900;
  const height = 340;
  const padding = { top: 30, right: 30, bottom: 45, left: 55 };

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  // X range: 0 to totalDays
  const totalDays = config.field.growthDurationDays;
  const getX = (dat: number) => padding.left + (dat / totalDays) * plotWidth;

  // Y range: -22 cm to +10 cm
  const minY = -22;
  const maxY = 10;
  const getY = (valCm: number) => {
    const clamped = Math.max(minY, Math.min(maxY, valCm));
    return padding.top + plotHeight - ((clamped - minY) / (maxY - minY)) * plotHeight;
  };

  // Build SVG path strings
  const getLinePath = (getter: (r: (typeof records)[0]) => number) => {
    return records
      .map((r, i) => `${i === 0 ? 'M' : 'L'} ${getX(r.dat).toFixed(1)} ${getY(getter(r)).toFixed(1)}`)
      .join(' ');
  };

  const pathS1 = getLinePath((r) => r.sensorReadings.S1.waterLevelCm);
  const pathS2 = getLinePath((r) => r.sensorReadings.S2.waterLevelCm);
  const pathS3 = getLinePath((r) => r.sensorReadings.S3.waterLevelCm);
  const pathS4 = getLinePath((r) => r.sensorReadings.S4.waterLevelCm);
  const pathPerched = getLinePath((r) => r.perchedWaterLevelCm);
  const pathStanding = getLinePath((r) => r.standingWaterLevelCm);

  const maxRain = Math.max(15, ...records.map((r) => r.rainfallMm));

  // Trigger Threshold stepped path
  const triggerSegments: { x1: number; x2: number; y: number; color: string }[] = [];
  for (const stage of config.thresholds) {
    if (stage.triggerCm !== null) {
      triggerSegments.push({
        x1: getX(stage.datStart),
        x2: getX(Math.min(stage.datEnd, totalDays)),
        y: getY(stage.triggerCm),
        color: stage.color,
      });
    }
  }

  // Handle click to set DAT
  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const normalized = (clickX - (padding.left / width) * rect.width) / ((plotWidth / width) * rect.width);
    const targetDat = Math.round(normalized * totalDays);
    if (targetDat >= 0 && targetDat <= totalDays) {
      setCurrentDat(targetDat);
    }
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

  const yTicks = [10, 5, 0, -5, -10, -15, -20];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col gap-3">
      {/* Chart Title & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            Perched Water Table vs. Ultrasonic Sensors & Mymensingh Rainfall
            <span className="text-xs font-normal text-slate-400 hidden sm:inline">(DAT 0 to {totalDays})</span>
          </h3>
          <p className="text-[11px] text-slate-400">
            Ultrasonic readings strictly measure surface ponding (≥ 0 cm). Central unit models root-zone drying to safe trigger (-15 cm).
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-1 bg-white rounded-full shadow" />
            <span className="text-slate-200 font-bold">Perched Table</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-1 bg-emerald-400 rounded-full" />
            <span className="text-emerald-400">Standing (≥0)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-sky-500/60 rounded-sm" />
            <span className="text-sky-400">Rainfall (mm)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-rose-500 rounded-full border-t border-dashed" />
            <span className="text-rose-400">Trigger</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#38bdf8]" />
            <span className="text-slate-400">S1</span>
            <span className="w-2 h-2 rounded-full bg-[#34d399] ml-1" />
            <span className="text-slate-400">S2</span>
            <span className="w-2 h-2 rounded-full bg-[#fbbf24] ml-1" />
            <span className="text-slate-400">S3</span>
            <span className="w-2 h-2 rounded-full bg-[#f43f5e] ml-1" />
            <span className="text-slate-400">S4</span>
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full aspect-[21/9] min-h-[260px] select-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full cursor-crosshair overflow-visible"
          onClick={handleSvgClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverDat(null)}
        >
          {/* Growth Stage Background Shading */}
          {config.thresholds.map((stage) => {
            const xStart = getX(stage.datStart);
            const xEnd = getX(Math.min(stage.datEnd, totalDays));
            return (
              <g key={stage.id}>
                <rect
                  x={xStart}
                  y={padding.top}
                  width={Math.max(1, xEnd - xStart)}
                  height={plotHeight}
                  fill={stage.color}
                  fillOpacity="0.06"
                />
                <line
                  x1={xEnd}
                  y1={padding.top}
                  x2={xEnd}
                  y2={padding.top + plotHeight}
                  stroke={stage.color}
                  strokeOpacity="0.2"
                  strokeDasharray="2,2"
                />
                <text
                  x={(xStart + xEnd) / 2}
                  y={padding.top + 14}
                  fill={stage.color}
                  fillOpacity="0.8"
                  fontSize="9.5"
                  fontWeight="600"
                  textAnchor="middle"
                >
                  {stage.stageName}
                </text>
              </g>
            );
          })}

          {/* Grid lines & Y-axis labels */}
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
                  strokeWidth="0.8"
                  strokeDasharray={val === 0 ? 'none' : '3,3'}
                  strokeOpacity={val === 0 ? 0.7 : 0.4}
                />
                <text
                  x={padding.left - 8}
                  y={y + 3.5}
                  fill="#94a3b8"
                  fontSize="10"
                  fontFamily="monospace"
                  textAnchor="end"
                >
                  {val > 0 ? `+${val}` : val} cm
                </text>
              </g>
            );
          })}

          {/* Soil Surface Zero Level Reference (0 cm) */}
          <line
            x1={padding.left}
            y1={getY(0)}
            x2={padding.left + plotWidth}
            y2={getY(0)}
            stroke="#10b981"
            strokeWidth="1.2"
            strokeOpacity="0.6"
          />
          <text
            x={padding.left + 5}
            y={getY(0) - 4}
            fill="#10b981"
            fontSize="9"
            fontFamily="sans-serif"
            fontWeight="bold"
          >
            Soil Surface (0 cm)
          </text>

          {/* Authentic Mymensingh Daily Rainfall Bars (Hanging from top) */}
          {records.map((r) => {
            if (r.rainfallMm <= 0.2) return null;
            const barH = Math.min(55, (r.rainfallMm / maxRain) * 50);
            return (
              <g key={`rain-${r.dat}`}>
                <rect
                  x={getX(r.dat) - 1.5}
                  y={padding.top}
                  width="3"
                  height={barH}
                  fill="#0284c7"
                  fillOpacity="0.8"
                  rx="1"
                />
              </g>
            );
          })}

          {/* Distinct Multi-Node Sensor Traces (Reflecting Quadrant Micro-Relief & Surface Ripple) */}
          <path d={pathS1} fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.70" />
          <path d={pathS2} fill="none" stroke="#34d399" strokeWidth="1.2" strokeOpacity="0.70" />
          <path d={pathS3} fill="none" stroke="#fbbf24" strokeWidth="1.2" strokeOpacity="0.70" />
          <path d={pathS4} fill="none" stroke="#f43f5e" strokeWidth="1.2" strokeOpacity="0.70" />

          {/* Safe AWD Trigger Threshold Lines */}
          {triggerSegments.map((seg, idx) => (
            <line
              key={idx}
              x1={seg.x1}
              y1={seg.y}
              x2={seg.x2}
              y2={seg.y}
              stroke="#f43f5e"
              strokeWidth="2"
              strokeDasharray="4,3"
            />
          ))}

          {/* Standing Surface Ponding (Clamped at >= 0 cm) */}
          <path
            d={pathStanding}
            fill="none"
            stroke="#10b981"
            strokeWidth="1.8"
            strokeDasharray="3,3"
            strokeOpacity="0.8"
          />

          {/* Root-Zone Perched Water Table Trace (down to -15 cm) */}
          <path
            d={pathPerched}
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="drop-shadow(0 2px 4px rgba(0,0,0,0.8))"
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

          {/* Vertical Timeline Position Cursor */}
          <line
            x1={getX(activeDat)}
            y1={padding.top}
            x2={getX(activeDat)}
            y2={padding.top + plotHeight}
            stroke="#10b981"
            strokeWidth="2"
            strokeDasharray="3,3"
          />
          <circle
            cx={getX(activeDat)}
            cy={getY(activeRecord.perchedWaterLevelCm)}
            r="5"
            fill="#ffffff"
            stroke="#10b981"
            strokeWidth="2"
          />
        </svg>

        {/* Floating Synchronized Tooltip Box */}
        <div className="absolute top-2 right-4 bg-slate-950/90 border border-slate-700/80 p-2.5 rounded-xl shadow-xl text-xs font-mono space-y-1 pointer-events-none backdrop-blur-md">
          <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-1">
            <span className="text-slate-400">
              DAT <strong className="text-white">{activeRecord.dat}</strong> ({activeRecord.dateStr})
            </span>
            <span className="text-emerald-400 font-bold">{activeRecord.stageName}</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] pt-1">
            <span className="text-slate-300">
              Perched Table:{' '}
              <strong className="text-white font-bold">{activeRecord.perchedWaterLevelCm.toFixed(1)} cm</strong>
            </span>
            <span className="text-emerald-400">
              Standing (≥0):{' '}
              <strong className="font-bold">{activeRecord.standingWaterLevelCm.toFixed(1)} cm</strong>
            </span>
            <span className="text-rose-400">
              Trigger:{' '}
              <strong>
                {activeRecord.triggerThresholdCm !== null
                  ? `${activeRecord.triggerThresholdCm} cm`
                  : 'Drain'}
              </strong>
            </span>
            <span className="text-sky-400">
              Rain: <strong>{activeRecord.rainfallMm} mm</strong>
            </span>
            <span className="text-[#38bdf8]">S1: {activeRecord.sensorReadings.S1.waterLevelCm} cm</span>
            <span className="text-[#34d399]">S2: {activeRecord.sensorReadings.S2.waterLevelCm} cm</span>
            <span className="text-[#fbbf24]">S3: {activeRecord.sensorReadings.S3.waterLevelCm} cm</span>
            <span className="text-[#f43f5e]">S4: {activeRecord.sensorReadings.S4.waterLevelCm} cm</span>
          </div>
          <div className="pt-1 text-[10px] text-slate-400 border-t border-slate-800 flex justify-between">
            <span>Uptake (ETc): {activeRecord.etcMm} mm/d</span>
            <span>Solar: {activeRecord.solarRadiationMj} MJ/m²</span>
          </div>
          {activeRecord.outlierEntries.length > 0 && (
            <div className="pt-1 text-[10px] text-rose-400 border-t border-slate-800">
              ⚠️ Outliers rejected:{' '}
              {activeRecord.outlierEntries.map((o) => `${o.sensorId} (${o.reason})`).join(', ')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
