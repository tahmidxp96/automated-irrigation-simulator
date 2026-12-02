/**
 * Agronomic & Physical Field Realism Engine for Automated Irrigation Simulator
 * 
 * Implements peer-reviewed field dynamics observed in Bangladesh Boro rice cultivation:
 * 1. Spatial micro-topography / bed elevation variations across quadrants (BRRI / BAU Mymensingh)
 * 2. AWD soil cracking & infiltration hysteresis (swelling/shrinkage dynamics in silty clay loam)
 * 3. Canopy rainfall interception loss
 * 4. Rural grid voltage & pump discharge fluctuations (BREB agricultural feeder lines)
 * 5. Seeded Mulberry32 PRNG for deterministic, reproducible telemetry noise
 */

/**
 * Fast, high-quality 32-bit seeded pseudo-random number generator (Mulberry32).
 * Ensures that simulated field noise remains perfectly consistent across UI re-renders and scrubbing.
 */
export class SeededRandom {
  private state: number;

  constructor(seed: number = 19960515) {
    this.state = seed >>> 0;
  }

  /**
   * Returns a pseudo-random float between 0 (inclusive) and 1 (exclusive).
   */
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Generates a standard normal (Gaussian) distributed value using Box-Muller transform.
   * @param mean Center of distribution (default 0)
   * @param stdDev Standard deviation (default 1)
   */
  nextGaussian(mean: number = 0, stdDev: number = 1): number {
    let u1 = this.next();
    let u2 = this.next();
    while (u1 <= 1e-7) u1 = this.next(); // Avoid log(0)
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return mean + z0 * stdDev;
  }

  /**
   * Returns a float in range [min, max).
   */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
}

/**
 * Realistic field bed micro-topography offsets (in cm) across 4 quadrants in a 500 m2 to 1 ha plot.
 * Even after traditional wooden plank leveling ('mai'), slight natural relief exists:
 * - S1: Northwest (near inlet delivery pipe, slight silt deposition mound) => +0.55 cm
 * - S2: Northeast (central-east quadrant, near benchmark level) => +0.10 cm
 * - S3: Southwest (slight natural drainage depression) => -0.60 cm
 * - S4: Southeast (near bund levee, intermediate) => -0.15 cm
 */
export const QUADRANT_MICRO_RELIEF: Record<'S1' | 'S2' | 'S3' | 'S4', number> = {
  S1: 0.55,
  S2: 0.10,
  S3: -0.60,
  S4: -0.15,
};

/**
 * Seepage & percolation rate multiplier per quadrant.
 * Perimeter quadrants near field bunds have slightly higher levee seepage than plot center.
 */
export const QUADRANT_SEEPAGE_MULTIPLIER: Record<'S1' | 'S2' | 'S3' | 'S4', number> = {
  S1: 1.05, // Bund proximity + sandy silt streak
  S2: 0.92, // Plot center, well-compacted plow pan
  S3: 0.96, // Slight depression, fine clay accumulation
  S4: 1.07, // Outer bund levee boundary
};

/**
 * Calculates dynamic infiltration rate (mm/day) under AWD drying and wetting cycles.
 * In silty clay loam (Mymensingh), drying causes capillary shrinkage and micro-cracks.
 * When reflooded after DAD >= 2, initial infiltration surges due to macropore crack flow,
 * then rapidly decreases over 24-48 hours as clay minerals hydrate and swell.
 * 
 * @param standingCm Current standing water depth (cm)
 * @param daysSinceDisappearance DAD counter (0 when ponded)
 * @param daysSinceReflood Days elapsed since pump refill event
 */
export function calculateDynamicInfiltrationMm(
  standingCm: number,
  daysSinceDisappearance: number,
  daysSinceReflood: number,
  baseSeepage: number = 1.6 // Baseline percolation in well-puddled Mymensingh silt loam (mm/day)
): number {
  const headEffect = standingCm > 0 ? standingCm * 0.18 : 0; // Hydrostatic head effect

  // If currently ponded, check if we are in the post-drying crack-filling phase
  let crackSurgeMm = 0;
  if (standingCm > 0 && daysSinceReflood <= 2) {
    // Recent reflood after drying
    if (daysSinceReflood === 0) {
      crackSurgeMm = 2.8; // High initial crack absorption on day of flooding
    } else if (daysSinceReflood === 1) {
      crackSurgeMm = 1.2; // Decreasing as soil swells
    }
  }

  // When standing water is zero, perched water table depletion rate
  if (standingCm <= 0) {
    // Slower unsaturated drainage as capillary tension increases
    // Scaled to the ponded baseline (1.2 mm/day at the default 1.6 mm/day)
    const dryScale = baseSeepage / 1.6;
    return Math.max(0.8 * dryScale, (1.2 - daysSinceDisappearance * 0.08) * dryScale);
  }

  return Number((baseSeepage + headEffect + crackSurgeMm).toFixed(2));
}

/**
 * Effective precipitation reaching the ground after rice canopy interception.
 * Dense rice canopy (especially post-tillering, DAT > 40) intercepts light showers (< 2.5 mm),
 * which evaporate directly off the leaf surfaces without contributing to standing water.
 * 
 * @param rawPrecipMm Rainfall recorded by rain gauge (mm)
 * @param canopyHeightCm Current crop canopy height (cm)
 */
export function calculateEffectiveRainfall(rawPrecipMm: number, canopyHeightCm: number): number {
  if (rawPrecipMm <= 0) return 0;
  
  // Interception capacity scales with leaf area / canopy height (max ~2.0 mm)
  const canopyFraction = Math.min(1.0, Math.max(0.1, canopyHeightCm / 105));
  const maxInterceptionMm = 2.0 * canopyFraction;
  
  if (rawPrecipMm <= maxInterceptionMm) {
    // Entire shower intercepted and evaporates from leaves
    return 0;
  }
  
  const effective = rawPrecipMm - maxInterceptionMm * 0.75;
  return Number(Math.max(0, effective).toFixed(2));
}

/**
 * Simulates rural grid voltage fluctuation and suction head variations on pump discharge.
 * In rural Bangladesh (BREB agricultural lines), voltage swings between 195V and 225V
 * cause the actual pump discharge (m3/h) to vary by +/- 3% to 6%.
 * 
 * @param nominalFlowRate Nominal pump flow rate (m3/h, e.g. 30.0)
 * @param rng SeededRandom instance
 */
export function getSimulatedPumpDischarge(nominalFlowRate: number, rng: SeededRandom): {
  flowRateM3h: number;
  voltageFactor: number;
} {
  // Voltage factor centered around 0.98 with +/- 0.04 variation
  const voltageFactor = Math.max(0.92, Math.min(1.05, rng.nextGaussian(0.98, 0.035)));
  const flowRateM3h = Number((nominalFlowRate * voltageFactor).toFixed(2));
  return { flowRateM3h, voltageFactor };
}
