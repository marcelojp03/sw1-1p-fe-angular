import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import type {
  FormTemplate,
  FormVersion,
  FormFieldDefinition,
  ValidationResult,
  CreateFormTemplateRequest,
  UpdateFormTemplateRequest,
} from './form-admin.model';

@Injectable({ providedIn: 'root' })
export class FormAdminService {
  private http = inject(HttpClient);
  private base = `${environment.api.baseUrl}/admin/form-templates`;
  private versionBase = `${environment.api.baseUrl}/admin/form-versions`;

  // Templates
  createTemplate(req: CreateFormTemplateRequest): Observable<FormTemplate> {
    return this.http.post<FormTemplate>(this.base, req);
  }

  listTemplates(): Observable<FormTemplate[]> {
    return this.http.get<FormTemplate[]>(this.base);
  }

  getTemplate(id: string): Observable<FormTemplate> {
    return this.http.get<FormTemplate>(`${this.base}/${id}`);
  }

  updateTemplate(id: string, req: UpdateFormTemplateRequest): Observable<FormTemplate> {
    return this.http.put<FormTemplate>(`${this.base}/${id}`, req);
  }

  // Versions (under templates)
  createVersion(templateId: string, fields: FormFieldDefinition[]): Observable<FormVersion> {
    return this.http.post<FormVersion>(`${this.base}/${templateId}/versions`, { fields });
  }

  listVersions(templateId: string): Observable<FormVersion[]> {
    return this.http.get<FormVersion[]>(`${this.base}/${templateId}/versions`);
  }

  // Versions (standalone)
  getVersion(versionId: string): Observable<FormVersion> {
    return this.http.get<FormVersion>(`${this.versionBase}/${versionId}`);
  }

  updateVersion(versionId: string, fields: FormFieldDefinition[]): Observable<FormVersion> {
    return this.http.put<FormVersion>(`${this.versionBase}/${versionId}`, { fields });
  }

  validateVersion(versionId: string): Observable<ValidationResult> {
    return this.http.post<ValidationResult>(`${this.versionBase}/${versionId}/validate`, {});
  }

  publishVersion(versionId: string): Observable<FormVersion> {
    return this.http.post<FormVersion>(`${this.versionBase}/${versionId}/publish`, {});
  }
}
