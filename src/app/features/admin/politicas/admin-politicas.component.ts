import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { TextareaModule } from 'primeng/textarea';
import { MultiSelectModule } from 'primeng/multiselect';
import { PoliticaService } from './politicas.service';
import { AuthService } from '../../../core/services/auth.service';
import { PolicyVersionService } from '../../../core/services/policy-version.service';
import { PolicySummaryResponse, CreatePolicyRequest } from './politica.model';
@Component({
    selector: 'app-admin-politicas',
    standalone: true,
    imports: [
        RouterModule, DatePipe, FormsModule, ToastModule, ButtonModule,
        TableModule, TagModule, ConfirmDialogModule,
        IconFieldModule, InputIconModule, InputTextModule,
        DialogModule, TextareaModule, MultiSelectModule,
    ],
    providers: [MessageService, ConfirmationService],
    templateUrl: './admin-politicas.component.html',
})
export class AdminPoliticasComponent implements OnInit {
    private politicaService = inject(PoliticaService);
    private versionService = inject(PolicyVersionService);
    private auth = inject(AuthService);
    private message = inject(MessageService);
    private confirm = inject(ConfirmationService);
    private router = inject(Router);

    politicas = signal<PolicySummaryResponse[]>([]);
    loading = true;

    // Dialog nueva política
    nuevoDialogVisible = false;
    saving = signal(false);
    nuevoForm: Partial<CreatePolicyRequest> = { policyKey: '', name: '', description: '', allowedStartChannels: [] };

    // Dialog renombrar
    renombrarDialogVisible = false;
    renombrarId = '';
    renombrarForm = { name: '', description: '' };

    channels = [
        { label: 'Web', value: 'WEB' },
        { label: 'Móvil', value: 'MOBILE' },
        { label: 'API', value: 'API' },
        { label: 'Presencial', value: 'IN_PERSON' },
    ];

    ngOnInit(): void { this.load(); }

    // ── Abrir / Crear versiones ──────────────────────────────────────────

    /** Abre una PolicyVersion existente (no crea nada) */
    abrirVersion(policyId: string, versionId: string): void {
        this.router.navigate(['/admin/politicas', policyId, 'versiones', versionId, 'disenador']);
    }

    /** Crea un nuevo DRAFT y lo abre */
    crearVersionYAbir(policyId: string): void {
        this.versionService.createDraft(policyId).subscribe({
            next: (v) => this.abrirVersion(policyId, v.id),
            error: (err) => {
                const msg = err?.error?.detail ?? err?.error?.message ?? 'No se pudo crear la versión BPMN';
                this.message.add({ severity: 'error', summary: 'Error', detail: msg });
            },
        });
    }

    /** Busca la versión DRAFT de una política y la abre. Si no hay DRAFT, abre la publicada. Solo crea si no hay ninguna. */
    abrirDraftODisponible(policyId: string): void {
        this.versionService.listVersions(policyId).subscribe({
            next: (versions) => {
                const draft = versions.find(v => v.status === 'DRAFT');
                if (draft) {
                    this.abrirVersion(policyId, draft.id);
                } else {
                    const published = versions.find(v => v.status === 'PUBLISHED');
                    if (published) {
                        this.abrirVersion(policyId, published.id);
                    } else {
                        this.crearVersionYAbir(policyId);
                    }
                }
            },
            error: () => this.crearVersionYAbir(policyId),
        });
    }

    // ── CRUD ─────────────────────────────────────────────────────────────

    abrirNuevoDialog(): void {
        this.nuevoForm = { policyKey: '', name: '', description: '', allowedStartChannels: ['WEB'] };
        this.nuevoDialogVisible = true;
    }

    crearPolitica(): void {
        const orgId = this.auth.currentUserSignal()?.organizationId;
        if (!orgId) return;
        const body: CreatePolicyRequest = {
            organizationId: orgId,
            policyKey: this.nuevoForm.policyKey!,
            name: this.nuevoForm.name!,
            description: this.nuevoForm.description,
            allowedStartChannels: this.nuevoForm.allowedStartChannels,
        };
        this.saving.set(true);
        this.politicaService.create(body).subscribe({
            next: (p) => {
                this.saving.set(false);
                this.nuevoDialogVisible = false;
                this.crearVersionYAbir(p.id);
            },
            error: () => {
                this.saving.set(false);
                this.message.add({ severity: 'error', summary: 'Error', detail: 'No se pudo crear la política' });
            },
        });
    }

