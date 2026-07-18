import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { FormDesignerComponent } from './form-designer.component';
import { FormAdminService } from './form-admin.service';
import type { FormFieldDefinition, FormTemplate, FormVersion } from './form-admin.model';

describe('FormDesignerComponent', () => {
  let fixture: ComponentFixture<FormDesignerComponent>;
  let component: FormDesignerComponent;
  let service: jasmine.SpyObj<FormAdminService>;

  const template: FormTemplate = { id: 't1', code: 'F1', name: 'Form', active: true, organizationId: 'org-1', createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01' };
  const version = (id: string, ftId: string, status: string, fields: FormFieldDefinition[] = []): FormVersion => ({
    id, formTemplateId: ftId, versionNumber: 1, status: status as FormVersion['status'],
    fields, createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01',
  });

  const existingField: FormFieldDefinition = {
    id: 'f1', key: 'tipoSolicitud', type: 'SELECT', label: 'Tipo de solicitud',
    required: true, readOnly: false, validation: {},
    options: [{ value: 'A', label: 'Opción A' }, { value: 'B', label: 'Opción B' }], columns: [],
  };

  async function configure(versionId = 'v1', formTemplateId = 't1', status = 'DRAFT', autoDetect = true, fields: FormFieldDefinition[] = []) {
    service = jasmine.createSpyObj<FormAdminService>('FormAdminService', ['getTemplate', 'getVersion', 'updateVersion', 'validateVersion']);
    service.getTemplate.and.returnValue(of(template));
    service.getVersion.and.returnValue(of(version(versionId, formTemplateId, status, fields)));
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

  it('adds all selection field types with complete unique defaults', async () => {
    await configure();
    component.addField('SELECT');
    component.addField('RADIO');
    component.addField('CHECKBOX');
    component.addField('CHECKLIST');
    const fields = component.fields();
    expect(fields.map(field => field.type)).toEqual(['SELECT', 'RADIO', 'CHECKBOX', 'CHECKLIST']);
    expect(fields.every(field => Boolean(field.id))).toBeTrue();
    expect(new Set(fields.map(field => field.id)).size).toBe(4);
    expect(new Set(fields.map(field => field.key)).size).toBe(4);
    expect(fields.every(field => field.options.length === 0 && field.columns.length === 0)).toBeTrue();
    expect(fields.every(field => Object.keys(field.validation).length === 0)).toBeTrue();
    expect(component.isDirty()).toBeTrue();
    expect(component.selectedFieldId()).toBe(fields[3].id);
  });

  it('adds GRID with complete defaults', async () => {
    await configure(); component.addField('GRID'); const grid = component.fields()[0];
    expect(grid.type).toBe('GRID'); expect(grid.id).toBeTruthy(); expect(grid.key).toBe('campo1');
    expect(grid.columns).toEqual([]); expect(grid.options).toEqual([]); expect(grid.validation).toEqual({});
    expect(component.isDirty()).toBeTrue(); expect(component.selectedFieldId()).toBe(grid.id);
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
    await configure('v1', 't1', 'PUBLISHED', true, [existingField]);
    component.selectField('f1');
    component.updateField({ label: 'X', options: [{ value: 'X', label: 'Alterada' }] });
    component.removeField('f1');
    component.addField('GRID');
    component.moveField(0, 1);
    component.guardar();
    expect(component.fields()).toEqual([existingField]);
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
    await configure('v1', 't1', 'ARCHIVED', true, [existingField]);
    component.selectField('f1');
    component.updateField({ label: 'X', options: [{ value: 'X', label: 'Alterada' }] });
    component.removeField('f1');
    component.addField('GRID');
    component.moveField(0, 1);
    component.guardar();
    expect(component.fields()).toEqual([existingField]);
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
