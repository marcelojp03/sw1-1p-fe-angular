import { Component, OnInit, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';

import { DocumentService } from '../../core/services/document.service';
import { DocumentModel, DocumentStatus, DocumentScope } from '../../core/models/document.model';
import { AuthService } from '../../core/services/auth.service';
import { DocumentVersionsComponent } from './document-versions.component';

@Component({
    selector: 'app-document-repository',
    standalone: true,
    imports: [
        CommonModule, FormsModule, RouterModule,
        ButtonModule, TableModule, TagModule, TooltipModule,
        DialogModule, InputTextModule, TextareaModule, SelectModule,
        MessageModule, ProgressSpinnerModule,
        DocumentVersionsComponent
    ],
    template: `
    <div class="p-4">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-semibold text-gray-800">Repositorio Documental</h2>
        <p-button label="Nuevo documento" icon="pi pi-plus" (onClick)="showCreateDialog = true"
          *ngIf="canCreate" />
      </div>

      <p-message severity="error" [text]="error()" *ngIf="error()" class="mb-3 block" />

      <p-table [value]="documents()" [loading]="loading()" stripedRows responsiveLayout="scroll"
        emptyMessage="Sin documentos">
        <ng-template pTemplate="header">
          <tr>
            <th>Título</th>
            <th>Alcance</th>
            <th>Estado</th>
            <th>Creado por</th>
            <th>Fecha</th>
            <th>Acciones</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-doc>
          <tr>
            <td class="font-medium">{{ doc.title }}</td>
            <td><span class="text-xs text-gray-500">{{ doc.scope }}</span></td>
            <td><p-tag [value]="doc.status" [severity]="statusSeverity(doc.status)" /></td>
            <td>{{ doc.createdBy }}</td>
            <td>{{ doc.createdAt | date:'dd/MM/yyyy' }}</td>
            <td>
              <div class="flex gap-2">
                <p-button icon="pi pi-eye" [rounded]="true" [text]="true" size="small"
                  pTooltip="Ver versiones" (onClick)="openVersions(doc)" />
                <p-button icon="pi pi-comment" [rounded]="true" [text]="true" size="small"
                  pTooltip="Comentar" (onClick)="openComment(doc)" />
                <p-button icon="pi pi-check-circle" [rounded]="true" [text]="true" size="small"
                  severity="success" pTooltip="Aprobar" (onClick)="changeStatus(doc, 'APPROVED')"
                  *ngIf="isAdmin && doc.status !== 'APPROVED'" />
              </div>
            </td>
          </tr>
        </ng-template>
      </p-table>

      <!-- Diálogo: Nuevo documento -->
      <p-dialog header="Nuevo documento" [(visible)]="showCreateDialog" [modal]="true"
        [style]="{width:'480px'}" [draggable]="false">
        <div class="flex flex-col gap-3 mt-2">
          <input pInputText placeholder="Título *" [(ngModel)]="newTitle" class="w-full" />
          <textarea pTextarea placeholder="Descripción" [(ngModel)]="newDesc" rows="3" class="w-full"></textarea>
          <p-select [options]="scopeOptions" [(ngModel)]="newScope" placeholder="Alcance *"
            optionLabel="label" optionValue="value" class="w-full" />
          <input pInputText placeholder="ID de referencia (policy/procedure/etc.)"
            [(ngModel)]="newScopeRefId" class="w-full" />
        </div>
        <ng-template pTemplate="footer">
          <p-button label="Cancelar" severity="secondary" (onClick)="showCreateDialog = false" />
          <p-button label="Crear" (onClick)="createDocument()" [loading]="saving()" />
        </ng-template>
      </p-dialog>

      <!-- Diálogo: Comentario -->
      <p-dialog header="Agregar comentario" [(visible)]="showCommentDialog" [modal]="true"
        [style]="{width:'400px'}" [draggable]="false">
        <textarea pTextarea placeholder="Comentario..." [(ngModel)]="commentText"
          rows="4" class="w-full mt-2"></textarea>
        <ng-template pTemplate="footer">
          <p-button label="Cancelar" severity="secondary" (onClick)="showCommentDialog = false" />
          <p-button label="Enviar" (onClick)="submitComment()" [loading]="saving()" />
        </ng-template>
      </p-dialog>

      <!-- Diálogo: Versiones -->
      <app-document-versions *ngIf="selectedDoc()" [document]="selectedDoc()!"
        [(visible)]="showVersionsDialog" />
    </div>
    `
})
export class DocumentRepositoryComponent implements OnInit {
    @Input() scopeReferenceId?: string;

    private svc = inject(DocumentService);
    private authSvc = inject(AuthService);

    documents = signal<DocumentModel[]>([]);
    loading = signal(false);
    saving = signal(false);
    error = signal('');
    selectedDoc = signal<DocumentModel | null>(null);

    showCreateDialog = false;
    showCommentDialog = false;
    showVersionsDialog = false;

    newTitle = '';
    newDesc = '';
    newScope: DocumentScope = 'PROCEDURE';
    newScopeRefId = '';
    commentText = '';

    scopeOptions = [
        { label: 'Política', value: 'POLICY' },
        { label: 'Trámite', value: 'PROCEDURE' },
        { label: 'Nodo', value: 'NODE' },
        { label: 'Formulario', value: 'FORM' },
        { label: 'Tarea', value: 'TASK' },
    ];

    get canCreate(): boolean {
        const roles = this.authSvc.currentUserSignal()?.roles ?? [];
        return roles.includes('ADMIN') || roles.includes('OFFICER');
    }

    get isAdmin(): boolean {
        return this.authSvc.currentUserSignal()?.roles?.includes('ADMIN') ?? false;
    }

    ngOnInit(): void {
        if (this.scopeReferenceId) {
            this.loadByScope(this.scopeReferenceId);
        } else {
            this.loadAll();
        }
    }

    loadAll(): void {
        this.loading.set(true);
        const orgId = this.authSvc.currentUserSignal()?.organizationId;
        if (!orgId) { this.loading.set(false); return; }
        this.svc.listByOrganization(orgId).subscribe({
            next: docs => { this.documents.set(docs); this.loading.set(false); },
            error: e => { this.error.set(e.message); this.loading.set(false); }
        });
    }

    loadByScope(id: string): void {
        this.loading.set(true);
        this.svc.listByScope(id).subscribe({
            next: docs => { this.documents.set(docs); this.loading.set(false); },
            error: e => { this.error.set(e.message); this.loading.set(false); }
        });
    }

    createDocument(): void {
        if (!this.newTitle.trim() || !this.newScopeRefId.trim()) return;
        const orgId = this.authSvc.currentUserSignal()?.organizationId ?? '';
        this.saving.set(true);
        this.svc.createDocument({
            organizationId: orgId,
            scope: this.newScope,
            scopeReferenceId: this.newScopeRefId,
            title: this.newTitle,
            description: this.newDesc
        }).subscribe({
            next: doc => {
                this.documents.update(d => [doc, ...d]);
                this.showCreateDialog = false;
                this.newTitle = ''; this.newDesc = ''; this.newScopeRefId = '';
                this.saving.set(false);
            },
            error: e => { this.error.set(e.message); this.saving.set(false); }
        });
    }

    openVersions(doc: DocumentModel): void {
        this.selectedDoc.set(doc);
        this.showVersionsDialog = true;
    }

    openComment(doc: DocumentModel): void {
        this.selectedDoc.set(doc);
        this.commentText = '';
        this.showCommentDialog = true;
    }

    submitComment(): void {
        const doc = this.selectedDoc();
        if (!doc || !this.commentText.trim()) return;
        this.saving.set(true);
        this.svc.addComment(doc.id, this.commentText).subscribe({
            next: updated => {
                this.documents.update(ds => ds.map(d => d.id === updated.id ? updated : d));
                this.showCommentDialog = false;
                this.saving.set(false);
            },
            error: e => { this.error.set(e.message); this.saving.set(false); }
        });
    }

    changeStatus(doc: DocumentModel, status: DocumentStatus): void {
        this.svc.updateStatus(doc.id, status).subscribe({
            next: updated => this.documents.update(ds => ds.map(d => d.id === updated.id ? updated : d)),
            error: e => this.error.set(e.message)
        });
    }

    statusSeverity(status: DocumentStatus): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
        const map: Record<DocumentStatus, 'success' | 'info' | 'warn' | 'danger' | 'secondary'> = {
            ACTIVE: 'info', APPROVED: 'success', OBSERVED: 'warn',
            REPLACED: 'secondary', ARCHIVED: 'secondary', DELETED: 'danger'
        };
        return map[status] ?? 'info';
    }
}
