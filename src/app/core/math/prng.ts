/** Generador lineal congruencial reproducible (Park–Miller). */
export class SeededRNG {
  private state: number;

  constructor(seed = 2026) {
    this.state = seed >>> 0 || 1;
  }

  next(): number {
    this.state = (Math.imul(this.state, 48271) % 0x7fffffff) >>> 0;
    return this.state / 0x7fffffff;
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
    const u = Math.max(this.next(), 1e-12);
    return -Math.log(1 - u) / lambda;
  }

  /** Normal estándar Box–Muller. */
  sampleNormal(mean = 0, std = 1): number {
    const u1 = Math.max(this.next(), 1e-12);
    const u2 = this.next();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return mean + std * z;
  }
}
