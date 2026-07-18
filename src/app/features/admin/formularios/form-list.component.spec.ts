import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { FormListComponent } from './form-list.component';
import { FormAdminService } from './form-admin.service';
import type { FormTemplate } from './form-admin.model';
import { environment } from '../../../../environments/environment';
import { By } from '@angular/platform-browser';

describe('FormListComponent', () => {
  let fixture: ComponentFixture<FormListComponent>;
  let component: FormListComponent;
  let httpMock: HttpTestingController;
  let router: Router;
  const base = `${environment.api.baseUrl}/admin/form-templates`;

  const template = (id: string, code: string, name: string, active = true): FormTemplate => ({
    id, code, name, active, organizationId: 'org-1', createdBy: 'admin',
    createdAt: '2026-01-01', updatedAt: '2026-01-01',
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        MessageService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FormListComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => httpMock.verify());

  it('loads templates on init', () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(base);
    expect(req.request.method).toBe('GET');
    req.flush([template('1', 'F1', 'Form 1'), template('2', 'F2', 'Form 2')]);
    fixture.detectChanges();
    expect(component.templates().length).toBe(2);
  });

  it('shows empty state', () => {
    fixture.detectChanges();
    httpMock.expectOne(base).flush([]);
    fixture.detectChanges();
    const el = fixture.debugElement.query(By.css('td'));
    expect(el?.nativeElement.textContent).toContain('No hay formularios');
  });

  it('creates template via dialog', () => {
    fixture.detectChanges();
    httpMock.expectOne(base).flush([]);
    fixture.detectChanges();

    component.showCreateDialog = true;
    component.newCode = 'FORM_X';
    component.newName = 'Test';
    component.newDescription = 'Desc';
    fixture.detectChanges();
    component.crear();

    const req = httpMock.expectOne(base);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ code: 'FORM_X', name: 'Test', description: 'Desc' });
    req.flush(template('1', 'FORM_X', 'Test'));
    httpMock.expectOne(base).flush([]);
    fixture.detectChanges();
    expect(component.showCreateDialog).toBeFalse();
  });

  it('toggleActive preserves name and description', () => {
    const t = template('1', 'F1', 'Form 1', true);
    t.description = 'My desc';
    component.toggleActive(t);

    const req = httpMock.expectOne(`${base}/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name: 'Form 1', description: 'My desc', active: false });
    req.flush({ ...t, active: false });
    httpMock.expectOne(base).flush([]);
  });

  it('navigates to detail on verVersiones', () => {
    const spy = spyOn(router, 'navigate');
    component.verVersiones(template('1', 'F1', 'Form 1'));
    expect(spy).toHaveBeenCalledWith(['/admin/formularios/1']);
  });
});
