import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChartConfiguration } from 'chart.js';
import { STATE_LABELS, STATE_COLORS } from '../../core/models/markov.models';
import {
  BatchSimConfig,
  BatchSimulationResult,
  DEFAULT_BATCH_CONFIG,
} from '../../core/models/export.models';
import { BatchSimulationService } from '../../core/services/batch-simulation.service';
import { ExportService } from '../../core/services/export.service';
import { SimulatorStore } from '../../core/services/simulator.store';
import { formatMoney } from '../../core/math/linear-algebra';
import { ChartCanvasComponent } from '../../shared/components/chart-canvas/chart-canvas.component';
import { FormulaBlockComponent } from '../../shared/components/formula-block/formula-block.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { UasdCrestComponent } from '../../shared/components/uasd-crest/uasd-crest.component';

@Component({
  selector: 'app-simulacion-page',
  standalone: true,
  imports: [
    DecimalPipe,
    FormsModule,
    ChartCanvasComponent,
    FormulaBlockComponent,
    KpiCardComponent,
    UasdCrestComponent,
  ],
  template: `
    <section class="space-y-6">
      <div class="panel p-5">
        <div class="flex flex-wrap items-start gap-4">
          <app-uasd-crest size="md" [showHint]="true" />
          <div class="min-w-0 flex-1">
            <h1 class="font-display text-3xl font-semibold text-[#002868]">
              Simulación & Exportación
            </h1>
            <p class="muted mt-1">
              Ejecute cohortes reproducibles, revise resultados y descargue datos (CSV/JSON) o un
              informe documental listo para la defensa.
            </p>
          </div>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-3">
        <div class="panel xl:col-span-1">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">Controles de simulación</h2>
            <p class="muted">Parámetros del lote</p>
          </div>
          <div class="space-y-3 p-5">
            <label class="block text-xs text-slate-500">
              Semilla
              <input class="field mt-1" type="number" [(ngModel)]="cfg.seed" />
            </label>
            <label class="block text-xs text-slate-500">
              Trayectorias
              <input class="field mt-1" type="number" min="10" max="5000" step="10" [(ngModel)]="cfg.trajectories" />
            </label>
            <label class="block text-xs text-slate-500">
              Pasos (meses)
              <input class="field mt-1" type="number" min="1" max="120" [(ngModel)]="cfg.steps" />
            </label>
            <label class="block text-xs text-slate-500">
              Modo de inicio
              <select class="field mt-1" [(ngModel)]="cfg.startMode">
                <option value="stationary">Estacionaria π*</option>
                <option value="initial">Inicial π(0)</option>
                <option value="fixed">Estado fijo</option>
              </select>
            </label>
            @if (cfg.startMode === 'fixed') {
              <label class="block text-xs text-slate-500">
                Estado inicial fijo
                <select class="field mt-1" [(ngModel)]="cfg.fixedStart">
                  @for (label of labels; track $index) {
                    <option [ngValue]="$index">{{ label }}</option>
                  }
                </select>
              </label>
            }

            <div class="flex flex-wrap gap-2 pt-2">
              <button type="button" class="btn-primary" [disabled]="running()" (click)="run()">
                {{ running() ? 'Simulando…' : 'Ejecutar simulación' }}
              </button>
              <button type="button" class="btn-secondary" (click)="syncFromTopbar()">
                Usar semilla/horizonte del panel
              </button>
            </div>

            @if (lastError()) {
              <p class="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {{ lastError() }}
              </p>
            }
          </div>
        </div>

        <div class="panel xl:col-span-2">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">Exportar resultados</h2>
            <p class="muted">Disponible después de ejecutar al menos una simulación</p>
          </div>
          <div class="grid gap-3 p-5 sm:grid-cols-2">
            <button type="button" class="btn-secondary justify-start" [disabled]="!result()" (click)="exportTrajectories()">
              Descargar trayectorias CSV
            </button>
            <button type="button" class="btn-secondary justify-start" [disabled]="!result()" (click)="exportMonthly()">
              Descargar cohorte mensual CSV
            </button>
            <button type="button" class="btn-secondary justify-start" [disabled]="!result()" (click)="exportJson()">
              Descargar datos JSON
            </button>
            <button type="button" class="btn-primary justify-start" [disabled]="!result()" (click)="exportDoc('html')">
              Exportar informe HTML
            </button>
            <button type="button" class="btn-primary justify-start sm:col-span-2" [disabled]="!result()" (click)="exportDoc('doc')">
              Exportar documento Word (.doc)
            </button>
          </div>
          <div class="border-t border-slate-100 px-5 py-4">
            <app-formula-block
              title="Qué incluye el documento"
              body="Portada UASD, parámetros, KPIs, matriz P, comparación teórica vs simulada, evolución mensual, muestra de trayectorias, mapa de 20 ejes y lectura ejecutiva. El HTML se puede abrir en el navegador e imprimir a PDF."
            />
          </div>
        </div>
      </div>

      @if (result(); as batch) {
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <app-kpi-card label="Trayectorias" [value]="'' + batch.config.trajectories" hint="Corridas del lote" />
          <app-kpi-card label="Ingreso medio simulado" [value]="money(batch.meanRevenue)" hint="Por trayectoria" />
          <app-kpi-card label="E[R] teórico" [value]="money(batch.theoreticalER)" hint="Referencia estacionaria" />
          <app-kpi-card label="Desvío σ" [value]="money(batch.stdRevenue)" hint="Dispersión entre trayectorias" />
        </div>

        <div class="grid gap-6 xl:grid-cols-2">
          <div class="panel">
            <div class="panel-header">
              <h2 class="font-display text-xl font-semibold text-[#002868]">Evolución de la cohorte</h2>
              <p class="muted">Proporción por plan a lo largo de los meses simulados</p>
            </div>
            <div class="p-4">
              <app-chart-canvas [config]="cohortChart()" height="300px" />
            </div>
          </div>
          <div class="panel">
            <div class="panel-header">
              <h2 class="font-display text-xl font-semibold text-[#002868]">Composición final vs π*</h2>
            </div>
            <div class="p-4">
              <app-chart-canvas [config]="shareChart()" height="300px" />
            </div>
          </div>
        </div>

        <div class="panel overflow-hidden">
          <div class="panel-header flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="font-display text-xl font-semibold text-[#002868]">Vista previa de trayectorias</h2>
              <p class="muted">Primeras 20 filas · total {{ batch.trajectoryRows.length }}</p>
            </div>
            <p class="text-xs text-slate-500">Generado: {{ generatedLabel() }}</p>
          </div>
          <div class="overflow-x-auto p-4">
            <table class="min-w-full text-sm">
              <thead>
                <tr class="text-left text-xs uppercase tracking-wide text-slate-400">
                  <th class="px-2 py-2">ID</th>
                  <th class="px-2 py-2">Inicio</th>
                  <th class="px-2 py-2">Final</th>
                  <th class="px-2 py-2">Ingreso medio</th>
                  <th class="px-2 py-2">Meses Premium</th>
                  <th class="px-2 py-2">Meses Inactivo</th>
                </tr>
              </thead>
              <tbody>
                @for (row of previewRows(); track row.id) {
                  <tr class="border-t border-slate-100">
                    <td class="px-2 py-2 tabular-nums">{{ row.id }}</td>
                    <td class="px-2 py-2">{{ row.startLabel }}</td>
                    <td class="px-2 py-2">{{ row.endLabel }}</td>
                    <td class="px-2 py-2 tabular-nums font-mono">{{ row.meanRevenue | number: '1.2-2' }}</td>
                    <td class="px-2 py-2 tabular-nums">{{ row.monthsPremium }}</td>
                    <td class="px-2 py-2 tabular-nums">{{ row.monthsInactive }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      } @else {
        <div class="panel p-8 text-center">
          <p class="font-display text-xl text-[#002868]">Aún no hay una simulación ejecutada</p>
          <p class="muted mt-2">Configure el lote y pulse «Ejecutar simulación» para habilitar exportaciones.</p>
        </div>
      }
    </section>
  `,
})
export class SimulacionPage implements OnInit {
  readonly store = inject(SimulatorStore);
  private readonly batchService = inject(BatchSimulationService);
  private readonly exporter = inject(ExportService);

