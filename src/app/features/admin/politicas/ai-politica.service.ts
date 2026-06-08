import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
    SuggestWorkflowRequest,
    SuggestWorkflowResponse,
    SuggestFormFieldsRequest,
    SuggestFormFieldsResponse,
    AnalyzeBottlenecksRequest,
    AnalyzeBottlenecksResponse,
    GenerateDiagramRequest,
    GenerateDiagramResponse,
    NlReportRequest,
    NlReportResponse,
    RoutingPredictionsPage,
} from './ai-politica.model';

@Injectable({ providedIn: 'root' })
export class AiPoliticaService {
    private http = inject(HttpClient);
    private base = `${environment.api.baseUrl}/ai`;

    suggestWorkflow(req: SuggestWorkflowRequest, organizationId: string, policyId?: string): Observable<SuggestWorkflowResponse> {
        let params = new HttpParams().set('organizationId', organizationId);
        if (policyId) params = params.set('policyId', policyId);
        return this.http.post<SuggestWorkflowResponse>(`${this.base}/suggest-workflow`, req, { params });
    }

    suggestFormFields(req: SuggestFormFieldsRequest, organizationId: string, policyId?: string): Observable<SuggestFormFieldsResponse> {
        let params = new HttpParams().set('organizationId', organizationId);
        if (policyId) params = params.set('policyId', policyId);
        return this.http.post<SuggestFormFieldsResponse>(`${this.base}/suggest-form-fields`, req, { params });
    }

    analyzeBottlenecks(req: AnalyzeBottlenecksRequest, organizationId: string, policyId?: string): Observable<AnalyzeBottlenecksResponse> {
        let params = new HttpParams().set('organizationId', organizationId);
        if (policyId) params = params.set('policyId', policyId);
        return this.http.post<AnalyzeBottlenecksResponse>(`${this.base}/analyze-bottlenecks`, req, { params });
    }

    generateDiagram(req: GenerateDiagramRequest, organizationId: string, policyId?: string): Observable<GenerateDiagramResponse> {
        let params = new HttpParams().set('organizationId', organizationId);
        if (policyId) params = params.set('policyId', policyId);
        return this.http.post<GenerateDiagramResponse>(`${this.base}/generate-diagram`, req, { params });
    }

    nlReport(req: NlReportRequest): Observable<NlReportResponse> {
        return this.http.post<NlReportResponse>(`${this.base}/nl-report`, req);
    }

    getRoutingLogs(organizationId: string, page = 0, size = 20): Observable<RoutingPredictionsPage> {
        const params = new HttpParams()
            .set('organizationId', organizationId)
            .set('page', page)
            .set('size', size);
        return this.http.get<RoutingPredictionsPage>(`${this.base}/routing-logs`, { params });
    }
}
