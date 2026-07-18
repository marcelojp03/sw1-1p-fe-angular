import { Component, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import type { FormFieldDefinition, FormFieldType } from '../form-admin.model';

@Component({
  selector: 'app-form-canvas',
  standalone: true,
  imports: [ButtonModule],
  template: `
    <div class="canvas">
      <h4 style="margin:0 0 0.5rem;">Campos</h4>
      @if (fields().length === 0) {
        <p style="color:var(--text-color-secondary);">
          @if (!disabled()) { Agregá campos desde la paleta. }
          @else { Sin campos. }
        </p>
      }
      @for (f of fields(); track f.id; let i = $index) {
        <div class="field-row"
             [class.selected]="selectedId() === f.id"
             (click)="select.emit(f.id)">
          <span class="field-type-badge">{{ typeLabel(f.type) }}</span>
          <strong>{{ f.label || f.key }}</strong>
          @if (f.required) { <small style="color:var(--red-400);"> *</small> }
          @if (!disabled()) {
            <div class="field-actions">
              <p-button icon="pi pi-arrow-up" severity="secondary" variant="text" size="small"
                [disabled]="i === 0" (click)="$event.stopPropagation(); moveUp.emit(i)" />
              <p-button icon="pi pi-arrow-down" severity="secondary" variant="text" size="small"
                [disabled]="i === fields().length - 1" (click)="$event.stopPropagation(); moveDown.emit(i)" />
              <p-button icon="pi pi-trash" severity="danger" variant="text" size="small"
                (click)="$event.stopPropagation(); remove.emit(f.id)" />
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .canvas { padding:0.5rem; }
    .field-row {
      display:flex; align-items:center; gap:0.5rem; padding:0.5rem;
      margin-bottom:0.25rem; border-radius:6px; cursor:pointer;
      background:var(--surface-100); border:2px solid transparent;
    }
    .field-row.selected { border-color: var(--primary-color); background: var(--primary-50); }
    .field-type-badge {
      font-size:0.7rem; padding:0.1rem 0.4rem; border-radius:4px;
      background:var(--surface-300); color:var(--text-color-secondary);
    }
    .field-actions { margin-left:auto; display:flex; gap:0.25rem; }
  `],
})
export class FormCanvasComponent {
  fields = input.required<FormFieldDefinition[]>();
  selectedId = input<string | null>(null);
  disabled = input(false);
  select = output<string>();
  moveUp = output<number>();
  moveDown = output<number>();
  remove = output<string>();

  typeLabel(t: FormFieldType): string {
    return t === 'TEXTAREA' ? 'TXTAREA' : t;
  }
}
