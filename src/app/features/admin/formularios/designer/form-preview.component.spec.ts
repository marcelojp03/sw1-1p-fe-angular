import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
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
    expect(fixture.debugElement.query(By.css('p-select'))).toBeTruthy();
  });

  it('renders CHECKBOX binary', async () => {
    await render([field('CHECKBOX')]);
    expect(fixture.debugElement.query(By.css('p-checkbox'))).toBeTruthy();
  });

  it('renders CHECKLIST with multiple checkboxes', async () => {
    await render([{ ...field('CHECKLIST'), options: [{ value: 'A', label: 'A' }, { value: 'B', label: 'B' }] }]);
    const cbs = fixture.debugElement.queryAll(By.css('p-checkbox'));
    expect(cbs.length).toBe(2);
  });
});
