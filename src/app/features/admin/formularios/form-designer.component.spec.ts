import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of, Subject, throwError } from 'rxjs';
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
    service = jasmine.createSpyObj<FormAdminService>('FormAdminService',
      ['getTemplate', 'getVersion', 'updateVersion', 'validateVersion', 'publishVersion']);
    service.getTemplate.and.returnValue(of(template));
    service.getVersion.and.returnValue(of(version(versionId, formTemplateId, status, fields)));
    await TestBed.configureTestingModule({
      imports: [FormDesignerComponent],
      providers: [provideRouter([]), provideNoopAnimations(), MessageService, { provide: FormAdminService, useValue: service },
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

  it('dirty DRAFT saves before validation and only opens confirmation when valid', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    const calls: string[] = [];
    component.isDirty.set(true);
    service.updateVersion.and.callFake(() => {
      calls.push('save');
      return of(version('v1', 't1', 'DRAFT', [existingField]));
    });
    service.validateVersion.and.callFake(() => {
      calls.push('validate');
      return of({ valid: true, errors: [] });
    });

    component.preparePublish();

    expect(calls).toEqual(['save', 'validate']);
    expect(component.isDirty()).toBeFalse();
    expect(component.publishConfirmVisible()).toBeTrue();
    expect(service.publishVersion).not.toHaveBeenCalled();
  });

  it('clean DRAFT validates without saving and opens confirmation', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    service.validateVersion.and.returnValue(of({ valid: true, errors: [] }));

    component.preparePublish();

    expect(service.updateVersion).not.toHaveBeenCalled();
    expect(service.validateVersion).toHaveBeenCalledOnceWith('v1');
    expect(component.publishConfirmVisible()).toBeTrue();
  });

  it('invalid validation shows every error without opening or publishing', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    service.validateVersion.and.returnValue(of({ valid: false, errors: ['E1', 'E2'] }));

    component.preparePublish();

    expect(component.validationErrors()).toEqual(['E1', 'E2']);
    expect(component.publishConfirmVisible()).toBeFalse();
    expect(service.publishVersion).not.toHaveBeenCalled();
  });

  it('save failure stops validation and publication', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    component.isDirty.set(true);
    service.updateVersion.and.returnValue(throwError(() => ({ error: { detail: 'No se pudo guardar' } })));

    component.preparePublish();

    expect(service.validateVersion).not.toHaveBeenCalled();
    expect(service.publishVersion).not.toHaveBeenCalled();
    expect(component.publicationError()).toBe('No se pudo guardar');
  });

  it('validation failure does not open confirmation or publish', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    service.validateVersion.and.returnValue(throwError(() => ({ error: { detail: 'Validación no disponible' } })));

    component.preparePublish();

    expect(component.publishConfirmVisible()).toBeFalse();
    expect(service.publishVersion).not.toHaveBeenCalled();
    expect(component.publicationError()).toBe('Validación no disponible');
  });

  it('cancel closes confirmation without publishing', async () => {
    await configure();
    component.publishConfirmVisible.set(true);

    component.cancelPublish();

    expect(component.publishConfirmVisible()).toBeFalse();
    expect(service.publishVersion).not.toHaveBeenCalled();
  });

  it('double confirmation sends exactly one publish request', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    const response$ = new Subject<FormVersion>();
    service.publishVersion.and.returnValue(response$);
    component.publishConfirmVisible.set(true);

    component.confirmPublish();
    component.confirmPublish();

    expect(service.publishVersion).toHaveBeenCalledOnceWith('v1');
    response$.complete();
  });

  it('successful publication synchronizes fields and immediately becomes read-only', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    const publishedField = { ...existingField, label: 'Persistido' };
    service.publishVersion.and.returnValue(of(version('v1', 't1', 'PUBLISHED', [publishedField])));
    component.selectedFieldId.set(existingField.id);
    component.isDirty.set(true);
    component.publishConfirmVisible.set(true);

    component.confirmPublish();

    expect(component.version()?.status).toBe('PUBLISHED');
    expect(component.isDraft).toBeFalse();
    expect(component.isDirty()).toBeFalse();
    expect(component.editorDisabled()).toBeTrue();
    expect(component.fields()).toEqual([publishedField]);
    expect(component.selectedFieldId()).toBe(existingField.id);
    expect(component.publishConfirmVisible()).toBeFalse();
  });

  it('409 keeps DRAFT and shows the backend detail', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    service.publishVersion.and.returnValue(throwError(() => ({
      status: 409,
      error: { detail: 'La versión fue publicada por otro usuario' },
    })));
    component.publishConfirmVisible.set(true);

    component.confirmPublish();

    expect(component.version()?.status).toBe('DRAFT');
    expect(component.publicationError()).toBe('La versión fue publicada por otro usuario');
    expect(component.publishConfirmVisible()).toBeFalse();
  });

  it('422 keeps DRAFT and exposes all backend validation errors', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    service.publishVersion.and.returnValue(throwError(() => ({
      status: 422,
      error: { detail: 'Error 1; Error 2' },
    })));
    component.publishConfirmVisible.set(true);

    component.confirmPublish();

    expect(component.version()?.status).toBe('DRAFT');
    expect(component.validationErrors()).toEqual(['Error 1', 'Error 2']);
    expect(component.publicationError()).toBe('Error 1; Error 2');
  });

  it('double prepare click starts only one validation request', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    const validation$ = new Subject<{ valid: boolean; errors: string[] }>();
    service.validateVersion.and.returnValue(validation$);

    component.preparePublish();
    component.preparePublish();

    expect(service.validateVersion).toHaveBeenCalledTimes(1);
    validation$.next({ valid: true, errors: [] });
    validation$.complete();
  });

  it('double prepare click starts only one dirty save request', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    const save$ = new Subject<FormVersion>();
    component.isDirty.set(true);
    service.updateVersion.and.returnValue(save$);

    component.preparePublish();
    component.preparePublish();

    expect(service.updateVersion).toHaveBeenCalledTimes(1);
    expect(service.validateVersion).not.toHaveBeenCalled();
    save$.complete();
  });

  for (const status of ['PUBLISHED', 'ARCHIVED'] as const) {
    it(`${status} hides publish and rejects preparePublish`, async () => {
      await configure('v1', 't1', status, true, [existingField]);
      fixture.detectChanges();

      component.preparePublish();

      const publishButton = fixture.debugElement.queryAll(By.css('p-button'))
        .find(button => button.componentInstance.label === 'Publicar');
      expect(publishButton).toBeUndefined();
      expect(service.updateVersion).not.toHaveBeenCalled();
      expect(service.validateVersion).not.toHaveBeenCalled();
      expect(service.publishVersion).not.toHaveBeenCalled();
    });
  }

  it('DRAFT template shows publish and the immutable confirmation warning', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    const publishButton = fixture.debugElement.queryAll(By.css('p-button'))
      .find(button => button.componentInstance.label === 'Publicar');
    expect(publishButton).toBeDefined();

    service.validateVersion.and.returnValue(of({ valid: true, errors: [] }));
    component.preparePublish();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('dejará de ser editable');
  });

  it('template cancel action closes the confirmation', async () => {
    await configure();
    component.publishConfirmVisible.set(true);
    fixture.detectChanges();
    const cancel = fixture.debugElement.queryAll(By.css('p-button'))
      .find(button => button.componentInstance.label === 'Cancelar');

    cancel?.componentInstance.onClick.emit(new MouseEvent('click'));

    expect(component.publishConfirmVisible()).toBeFalse();
    expect(service.publishVersion).not.toHaveBeenCalled();
  });

  it('template shows operation indicator and disables confirmation while publishing', async () => {
    await configure('v1', 't1', 'DRAFT', true, [existingField]);
    const response$ = new Subject<FormVersion>();
    service.publishVersion.and.returnValue(response$);
    component.publishConfirmVisible.set(true);
    component.confirmPublish();
    fixture.detectChanges();

    const confirm = fixture.debugElement.queryAll(By.css('p-button'))
      .find(button => button.componentInstance.label === 'Publicar versión');
    expect(fixture.nativeElement.textContent).toContain('Publicando versión');
    expect(confirm?.componentInstance.disabled).toBeTrue();
    response$.complete();
  });
});
