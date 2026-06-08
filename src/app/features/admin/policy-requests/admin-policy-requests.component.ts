import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { MessageModule } from 'primeng/message';
import { TooltipModule } from 'primeng/tooltip';
import { ProgressSpinnerModule } from 'primeng/progressspinner';

import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

export interface PolicyRequest {
    id: string;
    organizationId: string;
    requestText: string;
    suggestedPolicyKey: string | null;
    confidence: number | null;
    status: 'PENDING_REVIEW' | 'CONVERTED_TO_POLICY' | 'REJECTED';
    createdAt: string;
    createdBy: string | null;
    reviewedBy: string | null;
    reviewedAt: string | null;
    reviewNote: string | null;
}

@Component({
    selector: 'app-policy-requests',
    standalone: true,
    imports: [
        CommonModule, FormsModule,
        ButtonModule, TableModule, TagModule, DialogModule,
        InputTextModule, TextareaModule, MessageModule, TooltipModule, ProgressSpinnerModule
    ],
    template: `
    <div class="p-4">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-xl font-bold">Solicitudes de Política (IA)</h2>
        <p-tag value="IA recomienda — ADMIN decide" severity="info" />
      </div>

      @if (error()) {
        <p-message severity="error" [text]="error()!" class="mb-3 block" />
      }

      @if (loading()) {
        <div class="flex justify-center p-8">
          <p-progressSpinner strokeWidth="4" />
        </div>
      } @else {
        <p-table [value]="items()" [paginator]="true" [rows]="10"
                 [rowsPerPageOptions]="[10, 25, 50]"
                 styleClass="p-datatable-sm p-datatable-gridlines">
          <ng-template pTemplate="header">
            <tr>
              <th>Texto</th>
              <th>Política sugerida</th>
              <th>Confianza IA</th>
              <th>Estado</th>
              <th>Solicitado</th>
              <th>Acciones</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-item>
            <tr>
              <td class="max-w-xs truncate" [title]="item.requestText">{{ item.requestText }}</td>
              <td>{{ item.suggestedPolicyKey ?? '—' }}</td>
              <td>
                @if (item.confidence != null) {
                  <span [class]="item.confidence >= 40 ? 'text-green-600' : 'text-red-500'">
                    {{ item.confidence | number:'1.0-1' }}%
                  </span>
                } @else {
                  —
                }
              </td>
              <td>
                <p-tag [value]="statusLabel(item.status)"
                       [severity]="statusSeverity(item.status)" />
              </td>
              <td>{{ item.createdAt | date:'short' }}</td>
              <td>
                @if (item.status === 'PENDING_REVIEW') {
                  <div class="flex gap-2">
                    <button pButton pTooltip="Convertir a política" icon="pi pi-check"
                            class="p-button-success p-button-sm"
                            (click)="openReviewDialog(item, 'CONVERTED_TO_POLICY')"></button>
                    <button pButton pTooltip="Rechazar" icon="pi pi-times"
                            class="p-button-danger p-button-sm"
                            (click)="openReviewDialog(item, 'REJECTED')"></button>
                  </div>
                }
                @if (item.reviewNote) {
                  <span class="text-xs text-slate-500 ml-1" [title]="item.reviewNote">
                    📋 revisado
                  </span>
                }
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr><td colspan="6" class="text-center text-slate-500 p-6">Sin solicitudes pendientes</td></tr>
          </ng-template>
        </p-table>
      }
    </div>

    <!-- Review dialog -->
    <p-dialog [header]="reviewAction() === 'CONVERTED_TO_POLICY' ? 'Convertir a Política' : 'Rechazar Solicitud'"
              [(visible)]="showReviewDialog"
              [modal]="true" [style]="{width: '480px'}">
      <div class="flex flex-col gap-3 p-2">
        <p class="text-sm text-slate-600">
          <strong>Solicitud:</strong> {{ reviewTarget()?.requestText }}
        </p>
        <label class="text-sm font-medium">Nota (opcional)</label>
        <textarea pInputTextarea [(ngModel)]="reviewNote" rows="3"
                  class="w-full" placeholder="Nota de revisión..."></textarea>
      </div>
      <ng-template pTemplate="footer">
        <button pButton label="Cancelar" class="p-button-text"
                (click)="showReviewDialog = false"></button>
        <button pButton [label]="reviewAction() === 'CONVERTED_TO_POLICY' ? 'Confirmar' : 'Rechazar'"
                [class]="reviewAction() === 'CONVERTED_TO_POLICY' ? 'p-button-success' : 'p-button-danger'"
                [loading]="saving()"
                (click)="submitReview()"></button>
      </ng-template>
    </p-dialog>
    `
})
export class PolicyRequestsComponent implements OnInit {

    private http = inject(HttpClient);
    private readonly baseUrl = environment.api.baseUrl + '/admin/policy-requests';

    items = signal<PolicyRequest[]>([]);
    loading = signal(true);
    saving = signal(false);
    error = signal<string | null>(null);
    showReviewDialog = false;
    reviewTarget = signal<PolicyRequest | null>(null);
    reviewAction = signal<'CONVERTED_TO_POLICY' | 'REJECTED'>('CONVERTED_TO_POLICY');
    reviewNote = '';

    ngOnInit(): void {
        this.loadItems();
    }

    private loadItems(): void {
        const orgId = this.getOrgId();
        if (!orgId) { this.loading.set(false); return; }

        this.loading.set(true);
        this.error.set(null);
        this.http.get<{ content: PolicyRequest[] }>(`${this.baseUrl}?organizationId=${orgId}&size=100`)
            .subscribe({
                next: (page) => { this.items.set(page.content); this.loading.set(false); },
                error: (e: Error) => { this.error.set(e.message); this.loading.set(false); }
            });
    }

    openReviewDialog(item: PolicyRequest, action: 'CONVERTED_TO_POLICY' | 'REJECTED'): void {
        this.reviewTarget.set(item);
        this.reviewAction.set(action);
        this.reviewNote = '';
        this.showReviewDialog = true;
    }

    submitReview(): void {
        const target = this.reviewTarget();
        if (!target) return;

        this.saving.set(true);
        this.http.patch<PolicyRequest>(`${this.baseUrl}/${target.id}/status`, {
            status: this.reviewAction(),
            reviewNote: this.reviewNote || null
        }).subscribe({
            next: (updated) => {
                this.items.update(list =>
                    list.map(i => i.id === updated.id ? updated : i)
                );
                this.showReviewDialog = false;
                this.saving.set(false);
            },
            error: (e: Error) => { this.error.set(e.message); this.saving.set(false); }
        });
    }

    statusLabel(status: string): string {
        const map: Record<string, string> = {
            PENDING_REVIEW: 'Pendiente',
            CONVERTED_TO_POLICY: 'Convertida',
            REJECTED: 'Rechazada'
        };
        return map[status] ?? status;
    }

    statusSeverity(status: string): 'warn' | 'success' | 'danger' | 'info' {
        const map: Record<string, 'warn' | 'success' | 'danger'> = {
            PENDING_REVIEW: 'warn',
            CONVERTED_TO_POLICY: 'success',
            REJECTED: 'danger'
        };
        return map[status] ?? 'info';
    }

    private getOrgId(): string | null {
        try {
            const token = sessionStorage.getItem('jwt');
            if (!token) return null;
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.organizationId ?? null;
        } catch {
            return null;
        }
    }
}
