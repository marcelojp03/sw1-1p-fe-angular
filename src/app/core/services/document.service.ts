import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
    DocumentModel,
    DocumentVersionModel,
    CreateDocumentRequest,
    OnlyOfficeTokenResponse,
    DocumentStatus
} from '../models/document.model';

@Injectable({ providedIn: 'root' })
export class DocumentService {
    private http = inject(HttpClient);
    private baseUrl = `${environment.api.baseUrl}/documents`;

    createDocument(request: CreateDocumentRequest): Observable<DocumentModel> {
        return this.http.post<DocumentModel>(this.baseUrl, request);
    }

    getDocument(id: string): Observable<DocumentModel> {
        return this.http.get<DocumentModel>(`${this.baseUrl}/${id}`);
    }

    listByScope(scopeReferenceId: string): Observable<DocumentModel[]> {
        return this.http.get<DocumentModel[]>(`${this.baseUrl}/scope/${scopeReferenceId}`);
    }

    listByOrganization(organizationId: string): Observable<DocumentModel[]> {
        return this.http.get<DocumentModel[]>(this.baseUrl, {
            params: new HttpParams().set('organizationId', organizationId)
        });
    }

    updateStatus(id: string, status: DocumentStatus): Observable<DocumentModel> {
        return this.http.patch<DocumentModel>(`${this.baseUrl}/${id}/status`, null, {
            params: new HttpParams().set('status', status)
        });
    }

    addComment(id: string, text: string): Observable<DocumentModel> {
        return this.http.post<DocumentModel>(`${this.baseUrl}/${id}/comments`, { text });
    }

    uploadVersion(id: string, file: File, changeReason?: string, versionType = 'ORIGINAL'): Observable<DocumentVersionModel> {
        const formData = new FormData();
        formData.append('file', file);
        if (changeReason) formData.append('changeReason', changeReason);
        formData.append('versionType', versionType);
        return this.http.post<DocumentVersionModel>(`${this.baseUrl}/${id}/versions`, formData);
    }

    listVersions(id: string): Observable<DocumentVersionModel[]> {
        return this.http.get<DocumentVersionModel[]>(`${this.baseUrl}/${id}/versions`);
    }

    getDownloadUrl(id: string, versionId: string): Observable<{ url: string }> {
        return this.http.get<{ url: string }>(`${this.baseUrl}/${id}/versions/${versionId}/download`);
    }

    getOnlyOfficeToken(id: string, versionId: string): Observable<OnlyOfficeTokenResponse> {
        return this.http.get<OnlyOfficeTokenResponse>(
            `${this.baseUrl}/${id}/versions/${versionId}/onlyoffice-token`
        );
    }

    signVersion(id: string, versionId: string): Observable<DocumentVersionModel> {
        return this.http.post<DocumentVersionModel>(
            `${this.baseUrl}/${id}/versions/${versionId}/sign`, {}
        );
    }

    getAuditLogs(id: string): Observable<AuditLogEntry[]> {
        return this.http.get<AuditLogEntry[]>(`${this.baseUrl}/${id}/audit-logs`);
    }
}

export interface AuditLogEntry {
    documentId: string;
    timestamp: string;
    auditId: string;
    action: string;
    performedBy: string;
    versionId?: string;
    detail?: string;
}
