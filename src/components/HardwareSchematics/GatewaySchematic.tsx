import React from 'react';
import { Zap, ShieldCheck, Cpu, Clock, Activity } from 'lucide-react';

export const GatewaySchematic: React.FC = () => {
  return (
    <div className="bg-white border border-neutral-300 rounded-2xl p-4 sm:p-6 text-neutral-900 space-y-4 shadow-md">
      {/* Title & Metadata Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-neutral-100 border border-neutral-300 text-neutral-800 font-mono text-[11px] rounded font-bold">
              FIG. 2 / SCHEMATIC
            </span>
            <h3 className="text-sm sm:text-base font-bold text-black tracking-tight font-serif">
              Central Actuation Gateway &amp; 3-Phase Contactor Driver
            </h3>
          </div>
          <p className="text-xs text-neutral-600 mt-0.5">
            5,000 V_rms Galvanic Isolation Barrier, LC1D18 Magnetic Contactor, RC Snubber, and Battery-Backed SNTP Sync
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-2 py-1 bg-neutral-100 border border-neutral-200 rounded text-neutral-800">
            V_mains: 415V 3Φ AC
          </span>
          <span className="px-2 py-1 bg-red-50 border border-red-200 rounded text-red-800 font-semibold">
            Isolation: 5 kV_rms
          </span>
        </div>
      </div>

      {/* Vector Circuit Schematic Canvas */}
      <div className="w-full overflow-x-auto bg-white rounded-xl border border-neutral-200 p-2 sm:p-4 text-center">
        <img
          src={`${import.meta.env.BASE_URL}figures/fig_gateway_schematic.svg`}
          alt="Fig. 2: Gateway Hardware Architecture"
          className="w-full h-auto max-h-[500px] object-contain mx-auto"
        />
      </div>

      {/* Legend & Technical Notes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-red-600" />
            <span>Galvanic Isolation &amp; Snubber</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            Everlight PC817 establishes 5,000 V_rms dielectric isolation. A 100 Ω (2W) / 0.1 µF (630V) bidirectional RC snubber shunts the 230V contactor coil, damping inductive back-EMF spikes.
          </p>
        </div>

        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-sky-600" />
            <span>Battery Backup &amp; SNTP Sync</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            Uninterruptible battery-backed VDD rail prevents grid outage memory wipes, while internet SNTP synchronization disciplines the ESP32 hardware RTC daily with sub-millisecond precision.
          </p>
        </div>

        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            <span>Closed-Loop Sag Compensation</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            State S₅ post-irrigation audit monitors water table refill after hydraulic dwell. If rural line voltage sag (415V to 340V) depresses pump output, adaptive discharge tracking triggers a corrective top-up pulse.
          </p>
        </div>
      </div>
    </div>
  );
};

export default GatewaySchematic;
