import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { CommonModule } from '@angular/common';
import { concatMap, finalize, of, tap } from 'rxjs';
import { FormAdminService } from './form-admin.service';
import { FieldPaletteComponent } from './designer/field-palette.component';
import { FormCanvasComponent } from './designer/form-canvas.component';
import { FieldPropertiesComponent } from './designer/field-properties.component';
import { FormPreviewComponent } from './designer/form-preview.component';
import type { FormTemplate, FormVersion, FormFieldDefinition, FormFieldType } from './form-admin.model';

@Component({
  selector: 'app-form-designer',
  standalone: true,
  imports: [ButtonModule, DialogModule, TagModule, ToastModule, CommonModule,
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
  saving = signal(false);
  validating = signal(false);
  publishing = signal(false);
  publishConfirmVisible = signal(false);
  publicationError = signal<string | null>(null);

  isBusy = computed(() => this.saving() || this.validating() || this.publishing());
  editorDisabled = computed(() =>
    this.version()?.status !== 'DRAFT' || this.isBusy() || this.publishConfirmVisible());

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
    if (!this.canEdit() || this.isBusy()) return;
    const v = this.version();
    if (!v) return;
    this.saving.set(true);
    this.service.updateVersion(v.id, this.fields()).pipe(
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: (updated) => {
        this.syncVersion(updated);
        this.message.add({ severity: 'success', summary: 'Guardado', detail: 'DRAFT actualizado' });
      },
      error: (err: { error?: { detail?: string } }) =>
        this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al guardar' }),
    });
  }

  validar(): void {
    const v = this.version();
    if (!v || this.isBusy()) return;
    this.validating.set(true);
    this.service.validateVersion(v.id).pipe(
      finalize(() => this.validating.set(false)),
    ).subscribe({
      next: (r) => {
        this.validationErrors.set(r.errors);
        if (r.valid) this.message.add({ severity: 'success', summary: 'Válido', detail: 'No se encontraron errores' });
      },
      error: (err: { error?: { detail?: string } }) =>
        this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al validar' }),
    });
  }

  preparePublish(): void {
    if (!this.canEdit() || this.isBusy()) return;
    const currentVersion = this.version();
    if (!currentVersion) return;

    this.validationErrors.set([]);
    this.publicationError.set(null);
    let stage: 'saving' | 'validating' = 'validating';
    const beforeValidation$ = this.isDirty()
      ? (() => {
          stage = 'saving';
          this.saving.set(true);
          return this.service.updateVersion(currentVersion.id, this.fields()).pipe(
            tap(updated => this.syncVersion(updated)),
            finalize(() => this.saving.set(false)),
          );
        })()
      : of(currentVersion);

    beforeValidation$.pipe(
      concatMap(() => {
        stage = 'validating';
        this.validating.set(true);
        return this.service.validateVersion(currentVersion.id).pipe(
          finalize(() => this.validating.set(false)),
        );
      }),
    ).subscribe({
      next: result => {
        this.validationErrors.set(result.errors);
        if (!result.valid) {
          this.message.add({
            severity: 'warn',
            summary: 'Formulario inválido',
            detail: 'Corrija los errores antes de publicar',
          });
          return;
        }
        this.publishConfirmVisible.set(true);
      },
      error: err => {
        const fallback = stage === 'saving'
          ? 'Error al guardar antes de publicar'
          : 'Error al validar antes de publicar';
        const detail = this.errorDetail(err, fallback);
        this.publicationError.set(detail);
        this.message.add({ severity: 'error', summary: 'Error', detail });
      },
    });
  }

  confirmPublish(): void {
    const currentVersion = this.version();
    if (!currentVersion || currentVersion.status !== 'DRAFT' ||
        !this.publishConfirmVisible() || this.isBusy()) return;

    this.publishing.set(true);
    this.publicationError.set(null);
    this.service.publishVersion(currentVersion.id).pipe(
      finalize(() => this.publishing.set(false)),
    ).subscribe({
      next: published => {
        this.syncVersion(published);
        this.isDraft = false;
        this.publishConfirmVisible.set(false);
        this.validationErrors.set([]);
        if (!this.fields().some(field => field.id === this.selectedFieldId())) {
          this.selectedFieldId.set(null);
        }
        this.message.add({
          severity: 'success',
          summary: 'Versión publicada',
          detail: 'El formulario ahora es de solo lectura',
        });
      },
      error: err => this.handlePublishError(err),
    });
  }

  cancelPublish(): void {
    if (this.publishing()) return;
    this.publishConfirmVisible.set(false);
  }

  volver(): void {
    const t = this.template();
    if (t) this.router.navigate([`/admin/formularios/${t.id}`]);
  }

  private markDirty(): void {
    this.isDirty.set(true);
  }

  private canEdit(): boolean {
    return this.isDraft && !this.editorDisabled();
  }

  private syncVersion(updated: FormVersion): void {
    this.version.set(updated);
    this.fields.set(structuredClone(updated.fields ?? []));
    this.isDirty.set(false);
  }

  private handlePublishError(err: unknown): void {
    const status = this.errorStatus(err);
    const fallback = status === 409
      ? 'Esta versión ya no se encuentra en estado DRAFT.'
      : status === 422
        ? 'El formulario contiene errores de validación.'
        : 'Error al publicar la versión.';
    const detail = this.errorDetail(err, fallback);
    this.publicationError.set(detail);
    this.publishConfirmVisible.set(false);
    if (status === 422) this.validationErrors.set(this.errorList(err, detail));
    this.message.add({ severity: 'error', summary: 'Error al publicar', detail });
  }

  private errorStatus(err: unknown): number | undefined {
    return typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : undefined;
  }

  private errorDetail(err: unknown, fallback: string): string {
    if (typeof err !== 'object' || err === null || !('error' in err)) return fallback;
    const body = (err as { error?: unknown }).error;
    if (typeof body === 'string' && body.trim()) return body;
    if (typeof body !== 'object' || body === null) return fallback;
    const detail = (body as { detail?: unknown }).detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
    if (Array.isArray(detail) && detail.length) return detail.map(String).join('; ');
    return fallback;
  }

  private errorList(err: unknown, fallback: string): string[] {
    if (typeof err === 'object' && err !== null && 'error' in err) {
      const body = (err as { error?: unknown }).error;
      if (typeof body === 'object' && body !== null) {
        const errors = (body as { errors?: unknown }).errors;
        if (Array.isArray(errors)) return errors.map(String);
        const detail = (body as { detail?: unknown }).detail;
        if (Array.isArray(detail)) return detail.map(String);
      }
    }
    return fallback.split(';').map(error => error.trim()).filter(Boolean);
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
