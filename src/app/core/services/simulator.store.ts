import { computed, Injectable, signal } from '@angular/core';
import {
  AxisCard,
  BASE_INITIAL,
  DEFAULT_PARAMS,
  Matrix,
  SimulationParams,
  Vector,
} from '../models/markov.models';
import { formatMoney, formatProb, matrixPower } from '../math/linear-algebra';
import { MarkovEngineService } from '../math/markov-engine.service';
import { MonteCarloService } from '../math/monte-carlo.service';

@Injectable({ providedIn: 'root' })
export class SimulatorStore {
  readonly params = signal<SimulationParams>({ ...DEFAULT_PARAMS });
  readonly sidebarOpen = signal(false);
  readonly pi0 = signal<Vector>([...BASE_INITIAL]);

  readonly P = computed(() =>
    this.engine.buildTransition(this.params().premiumChurn, this.params().reactivation),
  );

  readonly stationary = computed(() => this.engine.stationaryAnalysis(this.P(), this.pi0()));
  readonly trajectory = computed(() =>
    this.engine.trajectory(this.pi0(), this.P(), this.params().horizon),
  );
  readonly forget = computed(() => this.engine.forgetInitial(this.P(), this.params().horizon));
  readonly rvBundle = computed(() =>
    this.engine.analyzeRandomVariables(this.stationary().pi, this.P()),
  );

  readonly lln = computed(() =>
    this.mc.lawOfLargeNumbers(this.P(), 500, 6, this.params().seed),
  );
  readonly clt = computed(() =>
    this.mc.centralLimitTheorem(this.P(), [1, 5, 30], 2000, this.params().seed),
  );
  readonly mcConv = computed(() =>
    this.mc.monteCarloConvergence(
      this.stationary().pi,
      [100, 300, 1000, 3000, 10000, 50000],
      this.params().seed,
    ),
  );
  readonly empiricalPmf = computed(() =>
    this.mc.empiricalRevenuePmf(this.stationary().pi, this.params().cohortSize, this.params().seed),
  );
  readonly empiricalHours = computed(() =>
    this.mc.empiricalHours(
      this.stationary().pi,
      this.rvBundle().hours.rates,
      Math.min(2000, this.params().cohortSize),
      this.params().seed,
    ),
  );
  readonly sensitivity = computed(() => {
    const grid = Array.from({ length: 17 }, (_, i) => 0.02 + i * 0.01);
    return this.engine.sensitivityCurve(this.params().reactivation, grid);
  });
  readonly orderCompare = computed(() => {
    const o = this.engine.order2EffectivePremiumStay(this.P());
    const pi = this.stationary().pi;
    const eR1 = this.rvBundle().rv.expectation;
    // Aproxima E[R] bajo retención Premium aumentada (orden 2)
    const P2 = this.P().map((row) => [...row]);
    const leave = 1 - o.order2;
    P2[3] = [leave * 0.4, leave * 0.15, leave * 0.45, o.order2];
    const s2 = this.engine.stationaryAnalysis(P2);
    const eR2 = this.engine.analyzeRandomVariables(s2.pi, P2).rv.expectation;
    return { ...o, eR1, eR2, pi };
  });

  readonly kpis = computed(() => {
    const s = this.stationary();
    const rv = this.rvBundle().rv;
    return [
      { label: 'E[R] estacionario', value: formatMoney(rv.expectation), hint: 'Ingreso esperado mensual' },
      { label: 'σ(R)', value: formatMoney(rv.std), hint: 'Desviación típica' },
      { label: 'Tiempo de mezcla', value: `${s.mixingTime} meses`, hint: 'd_TV(π(t), π) ≤ 0.01' },
      {
        label: 'π_Premium',
        value: formatProb(s.pi[3]),
        hint: 'Masa estacionaria Premium',
      },
    ];
  });

