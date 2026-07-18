import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { FormDesignerComponent } from './form-designer.component';
import { FormAdminService } from './form-admin.service';
import type { FormTemplate, FormVersion } from './form-admin.model';

describe('FormDesignerComponent', () => {
  let fixture: ComponentFixture<FormDesignerComponent>;
  let component: FormDesignerComponent;
  let router: Router;
  let service: jasmine.SpyObj<FormAdminService>;

  const template: FormTemplate = { id: 't1', code: 'F1', name: 'Form', active: true, organizationId: 'org-1', createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01' };

  const version = (id: string, ftId: string, status: string): FormVersion => ({
    id, formTemplateId: ftId, versionNumber: 1, status: status as FormVersion['status'],
    fields: [], createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01',
  });

  async function configure(versionId = 'v1', formTemplateId = 't1', status = 'DRAFT', autoDetect = true) {
    service = jasmine.createSpyObj<FormAdminService>('FormAdminService', [
      'getTemplate', 'getVersion', 'updateVersion', 'validateVersion', 'publishVersion',
    ]);
    service.getTemplate.and.returnValue(of(template));
    service.getVersion.and.returnValue(of(version(versionId, formTemplateId, status)));

    await TestBed.configureTestingModule({
      imports: [FormDesignerComponent],
      providers: [
        provideRouter([]),
        MessageService,
        { provide: FormAdminService, useValue: service },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ templateId: 't1', versionId }) } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FormDesignerComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    if (autoDetect) fixture.detectChanges();
  }

  it('redirects when version belongs to other template', async () => {
    await configure('v1', 't2', 'DRAFT', false);
    const spy = spyOn(router, 'navigate').and.resolveTo(true);
    fixture.detectChanges();
    expect(component.version()).toBeNull();
    expect(spy).toHaveBeenCalledWith(['/admin/formularios', 't1']);
  });

  it('DRAFT enables editing', async () => {
    await configure();
    expect(component.isDraft).toBeTrue();
  });

  it('PUBLISHED is read-only', async () => {
    await configure('v1', 't1', 'PUBLISHED');
    expect(component.isDraft).toBeFalse();
  });

  it('ARCHIVED is read-only', async () => {
    await configure('v1', 't1', 'ARCHIVED');
    expect(component.isDraft).toBeFalse();
  });

  it('validate shows errors', async () => {
    await configure();
    service.validateVersion.and.returnValue(of({ valid: false, errors: ['Error A', 'Error B'] }));
    component.validar();
    expect(service.validateVersion).toHaveBeenCalledWith('v1');
    expect(component.validationErrors()).toEqual(['Error A', 'Error B']);
  });

  it('publish button not rendered', async () => {
    await configure();
    const html = fixture.nativeElement.textContent as string;
    expect(html).not.toContain('Publicar');
  });
});
