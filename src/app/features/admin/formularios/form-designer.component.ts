import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { FormAdminService } from './form-admin.service';
import type { FormTemplate, FormVersion } from './form-admin.model';
import { DatePipe, CommonModule } from '@angular/common';

@Component({
  selector: 'app-form-designer',
  standalone: true,
  imports: [ButtonModule, TagModule, ToastModule, RouterLink, DatePipe, CommonModule],
  templateUrl: './form-designer.component.html',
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
  validationErrors = signal<string[]>([]);
  isDirty = false;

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
              this.message.add({ severity: 'error', summary: 'Versión inválida', detail: 'La versión no pertenece a este formulario' });
              this.router.navigate(['/admin/formularios', templateId]);
              return;
            }
            this.version.set(v);
            this.isDraft = v.status === 'DRAFT';
            this.loading = false;
          },
          error: () => this.router.navigate(['/admin/formularios']),
        });
      },
      error: () => this.router.navigate(['/admin/formularios']),
    });
  }

  statusSeverity(s: string): 'success' | 'warn' | 'secondary' {
    if (s === 'PUBLISHED') return 'success';
    if (s === 'DRAFT') return 'warn';
    return 'secondary';
  }

  guardar(): void {
    const v = this.version();
    if (!v) return;
    this.service.updateVersion(v.id, v.fields).subscribe({
      next: (updated: FormVersion) => {
        this.version.set(updated);
        this.isDirty = false;
        this.message.add({ severity: 'success', summary: 'Guardado', detail: 'DRAFT actualizado' });
      },
      error: (err: { error?: { detail?: string } }) => this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al guardar' }),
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
      error: (err: { error?: { detail?: string } }) => this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al validar' }),
    });
  }

  publicar(): void {
    const v = this.version();
    if (!v) return;
    this.service.publishVersion(v.id).subscribe({
      next: (pub: FormVersion) => {
        this.version.set(pub);
        this.isDraft = false;
        this.isDirty = false;
        this.message.add({ severity: 'success', summary: 'Publicado', detail: 'Versión publicada (inmutable)' });
      },
      error: (err: { error?: { detail?: string } }) => this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al publicar' }),
    });
  }

  volver(): void {
    const t = this.template();
    if (t) this.router.navigate([`/admin/formularios/${t.id}`]);
  }
}
