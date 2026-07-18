import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RadioButton } from 'primeng/radiobutton';
import { Checkbox } from 'primeng/checkbox';
import { Select } from 'primeng/select';
import { FormPreviewComponent } from './form-preview.component';
import type { FormFieldDefinition } from '../form-admin.model';

describe('FormPreviewComponent', () => {
  let fixture: ComponentFixture<FormPreviewComponent>;

  const field = (type: string, required = false): FormFieldDefinition => ({
    id: 'f1', key: 'x', type: type as FormFieldDefinition['type'], label: 'Campo', required, readOnly: false, validation: {}, options: [], columns: [],
  });

  async function render(fields: FormFieldDefinition[]) {
    await TestBed.configureTestingModule({ imports: [FormPreviewComponent] }).compileComponents();
    fixture = TestBed.createComponent(FormPreviewComponent);
    fixture.componentRef.setInput('fields', fields);
    fixture.detectChanges();
  }

  it('renders TEXT input', async () => {
    await render([field('TEXT')]);
    expect(fixture.debugElement.query(By.css('input[pInputText]'))).toBeTruthy();
  });

  it('renders TEXTAREA', async () => {
    await render([field('TEXTAREA')]);
    expect(fixture.debugElement.query(By.css('textarea'))).toBeTruthy();
  });

  it('renders NUMBER', async () => {
    await render([field('NUMBER')]);
    expect(fixture.debugElement.query(By.css('p-inputNumber'))).toBeTruthy();
  });

  it('renders DATE p-datepicker without time', async () => {
    await render([field('DATE')]);
    const dp = fixture.debugElement.query(By.css('p-datepicker'));
    expect(dp).toBeTruthy();
    expect(dp.componentInstance.showTime).toBeFalsy();
  });

  it('renders DATETIME p-datepicker with time enabled', async () => {
    await render([field('DATETIME')]);
    const dp = fixture.debugElement.query(By.css('p-datepicker'));
    expect(dp).toBeTruthy();
    expect(dp.componentInstance.showTime).toBeTrue();
  });

  it('shows required asterisk', async () => {
    await render([field('TEXT', true)]);
    expect(fixture.nativeElement.textContent).toContain('*');
  });

  it('renders SELECT with p-select', async () => {
    await render([{ ...field('SELECT'), options: [{ value: 'A', label: 'Op A' }] }]);
    const select = fixture.debugElement.query(By.directive(Select));
    expect(select.componentInstance.options.length).toBe(1);
    expect(select.componentInstance.disabled()).toBeTrue();
  });

  it('renders RADIO options', async () => {
    await render([{ ...field('RADIO'), options: [{ value: 'A', label: 'Op A' }, { value: 'B', label: 'Op B' }] }]);
    const radios = fixture.debugElement.queryAll(By.directive(RadioButton));
    expect(radios.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Op A');
    expect(fixture.nativeElement.textContent).toContain('Op B');
    expect(radios[0].componentInstance.name()).toBe('f1');
    expect(radios[1].componentInstance.name()).toBe('f1');
    expect(radios[0].componentInstance.inputId).not.toBe(radios[1].componentInstance.inputId);
    expect(radios.every(radio => radio.componentInstance.disabled())).toBeTrue();
  });

  it('renders CHECKBOX binary', async () => {
    await render([field('CHECKBOX')]);
    const checkbox = fixture.debugElement.query(By.directive(Checkbox));
    expect(checkbox.componentInstance.binary).toBeTrue();
    expect(checkbox.componentInstance.disabled()).toBeTrue();
  });

  it('renders CHECKLIST with multiple checkboxes', async () => {
    await render([{ ...field('CHECKLIST'), options: [{ value: 'A', label: 'A' }, { value: 'B', label: 'B' }] }]);
    const cbs = fixture.debugElement.queryAll(By.directive(Checkbox));
    expect(cbs.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('A');
    expect(fixture.nativeElement.textContent).toContain('B');
    expect(cbs.every(checkbox => checkbox.componentInstance.disabled())).toBeTrue();
  });

  it('renders GRID headers, required marker and all disabled column controls', async () => {
    await render([{ ...field('GRID'), columns: [
      { id: 'c1', key: 't', label: 'Texto', type: 'TEXT', required: true, options: [] },
      { id: 'c2', key: 'n', label: 'Número', type: 'NUMBER', required: false, options: [] },
      { id: 'c3', key: 'd', label: 'Fecha', type: 'DATE', required: false, options: [] },
      { id: 'c4', key: 's', label: 'Selección', type: 'SELECT', required: false, options: [{ value: 'A', label: 'A' }] },
      { id: 'c5', key: 'c', label: 'Check', type: 'CHECKBOX', required: false, options: [] },
    ] }]);
    expect(fixture.debugElement.query(By.css('table'))).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Texto'); expect(fixture.nativeElement.textContent).toContain('*');
    expect((fixture.debugElement.query(By.css('input[pInputText]')).nativeElement as HTMLInputElement).disabled).toBeTrue();
    expect(fixture.debugElement.query(By.css('p-inputNumber')).componentInstance.disabled()).toBeTrue();
    expect(fixture.debugElement.query(By.css('p-datepicker')).componentInstance.disabled()).toBeTrue();
    expect(fixture.debugElement.query(By.directive(Select)).componentInstance.disabled()).toBeTrue();
    expect(fixture.debugElement.query(By.directive(Checkbox)).componentInstance.disabled()).toBeTrue();
  });
});
