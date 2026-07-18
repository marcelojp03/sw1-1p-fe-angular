import { Component, inject, signal, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { FormAdminService } from './form-admin.service';
import type { FormTemplate, CreateFormTemplateRequest } from './form-admin.model';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-form-list',
  standalone: true,
  imports: [TableModule, ButtonModule, TagModule, ToastModule, TooltipModule, DialogModule, InputTextModule, FormsModule, RouterLink, DatePipe],
  templateUrl: './form-list.component.html',
  providers: [MessageService],
})
export class FormListComponent implements OnInit {
  private service = inject(FormAdminService);
  private router = inject(Router);
  private message = inject(MessageService);

  templates = signal<FormTemplate[]>([]);
  loading = true;

  showCreateDialog = false;
  newCode = '';
  newName = '';
  newDescription = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.service.listTemplates().subscribe({
      next: (data) => {
        this.templates.set(data);
        this.loading = false;
      },
      error: (err: { error?: { detail?: string } }) => {
        this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al cargar formularios' });
        this.loading = false;
      },
    });
  }

  crear(): void {
    if (!this.newCode.trim() || !this.newName.trim()) return;
    const req: CreateFormTemplateRequest = { code: this.newCode.trim(), name: this.newName.trim(), description: this.newDescription || undefined };
    this.service.createTemplate(req).subscribe({
      next: () => {
        this.message.add({ severity: 'success', summary: 'Creado', detail: `Formulario ${req.code} creado` });
        this.showCreateDialog = false;
        this.newCode = '';
        this.newName = '';
        this.newDescription = '';
        this.load();
      },
      error: (err: { error?: { detail?: string } }) => {
        this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al crear' });
      },
    });
  }

  toggleActive(t: FormTemplate): void {
    this.service.updateTemplate(t.id, { name: t.name, description: t.description, active: !t.active }).subscribe({
      next: () => this.load(),
      error: (err: { error?: { detail?: string } }) => this.message.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Error al actualizar' }),
    });
  }

  verVersiones(t: FormTemplate): void {
    this.router.navigate([`/admin/formularios/${t.id}`]);
  }
}
