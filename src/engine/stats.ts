/**
 * Minimal statistics helpers (drop-in for the subset of simple-statistics the app used).
 * Semantics match simple-statistics: population standard deviation and type-7 quantiles.
 */
export function mean(values: number[]): number {
  if (values.length === 0) throw new Error('mean requires at least one value');
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function quantileSorted(sorted: number[], p: number): number {
  // Linear interpolation on (n - 1) * p (numpy / R type 7), as simple-statistics v7 does
  if (sorted.length === 0) throw new Error('quantile requires at least one value');
  if (p <= 0) return sorted[0];
  if (p >= 1) return sorted[sorted.length - 1];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (idx - lo) * (sorted[hi] - sorted[lo]);
}

export function quantile(values: number[], p: number): number {
  return quantileSorted([...values].sort((a, b) => a - b), p);
}

export function median(values: number[]): number {
  return quantile(values, 0.5);
}

export function standardDeviation(values: number[]): number {
  const m = mean(values);
  return Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / values.length);
}

export function linearRegression(points: number[][]): { m: number; b: number } {
  const n = points.length;
  if (n === 1) return { m: 0, b: points[0][1] };
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const [x, y] of points) { sx += x; sy += y; sxx += x * x; sxy += x * y; }
  const m = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return { m, b: sy / n - (m * sx) / n };
}

export function linearRegressionLine({ m, b }: { m: number; b: number }): (x: number) => number {
  return (x) => b + m * x;
}

export function rSquared(points: number[][], fn: (x: number) => number): number {
  if (points.length < 2) return 1;
  const avg = mean(points.map((p) => p[1]));
  let ssTot = 0, ssErr = 0;
  for (const [x, y] of points) { ssTot += (y - avg) ** 2; ssErr += (y - fn(x)) ** 2; }
  return 1 - ssErr / ssTot;
}
