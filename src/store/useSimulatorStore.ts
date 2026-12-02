import { create } from 'zustand';
import {
  SimulatorConfig,
  DailySimulationRecord,
  SimulationSummaryMetrics,
  PumpingEvent,
  OutlierLogEntry,
  GrowthStageThreshold,
  SensorId,
} from '../types';
import { BRRI_DEFAULT_CONFIG } from '../engine/constants';
import { runFullSimulation } from '../engine/simulationEngine';

export type ActiveTab =
  | 'diagram'
  | 'conditions'
  | 'charts'
  | 'power'
  | 'research'
  | 'outliers'
  | 'results'
  | 'tutorial'
  | 'thesis';

interface SimulatorStore {
  config: SimulatorConfig;
  configHistory: SimulatorConfig[];
  historyIndex: number;

  records: DailySimulationRecord[];
  metrics: SimulationSummaryMetrics;
  allOutlierLogs: OutlierLogEntry[];
  awdEvents: PumpingEvent[];
  convEvents: PumpingEvent[];

  currentDat: number;
  isPlaying: boolean;
  playbackSpeed: number; // 1 to 10 days/sec
  forcedMalfunctionSensor: SensorId | null;

  activeTab: ActiveTab;
  compareMode: 'Single Run' | 'Side-by-Side';
  theme: 'dark' | 'light';
  isSidebarOpen: boolean;

  // Modals
  isEquationsModalOpen: boolean;
  isCitationModalOpen: boolean;
  isExportModalOpen: boolean;
  isTutorialModalOpen: boolean;
  isCalendarModalOpen: boolean;

  // Actions
  updateConfig: (updater: (prev: SimulatorConfig) => SimulatorConfig) => void;
  updateThreshold: (index: number, updated: Partial<GrowthStageThreshold>) => void;
  resetToBrriDefaults: () => void;
  setForcedMalfunctionSensor: (sensor: SensorId | null) => void;

