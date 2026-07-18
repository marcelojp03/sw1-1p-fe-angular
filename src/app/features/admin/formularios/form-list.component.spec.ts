import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';
import { FormListComponent } from './form-list.component';
import { FormAdminService } from './form-admin.service';
import type { FormTemplate } from './form-admin.model';
import { By } from '@angular/platform-browser';

describe('FormListComponent', () => {
  let fixture: ComponentFixture<FormListComponent>;
  let component: FormListComponent;
  let router: Router;
  let service: jasmine.SpyObj<FormAdminService>;

  const template = (id: string, code: string, name: string, overrides: Partial<FormTemplate> = {}): FormTemplate => ({
    id, code, name, active: true, organizationId: 'org-1', createdBy: 'admin',
    createdAt: '2026-01-01', updatedAt: '2026-01-01', ...overrides,
  });

  beforeEach(async () => {
    service = jasmine.createSpyObj<FormAdminService>('FormAdminService', [
      'listTemplates', 'createTemplate', 'updateTemplate',
    ]);
    service.listTemplates.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [FormListComponent],
      providers: [
        provideRouter([]),
        MessageService,
        { provide: FormAdminService, useValue: service },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FormListComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('loads templates on init', () => {
    expect(service.listTemplates).toHaveBeenCalled();
    expect(component.templates().length).toBe(0);
  });

  it('shows empty state', () => {
    service.listTemplates.and.returnValue(of([]));
    component.load();
    fixture.detectChanges();
    const el = fixture.debugElement.query(By.css('td'));
    expect(el?.nativeElement.textContent).toContain('No hay formularios');
  });

  it('handles loading errors', () => {
    const msg = fixture.debugElement.injector.get(MessageService);
    spyOn(msg, 'add');
    service.listTemplates.and.returnValue(throwError(() => ({ error: { detail: 'Error controlado' } })));
    component.load();
    fixture.detectChanges();
    expect(component.loading).toBeFalse();
    expect(msg.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'error', detail: 'Error controlado' }));
  });

  it('creates template and reloads', () => {
    service.createTemplate.and.returnValue(of(template('1', 'FORM_X', 'Test')));
    component.newCode = 'FORM_X';
    component.newName = 'Test';
    component.newDescription = 'Desc';
    component.crear();
    expect(service.createTemplate).toHaveBeenCalledWith({ code: 'FORM_X', name: 'Test', description: 'Desc' });
    expect(component.showCreateDialog).toBeFalse();
    expect(service.listTemplates).toHaveBeenCalledTimes(2); // init + reload
  });

  it('toggleActive preserves description', () => {
    const t = template('1', 'F1', 'Form 1', { description: 'My desc' });
    service.updateTemplate.and.returnValue(of({ ...t, active: false }));
    component.toggleActive(t);
    expect(service.updateTemplate).toHaveBeenCalledWith('1', { name: 'Form 1', description: 'My desc', active: false });
    expect(service.listTemplates).toHaveBeenCalledTimes(2);
  });

  it('navigates to detail', () => {
    const spy = spyOn(router, 'navigate');
    component.verVersiones(template('1', 'F1', 'Form 1'));
    expect(spy).toHaveBeenCalledWith(['/admin/formularios/1']);
  });
});
