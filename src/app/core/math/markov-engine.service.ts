import { Injectable } from '@angular/core';
import {
  BASE_INITIAL,
  BASE_TRANSITION,
  Matrix,
  STATE_LABELS,
  STATE_REVENUE,
  StationaryResult,
  Vector,
} from '../models/markov.models';
import {
  cloneMatrix,
  formatMoney,
  formatProb,
  isRowStochastic,
  isStochasticVector,
  matrixPower,
  meanReturnTimes,
  regularityIndex,
  stationaryDistribution,
  totalVariation,
  vecMat,
} from './linear-algebra';
import {
  continuousHours,
  covarianceZeroDependencyExample,
  discreteCdf,
  jointDistribution,
  revenuePmf,
  transformY,
} from './random-variables';

@Injectable({ providedIn: 'root' })
export class MarkovEngineService {
  readonly stateLabels = STATE_LABELS;
  readonly revenues = STATE_REVENUE;

  buildTransition(premiumChurn: number, reactivation: number): Matrix {
    const P = cloneMatrix(BASE_TRANSITION);
    // Ajuste de churn Premium → Inactivo (fuga) redistribuyendo la fila.
    const stayPremium = Math.max(0.05, 1 - premiumChurn - 0.03 - 0.13);
    P[3] = [premiumChurn, 0.03, 0.13, stayPremium];
    const row3Sum = P[3].reduce((a, b) => a + b, 0);
    P[3] = P[3].map((x) => x / row3Sum);

    // Reactivación Inactivo → Básico
    const stayInactive = Math.max(0.05, 1 - reactivation - 0.08 - 0.02);
    P[0] = [stayInactive, reactivation, 0.08, 0.02];
    const row0Sum = P[0].reduce((a, b) => a + b, 0);
    P[0] = P[0].map((x) => x / row0Sum);

    if (!isRowStochastic(P)) {
      throw new Error('La matriz de transición ajustada no es estocástica por filas');
    }
    return P;
  }

  evolve(pi0: Vector, P: Matrix, t: number): Vector {
    if (!isStochasticVector(pi0)) {
      throw new Error('π(0) debe ser un vector de probabilidad');
    }
    const Pt = matrixPower(P, t);
    return vecMat(pi0, Pt);
  }

  trajectory(pi0: Vector, P: Matrix, horizon: number): Vector[] {
    const path: Vector[] = [pi0];
    let pi = [...pi0];
    for (let t = 1; t <= horizon; t++) {
      pi = vecMat(pi, P);
      path.push([...pi]);
    }
    return path;
  }

  stationaryAnalysis(P: Matrix, pi0: Vector = BASE_INITIAL, maxT = 60): StationaryResult {
    const pi = stationaryDistribution(P);
    const totalVariationSeries: number[] = [];
    let mixingTime = maxT;
    let current = [...pi0];
    for (let t = 0; t <= maxT; t++) {
      const d = totalVariation(current, pi);
      totalVariationSeries.push(d);
      if (d <= 0.01 && mixingTime === maxT) mixingTime = t;
      current = vecMat(current, P);
    }
    return {
      pi,
      mixingTime,
      totalVariationSeries,
      meanReturnTimes: meanReturnTimes(pi),
    };
  }

  forgetInitial(P: Matrix, horizon: number): { starts: string[]; series: number[][] } {
    const starts = STATE_LABELS.map((l) => `100% ${l}`);
    const series = STATE_LABELS.map((_, i) => {
      const pi0 = Array(4).fill(0);
      pi0[i] = 1;
      return this.trajectory(pi0, P, horizon).map((v) => v[3]);
    });
    return { starts, series };
  }

  analyzeRandomVariables(pi: Vector, P: Matrix) {
    const rv = revenuePmf(pi);
    const joint = jointDistribution(pi, P);
    const hours = continuousHours(pi);
    const cdfR = discreteCdf(rv.support, rv.pmf);
    const y = transformY((r) => (r > 0 ? Math.log(1 + r) : 0), rv.support, rv.pmf);
    const counter = covarianceZeroDependencyExample();
    return { rv, joint, hours, cdfR, y, counter };
  }

  regularityExamples() {
    const periodic: Matrix = [
      [0, 1, 0],
      [0, 0, 1],
      [1, 0, 0],
    ];
    const absorbing: Matrix = [
      [1, 0, 0],
      [0.3, 0.4, 0.3],
      [0, 0, 1],
    ];
    const ladder: Matrix = [
      [0.5, 0.5, 0, 0],
      [0.25, 0.25, 0.5, 0],
      [0, 0.25, 0.25, 0.5],
      [0, 0, 0.5, 0.5],
    ];
    return {
      periodic: { P: periodic, k: regularityIndex(periodic) },
      absorbing: { P: absorbing, k: regularityIndex(absorbing) },
      ladder: { P: ladder, k: regularityIndex(ladder) },
      baseK: (P: Matrix) => regularityIndex(P),
    };
  }

  /** Dinámica de orden 2: memoria del estado previo (contraejemplo Markov). */
  order2EffectivePremiumStay(P: Matrix, memoryBoost = 0.12): { order1: number; order2: number } {
    // Orden 1: P_PP
    const order1 = P[3][3];
    // Orden 2: si venimos de Premium→Premium, sube retención; si no, baja.
    const order2 = Math.min(0.95, order1 + memoryBoost);
    return { order1, order2 };
  }

  sensitivityCurve(reactivation: number, churnGrid: number[]): { churn: number; eR: number }[] {
    return churnGrid.map((churn) => {
      const P = this.buildTransition(churn, reactivation);
      const pi = stationaryDistribution(P);
      const rv = revenuePmf(pi);
      return { churn, eR: rv.expectation };
    });
  }

  describeBaseCase(pi: Vector, mixingTime: number, eR: number): string {
    return (
      `En el caso base UASD, la cadena converge a π ≈ [${pi.map((x) => formatProb(x, 3)).join(', ')}] ` +
      `con tiempo de mezcla t_mix ≈ ${mixingTime} meses (d_TV ≤ 0.01) e ingreso estacionario E[R] = ${formatMoney(eR)}.`
    );
  }
}
