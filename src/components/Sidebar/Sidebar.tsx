import React, { useState } from 'react';
import {
  Settings,
  Zap,
  Radio,
  Filter,
  Layers,
  Calendar,
  BatteryCharging,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Save,
  FolderOpen,
  FileJson,
  Upload,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { SensorModel, OutlierMethod, SensorPlacement, IrrigationMethod } from '../../types';

export const Sidebar: React.FC = () => {
  const { config, updateConfig, updateThreshold, resetToBrriDefaults, saveConfigToStorage, loadConfigFromStorage, exportConfigJson, importConfigJson, toggleModal } = useSimulatorStore(
    useShallow((s) => ({ config: s.config, updateConfig: s.updateConfig, updateThreshold: s.updateThreshold, resetToBrriDefaults: s.resetToBrriDefaults, saveConfigToStorage: s.saveConfigToStorage, loadConfigFromStorage: s.loadConfigFromStorage, exportConfigJson: s.exportConfigJson, importConfigJson: s.importConfigJson, toggleModal: s.toggleModal }))
  );

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    pump: true,
    sensorNetwork: true,
    outlier: true,
    field: true,
    thresholds: true,
    power: false,
    safety: false,
    configProfiles: false,
  });

  const [profileName, setProfileName] = useState('Gazipur 4-Sensor Trial 2026');
  const [profileStatus, setProfileStatus] = useState<string | null>(null);

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveProfile = () => {
    saveConfigToStorage(profileName);
    setProfileStatus(`Saved "${profileName}"!`);
    setTimeout(() => setProfileStatus(null), 3000);
  };

  const handleLoadProfile = () => {
    const success = loadConfigFromStorage(profileName);
    if (success) {
      setProfileStatus(`Loaded "${profileName}"!`);
    } else {
      setProfileStatus(`No saved profile found for "${profileName}"`);
    }
    setTimeout(() => setProfileStatus(null), 3000);
  };

  const handleDownloadJson = () => {
    const jsonStr = exportConfigJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AWD_Config_${profileName.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const ok = importConfigJson(content);
        if (ok) {
          setProfileStatus('Imported config JSON successfully!');
        } else {
          setProfileStatus('Failed: Invalid configuration JSON.');
        }
        setTimeout(() => setProfileStatus(null), 3000);
      }
    };
    reader.readAsText(file);
  };

  return (
    <aside className="w-full lg:w-80 bg-slate-900 border-r border-slate-800 flex flex-col h-full overflow-hidden select-none">
      {/* Sidebar Header */}
      <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            System Parameters
          </span>
        </div>
        <button
          onClick={resetToBrriDefaults}
          className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
        >
          Reset Defaults
        </button>
      </div>

      {/* Accordion Container */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-800 text-xs text-slate-300">
        {/* 1. Pump & Power */}
        <div>
          <button
            onClick={() => toggleSection('pump')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-800/60 font-semibold text-slate-200"
          >
            <div className="flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Pump & Hydraulics</span>
            </div>
            {openSections.pump ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {openSections.pump && (
            <div className="p-3.5 bg-slate-950/40 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400 flex items-center gap-1">
                    Pump HP
                    <span title="Motor power rating (1 to 10 HP)"><HelpCircle className="w-3 h-3 text-slate-400" /></span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    value={config.pump.hp}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        pump: { ...p.pump, hp: parseFloat(e.target.value) || 3.0 },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Pump Eff (%)</label>
                  <input
                    type="number"
                    min="30"
                    max="100"
                    value={config.pump.pumpEfficiency}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        pump: { ...p.pump, pumpEfficiency: parseInt(e.target.value) || 65 },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400">Motor Eff (%)</label>
                  <input
                    type="number"
                    min="50"
                    max="100"
                    value={config.pump.motorEfficiency}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        pump: { ...p.pump, motorEfficiency: parseInt(e.target.value) || 85 },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Cost (BDT/kWh)</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    step="0.5"
                    value={config.pump.electricityCost}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        pump: { ...p.pump, electricityCost: parseFloat(e.target.value) || 8.5 },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400">Flow (m³/h)</label>
                  <input
                    type="number"
                    min="10"
                    max="100"
                    value={config.pump.flowRate}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        pump: { ...p.pump, flowRate: parseFloat(e.target.value) || 30 },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Total Head (m)</label>
                  <input
                    type="number"
                    min="5"
                    max="50"
                    value={config.pump.totalHead}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        pump: { ...p.pump, totalHead: parseFloat(e.target.value) || 12 },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2. Sensor Network (Fixed Architecture: 4 Nodes) */}
        <div>
          <button
            onClick={() => toggleSection('sensorNetwork')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-800/60 font-semibold text-slate-200"
          >
            <div className="flex items-center gap-2">
              <Radio className="w-3.5 h-3.5 text-sky-400" />
              <span>Sensor Network (4 Nodes)</span>
            </div>
            {openSections.sensorNetwork ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {openSections.sensorNetwork && (
            <div className="p-3.5 bg-slate-950/40 space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Sensor Model</label>
                <select
                  value={config.sensorNetwork.sensorModel}
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      sensorNetwork: {
                        ...p.sensorNetwork,
                        sensorModel: e.target.value as SensorModel,
                      },
                    }))
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-xs"
                >
                  <option value="JSN-SR04T">JSN-SR04T (Waterproof Ultrasonic)</option>
                  <option value="HC-SR04">HC-SR04 (Standard Ultrasonic)</option>
                  <option value="MaxBotix MB7389">MaxBotix MB7389 (Industrial IP67)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400">Interval (min)</label>
                  <input
                    type="number"
                    min="5"
                    max="120"
                    value={config.sensorNetwork.transmissionIntervalMin}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        sensorNetwork: {
                          ...p.sensorNetwork,
                          transmissionIntervalMin: parseInt(e.target.value) || 30,
                        },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">ESP-NOW Ch (1-14)</label>
                  <input
                    type="number"
                    min="1"
                    max="14"
                    value={config.sensorNetwork.espNowChannel}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        sensorNetwork: {
                          ...p.sensorNetwork,
                          espNowChannel: parseInt(e.target.value) || 1,
                        },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400">Target PDR (%)</label>
                  <input
                    type="number"
                    min="50"
                    max="100"
                    value={config.sensorNetwork.targetPdr}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        sensorNetwork: {
                          ...p.sensorNetwork,
                          targetPdr: parseInt(e.target.value) || 95,
                        },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Antenna H (m)</label>
                  <input
                    type="number"
                    min="0.5"
                    max="3.0"
                    step="0.1"
                    value={config.sensorNetwork.antennaHeight}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        sensorNetwork: {
                          ...p.sensorNetwork,
                          antennaHeight: parseFloat(e.target.value) || 1.5,
                        },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3. Outlier Rejection Settings */}
        <div>
          <button
            onClick={() => toggleSection('outlier')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-800/60 font-semibold text-slate-200"
          >
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-purple-400" />
              <span>Outlier Rejection Logic</span>
            </div>
            {openSections.outlier ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {openSections.outlier && (
            <div className="p-3.5 bg-slate-950/40 space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Method</label>
                <select
                  value={config.outlier.method}
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      outlier: {
                        ...p.outlier,
                        method: e.target.value as OutlierMethod,
                      },
                    }))
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-xs font-medium"
                >
                  <option value="Median Filter">Median Filter (Middle 2 Average)</option>
                  <option value="Mean ± 2σ">Mean ± 2σ (Standard Deviation)</option>
                  <option value="IQR">IQR (Interquartile Range Boxplot)</option>
                  <option value="Z-Score">Z-Score (Robust Modified Z)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400">Pulses/Cycle</label>
                  <input
                    type="number"
                    min="5"
                    max="15"
                    value={config.outlier.samplesPerCycle}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        outlier: {
                          ...p.outlier,
                          samplesPerCycle: parseInt(e.target.value) || 9,
                        },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Outlier Thresh %</label>
                  <input
                    type="number"
                    min="10"
                    max="50"
                    value={config.outlier.outlierThresholdPct}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        outlier: {
                          ...p.outlier,
                          outlierThresholdPct: parseInt(e.target.value) || 30,
                        },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400">Min Valid Sensors</label>
                  <input
                    type="number"
                    min="1"
                    max="4"
                    value={config.outlier.minValidSensors}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        outlier: {
                          ...p.outlier,
                          minValidSensors: parseInt(e.target.value) || 3,
                        },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
                <div className="flex items-center pt-4">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.outlier.excludeSensorOnFault}
                      onChange={(e) =>
                        updateConfig((p) => ({
                          ...p,
                          outlier: {
                            ...p.outlier,
                            excludeSensorOnFault: e.target.checked,
                          },
                        }))
                      }
                      className="rounded bg-slate-800 border-slate-700 text-emerald-500 focus:ring-0"
                    />
                    <span className="text-xs text-slate-300">Auto-exclude {'>'}50% fault</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Field & Crop */}
        <div>
          <button
            onClick={() => toggleSection('field')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-800/60 font-semibold text-slate-200"
          >
            <div className="flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-emerald-400" />
              <span>Field & BRRI dhan29</span>
            </div>
            {openSections.field ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {openSections.field && (
            <div className="p-3.5 bg-slate-950/40 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400">Plot Area (m²)</label>
                  <input
                    type="number"
                    min="100"
                    max="10000"
                    step="50"
                    value={config.field.plotAreaM2}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        field: { ...p.field, plotAreaM2: parseFloat(e.target.value) || 500 },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Duration (Days)</label>
                  <input
                    type="number"
                    min="150"
                    max="165"
                    value={config.field.growthDurationDays}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        field: {
                          ...p.field,
                          growthDurationDays: parseInt(e.target.value) || 157,
                        },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
              </div>

              {/* Shared percolation baseline and DAD backup trigger (both plots use the same soil model) */}
              <div className="space-y-1">
                <label htmlFor="percolation-slider" className="text-xs text-slate-400 flex justify-between">
                  <span>Ponded percolation + seepage</span>
                  <span className="font-mono text-slate-200">{(config.field.percolationMmDay ?? 1.6).toFixed(1)} mm/day</span>
                </label>
                <input
                  id="percolation-slider"
                  type="range"
                  min="0.8"
                  max="6"
                  step="0.2"
                  value={config.field.percolationMmDay ?? 1.6}
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      field: { ...p.field, percolationMmDay: parseFloat(e.target.value) },
                    }))
                  }
                  className="w-full accent-emerald-500"
                />
                <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                  <span>0.8</span>
                  <span>Applies to AWD and conventional plots</span>
                  <span>6.0</span>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={config.safety.dadTriggerEnabled ?? true}
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      safety: { ...p.safety, dadTriggerEnabled: e.target.checked },
                    }))
                  }
                  className="accent-emerald-500"
                />
                <span>DAD backup trigger (3-DAD tillering, 2-DAD grain filling)</span>
              </label>

              {/* Authentic Mymensingh Boro Transplanting Date Picker */}
              <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Transplanting Date</span>
                  </label>
                  <button
                    onClick={() => toggleModal('calendar', true)}
                    className="text-[11px] text-sky-400 hover:text-sky-300 font-medium underline"
                  >
                    Climatology Details
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    min="2023-01-01"
                    max="2024-02-15"
                    value={config.field.transplantingDate}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        field: { ...p.field, transplantingDate: e.target.value },
                      }))
                    }
                    className="flex-1 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono text-xs focus:border-emerald-500 focus:outline-none"
                  />
                  <div className="flex items-center gap-1">
                    {(['2024', '2023'] as const).map((yr) => (
                      <button
                        key={yr}
                        onClick={() => {
                          const parts = config.field.transplantingDate.split('-');
                          const newDate = `${yr}-${parts[1] || '01'}-${parts[2] || '15'}`;
                          updateConfig((p) => ({
                            ...p,
                            field: { ...p.field, transplantingDate: newDate },
                          }));
                        }}
                        className={`px-1.5 py-1 rounded text-[11px] font-mono border ${
                          config.field.transplantingDate.startsWith(yr)
                            ? 'bg-emerald-600 text-white border-emerald-500 font-bold'
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 leading-tight flex items-center justify-between pt-0.5 border-t border-slate-800">
                  <span className="text-slate-400">Mymensingh (ERA5)</span>
                  <span className="text-emerald-400 font-mono font-medium">ERA5 reanalysis weather</span>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Sensor Placement</label>
                <select
                  value={config.field.sensorPlacement}
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      field: {
                        ...p.field,
                        sensorPlacement: e.target.value as SensorPlacement,
                      },
                    }))
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-xs"
                >
                  <option value="Corner Quadrants">Corner Quadrants (4 corners)</option>
                  <option value="Center + 3 Corners">Center + 3 Corners</option>
                  <option value="Along Diagonal">Along Diagonal Transect</option>
                  <option value="Custom">Custom Micro-Topography</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Comparison Mode</label>
                <div className="grid grid-cols-3 gap-1">
                  {(['AWD', 'Conventional', 'Compare Both'] as IrrigationMethod[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() =>
                        updateConfig((p) => ({
                          ...p,
                          field: { ...p.field, irrigationMethod: mode },
                        }))
                      }
                      className={`py-1 text-[11px] rounded border ${
                        config.field.irrigationMethod === mode
                          ? 'bg-emerald-600 text-white border-emerald-500 font-semibold'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {mode === 'Compare Both' ? 'Both' : mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 5. AWD 6-Stage Thresholds Table (Editable) */}
        <div>
          <button
            onClick={() => toggleSection('thresholds')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-800/60 font-semibold text-slate-200"
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-teal-400" />
              <span>AWD Thresholds & BRRI Need</span>
            </div>
            {openSections.thresholds ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {openSections.thresholds && (
            <div className="p-2.5 bg-slate-950/40 space-y-2 overflow-x-auto">
              <table className="w-full text-[11px] text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-1 text-left">Stage</th>
                    <th className="py-1 text-center">DAT</th>
                    <th className="py-1 text-center">BRRI Need</th>
                    <th className="py-1 text-center">Trigger (cm)</th>
                    <th className="py-1 text-right">Target (cm)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {config.thresholds.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="py-1 font-sans text-slate-200 whitespace-nowrap" title={row.stageDescription}>
                        {row.stageName}
                      </td>
                      <td className="py-1 text-center text-slate-400">
                        {row.datStart}-{row.datEnd}
                      </td>
                      <td className="py-1 text-center text-sky-400" title={`Daily: ${row.dailyWaterRequirementMm} mm/d | Stage Total: ${row.stageWaterRequirementMm} mm`}>
                        {row.stageWaterRequirementMm} mm
                      </td>
                      <td className="py-1 text-center">
                        {row.triggerCm !== null ? (
                          <input
                            type="number"
                            step="0.5"
                            value={row.triggerCm}
                            onChange={(e) =>
                              updateThreshold(idx, {
                                triggerCm: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="w-11 bg-slate-800 border border-slate-700 rounded px-1 py-0.5 text-center text-emerald-400 font-bold"
                          />
                        ) : (
                          <span className="text-slate-400">N/A</span>
                        )}
                      </td>
                      <td className="py-1 text-right">
                        <input
                          type="number"
                          step="0.5"
                          value={row.targetMaxCm}
                          onChange={(e) =>
                            updateThreshold(idx, {
                              targetMaxCm: parseFloat(e.target.value) || 0,
                              targetMinCm: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-11 bg-slate-800 border border-slate-700 rounded px-1 py-0.5 text-center text-sky-400 font-bold"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="text-[9px] text-slate-400 pt-1 border-t border-slate-800/60 flex justify-between">
                <span>Total BRRI Need: <strong className="text-white">897 mm</strong></span>
                <span className="text-emerald-400">100% Guaranteed</span>
              </div>
            </div>
          )}
        </div>

        {/* 6. Power System (Autonomous Solar Sub-Stations) */}
        <div>
          <button
            onClick={() => toggleSection('power')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-800/60 font-semibold text-slate-200"
          >
            <div className="flex items-center gap-2">
              <BatteryCharging className="w-3.5 h-3.5 text-amber-400" />
              <span>Sub-Station Solar Power</span>
            </div>
            {openSections.power ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {openSections.power && (
            <div className="p-3.5 bg-slate-950/40 space-y-3">
              <div className="p-2.5 bg-emerald-950/30 border border-emerald-800/40 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    100% Solar Autonomous
                  </span>
                  <span className="text-[11px] font-mono text-emerald-300 bg-emerald-900/50 px-1.5 py-0.5 rounded">
                    0.0 kWh Grid
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  All 4 sub-stations are completely off-grid, energized by dedicated solar micro-panels with Li-ion battery buffers. Grid electricity is strictly consumed by the irrigation pump motor.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">PV Panel</span>
                  <strong className="text-white">5.0 W Micro-PV</strong>
                </div>
                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Battery Buffer</span>
                  <strong className="text-white">2600 mAh (18650)</strong>
                </div>
                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Deep Sleep</span>
                  <strong className="text-white">20 μA (ESP-NOW)</strong>
                </div>
                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Float Voltage</span>
                  <strong className="text-emerald-400">3.7 - 4.2 V</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 7. Safety & Failsafes */}
        <div>
          <button
            onClick={() => toggleSection('safety')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-800/60 font-semibold text-slate-200"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />
              <span>Safety & Protection</span>
            </div>
            {openSections.safety ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {openSections.safety && (
            <div className="p-3.5 bg-slate-950/40 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400">Max Runtime (min)</label>
                  <input
                    type="number"
                    min="15"
                    max="120"
                    value={config.safety.maxPumpRuntimeMin}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        safety: {
                          ...p.safety,
                          maxPumpRuntimeMin: parseInt(e.target.value) || 45,
                        },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Anti-Cycling (min)</label>
                  <input
                    type="number"
                    min="30"
                    max="240"
                    value={config.safety.antiCyclingMin}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        safety: {
                          ...p.safety,
                          antiCyclingMin: parseInt(e.target.value) || 120,
                        },
                      }))
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono mt-0.5"
                  />
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.safety.dryRunProtection}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        safety: { ...p.safety, dryRunProtection: e.target.checked },
                      }))
                    }
                    className="rounded bg-slate-800 border-slate-700 text-emerald-500"
                  />
                  <span className="text-xs text-slate-300">Dry-run auto-cutoff</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.safety.overflowPrevention}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        safety: { ...p.safety, overflowPrevention: e.target.checked },
                      }))
                    }
                    className="rounded bg-slate-800 border-slate-700 text-emerald-500"
                  />
                  <span className="text-xs text-slate-300">Overflow bund protection</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* 8. Profile & Configuration Manager */}
        <div>
          <button
            onClick={() => toggleSection('configProfiles')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-800/60 font-semibold text-slate-200"
          >
            <div className="flex items-center gap-2">
              <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>Config Profiles & Storage</span>
            </div>
            {openSections.configProfiles ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {openSections.configProfiles && (
            <div className="p-3.5 bg-slate-950/40 space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Profile Name</label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-xs font-mono"
                />
              </div>

              {profileStatus && (
                <div className="p-2 bg-emerald-950/60 border border-emerald-800/60 rounded text-xs text-emerald-300">
                  {profileStatus}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleSaveProfile}
                  className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-xs flex items-center justify-center gap-1 text-slate-200"
                >
                  <Save className="w-3 h-3 text-emerald-400" />
                  Save Local
                </button>
                <button
                  onClick={handleLoadProfile}
                  className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-xs flex items-center justify-center gap-1 text-slate-200"
                >
                  <FolderOpen className="w-3 h-3 text-sky-400" />
                  Load Local
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={handleDownloadJson}
                  className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-xs flex items-center justify-center gap-1 text-slate-200"
                >
                  <FileJson className="w-3 h-3 text-amber-400" />
                  Export JSON
                </button>
                <label className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-xs flex items-center justify-center gap-1 text-slate-200 cursor-pointer">
                  <Upload className="w-3 h-3 text-purple-400" />
                  Import JSON
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleUploadJson}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
