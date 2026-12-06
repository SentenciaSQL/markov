import { Component, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ChartConfiguration } from 'chart.js';
import { STATE_LABELS, STATE_REVENUE } from '../../core/models/markov.models';
import { SimulatorStore } from '../../core/services/simulator.store';
import { ChartCanvasComponent } from '../../shared/components/chart-canvas/chart-canvas.component';
import { FormulaBlockComponent } from '../../shared/components/formula-block/formula-block.component';
import { MatrixTableComponent } from '../../shared/components/matrix-table/matrix-table.component';

@Component({
  selector: 'app-variables-page',
  standalone: true,
  imports: [DecimalPipe, ChartCanvasComponent, FormulaBlockComponent, MatrixTableComponent],
  template: `
    <section class="space-y-6">
      <div>
        <h1 class="font-display text-3xl font-semibold text-[#002868]">Variables Aleatorias & Conjunta</h1>
        <p class="muted mt-1">PMF de R, momentos, campaña, p(i,j), permanencia y horas H</p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="kpi">
          <p class="label">E[R]</p>
          <p class="mt-2 font-display text-2xl tabular-nums text-[#002868]">
            {{ bundle().rv.expectation | number: '1.2-2' }} DOP
          </p>
        </div>
        <div class="kpi">
          <p class="label">Var(R)</p>
          <p class="mt-2 font-display text-2xl tabular-nums text-[#002868]">
            {{ bundle().rv.variance | number: '1.2-2' }}
          </p>
        </div>
        <div class="kpi">
          <p class="label">Cov(R_t, R_{{ 't+1' }})</p>
          <p class="mt-2 font-display text-2xl tabular-nums text-[#002868]">
            {{ bundle().joint.covariance | number: '1.2-2' }}
          </p>
        </div>
        <div class="kpi">
          <p class="label">ρ</p>
          <p class="mt-2 font-display text-2xl tabular-nums text-[#002868]">
            {{ bundle().joint.correlation | number: '1.4-4' }}
          </p>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-2">
        <div class="panel">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">PMF teórica vs empírica</h2>
          </div>
          <div class="p-4">
            <app-chart-canvas [config]="pmfChart()" height="300px" />
          </div>
        </div>
        <div class="panel">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">FDA discreta de R</h2>
          </div>
          <div class="p-4">
            <app-chart-canvas [config]="cdfRChart()" height="300px" />
          </div>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-2">
        <div class="panel">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">Heatmap P</h2>
          </div>
          <div class="p-4">
            <app-matrix-table [matrix]="store.P()" [rows]="labels" [columns]="labels" corner="P" />
          </div>
        </div>
        <div class="panel">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">Heatmap conjunta p(i,j)=π_i P_ij</h2>
          </div>
          <div class="p-4">
            <app-matrix-table
              [matrix]="bundle().joint.joint"
              [rows]="labels"
              [columns]="labels"
              corner="p"
              digits="1.4-4"
              [heatMax]="0.4"
            />
          </div>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-2">
        <div class="panel">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">FDA continua de horas H</h2>
            <p class="muted">
              Intervalo (1, 3] · KS = {{ store.empiricalHours().ks | number: '1.4-4' }}
            </p>
          </div>
          <div class="p-4">
            <app-chart-canvas [config]="hoursChart()" height="300px" />
          </div>
        </div>
        <div class="panel p-5 space-y-4">
          <app-formula-block
            title="Momentos y juego justo"
            formula="E[R]=∑ r_i π_i,   Var(R)=E[R²]-(E[R])²"
            [body]="campaignBody()"
          />
          <app-formula-block
            title="Permanencia geométrica"
            formula="T_i ~ Geom(1-P_ii),   E[T_i]=1/(1-P_ii)"
            body="Autolazos grandes alargan la estancia esperada en el plan."
          />
          <ul class="text-sm">
            @for (m of bundle().joint.geometricMeans; track $index) {
              <li class="flex justify-between border-b border-slate-100 py-1">
                <span>{{ labels[$index] }}</span>
                <span class="font-mono tabular-nums">{{ m | number: '1.2-2' }} meses</span>
              </li>
            }
          </ul>
          <app-formula-block
            title="Contraejemplo Cov=0 con dependencia"
            [formula]="counterFormula()"
            body="D simétrica en {{ '{' }}-2,-1,1,2{{ '}' }}: covarianza nula no implica independencia."
          />
        </div>
      </div>
    </section>
  `,
})
export class VariablesPage {
  readonly store = inject(SimulatorStore);
  readonly labels = STATE_LABELS;
  readonly revenues = STATE_REVENUE;
  readonly bundle = computed(() => this.store.rvBundle());

