import React, { useState } from 'react';
import { X, Sparkles, CheckCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { OutlierMethod } from '../../types';
import * as ss from '../../engine/stats';

export const TutorialModal: React.FC = () => {
  const { isTutorialModalOpen, toggleModal } = useSimulatorStore(
    useShallow((s) => ({ isTutorialModalOpen: s.isTutorialModalOpen, toggleModal: s.toggleModal }))
  );

  const [selectedMethod, setSelectedMethod] = useState<OutlierMethod>('Median Filter');
  const [s1, setS1] = useState<number>(-13.8);
  const [s2, setS2] = useState<number>(-14.2);
  const [s3, setS3] = useState<number>(-2.4); // typical outlier
  const [s4, setS4] = useState<number>(-13.5);

  if (!isTutorialModalOpen) return null;

  const rawValues = [
    { id: 'S1', val: s1 },
    { id: 'S2', val: s2 },
    { id: 'S3', val: s3 },
    { id: 'S4', val: s4 },
  ];

  // Perform calculation based on method
  let stepExplanations: string[] = [];
  let validSensors: string[] = [];
  let rejectedSensors: { id: string; reason: string }[] = [];
  let consolidatedVal = 0;

  const vals = rawValues.map((r) => r.val);

  switch (selectedMethod) {
    case 'Median Filter': {
      const sorted = [...rawValues].sort((a, b) => a.val - b.val);
      stepExplanations.push(`1. Sort all 4 readings: [${sorted.map((s) => `${s.id}: ${s.val}`).join(', ')}]`);
      stepExplanations.push(`2. Isolate middle two readings: ${sorted[1].id} (${sorted[1].val}) and ${sorted[2].id} (${sorted[2].val})`);
      
      const midAvg = (sorted[1].val + sorted[2].val) / 2;
      const minDev = Math.abs(sorted[0].val - midAvg);
      const maxDev = Math.abs(sorted[3].val - midAvg);

      const validList = [sorted[1], sorted[2]];
      if (minDev > 1.2) {
        rejectedSensors.push({ id: sorted[0].id, reason: `Extreme negative outlier (deviates by ${minDev.toFixed(1)} cm)` });
        stepExplanations.push(`3. Discard minimum extreme: ${sorted[0].id} (${sorted[0].val} cm)`);
      } else {
        validList.push(sorted[0]);
      }

      if (maxDev > 1.2) {
        rejectedSensors.push({ id: sorted[3].id, reason: `Extreme positive outlier (deviates by ${maxDev.toFixed(1)} cm)` });
        stepExplanations.push(`4. Discard maximum extreme: ${sorted[3].id} (${sorted[3].val} cm)`);
      } else {
        validList.push(sorted[3]);
      }

      validSensors = validList.map((v) => v.id);
      consolidatedVal = validList.reduce((acc, c) => acc + c.val, 0) / validList.length;
      stepExplanations.push(`5. Average accepted readings: (${validList.map((v) => v.val).join(' + ')}) / ${validList.length} = ${consolidatedVal.toFixed(2)} cm`);
      break;
    }

    case 'Mean ± 2σ': {
      const mean = ss.mean(vals);
      const std = ss.standardDeviation(vals);
      const thresholdBand = Math.max(2 * std, 3.0);
      stepExplanations.push(`1. Compute sample mean μ = ${mean.toFixed(2)} cm`);
      stepExplanations.push(`2. Compute standard deviation σ = ${std.toFixed(2)} cm`);
      stepExplanations.push(`3. Acceptance threshold band: [${(mean - thresholdBand).toFixed(2)}, ${(mean + thresholdBand).toFixed(2)}] cm`);

      const validList: string[] = [];
      for (const r of rawValues) {
        if (Math.abs(r.val - mean) > thresholdBand) {
          rejectedSensors.push({ id: r.id, reason: `Deviates by ${Math.abs(r.val - mean).toFixed(1)} cm > ±2σ threshold` });
        } else {
          validList.push(r.id);
        }
      }
      validSensors = validList;
      const accepted = rawValues.filter((r) => validList.includes(r.id));
      consolidatedVal = accepted.length > 0 ? ss.mean(accepted.map((a) => a.val)) : mean;
      stepExplanations.push(`4. Retained valid sensors: ${validSensors.join(', ')} -> Final average = ${consolidatedVal.toFixed(2)} cm`);
      break;
    }

    case 'IQR': {
      const sortedVals = [...vals].sort((a, b) => a - b);
      const q1 = ss.quantile(sortedVals, 0.25);
      const q3 = ss.quantile(sortedVals, 0.75);
      const iqr = q3 - q1;
      const lowerBound = q1 - Math.max(1.5 * iqr, 2.5);
      const upperBound = q3 + Math.max(1.5 * iqr, 2.5);

      stepExplanations.push(`1. Sorted: [${sortedVals.join(', ')}]`);
      stepExplanations.push(`2. Q1 (25th percentile) = ${q1.toFixed(2)} cm, Q3 (75th percentile) = ${q3.toFixed(2)} cm, IQR = ${iqr.toFixed(2)} cm`);
      stepExplanations.push(`3. Inner Tukey Fences: Lower = ${lowerBound.toFixed(2)} cm, Upper = ${upperBound.toFixed(2)} cm`);

      const validList: string[] = [];
      for (const r of rawValues) {
        if (r.val < lowerBound || r.val > upperBound) {
          rejectedSensors.push({ id: r.id, reason: `Outside IQR fence [${lowerBound.toFixed(1)}, ${upperBound.toFixed(1)}]` });
        } else {
          validList.push(r.id);
        }
      }
      validSensors = validList;
      const accepted = rawValues.filter((r) => validList.includes(r.id));
      consolidatedVal = accepted.length > 0 ? ss.mean(accepted.map((a) => a.val)) : ss.median(vals);
      stepExplanations.push(`4. Accepted readings within fence: ${validSensors.join(', ')} -> Consolidated = ${consolidatedVal.toFixed(2)} cm`);
      break;
    }

    case 'Z-Score': {
      const med = ss.median(vals);
      const absDevs = vals.map((v) => Math.abs(v - med));
      const mad = ss.median(absDevs);

      stepExplanations.push(`1. Calculate Median = ${med.toFixed(2)} cm`);
      stepExplanations.push(`2. Calculate Median Absolute Deviation (MAD) = ${mad.toFixed(2)} cm`);

      const validList: string[] = [];
      for (const r of rawValues) {
        const modZ = mad > 0.05 ? (0.6745 * Math.abs(r.val - med)) / mad : Math.abs(r.val - med) / 1.5;
        if (modZ > 2.2 && Math.abs(r.val - med) > 2.5) {
          rejectedSensors.push({ id: r.id, reason: `Modified Z-score |z| = ${modZ.toFixed(2)} > 2.2 limit` });
        } else {
          validList.push(r.id);
        }
      }
      validSensors = validList;
      const accepted = rawValues.filter((r) => validList.includes(r.id));
      consolidatedVal = accepted.length > 0 ? ss.mean(accepted.map((a) => a.val)) : med;
      stepExplanations.push(`3. Accepted sensors: ${validSensors.join(', ')} -> Final Robust Level = ${consolidatedVal.toFixed(2)} cm`);
      break;
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400 border border-purple-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Interactive Outlier Rejection Visual Lab</h2>
              <p className="text-xs text-slate-400">Experiment live with raw sensor values to see how each filter works</p>
            </div>
          </div>
          <button aria-label="Close"
            onClick={() => toggleModal('tutorial', false)}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-slate-300">
          {/* Method selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase text-slate-400">Select Filtering Algorithm</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {(['Median Filter', 'Mean ± 2σ', 'IQR', 'Z-Score'] as OutlierMethod[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setSelectedMethod(m)}
                  className={`py-2 px-3 rounded-lg text-xs font-medium border transition-all text-center ${
                    selectedMethod === m
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-950'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Inputs */}
          <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">Adjust Simulated Sensor Readings (Water Level cm)</span>
              <button
                onClick={() => {
                  setS1(-13.8);
                  setS2(-14.2);
                  setS3(-2.4); // anomalous spike
                  setS4(-13.5);
                }}
                className="text-xs text-emerald-400 hover:underline"
              >
                Reset to S3 Anomaly Preset
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-xs text-blue-400 font-medium block mb-1">Sensor S1 (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={s1}
                  onChange={(e) => setS1(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-emerald-400 font-medium block mb-1">Sensor S2 (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={s2}
                  onChange={(e) => setS2(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-amber-400 font-medium block mb-1">Sensor S3 (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={s3}
                  onChange={(e) => setS3(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-rose-400 font-medium block mb-1">Sensor S4 (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={s4}
                  onChange={(e) => setS4(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Execution Steps */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">Step-by-Step Decision Logic</span>
            <div className="space-y-1.5 text-xs font-mono text-slate-300">
              {stepExplanations.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Outcome Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-emerald-950/30 border border-emerald-800/50 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs uppercase tracking-wide">
                <CheckCircle className="w-4 h-4" />
                <span>Accepted Valid Sensors ({validSensors.length})</span>
              </div>
              <p className="text-sm font-bold text-white font-mono">
                {validSensors.length > 0 ? validSensors.join(', ') : 'None'}
              </p>
              <div className="pt-2 border-t border-emerald-900/50">
                <span className="text-xs text-slate-400 block">Consolidated Level:</span>
                <span className="text-xl font-extrabold text-emerald-400 font-mono">
                  {consolidatedVal.toFixed(2)} cm
                </span>
              </div>
            </div>

            <div className="p-4 bg-rose-950/30 border border-rose-800/50 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-rose-400 font-semibold text-xs uppercase tracking-wide">
                <AlertTriangle className="w-4 h-4" />
                <span>Rejected Outliers ({rejectedSensors.length})</span>
              </div>
              {rejectedSensors.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No outliers detected; all 4 sensors within acceptable variance.</p>
              ) : (
                <div className="space-y-1 text-xs">
                  {rejectedSensors.map((r, idx) => (
                    <div key={idx} className="bg-rose-900/40 p-2 rounded border border-rose-800/50">
                      <span className="font-bold text-rose-300 font-mono">{r.id}:</span>{' '}
                      <span className="text-slate-300">{r.reason}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <button
            onClick={() => toggleModal('tutorial', false)}
            className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-lg transition-colors text-xs"
          >
            Done Exploring
          </button>
        </div>
      </div>
    </div>
  );
};
