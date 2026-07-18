import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import type { GridColumnDefinition, GridColumnType } from '../form-admin.model';
import { OptionEditorComponent } from './option-editor.component';

@Component({
  selector: 'app-grid-column-editor', standalone: true,
  imports: [FormsModule, ButtonModule, CheckboxModule, InputTextModule, SelectModule, OptionEditorComponent],
  template: `
    <div class="grid-columns">
      <label>Columnas</label>
      @for (column of columns(); track column.id; let i = $index) {
        <div class="column-row">
          <input pInputText [ngModel]="column.key" (ngModelChange)="update(i, {key: $event})" placeholder="Key" [disabled]="disabled()" />
          <input pInputText [ngModel]="column.label" (ngModelChange)="update(i, {label: $event})" placeholder="Label" [disabled]="disabled()" />
          <p-select [options]="types" [ngModel]="column.type" (ngModelChange)="changeType(i, $event)" [disabled]="disabled()" />
          <p-checkbox [binary]="true" [ngModel]="column.required" (ngModelChange)="update(i, {required: $event})" [disabled]="disabled()" />
          @if (!disabled()) {
            <p-button icon="pi pi-arrow-up" (onClick)="moveUp(i)" [disabled]="i === 0" />
            <p-button icon="pi pi-arrow-down" (onClick)="moveDown(i)" [disabled]="i === columns().length - 1" />
            <p-button icon="pi pi-trash" (onClick)="remove(i)" />
          }
        </div>
        @if (column.type === 'SELECT') {
          <app-option-editor [options]="column.options" [disabled]="disabled()" (optionsChange)="update(i, {options: $event})" />
        }
      }
      @if (!disabled()) { <p-button label="Agregar columna" (onClick)="add()" /> }
    </div>`,
  styles: [`.column-row{display:flex;gap:.35rem;align-items:center;margin:.5rem 0}.column-row input{width:8rem}`],
})
export class GridColumnEditorComponent {
  columns = model.required<GridColumnDefinition[]>();
  disabled = input(false);
  readonly types: GridColumnType[] = ['TEXT', 'NUMBER', 'DATE', 'SELECT', 'CHECKBOX'];

  add(type: GridColumnType = 'TEXT'): void {
    if (this.disabled()) return;
    const existing = new Set(this.columns().map(column => column.key));
    let index = 1;
    while (existing.has(`columna${index}`)) index++;
    this.columns.update(columns => [...columns, { id: crypto.randomUUID(), key: `columna${index}`, label: 'Nueva columna', type, required: false, options: [] }]);
  }
  remove(index: number): void { if (!this.valid(index)) return; this.columns.update(columns => columns.filter((_, i) => i !== index)); }
  update(index: number, changes: Partial<GridColumnDefinition>): void { if (!this.valid(index)) return; this.columns.update(columns => columns.map((column, i) => i === index ? { ...column, ...changes } : column)); }
  changeType(index: number, type: GridColumnType): void { if (!this.types.includes(type)) return; this.update(index, { type, options: type === 'SELECT' ? this.columns()[index]?.options ?? [] : [] }); }
  moveUp(index: number): void { if (!this.valid(index) || index === 0) return; this.swap(index, index - 1); }
  moveDown(index: number): void { if (!this.valid(index) || index === this.columns().length - 1) return; this.swap(index, index + 1); }
  private valid(index: number): boolean { return !this.disabled() && index >= 0 && index < this.columns().length; }
  private swap(a: number, b: number): void { this.columns.update(columns => { const next = [...columns]; [next[a], next[b]] = [next[b], next[a]]; return next; }); }
}
