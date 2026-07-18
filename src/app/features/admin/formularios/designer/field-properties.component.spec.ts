import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FieldPropertiesComponent } from './field-properties.component';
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
});