  readonly campaignBody = computed(() => {
    const rv = this.bundle().rv;
    return (
      `Campaña upgrade Básico→Premium (1 mes): Δ₁=${rv.fairGameOneMonth.toFixed(2)} DOP; ` +
      `a 12 meses Δ₁₂=${rv.fairGameTwelveMonths.toFixed(2)} DOP.`
    );
  });

  readonly counterFormula = computed(
    () => `Cov(D, D²)=${this.bundle().counter.cov.toFixed(4)} pero D y D² no son independientes`,
  );

  readonly pmfChart = computed((): ChartConfiguration => ({
    type: 'bar',
    data: {
      labels: this.revenues.map((r) => `${r}`),
      datasets: [
        {
          label: 'PMF teórica π',
          data: this.bundle().rv.pmf,
          backgroundColor: 'rgba(0,40,104,0.85)',
        },
        {
          label: 'PMF empírica',
          data: this.store.empiricalPmf(),
          backgroundColor: 'rgba(29,78,216,0.45)',
        },
      ],
    },
    options: {
      plugins: { legend: { position: 'bottom' } },
      scales: {
        x: { title: { display: true, text: 'R (DOP)' } },
        y: { title: { display: true, text: 'probabilidad' }, min: 0 },
      },
    },
  }));

  readonly cdfRChart = computed((): ChartConfiguration => {
    const { x, F } = this.bundle().cdfR;
    const xs: number[] = [];
    const ys: number[] = [];
    x.forEach((xi, i) => {
      if (i > 0) {
        xs.push(xi);
        ys.push(F[i - 1]);
      }
      xs.push(xi);
      ys.push(F[i]);
    });
    return {
      type: 'line',
      data: {
        labels: xs.map(String),
        datasets: [
          {
            label: 'F_R(r)',
            data: ys,
            borderColor: '#002868',
            stepped: true,
            pointRadius: 0,
            borderWidth: 2,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { title: { display: true, text: 'r' } },
          y: { min: 0, max: 1, title: { display: true, text: 'F_R' } },
        },
      },
    };
  });

  readonly hoursChart = computed((): ChartConfiguration => {
    const hours = this.bundle().hours;
    const hs = Array.from({ length: 81 }, (_, i) => i * 0.1);
    const F = hs.map((h) => hours.cdf(h));
    const samples = [...this.store.empiricalHours().samples].sort((a, b) => a - b);
    const emp = hs.map((h) => samples.filter((s) => s <= h).length / Math.max(1, samples.length));
    return {
      type: 'line',
      data: {
        labels: hs.map((h) => h.toFixed(1)),
        datasets: [
          {
            label: 'F_H(h) teórica',
            data: F,
            borderColor: '#002868',
            pointRadius: 0,
            borderWidth: 2,
          },
          {
            label: 'F_H empírica',
            data: emp,
            borderColor: '#3b82f6',
            borderDash: [4, 4],
            pointRadius: 0,
            borderWidth: 1.5,
          },
          {
            label: 'Masa acumulada tras h=1 (ref. intervalo)',
            data: hs.map((h) => (h >= 1 && h <= 3 ? hours.cdf(h) : NaN)),
            borderColor: 'rgba(29,78,216,0.35)',
            backgroundColor: 'rgba(29,78,216,0.12)',
            pointRadius: 0,
            borderWidth: 0,
            fill: false,
          },
        ],
      },
      options: {
        plugins: { legend: { position: 'bottom' } },
        scales: {
          x: { title: { display: true, text: 'h (horas)' } },
          y: { min: 0, max: 1, title: { display: true, text: 'FDA' } },
        },
      },
    };
  });
}