    load(): void {
        const orgId = this.auth.currentUserSignal()?.organizationId;
        if (!orgId) { this.loading = false; return; }
        this.loading = true;
        this.politicaService.list(orgId).subscribe({
            next: (list) => { this.politicas.set(list); this.loading = false; },
            error: () => { this.loading = false; this.message.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar las políticas' }); },
        });
    }

    confirmarPublicar(p: PolicySummaryResponse): void {
        this.confirm.confirm({
            message: `¿Publicar la política "${p.name}"?`,
            header: 'Publicar Política',
            icon: 'pi pi-send',
            accept: () => this.publicar(p.id),
        });
    }

    publicar(id: string): void {
        this.politicaService.publish(id).subscribe({
            next: () => { this.message.add({ severity: 'success', summary: 'Publicada', detail: 'Política publicada' }); this.load(); },
            error: () => this.message.add({ severity: 'error', summary: 'Error', detail: 'No se pudo publicar' }),
        });
    }

    confirmarArchivar(p: PolicySummaryResponse): void {
        this.confirm.confirm({
            message: `¿Archivar la política "${p.name}"?`,
            header: 'Archivar Política',
            icon: 'pi pi-archive',
            accept: () => this.archivar(p.id),
        });
    }

    archivar(id: string): void {
        this.politicaService.archive(id).subscribe({
            next: () => { this.message.add({ severity: 'success', summary: 'Archivada', detail: 'Política archivada' }); this.load(); },
            error: () => this.message.add({ severity: 'error', summary: 'Error', detail: 'No se pudo archivar' }),
        });
    }

    confirmarNuevaVersion(p: PolicySummaryResponse): void {
        this.confirm.confirm({
            message: `Se creará una nueva versión DRAFT de "${p.name}". ¿Continuar?`,
            header: 'Nueva Versión',
            icon: 'pi pi-copy',
            accept: () => this.crearVersionYAbir(p.id),
        });
    }

    statusSeverity(status: string | null): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
        const map: Record<string, 'success' | 'info' | 'warn' | 'danger' | 'secondary'> = {
            DRAFT: 'warn', PUBLISHED: 'success', ARCHIVED: 'secondary',
        };
        return map[status ?? ''] ?? 'info';
    }

    abrirRenombrar(p: PolicySummaryResponse): void {
        this.renombrarId = p.id;
        this.renombrarForm = { name: p.name, description: '' };
        this.renombrarDialogVisible = true;
    }

    guardarRenombrar(): void {
        if (!this.renombrarForm.name.trim()) return;
        this.saving.set(true);
        this.politicaService.updateMeta(this.renombrarId, this.renombrarForm).subscribe({
            next: () => {
                this.saving.set(false);
                this.renombrarDialogVisible = false;
                this.message.add({ severity: 'success', summary: 'Actualizada', detail: 'Nombre actualizado correctamente' });
                this.load();
            },
            error: () => {
                this.saving.set(false);
                this.message.add({ severity: 'error', summary: 'Error', detail: 'No se pudo actualizar' });
            },
        });
    }

    confirmarEliminar(p: PolicySummaryResponse): void {
        this.confirm.confirm({
            message: `¿Eliminar la política "${p.name}" (DRAFT)? Esta acción no se puede deshacer.`,
            header: 'Eliminar Política',
            icon: 'pi pi-trash',
            acceptButtonStyleClass: 'p-button-danger',
            accept: () => this.eliminar(p.id),
        });
    }

    eliminar(id: string): void {
        this.politicaService.delete(id).subscribe({
            next: () => {
                this.message.add({ severity: 'success', summary: 'Eliminada', detail: 'Política eliminada' });
                this.load();
            },
            error: () => this.message.add({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' }),
        });
    }
}
