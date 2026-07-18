import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { FormAdminService } from './form-admin.service';
import { environment } from '../../../../environments/environment';
import type { FormTemplate, FormVersion, FormFieldDefinition, ValidationResult } from './form-admin.model';

describe('FormAdminService', () => {
  let service: FormAdminService;
  let httpMock: HttpTestingController;
  const base = `${environment.api.baseUrl}/admin`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [FormAdminService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FormAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  // ── Templates ──────────────────────────────────────────────────────────

  it('POST form-templates sends correct body', () => {
    service.createTemplate({ code: 'FORM_X', name: 'Test' }).subscribe();
    const req = httpMock.expectOne(`${base}/form-templates`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ code: 'FORM_X', name: 'Test' });
    req.flush({ id: '1', code: 'FORM_X', name: 'Test', active: true } as FormTemplate);
  });

  it('GET form-templates calls correct URL', () => {
    service.listTemplates().subscribe();
    const req = httpMock.expectOne(`${base}/form-templates`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('GET form-templates/{id} calls correct URL', () => {
    service.getTemplate('t1').subscribe();
    const req = httpMock.expectOne(`${base}/form-templates/t1`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: 't1', code: 'F', name: 'F', active: true } as FormTemplate);
  });

  it('PUT form-templates/{id} preserves description', () => {
    service.updateTemplate('t1', { name: 'N', description: 'D', active: false }).subscribe();
    const req = httpMock.expectOne(`${base}/form-templates/t1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name: 'N', description: 'D', active: false });
    req.flush({} as FormTemplate);
  });

  // ── Versions (under templates) ─────────────────────────────────────────

  it('POST templates/{id}/versions sends fields', () => {
    const fields: FormFieldDefinition[] = [];
    service.createVersion('t1', fields).subscribe();
    const req = httpMock.expectOne(`${base}/form-templates/t1/versions`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ fields: [] });
    req.flush({} as FormVersion);
  });

  it('GET templates/{id}/versions calls correct URL', () => {
    service.listVersions('t1').subscribe();
    const req = httpMock.expectOne(`${base}/form-templates/t1/versions`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  // ── Versions (standalone) ──────────────────────────────────────────────

  it('GET form-versions/{id} calls correct URL', () => {
    service.getVersion('v1').subscribe();
    const req = httpMock.expectOne(`${base}/form-versions/v1`);
    expect(req.request.method).toBe('GET');
    req.flush({} as FormVersion);
  });

  it('PUT form-versions/{id} sends fields', () => {
    service.updateVersion('v1', []).subscribe();
    const req = httpMock.expectOne(`${base}/form-versions/v1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ fields: [] });
    req.flush({} as FormVersion);
  });

  it('POST form-versions/{id}/validate calls correct URL', () => {
    service.validateVersion('v1').subscribe();
    const req = httpMock.expectOne(`${base}/form-versions/v1/validate`);
    expect(req.request.method).toBe('POST');
    req.flush({ valid: true, errors: [] } as ValidationResult);
  });

  it('POST form-versions/{id}/publish calls correct URL', () => {
    service.publishVersion('v1').subscribe();
    const req = httpMock.expectOne(`${base}/form-versions/v1/publish`);
    expect(req.request.method).toBe('POST');
    req.flush({} as FormVersion);
  });
});
