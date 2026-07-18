import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { FormDetailComponent } from './form-detail.component';
import { FormAdminService } from './form-admin.service';
import type { FormTemplate, FormVersion } from './form-admin.model';
import { By } from '@angular/platform-browser';

describe('FormDetailComponent', () => {
  let fixture: ComponentFixture<FormDetailComponent>;
  let component: FormDetailComponent;
  let router: Router;
  let service: jasmine.SpyObj<FormAdminService>;

  const template: FormTemplate = { id: 't1', code: 'F1', name: 'Form', active: true, organizationId: 'org-1', createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01' };

  const version = (id: string, num: number, status: string): FormVersion => ({
    id, formTemplateId: 't1', versionNumber: num, status: status as FormVersion['status'],
    fields: [], createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01',
  });

  beforeEach(async () => {
    service = jasmine.createSpyObj<FormAdminService>('FormAdminService', [
      'getTemplate', 'listVersions', 'createVersion',
    ]);
    service.getTemplate.and.returnValue(of(template));
    service.listVersions.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [FormDetailComponent],
      providers: [
        provideRouter([]),
        MessageService,
        { provide: FormAdminService, useValue: service },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ templateId: 't1' }) } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FormDetailComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('loads template and versions', () => {
    expect(service.getTemplate).toHaveBeenCalledWith('t1');
    expect(component.template()?.id).toBe('t1');
  });

  it('createVersion sends fields=[]', () => {
    service.createVersion.and.returnValue(of(version('v1', 1, 'DRAFT')));
    component.crearVersion();
    expect(service.createVersion).toHaveBeenCalledWith('t1', []);
    expect(service.listVersions).toHaveBeenCalledTimes(2);
  });

  it('navigates to designer for DRAFT, PUBLISHED and ARCHIVED', () => {
    const spy = spyOn(router, 'navigate');
    const draft = version('v1', 1, 'DRAFT');
    const pub = version('v2', 2, 'PUBLISHED');
    const archived = version('v3', 3, 'ARCHIVED');

    component.abrirDisenador(draft);
    expect(spy).toHaveBeenCalledWith(['/admin/formularios/t1/versiones/v1/disenador']);

    component.abrirDisenador(pub);
    expect(spy).toHaveBeenCalledWith(['/admin/formularios/t1/versiones/v2/disenador']);

    component.abrirDisenador(archived);
    expect(spy).toHaveBeenCalledWith(['/admin/formularios/t1/versiones/v3/disenador']);
  });
});
