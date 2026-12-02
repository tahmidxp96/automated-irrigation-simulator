import React, { useState } from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { Filter, AlertTriangle, CheckCircle, Search, ArrowUpDown } from 'lucide-react';

export const OutlierLog: React.FC = () => {
  const { allOutlierLogs, metrics, records } = useSimulatorStore(
    useShallow((s) => ({ allOutlierLogs: s.allOutlierLogs, metrics: s.metrics, records: s.records }))
  );

  const [sensorFilter, setSensorFilter] = useState<string>('ALL');
  const [reasonFilter, setReasonFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Filter logs
  const filteredLogs = allOutlierLogs.filter((entry) => {
    if (sensorFilter !== 'ALL' && entry.sensorId !== sensorFilter) return false;
    if (reasonFilter !== 'ALL' && entry.reason !== reasonFilter) return false;
    if (searchTerm && !entry.sensorId.toLowerCase().includes(searchTerm.toLowerCase()) && !entry.reason.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    return true;
  });

  const sortedLogs = [...filteredLogs].sort((a, b) => {
    return sortOrder === 'desc' ? b.dat - a.dat : a.dat - b.dat;
  });

  // Outliers per sensor counts
  const sensorCounts = {
    S1: allOutlierLogs.filter((l) => l.sensorId === 'S1').length,
    S2: allOutlierLogs.filter((l) => l.sensorId === 'S2').length,
    S3: allOutlierLogs.filter((l) => l.sensorId === 'S3').length,
    S4: allOutlierLogs.filter((l) => l.sensorId === 'S4').length,
  };

  const maxSensorCount = Math.max(1, ...Object.values(sensorCounts));

  return (
    <div className="space-y-4">
      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block">Total Pulse Cycles</span>
            <span className="text-2xl font-black font-mono text-white">
              {metrics.totalSensorReadings.toLocaleString()}
            </span>
          </div>
          <div className="p-3 bg-slate-800 rounded-xl text-slate-300">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block">Outliers Filtered</span>
            <span className="text-2xl font-black font-mono text-rose-400">
              {metrics.totalOutliersRejected} ({metrics.outlierRejectionRatePct}%)
            </span>
          </div>
          <div className="p-3 bg-rose-500/10 rounded-xl text-rose-400 border border-rose-500/20">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block">Most Degraded Node</span>
            <span className="text-2xl font-black font-mono text-amber-400">
              Sensor {metrics.mostProblematicSensor}
            </span>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400 border border-amber-500/20">
            <Filter className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Outlier Trends & Distribution Graphics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Outliers Per Sensor Bar Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
          <div className="text-xs font-bold text-white border-b border-slate-800 pb-2 mb-3">
            Rejection Distribution by Sub-Station
          </div>
          <div className="space-y-3 font-mono text-xs">
            {(['S1', 'S2', 'S3', 'S4'] as const).map((sId) => {
              const cnt = sensorCounts[sId];
              const pct = (cnt / maxSensorCount) * 100;
              const barColor =
                sId === 'S1'
                  ? 'bg-[#38bdf8]'
                  : sId === 'S2'
                  ? 'bg-[#34d399]'
                  : sId === 'S3'
                  ? 'bg-[#fbbf24]'
                  : 'bg-[#f43f5e]';

              return (
                <div key={sId} className="space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span className="font-bold">{sId} Sub-Station (AWD Tube):</span>
                    <span>{cnt} readings rejected</span>
                  </div>
                  <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${barColor} rounded-full transition-all duration-500`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400 mt-3 italic">
            Nodes with high outlier rates indicate acoustic attenuation or physical pipe obstruction.
          </p>
        </div>

        {/* Degradation Timeline (Outlier rate vs DAT) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
          <div className="text-xs font-bold text-white border-b border-slate-800 pb-2 mb-2">
            Sensor Degradation Profile (Outlier Rate % vs DAT)
          </div>
          <div className="w-full aspect-[20/9] min-h-[140px]">
            <svg viewBox="0 0 450 160" className="w-full h-full font-mono">
              {/* Threshold 30% warning line */}
              <line x1="40" y1="50" x2="420" y2="50" stroke="#f43f5e" strokeWidth="1" strokeDasharray="3,2" />
              <text x="50" y="44" fill="#f43f5e" fontSize="9">30% Threshold Alarm</text>

              {/* Trend line */}
              <path
                d={records
                  .map((r, i) => {
                    const x = 40 + (r.dat / records.length) * 380;
                    const dailyOutliers = [
                      r.sensorReadings.S1.isOutlier,
                      r.sensorReadings.S2.isOutlier,
                      r.sensorReadings.S3.isOutlier,
                      r.sensorReadings.S4.isOutlier,
                    ].filter(Boolean).length;
                    const y = 140 - (dailyOutliers / 4) * 110;
                    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.6"
              />

              <text x="40" y="155" fill="#64748b" fontSize="9">DAT 0</text>
              <text x="420" y="155" fill="#64748b" fontSize="9" textAnchor="end">DAT {records.length - 1}</text>
            </svg>
          </div>
          <span className="text-[11px] text-slate-400 mt-2 italic">
            Continuous tracking ensures sensors are auto-isolated before corrupting central decision rules.
          </span>
        </div>
      </div>

      {/* Filterable Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-bold text-white">
              Event Log: Discarded Ultrasonic Outlier Packets
            </h3>
          </div>

          {/* Filter Controls */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Sensor selector */}
            <select
              value={sensorFilter}
              onChange={(e) => setSensorFilter(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Sensors</option>
              <option value="S1">Sensor S1</option>
              <option value="S2">Sensor S2</option>
              <option value="S3">Sensor S3</option>
              <option value="S4">Sensor S4</option>
            </select>

            {/* Reason selector */}
            <select
              value={reasonFilter}
              onChange={(e) => setReasonFilter(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Reasons</option>
              <option value="Statistical Outlier">Statistical Outlier</option>
              <option value="Range Violation">Range Violation</option>
              <option value="ESP-NOW Timeout">ESP-NOW Timeout</option>
            </select>

            {/* Search text input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded pl-7 pr-2 py-1 text-slate-200 text-xs focus:outline-none w-32 focus:w-44 transition-all"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1.5 pointer-events-none" />
            </div>

            {/* Sort order toggle */}
            <button
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-slate-300 flex items-center gap-1"
            >
              <ArrowUpDown className="w-3 h-3" />
              <span>{sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
            </button>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-xs font-mono text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 sticky top-0 border-b border-slate-800">
              <tr>
                <th className="p-2 text-left">DAT</th>
                <th className="p-2 text-left">Time Tag</th>
                <th className="p-2 text-center">Sensor ID</th>
                <th className="p-2 text-center">Spurious Reading (cm)</th>
                <th className="p-2 text-left">Rejection Rationale</th>
                <th className="p-2 text-right">Consolidated Result</th>
                <th className="p-2 text-right">Method Applied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {sortedLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-slate-400 italic">
                    No outlier records match the current filter selection.
                  </td>
                </tr>
              ) : (
                sortedLogs.slice(0, 100).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40">
                    <td className="p-2 font-bold text-white">DAT {log.dat}</td>
                    <td className="p-2 text-slate-400">{log.timeStr}</td>
                    <td className="p-2 text-center">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 font-bold text-white border border-slate-700">
                        {log.sensorId}
                      </span>
                    </td>
                    <td className="p-2 text-center font-bold text-rose-400">
                      {log.rawReadingCm.toFixed(1)} cm
                    </td>
                    <td className="p-2 text-slate-300">
                      <span className="px-2 py-0.5 rounded-full text-[11px] bg-rose-500/10 text-rose-300 border border-rose-500/20">
                        {log.reason}
                      </span>
                    </td>
                    <td className="p-2 text-right font-bold text-emerald-400">
                      {log.consolidatedResultCm.toFixed(1)} cm
                    </td>
                    <td className="p-2 text-right text-slate-400">{log.methodUsed}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
