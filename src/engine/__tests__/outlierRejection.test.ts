import { describe, expect, it } from 'vitest';
import { evaluateOutliersAndConsolidate, RawSensorInput } from '../outlierRejection';
import type { OutlierMethod, SensorId } from '../../types';

const input = (sensorId: SensorId, level: number, extra: Partial<RawSensorInput> = {}): RawSensorInput => ({
  sensorId,
  waterLevelCm: level,
  perchedWaterLevelCm: level,
  rawDistanceCm: 35 - level,
  isValidPhysicalRange: true,
  packetLoss: false,
  batteryLow: false,
  ...extra,
});

const spiked = [input('S1', -13.8), input('S2', -14.2), input('S3', -2.4), input('S4', -13.5)];
const methods: OutlierMethod[] = ['Median Filter', 'Mean ± 2σ', 'IQR', 'Z-Score'];

describe('evaluateOutliersAndConsolidate', () => {
  it.each(methods.filter((m) => m !== 'Mean ± 2σ'))('%s rejects a +11 cm spike on S3', (method) => {
    const r = evaluateOutliersAndConsolidate(spiked, method, 3, 10, -15);
    expect(r.rejectedSensors.map((s) => s.sensorId)).toContain('S3');
    expect(r.consolidatedPerchedLevelCm).toBeLessThan(-13);
  });

  it.each(methods)('%s accepts four agreeing sensors', (method) => {
    const r = evaluateOutliersAndConsolidate(
      [input('S1', 3.1), input('S2', 3.3), input('S3', 2.9), input('S4', 3.0)],
      method,
      3,
      5,
      0
    );
    expect(r.validSensors).toHaveLength(4);
    expect(r.rejectedSensors).toHaveLength(0);
  });

  it('never falls back to a rejected sensor when none are valid', () => {
    const r = evaluateOutliersAndConsolidate(
      [input('S1', -30, { packetLoss: true }), input('S2', -30, { packetLoss: true })],
      'Median Filter',
      3,
      1,
      -15
    );
    expect(r.validSensors).toHaveLength(0);
    expect(r.confidenceLevel).toBe('ZERO (FAULT)');
    expect(r.isConservativeTrigger).toBe(false);
    expect(r.consolidatedPerchedLevelCm).toBe(0);
  });

  it('produces deterministic log ids', () => {
    const a = evaluateOutliersAndConsolidate(spiked, 'Median Filter', 3, 10, -15);
    const b = evaluateOutliersAndConsolidate(spiked, 'Median Filter', 3, 10, -15);
    expect(a.outlierLogEntries.map((e) => e.id)).toEqual(b.outlierLogEntries.map((e) => e.id));
  });

  it('flags a conservative trigger when any valid tube is at or below the threshold', () => {
    const r = evaluateOutliersAndConsolidate(
      [input('S1', -12), input('S2', -13), input('S3', -15.2), input('S4', -12.5)],
      'Median Filter',
      3,
      30,
      -15
    );
    expect(r.isConservativeTrigger).toBe(true);
    expect(r.triggerSensorId).toBe('S3');
  });
});
