import { Routes } from '@angular/router';

export default [
    { path: '', loadComponent: () => import('./dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent) },
    { path: 'organizacion', loadComponent: () => import('./organizacion/admin-organizacion.component').then(m => m.AdminOrganizacionComponent) },
    { path: 'usuarios', loadComponent: () => import('./usuarios/admin-usuarios.component').then(m => m.AdminUsuariosComponent) },
    { path: 'politicas', loadComponent: () => import('./politicas/admin-politicas.component').then(m => m.AdminPoliticasComponent) },
    { path: 'politicas/:policyId/versiones/:versionId/disenador', loadComponent: () => import('./politicas/admin-politica-disenador-bpmn.component').then(m => m.AdminPoliticaDisenadorBpmnComponent) },
    { path: 'formularios', loadComponent: () => import('./formularios/form-list.component').then(m => m.FormListComponent) },
    { path: 'formularios/:templateId', loadComponent: () => import('./formularios/form-detail.component').then(m => m.FormDetailComponent) },
    { path: 'formularios/:templateId/versiones/:versionId/disenador', loadComponent: () => import('./formularios/form-designer.component').then(m => m.FormDesignerComponent) },
    { path: 'monitoreo', loadComponent: () => import('./monitoreo/admin-monitoreo.component').then(m => m.AdminMonitoreoComponent) },
    { path: 'documentos', loadComponent: () => import('../documents/documents-page.component').then(m => m.DocumentsPageComponent) },
    { path: 'policy-requests', loadComponent: () => import('./policy-requests/admin-policy-requests.component').then(m => m.PolicyRequestsComponent) },
    { path: 'reports', loadComponent: () => import('./reports/admin-reports.component').then(m => m.AdminReportsComponent) },
    { path: 'intelligent-routing', loadComponent: () => import('./intelligent-routing/admin-intelligent-routing.component').then(m => m.AdminIntelligentRoutingComponent) },
    { path: 'clientes', loadComponent: () => import('../officer/clientes/officer-clientes.component').then(m => m.OfficerClientesComponent) },
    { path: 'tramites', loadComponent: () => import('../officer/tramites/officer-tramites.component').then(m => m.OfficerTramitesComponent) },
    { path: 'tramites/:id', loadComponent: () => import('../officer/tramites/officer-tramite-detalle.component').then(m => m.OfficerTramiteDetalleComponent) },
    { path: 'tareas', loadComponent: () => import('../officer/tareas/officer-tareas.component').then(m => m.OfficerTareasComponent) },
    { path: 'tareas/:id/completar', loadComponent: () => import('../officer/tareas/officer-completar-tarea.component').then(m => m.OfficerCompletarTareaComponent) },
    { path: 'perfil', loadChildren: () => import('../perfil/perfil.routes') },
] as Routes;
