import { Injectable } from '@angular/core';
import {
  CltPanel,
  Matrix,
  MonteCarloResult,
  STATE_REVENUE,
  Vector,
} from '../models/markov.models';
import { l1Distance, stationaryDistribution } from './linear-algebra';
import { SeededRNG } from './prng';
import { kolmogorovSmirnov } from './random-variables';

@Injectable({ providedIn: 'root' })
export class MonteCarloService {
  simulateTrajectory(P: Matrix, startState: number, steps: number, rng: SeededRNG): number[] {
    const path = [startState];
    let s = startState;
    for (let t = 0; t < steps; t++) {
      s = rng.sampleDiscrete(P[s]);
      path.push(s);
    }
    return path;
  }

  /** LGN: promedio acumulado de ingresos a lo largo de una trayectoria. */
  lawOfLargeNumbers(
    P: Matrix,
    steps: number,
    trajectories: number,
    seed: number,
  ): { steps: number[]; paths: number[][]; expectation: number } {
    const rng = new SeededRNG(seed);
    const pi = stationaryDistribution(P);
    const revenues: number[] = [...STATE_REVENUE];
    const expectation = revenues.reduce((s, r, i) => s + r * pi[i], 0);
    const paths: number[][] = [];

    for (let tr = 0; tr < trajectories; tr++) {
      let state = rng.sampleDiscrete(pi);
      let sumR = 0;
      const avg: number[] = [];
      for (let t = 1; t <= steps; t++) {
        sumR += revenues[state];
        avg.push(sumR / t);
        state = rng.sampleDiscrete(P[state]);
      }
      paths.push(avg);
    }

    return {
      steps: Array.from({ length: steps }, (_, i) => i + 1),
      paths,
      expectation,
    };
  }

  /** TLC: medias muestrales de tamaño n. */
  centralLimitTheorem(P: Matrix, ns: number[], samples: number, seed: number): CltPanel[] {
    const rng = new SeededRNG(seed);
    const pi = stationaryDistribution(P);
    const revenues: number[] = [...STATE_REVENUE];
    const mu = revenues.reduce((s, r, i) => s + r * pi[i], 0);
    const second = revenues.reduce((s, r, i) => s + r * r * pi[i], 0);
    const sigma = Math.sqrt(Math.max(0, second - mu * mu));

    return ns.map((n) => {
      const means: number[] = [];
      for (let s = 0; s < samples; s++) {
        let acc = 0;
        for (let i = 0; i < n; i++) {
          const state = rng.sampleDiscrete(pi);
          acc += revenues[state];
        }
        means.push(acc / n);
      }
      const mean = means.reduce((a, b) => a + b, 0) / means.length;
      const stdEmp = Math.sqrt(
        means.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, means.length - 1),
      );
      const se = sigma / Math.sqrt(n);
      const lo = mu - 1.96 * se;
      const hi = mu + 1.96 * se;
      const coverage95 = means.filter((m) => m >= lo && m <= hi).length / means.length;
      return { n, samples: means, mean: mean, std: stdEmp, coverage95 };
    });
  }

  /** Error L1 de la PMF empírica vs teórica al crecer N. */
  monteCarloConvergence(
    pi: Vector,
    nValues: number[],
    seed: number,
  ): MonteCarloResult {
    const rng = new SeededRNG(seed);
    const l1Errors: number[] = [];

    for (const N of nValues) {
      const counts = Array(pi.length).fill(0);
      for (let i = 0; i < N; i++) {
        counts[rng.sampleDiscrete(pi)]++;
      }
      const empirical = counts.map((c) => c / N);
      l1Errors.push(l1Distance(empirical, pi));
    }

    // Pendiente log-log entre primer y último punto
    const x0 = Math.log(nValues[0]);
    const x1 = Math.log(nValues[nValues.length - 1]);
    const y0 = Math.log(Math.max(l1Errors[0], 1e-12));
    const y1 = Math.log(Math.max(l1Errors[l1Errors.length - 1], 1e-12));
    const logLogSlope = (y1 - y0) / (x1 - x0);

    return {
      nValues,
      l1Errors,
      logLogSlope,
      theoreticalSlope: -0.5,
    };
  }

  empiricalHours(
    pi: Vector,
    rates: number[],
    N: number,
    seed: number,
  ): { samples: number[]; ks: number } {
    const rng = new SeededRNG(seed);
    const activeMass = pi.slice(1).reduce((a, b) => a + b, 0);
    const weights = pi.map((p, i) => (i === 0 ? 0 : p / activeMass));
    const samples: number[] = [];
    for (let i = 0; i < N; i++) {
      let state = rng.sampleDiscrete(weights);
      if (state === 0 || rates[state] <= 0) state = 1;
      samples.push(rng.sampleExponential(rates[state]));
    }
    const cdf = (h: number) =>
      weights.reduce((s, w, i) => (i === 0 ? s : s + w * (1 - Math.exp(-rates[i] * h))), 0);
    return { samples, ks: kolmogorovSmirnov(samples, cdf) };
  }

  empiricalRevenuePmf(pi: Vector, N: number, seed: number): number[] {
    const rng = new SeededRNG(seed);
    const counts = Array(pi.length).fill(0);
    for (let i = 0; i < N; i++) counts[rng.sampleDiscrete(pi)]++;
    return counts.map((c) => c / N);
  }
}
