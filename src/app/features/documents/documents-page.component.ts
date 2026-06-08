import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { DocumentRepositoryComponent } from './document-repository.component';

@Component({
    selector: 'app-documents-page',
    standalone: true,
    imports: [CommonModule, DocumentRepositoryComponent],
    template: `
    <div class="min-h-screen bg-gray-50 p-6">
      <app-document-repository [scopeReferenceId]="scopeId()" />
    </div>
    `
})
export class DocumentsPageComponent implements OnInit {
    private route = inject(ActivatedRoute);
    scopeId = signal<string | undefined>(undefined);

    ngOnInit(): void {
        const id = this.route.snapshot.queryParamMap.get('scopeReferenceId') ?? undefined;
        this.scopeId.set(id);
    }
}
