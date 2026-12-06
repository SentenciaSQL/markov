import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-formula-block',
  standalone: true,
  template: `
    <div class="space-y-2">
      @if (title) {
        <h3 class="font-display text-lg font-semibold text-[#002868]">{{ title }}</h3>
      }
      @if (formula) {
        <div class="prose-formula">{{ formula }}</div>
      }
      @if (body) {
        <p class="text-sm leading-relaxed text-slate-600">{{ body }}</p>
      }
    </div>
  `,
})
export class FormulaBlockComponent {
  @Input() title = '';
  @Input() formula = '';
  @Input() body = '';
}