  readonly axes = computed((): AxisCard[] => {
    const s = this.stationary();
    const { rv, joint, hours, y, counter } = this.rvBundle();
    const P = this.P();
    const reg = this.engine.regularityExamples();
    const k = reg.baseK(P);
    const mc = this.mcConv();
    const o = this.orderCompare();

    return [
      {
        id: 1,
        title: 'Cadena de Markov y matriz P',
        category: 'Fundamentos',
        theory: 'Una cadena de Markov de orden 1 cumple P(X_{t+1}|X_t,...,X_0)=P(X_{t+1}|X_t).',
        formula: 'P = (P_ij), ∑_j P_ij = 1, P_ij ≥ 0',
        intuition: 'El futuro depende solo del presente; la memoria larga se resume en el estado actual.',
        resultKey: 'P (caso base ajustado)',
        result: `Fila Premium: [${P[3].map((x) => formatProb(x, 3)).join(', ')}]`,
      },
      {
        id: 2,
        title: 'Distribución inicial π(0)',
        category: 'Fundamentos',
        theory: 'π(0) describe la composición de la cohorte al inicio del estudio.',
        formula: 'π(0)_i ≥ 0, ∑_i π(0)_i = 1',
        intuition: 'Es el “fotograma” inicial antes de aplicar la dinámica de transiciones.',
        resultKey: 'π(0)',
        result: `[${this.pi0().map((x) => formatProb(x, 3)).join(', ')}]`,
      },
      {
        id: 3,
        title: 'Evolución temporal π(t)=π(0)P^t',
        category: 'Dinámica',
        theory: 'La distribución en el mes t se obtiene propagando la inicial con potencias de P.',
        formula: 'π(t) = π(0) P^t',
        intuition: 'Cada mes “mezcla” a los usuarios entre planes según las flechas de P.',
        resultKey: `π(${this.params().horizon})`,
        result: `[${this.trajectory()[this.params().horizon].map((x) => formatProb(x, 3)).join(', ')}]`,
      },
      {
        id: 4,
        title: 'Distribución estacionaria π',
        category: 'Dinámica',
        theory: 'Si la cadena es irreducible y aperiódica, existe π única con πP=π.',
        formula: 'π(P − I)=0, ∑π=1',
        intuition: 'A largo plazo, la composición de planes se estabiliza independientemente del inicio.',
        resultKey: 'π*',
        result: `[${s.pi.map((x) => formatProb(x, 4)).join(', ')}]`,
      },
      {
        id: 5,
        title: 'Tiempo de mezcla',
        category: 'Dinámica',
        theory: 'Mide cuántos pasos bastan para acercarse a π en distancia de variación total.',
        formula: 't_mix(ε)=min{t: d_TV(π(t),π)≤ε}, ε=0.01',
        intuition: 'Es el horizonte en el que el sistema “olvida” condiciones iniciales a efectos prácticos.',
        resultKey: 't_mix',
        result: `${s.mixingTime} meses`,
      },
      {
        id: 6,
        title: 'Tiempos medios de retorno',
        category: 'Dinámica',
        theory: 'Para estados positivos recurrentes, el retorno medio es 1/π_i.',
        formula: 'E_i[T_i] = 1/π_i',
        intuition: 'Si π_Premium es pequeño, se tarda más en volver a Premium tras salir.',
        resultKey: 'E[T_i]',
        result: s.meanReturnTimes.map((t, i) => `${this.engine.stateLabels[i]}: ${formatProb(t, 2)}`).join(' · '),
      },
      {
        id: 7,
        title: 'Regularidad de la cadena',
        category: 'Estructura',
        theory: 'Regularidad: existe k con P^k > 0 en todas las entradas.',
        formula: '∃ k: (P^k)_ij > 0 ∀i,j',
        intuition: 'Garantiza convergencia a una única estacionaria independiente del inicio.',
        resultKey: 'k mínimo',
        result: k == null ? 'No detectado ≤ 50' : `k = ${k}`,
      },
      {
        id: 8,
        title: 'Variable aleatoria de ingreso R',
        category: 'Variables aleatorias',
        theory: 'R es una VA discreta indexada por el plan del cliente en un mes típico.',
        formula: 'R ∈ {0, 299, 599, 999} DOP',
        intuition: 'Cada estado Markov se traduce en un ingreso mensual observable.',
        resultKey: 'Soporte',
        result: rv.support.join(', '),
      },
      {
        id: 9,
        title: 'Función de masa de probabilidad',
        category: 'Variables aleatorias',
        theory: 'La PMF estacionaria de R coincide con π sobre el soporte de ingresos.',
        formula: 'p_R(r_i) = π_i',
        intuition: 'La proporción de clientes en cada plan es la probabilidad de cada tarifa.',
        resultKey: 'p_R',
        result: rv.pmf.map((p) => formatProb(p, 4)).join(', '),
      },
      {
        id: 10,
        title: 'Esperanza E[R]',
        category: 'Variables aleatorias',
        theory: 'La esperanza es el ingreso medio por cliente y mes bajo π.',
        formula: 'E[R] = ∑ r_i π_i',
        intuition: 'KPI financiero central del caso UASD.',
        resultKey: 'E[R]',
        result: formatMoney(rv.expectation),
      },
      {
        id: 11,
        title: 'Varianza y desviación',
        category: 'Variables aleatorias',
        theory: 'La varianza mide dispersión de ingresos entre planes.',
        formula: 'Var(R)=E[R²]−(E[R])²',
        intuition: 'Una base muy Premium eleva la media pero también puede cambiar el riesgo.',
        resultKey: 'Var(R), σ',
        result: `${formatMoney(rv.variance)} · σ=${formatMoney(rv.std)}`,
      },
      {
        id: 12,
        title: 'Campaña de upgrade (juego justo)',
        category: 'Variables aleatorias',
        theory: 'Comparar el costo de regalar un mes Premium frente al ingreso esperado.',
        formula: 'Δ = E[R] − (r_P − r_B)·π_B',
        intuition: 'Si Δ>0 la campaña no destruye valor esperado a 1 mes en este modelo simplificado.',
        resultKey: 'Δ 1m / 12m',
        result: `${formatMoney(rv.fairGameOneMonth)} / ${formatMoney(rv.fairGameTwelveMonths)}`,
      },
      {
        id: 13,
        title: 'Transformación Y=g(R)',
        category: 'Variables aleatorias',
        theory: 'Funciones de VA heredan una PMF inducida por la imagen de g.',
        formula: 'Y = log(1+R) (R>0), Y=0 si R=0',
        intuition: 'Útil para suavizar escalas tarifarias en modelos de riesgo.',
        resultKey: 'E[Y]',
        result: formatProb(y.expectation, 4),
      },
      {
        id: 14,
        title: 'Distribución conjunta p(i,j)',
        category: 'Conjunta',
        theory: 'La pareja (estado t, estado t+1) tiene masa π_i P_ij.',
        formula: 'p(i,j)=π_i P_ij',
        intuition: 'Cuantifica flujos simultáneos entre planes consecutivos.',
        resultKey: '∑p',
        result: formatProb(joint.joint.flat().reduce((a, b) => a + b, 0), 6),
      },
      {
        id: 15,
        title: 'Covarianza y correlación',
        category: 'Conjunta',
        theory: 'Mide dependencia lineal entre ingresos consecutivos R_t y R_{t+1}.',
        formula: 'Cov=E[R_t R_{t+1}]−E[R]², ρ=Cov/Var(R)',
        intuition: 'Retención alta implica ingresos más persistentes mes a mes.',
        resultKey: 'Cov, ρ',
        result: `${formatMoney(joint.covariance)} · ρ=${formatProb(joint.correlation, 4)}`,
      },
      {
        id: 16,
        title: 'Permanencia geométrica',
        category: 'Conjunta',
        theory: 'El tiempo de estancia en i es Geom(1−P_ii) bajo Markov de orden 1.',
        formula: 'E[T_i]=1/(1−P_ii)',
        intuition: 'Autolazos grandes ⇒ clientes permanecen más meses en el mismo plan.',
        resultKey: 'E[T]',
        result: joint.geometricMeans.map((t, i) => `${this.engine.stateLabels[i]}: ${formatProb(t, 2)}`).join(' · '),
      },
      {
        id: 17,
        title: 'Horas continuas H',
        category: 'Continua',
        theory: 'H|activo es mezcla de exponenciales según el plan.',
        formula: 'F_H(h)=∑_{i>0} w_i (1−e^{−λ_i h})',
        intuition: 'Premium usa la plataforma con mayor intensidad media.',
        resultKey: 'E[H], P(1<H≤3)',
        result: `${formatProb(hours.mean, 3)} h · ${formatProb(hours.intervalProb(1, 3), 3)}`,
      },
      {
        id: 18,
        title: 'Ley de los Grandes Números',
        category: 'Límite',
        theory: 'El promedio muestral de ingresos a lo largo de una trayectoria converge a E[R].',
        formula: 'R̄_t → E[R] c.s. (ergodicidad)',
        intuition: 'Con horizonte largo, una sola cuenta “promedia” el ingreso estacionario.',
        resultKey: 'E[R] teórico',
        result: formatMoney(this.lln().expectation),
      },
      {
        id: 19,
        title: 'Teorema del Límite Central',
        category: 'Límite',
        theory: 'Medias de n clientes i.i.d. se aproximan a Normal(μ, σ²/n).',
        formula: '√n (R̄_n − μ) ⇒ N(0,σ²)',
        intuition: 'Con n=30 la campana ya es usable para intervalos de confianza.',
        resultKey: 'Cobertura 95% (n=30)',
        result: formatProb(this.clt().find((p) => p.n === 30)?.coverage95 ?? 0, 3),
      },
      {
        id: 20,
        title: 'Monte Carlo y supuestos',
        category: 'Simulación',
        theory: 'El error L1 de la PMF empírica cae como O(N^{−1/2}); el orden 2 rompe Markov-1.',
        formula: '‖p̂_N − π‖_1 ≈ C N^{−1/2}; E[R]_ord2 ≠ E[R]_ord1',
        intuition: 'Más simulaciones afinan estimaciones; la memoria real puede sesgar el modelo.',
        resultKey: 'Pendiente log-log / ΔE[R]',
        result: `${formatProb(mc.logLogSlope, 3)} vs −0.5 · Δ=${formatMoney(o.eR2 - o.eR1)}`,
      },
    ];
  });

  constructor(
    private readonly engine: MarkovEngineService,
    private readonly mc: MonteCarloService,
  ) {}

  patchParams(partial: Partial<SimulationParams>): void {
    this.params.update((p) => ({ ...p, ...partial }));
  }

  restoreBaseCase(): void {
    this.params.set({ ...DEFAULT_PARAMS });
    this.pi0.set([...BASE_INITIAL]);
  }

  setTransitionCell(i: number, j: number, value: number): void {
    // Ajuste interactivo: modifica churn/reactivación de forma aproximada si se edita Premium→I o I→B
    if (i === 3 && j === 0) this.patchParams({ premiumChurn: Math.min(0.4, Math.max(0.01, value)) });
    if (i === 0 && j === 1) this.patchParams({ reactivation: Math.min(0.5, Math.max(0.01, value)) });
  }

  powered(t: number): Matrix {
    return matrixPower(this.P(), t);
  }

  toggleSidebar(force?: boolean): void {
    this.sidebarOpen.update((v) => (force == null ? !v : force));
  }
}
