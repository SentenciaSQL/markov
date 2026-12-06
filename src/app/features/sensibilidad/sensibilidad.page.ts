import { Component, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChartConfiguration } from 'chart.js';
import { SimulatorStore } from '../../core/services/simulator.store';
import { MarkovEngineService } from '../../core/math/markov-engine.service';
import { ChartCanvasComponent } from '../../shared/components/chart-canvas/chart-canvas.component';
import { FormulaBlockComponent } from '../../shared/components/formula-block/formula-block.component';
import { MatrixTableComponent } from '../../shared/components/matrix-table/matrix-table.component';

@Component({
  selector: 'app-sensibilidad-page',
  standalone: true,
  imports: [
    DecimalPipe,
    FormsModule,
    ChartCanvasComponent,
    FormulaBlockComponent,
    MatrixTableComponent,
  ],
  template: `
    <section class="space-y-6">
      <div>
        <h1 class="font-display text-3xl font-semibold text-[#002868]">Sensibilidad & Supuestos</h1>
        <p class="muted mt-1">Impacto del churn Premium, reactivación y ruptura Markov orden 1 vs 2</p>
      </div>

      <div class="grid gap-6 xl:grid-cols-3">
        <div class="panel xl:col-span-2">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">Curva de sensibilidad E[R] vs P<sub>PI</sub></h2>
          </div>
          <div class="p-4">
            <app-chart-canvas [config]="sensChart()" height="300px" />
          </div>
        </div>
        <div class="panel p-5 space-y-4">
          <label class="block text-xs text-slate-500">
            Churn Premium actual
            <input
              class="field mt-1"
              type="range"
              min="0.02"
              max="0.25"
              step="0.01"
              [ngModel]="store.params().premiumChurn"
              (ngModelChange)="store.patchParams({ premiumChurn: +$event })"
            />
            <span class="tabular-nums">{{ store.params().premiumChurn | number: '1.2-2' }}</span>
          </label>
          <label class="block text-xs text-slate-500">
            Reactivación
            <input
              class="field mt-1"
              type="range"
              min="0.05"
              max="0.4"
              step="0.01"
              [ngModel]="store.params().reactivation"
              (ngModelChange)="store.patchParams({ reactivation: +$event })"
            />
            <span class="tabular-nums">{{ store.params().reactivation | number: '1.2-2' }}</span>
          </label>
          <app-formula-block
            title="Intuición"
            formula="∂E[R]/∂P_PI < 0"
            body="Subir la fuga Premium reduce la masa estacionaria en el plan de mayor tarifa y, con ello, el ingreso esperado."
          />
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-2">
        <div class="panel">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">Orden 1 vs memoria de orden 2</h2>
          </div>
          <div class="p-4">
            <app-chart-canvas [config]="orderChart()" height="280px" />
          </div>
          <div class="border-t border-slate-100 px-5 py-4 text-sm text-slate-600">
            Retención Premium orden 1 = {{ order().order1 | number: '1.3-3' }} ·
            efectiva orden 2 = {{ order().order2 | number: '1.3-3' }} ·
            ΔE[R] = {{ order().eR2 - order().eR1 | number: '1.2-2' }} DOP
          </div>
        </div>
        <div class="panel p-5 space-y-4">
          <app-formula-block
            title="Ruptura del supuesto de Markov"
            formula="P(X_{{ '{' }}t+1{{ '}' }}|X_t,X_{{ '{' }}t-1{{ '}' }}) ≠ P(X_{{ '{' }}t+1{{ '}' }}|X_t)"
            body="Si permanecer dos meses seguidos en Premium aumenta la retención (inercia), el modelo de orden 1 subestima E[R]. El simulador contrasta ambas dinámicas."
          />
          <app-formula-block
            title="Cadenas especiales"
            formula="periódica / absorbente / escalera regular"
            body="La periódica no tiene límite puntual único; la absorbente atrapa masa; la escalera sí es regular."
          />
        </div>
      </div>

      <div class="grid gap-6 lg:grid-cols-3">
        <div class="panel p-4">
          <p class="label mb-2">Periódica (k no existe)</p>
          <app-matrix-table [matrix]="examples.periodic.P" corner="P" digits="1.0-0" />
          <p class="muted mt-2">k = {{ examples.periodic.k ?? '∅' }}</p>
        </div>
        <div class="panel p-4">
          <p class="label mb-2">Absorbente</p>
          <app-matrix-table [matrix]="examples.absorbing.P" corner="P" digits="1.1-1" />
          <p class="muted mt-2">k = {{ examples.absorbing.k ?? '∅' }}</p>
        </div>
        <div class="panel p-4">
          <p class="label mb-2">Escalera regular</p>
          <app-matrix-table [matrix]="examples.ladder.P" corner="P" digits="1.2-2" />
          <p class="muted mt-2">k = {{ examples.ladder.k }}</p>
        </div>
      </div>
    </section>
  `,
})
export class SensibilidadPage {
  readonly store = inject(SimulatorStore);
  private readonly engine = inject(MarkovEngineService);
  readonly examples = this.engine.regularityExamples();
  readonly order = computed(() => this.store.orderCompare());

  readonly sensChart = computed((): ChartConfiguration => {
    const s = this.store.sensitivity();
    return {
      type: 'line',
      data: {
        labels: s.map((p) => p.churn.toFixed(2)),
        datasets: [
          {
            label: 'E[R] estacionario',
            data: s.map((p) => p.eR),
            borderColor: '#002868',
            backgroundColor: 'rgba(29,78,216,0.15)',
            fill: true,
            tension: 0.25,
            pointRadius: 3,
            borderWidth: 2,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { title: { display: true, text: 'P_PI (churn Premium)' } },
          y: { title: { display: true, text: 'E[R] (DOP)' } },
        },
      },
    };
  });

  readonly orderChart = computed((): ChartConfiguration => {
    const o = this.order();
    return {
      type: 'bar',
      data: {
        labels: ['E[R] orden 1', 'E[R] orden 2', 'Retención P→P (1)', 'Retención P→P (2)'],
        datasets: [
          {
            label: 'Comparativa',
            data: [o.eR1, o.eR2, o.order1 * 1000, o.order2 * 1000],
            backgroundColor: ['#002868', '#1d4ed8', '#93c5fd', '#60a5fa'],
          },
        ],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const i = ctx.dataIndex;
                const v = Number(ctx.raw);
                return i < 2 ? `${v.toFixed(2)} DOP` : `${(v / 1000).toFixed(3)} (retención)`;
              },
            },
          },
        },
        scales: {
          y: {
            title: {
              display: true,
              text: 'E[R] (DOP) · retención×1000',
            },
          },
        },
      },
    };
  });
}
