import { Component, Input, Output, EventEmitter, OnChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { FileUploadModule } from 'primeng/fileupload';
import { MessageModule } from 'primeng/message';

import { DocumentService } from '../../core/services/document.service';
import { DocumentModel, DocumentVersionModel, VersionType } from '../../core/models/document.model';
import { AuditLogEntry } from '../../core/services/document.service';
import { DocumentOnlyofficeComponent } from './document-onlyoffice.component';

@Component({
    selector: 'app-document-versions',
    standalone: true,
    imports: [
        CommonModule, FormsModule,
        ButtonModule, TableModule, TagModule, TooltipModule,
        DialogModule, InputTextModule, FileUploadModule, MessageModule,
        DocumentOnlyofficeComponent
    ],
    template: `
    <p-dialog [header]="'Versiones: ' + document.title" [(visible)]="visible"
      (visibleChange)="visibleChange.emit($event)" [modal]="true"
      [style]="{width:'900px'}" [draggable]="false">

      <p-message severity="error" [text]="error()" *ngIf="error()" class="mb-3 block" />

      <div class="flex justify-end mb-3 gap-2">
        <p-button label="Auditoría" icon="pi pi-history" size="small" severity="info"
          (onClick)="loadAudit()" />
        <p-button label="Subir nueva versión" icon="pi pi-upload" size="small"
          (onClick)="showUploadDialog = true" />
      </div>

      <p-table [value]="versions()" [loading]="loading()" stripedRows
        emptyMessage="Sin versiones aún">
        <ng-template pTemplate="header">
          <tr>
            <th>Ver.</th>
            <th>Tipo</th>
            <th>Archivo</th>
            <th>Tamaño</th>
            <th>Subido por</th>
            <th>Fecha</th>
            <th>Acciones</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-v>
          <tr>
            <td>v{{ v.versionNumber }}</td>
            <td><p-tag [value]="v.versionType" [severity]="typeSeverity(v.versionType)" /></td>
            <td class="text-sm truncate max-w-xs" [pTooltip]="v.fileName">{{ v.fileName }}</td>
            <td class="text-xs text-gray-500">{{ formatSize(v.sizeBytes) }}</td>
            <td class="text-sm">{{ v.uploadedBy }}</td>
            <td class="text-sm">{{ v.uploadedAt | date:'dd/MM/yy HH:mm' }}</td>
            <td>
              <div class="flex gap-1">
                <p-button icon="pi pi-download" [rounded]="true" [text]="true" size="small"
                  pTooltip="Descargar" (onClick)="download(v)" />
                <p-button icon="pi pi-pencil" [rounded]="true" [text]="true" size="small"
                  pTooltip="Editar en OnlyOffice"
                  (onClick)="openOnlyOffice(v)"
                  *ngIf="isEditable(v)" />
                <p-button icon="pi pi-verified" [rounded]="true" [text]="true" size="small"
                  severity="success" pTooltip="Firmar documento"
                  (onClick)="sign(v)"
                  *ngIf="v.versionType !== 'SIGNED'" />
              </div>
            </td>
          </tr>
        </ng-template>
      </p-table>

      <!-- Subir versión -->
      <p-dialog header="Subir nueva versión" [(visible)]="showUploadDialog" [modal]="true"
        [style]="{width:'420px'}" [draggable]="false" appendTo="body">
        <div class="flex flex-col gap-3 mt-2">
          <p-fileupload mode="basic" [auto]="false" chooseLabel="Seleccionar archivo"
            (onSelect)="onFileSelected($event)" [maxFileSize]="52428800" class="w-full" />
          <input pInputText placeholder="Motivo del cambio (opcional)"
            [(ngModel)]="changeReason" class="w-full" />
        </div>
        <ng-template pTemplate="footer">
          <p-button label="Cancelar" severity="secondary" (onClick)="showUploadDialog = false" />
          <p-button label="Subir" (onClick)="uploadVersion()" [loading]="uploading()"
            [disabled]="!selectedFile" />
        </ng-template>
      </p-dialog>

      <!-- Editor OnlyOffice -->
      <app-document-onlyoffice *ngIf="ooDocId()" [documentId]="ooDocId()!"
        [versionId]="ooVersionId()!" [(visible)]="showOoDialog" />

      <!-- Auditoría -->
      <p-dialog header="Auditoría del documento" [(visible)]="showAuditDialog"
        (visibleChange)="showAuditDialog = $event" [modal]="true"
        [style]="{width:'800px'}" [draggable]="false" appendTo="body">
        <p-table [value]="auditLogs()" [loading]="auditLoading()" stripedRows>
          <ng-template pTemplate="header">
            <tr>
              <th>Acción</th><th>Usuario</th><th>Versión</th><th>Detalle</th><th>Fecha</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-log>
            <tr>
              <td><p-tag [value]="log.action" [severity]="auditSeverity(log.action)" /></td>
              <td>{{ log.performedBy }}</td>
              <td>{{ log.versionId ? log.versionId.substring(0,8) + '...' : '-' }}</td>
              <td>{{ log.detail || '-' }}</td>
              <td>{{ log.timestamp | date:'dd/MM/yy HH:mm:ss' }}</td>
            </tr>
          </ng-template>
        </p-table>
      </p-dialog>
    </p-dialog>
    `
})
export class DocumentVersionsComponent implements OnChanges {
    @Input() document!: DocumentModel;
    @Input() visible = false;
    @Output() visibleChange = new EventEmitter<boolean>();

    private svc = inject(DocumentService);

    versions = signal<DocumentVersionModel[]>([]);
    loading = signal(false);
    uploading = signal(false);
    error = signal('');

    showUploadDialog = false;
    showOoDialog = false;
    showAuditDialog = false;
    auditLogs = signal<AuditLogEntry[]>([]);
    auditLoading = signal(false);
    changeReason = '';
    selectedFile: File | null = null;
    ooDocId = signal<string | null>(null);
    ooVersionId = signal<string | null>(null);

    ngOnChanges(): void {
        if (this.document && this.visible) {
            this.loadVersions();
        }
    }

    loadVersions(): void {
        this.loading.set(true);
        this.svc.listVersions(this.document.id).subscribe({
            next: vs => { this.versions.set(vs); this.loading.set(false); },
            error: e => { this.error.set(e.message); this.loading.set(false); }
        });
    }

    onFileSelected(event: { files: File[] }): void {
        this.selectedFile = event.files?.[0] ?? null;
    }

    uploadVersion(): void {
        if (!this.selectedFile) return;
        this.uploading.set(true);
        this.svc.uploadVersion(this.document.id, this.selectedFile, this.changeReason).subscribe({
            next: v => {
                this.versions.update(vs => [v, ...vs]);
                this.showUploadDialog = false;
                this.selectedFile = null;
                this.changeReason = '';
                this.uploading.set(false);
            },
            error: e => { this.error.set(e.message); this.uploading.set(false); }
        });
    }

    download(v: DocumentVersionModel): void {
        window.open(`/api/documents/${this.document.id}/versions/${v.id}/download`, '_blank');
    }

    openOnlyOffice(v: DocumentVersionModel): void {
        this.ooDocId.set(this.document.id);
        this.ooVersionId.set(v.id);
        this.showOoDialog = true;
    }

    sign(v: DocumentVersionModel): void {
        this.svc.signVersion(this.document.id, v.id).subscribe({
            next: (signed: DocumentVersionModel) => this.versions.update(vs => [signed, ...vs]),
            error: (e: Error) => this.error.set(e.message)
        });
    }

    loadAudit(): void {
        this.auditLoading.set(true);
        this.svc.getAuditLogs(this.document.id).subscribe({
            next: logs => { this.auditLogs.set(logs); this.auditLoading.set(false); this.showAuditDialog = true; },
            error: e => { this.error.set(e.message); this.auditLoading.set(false); }
        });
    }

    isEditable(v: DocumentVersionModel): boolean {
        return ['application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        ].includes(v.mimeType);
    }

    formatSize(bytes: number): string {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }

    typeSeverity(type: VersionType): 'success' | 'info' | 'warn' {
        return type === 'SIGNED' ? 'success' : type === 'EDITABLE' ? 'warn' : 'info';
    }

    auditSeverity(action: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
        if (['UPLOADED', 'SIGNED', 'APPROVED'].includes(action)) return 'success';
        if (['EDIT_STARTED', 'EDIT_SAVED', 'VIEWED', 'DOWNLOADED'].includes(action)) return 'info';
        if (['CONVERTED'].includes(action)) return 'warn';
        if (['DELETED', 'OBSERVED'].includes(action)) return 'danger';
        return 'info';
    }
}
