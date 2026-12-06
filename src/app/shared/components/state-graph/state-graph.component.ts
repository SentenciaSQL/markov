import { Component, Input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Matrix, STATE_COLORS, STATE_LABELS, STATE_SHORT } from '../../../core/models/markov.models';

interface NodePos {
  id: number;
  x: number;
  y: number;
  label: string;
  short: string;
  color: string;
}

@Component({
  selector: 'app-state-graph',
  standalone: true,
  imports: [DecimalPipe],
  template: `
    <div class="w-full overflow-x-auto">
      <svg viewBox="0 0 640 420" class="mx-auto h-auto w-full max-w-3xl" role="img" aria-label="Diagrama de transición de estados">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#475569"></path>
          </marker>
        </defs>

        <!-- Edges -->
        @for (e of edges; track e.key) {
          @if (e.self) {
            <path
              [attr.d]="e.d"
              fill="none"
              stroke="#64748b"
              [attr.stroke-width]="1 + e.w * 6"
              opacity="0.75"
            />
            <text [attr.x]="e.lx" [attr.y]="e.ly" class="fill-slate-600 text-[11px] font-mono">
              {{ e.w | number: '1.2-2' }}
            </text>
          } @else {
            <path
              [attr.d]="e.d"
              fill="none"
              stroke="#475569"
              [attr.stroke-width]="1 + e.w * 5"
              marker-end="url(#arrow)"
              opacity="0.8"
            />
            <text [attr.x]="e.lx" [attr.y]="e.ly" class="fill-slate-700 text-[11px] font-mono">
              {{ e.w | number: '1.2-2' }}
            </text>
          }
        }

        <!-- Nodes -->
        @for (n of nodes; track n.id) {
          <g>
            <circle [attr.cx]="n.x" [attr.cy]="n.y" r="34" [attr.fill]="n.color" opacity="0.95" />
            <circle [attr.cx]="n.x" [attr.cy]="n.y" r="34" fill="none" stroke="#fff" stroke-width="3" />
            <text [attr.x]="n.x" [attr.y]="n.y - 4" text-anchor="middle" class="fill-white text-sm font-semibold">
              {{ n.short }}
            </text>
            <text [attr.x]="n.x" [attr.y]="n.y + 14" text-anchor="middle" class="fill-white text-[10px]">
              {{ n.label }}
            </text>
          </g>
        }
      </svg>
      <p class="muted mt-2 text-center">
        Grosor de flecha ∝ P<sub>ij</sub>. Autolazos = retención. Colores por nivel de ingreso.
      </p>
    </div>
  `,
})
export class StateGraphComponent {
  @Input({ required: true }) set P(value: Matrix) {
    this._P = value;
    this.rebuild();
  }

  nodes: NodePos[] = [];
  edges: Array<{
    key: string;
    self: boolean;
    w: number;
    d: string;
    lx: number;
    ly: number;
  }> = [];

  private _P: Matrix = [];

  private rebuild(): void {
    const layout = [
      { x: 160, y: 110 },
      { x: 480, y: 110 },
      { x: 160, y: 310 },
      { x: 480, y: 310 },
    ];
    this.nodes = layout.map((p, i) => ({
      id: i,
      x: p.x,
      y: p.y,
      label: STATE_LABELS[i],
      short: STATE_SHORT[i],
      color: STATE_COLORS[i],
    }));

    const edges = [];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const w = this._P[i]?.[j] ?? 0;
        if (w < 0.03) continue;
        const a = this.nodes[i];
        const b = this.nodes[j];
        if (i === j) {
          const d = `M ${a.x + 20} ${a.y - 28} C ${a.x + 55} ${a.y - 75}, ${a.x - 55} ${a.y - 75}, ${a.x - 20} ${a.y - 28}`;
          edges.push({ key: `${i}-${j}`, self: true, w, d, lx: a.x, ly: a.y - 82 });
        } else {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const startX = a.x + ux * 36;
          const startY = a.y + uy * 36;
          const endX = b.x - ux * 40;
          const endY = b.y - uy * 40;
          const mx = (startX + endX) / 2 + (-uy) * 18;
          const my = (startY + endY) / 2 + ux * 18;
          const d = `M ${startX} ${startY} Q ${mx} ${my} ${endX} ${endY}`;
          edges.push({ key: `${i}-${j}`, self: false, w, d, lx: mx, ly: my - 4 });
        }
      }
    }
    this.edges = edges;
  }
}
