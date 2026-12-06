import { Injectable } from '@angular/core';
import {
  Matrix,
  STATE_LABELS,
  STATE_REVENUE,
  Vector,
} from '../models/markov.models';
import {
  BatchSimConfig,
  BatchSimulationResult,
  MonthlyCohortRow,
  TrajectoryRow,
} from '../models/export.models';
import { stationaryDistribution } from '../math/linear-algebra';
import { SeededRNG } from '../math/prng';

@Injectable({ providedIn: 'root' })
export class BatchSimulationService {
  run(
    P: Matrix,
    pi0: Vector,
    config: BatchSimConfig,
  ): BatchSimulationResult {
    const rng = new SeededRNG(config.seed);
    const revenues: number[] = [...STATE_REVENUE];
    const piStar = stationaryDistribution(P);
    const theoreticalER = revenues.reduce((s, r, i) => s + r * piStar[i], 0);

    const startDist =
      config.startMode === 'stationary'
        ? piStar
        : config.startMode === 'initial'
          ? pi0
          : null;

    const trajectoryRows: TrajectoryRow[] = [];
    const monthCounts = Array.from({ length: config.steps + 1 }, () => [0, 0, 0, 0]);
    const monthRevenue = Array(config.steps + 1).fill(0);
    const endCounts = [0, 0, 0, 0];
    const allRevenues: number[] = [];

    for (let id = 0; id < config.trajectories; id++) {
      let state =
        startDist == null
          ? config.fixedStart
          : rng.sampleDiscrete(startDist);

      const startState = state;
      let sumR = 0;
      let monthsPremium = 0;
      let monthsInactive = 0;
      const occupancy = [0, 0, 0, 0];

      for (let t = 0; t <= config.steps; t++) {
        monthCounts[t][state]++;
        monthRevenue[t] += revenues[state];
        occupancy[state]++;
        sumR += revenues[state];
        if (state === 3) monthsPremium++;
        if (state === 0) monthsInactive++;
        if (t < config.steps) state = rng.sampleDiscrete(P[state]);
      }

      const stepsCounted = config.steps + 1;
      const meanRevenue = sumR / stepsCounted;
      allRevenues.push(meanRevenue);
      endCounts[state]++;

      trajectoryRows.push({
        id: id + 1,
        startState,
        startLabel: STATE_LABELS[startState],
        endState: state,
        endLabel: STATE_LABELS[state],
        meanRevenue,
        totalRevenue: sumR,
        monthsPremium,
        monthsInactive,
        finalShare: occupancy.map((c) => c / stepsCounted),
      });
    }

    const N = config.trajectories;
    const monthlyCohort: MonthlyCohortRow[] = monthCounts.map((counts, month) => ({
      month,
      inactive: counts[0] / N,
      basic: counts[1] / N,
      standard: counts[2] / N,
      premium: counts[3] / N,
      meanRevenue: monthRevenue[month] / N,
    }));

    const meanRevenue = allRevenues.reduce((a, b) => a + b, 0) / Math.max(1, allRevenues.length);
    const stdRevenue = Math.sqrt(
      allRevenues.reduce((s, x) => s + (x - meanRevenue) ** 2, 0) /
        Math.max(1, allRevenues.length - 1),
    );

    const shareAtEnd = endCounts.map((c) => c / N);
    const empiricalPmf = shareAtEnd; // composición final de la cohorte

    return {
      config: { ...config },
      generatedAt: new Date().toISOString(),
      trajectoryRows,
      monthlyCohort,
      empiricalPmf,
      meanRevenue,
      stdRevenue,
      shareAtEnd,
      transitionUsed: P.map((row) => [...row]),
      stationaryPi: piStar,
      theoreticalER,
    };
  }
}
