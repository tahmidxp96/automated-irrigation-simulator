import React, { useState } from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { PumpingEvent } from '../../types';

export const PumpingGantt: React.FC = () => {
  const { awdEvents, config, metrics, setCurrentDat } = useSimulatorStore(
    useShallow((s) => ({ awdEvents: s.awdEvents, config: s.config, metrics: s.metrics, setCurrentDat: s.setCurrentDat }))
  );
  const [selectedEvent, setSelectedEvent] = useState<PumpingEvent | null>(null);

  const totalDays = config.field.growthDurationDays;
  const width = 900;
  const ganttHeight = 110;
  const histHeight = 130;
  const padding = { top: 20, right: 30, bottom: 25, left: 110 };

  const plotWidth = width - padding.left - padding.right;
  const getX = (dat: number) => padding.left + (dat / totalDays) * plotWidth;

  // Conventional benchmark events (BAU/BRRI standard: 22 events spaced every 4-5 days)
  const convBenchmarkDays = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 115];

  // Compute 10-day period histogram buckets
  const numBuckets = Math.ceil(totalDays / 10);
  const awdBuckets = new Array(numBuckets).fill(0);
  const convBuckets = new Array(numBuckets).fill(0);

  for (const ev of awdEvents) {
    const b = Math.min(numBuckets - 1, Math.floor(ev.dat / 10));
    awdBuckets[b]++;
  }

  for (const dat of convBenchmarkDays) {
    const b = Math.min(numBuckets - 1, Math.floor(dat / 10));
    convBuckets[b]++;
  }

  const maxBucketVal = Math.max(3, ...awdBuckets, ...convBuckets);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div>
          <h3 className="text-sm font-bold text-white">
            Irrigation Pumping Schedule & Actuation Events
          </h3>
          <p className="text-[11px] text-slate-400">
            Timeline of pump activations for AWD vs Conventional Flooding with 10-day frequency histogram
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-sky-400 font-semibold">AWD: {metrics.totalAwdEvents} events</span>
          <span className="text-rose-400 font-semibold">Conv: {metrics.totalConvEvents} events</span>
          <span className="text-emerald-400 font-bold">
            Reduced: {metrics.eventsReduced} ({((metrics.eventsReduced / metrics.totalConvEvents) * 100).toFixed(1)}%)
          </span>
        </div>
      </div>

      {/* Part 1: Gantt Timeline */}
      <div className="space-y-1">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Event Occurrence Timeline
        </span>
        <div className="w-full aspect-[22/4] min-h-[90px] select-none">
          <svg viewBox={`0 0 ${width} ${ganttHeight}`} className="w-full h-full overflow-visible">
            {/* Background stage shading */}
            {config.thresholds.map((stage) => {
              const xStart = getX(stage.datStart);
              const xEnd = getX(Math.min(stage.datEnd, totalDays));
              return (
                <rect
                  key={stage.id}
                  x={xStart}
                  y={padding.top}
                  width={Math.max(1, xEnd - xStart)}
                  height={55}
                  fill={stage.color}
                  fillOpacity="0.05"
                />
              );
            })}

            {/* Row 1 Label: AWD */}
            <text
              x={padding.left - 12}
              y={padding.top + 16}
              fill="#38bdf8"
              fontSize="11"
              fontFamily="sans-serif"
              fontWeight="bold"
              textAnchor="end"
            >
              Automated AWD
            </text>
            {/* Row 1 Track Line */}
            <line
              x1={padding.left}
              y1={padding.top + 12}
              x2={padding.left + plotWidth}
              y2={padding.top + 12}
              stroke="#334155"
              strokeWidth="1"
            />

            {/* Row 2 Label: Conventional Literature Benchmark */}
            <text
              x={padding.left - 12}
              y={padding.top + 46}
              fill="#f43f5e"
              fontSize="11"
              fontFamily="sans-serif"
              fontWeight="bold"
              textAnchor="end"
            >
              Conventional (BAU/BRRI)
            </text>
            {/* Row 2 Track Line */}
            <line
              x1={padding.left}
              y1={padding.top + 42}
              x2={padding.left + plotWidth}
              y2={padding.top + 42}
              stroke="#334155"
              strokeWidth="1"
            />

            {/* AWD Pumping Events Markers */}
            {awdEvents.map((ev) => {
              const x = getX(ev.dat);
              const isSelected = selectedEvent?.id === ev.id;
              return (
                <g
                  key={ev.id}
                  className="cursor-pointer group"
                  onClick={() => {
                    setSelectedEvent(ev);
                    setCurrentDat(ev.dat);
                  }}
                >
                  <rect
                    x={x - 4}
                    y={padding.top + 4}
                    width="8"
                    height="16"
                    rx="3"
                    fill={isSelected ? '#38bdf8' : '#0284c7'}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? '2' : '0.8'}
                    className="transition-all hover:scale-125"
                  />
                </g>
              );
            })}

            {/* Conventional Benchmark Pumping Events Markers (BAU/BRRI: 22 Events) */}
            {convBenchmarkDays.map((dat) => {
              const x = getX(dat);
              const isSelected = selectedEvent?.dat === dat && selectedEvent?.method === 'Conventional';
              return (
                <g
                  key={`conv-bm-${dat}`}
                  className="cursor-pointer group"
                  onClick={() => {
                    setSelectedEvent({
                      id: `conv-bm-${dat}`,
                      dat,
                      method: 'Conventional',
                      stageName: 'BAU/BRRI Conventional Benchmark',
                      initialDepthCm: 3.0,
                      targetDepthCm: 7.0,
                      waterAddedMm: 44.5,
                      volumeM3: Number(((config.field.plotAreaM2 * 44.5) / 1000).toFixed(1)),
                      runtimeMinutes: Number((((config.field.plotAreaM2 * 0.0445) / config.pump.flowRate) * 60).toFixed(1)),
                      energyKwh: Number((((config.pump.hp * 0.746) / (config.pump.motorEfficiency / 100)) * ((config.field.plotAreaM2 * 0.0445) / config.pump.flowRate)).toFixed(2)),
                      costBdt: Math.round((((config.pump.hp * 0.746) / (config.pump.motorEfficiency / 100)) * ((config.field.plotAreaM2 * 0.0445) / config.pump.flowRate)) * config.pump.electricityCost),
                      triggeringSensors: ['BAU/BRRI Standard 5-Day Continuous Submergence Rule'],
                    });
                    setCurrentDat(dat);
                  }}
                >
                  <circle
                    cx={x}
                    cy={padding.top + 42}
                    r={isSelected ? '5' : '3.5'}
                    fill={isSelected ? '#f43f5e' : '#e11d48'}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? '2' : '0.5'}
                    className="transition-all hover:scale-125"
                  />
                </g>
              );
            })}

            {/* X Axis DAT Labels */}
            {[0, 20, 40, 60, 80, 100, 120, 140, totalDays].map((datVal) => (
              <text
                key={datVal}
                x={getX(datVal)}
                y={padding.top + 70}
                fill="#94a3b8"
                fontSize="9.5"
                fontFamily="monospace"
                textAnchor="middle"
              >
                DAT {datVal}
              </text>
            ))}
          </svg>
        </div>
      </div>

      {/* Part 2: 10-Day Period Histogram */}
      <div className="space-y-1 pt-2 border-t border-slate-800">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Irrigation Frequency Histogram (Events per 10-Day Interval)
        </span>
        <div className="w-full aspect-[22/4] min-h-[100px] select-none">
          <svg viewBox={`0 0 ${width} ${histHeight}`} className="w-full h-full overflow-visible">
            {/* Grid */}
            {[1, 2, 3, 4].map((cnt) => {
              const y = histHeight - padding.bottom - (cnt / maxBucketVal) * (histHeight - padding.top - padding.bottom);
              if (cnt > maxBucketVal) return null;
              return (
                <g key={cnt}>
                  <line
                    x1={padding.left}
                    y1={y}
                    x2={padding.left + plotWidth}
                    y2={y}
                    stroke="#334155"
                    strokeWidth="0.5"
                    strokeDasharray="2,2"
                    strokeOpacity="0.4"
                  />
                  <text
                    x={padding.left - 8}
                    y={y + 3}
                    fill="#64748b"
                    fontSize="9"
                    fontFamily="monospace"
                    textAnchor="end"
                  >
                    {cnt}
                  </text>
                </g>
              );
            })}

            {/* Bars for each 10-day bucket */}
            {Array.from({ length: numBuckets }).map((_, b) => {
              const datCenter = b * 10 + 5;
              const x = getX(datCenter);
              const awdCount = awdBuckets[b];
              const convCount = convBuckets[b];
              const plotH = histHeight - padding.top - padding.bottom;

              const awdBarH = (awdCount / maxBucketVal) * plotH;
              const convBarH = (convCount / maxBucketVal) * plotH;
              const baseY = histHeight - padding.bottom;

              return (
                <g key={b}>
                  {/* Conv Bar (left, red) */}
                  <rect
                    x={x - 8}
                    y={baseY - convBarH}
                    width="7"
                    height={Math.max(0, convBarH)}
                    fill="#f43f5e"
                    fillOpacity="0.8"
                    rx="1.5"
                  />
                  {/* AWD Bar (right, blue) */}
                  <rect
                    x={x}
                    y={baseY - awdBarH}
                    width="7"
                    height={Math.max(0, awdBarH)}
                    fill="#38bdf8"
                    fillOpacity="0.9"
                    rx="1.5"
                  />
                  {/* Bucket Label */}
                  <text
                    x={x}
                    y={baseY + 14}
                    fill="#64748b"
                    fontSize="8.5"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {b * 10}d
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Selected Event Details Banner */}
      {selectedEvent && (
        <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-xs font-mono flex flex-wrap items-center justify-between gap-3 animate-fadeIn">
          <div>
            <span className="text-slate-400">Selected Event:</span>{' '}
            <strong className={selectedEvent.method === 'AWD' ? 'text-sky-400' : 'text-rose-400'}>
              {selectedEvent.method} at DAT {selectedEvent.dat} ({selectedEvent.stageName})
            </strong>
          </div>
          <div className="flex items-center gap-4 text-slate-300">
            <span>Water: <strong>+{selectedEvent.waterAddedMm} mm</strong> ({selectedEvent.volumeM3} m³)</span>
            <span>Runtime: <strong>{selectedEvent.runtimeMinutes} min</strong></span>
            <span>Energy: <strong>{selectedEvent.energyKwh} kWh</strong> (৳{selectedEvent.costBdt})</span>
            <span>Trigger: <strong className="text-emerald-400">{selectedEvent.triggeringSensors.join(', ')}</strong></span>
          </div>
        </div>
      )}
    </div>
  );
};
