import { Routes } from '@angular/router';

export default [
    { path: '', loadComponent: () => import('./documents-page.component').then(m => m.DocumentsPageComponent) },
] as Routes;
