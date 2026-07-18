import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FieldPropertiesComponent } from './field-properties.component';
import { OptionEditorComponent } from './option-editor.component';
import { GridColumnEditorComponent } from './grid-column-editor.component';
import type { FormFieldDefinition } from '../form-admin.model';

describe('FieldPropertiesComponent', () => {
  let fixture: ComponentFixture<FieldPropertiesComponent>;
  let component: FieldPropertiesComponent;

  const textField: FormFieldDefinition = { id: 'f1', key: 'nombre', type: 'TEXT', label: 'Nombre', required: false, readOnly: false, validation: {}, options: [], columns: [] };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FieldPropertiesComponent] }).compileComponents();
    fixture = TestBed.createComponent(FieldPropertiesComponent);
    component = fixture.componentInstance;
  });

  it('shows placeholder when no field selected', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Seleccioná');
  });

  it('emits label change', () => {
    spyOn(component.changed, 'emit');
    fixture.componentRef.setInput('field', textField);
    fixture.detectChanges();
    component.update({ label: 'Nuevo' });
    expect(component.changed.emit).toHaveBeenCalledWith({ label: 'Nuevo' });
  });

  it('emits key change', () => {
    spyOn(component.changed, 'emit');
    fixture.componentRef.setInput('field', textField);
    fixture.detectChanges();
    component.update({ key: 'miKey' });
    expect(component.changed.emit).toHaveBeenCalledWith({ key: 'miKey' });
  });

  it('emits required and readOnly', () => {
    spyOn(component.changed, 'emit');
    fixture.componentRef.setInput('field', textField);
    fixture.detectChanges();
    component.update({ required: true, readOnly: true });
    expect(component.changed.emit).toHaveBeenCalledWith({ required: true, readOnly: true });
  });

  it('emits TEXT validation (minLength, maxLength, regex)', () => {
    spyOn(component.changed, 'emit');
    fixture.componentRef.setInput('field', textField);
    fixture.detectChanges();
    component.updateValidation({ minLength: 3, maxLength: 50, regex: '^[A-Z].*$' });
    expect(component.changed.emit).toHaveBeenCalledWith({ validation: { minLength: 3, maxLength: 50, regex: '^[A-Z].*$' } });
  });

  it('emits NUMBER validation (min, max)', () => {
    spyOn(component.changed, 'emit');
    fixture.componentRef.setInput('field', { ...textField, type: 'NUMBER' });
    fixture.detectChanges();
    component.updateValidation({ min: 1, max: 100 });
    expect(component.changed.emit).toHaveBeenCalledWith({ validation: { min: 1, max: 100 } });
  });

  for (const type of ['SELECT', 'RADIO', 'CHECKLIST'] as const) {
    it(`shows OptionEditor for ${type}`, () => {
      fixture.componentRef.setInput('field', { ...textField, type });
      fixture.detectChanges();
      expect(fixture.debugElement.query(By.directive(OptionEditorComponent))).toBeTruthy();
    });
  }

  for (const type of ['CHECKBOX', 'TEXT', 'NUMBER'] as const) {
    it(`does not show OptionEditor for ${type}`, () => {
      fixture.componentRef.setInput('field', { ...textField, type });
      fixture.detectChanges();
      expect(fixture.debugElement.query(By.directive(OptionEditorComponent))).toBeNull();
    });
  }

  it('propagates options without mutating the input field', () => {
    const options = [{ value: 'A', label: 'Op A' }];
    const selectField = { ...textField, type: 'SELECT' as const, options };
    const nextOptions = [...options, { value: 'B', label: 'Op B' }];
    spyOn(component.changed, 'emit');
    fixture.componentRef.setInput('field', selectField);
    fixture.detectChanges();
    const editor = fixture.debugElement.query(By.directive(OptionEditorComponent));
    editor.componentInstance.options.set(nextOptions);
    expect(component.changed.emit).toHaveBeenCalledWith({ options: nextOptions });
    expect(selectField.options).toBe(options);
    expect(selectField.options).toEqual([{ value: 'A', label: 'Op A' }]);
  });

  it('emits CHECKLIST limits', () => {
    spyOn(component.changed, 'emit');
    fixture.componentRef.setInput('field', { ...textField, type: 'CHECKLIST' });
    fixture.detectChanges();
    component.updateValidation({ minItems: 1, maxItems: 3 });
    expect(component.changed.emit).toHaveBeenCalledWith({ validation: { minItems: 1, maxItems: 3 } });
  });

  it('passes disabled state to OptionEditor', () => {
    fixture.componentRef.setInput('field', { ...textField, type: 'RADIO' });
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    const editor = fixture.debugElement.query(By.directive(OptionEditorComponent));
    expect(editor.componentInstance.disabled()).toBeTrue();
  });

  it('shows GridColumnEditor only for GRID and propagates columns', () => {
    spyOn(component.changed, 'emit');
    fixture.componentRef.setInput('field', { ...textField, type: 'GRID' }); fixture.detectChanges();
    const editor = fixture.debugElement.query(By.directive(GridColumnEditorComponent));
    expect(editor).toBeTruthy();
    const columns = [{ id: 'c1', key: 'x', label: 'X', type: 'TEXT' as const, required: false, options: [] }];
    editor.componentInstance.columns.set(columns);
    expect(component.changed.emit).toHaveBeenCalledWith({ columns });
    fixture.componentRef.setInput('field', textField); fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(GridColumnEditorComponent))).toBeNull();
  });

  it('emits GRID row limits', () => {
    spyOn(component.changed, 'emit'); fixture.componentRef.setInput('field', { ...textField, type: 'GRID' }); fixture.detectChanges();
    component.updateValidation({ minRows: 1, maxRows: 5 });
    expect(component.changed.emit).toHaveBeenCalledWith({ validation: { minRows: 1, maxRows: 5 } });
  });
});
