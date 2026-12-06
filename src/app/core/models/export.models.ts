import { Matrix, Vector } from './markov.models';

export interface BatchSimConfig {
  seed: number;
  trajectories: number;
  steps: number;
  startMode: 'stationary' | 'initial' | 'fixed';
  fixedStart: number;
}

export interface TrajectoryRow {
  id: number;
  startState: number;
  startLabel: string;
  endState: number;
  endLabel: string;
  meanRevenue: number;
  totalRevenue: number;
  monthsPremium: number;
  monthsInactive: number;
  finalShare: Vector;
}

export interface MonthlyCohortRow {
  month: number;
  inactive: number;
  basic: number;
  standard: number;
  premium: number;
  meanRevenue: number;
}

export interface BatchSimulationResult {
  config: BatchSimConfig;
  generatedAt: string;
  trajectoryRows: TrajectoryRow[];
  monthlyCohort: MonthlyCohortRow[];
  empiricalPmf: number[];
  meanRevenue: number;
  stdRevenue: number;
  shareAtEnd: Vector;
  transitionUsed: Matrix;
  stationaryPi: Vector;
  theoreticalER: number;
}

export const DEFAULT_BATCH_CONFIG: BatchSimConfig = {
  seed: 2026,
  trajectories: 500,
  steps: 24,
  startMode: 'stationary',
  fixedStart: 1,
};
