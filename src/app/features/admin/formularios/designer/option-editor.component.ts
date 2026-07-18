import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import type { FormOption } from '../form-admin.model';

@Component({
  selector: 'app-option-editor',
  standalone: true,
  imports: [FormsModule, ButtonModule, InputTextModule],
  template: `
    <div class="option-editor">
      <label style="font-size:0.8rem; font-weight:500;">Opciones</label>
      @for (opt of options(); track $index; let i = $index) {
        <div class="opt-row">
          <input pInputText [ngModel]="opt.value" (ngModelChange)="updateOption(i, 'value', $event)" placeholder="Value" class="opt-input" [disabled]="disabled()" />
          <input pInputText [ngModel]="opt.label" (ngModelChange)="updateOption(i, 'label', $event)" placeholder="Label" class="opt-input" [disabled]="disabled()" />
          @if (!disabled()) {
            <p-button icon="pi pi-arrow-up" severity="secondary" variant="text" size="small" [disabled]="i === 0" (onClick)="moveUp(i)" />
            <p-button icon="pi pi-arrow-down" severity="secondary" variant="text" size="small" [disabled]="i === options().length - 1" (onClick)="moveDown(i)" />
            <p-button icon="pi pi-trash" severity="danger" variant="text" size="small" (onClick)="remove(i)" />
          }
        </div>
      }
      @if (!disabled()) {
        <p-button label="Agregar opción" icon="pi pi-plus" severity="info" variant="outlined" size="small" styleClass="w-full" (onClick)="add()" />
      }
    </div>
  `,
  styles: [`
    .option-editor { margin-top:0.75rem; }
    .opt-row { display:flex; gap:0.25rem; align-items:center; margin:0.25rem 0; }
    .opt-input { width:90px; }
  `],
})
export class OptionEditorComponent {
  options = model.required<FormOption[]>();
  disabled = input(false);

  add(): void {
    if (this.disabled()) return;
    this.options.update(o => [...o, { value: '', label: '' }]);
  }

  remove(i: number): void {
    if (this.disabled() || i < 0 || i >= this.options().length) return;
    this.options.update(o => o.filter((_, idx) => idx !== i));
  }

  updateOption(i: number, field: 'value' | 'label', val: string): void {
    if (this.disabled() || i < 0 || i >= this.options().length) return;
    this.options.update(o => o.map((opt, idx) => idx === i ? { ...opt, [field]: val } : opt));
  }

  moveUp(i: number): void {
    if (this.disabled() || i <= 0 || i >= this.options().length) return;
    this.options.update(o => {
      const arr = [...o];
      [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
      return arr;
    });
  }

  moveDown(i: number): void {
    if (this.disabled() || i < 0 || i >= this.options().length - 1) return;
    this.options.update(o => {
      const arr = [...o];
      [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
      return arr;
    });
  }
}
