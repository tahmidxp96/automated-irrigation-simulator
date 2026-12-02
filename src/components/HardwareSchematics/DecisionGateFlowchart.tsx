import React from 'react';
import { GitCommit, CheckCircle2, AlertTriangle, ShieldCheck, Play } from 'lucide-react';

export const DecisionGateFlowchart: React.FC = () => {
  return (
    <div className="bg-white border border-neutral-300 rounded-2xl p-4 sm:p-6 text-neutral-900 space-y-4 shadow-md">
      {/* Title & Metadata Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-neutral-100 border border-neutral-300 text-neutral-800 font-mono text-[11px] rounded font-bold">
              FIG. 4 / FSM
            </span>
            <h3 className="text-sm sm:text-base font-bold text-black tracking-tight font-serif">
              Closed-Loop Decision Gates &amp; Finite State Machine Flowchart
            </h3>
          </div>
          <p className="text-xs text-neutral-600 mt-0.5">
            States S₀–S₅, Decision Gates 1–4, Anti-Cycling Lockout, and Motor Protection Limits
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-2 py-1 bg-neutral-100 border border-neutral-200 rounded text-neutral-800">
            States: S₀ to S₅
          </span>
          <span className="px-2 py-1 bg-emerald-50 border border-emerald-200 rounded text-emerald-800 font-semibold">
            Gates: 1 to 4
          </span>
        </div>
      </div>

      {/* Vector Circuit Schematic Canvas */}
      <div className="w-full overflow-x-auto bg-white rounded-xl border border-neutral-200 p-2 sm:p-4 text-center">
        <img
          src={`${import.meta.env.BASE_URL}figures/fig_decision_flowchart.svg`}
          alt="Fig. 4: Closed-Loop Decision Flowchart"
          className="w-full h-auto max-h-[500px] object-contain mx-auto"
        />
      </div>

      {/* Decision Gate Invariants */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Gate 1: Sensor Quorum</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            Requires at least two healthy sub-stations (|S_valid| ≥ 2). If fewer report, assertions raise an alarm and inhibit pump actuation.
          </p>
        </div>

        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-orange-600" />
            <span>Gate 2: Pre-Harvest Drain</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            When DAT ≥ 141, the system locks out the pump contactor completely, allowing the field to drain for harvest trafficability and grain drying.
          </p>
        </div>

        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <GitCommit className="w-3.5 h-3.5 text-blue-600" />
            <span>Gate 3: Phenological Trigger</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            Evaluates WL_consensus against stage-specific rules: Safe AWD-15 (-15 cm) during tillering &amp; grain filling; ponding (+2 cm) during flowering.
          </p>
        </div>

        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Gate 4: Thermal Dwell</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            Enforces a mandatory 60-minute anti-cycling dwell timer and a 45-minute maximum continuous run limit to protect motor windings.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DecisionGateFlowchart;
