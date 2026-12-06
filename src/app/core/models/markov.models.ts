export type StateId = 0 | 1 | 2 | 3;

export const STATE_LABELS = ['Inactivo', 'Básico', 'Estándar', 'Premium'] as const;
export const STATE_SHORT = ['I', 'B', 'E', 'P'] as const;
export const STATE_COLORS = ['#64748b', '#3b82f6', '#1d4ed8', '#002868'] as const;
export const STATE_REVENUE = [0, 299, 599, 999] as const;

export type Matrix = number[][];
export type Vector = number[];

export interface SimulationParams {
  seed: number;
  horizon: number;
  cohortSize: number;
  premiumChurn: number;
  reactivation: number;
}

export interface StationaryResult {
  pi: Vector;
  mixingTime: number;
  totalVariationSeries: number[];
  meanReturnTimes: Vector;
}

export interface RandomVariableSummary {
  support: number[];
  pmf: number[];
  expectation: number;
  secondMoment: number;
  variance: number;
  std: number;
  fairGameOneMonth: number;
  fairGameTwelveMonths: number;
}

export interface JointSummary {
  joint: Matrix;
  covariance: number;
  correlation: number;
  geometricMeans: Vector;
}

export interface ContinuousHoursSummary {
  mixtureWeights: Vector;
  rates: Vector;
  cdf: (h: number) => number;
  pdf: (h: number) => number;
  mean: number;
  intervalProb: (a: number, b: number) => number;
}

export interface MonteCarloResult {
  nValues: number[];
  l1Errors: number[];
  logLogSlope: number;
  theoreticalSlope: number;
}

export interface CltPanel {
  n: number;
  samples: number[];
  mean: number;
  std: number;
  coverage95: number;
}

export interface AxisCard {
  id: number;
  title: string;
  category: string;
  theory: string;
  formula: string;
  intuition: string;
  resultKey: string;
  result: string;
}

export const DEFAULT_PARAMS: SimulationParams = {
  seed: 2026,
  horizon: 24,
  cohortSize: 5000,
  premiumChurn: 0.02,
  reactivation: 0.2,
};

/** Caso base UASD — streaming subscription Markov chain */
export const BASE_TRANSITION: Matrix = [
  [0.7, 0.2, 0.08, 0.02],
  [0.1, 0.65, 0.2, 0.05],
  [0.05, 0.1, 0.7, 0.15],
  [0.02, 0.03, 0.13, 0.82],
];

export const BASE_INITIAL: Vector = [0.4, 0.3, 0.2, 0.1];
