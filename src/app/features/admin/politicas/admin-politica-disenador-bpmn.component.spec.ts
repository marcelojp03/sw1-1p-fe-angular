import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { PolicyVersionService, type NodeConfiguration } from '../../../core/services/policy-version.service';
import { FormAdminService } from '../formularios/form-admin.service';
import { AdminPoliticaDisenadorBpmnComponent } from './admin-politica-disenador-bpmn.component';
import { FormVersionSelectorComponent } from './form-version-selector.component';

describe('AdminPoliticaDisenadorBpmnComponent form association', () => {
  let fixture: ComponentFixture<AdminPoliticaDisenadorBpmnComponent>;
  let component: AdminPoliticaDisenadorBpmnComponent;
  let versionService: jasmine.SpyObj<PolicyVersionService>;
  let formService: jasmine.SpyObj<FormAdminService>;

  beforeEach(async () => {
    versionService = jasmine.createSpyObj<PolicyVersionService>(
      'PolicyVersionService', ['getVersion', 'getNodes', 'saveNode', 'saveDiagram', 'validate', 'publish']);
    formService = jasmine.createSpyObj<FormAdminService>(
      'FormAdminService', ['listTemplates', 'listVersions', 'getVersion', 'getTemplate']);
    formService.listTemplates.and.returnValue(of([]));
    formService.listVersions.and.returnValue(of([]));
    formService.getVersion.and.returnValue(of({
      id: 'form-v2', formTemplateId: 't1', versionNumber: 2, status: 'PUBLISHED', fields: [],
      createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01',
    }));
    formService.getTemplate.and.returnValue(of({
      id: 't1', code: 'F1', name: 'Formulario', active: true, organizationId: 'org-1',
      createdBy: 'admin', createdAt: '2026-01-01', updatedAt: '2026-01-01',
    }));

    await TestBed.configureTestingModule({
      imports: [AdminPoliticaDisenadorBpmnComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        { provide: PolicyVersionService, useValue: versionService },
        { provide: FormAdminService, useValue: formService },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}) } },
        },
      ],
    }).compileComponents();
  });

  function create(render = false): void {
    fixture = TestBed.createComponent(AdminPoliticaDisenadorBpmnComponent);
    component = fixture.componentInstance;
    if (render) fixture.detectChanges();
  }

  function configureSelected(type: string, taskKind: string, status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' = 'DRAFT'): void {
    component.versionStatus.set(status);
    component.selectedElementId.set('task1');
    component.selectedElementType.set(type);
    component.nodeTaskKind.set(taskKind);
  }

  for (const taskKind of ['CLIENT_TASK', 'OFFICER_TASK']) {
    it(`shows selector for ${taskKind} UserTask`, () => {
      create();
      configureSelected('bpmn:UserTask', taskKind);
      fixture.detectChanges();

      expect(fixture.debugElement.query(By.directive(FormVersionSelectorComponent))).toBeTruthy();
    });
  }

  it('does not show selector for non-UserTask elements', () => {
    create();
    configureSelected('bpmn:ServiceTask', 'AUTOMATIC_TASK');
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.directive(FormVersionSelectorComponent))).toBeNull();
  });

  it('asks to configure taskKind before enabling the selector', () => {
    create();
    configureSelected('bpmn:UserTask', '');
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.directive(FormVersionSelectorComponent))).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Configure primero el tipo de tarea');
  });

  for (const status of ['PUBLISHED', 'ARCHIVED'] as const) {
    it(`${status} renders the association readonly`, () => {
      create();
      configureSelected('bpmn:UserTask', 'CLIENT_TASK', status);
      component.nodeFormVersionId.set('form-v2');
      fixture.detectChanges();

      const selector = fixture.debugElement.query(By.directive(FormVersionSelectorComponent));
      expect(selector.componentInstance.readOnly()).toBeTrue();
      component.updateFormVersionId(null);
      expect(component.nodeFormVersionId()).toBe('form-v2');
    });
  }

  it('DRAFT allows changing and clearing the association', () => {
    create();
    configureSelected('bpmn:UserTask', 'CLIENT_TASK');

    component.updateFormVersionId('form-v2');
    expect(component.nodeFormVersionId()).toBe('form-v2');
    component.updateFormVersionId(null);
    expect(component.nodeFormVersionId()).toBeNull();
  });

  it('save sends only the exact formVersionId and preserves node configuration', async () => {
    create();
    configureSelected('bpmn:UserTask', 'OFFICER_TASK');
    component.policyId.set('p1');
    component.versionId.set('pv1');
    component.nodeDepartmentId.set('dep-1');
    component.nodeSlaHours.set(24);
    component.nodeLabel.set('Revisar solicitud');
    component.nodeDescription.set('Revisión interna');
    component.nodeFormVersionId.set('form-v2');
    versionService.saveNode.and.callFake((_policyId, _versionId, _elementId, config) => of({
      ...config,
      id: 'nc1',
      policyId: 'p1',
      policyVersionId: 'pv1',
    }));

    await component.saveNodeConfig();

    const payload = versionService.saveNode.calls.mostRecent().args[3];
    expect(payload.taskKind).toBe('OFFICER_TASK');
    expect(payload.departmentId).toBe('dep-1');
    expect(payload.slaHours).toBe(24);
    expect(payload.formVersionId).toBe('form-v2');
    expect('fields' in payload).toBeFalse();
    expect('schema' in payload).toBeFalse();
    expect('formSchema' in payload).toBeFalse();
  });

  it('save sends formVersionId null for Sin formulario', async () => {
    create();
    configureSelected('bpmn:UserTask', 'CLIENT_TASK');
    component.policyId.set('p1');
    component.versionId.set('pv1');
    component.nodeFormVersionId.set(null);
    versionService.saveNode.and.callFake((_policyId, _versionId, _elementId, config) => of({
      ...config, id: 'nc1', formVersionId: null,
    }));

    await component.saveNodeConfig();

    expect(versionService.saveNode.calls.mostRecent().args[3].formVersionId).toBeNull();
  });

  it('changing nodes does not reuse the previous association', () => {
    create();
    const configs = (component as any).nodeConfigs as Map<string, NodeConfiguration>;
    configs.set('task1', nodeConfig('task1', 'form-v1'));

    (component as any).loadElementConfig(element('task1'));
    expect(component.nodeFormVersionId()).toBe('form-v1');
    (component as any).loadElementConfig(element('task2'));

    expect(component.nodeFormVersionId()).toBeNull();
  });

  it('late config loading applies the currently selected node only', async () => {
    create();
    const configs$ = new Subject<NodeConfiguration[]>();
    versionService.getNodes.and.returnValue(configs$);
    component.policyId.set('p1');
    component.versionId.set('pv1');
    component.selectedElementId.set('task2');
    (component as any).modeler = {
      get: () => ({ get: (id: string) => element(id) }),
      destroy: () => undefined,
    };

    const loading = (component as any).loadNodeConfigs();
    configs$.next([nodeConfig('task1', 'form-v1'), nodeConfig('task2', 'form-v2')]);
    configs$.complete();
    await loading;

    expect(component.nodeFormVersionId()).toBe('form-v2');
  });

  it('readonly methods do not mutate or save configuration', async () => {
    create();
    configureSelected('bpmn:UserTask', 'CLIENT_TASK', 'PUBLISHED');
    component.nodeLabel.set('Original');
    component.nodeFormVersionId.set('form-v1');

    component.updateLabel({ target: { value: 'Alterado' } } as unknown as Event);
    component.updateFormVersionId(null);
    await component.saveNodeConfig();

    expect(component.nodeLabel()).toBe('Original');
    expect(component.nodeFormVersionId()).toBe('form-v1');
    expect(versionService.saveNode).not.toHaveBeenCalled();
  });

  function nodeConfig(elementId: string, formVersionId: string | null): NodeConfiguration {
    return {
      bpmnElementId: elementId,
      taskKind: 'CLIENT_TASK',
      assignmentMode: 'CLIENT',
      formVersionId,
      slaHours: 24,
    };
  }

  function element(id: string) {
    return { id, type: 'bpmn:UserTask', businessObject: { name: `Task ${id}` } };
  }
});
