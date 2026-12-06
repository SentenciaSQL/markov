import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  template: `
    <div class="kpi">
      <p class="label">{{ label }}</p>
      <p class="mt-2 font-display text-2xl font-semibold tabular-nums text-[#002868]">{{ value }}</p>
      @if (hint) {
        <p class="muted mt-1">{{ hint }}</p>
      }
    </div>
  `,
})
export class KpiCardComponent {
  @Input({ required: true }) label!: string;
  @Input({ required: true }) value!: string;
  @Input() hint = '';
}
