import React, { useState } from 'react';
import { X, Award, Copy, Check, Code2, Bug } from 'lucide-react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';

export const CitationModal: React.FC = () => {
  const { isCitationModalOpen, toggleModal } = useSimulatorStore(
    useShallow((s) => ({ isCitationModalOpen: s.isCitationModalOpen, toggleModal: s.toggleModal }))
  );
  const [copied, setCopied] = useState(false);
  const [authorName, setAuthorName] = useState('Khan, M.T.H.');
  const [institution, setInstitution] = useState(
    'Department of Farm Power and Machinery, Bangladesh Agricultural University (BAU), Mymensingh-2202'
  );

  if (!isCitationModalOpen) return null;

  const citationText = `${authorName} (2026). Automated Precision AWD Irrigation Simulator for BRRI dhan29 with 4-Sensor Outlier Rejection (v1.0.0) [Software]. ${institution}. https://github.com/tahmidxp96/automated-irrigation-simulator`;

  const bibtexText = `@software{khan2026awd,
  author = {${authorName}},
  title = {{AWD Irrigation Simulator for BRRI dhan29 with Multi-Sensor Outlier Rejection}},
  version = {1.0.0},
  year = {2026},
  institution = {${institution}},
  url = {https://github.com/tahmidxp96/automated-irrigation-simulator}
}`;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400 border border-amber-500/20">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Project Metadata & Academic Citation</h2>
              <p className="text-xs text-slate-400">Version 1.0.0 • Released September 2026</p>
            </div>
          </div>
          <button aria-label="Close"
            onClick={() => toggleModal('citation', false)}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm text-slate-300">
          {/* Editable author fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-800/40 p-4 rounded-xl border border-slate-700/60">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Lead Author(s)</label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Institution / Affiliation</label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Formatted Citation */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-400">APA / IEEE Citation Format</span>
              <button
                onClick={() => handleCopy(citationText)}
                className="flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-medium"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
            </div>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-serif leading-relaxed text-slate-200 select-all">
              {citationText}
            </div>
          </div>

          {/* BibTeX */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-400">BibTeX Format</span>
              <button
                onClick={() => handleCopy(bibtexText)}
                className="flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-medium"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy BibTeX'}
              </button>
            </div>
            <pre className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono leading-relaxed text-emerald-400 overflow-x-auto select-all">
              {bibtexText}
            </pre>
          </div>

          {/* Documented Authentic Scientific Data Sources */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2.5 text-xs">
            <div className="font-semibold text-emerald-400 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-400" />
              <span>Authentic Agronomic & Climatological Data Sources:</span>
            </div>
            <ul className="space-y-2 text-slate-300">
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                <div>
                  <strong className="text-white">BAU & BINA Experimental Field Research (Khan et al., 2021; ICAMBE 2025):</strong>{' '}
                  <span className="text-slate-400">
                    Foundational physical prototype design, sensor calibration, and lysimeter trials at BINA Mymensingh. Established the automated ultrasonic water level measurement formula and verified 96.4% empirical accuracy compared to physical meter scales. Ref: <em>1st Int. Conf. on Agricultural Machinery and Bioresource Engineering (ICAMBE 2025)</em>, Poster ID 57.
                  </span>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                <div>
                  <strong className="text-white">BRRI Irrigation & Water Management (IWM) Division:</strong>{' '}
                  <span className="text-slate-400">
                    Stage water requirement standards for BRRI dhan29 (897 mm AWD seasonal target vs 1,230 mm continuous flooding). Ref: <em>Modern Rice Cultivation in Bangladesh</em> & Sattar & Biswas (<em>Bangladesh Rice Journal</em>).
                  </span>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-1.5 shrink-0" />
                <div>
                  <strong className="text-white">BARC / BAMIS Agrometeorological Information System:</strong>{' '}
                  <span className="text-slate-400">
                    Phenological growth stage duration and water uptake rates: Establishment (5.0 mm/d), Active Tillering (6.0 mm/d), Panicle Initiation (7.5 mm/d), Flowering (8.5 mm/d), Grain Filling (6.0 mm/d), Ripening (2.5 mm/d).
                  </span>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400 mt-1.5 shrink-0" />
                <div>
                  <strong className="text-white">IRRI Safe-AWD Field Guidelines (Lampayan et al., 2015):</strong>{' '}
                  <span className="text-slate-400">
                    Pani Pipe root-zone threshold of -15 cm during vegetative tillering; critical standing ponding (+3 to +5 cm) strictly maintained during flowering and panicle initiation.
                  </span>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                <div>
                  <strong className="text-white">Open-Meteo ERA5 Mymensingh Reanalysis (2023–2024):</strong>{' '}
                  <span className="text-slate-400">
                    Daily ERA5 reanalysis weather for Mymensingh (24.7471°N, 90.4203°E): solar radiation, daylight hours, sunshine duration, precipitation and temperature, with a derived morning-mist index. Reanalysis is a model product, not station measurements (Hersbach et al., 2020).
                  </span>
                </div>
              </li>
            </ul>
          </div>

          {/* Acknowledgments & License */}
          <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/60 space-y-2 text-xs">
            <div className="font-semibold text-slate-200">Agronomic Protocols & Acknowledgments:</div>
            <p className="text-slate-400 leading-normal">
              Based on the Alternate Wetting and Drying (AWD) field research guidelines developed by the Bangladesh Rice Research Institute (BRRI) and the International Rice Research Institute (IRRI). Specially tailored for Boro season BRRI dhan29 cultivation in heavy clay and clay-loam soils of Bangladesh.
            </p>
            <div className="pt-2 flex items-center justify-between text-slate-400 border-t border-slate-700/50">
              <span>License: <strong className="text-slate-200">MIT Open Source</strong></span>
              <div className="flex items-center gap-3">
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-slate-300 hover:text-white"
                >
                  <Code2 className="w-3.5 h-3.5 text-emerald-400" />
                  GitHub Repository
                </a>
                <a
                  href="https://github.com/issues"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-slate-300 hover:text-white"
                >
                  <Bug className="w-3.5 h-3.5" />
                  Report Issue
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <button
            onClick={() => toggleModal('citation', false)}
            className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-medium rounded-lg transition-colors text-xs"
          >
            Close Citation
          </button>
        </div>
      </div>
    </div>
  );
};
