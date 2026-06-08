import {
    Component, Input, Output, EventEmitter, OnChanges, inject, signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { DocumentEditorModule, type IConfig } from '@onlyoffice/document-editor-angular';
import { DocumentService } from '../../core/services/document.service';

/**
 * Embeds the OnlyOffice Document Editor inside a PrimeNG dialog.
 * Uses the official @onlyoffice/document-editor-angular package.
 * Ref: https://api.onlyoffice.com/editors/angular
 */
@Component({
    selector: 'app-document-onlyoffice',
    standalone: true,
    imports: [CommonModule, DialogModule, ButtonModule, ProgressSpinnerModule, MessageModule, DocumentEditorModule],
    template: `
    <p-dialog header="Editor de documento" [(visible)]="visible"
      (visibleChange)="onVisibleChange($event)"
      [modal]="true" [style]="{width:'90vw', height:'90vh'}" [draggable]="false"
      [maximizable]="true">

      @if (error()) {
        <p-message severity="error" [text]="error()" class="mb-2 block" />
      }

      @if (loading()) {
        <div class="flex justify-center items-center h-64">
          <p-progress-spinner strokeWidth="4" />
        </div>
      }

      @if (editorConfig()) {
        <document-editor
          id="onlyoffice-editor"
          [documentServerUrl]="serverUrl()"
          [config]="editorConfig()!"
          [events_onDocumentReady]="onDocumentReady"
          [events_onError]="onEditorError" />
      }
    </p-dialog>
    `
})
export class DocumentOnlyofficeComponent implements OnChanges {
    @Input() documentId!: string;
    @Input() versionId!: string;
    @Input() visible = false;
    @Output() visibleChange = new EventEmitter<boolean>();

    private svc = inject(DocumentService);

    loading = signal(false);
    error = signal('');
    editorConfig = signal<IConfig | null>(null);
    serverUrl = signal('');

    ngOnChanges(): void {
        if (this.visible && this.documentId && this.versionId) {
            this.loadEditor();
        }
        if (!this.visible) {
            this.editorConfig.set(null);
        }
    }

    onVisibleChange(v: boolean): void {
        this.visibleChange.emit(v);
        if (!v) {
            this.editorConfig.set(null);
            this.error.set('');
        }
    }

    private loadEditor(): void {
        this.loading.set(true);
        this.error.set('');
        this.editorConfig.set(null);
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
                        user: resp.editorConfig.user
                    },
                    token: resp.token,
                    width: '100%',
                    height: 'calc(90vh - 120px)'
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
}
