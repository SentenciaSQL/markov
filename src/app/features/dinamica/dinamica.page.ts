import { Component, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ChartConfiguration } from 'chart.js';
import { STATE_COLORS, STATE_LABELS } from '../../core/models/markov.models';
import { SimulatorStore } from '../../core/services/simulator.store';
import { ChartCanvasComponent } from '../../shared/components/chart-canvas/chart-canvas.component';
import { FormulaBlockComponent } from '../../shared/components/formula-block/formula-block.component';
import { MatrixTableComponent } from '../../shared/components/matrix-table/matrix-table.component';

@Component({
  selector: 'app-dinamica-page',
  standalone: true,
  imports: [DecimalPipe, ChartCanvasComponent, FormulaBlockComponent, MatrixTableComponent],
  template: `
    <section class="space-y-6">
      <div>
        <h1 class="font-display text-3xl font-semibold text-[#002868]">Dinámica & Estacionaria</h1>
        <p class="muted mt-1">Evolución π(t)=π(0)P^t, mezcla, retornos y olvido del inicio</p>
      </div>

      <div class="grid gap-6 xl:grid-cols-2">
        <div class="panel">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">Evolución temporal π(t)</h2>
            <p class="muted">Líneas punteadas = π estacionaria · vertical = t_mix</p>
          </div>
          <div class="p-4">
            <app-chart-canvas [config]="piChart()" height="320px" />
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">Olvido del estado inicial</h2>
            <p class="muted">Trayectorias de π_Premium desde inicios puros</p>
          </div>
          <div class="p-4">
            <app-chart-canvas [config]="forgetChart()" height="320px" />
          </div>
        </div>
      </div>

      <div class="grid gap-6 lg:grid-cols-3">
        <div class="panel p-5 lg:col-span-2">
          <app-formula-block
            title="Sistema estacionario"
            formula="π(P − I) = 0,   ∑_i π_i = 1"
            body="Se resuelve por eliminación gaussiana con pivoteo parcial. La última fila se sustituye por la restricción de normalización para obtener la solución única."
          />
          <div class="mt-4">
            <app-matrix-table
              [matrix]="[store.stationary().pi]"
              [rows]="['π*']"
              [columns]="labels"
              corner="vector"
            />
          </div>
        </div>
        <div class="panel p-5 space-y-3">
          <p class="label">Métricas de mezcla</p>
          <p class="font-display text-3xl font-semibold tabular-nums text-[#002868]">
            {{ store.stationary().mixingTime }}
            <span class="text-base font-sans font-medium text-slate-500">meses</span>
          </p>
          <p class="text-sm text-slate-600">
            Primer t con d<sub>TV</sub>(π(t), π) ≤ 0.01. d<sub>TV</sub> final =
            {{ store.stationary().totalVariationSeries.at(-1)! | number: '1.4-4' }}.
          </p>
          <p class="label mt-4">Tiempos medios de retorno</p>
          <ul class="space-y-1 text-sm">
            @for (t of store.stationary().meanReturnTimes; track $index) {
              <li class="flex justify-between gap-2 border-b border-slate-100 py-1">
                <span>{{ labels[$index] }}</span>
                <span class="tabular-nums font-mono">{{ t | number: '1.2-2' }}</span>
              </li>
            }
          </ul>
        </div>
      </div>

      <div class="panel p-5">
        <app-formula-block
          title="Regularidad e intuición"
          formula="t_mix(ε) = min{{ '{' }} t : (1/2)∑|π(t)_i − π_i| ≤ ε {{ '}' }}"
          body="Aunque π(0) cambie, tras el tiempo de mezcla las cuatro curvas Premium convergen al mismo π_Premium: el proceso 'olvida' el arranque. Cadenas periódicas o absorbentes (véase Sensibilidad) no gozan de esta regularidad."
        />
      </div>
    </section>
  `,
})
export class DinamicaPage {
  readonly store = inject(SimulatorStore);
  readonly labels = STATE_LABELS;

  readonly piChart = computed((): ChartConfiguration => {
    const path = this.store.trajectory();
    const pi = this.store.stationary().pi;
    const mix = this.store.stationary().mixingTime;
    const labels = path.map((_, t) => String(t));
    return {
      type: 'line',
      data: {
        labels,
        datasets: [
          ...STATE_LABELS.map((name, i) => ({
            label: name,
            data: path.map((v) => v[i]),
            borderColor: STATE_COLORS[i],
            backgroundColor: STATE_COLORS[i],
            tension: 0.25,
            pointRadius: 0,
            borderWidth: 2,
          })),
          ...pi.map((value, i) => ({
            label: `π* ${STATE_LABELS[i]}`,
            data: path.map(() => value),
            borderColor: STATE_COLORS[i],
            borderDash: [6, 4],
            pointRadius: 0,
            borderWidth: 1.5,
          })),
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { mode: 'index', intersect: false },
          annotation: {
            annotations: {
              mixingTime: {
                type: 'line',
                xMin: mix,
                xMax: mix,
                borderColor: '#b91c1c',
                borderWidth: 2,
                borderDash: [4, 4],
                label: {
                  display: true,
                  content: `t_mix=${mix}`,
                  position: 'start',
                  backgroundColor: '#b91c1c',
                  color: '#fff',
                },
              },
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: 't (meses)' },
            grid: { color: 'rgba(148,163,184,0.2)' },
          },
          y: {
            min: 0,
            max: 1,
            title: { display: true, text: 'π(t)' },
            grid: { color: 'rgba(148,163,184,0.2)' },
          },
        },
      },
    } as ChartConfiguration;
  });

  readonly forgetChart = computed((): ChartConfiguration => {
    const forget = this.store.forget();
    const piP = this.store.stationary().pi[3];
    const labels = forget.series[0].map((_, t) => String(t));
    const palette = ['#94a3b8', '#60a5fa', '#2563eb', '#002868'];
    return {
      type: 'line',
      data: {
        labels,
        datasets: [
          ...forget.starts.map((name, i) => ({
            label: name,
            data: forget.series[i],
            borderColor: palette[i],
            tension: 0.25,
            pointRadius: 0,
            borderWidth: 2,
          })),
          {
            label: 'π_Premium',
            data: labels.map(() => piP),
            borderColor: '#002868',
            borderDash: [6, 4],
            pointRadius: 0,
            borderWidth: 2,
          },
        ],
      },
      options: {
        plugins: { legend: { position: 'bottom' } },
        scales: {
          x: { title: { display: true, text: 't' } },
          y: { min: 0, max: 1, title: { display: true, text: 'P(Premium)' } },
        },
      },
    };
  });
}
