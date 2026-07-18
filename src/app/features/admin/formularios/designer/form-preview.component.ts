import { Component, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CheckboxModule } from 'primeng/checkbox';
import { DatePickerModule } from 'primeng/datepicker';
import type { FormFieldDefinition } from '../form-admin.model';

@Component({
  selector: 'app-form-preview',
  standalone: true,
  imports: [FormsModule, InputTextModule, InputNumberModule, CheckboxModule, DatePickerModule],
  template: `
    <div class="preview">
      <h4 style="margin:0 0 0.5rem;">Vista previa</h4>
      @if (fields().length === 0) {
        <p style="color:var(--text-color-secondary);">Sin campos.</p>
      }
      @for (f of fields(); track f.id) {
        <div class="preview-field">
          <label>{{ f.label || f.key }} @if (f.required) { <span style="color:var(--red-400);">*</span> }</label>
          @switch (f.type) {
            @case ('TEXT') {
              <input pInputText [placeholder]="f.placeholder || ''" class="w-full" disabled />
            }
            @case ('TEXTAREA') {
              <textarea pInputText [placeholder]="f.placeholder || ''" class="w-full" rows="3" disabled></textarea>
            }
            @case ('NUMBER') {
              <p-inputNumber class="w-full" [disabled]="true" />
            }
            @case ('DATE') {
              <p-datepicker [disabled]="true" dateFormat="dd/mm/yy" styleClass="w-full" />
            }
            @case ('DATETIME') {
              <p-datepicker [disabled]="true" [showTime]="true" [showSeconds]="false" dateFormat="dd/mm/yy" styleClass="w-full" />
            }
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .preview { padding:0.5rem; }
    .preview-field { margin-bottom:1rem; }
    .preview-field label { display:block; font-size:0.85rem; margin-bottom:0.25rem; font-weight:500; }
  `],
})
export class FormPreviewComponent {
  fields = input.required<FormFieldDefinition[]>();
}
