import {
  determinant,
  identity,
  isRowStochastic,
  matrixPower,
  multiply,
  stationaryDistribution,
  totalVariation,
} from './linear-algebra';

describe('linear-algebra', () => {
  const P = [
    [0.7, 0.2, 0.08, 0.02],
    [0.1, 0.65, 0.2, 0.05],
    [0.05, 0.1, 0.7, 0.15],
    [0.02, 0.03, 0.13, 0.82],
  ];

  it('multiplies and powers matrices', () => {
    const I = identity(4);
    expect(multiply(P, I)).toEqual(P);
    expect(matrixPower(P, 0)).toEqual(I);
  });

  it('validates row-stochastic matrices', () => {
    expect(isRowStochastic(P)).toBeTrue();
  });

  it('computes a stationary distribution that is stochastic and invariant', () => {
    const pi = stationaryDistribution(P);
    const sum = pi.reduce((a, b) => a + b, 0);
    expect(Math.abs(sum - 1)).toBeLessThan(1e-8);
    const next = pi.map((_, j) => pi.reduce((s, pii, i) => s + pii * P[i][j], 0));
    expect(totalVariation(pi, next)).toBeLessThan(1e-8);
  });

  it('computes determinant of identity', () => {
    expect(determinant(identity(3))).toBeCloseTo(1, 10);
  });
});
