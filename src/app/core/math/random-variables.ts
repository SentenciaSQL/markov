import {
  ContinuousHoursSummary,
  JointSummary,
  Matrix,
  RandomVariableSummary,
  STATE_REVENUE,
  Vector,
} from '../models/markov.models';
import { sum } from './linear-algebra';

export function revenuePmf(pi: Vector, revenues: readonly number[] = STATE_REVENUE): RandomVariableSummary {
  const support = [...revenues];
  const pmf = [...pi];
  const expectation = support.reduce((s, r, i) => s + r * pmf[i], 0);
  const secondMoment = support.reduce((s, r, i) => s + r * r * pmf[i], 0);
  const variance = secondMoment - expectation * expectation;
  const std = Math.sqrt(Math.max(0, variance));

  // Campaña: upgrade gratis 1 mes desde Básico → Premium (costo de oportunidad).
  const upgradeGainOne = revenues[3] - revenues[1];
  const fairGameOneMonth = expectation - upgradeGainOne * pmf[1];
  const fairGameTwelveMonths = 12 * expectation - upgradeGainOne * pmf[1];

  return {
    support,
    pmf,
    expectation,
    secondMoment,
    variance,
    std,
    fairGameOneMonth,
    fairGameTwelveMonths,
  };
}

export function jointDistribution(pi: Vector, P: Matrix): JointSummary {
  const n = pi.length;
  const joint: Matrix = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => pi[i] * P[i][j]),
  );

  const revenues: number[] = [...STATE_REVENUE];
  const eR = revenues.reduce((s, r, i) => s + r * pi[i], 0);
  // X = R_t, Y = R_{t+1}
  let eXY = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      eXY += revenues[i] * revenues[j] * joint[i][j];
    }
  }
  const eR2 = revenues.reduce((s, r, i) => s + r * r * pi[i], 0);
  const varR = eR2 - eR * eR;
  const covariance = eXY - eR * eR;
  const correlation = varR > 1e-12 ? covariance / varR : 0;

  const geometricMeans = P.map((row, i) => {
    const stay = row[i];
    const pLeave = Math.max(1e-12, 1 - stay);
    return 1 / pLeave; // E[T] = 1/p para Geom(p) con soporte 1,2,...
  });

  return { joint, covariance, correlation, geometricMeans };
}

/**
 * Horas diarias H | estado activo ~ Exp(λ_i).
 * Inactivo no aporta masa continua (mezcla solo sobre B, E, P renormalizada).
 */
export function continuousHours(pi: Vector): ContinuousHoursSummary {
  const rates = [0, 0.8, 1.2, 1.8]; // λ por estado
  const activeMass = sum(pi.slice(1));
  const weights = pi.map((p, i) => (i === 0 || activeMass < 1e-12 ? 0 : p / activeMass));

  const pdf = (h: number): number => {
    if (h < 0) return 0;
    return weights.reduce((s, w, i) => (i === 0 ? s : s + w * rates[i] * Math.exp(-rates[i] * h)), 0);
  };

  const cdf = (h: number): number => {
    if (h < 0) return 0;
    return weights.reduce((s, w, i) => (i === 0 ? s : s + w * (1 - Math.exp(-rates[i] * h))), 0);
  };

  const mean = weights.reduce((s, w, i) => (i === 0 || rates[i] === 0 ? s : s + w / rates[i]), 0);

  const intervalProb = (a: number, b: number) => Math.max(0, cdf(b) - cdf(a));

  return { mixtureWeights: weights, rates, cdf, pdf, mean, intervalProb };
}

/** Contraejemplo: D ~ simétrica, Cov(D, D²)=0 pero dependencia. */
export function covarianceZeroDependencyExample(): {
  values: number[];
  pmf: number[];
  cov: number;
  dependent: boolean;
} {
  const values = [-2, -1, 1, 2];
  const pmf = [0.25, 0.25, 0.25, 0.25];
  const eD = values.reduce((s, d, i) => s + d * pmf[i], 0);
  const eD2 = values.reduce((s, d, i) => s + d * d * pmf[i], 0);
  const eD3 = values.reduce((s, d, i) => s + d * d * d * pmf[i], 0);
  const cov = eD3 - eD * eD2;
  return { values, pmf, cov, dependent: true };
}

export function transformY(g: (r: number) => number, support: number[], pmf: number[]): {
  support: number[];
  pmf: number[];
  expectation: number;
} {
  const map = new Map<number, number>();
  support.forEach((r, i) => {
    const y = g(r);
    map.set(y, (map.get(y) ?? 0) + pmf[i]);
  });
  const ys = [...map.keys()].sort((a, b) => a - b);
  const py = ys.map((y) => map.get(y)!);
  const expectation = ys.reduce((s, y, i) => s + y * py[i], 0);
  return { support: ys, pmf: py, expectation };
}

export function discreteCdf(support: number[], pmf: number[]): { x: number[]; F: number[] } {
  const x: number[] = [];
  const F: number[] = [];
  let acc = 0;
  // Escalones: antes del soporte F=0
  if (support.length) {
    x.push(support[0] - 1);
    F.push(0);
  }
  support.forEach((s, i) => {
    acc += pmf[i];
    x.push(s);
    F.push(acc);
  });
  return { x, F };
}

export function kolmogorovSmirnov(
  empirical: number[],
  cdf: (x: number) => number,
): number {
  if (!empirical.length) return 0;
  const sorted = [...empirical].sort((a, b) => a - b);
  const n = sorted.length;
  let d = 0;
  sorted.forEach((x, i) => {
    const F = cdf(x);
    const FeMinus = i / n;
    const FePlus = (i + 1) / n;
    d = Math.max(d, Math.abs(FePlus - F), Math.abs(FeMinus - F));
  });
  return d;
}
