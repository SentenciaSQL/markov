import { Component, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SimulatorStore } from '../../../core/services/simulator.store';
import { UasdCrestComponent } from '../uasd-crest/uasd-crest.component';

interface NavItem {
  path: string;
  label: string;
  hint: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgClass, UasdCrestComponent],
  template: `
    <aside
      class="fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white/95 backdrop-blur transition-transform duration-300 lg:translate-x-0"
      [ngClass]="store.sidebarOpen() ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex items-start gap-3 border-b border-slate-100 px-5 py-5">
        <app-uasd-crest size="md" [showHint]="true" />
        <div>
          <p class="font-display text-base font-semibold leading-tight text-[#002868]">
            UASD · Maestría en Ciencia de Datos e IA
          </p>
          <p class="mt-1 text-xs leading-snug text-slate-500">
            Proyecto Final 1: Procesos de Markov
          </p>
        </div>
      </div>

      <nav class="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        @for (item of items; track item.path) {
          <a
            [routerLink]="item.path"
            routerLinkActive="bg-uasd-mist text-[#002868] ring-1 ring-blue-100"
            class="group flex items-start gap-3 rounded-xl px-3 py-3 text-sm text-slate-600 transition hover:bg-slate-50"
            (click)="store.toggleSidebar(false)"
          >
            <span class="mt-0.5 text-[#1d4ed8]">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" class="h-5 w-5">
                <path stroke-linecap="round" stroke-linejoin="round" [attr.d]="icons[item.path]" />
              </svg>
            </span>
            <span>
              <span class="block font-semibold">{{ item.label }}</span>
              <span class="mt-0.5 block text-xs text-slate-400">{{ item.hint }}</span>
            </span>
          </a>
        }
      </nav>

      <div class="border-t border-slate-100 px-5 py-4 text-xs text-slate-400">
        Caso base streaming · semilla {{ store.params().seed }}
      </div>
    </aside>

    @if (store.sidebarOpen()) {
      <button
        type="button"
        class="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
        aria-label="Cerrar menú"
        (click)="store.toggleSidebar(false)"
      ></button>
    }
  `,
})
export class SidebarComponent {
  readonly store = inject(SimulatorStore);

  readonly icons: Record<string, string> = {
    '/resumen': 'M4 6h16M4 12h10M4 18h14',
    '/dinamica': 'M3 12c2-6 6-9 9-9s7 3 9 9-6 9-9 9-7-3-9-9z',
    '/variables': 'M4 19V5m0 14h16M8 15l3-4 3 2 4-6',
    '/montecarlo': 'M5 19l5-8 4 4 5-9',
    '/sensibilidad': 'M4 12h4l3-7 3 14 3-7h3',
    '/ejes': 'M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z',
    '/simulacion': 'M12 3v12m0 0l-4-4m4 4l4-4M4 19h16',
  };

  readonly items: NavItem[] = [
    { path: '/resumen', label: 'Resumen & Simulador', hint: 'KPIs, matriz P y grafo' },
    { path: '/dinamica', label: 'Dinámica & Estacionaria', hint: 'π(t), mezcla y olvido' },
    { path: '/variables', label: 'Variables Aleatorias & Conjunta', hint: 'PMF, covarianza y H' },
    { path: '/montecarlo', label: 'LGN, TLC & Monte Carlo', hint: 'Convergencia y normalidad' },
    { path: '/sensibilidad', label: 'Sensibilidad & Supuestos', hint: 'Churn y orden 2' },
    { path: '/ejes', label: 'Mapa de los 20 Ejes', hint: 'Matriz curricular interactiva' },
    { path: '/simulacion', label: 'Simulación & Exportación', hint: 'Lotes, CSV/JSON e informe' },
  ];
}
