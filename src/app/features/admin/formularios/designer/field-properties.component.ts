import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { InputNumberModule } from 'primeng/inputnumber';
import type { FormFieldDefinition } from '../form-admin.model';
import { OptionEditorComponent } from './option-editor.component';
import { GridColumnEditorComponent } from './grid-column-editor.component';

@Component({
  selector: 'app-field-properties',
  standalone: true,
  imports: [FormsModule, InputTextModule, CheckboxModule, InputNumberModule, OptionEditorComponent, GridColumnEditorComponent],
  template: `
    <div class="props">
      <h4 style="margin:0 0 0.5rem;">Propiedades</h4>
      @if (!field()) {
        <p style="color:var(--text-color-secondary);">Seleccioná un campo.</p>
      } @else {
        @let f = field()!;
        <div class="prop-group">
          <label>Label</label>
          <input pInputText [ngModel]="f.label" (ngModelChange)="update({label: $event})" class="w-full" [disabled]="disabled()" />
        </div>
        <div class="prop-group">
          <label>Key</label>
          <input pInputText [ngModel]="f.key" (ngModelChange)="update({key: $event})" class="w-full" [disabled]="disabled()" />
        </div>
        <div class="prop-group">
          <label>Descripción</label>
          <input pInputText [ngModel]="f.description" (ngModelChange)="update({description: $event})" class="w-full" [disabled]="disabled()" />
        </div>
        <div class="prop-group">
          <label>Placeholder</label>
          <input pInputText [ngModel]="f.placeholder" (ngModelChange)="update({placeholder: $event})" class="w-full" [disabled]="disabled()" />
        </div>
        <div class="prop-row">
          <p-checkbox [ngModel]="f.required" (ngModelChange)="update({required: $event})" [binary]="true" [disabled]="disabled()" />
          <label>Requerido</label>
        </div>
        <div class="prop-row">
          <p-checkbox [ngModel]="f.readOnly" (ngModelChange)="update({readOnly: $event})" [binary]="true" [disabled]="disabled()" />
          <label>Solo lectura</label>
        </div>
        @if (f.type === 'SELECT' || f.type === 'RADIO' || f.type === 'CHECKLIST') {
          <app-option-editor [options]="f.options" [disabled]="disabled()" (optionsChange)="changed.emit({options: $event})" />
        }
        @if (f.type === 'TEXT' || f.type === 'TEXTAREA') {
          <div class="prop-group">
            <label>Longitud mínima</label>
            <p-inputNumber [ngModel]="f.validation.minLength" (ngModelChange)="updateValidation({minLength: $event})" class="w-full" [disabled]="disabled()" />
          </div>
          <div class="prop-group">
            <label>Longitud máxima</label>
            <p-inputNumber [ngModel]="f.validation.maxLength" (ngModelChange)="updateValidation({maxLength: $event})" class="w-full" [disabled]="disabled()" />
          </div>
          <div class="prop-group">
            <label>Regex</label>
            <input pInputText [ngModel]="f.validation.regex" (ngModelChange)="updateValidation({regex: $event})" class="w-full" [disabled]="disabled()" />
          </div>
        }
        @if (f.type === 'NUMBER') {
          <div class="prop-group">
            <label>Mínimo</label>
            <p-inputNumber [ngModel]="f.validation.min" (ngModelChange)="updateValidation({min: $event})" class="w-full" [disabled]="disabled()" />
          </div>
          <div class="prop-group">
            <label>Máximo</label>
            <p-inputNumber [ngModel]="f.validation.max" (ngModelChange)="updateValidation({max: $event})" class="w-full" [disabled]="disabled()" />
          </div>
        }
        @if (f.type === 'CHECKLIST') {
          <div class="prop-group">
            <label>Mínimo de ítems</label>
            <p-inputNumber [ngModel]="f.validation.minItems" (ngModelChange)="updateValidation({minItems: $event})" class="w-full" [disabled]="disabled()" />
          </div>
          <div class="prop-group">
            <label>Máximo de ítems</label>
            <p-inputNumber [ngModel]="f.validation.maxItems" (ngModelChange)="updateValidation({maxItems: $event})" class="w-full" [disabled]="disabled()" />
          </div>
        }
        @if (f.type === 'GRID') {
          <app-grid-column-editor [columns]="f.columns" [disabled]="disabled()" (columnsChange)="changed.emit({columns: $event})" />
          <div class="prop-group"><label>Mínimo de filas</label><p-inputNumber [ngModel]="f.validation.minRows" (ngModelChange)="updateValidation({minRows: $event})" [disabled]="disabled()" /></div>
          <div class="prop-group"><label>Máximo de filas</label><p-inputNumber [ngModel]="f.validation.maxRows" (ngModelChange)="updateValidation({maxRows: $event})" [disabled]="disabled()" /></div>
        }
        @if (f.type !== 'DATE' && f.type !== 'DATETIME') {
          <div class="prop-group">
            <label>Mensaje de error personalizado</label>
            <input pInputText [ngModel]="f.validation.customMessage" (ngModelChange)="updateValidation({customMessage: $event})" class="w-full" [disabled]="disabled()" />
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .props { padding:0.5rem; }
    .prop-group { margin-bottom:0.75rem; }
    .prop-group label { display:block; font-size:0.8rem; margin-bottom:0.2rem; font-weight:500; }
    .prop-row { display:flex; align-items:center; gap:0.5rem; margin-bottom:0.5rem; }
    .prop-row label { font-size:0.85rem; }
  `],
})
export class FieldPropertiesComponent {
  field = input<FormFieldDefinition | null>(null);
  disabled = input(false);
  changed = output<Partial<FormFieldDefinition>>();

  update(part: Partial<FormFieldDefinition>): void {
    this.changed.emit(part);
  }

  updateValidation(part: Record<string, unknown>): void {
    this.changed.emit({ validation: { ...this.field()?.validation, ...part } } as Partial<FormFieldDefinition>);
  }
}
