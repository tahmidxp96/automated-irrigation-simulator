import React from 'react';
import { Sun, Battery, Cpu, Radio, ShieldCheck, Zap } from 'lucide-react';

export const SubstationSchematic: React.FC = () => {
  return (
    <div className="bg-white border border-neutral-300 rounded-2xl p-4 sm:p-6 text-neutral-900 space-y-4 shadow-md">
      {/* Title & Metadata Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-neutral-100 border border-neutral-300 text-neutral-800 font-mono text-[11px] rounded font-bold">
              FIG. 1 / SCHEMATIC
            </span>
            <h3 className="text-sm sm:text-base font-bold text-black tracking-tight font-serif">
              Autonomous AWD Sub-Station Architecture (Nodes S₁–S₄)
            </h3>
          </div>
          <p className="text-xs text-neutral-600 mt-0.5">
            Ultrasonic Waveguide Transducer, MPPT Solar Harvesting, Battery BMS, and ESP32-S3 Microcontroller
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-2 py-1 bg-neutral-100 border border-neutral-200 rounded text-neutral-800">
            V_sys: 3.3V DC
          </span>
          <span className="px-2 py-1 bg-emerald-50 border border-emerald-200 rounded text-emerald-800 font-semibold">
            I_sleep: 55 µA
          </span>
        </div>
      </div>

      {/* Vector Circuit Schematic Canvas */}
      <div className="w-full overflow-x-auto bg-white rounded-xl border border-neutral-200 p-2 sm:p-4 text-center">
        <img
          src={`${import.meta.env.BASE_URL}figures/fig_substation_schematic.svg`}
          alt="Fig. 1: Sub-Station Hardware Architecture"
          className="w-full h-auto max-h-[500px] object-contain mx-auto"
        />
      </div>

      {/* Legend & Key Technical Notes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 text-sky-600" />
            <span>Solar Harvesting &amp; Winter Fog Resiliency</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            2.5W monocrystalline PV panel with CN3791 MPPT controller and Panasonic 3,000mAh 18650 cell. In January advection fog (diffuse irradiance &lt;15 W/m²), it harvests 19.2 mAh/day (4.5× daily need) with 558 days of complete dark reserve.
          </p>
        </div>

        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-indigo-600" />
            <span>Ultra-Low-Power Edge Node &amp; Range-Gate</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            ESP32-S3 Xtensa dual-core running 600s deep-sleep cycles (55 µA via AP2112K-3.3V). Firmware enforces a strict range-gate window (15.0–55.0 cm) to immediately reject near-field reflections caused by internal tube condensation.
          </p>
        </div>

        <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-emerald-600" />
            <span>Waveguide Head &amp; Bentonite Collar</span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            HC-SR04 ultrasonic sensor with hydrophobic membrane inside a 100mm uPVC tube. A 3:1 sodium bentonite collar seal (ASTM D5890 swell &gt;1200%, &gt;45 kPa pressure) completely eliminates annular soil crack bypass leakage.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SubstationSchematic;
