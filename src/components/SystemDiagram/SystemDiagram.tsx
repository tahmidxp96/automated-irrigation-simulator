import React, { useState } from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { SensorId } from '../../types';
import {
  Battery,
  Sun,
  XCircle,
  Cpu,
  Power,
  RotateCw,
  Terminal,
  AlertTriangle,
  Layers,
  Zap,
  GitBranch,
} from 'lucide-react';
import {
  SubstationSchematic,
  GatewaySchematic,
  DataFlowDiagram,
  DecisionGateFlowchart,
} from '../HardwareSchematics';

export const SystemDiagram: React.FC = () => {
  const { records, currentDat, config, setActiveTab, forcedMalfunctionSensor, setForcedMalfunctionSensor } = useSimulatorStore(
    useShallow((s) => ({ records: s.records, currentDat: s.currentDat, config: s.config, setActiveTab: s.setActiveTab, forcedMalfunctionSensor: s.forcedMalfunctionSensor, setForcedMalfunctionSensor: s.setForcedMalfunctionSensor }))
  );
  const currentRecord = records[currentDat] || records[0];

  const [selectedSensorModal, setSelectedSensorModal] = useState<SensorId | null>(null);
  const [hardwareView, setHardwareView] = useState<'field' | 'substation' | 'gateway' | 'dfd' | 'fsm'>('field');

  // Sensor layout coordinates in normalized field percentage (X%, Y%)
  const getCoordinates = (placement: string): Record<SensorId, { x: number; y: number }> => {
    switch (placement) {
      case 'Center + 3 Corners':
        return {
          S1: { x: 22, y: 25 },
          S2: { x: 78, y: 25 },
          S3: { x: 28, y: 75 },
          S4: { x: 78, y: 80 },
        };
      case 'Along Diagonal':
        return {
          S1: { x: 20, y: 20 },
          S2: { x: 35, y: 35 },
          S3: { x: 65, y: 65 },
          S4: { x: 80, y: 80 },
        };
      case 'Custom':
        return {
          S1: { x: 28, y: 22 },
          S2: { x: 72, y: 35 },
          S3: { x: 35, y: 72 },
          S4: { x: 80, y: 75 },
        };
      case 'Corner Quadrants':
      default:
        return {
          S1: { x: 22, y: 25 }, // Northwest (Inlet proximity)
          S2: { x: 78, y: 25 }, // Northeast (Elevated zone)
          S3: { x: 22, y: 75 }, // Southwest (Micro-depression)
          S4: { x: 78, y: 75 }, // Southeast (Perimeter bund)
        };
    }
  };

  const coords = getCoordinates(config.field.sensorPlacement);

  // Colors per sensor
  const sensorColors: Record<SensorId, string> = {
    S1: '#38bdf8', // Blue
    S2: '#34d399', // Emerald
    S3: '#fbbf24', // Amber
    S4: '#f43f5e', // Rose
  };

  const isPumping = currentRecord.isPumpingAwd;

  return (
    <div className="w-full h-full flex flex-col p-4 bg-slate-950 text-slate-100 overflow-y-auto">
      {/* Top Header Information Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 bg-slate-900/80 border border-slate-800 p-3.5 rounded-xl shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-lg border border-emerald-500/20">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">Central ESP32 Decision Station</span>
              <span
                className={`px-2 py-0.5 text-[11px] font-mono rounded-full border ${
                  currentRecord.fsmState === 'STATE_ACTUATION'
                    ? 'bg-sky-500/20 text-sky-400 border-sky-500/30'
                    : currentRecord.fsmState === 'STATE_FAULT'
                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                }`}
              >
                {currentRecord.fsmState}
              </span>
            </div>
            <p className="text-xs text-slate-400">{currentRecord.fsmMessage}</p>
          </div>
        </div>

        {/* Consolidated Decision Card */}
        <div className="flex items-center gap-4 bg-slate-950/80 px-4 py-2 rounded-lg border border-slate-800 font-mono">
          <div>
            <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Standing Water (≥0)</span>
            <span className="text-lg font-black text-emerald-400">
              {currentRecord.standingWaterLevelCm.toFixed(1)} cm
            </span>
          </div>
          <div className="border-l border-slate-800 pl-4">
            <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Root-Zone Perched</span>
            <span
              className={`text-lg font-black ${
                currentRecord.perchedWaterLevelCm <= (currentRecord.triggerThresholdCm || -99)
                  ? 'text-rose-400 animate-pulse'
                  : 'text-sky-400'
              }`}
            >
              {currentRecord.perchedWaterLevelCm.toFixed(1)} cm
            </span>
          </div>
          <div className="border-l border-slate-800 pl-4">
            <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Safe Trigger</span>
            <span className="text-sm font-bold text-amber-400">
              {currentRecord.triggerThresholdCm !== null
                ? `${currentRecord.triggerThresholdCm.toFixed(1)} cm`
                : 'Drain'}
            </span>
          </div>
          <div className="border-l border-slate-800 pl-4 hidden sm:block">
            <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Valid Nodes</span>
            <span className="text-sm font-bold text-sky-400">
              {currentRecord.validSensorsCount} / 4 Sub-Stations
            </span>
          </div>
          <button
            onClick={() => setActiveTab('conditions')}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-xs font-mono font-semibold transition-all hover:scale-105"
            title="View firmware conditions & download Arduino code" aria-label="View firmware conditions & download Arduino code"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">ESP Conditions & Code →</span>
            <span className="lg:hidden">ESP Code →</span>
          </button>
        </div>
      </div>

      {/* Schematic & Architecture View Selector Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 mb-4 bg-slate-900/80 border border-slate-800 p-1.5 rounded-xl text-xs font-medium">
        <button
          onClick={() => setHardwareView('field')}
          className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
            hardwareView === 'field'
              ? 'bg-emerald-600 text-white font-bold shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <span>🗺️ Field Topology & 4 AWD Quadrants</span>
        </button>

        <button
          onClick={() => setHardwareView('substation')}
          className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
            hardwareView === 'substation'
              ? 'bg-sky-600 text-white font-bold shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <span>⚡ Sub-Station Circuit (S₁–S₄)</span>
        </button>

        <button
          onClick={() => setHardwareView('gateway')}
          className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
            hardwareView === 'gateway'
              ? 'bg-indigo-600 text-white font-bold shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <span>🔌 Gateway & Contactor Schematic</span>
        </button>

        <button
          onClick={() => setHardwareView('dfd')}
          className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
            hardwareView === 'dfd'
              ? 'bg-teal-600 text-white font-bold shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <span>🔀 Telemetry Data Flow (DFD)</span>
        </button>

        <button
          onClick={() => setHardwareView('fsm')}
          className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
            hardwareView === 'fsm'
              ? 'bg-amber-600 text-white font-bold shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <span>⚙️ Decision Gates & FSM Flowchart</span>
        </button>
      </div>

      {/* Conditional Rendering of Schematics vs Field Topology */}
      {hardwareView === 'substation' && <SubstationSchematic />}
      {hardwareView === 'gateway' && <GatewaySchematic />}
      {hardwareView === 'dfd' && <DataFlowDiagram />}
      {hardwareView === 'fsm' && <DecisionGateFlowchart />}

      {hardwareView === 'field' && (
      /* Main Interactive Field Graphic Canvas/SVG */
      <div className="relative flex-1 min-h-[520px] bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-4 flex flex-col justify-between">
        {/* Background Field Simulation (Rice Paddy Grid Texture) */}
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/30 via-slate-900 to-emerald-950/20 pointer-events-none" />

        {/* Bund / Field Boundary */}
        <div className="absolute inset-8 border-2 border-dashed border-emerald-600/30 rounded-2xl pointer-events-none flex items-start justify-end p-3">
          <span className="text-[11px] font-mono text-emerald-500/60 uppercase tracking-widest bg-slate-900/80 px-2 py-1 rounded border border-emerald-500/20">
            BRRI dhan29 Plot: {config.field.plotAreaM2} m² (Boro Trial)
          </span>
        </div>

        {/* Water Ponding Reflection Overlay when flooded */}
        {currentRecord.consolidatedLevelCm > 0 && (
          <div
            className="absolute inset-8 rounded-2xl bg-sky-500/10 pointer-events-none transition-opacity duration-700"
            style={{ opacity: Math.min(0.35, (currentRecord.consolidatedLevelCm / 6) * 0.35) }}
          />
        )}

        {/* SVG Overlay for Wireless ESP-NOW RF Packets & Central Connection Links */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
          <defs>
            {/* Pulsing Gradient for RF Lines */}
            <linearGradient id="rfS1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.1" />
            </linearGradient>
            <linearGradient id="rfS2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.1" />
            </linearGradient>
            <linearGradient id="rfS3" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.1" />
            </linearGradient>
            <linearGradient id="rfS4" x1="100%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.1" />
            </linearGradient>
          </defs>

          {/* Lines from 4 Distributed AWD Tube Sub-Stations to Central Station (Located at bottom-center) */}
          {(['S1', 'S2', 'S3', 'S4'] as const).map((sId) => {
            const pos = coords[sId];
            const isOutlier = currentRecord.sensorReadings[sId].isOutlier;
            const strokeColor = isOutlier ? '#f43f5e' : sensorColors[sId];

            return (
              <g key={`rf-link-${sId}`}>
                <line
                  x1={`${pos.x}%`}
                  y1={`${pos.y}%`}
                  x2="50%"
                  y2="92%"
                  stroke={strokeColor}
                  strokeWidth={isOutlier ? '1.5' : '1.5'}
                  strokeDasharray={isOutlier ? '4,4' : '3,6'}
                  strokeOpacity={isOutlier ? '0.4' : '0.6'}
                />

                {/* Animated Flying RF Packet */}
                {!isOutlier && (
                  <circle r="4" fill={strokeColor}>
                    <animate
                      attributeName="cx"
                      values={`${pos.x}%; 50%`}
                      dur="2.2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="cy"
                      values={`${pos.y}%; 92%`}
                      dur="2.2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.2; 1; 0.2"
                      dur="2.2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
              </g>
            );
          })}

          {/* Water Pipe from Irrigation Pump (Top-Left canal edge) to Field Center */}
          <path
            d="M 50,15 L 120,40 L 120,120"
            fill="none"
            stroke="#0284c7"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.7"
          />
          {isPumping && (
            <path
              d="M 50,15 L 120,40 L 120,120"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="5"
              strokeDasharray="8,6"
              strokeLinecap="round"
            >
              <animate
                attributeName="stroke-dashoffset"
                values="28; 0"
                dur="0.6s"
                repeatCount="indefinite"
              />
            </path>
          )}
        </svg>

        {/* 1. Irrigation Pump Station (Top Left Edge) */}
        <div className="absolute top-4 left-4 z-20 flex items-center gap-3 bg-slate-900/90 border border-slate-700/80 p-3 rounded-xl shadow-xl backdrop-blur-md">
          <div
            className={`p-2.5 rounded-lg border flex items-center justify-center transition-colors ${
              isPumping
                ? 'bg-sky-500/20 text-sky-400 border-sky-500 animate-pulse'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            <RotateCw className={`w-5 h-5 ${isPumping ? 'animate-spin' : ''}`} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white">Irrigation Pump Station</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  isPumping ? 'bg-sky-400 animate-ping' : 'bg-slate-600'
                }`}
              />
            </div>
            <div className="text-xs font-mono text-slate-300">
              {config.pump.hp} HP • {config.pump.flowRate} m³/h
            </div>
            <div className="text-[11px] text-slate-400">
              Status:{' '}
              <strong className={isPumping ? 'text-sky-400' : 'text-slate-400'}>
                {isPumping ? 'PUMPING WATER' : 'STANDBY'}
              </strong>
            </div>
          </div>
        </div>

        {/* 2. 4 Distributed Perforated AWD Tube Sub-Stations */}
        {(['S1', 'S2', 'S3', 'S4'] as const).map((sId) => {
          const pos = coords[sId];
          const reading = currentRecord.sensorReadings[sId];
          const isOutlier = reading.isOutlier;
          const waterLevel = reading.waterLevelCm;

          // Water column height percentage inside the perforated AWD field-water tube (-20cm = 10%, +10cm = 90%)
          const wellFillPct = Math.max(10, Math.min(90, ((waterLevel + 20) / 30) * 80 + 10));

          return (
            <div
              key={sId}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer group"
              onClick={() => setSelectedSensorModal(sId)}
            >
              <div className="flex flex-col items-center">
                {/* Outlier Alert Indicator (Red X Badge) */}
                {isOutlier && (
                  <div className="absolute -top-7 px-2 py-0.5 bg-rose-600 text-white rounded-full text-[11px] font-bold tracking-wide flex items-center gap-1 shadow-lg animate-bounce z-30">
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{forcedMalfunctionSensor === sId ? 'FAULT INJECTED' : 'OUTLIER REJECTED'}</span>
                  </div>
                )}

                {/* Perforated Field-Water Tube Graphic */}
                <div
                  className={`relative w-22 h-28 bg-slate-950/90 rounded-t-xl rounded-b-md border-2 p-1 flex flex-col justify-between shadow-2xl transition-transform group-hover:scale-105 ${
                    isOutlier
                      ? 'border-rose-500 shadow-rose-950/60'
                      : 'border-slate-700 group-hover:border-emerald-500 shadow-black/80'
                  }`}
                >
                  {/* Top: Ultrasonic Transducer & Solar Panel */}
                  <div className="flex items-center justify-between px-1 border-b border-slate-800 pb-1">
                    <div className="flex items-center gap-0.5 text-[9px] text-amber-400">
                      <Sun className="w-2.5 h-2.5" />
                      <span>{config.power.solarPanelWatts}W</span>
                    </div>
                    <div className="flex items-center gap-0.5 text-[9px] text-emerald-400 font-mono">
                      <Battery className="w-2.5 h-2.5" />
                      <span>{reading.batteryPct}%</span>
                    </div>
                  </div>

                  {/* Ultrasonic Sensor Probe Horn (Enclosed Tube Cap) */}
                  <div className="flex justify-center -mt-1">
                    <div className="w-6 h-2 rounded-t border flex items-center justify-center bg-slate-800 border-slate-600">
                      <div className="w-2 h-1 rounded-full bg-emerald-400 animate-pulse" />
                    </div>
                  </div>

                  {/* Cylinder with dynamic water fill */}
                  <div className="relative flex-1 w-full bg-slate-900 rounded border border-slate-800/80 overflow-hidden flex flex-col justify-end my-1">
                    {/* Perforations on PVC pipe */}
                    <div className="absolute inset-0 flex flex-col justify-around items-center opacity-40 pointer-events-none">
                      <div className="w-1.5 h-1 rounded-full bg-slate-400" />
                      <div className="w-1.5 h-1 rounded-full bg-slate-400" />
                      <div className="w-1.5 h-1 rounded-full bg-slate-400" />
                      <div className="w-1.5 h-1 rounded-full bg-slate-400" />
                    </div>

                    {/* Dynamic Water Volume */}
                    <div
                      className={`w-full transition-all duration-500 ${
                        isOutlier ? 'bg-rose-500/40' : waterLevel >= 0 ? 'bg-sky-500/50' : 'bg-cyan-600/40'
                      }`}
                      style={{ height: `${wellFillPct}%` }}
                    >
                      <div className={`w-full h-1 ${waterLevel >= 0 ? 'bg-sky-300/80' : 'bg-cyan-300/80'}`} />
                    </div>
                  </div>

                  {/* Sub-station Node Badge & Water depth label */}
                  <div className="text-center pt-0.5">
                    <div className="flex items-center justify-between text-[11px] font-bold font-mono">
                      <span className="text-white">
                        {sId}
                      </span>
                      <span className={isOutlier ? 'text-rose-400' : waterLevel >= 0 ? 'text-sky-300 font-bold' : 'text-emerald-400 font-bold'}>
                        {waterLevel > 0 ? `+${waterLevel.toFixed(1)}` : waterLevel.toFixed(1)} cm
                      </span>
                    </div>
                    <div className="text-[8px] font-mono text-slate-400 font-semibold leading-tight">
                      {waterLevel >= 0 ? 'Ponded Water' : 'Perched Meniscus'}
                    </div>
                  </div>
                </div>

                {/* Subtext info */}
                <div className="mt-1 px-2 py-0.5 bg-slate-900/90 rounded border border-slate-800 text-[11px] text-slate-400 font-mono text-center shadow">
                  {isOutlier ? (
                    <span className="text-rose-400 font-semibold">Rejected Outlier</span>
                  ) : waterLevel >= 0 ? (
                    <span className="text-sky-400 font-medium">Standing Depth</span>
                  ) : (
                    <span className="text-emerald-400 font-medium">Root-Zone Meniscus</span>
                  )}
                  <span className="text-slate-400 ml-1">({reading.rssiDbm}dBm)</span>
                </div>
              </div>
            </div>
          );
        })}

        {/* 3. Central Main Station (ESP32 Box at Field Edge Bottom-Center) */}
        <div className="relative z-20 mx-auto mt-auto mb-2 w-full max-w-lg bg-slate-900/95 border border-slate-700 p-4 rounded-2xl shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse-glow" />
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                ESP32 Central Gateway & Decision Unit
              </span>
            </div>

            {/* Hardware Contactor Relay Status */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 text-xs">Contactor Relay:</span>
              <div
                className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                  isPumping
                    ? 'bg-sky-500 text-white shadow-md shadow-sky-950'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {isPumping ? 'ENERGIZED' : 'OPEN'}
              </div>
            </div>
          </div>

          {/* OLED Display Simulation */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-emerald-400 shadow-inner">
            <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/80 pb-1 mb-1.5">
              <span>ESP-NOW 2.4GHz Ch {config.sensorNetwork.espNowChannel}</span>
              <span>PDR: {currentRecord.pdrDailyPct}%</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">AWD Field Tubes (S1–S4):</span>
                <span className="text-white text-xs">
                  {currentRecord.sensorReadings.S1.waterLevelCm.toFixed(1)} | {currentRecord.sensorReadings.S2.waterLevelCm.toFixed(1)} | {currentRecord.sensorReadings.S3.waterLevelCm.toFixed(1)} | {currentRecord.sensorReadings.S4.waterLevelCm.toFixed(1)} cm
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Consensus & Filter:</span>
                <span className="text-emerald-400 font-sans font-medium">
                  {config.outlier.method} ({currentRecord.validSensorsCount} / 4 valid)
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-800/60 font-bold">
                <span className="text-slate-300">Decision Outcome:</span>
                <span
                  className={
                    currentRecord.consolidatedLevelCm <= (currentRecord.triggerThresholdCm || -99)
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }
                >
                  {currentRecord.consolidatedLevelCm.toFixed(1)} cm{' '}
                  {currentRecord.consolidatedLevelCm <= (currentRecord.triggerThresholdCm || -99)
                    ? '-> ACTUATE PUMP'
                    : '-> IDLE'}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Manual Override Switches */}
          <div className="flex items-center justify-between pt-3 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <Power className="w-3.5 h-3.5 text-emerald-400" />
              Mode: <strong className="text-slate-200">AUTOMATIC (AWD Rule)</strong>
            </span>
            <span className="text-slate-400">Anti-Cycling: {config.safety.antiCyclingMin}m lock</span>
          </div>
        </div>
      </div>
      )}

      {/* Sensor Detail Inspection Modal (When clicking a sensor node) */}
      {selectedSensorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-white">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: sensorColors[selectedSensorModal] }} />
                <span>
                  Sub-Station {selectedSensorModal}: Perforated AWD Tube Diagnostic
                </span>
              </div>
              <button aria-label="Close"
                onClick={() => setSelectedSensorModal(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-2.5 bg-emerald-950/40 border border-emerald-800/60 rounded-xl text-xs text-emerald-200">
              <strong>IRRI / BRRI Safe AWD-15 Standard Tube:</strong> 10 cm dia perforated PVC pipe sunk 20 cm into root-zone. Top-mounted ultrasonic transducer inside enclosed tube cap directly measures perched water table meniscus down to −20 cm without foliage interference or wave ripple.
            </div>

            <div className="text-xs space-y-3">
              <div className="grid grid-cols-2 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
                <div>
                  <span className="text-slate-400 block">
                    Water Level:
                  </span>
                  <span className={`font-bold text-sm ${currentRecord.sensorReadings[selectedSensorModal].waterLevelCm >= 0 ? 'text-sky-300' : 'text-emerald-400'}`}>
                    {currentRecord.sensorReadings[selectedSensorModal].waterLevelCm.toFixed(1)} cm
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Root-Zone Perched:</span>
                  <span className="text-sky-400 font-bold text-sm">
                    {currentRecord.sensorReadings[selectedSensorModal].perchedWaterLevelCm.toFixed(1)} cm
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Measured Distance:</span>
                  <span className="text-slate-200 font-bold text-sm">
                    {currentRecord.sensorReadings[selectedSensorModal].rawDistanceCm.toFixed(1)} cm
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">RSSI Signal:</span>
                  <span className="text-white">
                    {currentRecord.sensorReadings[selectedSensorModal].rssiDbm} dBm
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Battery Voltage:</span>
                  <span className="text-amber-400">
                    {currentRecord.batteryVoltages[selectedSensorModal]} V (
                    {currentRecord.sensorReadings[selectedSensorModal].batteryPct}%)
                  </span>
                </div>
              </div>

              {/* 9-Pulse Cycle Table */}
              <div>
                <span className="font-semibold text-slate-300 block mb-1">
                  9-Pulse Ultrasonic Burst (60ms interval, Direct Calibrated Linear Distance)
                </span>
                <div className="max-h-40 overflow-y-auto border border-slate-800 rounded-lg">
                  <table className="w-full text-xs font-mono text-slate-300">
                    <thead className="bg-slate-950 text-slate-400 sticky top-0">
                      <tr>
                        <th className="p-1.5 text-left">Pulse</th>
                        <th className="p-1.5 text-center">Measured (cm)</th>
                        <th className="p-1.5 text-center">Calibrated (cm)</th>
                        <th className="p-1.5 text-right">Water Level (cm)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {currentRecord.sensorReadings[selectedSensorModal].pulses.map((p) => (
                        <tr key={p.pulseIndex} className="hover:bg-slate-800/40">
                          <td className="p-1.5 text-slate-400">#{p.pulseIndex}</td>
                          <td className="p-1.5 text-center">{p.rawDistanceCm}</td>
                          <td className="p-1.5 text-center">{p.tempCompensatedDistanceCm}</td>
                          <td
                            className={`p-1.5 text-right font-bold ${
                              p.isValid ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {p.waterLevelCm} {p.isValid ? '' : '(Out of Range)'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  setForcedMalfunctionSensor(
                    forcedMalfunctionSensor === selectedSensorModal ? null : selectedSensorModal
                  );
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                  forcedMalfunctionSensor === selectedSensorModal
                    ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-950 animate-pulse'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-rose-950 hover:text-rose-300 hover:border-rose-700'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                <span>
                  {forcedMalfunctionSensor === selectedSensorModal
                    ? `Clear Fault on ${selectedSensorModal} (Active)`
                    : `Inject Fault into ${selectedSensorModal}`}
                </span>
              </button>
              <button
                onClick={() => setSelectedSensorModal(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold"
              >
                Close Diagnostic
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
