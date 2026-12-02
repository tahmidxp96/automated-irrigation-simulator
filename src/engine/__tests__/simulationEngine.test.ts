import { describe, expect, it } from 'vitest';
import { runFullSimulation, getCropState } from '../simulationEngine';
import { BRRI_DEFAULT_CONFIG } from '../constants';
import { getMymensinghWeatherSlice } from '../../data/mymensinghWeatherData';
import type { SimulatorConfig } from '../../types';

const run = (config: SimulatorConfig = BRRI_DEFAULT_CONFIG, forcedOutlierSensor: 'S1' | null = null) =>
  runFullSimulation({ config, forcedOutlierSensor });

describe('runFullSimulation', () => {
  it('is fully deterministic for a given config and seed (including outlier log ids)', () => {
    const a = run();
    const b = run();
    expect(JSON.stringify(a)).toEqual(JSON.stringify(b));
  });

  it('produces one record per day of the season', () => {
    const r = run();
    expect(r.records).toHaveLength(BRRI_DEFAULT_CONFIG.field.growthDurationDays + 1);
  });

  it('records the AWD water added on every pumping day (regression: shadowed variable)', () => {
    const r = run();
    const pumpingDays = r.records.filter((d) => d.isPumpingAwd);
    expect(pumpingDays.length).toBe(r.awdEvents.length);
    expect(pumpingDays.length).toBeGreaterThan(0);
    for (const d of pumpingDays) {
      expect(d.waterAddedAwdMm).toBeGreaterThan(0);
      expect(d.waterAddedAwdMm).toBe(d.pumpingEventAwd!.waterAddedMm);
    }
    const nonPumping = r.records.filter((d) => !d.isPumpingAwd);
    expect(nonPumping.every((d) => d.waterAddedAwdMm === 0)).toBe(true);
  });

  it('cumulative AWD water equals the 40 mm puddling baseline plus all events', () => {
    const r = run();
    const total = 40 + r.awdEvents.reduce((s, e) => s + e.waterAddedMm, 0);
    expect(r.metrics.totalAwdWaterMm).toBeCloseTo(total, 0);
  });

  it('computes conventional water productivity from the simulated conventional plot', () => {
    const { metrics } = run();
    expect(metrics.waterProductivityConv).toBeCloseTo(metrics.grainYieldKgHa / (10 * metrics.totalConvWaterMm), 2);
  });

  it('never pumps when no sensor is valid (FSM fault blocks the pump)', () => {
    const cfg: SimulatorConfig = {
      ...BRRI_DEFAULT_CONFIG,
      sensorNetwork: { ...BRRI_DEFAULT_CONFIG.sensorNetwork, targetPdr: 0 },
    };
    const r = run(cfg);
    for (const d of r.records) {
      if (d.validSensorsCount === 0) expect(d.isPumpingAwd).toBe(false);
    }
  });

  it('does not irrigate the AWD plot during terminal ripening', () => {
    const r = run();
    const ripening = BRRI_DEFAULT_CONFIG.thresholds.find((t) => t.id === 'ripening')!;
    expect(r.awdEvents.every((e) => e.dat < ripening.datStart)).toBe(true);
  });

  it('keeps the DAD backup trigger configurable', () => {
    const on = run();
    const off = run({ ...BRRI_DEFAULT_CONFIG, safety: { ...BRRI_DEFAULT_CONFIG.safety, dadTriggerEnabled: false } });
    expect(off.awdEvents.length).toBeLessThanOrEqual(on.awdEvents.length);
  });

  it('rejects readings from a sensor forced to malfunction', () => {
    const r = run(BRRI_DEFAULT_CONFIG, 'S1');
    expect(r.allOutlierLogs.filter((l) => l.sensorId === 'S1').length).toBeGreaterThan(10);
  });
});

describe('getCropState', () => {
  const stages = BRRI_DEFAULT_CONFIG.thresholds;
  it('follows the configured stage window', () => {
    const tillering = stages.find((s) => s.id === 'active_tillering')!;
    expect(getCropState(tillering, tillering.datStart).cropKc).toBeCloseTo(1.05);
    expect(getCropState(tillering, tillering.datEnd).cropKc).toBeCloseTo(1.17);
    const shifted = { ...tillering, datStart: 20, datEnd: 40 };
    expect(getCropState(shifted, 30).cropKc).toBeCloseTo(1.11, 2);
  });
});

describe('getMymensinghWeatherSlice', () => {
  it('pads seasons that run past the dataset end forward in time', () => {
    const slice = getMymensinghWeatherSlice('2024-06-01', 60);
    expect(slice).toHaveLength(60);
    for (let i = 1; i < slice.length; i++) expect(slice[i].date > slice[i - 1].date).toBe(true);
  });
});

describe('pump watchdog', () => {
  it('never runs the pump longer than maxPumpRuntimeMin', () => {
    const r = runFullSimulation({ config: BRRI_DEFAULT_CONFIG });
    for (const e of r.awdEvents) expect(e.runtimeMinutes).toBeLessThanOrEqual(BRRI_DEFAULT_CONFIG.safety.maxPumpRuntimeMin);
  });
});
