import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormCanvasComponent } from './form-canvas.component';
import type { FormFieldDefinition } from '../form-admin.model';
import { By } from '@angular/platform-browser';

describe('FormCanvasComponent', () => {
  let fixture: ComponentFixture<FormCanvasComponent>;
  let component: FormCanvasComponent;

  const textField: FormFieldDefinition = { id: 'f1', key: 'nombre', type: 'TEXT', label: 'Nombre', required: true, readOnly: false, validation: {}, options: [], columns: [] };
  const numField: FormFieldDefinition = { id: 'f2', key: 'edad', type: 'NUMBER', label: 'Edad', required: false, readOnly: false, validation: {}, options: [], columns: [] };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FormCanvasComponent] }).compileComponents();
    fixture = TestBed.createComponent(FormCanvasComponent);
    component = fixture.componentInstance;
  });

  it('shows empty message', () => {
    fixture.componentRef.setInput('fields', []);
    fixture.componentRef.setInput('disabled', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Agregá');
  });

  it('emits select on click', () => {
    spyOn(component.select, 'emit');
    fixture.componentRef.setInput('fields', [textField]);
    fixture.detectChanges();
    fixture.debugElement.query(By.css('.field-row')).nativeElement.click();
    expect(component.select.emit).toHaveBeenCalledWith('f1');
  });

  it('emits remove', () => {
    spyOn(component.remove, 'emit');
    fixture.componentRef.setInput('fields', [textField]);
    fixture.detectChanges();
    fixture.debugElement.queryAll(By.css('button'))[2].nativeElement.click();
    expect(component.remove.emit).toHaveBeenCalledWith('f1');
  });

  it('emits moveDown for first item', () => {
    spyOn(component.moveDown, 'emit');
    fixture.componentRef.setInput('fields', [textField, numField]);
    fixture.detectChanges();
    fixture.debugElement.queryAll(By.css('button'))[1].nativeElement.click();
    expect(component.moveDown.emit).toHaveBeenCalledWith(0);
  });

  it('emits moveUp for second item', () => {
    spyOn(component.moveUp, 'emit');
    fixture.componentRef.setInput('fields', [textField, numField]);
    fixture.detectChanges();
    const rows = fixture.debugElement.queryAll(By.css('.field-row'));
    const secondRowBtns = rows[1].queryAll(By.css('button'));
    secondRowBtns[0].nativeElement.click(); // moveUp
    expect(component.moveUp.emit).toHaveBeenCalledWith(1);
  });

  it('hides actions when disabled', () => {
    fixture.componentRef.setInput('fields', [textField]);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('.field-actions'))).toBeNull();
  });

  it('shows required asterisk', () => {
    fixture.componentRef.setInput('fields', [textField]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('*');
  });
});
