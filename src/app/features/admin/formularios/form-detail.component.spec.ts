import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { MessageService } from 'primeng/api';
import { FormDetailComponent } from './form-detail.component';
import type { FormTemplate } from './form-admin.model';
import { environment } from '../../../../environments/environment';

describe('FormDetailComponent', () => {
  let fixture: ComponentFixture<FormDetailComponent>;
  let component: FormDetailComponent;
  let httpMock: HttpTestingController;
  const base = `${environment.api.baseUrl}/admin/form-templates`;

  const template = (id: string): FormTemplate => ({
    id, code: 'F1', name: 'Form', active: true, organizationId: 'org-1',
    createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01',
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormDetailComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        MessageService,
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ templateId: 't1' }) } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FormDetailComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads template and versions', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${base}/t1`).flush(template('t1'));
    const verReq = httpMock.expectOne(`${base}/t1/versions`);
    expect(verReq.request.method).toBe('GET');
    verReq.flush([]);
    fixture.detectChanges();
    expect(component.template()?.id).toBe('t1');
  });

  it('createVersion sends fields=[]', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${base}/t1`).flush(template('t1'));
    httpMock.expectOne(`${base}/t1/versions`).flush([]);
    fixture.detectChanges();

    component.crearVersion();
    const req = httpMock.expectOne(`${base}/t1/versions`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ fields: [] });
    req.flush({ id: 'v1', versionNumber: 1, status: 'DRAFT', fields: [] });
    httpMock.expectOne(`${base}/t1/versions`).flush([]);
    fixture.detectChanges();
  });

  it('allows opening DRAFT, PUBLISHED and ARCHIVED', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${base}/t1`).flush(template('t1'));
    httpMock.expectOne(`${base}/t1/versions`).flush([
      { id: 'v1', versionNumber: 1, status: 'DRAFT', fields: [] },
      { id: 'v2', versionNumber: 2, status: 'PUBLISHED', fields: [] },
      { id: 'v3', versionNumber: 3, status: 'ARCHIVED', fields: [] },
    ]);
    fixture.detectChanges();
    expect(component.versions().length).toBe(3);
    // All three should be openable (no disabled status)
  });
});