  // Playback
  setIsPlaying: (playing: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  setCurrentDat: (dat: number) => void;
  stepDat: (delta: number) => void;
  skipToStage: (stageId: string) => void;
  resetSimulation: () => void;
  randomizeWeather: () => void;

  // Navigation & View
  setActiveTab: (tab: ActiveTab) => void;
  setCompareMode: (mode: 'Single Run' | 'Side-by-Side') => void;
  setTheme: (theme: 'dark' | 'light') => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleModal: (
    modal: 'equations' | 'citation' | 'export' | 'tutorial' | 'calendar',
    isOpen?: boolean
  ) => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;

  // Persistence
  saveConfigToStorage: (name?: string) => void;
  loadConfigFromStorage: (name?: string) => boolean;
  exportConfigJson: () => string;
  importConfigJson: (jsonStr: string) => boolean;
}

const HISTORY_COALESCE_MS = 800;
const MAX_HISTORY = 50;
let lastHistoryPushMs = 0;

// Initial simulation run
const initialSimulation = runFullSimulation({
  config: BRRI_DEFAULT_CONFIG,
  forcedOutlierSensor: null,
});

export const useSimulatorStore = create<SimulatorStore>((set, get) => ({
  config: BRRI_DEFAULT_CONFIG,
  configHistory: [BRRI_DEFAULT_CONFIG],
  historyIndex: 0,

  records: initialSimulation.records,
  metrics: initialSimulation.metrics,
  allOutlierLogs: initialSimulation.allOutlierLogs,
  awdEvents: initialSimulation.awdEvents,
  convEvents: initialSimulation.convEvents,

  currentDat: 45, // start at active tillering for engaging visual demonstration
  isPlaying: false,
  playbackSpeed: 4,
  forcedMalfunctionSensor: null,

  activeTab: 'diagram',
  compareMode: 'Single Run',
  isSidebarOpen: true,
  theme: 'dark',

  isEquationsModalOpen: false,
  isCitationModalOpen: false,
  isExportModalOpen: false,
  isTutorialModalOpen: false,
  isCalendarModalOpen: false,

  updateConfig: (updater) => {
    const prev = get().config;
    const newConfig = updater(prev);
    // Coalesce rapid edits (typing in a field, dragging a slider) into one undo step, and cap
    // the history so it cannot grow without bound.
    const now = Date.now();
    let newHistory = get().configHistory.slice(0, get().historyIndex + 1);
    if (now - lastHistoryPushMs < HISTORY_COALESCE_MS && newHistory.length > 1) {
      newHistory[newHistory.length - 1] = newConfig;
    } else {
      newHistory.push(newConfig);
    }
    lastHistoryPushMs = now;
    if (newHistory.length > MAX_HISTORY) newHistory = newHistory.slice(-MAX_HISTORY);

    const sim = runFullSimulation({
      config: newConfig,
      forcedOutlierSensor: get().forcedMalfunctionSensor,
    });

    set({
      config: newConfig,
      configHistory: newHistory,
      historyIndex: newHistory.length - 1,
      records: sim.records,
      metrics: sim.metrics,
      allOutlierLogs: sim.allOutlierLogs,
      awdEvents: sim.awdEvents,
      convEvents: sim.convEvents,
    });
  },

  updateThreshold: (index, updated) => {
    get().updateConfig((prev) => {
      const newThresholds = [...prev.thresholds];
      newThresholds[index] = { ...newThresholds[index], ...updated };
      return { ...prev, thresholds: newThresholds };
    });
  },

  resetToBrriDefaults: () => {
    const sim = runFullSimulation({
      config: BRRI_DEFAULT_CONFIG,
      forcedOutlierSensor: null,
    });
    set({
      config: BRRI_DEFAULT_CONFIG,
      configHistory: [BRRI_DEFAULT_CONFIG],
      historyIndex: 0,
      records: sim.records,
      metrics: sim.metrics,
      allOutlierLogs: sim.allOutlierLogs,
      awdEvents: sim.awdEvents,
      convEvents: sim.convEvents,
      forcedMalfunctionSensor: null,
      currentDat: 0,
      isPlaying: false,
    });
  },

  setForcedMalfunctionSensor: (sensor) => {
    const sim = runFullSimulation({
      config: get().config,
      forcedOutlierSensor: sensor,
    });
    set({
      forcedMalfunctionSensor: sensor,
      records: sim.records,
      metrics: sim.metrics,
      allOutlierLogs: sim.allOutlierLogs,
      awdEvents: sim.awdEvents,
      convEvents: sim.convEvents,
    });
  },

  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
  setCurrentDat: (dat) => {
    const maxDat = get().config.field.growthDurationDays;
    set({ currentDat: Math.max(0, Math.min(dat, maxDat)) });
  },

  stepDat: (delta) => {
    const { currentDat, config } = get();
    const next = currentDat + delta;
    if (next > config.field.growthDurationDays) {
      set({ currentDat: config.field.growthDurationDays, isPlaying: false });
    } else if (next < 0) {
      set({ currentDat: 0 });
    } else {
      set({ currentDat: next });
    }
  },

  skipToStage: (stageId) => {
    const stage = get().config.thresholds.find((t) => t.id === stageId);
    if (stage) {
      set({ currentDat: stage.datStart, isPlaying: false });
    }
  },

  resetSimulation: () => {
    set({ currentDat: 0, isPlaying: false });
  },

  randomizeWeather: () => {
    // Pick an authentic historical Boro planting date from Mymensingh (2023 or 2024)
    const authenticBoroDates = [
      '2024-01-05',
      '2024-01-10',
      '2024-01-15',
      '2024-01-20',
      '2024-01-25',
      '2023-01-05',
      '2023-01-10',
      '2023-01-15',
      '2023-01-20',
      '2023-01-25',
    ];
    const currentDate = get().config.field.transplantingDate;
    const candidates = authenticBoroDates.filter((d) => d !== currentDate);
    const nextDate = candidates[Math.floor(Math.random() * candidates.length)] || '2023-01-15';

    get().updateConfig((prev) => ({
      ...prev,
      field: {
        ...prev.field,
        transplantingDate: nextDate,
      },
    }));
  },

  setActiveTab: (tab) => {
    // When switching to thesis, auto-collapse sidebar if on typical laptop width for spacious reading
    if (tab === 'thesis' && window.innerWidth < 1440) {
      set({ activeTab: tab, isSidebarOpen: false });
    } else {
      set({ activeTab: tab });
    }
  },
  setCompareMode: (mode) => set({ compareMode: mode }),
  setTheme: (theme) => set({ theme }),
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),

  toggleModal: (modal, isOpen) => {
    const stateKey =
      modal === 'equations'
        ? 'isEquationsModalOpen'
        : modal === 'citation'
        ? 'isCitationModalOpen'
        : modal === 'export'
        ? 'isExportModalOpen'
        : modal === 'tutorial'
        ? 'isTutorialModalOpen'
        : 'isCalendarModalOpen';

    set((state) => ({
      [stateKey]: isOpen !== undefined ? isOpen : !state[stateKey],
    }));
  },

  undo: () => {
    const { configHistory, historyIndex, forcedMalfunctionSensor } = get();
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const targetConfig = configHistory[newIndex];
      const sim = runFullSimulation({
        config: targetConfig,
        forcedOutlierSensor: forcedMalfunctionSensor,
      });
      set({
        config: targetConfig,
        historyIndex: newIndex,
        records: sim.records,
        metrics: sim.metrics,
        allOutlierLogs: sim.allOutlierLogs,
        awdEvents: sim.awdEvents,
        convEvents: sim.convEvents,
      });
    }
  },

  redo: () => {
    const { configHistory, historyIndex, forcedMalfunctionSensor } = get();
    if (historyIndex < configHistory.length - 1) {
      const newIndex = historyIndex + 1;
      const targetConfig = configHistory[newIndex];
      const sim = runFullSimulation({
        config: targetConfig,
        forcedOutlierSensor: forcedMalfunctionSensor,
      });
      set({
        config: targetConfig,
        historyIndex: newIndex,
        records: sim.records,
        metrics: sim.metrics,
        allOutlierLogs: sim.allOutlierLogs,
        awdEvents: sim.awdEvents,
        convEvents: sim.convEvents,
      });
    }
  },

  saveConfigToStorage: (name = 'BRRI_AWD_UserConfig') => {
    try {
      localStorage.setItem(name, JSON.stringify(get().config));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }
  },

  loadConfigFromStorage: (name = 'BRRI_AWD_UserConfig') => {
    try {
      const item = localStorage.getItem(name);
      if (item) {
        const loadedConfig = JSON.parse(item) as SimulatorConfig;
        const sim = runFullSimulation({
          config: loadedConfig,
          forcedOutlierSensor: get().forcedMalfunctionSensor,
        });
        set({
          config: loadedConfig,
          records: sim.records,
          metrics: sim.metrics,
          allOutlierLogs: sim.allOutlierLogs,
          awdEvents: sim.awdEvents,
          convEvents: sim.convEvents,
        });
        return true;
      }
    } catch (e) {
      console.error('Failed to load from localStorage', e);
    }
    return false;
  },

  exportConfigJson: () => {
    return JSON.stringify(get().config, null, 2);
  },

  importConfigJson: (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr) as SimulatorConfig;
      if (parsed.pump && parsed.sensorNetwork && parsed.outlier && parsed.field) {
        const sim = runFullSimulation({
          config: parsed,
          forcedOutlierSensor: get().forcedMalfunctionSensor,
        });
        set({
          config: parsed,
          records: sim.records,
          metrics: sim.metrics,
          allOutlierLogs: sim.allOutlierLogs,
          awdEvents: sim.awdEvents,
          convEvents: sim.convEvents,
        });
        return true;
      }
    } catch (e) {
      console.error('Invalid config JSON', e);
    }
    return false;
  },
}));
