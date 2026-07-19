import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import BpmnModeler from 'bpmn-js/lib/Modeler';
import NavigatedViewer from 'bpmn-js/lib/NavigatedViewer';
import { firstValueFrom } from 'rxjs';
import { PolicyVersionService, NodeConfiguration } from '../../../core/services/policy-version.service';
import { FormVersionSelectorComponent } from './form-version-selector.component';

interface Violation {
  code: string;
  elementId: string | null;
  message: string;
}

interface ValidationResult {
  valid: boolean;
  violations: Violation[];
}

@Component({
  selector: 'app-admin-politica-disenador-bpmn',
  standalone: true,
  imports: [FormVersionSelectorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-politica-disenador-bpmn.component.html',
  styleUrl: './admin-politica-disenador-bpmn.component.scss',
})
export class AdminPoliticaDisenadorBpmnComponent implements AfterViewInit, OnDestroy {
  @ViewChild('bpmnCanvas', { static: true })
  private canvasRef!: ElementRef<HTMLDivElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly versionService = inject(PolicyVersionService);

  private modeler?: any;

  readonly policyId = signal<string>('');
  readonly policyName = signal<string>('');
  readonly versionId = signal<string>('');
  readonly versionStatus = signal<'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | ''>('');
  readonly dirty = signal(false);
  readonly saving = signal(false);
  readonly validating = signal(false);
  readonly savingConfig = signal(false);
  readonly configSaved = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly selectedElementId = signal<string | null>(null);
  readonly selectedElementType = signal<string | null>(null);
  readonly violations = signal<Violation[]>([]);
  readonly validationResult = signal<ValidationResult | null>(null);

  readonly nodeLabel = signal('');
  readonly nodeTaskKind = signal('');
  readonly nodeDepartmentId = signal('');
  readonly nodeSlaHours = signal<number | null>(null);
  readonly nodeDescription = signal('');
  readonly nodeFormVersionId = signal<string | null>(null);

  private nodeConfigs: Map<string, NodeConfiguration> = new Map();

  readonly isReadonly = computed(() => this.versionStatus() !== 'DRAFT');
  readonly isTaskSelected = computed(() => this.isTaskElement(this.selectedElementType()));
  readonly canSelectForm = computed(() =>
    this.selectedElementType() === 'bpmn:UserTask' &&
    (this.nodeTaskKind() === 'CLIENT_TASK' || this.nodeTaskKind() === 'OFFICER_TASK'));

  readonly isValidForPublish = computed(() =>
    !this.dirty() && !this.saving() &&
    this.validationResult()?.valid === true);

  readonly statusLabel = computed(() => {
    switch (this.versionStatus()) {
      case 'DRAFT': return 'Borrador';
      case 'PUBLISHED': return 'Publicado';
      case 'ARCHIVED': return 'Archivado';
      default: return '';
    }
  });

  ngAfterViewInit(): void {
    const policyId = this.route.snapshot.paramMap.get('policyId') || '';
    const versionId = this.route.snapshot.paramMap.get('versionId') || '';

    if (!policyId || !versionId) {
      this.errorMessage.set('Faltan parámetros de política o versión.');
      return;
    }

    this.policyId.set(policyId);
    this.versionId.set(versionId);
    this.loadVersion();
  }

  private async loadVersion(): Promise<void> {
    try {
      const version = await firstValueFrom(
        this.versionService.getVersion(this.policyId(), this.versionId()));

      if (!version) throw new Error('El backend no devolvió la versión solicitada.');

      this.policyName.set(`Política ${version.policyId}`);
      this.versionStatus.set(version.status);

      const isDraft = version.status === 'DRAFT';
      this.modeler = isDraft
        ? new BpmnModeler({ container: this.canvasRef.nativeElement })
        : new NavigatedViewer({ container: this.canvasRef.nativeElement });

      await this.modeler.importXML(this.resolveXml(version.bpmnXml));
      this.modeler.get('canvas').zoom('fit-viewport');

      this.registerEvents(isDraft);
      await this.loadNodeConfigs();

      this.dirty.set(false);
    } catch (error: unknown) {
      console.error('[BPMN] Falló loadVersion:', error);
      this.errorMessage.set(this.describeError(error));
    }
  }

  private async loadNodeConfigs(): Promise<void> {
    try {
      const configs = await firstValueFrom(
        this.versionService.getNodes(this.policyId(), this.versionId()));
      this.nodeConfigs.clear();
      for (const c of configs) {
        this.nodeConfigs.set(c.bpmnElementId, c);
      }
      const selectedId = this.selectedElementId();
      if (selectedId && this.modeler) {
        const selected = this.modeler.get('elementRegistry').get(selectedId);
        if (selected) this.loadElementConfig(selected);
      }
    } catch {
      // Si no hay configuraciones todavía, está bien
    }
  }

  private registerEvents(editable: boolean): void {
    if (!this.modeler) return;

    if (editable) {
      this.modeler.on('commandStack.changed', () => {
        this.dirty.set(true);
        this.validationResult.set(null);
        this.violations.set([]);
      });
    }

    this.modeler.on('selection.changed', (event: any) => {
      const element = event?.newSelection?.[0] || null;
      this.selectedElementId.set(element?.id || null);
      this.selectedElementType.set(element?.type || null);
      this.loadElementConfig(element);
    });
  }

  private loadElementConfig(element: any): void {
    const config = element ? this.nodeConfigs.get(element.id) : undefined;
    this.nodeLabel.set(config?.label || element?.businessObject?.name || '');
    this.nodeTaskKind.set(config?.taskKind || '');
    this.nodeDepartmentId.set(config?.departmentId || '');
    this.nodeSlaHours.set(config?.slaHours ?? null);
    this.nodeDescription.set(config?.description || '');
    this.nodeFormVersionId.set(config?.formVersionId ?? null);
    this.errorMessage.set(null);
  }

  async save(): Promise<void> {
    if (!this.modeler || this.saving() || this.isReadonly()) return;
    this.saving.set(true);
    this.errorMessage.set(null);

    try {
      const result = await this.modeler.saveXML({ format: true });
      if (!result.xml) throw new Error('bpmn-js no generó el XML.');
      await firstValueFrom(
        this.versionService.saveDiagram(this.policyId(), this.versionId(), result.xml));
      this.dirty.set(false);
    } catch (error) {
      this.errorMessage.set(this.describeError(error));
    } finally {
      this.saving.set(false);
    }
  }

  async validate(): Promise<void> {
    if (!this.modeler || this.validating()) return;

    if (this.dirty()) {
      await this.save();
    }

    this.validating.set(true);
    try {
      const result = await firstValueFrom(
        this.versionService.validate(this.policyId(), this.versionId()));
      this.validationResult.set(result);
      this.violations.set(result.violations || []);
      console.log('[BPMN] Validación:', result);
    } catch (error) {
      console.error('[BPMN] Error validando:', error);
      this.errorMessage.set(this.describeError(error));
    } finally {
      this.validating.set(false);
    }
  }

  focusElement(elementId: string | null): void {
    if (!elementId || !this.modeler) return;
    try {
      const registry = this.modeler.get('elementRegistry');
      const selection = this.modeler.get('selection');
      const canvas = this.modeler.get('canvas');
      const el = registry.get(elementId);
      if (el) {
        selection.select(el);
      }
    } catch { /* ignore if element not found */ }
  }

  undo(): void { this.modeler?.get('commandStack').undo(); }
  redo(): void { this.modeler?.get('commandStack').redo(); }
  fitViewport(): void { this.modeler?.get('canvas').zoom('fit-viewport'); }

  async publish(): Promise<void> {
    if (!this.isValidForPublish()) return;
    try {
      this.errorMessage.set(null);
      await firstValueFrom(
        this.versionService.publish(this.policyId(), this.versionId()));
      this.modeler?.destroy();
      this.modeler = undefined;
      await this.router.navigateByUrl('/', { skipLocationChange: true });
      await this.router.navigate(['/admin/politicas', this.policyId(), 'versiones', this.versionId(), 'disenador']);
    } catch (error) {
      this.errorMessage.set(this.describeError(error));
    }
  }

  // Node configuration
  updateLabel(event: Event): void {
    if (!this.isReadonly()) this.nodeLabel.set((event.target as HTMLInputElement).value);
  }

  updateTaskKind(event: Event): void {
    if (!this.isReadonly()) this.nodeTaskKind.set((event.target as HTMLSelectElement).value);
  }

  updateDepartmentId(event: Event): void {
    if (!this.isReadonly()) this.nodeDepartmentId.set((event.target as HTMLInputElement).value);
  }

  updateSlaHours(event: Event): void {
    if (!this.isReadonly()) this.nodeSlaHours.set(Number((event.target as HTMLInputElement).value) || null);
  }

  updateDescription(event: Event): void {
    if (!this.isReadonly()) this.nodeDescription.set((event.target as HTMLTextAreaElement).value);
  }

  updateFormVersionId(formVersionId: string | null): void {
    if (this.isReadonly() || !this.canSelectForm()) return;
    this.nodeFormVersionId.set(formVersionId);
    this.validationResult.set(null);
    this.violations.set([]);
  }

  async saveNodeConfig(): Promise<void> {
    const elementId = this.selectedElementId();
    const taskKind = this.nodeTaskKind();

    if (!elementId || this.isReadonly() || this.savingConfig()) return;
    if (!taskKind) {
      this.errorMessage.set('Seleccioná el tipo de tarea.');
      return;
    }
    if (taskKind === 'OFFICER_TASK' && !this.nodeDepartmentId()) {
      this.errorMessage.set('Seleccioná el departamento para la tarea de oficial.');
      return;
    }

    this.savingConfig.set(true);
    try {
      const config: NodeConfiguration = {
        bpmnElementId: elementId,
        taskKind: taskKind,
        assignmentMode: this.resolveAssignmentMode(taskKind),
        departmentId: taskKind === 'OFFICER_TASK' ? (this.nodeDepartmentId() || undefined) : undefined,
        formVersionId: this.nodeFormVersionId(),
        slaHours: this.nodeSlaHours() ?? undefined,
        label: this.nodeLabel() || undefined,
        description: this.nodeDescription() || undefined,
      };
      const saved = await firstValueFrom(
        this.versionService.saveNode(this.policyId(), this.versionId(), elementId, config));

      this.nodeConfigs.set(elementId, saved);
      this.nodeFormVersionId.set(saved.formVersionId ?? null);
      this.validationResult.set(null);
      this.violations.set([]);
      this.errorMessage.set(null);
      this.configSaved.set(true);
      setTimeout(() => this.configSaved.set(false), 2000);
    } catch (error) {
      console.error('[BPMN] Error guardando config:', error);
      this.errorMessage.set(this.describeError(error));
    } finally {
      this.savingConfig.set(false);
    }
  }

  allowedTaskKinds(): string[] {
    switch (this.selectedElementType()) {
      case 'bpmn:UserTask': return ['CLIENT_TASK', 'OFFICER_TASK'];
      case 'bpmn:ServiceTask': return ['AUTOMATIC_TASK'];
      case 'bpmn:SendTask': return ['NOTIFICATION_TASK'];
      default: return [];
    }
  }

  private resolveAssignmentMode(taskKind: string): string | undefined {
    switch (taskKind) {
      case 'CLIENT_TASK': return 'CLIENT';
      case 'OFFICER_TASK': return 'DEPARTMENT_QUEUE';
      default: return undefined;
    }
  }

  private isTaskElement(type: string | null): boolean {
    return type === 'bpmn:UserTask' || type === 'bpmn:ServiceTask' || type === 'bpmn:SendTask';
  }

  ngOnDestroy(): void {
    this.modeler?.destroy();
    this.modeler = undefined;
  }

  // --- Helpers ---
  private resolveXml(backendXml: string | null | undefined): string {
    if (this.hasDiagramInterchange(backendXml)) return backendXml!;
    if (backendXml && backendXml.trim()) {
      console.warn('[BPMN] XML sin BPMN DI, usando template inicial.');
    }
    return this.defaultBpmnTemplate();
  }

  private hasDiagramInterchange(xml: string | null | undefined): boolean {
    if (!xml?.trim()) return false;
    return xml.includes('<bpmndi:BPMNPlane') && xml.includes('<bpmndi:BPMNShape');
  }

  private getBaseUrl(): string {
    // Match the environment base URL pattern used by other services
    return 'http://localhost:2804';
  }

  private getToken(): string {
    return sessionStorage.getItem('wf_token') || '';
  }

  private defaultBpmnTemplate(): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
  id="Definitions_1" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_1" isExecutable="true">
    <bpmn:startEvent id="StartEvent_1" name="Inicio">
      <bpmn:outgoing>Flow_1</bpmn:outgoing>
    </bpmn:startEvent>
    <bpmn:endEvent id="EndEvent_1" name="Fin">
      <bpmn:incoming>Flow_1</bpmn:incoming>
    </bpmn:endEvent>
    <bpmn:sequenceFlow id="Flow_1" sourceRef="StartEvent_1" targetRef="EndEvent_1" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
      <bpmndi:BPMNShape id="StartEvent_1_di" bpmnElement="StartEvent_1">
        <dc:Bounds x="180" y="160" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="EndEvent_1_di" bpmnElement="EndEvent_1">
        <dc:Bounds x="400" y="160" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="Flow_1_di" bpmnElement="Flow_1">
        <di:waypoint x="216" y="178" />
        <di:waypoint x="400" y="178" />
      </bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;
  }

  private describeError(error: unknown): string {
    console.error('[BPMN Designer] Error:', error);
    if (error instanceof HttpErrorResponse) {
      const body = error.error;
      const msg = typeof body === 'string' ? body : body?.message ?? body?.detail ?? body?.error;
      if (error.status === 0) return 'No se pudo conectar con Spring Boot.';
      return [`HTTP ${error.status}`, msg || error.message, error.url].filter(Boolean).join(' — ');
    }
    if (error instanceof Error) return error.message;
    if (typeof error === 'string') return error;
    try { return `Error: ${JSON.stringify(error)}`; } catch { return 'Error inesperado en el diseñador BPMN.'; }
  }
}
