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
      providers: [provideRouter([]), MessageService, { provide: FormAdminService, useValue: service },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ templateId: 't1', versionId }) } } }],
    }).compileComponents();
    fixture = TestBed.createComponent(FormDesignerComponent);
    component = fixture.componentInstance;
    if (autoDetect) fixture.detectChanges();
  }

  it('DRAFT enables editing', async () => { await configure(); expect(component.isDraft).toBeTrue(); });
  it('PUBLISHED is read-only', async () => { await configure('v1', 't1', 'PUBLISHED'); expect(component.isDraft).toBeFalse(); });

  it('adds field with unique ID and unique key', async () => {
    await configure();
    component.addField('TEXT');
    component.addField('TEXT');
    expect(component.fields().length).toBe(2);
    expect(component.fields()[0].id).not.toBe(component.fields()[1].id);
    expect(component.fields()[0].key).not.toBe(component.fields()[1].key);
  });

  it('key is unique after delete and re-add', async () => {
    await configure();
    component.addField('TEXT'); // campo1
    const id = component.fields()[0].id;
    component.removeField(id);
    component.addField('TEXT'); // should be campo1 again
    expect(component.fields()[0].key).toBe('campo1');
  });

  it('PUBLISHED rejects all mutations', async () => {
    await configure('v1', 't1', 'PUBLISHED');
    component.addField('TEXT');
    component.updateField({ label: 'X' });
    component.removeField('x');
    component.moveField(0, 1);
    component.guardar();
    expect(component.fields()).toEqual([]);
    expect(component.isDirty()).toBeFalse();
    expect(service.updateVersion).not.toHaveBeenCalled();
  });

  it('moveField invalid does not mark dirty', async () => {
    await configure();
    component.addField('TEXT');
    component.isDirty.set(false);
    component.moveField(0, -1); // invalid
    expect(component.isDirty()).toBeFalse();
    component.moveField(0, 1); // invalid (only 1 field)
    expect(component.isDirty()).toBeFalse();
  });

  it('moveField reorders correctly', async () => {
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

  it('key collision after delete and re-add preserves all uniqueness', async () => {
    await configure();
    component.addField('TEXT');   // campo1
    component.addField('NUMBER'); // campo2
    const firstId = component.fields()[0].id;
    component.removeField(firstId); // remove campo1
    component.addField('DATE');   // should reuse campo1
    const keys = component.fields().map(f => f.key);
    expect(keys).toContain('campo1');
    expect(keys).toContain('campo2');
    expect(new Set(keys).size).toBe(2);
  });

  it('ARCHIVED rejects all mutations', async () => {
    await configure('v1', 't1', 'ARCHIVED');
    component.addField('TEXT');
    component.updateField({ label: 'X' });
    component.removeField('x');
    component.moveField(0, 1);
    component.guardar();
    expect(component.fields()).toEqual([]);
    expect(component.isDirty()).toBeFalse();
    expect(service.updateVersion).not.toHaveBeenCalled();
  });

  it('validate shows errors', async () => {
    await configure();
    service.validateVersion.and.returnValue(of({ valid: false, errors: ['E1', 'E2'] }));
    component.validar();
    expect(component.validationErrors()).toEqual(['E1', 'E2']);
  });
});
