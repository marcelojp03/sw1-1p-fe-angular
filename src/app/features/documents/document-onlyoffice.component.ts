import { CommonModule } from '@angular/common';
import { Component, EventEmitter, inject, Input, OnChanges, Output, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { DocumentEditorModule, type IConfig } from '@onlyoffice/document-editor-angular';
import { DocumentService } from '@/core/services/document.service';

@Component({
    selector: 'app-document-onlyoffice',
    standalone: true,
    imports: [CommonModule, DialogModule, ButtonModule, ProgressSpinnerModule, MessageModule, DocumentEditorModule],
    template: `
    <p-dialog header="Editor de documento" [(visible)]="visible"
      (visibleChange)="onVisibleChange($event)"
      (onShow)="onDialogShow()"
      [modal]="true" [style]="{width:'95vw', height:'95vh'}"
      [contentStyle]="{padding:'0', overflow:'hidden', height:'calc(95vh - 80px)'}"
      [draggable]="false"
      [maximizable]="true" appendTo="body">

      @if (error()) {
        <p-message severity="error" [text]="error()" class="mb-2 block" />
      }

      @if (loading()) {
        <div class="flex justify-center items-center" style="height:100%">
          <p-progress-spinner strokeWidth="4" />
        </div>
      }

      @if (showEditor && editorConfig()) {
        <document-editor
          [id]="editorId"
          [documentServerUrl]="serverUrl()"
          [config]="editorConfig()!"
          style="display:block;width:100%;height:100%"
          [events_onDocumentReady]="onDocumentReady"
          [events_onError]="onEditorError"
          [onLoadComponentError]="onLoadComponentError" />
      }
    </p-dialog>
    `
})
export class DocumentOnlyofficeComponent implements OnChanges {
    @Input({ required: true }) documentId!: string;
    @Input({ required: true }) versionId!: string;
    @Input() visible = false;
    @Output() visibleChange = new EventEmitter<boolean>();

    private svc = inject(DocumentService);

    serverUrl = signal('');
    editorConfig = signal<IConfig | null>(null);
    loading = signal(false);
    error = signal('');
    showEditor = false;
    editorId = 'oo-editor';

    ngOnChanges(): void {
        if (this.visible && this.documentId && this.versionId) {
            this.loadEditor();
        }
        if (!this.visible) {
            this.showEditor = false;
            this.editorConfig.set(null);
            this.error.set('');
        }
    }

    onVisibleChange(v: boolean): void {
        this.visibleChange.emit(v);
        if (!v) {
            this.showEditor = false;
            this.editorConfig.set(null);
            this.error.set('');
        }
    }

    onDialogShow(): void {
        setTimeout(() => { this.showEditor = true; }, 400);
    }

    private loadEditor(): void {
        this.loading.set(true);
        this.error.set('');
        this.editorConfig.set(null);
        this.showEditor = false;
        this.editorId = 'oo-editor-' + Date.now();
        this.svc.getOnlyOfficeToken(this.documentId, this.versionId).subscribe({
            next: (resp) => {
                this.serverUrl.set(resp.onlyofficeUrl);
                const config: IConfig = {
                    document: {
                        fileType: resp.document.fileType,
                        key: resp.document.key,
                        title: resp.document.title,
                        url: resp.document.url
                    },
                    documentType: resp.documentType as IConfig['documentType'],
                    editorConfig: {
                        callbackUrl: resp.editorConfig.callbackUrl,
                        user: resp.editorConfig.user,
                        customization: resp.editorConfig.customization
                    },
                    token: resp.token,
                    width: '100%',
                    height: '100%'
                };
                this.editorConfig.set(config);
                this.loading.set(false);
            },
            error: (e) => {
                this.error.set(e.message ?? 'Error al cargar el editor');
                this.loading.set(false);
            }
        });
    }

    onDocumentReady = (_event: object): void => { /* Editor listo */ };
    onEditorError = (_event: object): void => {
        this.error.set('Error en el editor de documentos OnlyOffice');
    };
    onLoadComponentError = (_errorCode: number, errorDescription: string): void => {
        this.error.set(errorDescription);
    };
}
