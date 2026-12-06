import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Matrix } from '../../../core/models/markov.models';

@Component({
  selector: 'app-matrix-table',
  standalone: true,
  imports: [DecimalPipe],
  template: `
    <div class="overflow-x-auto">
      <table class="min-w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th class="px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
              {{ corner }}
            </th>
            @for (col of columns; track col) {
              <th class="px-2 py-2 text-center text-xs font-semibold text-slate-500">{{ col }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of matrix; track $index; let i = $index) {
            <tr>
              <th class="px-2 py-2 text-left text-xs font-semibold text-slate-600">
                {{ rows[i] || i }}
              </th>
              @for (cell of row; track $index; let j = $index) {
                <td class="px-1 py-1">
                  @if (editable) {
                    <input
                      class="matrix-cell field w-20"
                      type="number"
                      min="0"
                      max="1"
                      step="0.01"
                      [value]="cell"
                      (change)="onEdit(i, j, $event)"
                    />
                  } @else {
                    <div
                      class="matrix-cell rounded-lg px-2 py-2"
                      [style.background]="heat(cell)"
                      [style.color]="cell > 0.45 ? '#fff' : '#0f172a'"
                    >
                      {{ cell | number: digits }}
                    </div>
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class MatrixTableComponent {
  @Input({ required: true }) matrix!: Matrix;
  @Input() rows: readonly string[] = [];
  @Input() columns: readonly string[] = [];
  @Input() corner = '';
  @Input() editable = false;
  @Input() digits = '1.3-3';
  @Input() heatMax = 1;
  @Output() cellChange = new EventEmitter<{ i: number; j: number; value: number }>();

  heat(value: number): string {
    const t = Math.min(1, Math.max(0, value / this.heatMax));
    const alpha = 0.08 + t * 0.72;
    return `rgba(0, 40, 104, ${alpha})`;
  }

  onEdit(i: number, j: number, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (Number.isFinite(value)) this.cellChange.emit({ i, j, value });
  }
}
