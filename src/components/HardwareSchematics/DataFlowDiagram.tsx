import React from 'react';
import { GitBranch, Database, Cpu, Radio, ShieldAlert } from 'lucide-react';

export const DataFlowDiagram: React.FC = () => {
  return (
    <div className="bg-white border border-neutral-300 rounded-2xl p-4 sm:p-6 text-neutral-900 space-y-4 shadow-md">
      {/* Title & Metadata Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-neutral-100 border border-neutral-300 text-neutral-800 font-mono text-[11px] rounded font-bold">
              FIG. 3 / DFD
            </span>
            <h3 className="text-sm sm:text-base font-bold text-black tracking-tight font-serif">
              Hierarchical Telemetry &amp; Control Data Flow Diagram (DFD Level-0 &amp; Level-1)
            </h3>
          </div>
          <p className="text-xs text-neutral-600 mt-0.5">
            Processes 1.0–5.0, Data Stores D1–D3, Closed-Loop Infiltration Feedback, and Contactor Trigger
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-2 py-1 bg-neutral-100 border border-neutral-200 rounded text-neutral-800">
            Pipeline: 5 Processes
          </span>
          <span className="px-2 py-1 bg-blue-50 border border-blue-200 rounded text-blue-800 font-semibold">
            Stores: D1–D3
          </span>
        </div>
      </div>

      {/* Vector Circuit Schematic Canvas */}
      <div className="w-full overflow-x-auto bg-white rounded-xl border border-neutral-200 p-2 sm:p-4 text-center">
        <img
          src={`${import.meta.env.BASE_URL}figures/fig_data_flow_diagram.svg`}
          alt="Fig. 3: Hierarchical Data Flow Diagram"
          className="w-full h-auto max-h-[500px] object-contain mx-auto"
        />
      </div>

      {/* Process Documentation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-blue-600" />
            <span>Process 1.0–2.0: Telemetry</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            In-situ acoustic pulse-burst median filtering (N=9) followed by connectionless 2.4 GHz ESP-NOW telemetry framing with CRC32 packet error detection.
          </p>
        </div>

        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-indigo-600" />
            <span>Process 3.0: Consensus Filter</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            Modified Z-score filter based on spatial Median Absolute Deviation (MAD), isolating anomalous readings and computing robust field consensus.
          </p>
        </div>

        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-emerald-600" />
            <span>Process 4.0–5.0: Gating</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            Matches consensus level against stage rules (Data Store D1) and verifies anti-cycling dwell timer (D3) before triggering the 3.7 kW pump contactor.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DataFlowDiagram;
