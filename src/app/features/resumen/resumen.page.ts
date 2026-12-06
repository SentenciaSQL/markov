import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { STATE_LABELS, STATE_SHORT } from '../../core/models/markov.models';
import { SimulatorStore } from '../../core/services/simulator.store';
import { FormulaBlockComponent } from '../../shared/components/formula-block/formula-block.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { MatrixTableComponent } from '../../shared/components/matrix-table/matrix-table.component';
import { StateGraphComponent } from '../../shared/components/state-graph/state-graph.component';
import { UasdCrestComponent } from '../../shared/components/uasd-crest/uasd-crest.component';

@Component({
  selector: 'app-resumen-page',
  standalone: true,
  imports: [
    FormsModule,
    DecimalPipe,
    FormulaBlockComponent,
    KpiCardComponent,
    MatrixTableComponent,
    StateGraphComponent,
    UasdCrestComponent,
  ],
  template: `
    <section class="space-y-6">
      <div class="panel overflow-hidden">
        <div class="relative bg-gradient-to-br from-[#002868] via-[#0b3a8a] to-[#1d4ed8] px-6 py-8 text-white">
          <div class="absolute inset-0 opacity-30"
               style="background-image: radial-gradient(circle at 20% 20%, white 0.8px, transparent 1px); background-size: 18px 18px;"></div>
          <div class="relative flex flex-wrap items-center gap-5">
            <app-uasd-crest size="lg" [showHint]="true" />
            <div class="max-w-3xl">
              <p class="text-xs font-semibold uppercase tracking-[0.2em] text-blue-100">Resumen ejecutivo</p>
              <h1 class="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">
                UASD · Simulador de Variables Aleatorias y Procesos de Markov
              </h1>
              <p class="mt-3 max-w-2xl text-sm text-blue-50/90 sm:text-base">
                Plataforma interactiva del Proyecto Final 1 (Maestría en Ciencia de Datos e IA) basada en el cuaderno
                <span class="font-mono">markov_streaming</span>: transición entre planes, ingreso R, convergencia y Monte Carlo.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        @for (k of store.kpis(); track k.label) {
          <app-kpi-card [label]="k.label" [value]="k.value" [hint]="k.hint" />
        }
      </div>

      <div class="grid gap-6 xl:grid-cols-2">
        <div class="panel">
          <div class="panel-header flex items-center justify-between gap-3">
            <div>
              <h2 class="font-display text-xl font-semibold text-[#002868]">Matriz de transición P</h2>
              <p class="muted">Estocástica por filas · editable vía churn Premium y reactivación</p>
            </div>
          </div>
          <div class="space-y-4 p-5">
            <app-matrix-table
              [matrix]="store.P()"
              [rows]="labels"
              [columns]="shorts"
              corner="i \\ j"
              [editable]="false"
            />
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block text-xs text-slate-500">
                Churn Premium → Inactivo (P<sub>PI</sub>)
                <input
                  class="field mt-1"
                  type="range"
                  min="0.02"
                  max="0.25"
                  step="0.01"
                  [ngModel]="store.params().premiumChurn"
                  (ngModelChange)="store.patchParams({ premiumChurn: +$event })"
                />
                <span class="tabular-nums text-slate-700">{{ store.params().premiumChurn | number: '1.2-2' }}</span>
              </label>
              <label class="block text-xs text-slate-500">
                Reactivación Inactivo → Básico
                <input
                  class="field mt-1"
                  type="range"
                  min="0.05"
                  max="0.4"
                  step="0.01"
                  [ngModel]="store.params().reactivation"
                  (ngModelChange)="store.patchParams({ reactivation: +$event })"
                />
                <span class="tabular-nums text-slate-700">{{ store.params().reactivation | number: '1.2-2' }}</span>
              </label>
            </div>
            <app-formula-block
              title="Validación estocástica"
              formula="P_ij ≥ 0,  ∑_j P_ij = 1  (por cada fila i)"
              body="El motor TypeScript rechaza matrices no estocásticas y renormaliza los ajustes de churn/reactivación para preservar la interpretación probabilística."
            />
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h2 class="font-display text-xl font-semibold text-[#002868]">Diagrama de estados</h2>
            <p class="muted">Grafo dirigido ponderado por P_ij</p>
          </div>
          <div class="p-5">
            <app-state-graph [P]="store.P()" />
          </div>
        </div>
      </div>

      <div class="panel p-5">
        <app-formula-block
          title="Lectura del caso base"
          formula="π(t) = π(0) P^t → π*,   R ∈ {{ '{' }}0,299,599,999{{ '}' }}"
          [body]="summary()"
        />
      </div>
    </section>
  `,
})
export class ResumenPage {
  readonly store = inject(SimulatorStore);
  readonly labels = STATE_LABELS;
  readonly shorts = STATE_SHORT;

  readonly summary = computed(() => {
    const pi = this.store.stationary().pi;
    return (
      `Con semilla ${this.store.params().seed}, horizonte ${this.store.params().horizon} y N=${this.store.params().cohortSize}, ` +
      `la cadena converge a π≈[${pi.map((x) => x.toFixed(3)).join(', ')}] ` +
      `en ~${this.store.stationary().mixingTime} meses. El ingreso estacionario E[R] es el KPI financiero del simulador.`
    );
  });
}

