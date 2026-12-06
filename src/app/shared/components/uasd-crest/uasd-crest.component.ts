import { Component, Input, signal } from '@angular/core';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-uasd-crest',
  standalone: true,
  imports: [NgClass],
  template: `
    @if (!failed()) {
      <img
        [src]="currentSrc()"
        alt="Escudo de la Universidad Autónoma de Santo Domingo"
        [ngClass]="sizeClass"
        class="rounded-full border border-slate-200 bg-white object-cover shadow-sm"
        (error)="onError()"
      />
    } @else {
      <div
        [ngClass]="sizeClass"
        class="flex flex-col items-center justify-center rounded-full border border-dashed border-blue-300 bg-uasd-mist px-2 text-center"
        [title]="hint"
      >
        <span
          class="text-[10px] font-bold uppercase tracking-wide text-[#002868]"
          >UASD</span
        >
        @if (showHint) {
          <span
            class="mt-1 hidden text-[9px] leading-tight text-slate-500 sm:block"
            >public/images/</span
          >
        }
      </div>
    }
  `,
})
export class UasdCrestComponent {
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() showHint = false;

  readonly failed = signal(false);
  /**
   * Orden de carga:
   * 1) JPG oficial del usuario
   * 2) PNG
   * 3) SVG placeholder del repo
   */
  private readonly candidates = [
    'images/escudo-uasd.jpg',
    'images/escudo-uasd.png',
    'images/escudo-uasd.svg',
  ];
  private index = 0;
  readonly currentSrc = signal(this.candidates[0]);
  readonly hint = 'Coloque .jpg o .png en public/images/';

  get sizeClass(): string {
    switch (this.size) {
      case 'sm':
        return 'h-10 w-10';
      case 'lg':
        return 'h-21 w-20';
      default:
        return 'h-15 w-14';
    }
  }

  onError(): void {
    this.index += 1;
    if (this.index < this.candidates.length) {
      this.currentSrc.set(this.candidates[this.index]);
      return;
    }
    this.failed.set(true);
  }
}
