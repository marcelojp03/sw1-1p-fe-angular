import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { GridColumnEditorComponent } from './grid-column-editor.component';
import { OptionEditorComponent } from './option-editor.component';
import type { GridColumnDefinition, GridColumnType } from '../form-admin.model';

describe('GridColumnEditorComponent', () => {
  let fixture: ComponentFixture<GridColumnEditorComponent>;
  let component: GridColumnEditorComponent;
  const column = (key: string, type: GridColumnType = 'TEXT'): GridColumnDefinition => ({ id: key, key, label: key, type, required: false, options: [] });
  beforeEach(async () => { await TestBed.configureTestingModule({ imports: [GridColumnEditorComponent] }).compileComponents(); fixture = TestBed.createComponent(GridColumnEditorComponent); component = fixture.componentInstance; fixture.componentRef.setInput('columns', []); fixture.detectChanges(); });

  it('adds the five allowed types with unique ids and keys', () => {
    for (const type of component.types) component.add(type);
    expect(component.columns().map(c => c.type)).toEqual(component.types);
    expect(new Set(component.columns().map(c => c.id)).size).toBe(5);
    expect(new Set(component.columns().map(c => c.key)).size).toBe(5);
  });
  it('edits column properties and resets options for non-select', () => {
    fixture.componentRef.setInput('columns', [column('a', 'SELECT')]); fixture.detectChanges();
    component.update(0, { key: 'x', label: 'X', required: true, options: [{ value: '1', label: 'Uno' }] });
    component.changeType(0, 'NUMBER');
    expect(component.columns()[0]).toEqual(jasmine.objectContaining({ key: 'x', label: 'X', required: true, type: 'NUMBER', options: [] }));
  });
  it('removes and reuses a free key without collisions', () => { component.add(); component.add(); component.remove(0); component.add(); expect(component.columns().map(c => c.key)).toEqual(['columna2', 'columna1']); });
  it('moves columns up and down', () => { fixture.componentRef.setInput('columns', [column('a'), column('b')]); fixture.detectChanges(); component.moveDown(0); expect(component.columns()[0].key).toBe('b'); component.moveUp(1); expect(component.columns()[0].key).toBe('a'); });
  it('ignores invalid indexes', () => { const initial = [column('a')]; fixture.componentRef.setInput('columns', initial); fixture.detectChanges(); component.remove(-1); component.update(1, { label: 'X' }); component.moveUp(0); component.moveDown(0); expect(component.columns()).toEqual(initial); });
  it('blocks every mutation while disabled', () => { const initial = [column('a'), column('b')]; fixture.componentRef.setInput('columns', initial); fixture.componentRef.setInput('disabled', true); fixture.detectChanges(); component.add(); component.remove(0); component.update(0, { label: 'X' }); component.changeType(0, 'DATE'); component.moveDown(0); component.moveUp(1); expect(component.columns()).toEqual(initial); });
  it('does not mutate the original array', () => { const initial = [column('a')]; fixture.componentRef.setInput('columns', initial); fixture.detectChanges(); component.update(0, { label: 'X' }); expect(initial[0].label).toBe('a'); expect(component.columns()).not.toBe(initial); });
  it('shows OptionEditor only for SELECT columns and passes disabled', () => { fixture.componentRef.setInput('columns', [column('a', 'SELECT'), column('b')]); fixture.componentRef.setInput('disabled', true); fixture.detectChanges(); const editors = fixture.debugElement.queryAll(By.directive(OptionEditorComponent)); expect(editors.length).toBe(1); expect(editors[0].componentInstance.disabled()).toBeTrue(); });
});
