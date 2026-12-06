import { Component, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ChartConfiguration } from 'chart.js';
import { SimulatorStore } from '../../core/services/simulator.store';
import { ChartCanvasComponent } from '../../shared/components/chart-canvas/chart-canvas.component';
import { FormulaBlockComponent } from '../../shared/components/formula-block/formula-block.component';

@Component({
  selector: 'app-montecarlo-page',
  standalone: true,
  imports: [DecimalPipe, ChartCanvasComponent, FormulaBlockComponent],
  template: `
    <section class="space-y-6">
      <div>
        <h1 class="font-display text-3xl font-semibold text-[#002868]">LGN, TLC & Monte Carlo</h1>
        <p class="muted mt-1">Convergencia de trayectorias, normalidad asintótica y error L1 log-log</p>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h2 class="font-display text-xl font-semibold text-[#002868]">Ley de los Grandes Números</h2>
          <p class="muted">R̄_t → E[R] a lo largo de trayectorias simuladas (t = 1..500)</p>
        </div>
        <div class="p-4">
          <app-chart-canvas [config]="llnChart()" height="320px" />
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h2 class="font-display text-xl font-semibold text-[#002868]">Teorema del Límite Central</h2>
          <p class="muted">Histogramas de medias para n = 1, 5, 30 vs Normal(μ, σ²/n)</p>
        </div>
        <div class="grid gap-4 p-4 lg:grid-cols-3">
          @for (cfg of cltCharts(); track cfg.n) {
            <div>
              <p class="mb-2 text-sm font-semibold text-slate-700">
                n = {{ cfg.n }} · cobertura 95% = {{ cfg.coverage | number: '1.3-3' }}
              </p>
              <app-chart-canvas [config]="cfg.chart" height="240px" />
            </div>
          }
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-3">
        <div class="panel xl:col-span-2">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">Convergencia Monte Carlo (log-log)</h2>
            <p class="muted">Error L1 vs N · referencia O(N<sup>-1/2</sup>)</p>
          </div>
          <div class="p-4">
            <app-chart-canvas [config]="mcChart()" height="300px" />
          </div>
        </div>
        <div class="panel p-5 space-y-4">
          <app-formula-block
            title="Pendiente empírica"
            [formula]="slopeFormula()"
            body="El PRNG con semilla fija hace reproducibles las trayectorias, la LGN, el TLC y el barrido de N."
          />
          <app-formula-block
            title="Transformada inversa"
            formula="U~Unif(0,1),   X = F^{-1}(U)"
            body="Para estados discretos se acumula la fila P_i·; para horas, H = -ln(1-U)/λ."
          />
        </div>
      </div>
    </section>
  `,
})
export class MontecarloPage {
  readonly store = inject(SimulatorStore);

  readonly slopeFormula = computed(
    () => `slope ≈ ${this.store.mcConv().logLogSlope.toFixed(3)}  (teórica −0.5)`,
  );

  readonly llnChart = computed((): ChartConfiguration => {
    const lln = this.store.lln();
    const palette = ['#94a3b8', '#60a5fa', '#3b82f6', '#1d4ed8', '#1e3a8a', '#002868'];
    return {
      type: 'line',
      data: {
        labels: lln.steps.filter((_, i) => i % 5 === 0).map(String),
        datasets: [
          ...lln.paths.map((path, i) => ({
            label: `Trayectoria ${i + 1}`,
            data: path.filter((_, j) => j % 5 === 0),
            borderColor: palette[i % palette.length],
            pointRadius: 0,
            borderWidth: 1.5,
            tension: 0.15,
          })),
          {
            label: 'E[R]',
            data: lln.steps.filter((_, i) => i % 5 === 0).map(() => lln.expectation),
            borderColor: '#b91c1c',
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
          y: { title: { display: true, text: 'R̄_t' } },
        },
      },
    };
  });

  readonly cltCharts = computed(() => {
    return this.store.clt().map((panel) => {
      const bins = 24;
      const min = Math.min(...panel.samples);
      const max = Math.max(...panel.samples);
      const width = (max - min) / bins || 1;
      const counts = Array(bins).fill(0);
      panel.samples.forEach((x) => {
        const idx = Math.min(bins - 1, Math.floor((x - min) / width));
        counts[idx]++;
      });
      const dens = counts.map((c) => c / (panel.samples.length * width));
      const centers = counts.map((_, i) => min + (i + 0.5) * width);

      // Densidad normal teórica
      const mu = this.store.lln().expectation;
      const rv = this.store.rvBundle().rv;
      const se = rv.std / Math.sqrt(panel.n);
      const normal = centers.map((x) => {
        const z = (x - mu) / se;
        return Math.exp(-0.5 * z * z) / (se * Math.sqrt(2 * Math.PI));
      });

      const chart: ChartConfiguration = {
        type: 'bar',
        data: {
          labels: centers.map((c) => c.toFixed(0)),
          datasets: [
            {
              type: 'bar',
              label: 'Histograma',
              data: dens,
              backgroundColor: 'rgba(29,78,216,0.35)',
              borderWidth: 0,
            },
            {
              type: 'line',
              label: 'Normal teórica',
              data: normal,
              borderColor: '#002868',
              pointRadius: 0,
              borderWidth: 2,
            },
          ],
        },
        options: {
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } },
        },
      };

      return { n: panel.n, coverage: panel.coverage95, chart };
    });
  });

  readonly mcChart = computed((): ChartConfiguration => {
    const mc = this.store.mcConv();
    const ref = mc.nValues.map((n) => mc.l1Errors[0] * Math.sqrt(mc.nValues[0] / n));
    return {
      type: 'line',
      data: {
        labels: mc.nValues.map(String),
        datasets: [
          {
            label: 'Error L1 empírico',
            data: mc.l1Errors,
            borderColor: '#002868',
            backgroundColor: '#002868',
            pointRadius: 4,
            borderWidth: 2,
          },
          {
            label: 'Referencia O(N^{-1/2})',
            data: ref,
            borderColor: '#b91c1c',
            borderDash: [6, 4],
            pointRadius: 0,
            borderWidth: 2,
          },
        ],
      },
      options: {
        plugins: { legend: { position: 'bottom' } },
        scales: {
          x: {
            type: 'logarithmic',
            title: { display: true, text: 'N (log)' },
          },
          y: {
            type: 'logarithmic',
            title: { display: true, text: '‖p̂−π‖₁ (log)' },
          },
        },
      },
    };
  });
}
