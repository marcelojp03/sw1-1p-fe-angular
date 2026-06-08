import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { AiPoliticaService } from '../politicas/ai-politica.service';
import { AuthService } from '../../../core/services/auth.service';
import { NlReportResponse } from '../politicas/ai-politica.model';

@Component({
    selector: 'app-admin-reports',
    standalone: true,
    imports: [
        CommonModule, FormsModule, TextareaModule, ButtonModule,
        TableModule, CardModule, MessageModule, ProgressSpinnerModule
    ],
    template: `
    <div class="p-4">
      <p-card header="Reportes en Lenguaje Natural" styleClass="mb-4">
        <p class="text-sm text-gray-600 mb-4">
          Describe en lenguaje natural qué datos deseas consultar sobre los trámites de tu organización.
        </p>
        <div class="flex flex-col gap-3">
          <textarea pTextarea
            [(ngModel)]="query"
            placeholder="Ej: Muéstrame los trámites completados el último mes por área"
            rows="3"
            class="w-full"
            [disabled]="loading()">
          </textarea>
          <div class="flex justify-end">
            <p-button
              label="Generar reporte"
              icon="pi pi-chart-bar"
              [loading]="loading()"
              [disabled]="!query.trim()"
              (onClick)="generarReporte()" />
          </div>
        </div>
      </p-card>

      @if (error()) {
        <p-message severity="error" [text]="error()" class="mb-4 block" />
      }

      @if (result()) {
        <p-card>
          <ng-template pTemplate="header">
            <div class="flex items-center justify-between p-3">
              <span class="font-semibold">Resultados</span>
              <span class="text-xs text-gray-500 font-mono">{{ result()!.queryUsed }}</span>
            </div>
          </ng-template>

          @if (result()!.results.length === 0) {
            <p class="text-gray-500 text-center py-4">No se encontraron resultados.</p>
          } @else {
            <p-table [value]="result()!.results" [paginator]="true" [rows]="10"
              styleClass="p-datatable-sm" [scrollable]="true">
              <ng-template pTemplate="header">
                <tr>
                  @for (col of columns(); track col) {
                    <th>{{ col }}</th>
                  }
                </tr>
              </ng-template>
              <ng-template pTemplate="body" let-row>
                <tr>
                  @for (col of columns(); track col) {
                    <td class="text-sm">{{ formatCell(row[col]) }}</td>
                  }
                </tr>
              </ng-template>
            </p-table>
          }
        </p-card>
      }

      @if (loading()) {
        <div class="flex justify-center items-center h-32">
          <p-progress-spinner strokeWidth="4" />
        </div>
      }
    </div>
    `
})
export class AdminReportsComponent {
    private aiService = inject(AiPoliticaService);
    private authService = inject(AuthService);

    query = '';
    loading = signal(false);
    error = signal('');
    result = signal<NlReportResponse | null>(null);
    columns = signal<string[]>([]);

    generarReporte(): void {
        const orgId = this.authService.currentUserSignal()?.organizationId;
        if (!orgId || !this.query.trim()) return;

        this.loading.set(true);
        this.error.set('');
        this.result.set(null);

        this.aiService.nlReport({ query: this.query.trim(), organizationId: orgId }).subscribe({
            next: (resp) => {
                this.result.set(resp);
                if (resp.results.length > 0) {
                    this.columns.set(Object.keys(resp.results[0]));
                } else {
                    this.columns.set([]);
                }
                this.loading.set(false);
            },
            error: (e) => {
                this.error.set(e.error?.message ?? 'Error al generar el reporte');
                this.loading.set(false);
            }
        });
    }

    formatCell(value: unknown): string {
        if (value === null || value === undefined) return '—';
        if (typeof value === 'object') return JSON.stringify(value);
        return String(value);
    }
}
