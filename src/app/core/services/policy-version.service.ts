import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PolicyVersion {
  id: string;
  policyId: string;
  versionNumber: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  bpmnXml: string;
  createdBy: string;
  createdAt: string;
  publishedAt: string | null;
}

export interface NodeConfiguration {
  id?: string;
  policyId?: string;
  policyVersionId?: string;
  bpmnElementId: string;
  taskKind?: string;
  assignmentMode?: string;
  departmentId?: string;
  formTemplateVersionId?: string;
  slaHours?: number;
  label?: string;
  description?: string;
}

@Injectable({ providedIn: 'root' })
export class PolicyVersionService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.api.baseUrl}/policies`;

  createDraft(policyId: string): Observable<PolicyVersion> {
    return this.http.post<PolicyVersion>(`${this.base}/${policyId}/versions`, {});
  }

  listVersions(policyId: string): Observable<PolicyVersion[]> {
    return this.http.get<PolicyVersion[]>(`${this.base}/${policyId}/versions`);
  }

  getVersion(policyId: string, versionId: string): Observable<PolicyVersion> {
    return this.http.get<PolicyVersion>(`${this.base}/${policyId}/versions/${versionId}`);
  }

  saveDiagram(policyId: string, versionId: string, bpmnXml: string): Observable<PolicyVersion> {
    return this.http.put<PolicyVersion>(`${this.base}/${policyId}/versions/${versionId}/diagram`, { bpmnXml });
  }

  getNodes(policyId: string, versionId: string): Observable<NodeConfiguration[]> {
    return this.http.get<NodeConfiguration[]>(`${this.base}/${policyId}/versions/${versionId}/nodes`);
  }

  saveNode(policyId: string, versionId: string, elementId: string, config: NodeConfiguration): Observable<NodeConfiguration> {
    return this.http.put<NodeConfiguration>(`${this.base}/${policyId}/versions/${versionId}/nodes/${elementId}`, config);
  }

  deleteNode(policyId: string, versionId: string, elementId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${policyId}/versions/${versionId}/nodes/${elementId}`);
  }

  publish(policyId: string, versionId: string): Observable<PolicyVersion> {
    return this.http.post<PolicyVersion>(`${this.base}/${policyId}/versions/${versionId}/publish`, {});
  }

  validate(policyId: string, versionId: string): Observable<ValidationResult> {
    return this.http.post<ValidationResult>(`${this.base}/${policyId}/versions/${versionId}/validate`, {});
  }
}

export interface ValidationResult {
  valid: boolean;
  violations: { code: string; elementId: string | null; message: string }[];
}
