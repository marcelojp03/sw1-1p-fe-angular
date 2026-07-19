import { Component, DestroyRef, OnInit, computed, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { Subject, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { FormAdminService } from '../formularios/form-admin.service';
import type { FormTemplate, FormVersion, FormVersionStatus } from '../formularios/form-admin.model';

export interface FormVersionChoice {
  id: string | null;
  label: string;
  status?: FormVersionStatus;
  disabled?: boolean;
}

@Component({
  selector: 'app-form-version-selector',
  standalone: true,
  imports: [FormsModule, SelectModule],
  template: `
    <div class="form-version-selector">
      <label for="form-version-select">Formulario asociado (opcional)</label>

      @if (loading()) {
        <p class="selector-state">Cargando formularios publicados…</p>
      } @else {
        @if (loadError()) {
          <p class="selector-error" role="alert">No fue posible cargar los formularios.</p>
        } @else if (publishedChoices().length === 0) {
          <p class="selector-state">No existen versiones de formularios publicadas.</p>
        }

        <p-select
          inputId="form-version-select"
          [options]="selectChoices()"
          [ngModel]="formVersionId()"
          (ngModelChange)="selectVersion($event)"
          optionLabel="label"
          optionValue="id"
          optionDisabled="disabled"
          placeholder="Sin formulario"
          [disabled]="readOnly()"
          styleClass="w-full" />

        @if (resolvingSelection()) {
          <p class="selector-state">Resolviendo formulario asociado…</p>
        } @else if (missingSelection()) {
          <p class="selector-warning" role="alert">
            La versión asociada no fue encontrada. Se conserva la referencia {{ formVersionId() }}.
          </p>
        } @else if (selectedChoice(); as selected) {
          <p class="selector-selection">Formulario asociado: {{ selected.label }}</p>
          @if (selected.status === 'ARCHIVED') {
            <p class="selector-warning">Esta versión está archivada y no puede elegirse para nuevas asociaciones.</p>
          }
        } @else {
          <p class="selector-state">Este nodo no utiliza un formulario dinámico.</p>
        }
      }
    </div>
  `,
  styles: [`
    .form-version-selector { display: grid; gap: 0.4rem; }
    .form-version-selector label { font-weight: 600; }
    .selector-state, .selector-selection, .selector-warning, .selector-error { margin: 0; font-size: 0.8rem; }
    .selector-state { color: var(--text-color-secondary); }
    .selector-selection { color: var(--primary-color); }
    .selector-warning { color: var(--orange-700); }
    .selector-error { color: var(--red-600); }
  `],
})
export class FormVersionSelectorComponent implements OnInit {
  private readonly service = inject(FormAdminService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly selectedRequests = new Subject<string | null>();

  formVersionId = input<string | null>(null);
  readOnly = input(false);
  changed = output<string | null>();

  loading = signal(true);
  loadError = signal(false);
  resolvingSelection = signal(false);
  missingSelection = signal(false);
  publishedChoices = signal<FormVersionChoice[]>([]);
  historicalChoice = signal<FormVersionChoice | null>(null);

  selectChoices = computed(() => {
    const choices: FormVersionChoice[] = [{ id: null, label: 'Sin formulario' }, ...this.publishedChoices()];
    const historical = this.historicalChoice();
    if (historical && !choices.some(choice => choice.id === historical.id)) choices.push(historical);
    if (this.missingSelection() && this.formVersionId() &&
        !choices.some(choice => choice.id === this.formVersionId())) {
      choices.push({
        id: this.formVersionId(),
        label: `Versión no encontrada · ${this.formVersionId()}`,
        disabled: true,
      });
    }
    return choices;
  });

  selectedChoice = computed(() =>
    this.selectChoices().find(choice => choice.id === this.formVersionId()) ?? null);

  constructor() {
    effect(() => this.selectedRequests.next(this.formVersionId()));

    this.selectedRequests.pipe(
      switchMap(id => this.resolveSelection(id)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(result => {
      if (result.id !== this.formVersionId()) return;
      this.resolvingSelection.set(false);
      this.missingSelection.set(result.missing);
      this.historicalChoice.set(result.choice);
    });
  }

  ngOnInit(): void {
    this.loadPublishedVersions();
  }

  selectVersion(id: string | null): void {
    if (this.readOnly()) return;
    const choice = this.selectChoices().find(option => option.id === id);
    if (choice?.disabled) return;
    this.changed.emit(id);
  }

  private loadPublishedVersions(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.service.listTemplates().pipe(
      switchMap(templates => templates.length === 0
        ? of([] as FormVersionChoice[][])
        : forkJoin(templates.map(template => this.loadTemplateVersions(template)))),
      map(groups => groups.flat()),
      catchError(() => {
        this.loadError.set(true);
        return of([] as FormVersionChoice[]);
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(choices => {
      this.publishedChoices.set(choices);
      this.loading.set(false);
      this.selectedRequests.next(this.formVersionId());
    });
  }

  private loadTemplateVersions(template: FormTemplate) {
    return this.service.listVersions(template.id).pipe(
      map(versions => versions
        .filter(version => version.status === 'PUBLISHED')
        .map(version => this.toChoice(template, version))),
    );
  }

  private resolveSelection(id: string | null) {
    this.historicalChoice.set(null);
    this.missingSelection.set(false);
    if (!id || this.publishedChoices().some(choice => choice.id === id)) {
      this.resolvingSelection.set(false);
      return of({ id, choice: null as FormVersionChoice | null, missing: false });
    }

    this.resolvingSelection.set(true);
    return this.service.getVersion(id).pipe(
      switchMap(version => this.service.getTemplate(version.formTemplateId).pipe(
        map(template => ({
          id,
          choice: {
            ...this.toChoice(template, version),
            disabled: version.status !== 'PUBLISHED',
          } as FormVersionChoice,
          missing: false,
        })),
      )),
      catchError(() => of({ id, choice: null as FormVersionChoice | null, missing: true })),
    );
  }

  private toChoice(template: FormTemplate, version: FormVersion): FormVersionChoice {
    return {
      id: version.id,
      label: `${template.name} · v${version.versionNumber}`,
      status: version.status,
    };
  }
}
