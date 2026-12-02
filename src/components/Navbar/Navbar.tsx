import React, { useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  AlertTriangle,
  BookOpen,
  Sparkles,
  Award,
  Download,
  Shuffle,
  Undo2,
  Redo2,
  Activity,
  Droplets,
  Calendar as CalendarIcon,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';

export const Navbar: React.FC = () => {
  const { records, currentDat, isPlaying, playbackSpeed, forcedMalfunctionSensor, isSidebarOpen, toggleSidebar, configHistory, historyIndex, config, setIsPlaying, setPlaybackSpeed, setCurrentDat, stepDat, skipToStage, resetSimulation, randomizeWeather, setForcedMalfunctionSensor, resetToBrriDefaults, toggleModal, undo, redo } = useSimulatorStore(
    useShallow((s) => ({ records: s.records, currentDat: s.currentDat, isPlaying: s.isPlaying, playbackSpeed: s.playbackSpeed, forcedMalfunctionSensor: s.forcedMalfunctionSensor, isSidebarOpen: s.isSidebarOpen, toggleSidebar: s.toggleSidebar, configHistory: s.configHistory, historyIndex: s.historyIndex, config: s.config, setIsPlaying: s.setIsPlaying, setPlaybackSpeed: s.setPlaybackSpeed, setCurrentDat: s.setCurrentDat, stepDat: s.stepDat, skipToStage: s.skipToStage, resetSimulation: s.resetSimulation, randomizeWeather: s.randomizeWeather, setForcedMalfunctionSensor: s.setForcedMalfunctionSensor, resetToBrriDefaults: s.resetToBrriDefaults, toggleModal: s.toggleModal, undo: s.undo, redo: s.redo }))
  );

  const currentRecord = records[currentDat] || records[0];
  const maxDat = config.field.growthDurationDays;

  // Playback timer tick
  useEffect(() => {
    if (!isPlaying) return;

    const intervalMs = Math.round(1000 / playbackSpeed);
    const timer = setInterval(() => {
      useSimulatorStore.getState().stepDat(1);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed]);

  const fsmColorClass =
    currentRecord.fsmState === 'STATE_ACTUATION'
      ? 'bg-sky-500/20 text-sky-400 border-sky-500/30'
      : currentRecord.fsmState === 'STATE_PRE_CHECKS'
      ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
      : currentRecord.fsmState === 'STATE_SETTLEMENT'
      ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30'
      : currentRecord.fsmState === 'STATE_FAULT'
      ? 'bg-rose-500/20 text-rose-400 border-rose-500/30 animate-pulse'
      : currentRecord.fsmState === 'STATE_INACTIVE'
      ? 'bg-slate-500/20 text-slate-400 border-slate-500/30'
      : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-slate-100 px-4 py-2.5 flex flex-col gap-2.5">
      {/* Top row: Title, Status Pills, Modals & Theme */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Brand & Project info */}
        <div className="flex items-center gap-3">
          {/* Desktop/Tablet Sidebar Collapse Toggle */}
          <button
            onClick={toggleSidebar}
            className="hidden lg:flex p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition-colors items-center justify-center cursor-pointer shadow-sm"
            title={isSidebarOpen ? "Hide Parameters (Wider Workspace)" : "Show Parameters"}
            aria-label="Toggle Sidebar"
          >
            {isSidebarOpen ? <PanelLeftClose className="w-4 h-4 text-emerald-400" /> : <PanelLeft className="w-4 h-4 text-emerald-400" />}
          </button>

          <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-700 rounded-xl text-white shadow-lg shadow-emerald-950/40">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-white tracking-tight">
                Automated AWD Irrigation System
              </h1>
              <span className="px-2 py-0.5 text-[11px] font-semibold tracking-wide bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full">
                BRRI dhan29
              </span>
              <span
                className="px-2 py-0.5 text-[11px] font-bold tracking-wide bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full"
                title="All seasonal values on this page are simulated, not measured in the field"
              >
                SIMULATION
              </span>
              <span className="hidden md:inline px-2 py-0.5 text-[11px] font-mono bg-slate-800 text-slate-400 border border-slate-700 rounded-full">
                ESP32 + 4x Ultrasonic Mesh
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Simulation of an ESP32 4-sensor AWD controller · Mymensingh ERA5 weather · prototype calibrated at BINA lysimeter (2021)
            </p>
          </div>
        </div>

        {/* Live Status Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* DAT & Date badge with Calendar launch */}
          <button
            onClick={() => toggleModal('calendar', true)}
            className="px-3 py-1 bg-slate-800 hover:bg-slate-700/80 border border-slate-700 hover:border-emerald-500/50 rounded-lg flex items-center gap-2 text-xs transition-colors group cursor-pointer"
            title="Click to change authentic Mymensingh weather season / starting date (2023–2024)" aria-label="Click to change authentic Mymensingh weather season / starting date (2023–2024)"
          >
            <CalendarIcon className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span className="text-slate-400 font-medium">DAT</span>
            <span className="text-emerald-400 font-bold font-mono">
              {currentRecord.dat} / {maxDat}
            </span>
            <span className="text-slate-400 font-mono text-xs">({currentRecord.dateStr})</span>
          </button>

          {/* Growth Stage badge */}
          <div className="px-3 py-1 bg-slate-800/90 border border-slate-700 rounded-lg text-xs flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="font-semibold text-slate-200">{currentRecord.stageName}</span>
          </div>

          {/* ESP32 FSM State badge */}
          <div className={`px-3 py-1 border rounded-lg text-xs font-mono font-medium flex items-center gap-1.5 ${fsmColorClass}`}>
            <Activity className="w-3.5 h-3.5" />
            <span>{currentRecord.fsmState.replace('STATE_', '')}</span>
          </div>
        </div>

        {/* Action & Modal Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 ml-auto sm:ml-0 max-w-full">
          {/* Anomaly Injection Multi-Sensor Selector */}
          <div
            className={`flex items-center rounded-lg border text-xs font-semibold overflow-hidden transition-all ${
              forcedMalfunctionSensor
                ? 'bg-rose-950/80 border-rose-500 text-rose-300 shadow-md shadow-rose-950'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center gap-1.5 px-2 py-1.5 border-r border-slate-700/80">
              <AlertTriangle
                className={`w-3.5 h-3.5 ${
                  forcedMalfunctionSensor ? 'text-rose-400 animate-pulse' : 'text-amber-400'
                }`}
              />
              <span className="hidden md:inline">Fault:</span>
            </div>
            <select
              value={forcedMalfunctionSensor || 'none'}
              onChange={(e) => {
                const val = e.target.value;
                setForcedMalfunctionSensor(val === 'none' ? null : (val as any));
              }}
              className="bg-transparent text-xs font-mono px-2 py-1.5 focus:outline-none cursor-pointer text-white font-bold"
              title="Inject persistent acoustic multipath/hardware fault into any AWD tube node (S1–S4)"
            >
              <option value="none" className="bg-slate-900 text-slate-300">
                All Healthy
              </option>
              <option value="S1" className="bg-slate-900 text-sky-400">
                Inject S1 Fault
              </option>
              <option value="S2" className="bg-slate-900 text-emerald-400">
                Inject S2 Fault
              </option>
              <option value="S3" className="bg-slate-900 text-amber-400">
                Inject S3 Fault
              </option>
              <option value="S4" className="bg-slate-900 text-rose-400">
                Inject S4 Fault
              </option>
            </select>
          </div>

          {/* Undo / Redo */}
          <button
            onClick={undo}
            disabled={historyIndex <= 0}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 rounded-lg text-slate-300 border border-slate-700 text-xs"
            title="Undo configuration change" aria-label="Undo configuration change"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={redo}
            disabled={historyIndex >= configHistory.length - 1}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 rounded-lg text-slate-300 border border-slate-700 text-xs"
            title="Redo configuration change" aria-label="Redo configuration change"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          {/* Randomize Weather */}
          <button
            onClick={randomizeWeather}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 border border-slate-700 text-xs"
            title="Switch to another authentic Mymensingh Boro Season date" aria-label="Switch to another authentic Mymensingh Boro Season date"
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>

          {/* Authentic Weather / Calendar modal */}
          <button
            onClick={() => toggleModal('calendar', true)}
            className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 text-xs flex items-center gap-1 font-medium hover:text-white"
            title="Open Mymensingh Boro Climatology & Date Selector" aria-label="Open Mymensingh Boro Climatology & Date Selector"
          >
            <CalendarIcon className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden md:inline">Season</span>
          </button>

          {/* Equations modal */}
          <button
            onClick={() => toggleModal('equations', true)}
            className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 text-xs flex items-center gap-1"
            title="KaTeX Equation Reference" aria-label="KaTeX Equation Reference"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">Equations</span>
          </button>

          {/* Tutorial modal */}
          <button
            onClick={() => toggleModal('tutorial', true)}
            className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 text-xs flex items-center gap-1"
            title="Interactive Outlier Rejection Lab" aria-label="Interactive Outlier Rejection Lab"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden md:inline">Tutorial</span>
          </button>

          {/* Citation modal */}
          <button
            onClick={() => toggleModal('citation', true)}
            className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 text-xs flex items-center gap-1"
            title="Academic Citation & Project Info" aria-label="Academic Citation & Project Info"
          >
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Cite</span>
          </button>

          {/* Export modal */}
          <button
            onClick={() => toggleModal('export', true)}
            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold text-xs flex items-center gap-1 shadow-md shadow-emerald-950/40"
            title="Export PDF Report, ZIP Package or CSV" aria-label="Export PDF Report, ZIP Package or CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

        </div>
      </div>

      {/* Bottom row: Playback transport & Timeline Scrubber */}
      <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-800/60">
        {/* Transport Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Run'}</span>
          </button>

          <button
            onClick={() => stepDat(-1)}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 text-xs"
            title="Step Back 1 Day" aria-label="Step Back 1 Day"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => stepDat(1)}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 text-xs"
            title="Step Forward 1 Day" aria-label="Step Forward 1 Day"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={resetSimulation}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 text-xs"
            title="Reset timeline to DAT 0" aria-label="Reset timeline to DAT 0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-1 text-xs">
          <span className="text-slate-400 text-xs hidden sm:inline">Speed:</span>
          {[1, 2, 5, 10].map((s) => (
            <button
              key={s}
              onClick={() => setPlaybackSpeed(s)}
              className={`px-2 py-0.5 rounded text-xs font-mono border ${
                playbackSpeed === s
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Growth Stage Quick Jump */}
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-400 text-xs hidden md:inline">Jump Stage:</span>
          <select
            value={currentRecord.stageId}
            onChange={(e) => skipToStage(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            {config.thresholds.map((t) => (
              <option key={t.id} value={t.id}>
                {t.stageName} (DAT {t.datStart}-{t.datEnd})
              </option>
            ))}
          </select>
        </div>

        {/* Interactive Scrubber Slider */}
        <div className="flex-1 min-w-[180px] flex items-center gap-2">
          <input
            type="range"
            min="0"
            max={maxDat}
            value={currentDat}
            onChange={(e) => setCurrentDat(parseInt(e.target.value))}
            className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          />
          <span className="text-xs font-mono text-slate-400 w-12 text-right">
            {currentDat}d
          </span>
        </div>

        {/* BRRI Defaults Button */}
        <button
          onClick={resetToBrriDefaults}
          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs border border-slate-700"
          title="Reset all inputs to Gazipur BRRI dhan29 standard recommendations" aria-label="Reset all inputs to Gazipur BRRI dhan29 standard recommendations"
        >
          BRRI Defaults
        </button>
      </div>
    </header>
  );
};
