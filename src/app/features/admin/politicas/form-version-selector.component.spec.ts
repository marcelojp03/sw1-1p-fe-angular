import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, Subject, throwError } from 'rxjs';
import { FormAdminService } from '../formularios/form-admin.service';
import type { FormTemplate, FormVersion } from '../formularios/form-admin.model';
import { FormVersionSelectorComponent } from './form-version-selector.component';

describe('FormVersionSelectorComponent', () => {
  let fixture: ComponentFixture<FormVersionSelectorComponent>;
  let component: FormVersionSelectorComponent;
  let service: jasmine.SpyObj<FormAdminService>;

  const template: FormTemplate = {
    id: 't1', code: 'SOL', name: 'Solicitud de materiales', active: true,
    organizationId: 'org-1', createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01',
  };

  const version = (id: string, status: FormVersion['status'], number: number): FormVersion => ({
    id, formTemplateId: 't1', versionNumber: number, status, fields: [],
    createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01',
  });

  beforeEach(async () => {
    service = jasmine.createSpyObj<FormAdminService>(
      'FormAdminService', ['listTemplates', 'listVersions', 'getVersion', 'getTemplate']);
    service.listTemplates.and.returnValue(of([template]));
    service.listVersions.and.returnValue(of([
      version('published-v2', 'PUBLISHED', 2),
      version('draft-v3', 'DRAFT', 3),
      version('archived-v1', 'ARCHIVED', 1),
    ]));
    service.getTemplate.and.returnValue(of(template));

    await TestBed.configureTestingModule({
      imports: [FormVersionSelectorComponent],
      providers: [provideNoopAnimations(), { provide: FormAdminService, useValue: service }],
    }).compileComponents();
  });

  function create(selectedId: string | null = null, readOnly = false): void {
    fixture = TestBed.createComponent(FormVersionSelectorComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('formVersionId', selectedId);
    fixture.componentRef.setInput('readOnly', readOnly);
    fixture.detectChanges();
  }

  it('loads only PUBLISHED versions and shows template plus version', () => {
    create();

    expect(component.publishedChoices().map(choice => choice.id)).toEqual(['published-v2']);
    expect(component.publishedChoices()[0].label).toBe('Solicitud de materiales · v2');
    expect(fixture.nativeElement.textContent).not.toContain('draft-v3');
    expect(fixture.nativeElement.textContent).not.toContain('archived-v1');
  });

  it('emits the exact selected version ID', () => {
    create();
    spyOn(component.changed, 'emit');

    component.selectVersion('published-v2');

    expect(component.changed.emit).toHaveBeenCalledOnceWith('published-v2');
  });

  it('Sin formulario emits null', () => {
    create('published-v2');
    spyOn(component.changed, 'emit');

    component.selectVersion(null);

    expect(component.changed.emit).toHaveBeenCalledOnceWith(null);
  });

  it('shows loading state', () => {
    const templates$ = new Subject<FormTemplate[]>();
    service.listTemplates.and.returnValue(templates$);
    create();

    expect(fixture.nativeElement.textContent).toContain('Cargando formularios publicados');
    templates$.next([]);
    templates$.complete();
  });

  it('shows empty state without treating it as an error', () => {
    service.listTemplates.and.returnValue(of([]));
    create();

    expect(fixture.nativeElement.textContent).toContain('No existen versiones de formularios publicadas');
    expect(component.loadError()).toBeFalse();
  });

  it('shows error state', () => {
    service.listTemplates.and.returnValue(throwError(() => new Error('network')));
    create();

    expect(fixture.nativeElement.textContent).toContain('No fue posible cargar los formularios');
    expect(component.loadError()).toBeTrue();
  });

  it('readonly blocks direct changes', () => {
    create('published-v2', true);
    spyOn(component.changed, 'emit');

    component.selectVersion(null);

    expect(component.changed.emit).not.toHaveBeenCalled();
  });

  it('does not mutate service data', () => {
    const source = [version('published-v2', 'PUBLISHED', 2), version('draft-v3', 'DRAFT', 3)];
    const snapshot = structuredClone(source);
    service.listVersions.and.returnValue(of(source));
    create();

    expect(source).toEqual(snapshot);
  });

  it('shows an existing ARCHIVED reference with warning and does not replace it', () => {
    service.getVersion.and.returnValue(of(version('archived-v1', 'ARCHIVED', 1)));
    create('archived-v1');
    spyOn(component.changed, 'emit');
    fixture.detectChanges();

    expect(component.formVersionId()).toBe('archived-v1');
    expect(component.selectedChoice()?.label).toBe('Solicitud de materiales · v1');
    expect(fixture.nativeElement.textContent).toContain('Esta versión está archivada');
    expect(component.changed.emit).not.toHaveBeenCalled();
  });

  it('preserves a missing historical reference', () => {
    service.getVersion.and.returnValue(throwError(() => new Error('404')));
    create('missing-v1');
    fixture.detectChanges();

    expect(component.formVersionId()).toBe('missing-v1');
    expect(component.missingSelection()).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Se conserva la referencia missing-v1');
  });

  it('does not allow selecting an archived option as a new association', () => {
    service.getVersion.and.returnValue(of(version('archived-v1', 'ARCHIVED', 1)));
    create('archived-v1');
    spyOn(component.changed, 'emit');

    component.selectVersion('archived-v1');

    expect(component.changed.emit).not.toHaveBeenCalled();
  });

  it('ignores a late response for the previously selected version', () => {
    const first$ = new Subject<FormVersion>();
    const second$ = new Subject<FormVersion>();
    service.listTemplates.and.returnValue(of([]));
    service.getVersion.and.callFake(id => id === 'first' ? first$ : second$);
    create();

    fixture.componentRef.setInput('formVersionId', 'first');
    fixture.detectChanges();
    fixture.componentRef.setInput('formVersionId', 'second');
    fixture.detectChanges();
    second$.next({ ...version('second', 'ARCHIVED', 2), id: 'second' });
    second$.complete();
    first$.next({ ...version('first', 'ARCHIVED', 1), id: 'first' });
    first$.complete();
    fixture.detectChanges();

    expect(component.formVersionId()).toBe('second');
    expect(component.historicalChoice()?.id).toBe('second');
  });
});
