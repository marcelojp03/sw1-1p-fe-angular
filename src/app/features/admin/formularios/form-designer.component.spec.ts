import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { FormDesignerComponent } from './form-designer.component';
import type { FormTemplate } from './form-admin.model';
import { environment } from '../../../../environments/environment';
import { By } from '@angular/platform-browser';

describe('FormDesignerComponent', () => {
  let fixture: ComponentFixture<FormDesignerComponent>;
  let component: FormDesignerComponent;
  let httpMock: HttpTestingController;
  let router: Router;
  const tBase = `${environment.api.baseUrl}/admin/form-templates`;
  const vBase = `${environment.api.baseUrl}/admin/form-versions`;

  const template = (id: string): FormTemplate => ({
    id, code: 'F1', name: 'Form', active: true, organizationId: 'org-1',
    createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01',
  });

  function setup(templateId = 't1', versionId = 'v1') {
    return TestBed.configureTestingModule({
      imports: [FormDesignerComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        MessageService,
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ templateId, versionId }) } } },
      ],
    }).compileComponents();
  }

  async function init(templateId = 't1', versionId = 'v1') {
    await setup(templateId, versionId);
    fixture = TestBed.createComponent(FormDesignerComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture.detectChanges();
    httpMock.expectOne(`${tBase}/t1`).flush(template('t1'));
  }

  it('DRAFT enables editing', async () => {
    await init();
    httpMock.expectOne(`${vBase}/v1`).flush({ id: 'v1', formTemplateId: 't1', versionNumber: 1, status: 'DRAFT', fields: [] });
    fixture.detectChanges();
    expect(component.isDraft).toBeTrue();
    expect(fixture.debugElement.query(By.css('button[label="Guardar"]'))).toBeTruthy();
  });

  it('PUBLISHED is read-only', async () => {
    await init();
    httpMock.expectOne(`${vBase}/v1`).flush({ id: 'v1', formTemplateId: 't1', versionNumber: 1, status: 'PUBLISHED', fields: [] });
    fixture.detectChanges();
    expect(component.isDraft).toBeFalse();
  });

  it('ARCHIVED is read-only', async () => {
    await init();
    httpMock.expectOne(`${vBase}/v1`).flush({ id: 'v1', formTemplateId: 't1', versionNumber: 1, status: 'ARCHIVED', fields: [] });
    fixture.detectChanges();
    expect(component.isDraft).toBeFalse();
  });

  it('mismatched formTemplateId redirects', async () => {
    const spy = spyOn(router, 'navigate');
    await init();
    httpMock.expectOne(`${vBase}/v1`).flush({ id: 'v1', formTemplateId: 't2', versionNumber: 1, status: 'DRAFT', fields: [] });
    fixture.detectChanges();
    expect(spy).toHaveBeenCalledWith(['/admin/formularios', 't1']);
    spyOn(console, 'error'); // suppress toast error
  });

  it('validate shows multiple errors', async () => {
    await init();
    httpMock.expectOne(`${vBase}/v1`).flush({ id: 'v1', formTemplateId: 't1', versionNumber: 1, status: 'DRAFT', fields: [] });
    fixture.detectChanges();

    component.validar();
    const req = httpMock.expectOne(`${vBase}/v1/validate`);
    req.flush({ valid: false, errors: ['Error A', 'Error B'] });
    fixture.detectChanges();

    expect(component.validationErrors()).toEqual(['Error A', 'Error B']);
  });

  it('publish button is not visible', async () => {
    await init();
    httpMock.expectOne(`${vBase}/v1`).flush({ id: 'v1', formTemplateId: 't1', versionNumber: 1, status: 'DRAFT', fields: [] });
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('button[label="Publicar"]'))).toBeNull();
  });
});