  readonly labels = STATE_LABELS;
  readonly money = formatMoney;
  readonly running = signal(false);
  readonly lastError = signal('');
  readonly result = signal<BatchSimulationResult | null>(null);

  cfg: BatchSimConfig = { ...DEFAULT_BATCH_CONFIG };

  ngOnInit(): void {
    this.syncFromTopbar();
    this.run();
  }

  readonly previewRows = computed(() => this.result()?.trajectoryRows.slice(0, 20) ?? []);
  readonly generatedLabel = computed(() => {
    const iso = this.result()?.generatedAt;
    if (!iso) return '';
    return new Date(iso).toLocaleString('es-DO');
  });

  readonly cohortChart = computed((): ChartConfiguration => {
    const batch = this.result();
    if (!batch) return emptyChart();
    return {
      type: 'line',
      data: {
        labels: batch.monthlyCohort.map((m) => String(m.month)),
        datasets: [
          series('Inactivo', batch.monthlyCohort.map((m) => m.inactive), STATE_COLORS[0]),
          series('Básico', batch.monthlyCohort.map((m) => m.basic), STATE_COLORS[1]),
          series('Estándar', batch.monthlyCohort.map((m) => m.standard), STATE_COLORS[2]),
          series('Premium', batch.monthlyCohort.map((m) => m.premium), STATE_COLORS[3]),
        ],
      },
      options: {
        plugins: { legend: { position: 'bottom' } },
        scales: {
          x: { title: { display: true, text: 'mes' } },
          y: { min: 0, max: 1, title: { display: true, text: 'proporción' } },
        },
      },
    };
  });

