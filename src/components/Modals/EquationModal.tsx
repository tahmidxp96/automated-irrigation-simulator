import React, { useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { X, BookOpen } from 'lucide-react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';

interface KatexFormulaProps {
  formula: string;
  displayMode?: boolean;
}

export const KatexFormula: React.FC<KatexFormulaProps> = ({ formula, displayMode = true }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      try {
        katex.render(formula, containerRef.current, {
          displayMode,
          throwOnError: false,
        });
      } catch (e) {
        console.error('KaTeX rendering error', e);
      }
    }
  }, [formula, displayMode]);

  return <div ref={containerRef} className={displayMode ? 'my-2 overflow-x-auto py-1' : 'inline-block'} />;
};

export const EquationModal: React.FC = () => {
  const { isEquationsModalOpen, toggleModal } = useSimulatorStore(
    useShallow((s) => ({ isEquationsModalOpen: s.isEquationsModalOpen, toggleModal: s.toggleModal }))
  );

  if (!isEquationsModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400 border border-emerald-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Mathematical & Physical Equation Reference</h2>
              <p className="text-xs text-slate-400">Formal specifications for ultrasonic physics, hydraulics, outlier rejection & agronomics</p>
            </div>
          </div>
          <button aria-label="Close"
            onClick={() => toggleModal('equations', false)}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-slate-300">
          {/* Section 1: Ultrasonic Sensing */}
          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-emerald-400">1. Ultrasonic Stilling Well Geometry & Water Level Formulation</h3>
            <p className="text-slate-400 text-xs">
              The ultrasonic distance sensor directly acquires calibrated linear distance down the perforated uPVC tube, isolated from vegetative canopy echoes:
            </p>
            <KatexFormula formula="L_{\text{water}} = H_{\text{probe}} - d_{\text{sensor}}" />
            <p className="text-slate-400 text-xs">
              where <span className="font-mono text-slate-200">H_probe = 35.0 cm</span> is the fixed transducer mounting elevation above the undisturbed field soil datum, and <span className="font-mono text-slate-200">d_sensor</span> is the direct calibrated distance returned by the transducer.
            </p>
          </div>

          {/* Section 2: Outlier Rejection */}
          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-emerald-400">2. Central Station Outlier Rejection Formulations</h3>
            <p className="text-slate-400 text-xs">
              Four selectable rejection algorithms filter spurious readings (condensation droplets, insect obstruction, multi-path reflections):
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-700/40">
                <span className="font-medium text-slate-200 block mb-1">A. Median Filter (Middle-Two Average)</span>
                <KatexFormula formula="L_{\text{cons}} = \frac{x_{(2)} + x_{(3)}}{2}, \quad x_{(1)} \le x_{(2)} \le x_{(3)} \le x_{(4)}" />
              </div>
              <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-700/40">
                <span className="font-medium text-slate-200 block mb-1">B. Mean ± 2σ Standard Deviation</span>
                <KatexFormula formula="|x_i - \mu| \le 2\sigma, \quad \mu = \frac{1}{N}\sum x_i, \quad \sigma = \sqrt{\frac{1}{N}\sum (x_i - \mu)^2}" />
              </div>
              <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-700/40">
                <span className="font-medium text-slate-200 block mb-1">C. Interquartile Range (IQR Boxplot Fence)</span>
                <KatexFormula formula="x_i \in [Q_1 - 1.5 \times \text{IQR}, \, Q_3 + 1.5 \times \text{IQR}], \quad \text{IQR} = Q_3 - Q_1" />
              </div>
              <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-700/40">
                <span className="font-medium text-slate-200 block mb-1">D. Robust Modified Z-Score</span>
                <KatexFormula formula="M_i = \frac{0.6745 \times |x_i - \tilde{x}|}{\text{MAD}} \le 2.2, \quad \text{MAD} = \text{median}(|x_i - \tilde{x}|)" />
              </div>
            </div>
          </div>

          {/* Section 3: Hydraulics & Pumping */}
          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-emerald-400">3. Hydraulics, Pump Actuation & Energy</h3>
            <div className="space-y-3">
              <div>
                <span className="font-medium text-slate-200 block mb-1">Event Irrigation Volume (m³):</span>
                <KatexFormula formula="V_{\text{event}} = \text{Plot Area} \,(m^2) \times \frac{L_{\text{target}} - L_{\text{initial}}}{100} \,(m)" />
              </div>
              <div>
                <span className="font-medium text-slate-200 block mb-1">Pump Pumping Duration (hours):</span>
                <KatexFormula formula="t_{\text{event}} = \frac{V_{\text{event}}}{Q_{\text{pump}}} \,(\text{hours})" />
              </div>
              <div>
                <span className="font-medium text-slate-200 block mb-1">Electrical Power & Energy Consumption:</span>
                <KatexFormula formula="P_{\text{kW}} = \frac{\text{HP} \times 0.746}{\eta_{\text{motor}}}, \quad E_{\text{kWh}} = P_{\text{kW}} \times t_{\text{event}}, \quad \text{Cost} = E_{\text{kWh}} \times \text{Tariff}_{\text{BDT}}" />
              </div>
            </div>
          </div>

          {/* Section 4: Power System & Battery Life */}
          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-emerald-400">4. Low-Power Wireless Mesh & Battery Life Model</h3>
            <p className="text-slate-400 text-xs">
              ESP32 nodes operate in deep sleep between transmission intervals (T_cycle = 30 min):
            </p>
            <KatexFormula formula="I_{\text{avg}} = \frac{(I_{\text{active}} \times T_{\text{active}}) + (I_{\text{sleep}} \times T_{\text{sleep}})}{T_{\text{cycle}}}" />
            <KatexFormula formula="\text{Battery Life (Days)} = \frac{\text{Capacity}_{\text{mAh}} \times 0.80}{I_{\text{avg}} \times 24}" />
          </div>

          {/* Section 5: Agronomics & Water Productivity */}
          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-emerald-400">5. Agronomic Efficiency & Water Productivity</h3>
            <div className="space-y-3">
              <div>
                <span className="font-medium text-slate-200 block mb-1">Water Savings Ratio (%):</span>
                <KatexFormula formula="\text{WS}\% = \left(\frac{W_{\text{conv}} - W_{\text{auto}}}{W_{\text{conv}}}\right) \times 100\%" />
              </div>
              <div>
                <span className="font-medium text-slate-200 block mb-1">Crop Water Productivity (kg/m³):</span>
                <KatexFormula formula="\text{WP} = \frac{\text{Yield} \,(kg/ha)}{10 \times W_{\text{total}} \,(mm)}, \quad W_{\text{total}} = W_{\text{irrigation}} + \text{Precipitation}" />
              </div>
              <div>
                <span className="font-medium text-slate-200 block mb-1">Pumping Energy Savings & National Scale:</span>
                <KatexFormula formula="\Delta E_{\text{pump}} = P_{\text{pump}} \times (\Delta t_{\text{conv}} - \Delta t_{\text{AWD}}), \quad \text{National Savings} = \frac{4.8 \times 10^6 \text{ ha} \times \Delta W_{\text{m}^3/\text{ha}}}{10^9} \, \text{Billion } m^3" />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <button
            onClick={() => toggleModal('equations', false)}
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-colors text-xs"
          >
            Close Reference
          </button>
        </div>
      </div>
    </div>
  );
};
