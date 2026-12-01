import React, { useState } from 'react';
import { useSimulatorStore, ActiveTab } from './store/useSimulatorStore';
import { Navbar } from './components/Navbar/Navbar';
import { Sidebar } from './components/Sidebar/Sidebar';
import { GrowthWidget } from './components/GrowthWidget/GrowthWidget';
import { SystemDiagram } from './components/SystemDiagram/SystemDiagram';
import { ConsolidatedWaterChart } from './components/Charts/ConsolidatedWaterChart';
import { SensorSmallMultiples } from './components/Charts/SensorSmallMultiples';
import { CumulativeWaterChart } from './components/Charts/CumulativeWaterChart';
import { PumpingGantt } from './components/Charts/PumpingGantt';
import { PowerDashboard } from './components/PowerDashboard/PowerDashboard';
import { ResearchFigures } from './components/ResearchFigures/ResearchFigures';
import { OutlierLog } from './components/OutlierLog/OutlierLog';
import { ResultsDashboard } from './components/ResultsDashboard/ResultsDashboard';
import { CompareView } from './components/CompareView/CompareView';
import { ConditionsView } from './components/ConditionsView/ConditionsView';
import { ThesisView } from './components/ThesisView/ThesisView';

import { EquationModal } from './components/Modals/EquationModal';
import { TutorialModal } from './components/Modals/TutorialModal';
import { CitationModal } from './components/Modals/CitationModal';
import { ExportModal } from './components/Modals/ExportModal';
import { CalendarModal } from './components/Modals/CalendarModal';

import {
  Activity,
  BarChart3,
  BookOpen,
  Columns,
  Cpu,
  FileCheck2,
  Filter,
  Menu,
  Terminal,
  X,
  Zap,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';

export function App() {
  const {
    activeTab,
    setActiveTab,
    compareMode,
    setCompareMode,
    theme,
    isSidebarOpen,
    toggleSidebar,
  } = useSimulatorStore();
  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useState(false);

  const tabs: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'diagram', label: 'Field & System Diagram', icon: Cpu },
    { id: 'conditions', label: 'ESP Conditions & Firmware', icon: Terminal },
    { id: 'charts', label: 'Time-Series Charts', icon: BarChart3 },
    { id: 'power', label: 'Pump Energy & Cost', icon: Zap },
    { id: 'research', label: 'Research Figures (1-9)', icon: FileCheck2 },
    { id: 'outliers', label: 'Outlier Rejection Log', icon: Filter },
    { id: 'results', label: 'Results & Performance Audit', icon: Activity },
    { id: 'thesis', label: 'Research Paper & Thesis', icon: BookOpen },
  ];

  return (
    <div className={`min-h-screen flex flex-col ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'}`}>
      {/* Top Navbar */}
      <div className="no-print">
        <Navbar />
      </div>

      {/* Main Workspace Layout (Sidebar + Center Content) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Mobile Sidebar Overlay Toggle */}
        <div className="lg:hidden fixed bottom-4 right-4 z-40 no-print">
          <button
            onClick={() => setIsSidebarMobileOpen(!isSidebarMobileOpen)}
            className="p-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full shadow-2xl flex items-center justify-center"
            title="Toggle Parameter Controls"
          >
            {isSidebarMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Sidebar (Desktop Collapsible & Mobile Drawer) */}
        <div
          className={`fixed inset-y-0 left-0 z-30 lg:static transition-all duration-300 no-print ${
            isSidebarMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } ${
            isSidebarOpen ? 'lg:block lg:w-80 shrink-0' : 'lg:hidden w-0'
          }`}
        >
          <Sidebar />
        </div>

        {/* Mobile Backdrop */}
        {isSidebarMobileOpen && (
          <div
            onClick={() => setIsSidebarMobileOpen(false)}
            className="fixed inset-0 bg-black/60 z-20 lg:hidden no-print"
          />
        )}

        {/* Center Main Tabbed Workspace */}
        <main
          className={`flex-1 flex flex-col overflow-y-auto bg-slate-950/60 ${
            activeTab === 'thesis' ? 'p-1.5 sm:p-2.5 space-y-2' : 'p-3 sm:p-5 space-y-4'
          }`}
        >
          {/* Top Sub-Bar: Navigation Tabs + Compare Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3 no-print">
            {/* Tab navigation pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto py-1 max-w-full">
              {/* Desktop Sidebar Toggle Pill */}
              <button
                onClick={toggleSidebar}
                className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl text-xs font-semibold cursor-pointer transition-colors shadow-sm shrink-0"
                title={isSidebarOpen ? 'Hide Parameters (Expand Workspace)' : 'Show Parameters'}
              >
                {isSidebarOpen ? (
                  <PanelLeftClose className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <PanelLeft className="w-3.5 h-3.5 text-emerald-400" />
                )}
                <span className="text-[11px] hidden xl:inline">
                  {isSidebarOpen ? 'Hide Controls' : 'Controls'}
                </span>
              </button>
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/60 border border-emerald-500'
                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Split Screen / Single Run Toggle */}
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-mono">
              <button
                onClick={() => setCompareMode('Single Run')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  compareMode === 'Single Run'
                    ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Standard
              </button>
              <button
                onClick={() => setCompareMode('Side-by-Side')}
                className={`px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 ${
                  compareMode === 'Side-by-Side'
                    ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Columns className="w-3 h-3" />
                <span>Side-by-Side</span>
              </button>
            </div>
          </div>

          {/* Persistent Growth Progress & Phenology Bar (hidden in thesis tab to give full focus to manuscript) */}
          {activeTab !== 'thesis' && (
            <div className="no-print">
              <GrowthWidget />
            </div>
          )}

          {/* Conditional Side-by-Side Split View Banner (disabled on thesis and research figures to prevent visual crowding) */}
          {compareMode === 'Side-by-Side' && activeTab !== 'thesis' && activeTab !== 'research' && (
            <div className="mb-2 no-print">
              <CompareView />
            </div>
          )}

          {/* Active Tab Contents */}
          <div className="flex-1 space-y-4">
            {activeTab === 'diagram' && <SystemDiagram />}
            {activeTab === 'conditions' && <ConditionsView />}

            {activeTab === 'charts' && (
              <div className="space-y-4">
                <ConsolidatedWaterChart />
                <SensorSmallMultiples />
                <CumulativeWaterChart />
                <PumpingGantt />
              </div>
            )}

            {activeTab === 'power' && <PowerDashboard />}

            {activeTab === 'research' && <ResearchFigures />}

            {activeTab === 'outliers' && <OutlierLog />}

            {activeTab === 'results' && <ResultsDashboard />}

            {activeTab === 'thesis' && <ThesisView />}
          </div>
        </main>
      </div>

      {/* Global Modals */}
      <div className="no-print">
        <EquationModal />
        <TutorialModal />
        <CitationModal />
        <ExportModal />
        <CalendarModal />
      </div>
    </div>
  );
}

export default App;
