/** Generador Park–Miller (MLEC) reproducible. */
export class SeededRNG {
  private state: number;

  constructor(seed = 2026) {
    const s = Math.abs(Math.trunc(seed)) % 2147483647;
    this.state = s === 0 ? 1 : s;
  }

  /** Uniforme en (0, 1). */
  next(): number {
    // Park–Miller con aritmética BigInt para evitar overflow
    this.state = Number((BigInt(this.state) * 48271n) % 2147483647n);
    return this.state / 2147483647;
  }

  /** Transformada inversa discreta sobre una PMF. */
  sampleDiscrete(pmf: number[]): number {
    const u = this.next();
    let acc = 0;
    for (let i = 0; i < pmf.length; i++) {
      acc += pmf[i];
      if (u <= acc) return i;
    }
    return pmf.length - 1;
  }

  /** Exponencial Exp(λ) vía transformada inversa. */
  sampleExponential(lambda: number): number {
    const u = Math.min(Math.max(this.next(), 1e-12), 1 - 1e-12);
    return -Math.log(1 - u) / lambda;
  }

  /** Normal estándar Box–Muller. */
  sampleNormal(mean = 0, std = 1): number {
    const u1 = Math.min(Math.max(this.next(), 1e-12), 1 - 1e-12);
    const u2 = this.next();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return mean + std * z;
  }
}
