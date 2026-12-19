/**
 * One Euro Filter — Casiez et al. (CHI 2012)
 * Adaptive low-pass filter that eliminates stationary jitter while preserving
 * responsiveness during fast hand gestures.
 */
class LowPassFilter {
  private y: number | null = null;
  private s: number | null = null;

  filter(value: number, alpha: number): number {
    if (this.y === null || this.s === null) {
      this.y = value;
      this.s = value;
      return value;
    }
    const result = alpha * value + (1 - alpha) * this.s;
    this.y = value;
    this.s = result;
    return result;
  }

  lastRawValue(): number | null {
    return this.y;
  }

  reset(): void {
    this.y = null;
    this.s = null;
  }
}

export class OneEuroFilter {
  private readonly minCutoff: number;
  private readonly beta: number;
  private readonly dCutoff: number;
  private readonly xFilter = new LowPassFilter();
  private readonly dxFilter = new LowPassFilter();
  private lastTimestamp: number | null = null;

  constructor(minCutoff = 1.4, beta = 0.08, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  private alpha(cutoff: number, dt: number): number {
    const tau = 1.0 / (2.0 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / Math.max(dt, 1e-4));
  }

  filter(value: number, timestampSec: number): number {
    if (this.lastTimestamp === null) {
      this.lastTimestamp = timestampSec;
      return this.xFilter.filter(value, 1.0);
    }

    const dt = Math.max(timestampSec - this.lastTimestamp, 1 / 240);
    this.lastTimestamp = timestampSec;

    const prevRaw = this.xFilter.lastRawValue();
    const dValue = prevRaw === null ? 0 : (value - prevRaw) / dt;
    const edValue = this.dxFilter.filter(dValue, this.alpha(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(edValue);

    return this.xFilter.filter(value, this.alpha(cutoff, dt));
  }

  reset(): void {
    this.xFilter.reset();
    this.dxFilter.reset();
    this.lastTimestamp = null;
  }
}

export class OneEuroPoint2D {
  private readonly fx: OneEuroFilter;
  private readonly fy: OneEuroFilter;

  constructor(minCutoff = 1.4, beta = 0.08, dCutoff = 1.0) {
    this.fx = new OneEuroFilter(minCutoff, beta, dCutoff);
    this.fy = new OneEuroFilter(minCutoff, beta, dCutoff);
  }

  filter(x: number, y: number, timestampSec: number): { x: number; y: number } {
    return {
      x: this.fx.filter(x, timestampSec),
      y: this.fy.filter(y, timestampSec),
    };
  }

  reset(): void {
    this.fx.reset();
    this.fy.reset();
  }
}
