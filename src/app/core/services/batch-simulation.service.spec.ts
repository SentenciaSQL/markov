import { BatchSimulationService } from './batch-simulation.service';
import { BASE_INITIAL, BASE_TRANSITION } from '../models/markov.models';

describe('BatchSimulationService', () => {
  const service = new BatchSimulationService();

  it('runs a reproducible batch and returns summaries', () => {
    const a = service.run(BASE_TRANSITION, BASE_INITIAL, {
      seed: 2026,
      trajectories: 200,
      steps: 12,
      startMode: 'stationary',
      fixedStart: 0,
    });
    const b = service.run(BASE_TRANSITION, BASE_INITIAL, {
      seed: 2026,
      trajectories: 200,
      steps: 12,
      startMode: 'stationary',
      fixedStart: 0,
    });

    expect(a.trajectoryRows.length).toBe(200);
    expect(a.monthlyCohort.length).toBe(13);
    expect(a.meanRevenue).toBeCloseTo(b.meanRevenue, 10);
    expect(a.shareAtEnd.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 8);
    expect(Math.abs(a.meanRevenue - a.theoreticalER)).toBeLessThan(80);
  });
});
