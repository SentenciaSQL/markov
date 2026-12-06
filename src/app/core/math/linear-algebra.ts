import { Matrix, Vector } from '../models/markov.models';

const EPS = 1e-12;

export function zeros(n: number, m = n): Matrix {
  return Array.from({ length: n }, () => Array(m).fill(0));
}

export function identity(n: number): Matrix {
  const I = zeros(n);
  for (let i = 0; i < n; i++) I[i][i] = 1;
  return I;
}

export function cloneMatrix(A: Matrix): Matrix {
  return A.map((row) => [...row]);
}

export function cloneVector(v: Vector): Vector {
  return [...v];
}

export function multiply(A: Matrix, B: Matrix): Matrix {
  const n = A.length;
  const m = B[0].length;
  const kMax = B.length;
  const C = zeros(n, m);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < kMax; k++) {
      const aik = A[i][k];
      for (let j = 0; j < m; j++) {
        C[i][j] += aik * B[k][j];
      }
    }
  }
  return C;
}

export function matVec(A: Matrix, v: Vector): Vector {
  return A.map((row) => row.reduce((s, aij, j) => s + aij * v[j], 0));
}

export function vecMat(v: Vector, A: Matrix): Vector {
  const m = A[0].length;
  const out = Array(m).fill(0);
  for (let i = 0; i < v.length; i++) {
    for (let j = 0; j < m; j++) out[j] += v[i] * A[i][j];
  }
  return out;
}

export function matrixPower(P: Matrix, t: number): Matrix {
  if (t < 0) throw new Error('t debe ser ≥ 0');
  let result = identity(P.length);
  let base = cloneMatrix(P);
  let exp = t;
  while (exp > 0) {
    if (exp & 1) result = multiply(result, base);
    base = multiply(base, base);
    exp >>= 1;
  }
  return result;
}

export function transpose(A: Matrix): Matrix {
  const n = A.length;
  const m = A[0].length;
  const T = zeros(m, n);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) T[j][i] = A[i][j];
  return T;
}

export function trace(A: Matrix): number {
  return A.reduce((s, row, i) => s + row[i], 0);
}

export function determinant(A: Matrix): number {
  const n = A.length;
  const M = cloneMatrix(A);
  let det = 1;
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(M[r][i]) > Math.abs(M[pivot][i])) pivot = r;
    }
    if (Math.abs(M[pivot][i]) < EPS) return 0;
    if (pivot !== i) {
      [M[i], M[pivot]] = [M[pivot], M[i]];
      det *= -1;
    }
    det *= M[i][i];
    for (let r = i + 1; r < n; r++) {
      const f = M[r][i] / M[i][i];
      for (let c = i; c < n; c++) M[r][c] -= f * M[i][c];
    }
  }
  return det;
}

export function sum(v: Vector): number {
  return v.reduce((a, b) => a + b, 0);
}

export function isStochasticVector(v: Vector, tol = 1e-8): boolean {
  return v.every((x) => x >= -tol) && Math.abs(sum(v) - 1) <= tol;
}

export function isRowStochastic(P: Matrix, tol = 1e-8): boolean {
  return P.every((row) => row.every((x) => x >= -tol) && Math.abs(sum(row) - 1) <= tol);
}

export function normalize(v: Vector): Vector {
  const s = sum(v);
  if (Math.abs(s) < EPS) throw new Error('Vector nulo');
  return v.map((x) => x / s);
}

export function totalVariation(a: Vector, b: Vector): number {
  return 0.5 * a.reduce((s, ai, i) => s + Math.abs(ai - b[i]), 0);
}

export function l1Distance(a: Vector, b: Vector): number {
  return a.reduce((s, ai, i) => s + Math.abs(ai - b[i]), 0);
}

/** Resuelve Ax = b con eliminación gaussiana y pivoteo parcial. */
export function solveLinear(A: Matrix, b: Vector): Vector {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(M[r][i]) > Math.abs(M[pivot][i])) pivot = r;
    }
    if (Math.abs(M[pivot][i]) < EPS) {
      throw new Error('Sistema singular o mal condicionado');
    }
    if (pivot !== i) [M[i], M[pivot]] = [M[pivot], M[i]];
    const div = M[i][i];
    for (let c = i; c <= n; c++) M[i][c] /= div;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = M[r][i];
      for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c];
    }
  }
  return M.map((row) => row[n]);
}

/**
 * Distribución estacionaria: π(P − I) = 0, ∑π = 1.
 * Reemplaza la última ecuación por la restricción de normalización.
 */
export function stationaryDistribution(P: Matrix): Vector {
  const n = P.length;
  const A = zeros(n);
  const b = Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n - 1; i++) {
      A[i][j] = P[j][i] - (i === j ? 1 : 0);
    }
    A[n - 1][j] = 1;
  }
  b[n - 1] = 1;
  const pi = solveLinear(A, b);
  return normalize(pi.map((x) => Math.max(0, x)));
}

/** Menor k tal que P^k > 0 elemento a elemento (cadena regular). */
export function regularityIndex(P: Matrix, maxK = 50): number | null {
  let Pk = cloneMatrix(P);
  for (let k = 1; k <= maxK; k++) {
    if (Pk.every((row) => row.every((x) => x > EPS))) return k;
    Pk = multiply(Pk, P);
  }
  return null;
}

export function meanReturnTimes(pi: Vector): Vector {
  return pi.map((p) => (p > EPS ? 1 / p : Infinity));
}

export function formatProb(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return '∞';
  return x.toFixed(digits);
}

export function formatMoney(x: number): string {
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP',
    maximumFractionDigits: 2,
  }).format(x);
}
