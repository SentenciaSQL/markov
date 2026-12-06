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
        <span class="text-[10px] font-bold uppercase tracking-wide text-[#002868]">UASD</span>
        @if (showHint) {
          <span class="mt-1 hidden text-[9px] leading-tight text-slate-500 sm:block">public/images/</span>
        }
      </div>
    }
  `,
})
export class UasdCrestComponent {
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() showHint = false;

  readonly failed = signal(false);
  /** Preferir PNG (incluido en el repo); JPG es el nombre oficial del usuario. */
  readonly currentSrc = signal('images/escudo-uasd.png');
  readonly hint = 'Coloque escudo-uasd.jpg o .png en public/images/';
  private triedJpg = false;

  get sizeClass(): string {
    switch (this.size) {
      case 'sm':
        return 'h-10 w-10';
      case 'lg':
        return 'h-20 w-20';
      default:
        return 'h-14 w-14';
    }
  }

  onError(): void {
    if (!this.triedJpg) {
      this.triedJpg = true;
      this.currentSrc.set('images/escudo-uasd.jpg');
      return;
    }
    this.failed.set(true);
  }
}
