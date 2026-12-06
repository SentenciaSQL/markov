import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SimulatorStore } from '../../../core/services/simulator.store';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [FormsModule],
  template: `
    <header class="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div class="flex flex-wrap items-center gap-3 px-4 py-3 lg:px-6">
        <button type="button" class="btn-secondary lg:hidden" (click)="store.toggleSidebar()">
          Menú
        </button>

        <div class="min-w-0 flex-1">
          <p class="label">Panel rápido de simulación</p>
          <p class="truncate text-sm text-slate-600">
            Controles globales reactivos (Signals) · Caso streaming UASD
          </p>
        </div>

        <div class="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-end">
          <label class="block text-xs text-slate-500">
            Semilla
            <input
              class="field mt-1"
              type="number"
              [ngModel]="store.params().seed"
              (ngModelChange)="store.patchParams({ seed: +$event || 2026 })"
            />
          </label>
          <label class="block text-xs text-slate-500">
            Horizonte t
            <input
              class="field mt-1"
              type="number"
              min="1"
              max="60"
              [ngModel]="store.params().horizon"
              (ngModelChange)="store.patchParams({ horizon: clamp(+$event, 1, 60) })"
            />
          </label>
          <label class="block text-xs text-slate-500">
            Cohorte N
            <input
              class="field mt-1"
              type="number"
              min="100"
              max="50000"
              step="100"
              [ngModel]="store.params().cohortSize"
              (ngModelChange)="store.patchParams({ cohortSize: clamp(+$event, 100, 50000) })"
            />
          </label>
          <button type="button" class="btn-primary col-span-2 sm:col-span-1" (click)="store.restoreBaseCase()">
            Restaurar Caso Base UASD
          </button>
        </div>
      </div>
    </header>
  `,
})
export class TopbarComponent {
  readonly store = inject(SimulatorStore);

  clamp(v: number, min: number, max: number): number {
    if (!Number.isFinite(v)) return min;
    return Math.min(max, Math.max(min, v));
  }
}
