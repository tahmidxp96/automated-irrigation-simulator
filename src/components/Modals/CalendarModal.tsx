import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  X,
  Sun,
  CloudRain,
  Thermometer,
  CloudFog,
  Clock,
  Sparkles,
  Check,
  Compass,
} from 'lucide-react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { getMymensinghWeatherSlice } from '../../data/mymensinghWeatherData';

export const CalendarModal: React.FC = () => {
  const { isCalendarModalOpen, toggleModal, config, updateConfig } = useSimulatorStore(
    useShallow((s) => ({ isCalendarModalOpen: s.isCalendarModalOpen, toggleModal: s.toggleModal, config: s.config, updateConfig: s.updateConfig }))
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    config.field.transplantingDate || '2024-01-15'
  );
  const [yearFilter, setYearFilter] = useState<'2024' | '2023'>(
    selectedDate.startsWith('2023') ? '2023' : '2024'
  );

  if (!isCalendarModalOpen) return null;

  const durationDays = config.field.growthDurationDays || 157;
  const weatherSlice = getMymensinghWeatherSlice(selectedDate, durationDays);

  // Compute authentic seasonal statistics for the selected transplanting date
  const totalPrecip = weatherSlice.reduce((sum, d) => sum + d.precipitationMm, 0);
  const totalEt0 = weatherSlice.reduce((sum, d) => sum + d.et0Mm, 0);
  const meanTemp =
    weatherSlice.reduce((sum, d) => sum + d.tempMean, 0) / (weatherSlice.length || 1);
  const maxTemp = Math.max(...weatherSlice.map((d) => d.tempMax));
  const minTemp = Math.min(...weatherSlice.map((d) => d.tempMin));
  const meanSolar =
    weatherSlice.reduce((sum, d) => sum + d.solarRadiationMj, 0) / (weatherSlice.length || 1);
  const meanDaylight =
    weatherSlice.reduce((sum, d) => sum + d.daylightHours, 0) / (weatherSlice.length || 1);
  const mistDays = weatherSlice.filter((d) => d.mistIndex > 0.35).length;

  const presets = [
    {
      date: `${yearFilter}-01-15`,
      title: `Standard BRRI Transplanting (${yearFilter}-01-15)`,
      tag: 'Optimal Window',
      description: 'Standard 35-40 day seedling transplanting recommended by BRRI for Mymensingh floodplain.',
    },
    {
      date: `${yearFilter}-01-10`,
      title: `Early Boro (${yearFilter}-01-10)`,
      tag: 'Cold Spell Exposure',
      description: 'Transplanted during peak winter fog/mist; lower early vegetative evapotranspiration.',
    },
    {
      date: `${yearFilter}-01-25`,
      title: `Late Boro (${yearFilter}-01-25)`,
      tag: 'Warmer Ripening',
      description: 'Transplanted later in January; vegetative phase accelerated with higher solar radiation.',
    },
  ];

  const handleApply = () => {
    updateConfig((prev) => ({
      ...prev,
      field: {
        ...prev.field,
        transplantingDate: selectedDate,
      },
    }));
    toggleModal('calendar', false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Mymensingh Boro Season Climatology
                </h2>
                <span className="px-2 py-0.5 text-[11px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full">
                  Authentic ERA5-Land
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Compass className="w-3.5 h-3.5 text-slate-400" />
                <span>Station: 24.7564° N, 90.4065° E (Mymensingh, Old Brahmaputra Floodplain)</span>
              </p>
            </div>
          </div>
          <button aria-label="Close"
            onClick={() => toggleModal('calendar', false)}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-slate-300">
          {/* Year Switcher & Date Input */}
          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Select Historical Year:
                </span>
                <div className="flex items-center gap-2">
                  {(['2024', '2023'] as const).map((yr) => (
                    <button
                      key={yr}
                      onClick={() => {
                        setYearFilter(yr);
                        const parts = selectedDate.split('-');
                        setSelectedDate(`${yr}-${parts[1] || '01'}-${parts[2] || '15'}`);
                      }}
                      className={`px-4 py-1.5 rounded-lg text-xs font-mono font-bold transition-all border ${
                        yearFilter === yr
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-950/60'
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                      }`}
                    >
                      {yr} Boro Season
                    </button>
                  ))}
                </div>
              </div>

              {/* Native Calendar Picker Input */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 block">
                  Transplanting Date (Calendar Picker):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    min="2023-01-01"
                    max="2024-02-15"
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      if (e.target.value.startsWith('2023')) setYearFilter('2023');
                      else if (e.target.value.startsWith('2024')) setYearFilter('2024');
                    }}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                  <span className="text-xs font-mono text-emerald-400 font-semibold">
                    {durationDays} Days Duration
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Presets for Current Year */}
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                Curated Agronomic Presets for {yearFilter}:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {presets.map((p) => {
                  const isSelected = selectedDate === p.date;
                  return (
                    <button
                      key={p.date}
                      onClick={() => setSelectedDate(p.date)}
                      className={`text-left p-3 rounded-xl border transition-all ${
                        isSelected
                          ? 'bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500/50'
                          : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-white font-mono">{p.date}</span>
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-medium ${
                            isSelected
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {p.tag}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-snug line-clamp-2">
                        {p.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Authentic Climatology Cards for Selected 157-Day Season */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Authentic Season Climatology Breakdown (Transplanting: {selectedDate})</span>
              </h3>
              <span className="text-xs text-slate-400 font-mono">
                {weatherSlice[0]?.date} to {weatherSlice[weatherSlice.length - 1]?.date}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {/* Rainfall */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <div className="flex items-center gap-1.5 text-sky-400 text-xs mb-1">
                  <CloudRain className="w-4 h-4" />
                  <span className="font-semibold">Precipitation</span>
                </div>
                <div className="text-lg font-mono font-bold text-white">
                  {totalPrecip.toFixed(1)} <span className="text-xs font-normal text-slate-400">mm</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Seasonal rainfall</div>
              </div>

              {/* Mean Temp */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <div className="flex items-center gap-1.5 text-rose-400 text-xs mb-1">
                  <Thermometer className="w-4 h-4" />
                  <span className="font-semibold">Mean Temp</span>
                </div>
                <div className="text-lg font-mono font-bold text-white">
                  {meanTemp.toFixed(1)} <span className="text-xs font-normal text-slate-400">°C</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Min {minTemp}° / Max {maxTemp}°
                </div>
              </div>

              {/* Solar Radiation */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <div className="flex items-center gap-1.5 text-amber-400 text-xs mb-1">
                  <Sun className="w-4 h-4" />
                  <span className="font-semibold">Solar Rad</span>
                </div>
                <div className="text-lg font-mono font-bold text-white">
                  {meanSolar.toFixed(1)}{' '}
                  <span className="text-xs font-normal text-slate-400">MJ/m²</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Daily avg insolation</div>
              </div>

              {/* Daylight Length */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <div className="flex items-center gap-1.5 text-teal-400 text-xs mb-1">
                  <Clock className="w-4 h-4" />
                  <span className="font-semibold">Daylight</span>
                </div>
                <div className="text-lg font-mono font-bold text-white">
                  {meanDaylight.toFixed(1)}{' '}
                  <span className="text-xs font-normal text-slate-400">h/d</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Photoperiod length</div>
              </div>

              {/* Mist/Fog Days */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <div className="flex items-center gap-1.5 text-purple-400 text-xs mb-1">
                  <CloudFog className="w-4 h-4" />
                  <span className="font-semibold">Mist/Fog</span>
                </div>
                <div className="text-lg font-mono font-bold text-white">
                  {mistDays} <span className="text-xs font-normal text-slate-400">days</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Jan-Feb morning fog</div>
              </div>

              {/* Reference ET0 */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <div className="flex items-center gap-1.5 text-emerald-400 text-xs mb-1">
                  <Sparkles className="w-4 h-4" />
                  <span className="font-semibold">Ref ET₀</span>
                </div>
                <div className="text-lg font-mono font-bold text-white">
                  {totalEt0.toFixed(0)} <span className="text-xs font-normal text-slate-400">mm</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Penman-Monteith</div>
              </div>
            </div>
          </div>

          {/* Climatological Impact Explanatory Callout */}
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-700/60 text-xs text-slate-300 space-y-1.5">
            <h4 className="font-bold text-white flex items-center gap-1.5">
              <span>Why Authentic Mymensingh Meteorology Matters:</span>
            </h4>
            <p className="text-slate-400 leading-relaxed">
              In Mymensingh, January starts with short daylengths (~10.6 hrs) and high morning mist (suppressing atmospheric evaporative demand to ~2.2 mm/day). As Boro moves into March and April (panicle initiation and flowering), temperature climbs to 35–38°C and solar radiation exceeds 22 MJ/m², accelerating crop uptake (ET_c = K_c × ET_0). Slicing between 2023 and 2024 dynamically demonstrates how pre-monsoon convective rain storms in April/May naturally replenish the soil and postpone AWD pump triggers!
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-400 font-mono">
            Active: <span className="text-white font-bold">{config.field.transplantingDate}</span> → Selected: <span className="text-emerald-400 font-bold">{selectedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleModal('calendar', false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-950/60 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Apply Authentic Season</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
