import { Component, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import type { FormFieldType } from '../form-admin.model';

@Component({
  selector: 'app-field-palette',
  standalone: true,
  imports: [ButtonModule, TooltipModule],
  template: `
    <div class="palette">
      <h4 style="margin:0 0 0.5rem;">Paleta</h4>
      @for (item of items; track item.type) {
        <p-button
          [label]="item.label"
          [icon]="item.icon"
          severity="secondary" variant="outlined"
          styleClass="w-full mb-2"
          [disabled]="disabled()"
          (onClick)="add.emit(item.type)" />
      }
      @if (disabled()) {
        <small style="color:var(--text-color-secondary);">Solo lectura</small>
      }
    </div>
  `,
  styles: [`.palette { padding:0.5rem; }`],
})
export class FieldPaletteComponent {
  disabled = input(false);
  add = output<FormFieldType>();

  items: { type: FormFieldType; label: string; icon: string }[] = [
    { type: 'TEXT', label: 'Texto', icon: 'pi pi-font' },
    { type: 'TEXTAREA', label: 'Texto largo', icon: 'pi pi-align-left' },
    { type: 'NUMBER', label: 'Número', icon: 'pi pi-hashtag' },
    { type: 'DATE', label: 'Fecha', icon: 'pi pi-calendar' },
    { type: 'DATETIME', label: 'Fecha y hora', icon: 'pi pi-clock' },
    { type: 'SELECT', label: 'Selección', icon: 'pi pi-list' },
    { type: 'RADIO', label: 'Radio', icon: 'pi pi-circle' },
    { type: 'CHECKBOX', label: 'Checkbox', icon: 'pi pi-check-square' },
    { type: 'CHECKLIST', label: 'Checklist', icon: 'pi pi-check' },
    { type: 'GRID', label: 'Tabla', icon: 'pi pi-table' },
  ];
}
