import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { FormDesignerComponent } from './form-designer.component';
import { FormAdminService } from '../form-admin.service';
import type { FormTemplate, FormVersion } from '../form-admin.model';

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
    service = jasmine.createSpyObj<FormAdminService>('FormAdminService', ['getTemplate', 'getVersion', 'updateVersion', 'validateVersion']);
    service.getTemplate.and.returnValue(of(template));
    service.getVersion.and.returnValue(of(version(versionId, formTemplateId, status)));

    await TestBed.configureTestingModule({
      imports: [FormDesignerComponent],
      providers: [
        provideRouter([]), MessageService,
        { provide: FormAdminService, useValue: service },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ templateId: 't1', versionId }) } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FormDesignerComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    if (autoDetect) fixture.detectChanges();
  }

  it('DRAFT enables editing', async () => { await configure(); expect(component.isDraft).toBeTrue(); });
  it('PUBLISHED is read-only', async () => { await configure('v1', 't1', 'PUBLISHED'); expect(component.isDraft).toBeFalse(); });
  it('ARCHIVED is read-only', async () => { await configure('v1', 't1', 'ARCHIVED'); expect(component.isDraft).toBeFalse(); });

  it('adds TEXT field with unique ID and marks dirty', async () => {
    await configure();
    component.addField('TEXT');
    expect(component.fields().length).toBe(1);
    expect(component.fields()[0].type).toBe('TEXT');
    expect(component.fields()[0].id).toBeTruthy();
    expect(component.isDirty()).toBeTrue();
  });

  it('adds TEXTAREA, NUMBER, DATE, DATETIME fields', async () => {
    await configure();
    for (const t of ['TEXTAREA', 'NUMBER', 'DATE', 'DATETIME'] as const) {
      component.addField(t);
      expect(component.fields().some(f => f.type === t)).toBeTrue();
    }
    expect(component.fields().length).toBe(4);
  });

  it('edits field properties', async () => {
    await configure();
    component.addField('TEXT');
    const id = component.fields()[0].id;
    component.selectField(id);
    component.updateField({ label: 'Nombre', required: true });
    const f = component.fields()[0];
    expect(f.label).toBe('Nombre');
    expect(f.required).toBeTrue();
  });

  it('removes field and clears selection', async () => {
    await configure();
    component.addField('TEXT');
    const id = component.fields()[0].id;
    component.removeField(id);
    expect(component.fields().length).toBe(0);
    expect(component.selectedFieldId()).toBeNull();
  });

  it('reorders fields', async () => {
    await configure();
    component.addField('TEXT');
    component.addField('NUMBER');
    expect(component.fields()[0].type).toBe('TEXT');
    component.moveField(0, 1);
    expect(component.fields()[0].type).toBe('NUMBER');
  });

  it('save sends fields and clears dirty', async () => {
    await configure();
    service.updateVersion.and.returnValue(of(version('v1', 't1', 'DRAFT')));
    component.addField('TEXT');
    component.guardar();
    expect(service.updateVersion).toHaveBeenCalledWith('v1', jasmine.any(Array));
    expect(component.isDirty()).toBeFalse();
  });

  it('validate shows errors', async () => {
    await configure();
    service.validateVersion.and.returnValue(of({ valid: false, errors: ['E1', 'E2'] }));
    component.validar();
    expect(component.validationErrors()).toEqual(['E1', 'E2']);
  });

  it('PUBLISHED cannot edit', async () => {
    await configure('v1', 't1', 'PUBLISHED');
    expect(component.isDraft).toBeFalse();
  });
});
