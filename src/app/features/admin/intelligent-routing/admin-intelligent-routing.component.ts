import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule, TableLazyLoadEvent } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { TooltipModule } from 'primeng/tooltip';
import { AiPoliticaService } from '../politicas/ai-politica.service';
import { AuthService } from '../../../core/services/auth.service';
import { RoutingPrediction, RoutingPredictionsPage } from '../politicas/ai-politica.model';

@Component({
    selector: 'app-admin-intelligent-routing',
    standalone: true,
    imports: [
        CommonModule, TableModule, CardModule, TagModule,
        ButtonModule, ProgressSpinnerModule, MessageModule, TooltipModule
    ],
    template: `
    <div class="p-4">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h2 class="text-xl font-semibold">Enrutamiento Inteligente</h2>
          <p class="text-sm text-gray-600">Historial de predicciones de transición generadas por el motor IA</p>
        </div>
        <p-button icon="pi pi-refresh" label="Actualizar" severity="secondary"
          [loading]="loading()" (onClick)="cargar()" />
      </div>

      @if (error()) {
        <p-message severity="error" [text]="error()" class="mb-4 block" />
      }

      @if (loading()) {
        <div class="flex justify-center items-center h-32">
          <p-progress-spinner strokeWidth="4" />
        </div>
      } @else {
        <p-card>
          <p-table [value]="predictions()"
            [paginator]="true"
            [rows]="pageSize"
            [totalRecords]="totalRecords()"
            [lazy]="true"
            (onLazyLoad)="onLazyLoad($event)"
            styleClass="p-datatable-sm"
            [scrollable]="true">
            <ng-template pTemplate="header">
              <tr>
                <th style="width:160px">Trámite (ID)</th>
                <th style="width:160px">Transición</th>
                <th style="width:110px">Confianza</th>
                <th style="width:110px">Riesgo</th>
                <th style="width:100px">Estado</th>
                <th style="width:160px">Fecha</th>
                <th>Características</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-p>
              <tr>
                <td class="font-mono text-xs truncate max-w-[160px]"
                  [pTooltip]="p.policyId" tooltipPosition="top">
                  {{ p.policyId | slice:0:12 }}…
                </td>
                <td class="font-mono text-xs">{{ p.output?.transitionId ?? '—' }}</td>
                <td>
                  <p-tag [value]="pct(p.output?.confidence)"
                    [severity]="confidenceSeverity(p.output?.confidence)" />
                </td>
                <td>
                  <p-tag [value]="pct(p.output?.riskScore)"
                    [severity]="riskSeverity(p.output?.riskScore)" />
                </td>
                <td>
                  <p-tag [value]="p.success ? 'OK' : 'Error'"
                    [severity]="p.success ? 'success' : 'danger'" />
                </td>
                <td class="text-xs">{{ p.createdAt | date:'dd/MM/yy HH:mm' }}</td>
                <td class="text-xs font-mono truncate max-w-[260px]"
                  [pTooltip]="featuresStr(p.output?.features)" tooltipPosition="top">
                  {{ featuresStr(p.output?.features) | slice:0:60 }}
                </td>
              </tr>
            </ng-template>
            <ng-template pTemplate="emptymessage">
              <tr>
                <td colspan="7" class="text-center text-gray-500 py-6">
                  No hay predicciones registradas para esta organización.
                </td>
              </tr>
            </ng-template>
          </p-table>
        </p-card>
      }
    </div>
    `
})
export class AdminIntelligentRoutingComponent implements OnInit {
    private aiService = inject(AiPoliticaService);
    private authService = inject(AuthService);

    loading = signal(false);
    error = signal('');
    predictions = signal<RoutingPrediction[]>([]);
    totalRecords = signal(0);
    pageSize = 20;
    private currentPage = 0;

    ngOnInit(): void {
        this.cargar();
    }

    cargar(): void {
        const orgId = this.authService.currentUserSignal()?.organizationId;
        if (!orgId) return;

        this.loading.set(true);
        this.error.set('');

        this.aiService.getRoutingLogs(orgId, this.currentPage, this.pageSize).subscribe({
            next: (page: RoutingPredictionsPage) => {
                this.predictions.set(page.content);
                this.totalRecords.set(page.totalElements);
                this.loading.set(false);
            },
            error: (e) => {
                this.error.set(e.error?.message ?? 'Error al cargar predicciones');
                this.loading.set(false);
            }
        });
    }

    onLazyLoad(event: TableLazyLoadEvent): void {
        const first = event.first ?? 0;
        const rows = event.rows ?? this.pageSize;
        this.currentPage = Math.floor(first / rows);
        this.cargar();
    }

    pct(val: number | undefined): string {
        if (val === undefined || val === null) return '—';
        return (val * 100).toFixed(1) + '%';
    }

    confidenceSeverity(val: number | undefined): 'success' | 'warn' | 'danger' {
        if (!val) return 'danger';
        if (val >= 0.7) return 'success';
        if (val >= 0.4) return 'warn';
        return 'danger';
    }

    riskSeverity(val: number | undefined): 'success' | 'warn' | 'danger' {
        if (!val) return 'success';
        if (val <= 0.3) return 'success';
        if (val <= 0.6) return 'warn';
        return 'danger';
    }

    featuresStr(features: Record<string, unknown> | undefined): string {
        if (!features) return '—';
        return Object.entries(features)
            .map(([k, v]) => `${k}: ${v}`)
            .join(', ');
    }
}
