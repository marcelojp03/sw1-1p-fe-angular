# SI2 G2 — Frontend Angular

[![Angular](https://img.shields.io/badge/Angular-20-DD0031.svg)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg)](https://www.typescriptlang.org/)
[![PrimeNG](https://img.shields.io/badge/PrimeNG-20-3B82F6.svg)](https://primeng.org/)
[![bpmn-js](https://img.shields.io/badge/bpmn--js-18.14.0-52B415.svg)](https://bpmn.io/)

Portal administrativo y operativo — UAGRM Sistemas de Información 2, Grupo 2.

---

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Angular 20 (standalone components, signals) |
| Lenguaje | TypeScript 5 |
| UI | PrimeNG 20 + Tailwind CSS 4 |
| Diseñador BPMN | bpmn-js 18.14.0 |
| HTTP | `provideHttpClient` + JWT interceptor |
| Testing | Karma + Jasmine |
| Editor oficina | OnlyOffice Document Server |

---

## Requisitos previos

- Node.js >= 20
- npm >= 10
- Angular CLI (`npm install -g @angular/cli`)

---

## Levantar el proyecto

```bash
cd sw1-1p-fe-angular

# Instalar dependencias
npm install

# Servidor de desarrollo (puerto 4200)
npm run start

# Build de producción
npm run build

# Ejecutar tests (136 tests)
npx ng test --watch=false --browsers=ChromeHeadless
```

---

## Estructura del proyecto

```
src/app/
├── core/
│   ├── auth/          — autenticación JWT, guards
│   ├── guards/        — role.guard.ts, auth.guard.ts
│   ├── http/          — interceptors, configuración HTTP
│   └── services/      — servicios compartidos (documentos, OnlyOffice)
├── config/
│   ├── layout/        — shells (admin, officer, client)
│   └── router/        — rutas principales
├── features/
│   ├── admin/
│   │   ├── politicas/     — CRUD políticas, diseñador bpmn-js
│   │   ├── formularios/   — FormTemplate + FormVersion designer
│   │   ├── organizacion/  — gestión de organización
│   │   ├── usuarios/      — gestión de usuarios
│   │   ├── documentos/    — repositorio documental
│   │   └── monitoreo/     — dashboard de monitoreo
│   ├── officer/
│   │   ├── tareas/        — bandeja de tareas
│   │   ├── tramites/      — gestión de trámites
│   │   └── clientes/      — gestión de clientes
│   └── perfil/            — perfil de usuario
├── shared/
│   └── widgets/           — componentes UI reutilizables
└── environments/
```

---

## Roles con acceso al portal

| Rol | Funcionalidades |
|---|---|
| `ADMIN` | CRUD políticas, formularios, organizaciones, usuarios, reportes |
| `OFFICER` | Bandeja de tareas, trámites, documentos, clientes |

---

## Rutas principales

| Ruta | Componente | Rol |
|---|---|---|
| `/admin/politicas` | Listado de políticas | ADMIN |
| `/admin/politicas/.../disenador` | Diseñador BPMN | ADMIN |
| `/admin/formularios` | Listado de formularios | ADMIN |
| `/admin/formularios/.../disenador` | Diseñador de formularios | ADMIN |
| `/officer/tareas` | Bandeja de tareas | OFFICER |
| `/officer/tramites` | Trámites | OFFICER |
