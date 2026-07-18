import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { CommonModule } from '@angular/common';
import { FormAdminService } from './form-admin.service';
import { FieldPaletteComponent } from './designer/field-palette.component';
import { FormCanvasComponent } from './designer/form-canvas.component';
import { FieldPropertiesComponent } from './designer/field-properties.component';
import { FormPreviewComponent } from './designer/form-preview.component';
import type { FormTemplate, FormVersion, FormFieldDefinition, FormFieldType } from './form-admin.model';

@Component({
  selector: 'app-form-designer',
  standalone: true,
  imports: [ButtonModule, TagModule, ToastModule, CommonModule,
    FieldPaletteComponent, FormCanvasComponent, FieldPropertiesComponent, FormPreviewComponent],
  templateUrl: './form-designer.component.html',
  styleUrl: './form-designer.component.scss',
  providers: [MessageService],
})
export class FormDesignerComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(FormAdminService);
  private message = inject(MessageService);

  template = signal<FormTemplate | null>(null);
  version = signal<FormVersion | null>(null);
  loading = true;
  isDraft = false;

  fields = signal<FormFieldDefinition[]>([]);
  selectedFieldId = signal<string | null>(null);
  isDirty = signal(false);
  validationErrors = signal<string[]>([]);

  selectedField = computed(() => {
    const id = this.selectedFieldId();
    if (!id) return null;
    return this.fields().find(f => f.id === id) ?? null;
  });

  ngOnInit(): void {
    const templateId = this.route.snapshot.paramMap.get('templateId');
    const versionId = this.route.snapshot.paramMap.get('versionId');
    if (!templateId || !versionId) { this.router.navigate(['/admin/formularios']); return; }

    this.service.getTemplate(templateId).subscribe({
      next: (t) => {
        this.template.set(t);
        this.service.getVersion(versionId!).subscribe({
          next: (v) => {
            if (v.formTemplateId !== templateId) {
              this.loading = false;
              this.router.navigate(['/admin/formularios', templateId]);
              return;
            }
            this.version.set(v);
            this.isDraft = v.status === 'DRAFT';
            this.fields.set(structuredClone(v.fields ?? []));
            this.loading = false;
          },
          error: () => this.router.navigate(['/admin/formularios']),
        });
      },
      error: () => this.router.navigate(['/admin/formularios']),
    });
  }

  addField(type: FormFieldType): void {
    if (!this.canEdit()) return;
    const key = this.generateUniqueKey();
    const field: FormFieldDefinition = {
      id: crypto.randomUUID(),
      key, type, label: 'Nuevo campo', required: false, readOnly: false,
      validation: {}, options: [], columns: [],
    };
    this.fields.update(f => [...f, field]);
    this.selectedFieldId.set(field.id);
    this.markDirty();
  }

  selectField(id: string): void {
    this.selectedFieldId.set(id);
  }

  updateField(changes: Partial<FormFieldDefinition>): void {
    if (!this.canEdit()) return;
    const current = this.selectedField();
    if (!current) return;
    this.fields.update(f => f.map(fi => fi.id === current.id ? { ...fi, ...changes } : fi));
    this.markDirty();
  }

  removeField(id: string): void {
    if (!this.canEdit()) return;
    this.fields.update(f => f.filter(fi => fi.id !== id));
    if (this.selectedFieldId() === id) this.selectedFieldId.set(null);
    this.markDirty();
  }

  moveField(index: number, direction: -1 | 1): void {
    if (!this.canEdit()) return;
    const target = index + direction;
    const current = this.fields();
    if (target < 0 || target >= current.length) return;
    const arr = [...current];
    [arr[index], arr[target]] = [arr[target], arr[index]];
    this.fields.set(arr);
    this.markDirty();
  }

  guardar(): void {
    if (!this.canEdit()) return;
    const v = this.version();
    if (!v) return;
    this.service.updateVersion(v.id, this.fields()).subscribe({
      next: (updated) => {
        this.version.set(updated);
        this.fields.set(structuredClone(updated.fields ?? []));
        this.isDirty.set(false);
        this.message.add({ severity: 'success', summary: 'Guardado', detail: 'DRAFT actualizado' });
      },
      error: (err: { error?: { detail?: string } }) =>
        this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al guardar' }),
    });
  }

  validar(): void {
    const v = this.version();
    if (!v) return;
    this.service.validateVersion(v.id).subscribe({
      next: (r) => {
        this.validationErrors.set(r.errors);
        if (r.valid) this.message.add({ severity: 'success', summary: 'Válido', detail: 'No se encontraron errores' });
      },
      error: (err: { error?: { detail?: string } }) =>
        this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al validar' }),
    });
  }

  volver(): void {
    const t = this.template();
    if (t) this.router.navigate([`/admin/formularios/${t.id}`]);
  }

  private markDirty(): void {
    this.isDirty.set(true);
  }

  private canEdit(): boolean {
    return this.isDraft && this.version()?.status === 'DRAFT';
  }

  private generateUniqueKey(): string {
    const existing = new Set(this.fields().map(f => f.key));
    let i = 1;
    while (existing.has('campo' + i)) i++;
    return 'campo' + i;
  }

  statusSeverity(s: string): 'success' | 'warn' | 'secondary' {
    if (s === 'PUBLISHED') return 'success';
    if (s === 'DRAFT') return 'warn';
    return 'secondary';
  }
}
