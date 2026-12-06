import { Component, computed, inject, signal } from '@angular/core';
import { SimulatorStore } from '../../core/services/simulator.store';
import { FormulaBlockComponent } from '../../shared/components/formula-block/formula-block.component';
import { UasdCrestComponent } from '../../shared/components/uasd-crest/uasd-crest.component';

@Component({
  selector: 'app-ejes-page',
  standalone: true,
  imports: [FormulaBlockComponent, UasdCrestComponent],
  template: `
    <section class="space-y-6">
      <div class="panel p-5">
        <div class="flex flex-wrap items-center gap-4">
          <app-uasd-crest size="md" [showHint]="true" />
          <div>
            <h1 class="font-display text-3xl font-semibold text-[#002868]">Mapa de los 20 Ejes</h1>
            <p class="muted mt-1">
              Matriz curricular interactiva: teoría, fórmula, intuición y resultado numérico del caso UASD
            </p>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="btn-secondary"
          [class.ring-2]="filter() === 'all'"
          [class.ring-blue-200]="filter() === 'all'"
          (click)="filter.set('all')"
        >
          Todos
        </button>
        @for (c of categories(); track c) {
          <button
            type="button"
            class="btn-secondary"
            [class.ring-2]="filter() === c"
            [class.ring-blue-200]="filter() === c"
            (click)="filter.set(c)"
          >
            {{ c }}
          </button>
        }
      </div>

      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        @for (axis of filtered(); track axis.id) {
          <button
            type="button"
            class="panel p-4 text-left transition hover:border-blue-300 hover:shadow-panel"
            [class.ring-2]="selected() === axis.id"
            [class.ring-[#002868]]="selected() === axis.id"
            (click)="selected.set(axis.id)"
          >
            <p class="label">Eje {{ axis.id }} · {{ axis.category }}</p>
            <h2 class="mt-2 font-display text-lg font-semibold text-[#002868]">{{ axis.title }}</h2>
            <p class="mt-2 line-clamp-2 text-sm text-slate-600">{{ axis.intuition }}</p>
            <p class="mt-3 font-mono text-xs tabular-nums text-[#1d4ed8]">{{ axis.result }}</p>
          </button>
        }
      </div>

      @if (active(); as a) {
        <div class="panel p-6">
          <p class="label">Detalle del eje {{ a.id }}</p>
          <h2 class="mt-2 font-display text-2xl font-semibold text-[#002868]">{{ a.title }}</h2>
          <div class="mt-5 grid gap-5 lg:grid-cols-2">
            <app-formula-block title="Explicación teórica" [body]="a.theory" [formula]="a.formula" />
            <div class="space-y-3">
              <app-formula-block title="Intuición del caso" [body]="a.intuition" />
              <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p class="label">{{ a.resultKey }}</p>
                <p class="mt-2 font-mono text-sm tabular-nums text-[#002868]">{{ a.result }}</p>
              </div>
            </div>
          </div>
        </div>
      }
    </section>
  `,
})
export class EjesPage {
  readonly store = inject(SimulatorStore);
  readonly filter = signal('all');
  readonly selected = signal(1);

  readonly categories = computed(() =>
    [...new Set(this.store.axes().map((a) => a.category))],
  );

  readonly filtered = computed(() => {
    const f = this.filter();
    return this.store.axes().filter((a) => f === 'all' || a.category === f);
  });

  readonly active = computed(
    () => this.store.axes().find((a) => a.id === this.selected()) ?? this.store.axes()[0],
  );
}
