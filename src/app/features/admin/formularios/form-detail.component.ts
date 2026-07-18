import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { FormAdminService } from './form-admin.service';
import type { FormTemplate, FormVersion } from './form-admin.model';
import { DatePipe, CommonModule } from '@angular/common';

@Component({
  selector: 'app-form-detail',
  standalone: true,
  imports: [TableModule, ButtonModule, TagModule, ToastModule, TooltipModule, RouterLink, DatePipe, CommonModule],
  templateUrl: './form-detail.component.html',
  providers: [MessageService],
})
export class FormDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(FormAdminService);
  private message = inject(MessageService);

  template = signal<FormTemplate | null>(null);
  versions = signal<FormVersion[]>([]);
  loading = true;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('templateId');
    if (!id) { this.router.navigate(['/admin/formularios']); return; }
    this.service.getTemplate(id).subscribe({
      next: (t) => {
        this.template.set(t);
        this.loadVersions(id);
      },
      error: () => this.router.navigate(['/admin/formularios']),
    });
  }

  loadVersions(templateId: string): void {
    this.service.listVersions(templateId).subscribe({
      next: (v) => { this.versions.set(v); this.loading = false; },
      error: (err: { error?: { detail?: string } }) => {
        this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al cargar versiones' });
        this.loading = false;
      },
    });
  }

  crearVersion(): void {
    const t = this.template();
    if (!t) return;
    this.service.createVersion(t.id, []).subscribe({
      next: (v: FormVersion) => {
        this.message.add({ severity: 'success', summary: 'Creada', detail: `Versión ${v.versionNumber} creada` });
        this.loadVersions(t.id);
      },
      error: (err: { error?: { detail?: string } }) => this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error' }),
    });
  }

  abrirDisenador(v: FormVersion): void {
    const t = this.template();
    if (!t) return;
    this.router.navigate([`/admin/formularios/${t.id}/versiones/${v.id}/disenador`]);
  }

  statusSeverity(s: string): 'success' | 'info' | 'warn' | 'secondary' {
    if (s === 'PUBLISHED') return 'success';
    if (s === 'DRAFT') return 'warn';
    return 'secondary';
  }
}
