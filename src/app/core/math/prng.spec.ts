import { SeededRNG } from './prng';

describe('SeededRNG', () => {
  it('generates uniforms in (0,1]', () => {
    const rng = new SeededRNG(2026);
    for (let i = 0; i < 5000; i++) {
      const u = rng.next();
      expect(u).toBeGreaterThan(0);
      expect(u).toBeLessThanOrEqual(1);
    }
  });

  it('samples discrete PMF without Premium bias', () => {
    const rng = new SeededRNG(2026);
    const pmf = [0.25, 0.25, 0.25, 0.25];
    const counts = [0, 0, 0, 0];
    const N = 20000;
    for (let i = 0; i < N; i++) counts[rng.sampleDiscrete(pmf)]++;
    counts.forEach((c) => {
      const p = c / N;
      expect(Math.abs(p - 0.25)).toBeLessThan(0.02);
    });
  });

  it('is reproducible for the same seed', () => {
    const a = new SeededRNG(2026);
    const b = new SeededRNG(2026);
    for (let i = 0; i < 20; i++) expect(a.next()).toBe(b.next());
  });
});
