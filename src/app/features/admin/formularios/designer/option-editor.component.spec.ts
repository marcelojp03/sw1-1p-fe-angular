import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { OptionEditorComponent } from './option-editor.component';
import type { FormOption } from '../form-admin.model';

describe('OptionEditorComponent', () => {
  let fixture: ComponentFixture<OptionEditorComponent>;
  let component: OptionEditorComponent;

  const opt = (value: string, label: string): FormOption => ({ value, label });

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [OptionEditorComponent] }).compileComponents();
    fixture = TestBed.createComponent(OptionEditorComponent);
    component = fixture.componentInstance;
  });

  it('adds an empty option', () => {
    fixture.componentRef.setInput('options', [opt('A', 'Op A')]);
    fixture.detectChanges();
    component.add();
    const opts = component.options();
    expect(opts.length).toBe(2);
    expect(opts[1].value).toBe('');
    expect(opts[1].label).toBe('');
  });

  it('removes an option', () => {
    fixture.componentRef.setInput('options', [opt('A', 'Op A'), opt('B', 'Op B')]);
    fixture.detectChanges();
    component.remove(0);
    expect(component.options().length).toBe(1);
    expect(component.options()[0].value).toBe('B');
  });

  it('updates option value', () => {
    fixture.componentRef.setInput('options', [opt('A', 'Op A')]);
    fixture.detectChanges();
    component.updateOption(0, 'value', 'X');
    expect(component.options()[0].value).toBe('X');
  });

  it('updates option label', () => {
    fixture.componentRef.setInput('options', [opt('A', 'Op A')]);
    fixture.detectChanges();
    component.updateOption(0, 'label', 'Nuevo');
    expect(component.options()[0].label).toBe('Nuevo');
  });

  it('moves option up', () => {
    fixture.componentRef.setInput('options', [opt('A', 'Op A'), opt('B', 'Op B')]);
    fixture.detectChanges();
    component.moveUp(1);
    expect(component.options()[0].value).toBe('B');
    expect(component.options()[1].value).toBe('A');
  });

  it('moves option down', () => {
    fixture.componentRef.setInput('options', [opt('A', 'Op A'), opt('B', 'Op B')]);
    fixture.detectChanges();
    component.moveDown(0);
    expect(component.options()[0].value).toBe('B');
  });

  it('disabled hides add button', () => {
    fixture.componentRef.setInput('options', [opt('A', 'Op A')]);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('p-button[label="Agregar opción"]'))).toBeNull();
  });

  it('does not mutate when disabled', () => {
    const initial = [opt('A', 'Op A'), opt('B', 'Op B')];
    fixture.componentRef.setInput('options', initial);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    component.add();
    component.remove(0);
    component.updateOption(0, 'label', 'X');
    component.moveDown(0);
    component.moveUp(1);
    expect(component.options()).toEqual(initial);
  });

  it('does not mutate for invalid indexes', () => {
    const initial = [opt('A', 'Op A'), opt('B', 'Op B')];
    fixture.componentRef.setInput('options', initial);
    fixture.detectChanges();
    component.remove(-1);
    component.remove(2);
    component.updateOption(-1, 'label', 'X');
    component.updateOption(2, 'label', 'X');
    component.moveUp(0);
    component.moveUp(2);
    component.moveDown(-1);
    component.moveDown(1);
    expect(component.options()).toEqual(initial);
  });
});
