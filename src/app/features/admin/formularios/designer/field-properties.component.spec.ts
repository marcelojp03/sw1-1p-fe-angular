import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FieldPropertiesComponent } from './field-properties.component';
import type { FormFieldDefinition } from '../form-admin.model';
import { FormsModule } from '@angular/forms';

describe('FieldPropertiesComponent', () => {
  let fixture: ComponentFixture<FieldPropertiesComponent>;
  let component: FieldPropertiesComponent;

  const textField: FormFieldDefinition = { id: 'f1', key: 'nombre', type: 'TEXT', label: 'Nombre', required: false, readOnly: false, validation: {}, options: [], columns: [] };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FieldPropertiesComponent, FormsModule] }).compileComponents();
    fixture = TestBed.createComponent(FieldPropertiesComponent);
    component = fixture.componentInstance;
  });

  it('shows placeholder when no field selected', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Seleccioná');
  });

  it('renders field label and key inputs', () => {
    spyOn(component.changed, 'emit');
    fixture.componentRef.setInput('field', textField);
    fixture.detectChanges();
    const inputs = fixture.debugElement.queryAll(By.css('input[pInputText]'));
    expect(inputs.length).toBeGreaterThan(0);
  });

  it('emits label change', () => {
    spyOn(component.changed, 'emit');
    fixture.componentRef.setInput('field', textField);
    fixture.detectChanges();
    const labelInput = fixture.debugElement.queryAll(By.css('input[pInputText]'))[0];
    labelInput.nativeElement.value = 'Nuevo';
    labelInput.nativeElement.dispatchEvent(new Event('input'));
    expect(component.changed.emit).toHaveBeenCalled();
  });
});