  readonly shareChart = computed((): ChartConfiguration => {
    const batch = this.result();
    if (!batch) return emptyChart();
    return {
      type: 'bar',
      data: {
        labels: [...STATE_LABELS],
        datasets: [
          {
            label: 'π* teórica',
            data: batch.stationaryPi,
            backgroundColor: 'rgba(0,40,104,0.85)',
          },
          {
            label: 'Final simulado',
            data: batch.shareAtEnd,
            backgroundColor: 'rgba(29,78,216,0.45)',
          },
        ],
      },
      options: {
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { min: 0, max: 1 } },
      },
    };
  });

  syncFromTopbar(): void {
    this.cfg.seed = this.store.params().seed;
    this.cfg.steps = this.store.params().horizon;
  }

  run(): void {
    this.lastError.set('');
    this.running.set(true);
    try {
      const config: BatchSimConfig = {
        ...this.cfg,
        trajectories: clamp(Math.round(this.cfg.trajectories), 10, 5000),
        steps: clamp(Math.round(this.cfg.steps), 1, 120),
        seed: Math.round(this.cfg.seed) || 2026,
        fixedStart: clamp(Math.round(Number(this.cfg.fixedStart)), 0, 3),
      };
      this.cfg = { ...config };
      this.result.set(this.batchService.run(this.store.P(), this.store.pi0(), config));
    } catch (e) {
      this.lastError.set(e instanceof Error ? e.message : 'Error al simular');
    } finally {
      this.running.set(false);
    }
  }

  private reportInput() {
    const batch = this.result();
    if (!batch) throw new Error('Ejecute una simulación primero');
    return {
      batch,
      kpis: this.store.kpis(),
      axes: this.store.axes(),
      params: { ...this.store.params() },
    };
  }

  exportTrajectories(): void {
    const batch = this.result();
    if (batch) this.exporter.exportTrajectoriesCsv(batch);
  }

  exportMonthly(): void {
    const batch = this.result();
    if (batch) this.exporter.exportMonthlyCsv(batch);
  }

  exportJson(): void {
    try {
      this.exporter.exportJson(this.reportInput());
    } catch (e) {
      this.lastError.set(e instanceof Error ? e.message : 'Error al exportar');
    }
  }

  exportDoc(format: 'html' | 'doc'): void {
    try {
      this.exporter.exportDocument(this.reportInput(), format);
    } catch (e) {
      this.lastError.set(e instanceof Error ? e.message : 'Error al exportar documento');
    }
  }
}

function series(label: string, data: number[], color: string) {
  return {
    label,
    data,
    borderColor: color,
    pointRadius: 0,
    borderWidth: 2,
    tension: 0.2,
  };
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function emptyChart(): ChartConfiguration {
  return { type: 'bar', data: { labels: [], datasets: [] } };
}
