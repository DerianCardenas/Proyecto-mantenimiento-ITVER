# Memoria de trabajo — SGM-ITVER Frontend

Actualizada: 2026-12-03. Este archivo registra el estado operativo verificado en producción y decisiones clave del proyecto.

## Estado en producción (Railway)
- **Frontend activo**: `https://hearty-caring-production.up.railway.app`
- **Backend conectado**: `https://captivating-tenderness-production-6777.up.railway.app/api`
- **Build**: Vite + Vue 3 + PrimeVue servido con Railpack y fallback SPA verificado.
- **Runtime de compilación**: Fijado a Node.js `22.23.4` (`.node-version`) el 2026-10-26 ante la vulnerabilidad crítica CVE-2026-111497.
- **Flujos validados**: Raíz, rutas profundas (`/tickets`), login y cambio obligatorio de contraseña del administrador.

## Deuda técnica remediada (2026-11-28)
- **Chunking**: `manualChunks` en `vite.config.ts` (vue/primevue/primevue-theme/vendor). Chunk de app ~11 kB (antes ~682 kB); ningún chunk > 500 kB.
- **Temas**: `@primevue/themes` (deprecado) retirado; se conserva `@primeuix/themes`.
- **Dependencias (npm audit: 0 vulnerabilidades)**: `vite` 5→8, `@vitejs/plugin-vue`→6, `vue-tsc` 2→3, `axios` actualizado (follow-redirects).
- **Tipado**: 0 `any` en `src` (catches `unknown`, `ref<Building[]>`/`ref<TicketDocument[]>`).
- **Pruebas**: Vitest + jsdom, **21 tests** (guard de router, stores auth/tickets, servicios). `npm test`. El guard se extrajo a `src/router/guard.ts` (`resolveNavigation`).
- Decisión registrada en ADR-001 frontend (`decisions/0001-remediacion-deuda-tecnica.md`). No cambia el contrato con el backend.

## Catálogo de edificios y solicitudes PDF (2026-12-02)
- El modal de importación preselecciona el edificio detectado (prefijo `X -` del catálogo) y envía folio, solicitante, área, fecha ISO, categoría y aula como campos propios del ticket (backend migración 005).
- El detalle del ticket muestra "Datos de la solicitud"; la búsqueda de la lista incluye folio, solicitante y aula.

## Estado y pendientes (2026-12-02)
- Formulario `TicketFormView.vue` (el activo en el router; `TicketForm.vue` no se usa) edita folio, fecha de solicitud, solicitante, área, categoría y aula.
- Pendiente: campos de solicitud editables dentro del modal de importación (hoy se envían tal cual se extraen); tests de componentes/e2e; desactivar el proxy de Postgres y rotar contraseña (operativo, backend).

## Rol técnico (2026-12-02)
- Técnicos: no crean, editan ni eliminan tickets (rutas admin-only; `TicketNew/TicketEdit` con `adminOnly`). Solo ven tickets asignados (RLS), con filtro "Este mes" por defecto.
- Solo pueden cambiar a En progreso / Resuelto; Resuelto exige evidencia propia (documento subido por ese técnico en el ticket). Validado en backend (`changeStatusAsTechnician`, 422 sin evidencia) y en UI.
- UI: evidencia máx. 5 fotos/5 MB; técnico sin filtro de técnico; icono del buscador corregido; detalle de ticket en columna principal + lateral con responsive mejorado.

## Autoregistro y permisos por técnico (2026-12-02)
- Ruta pública `/register` (`RegisterView` + `RegisterForm`) y enlace desde `LoginForm` para crear cuenta de técnico (`POST /api/auth/signup`).
- `TechniciansView`: creación/edición de cuentas de técnico por el admin con checkboxes de permisos (`canCreateTickets`, `canEditTickets`) y columna de permisos en la tabla.
- Router (`guard.ts`) y vistas (`DashboardView`, `TicketList`, `TicketCard`, `TicketDetailView`, `TicketFormView`) respetan `canCreateTickets` y `canEditTickets`. En `TicketFormView`, técnicos con permiso no ven estado ni asignación; el cierre (`closed`) sigue reservado al admin. Tests: 22 pasan.

## Fixes finales, evidencias y recuperación de contraseña (2026-12-03)
- **Filtro de edificio**: `TicketList.vue` usa `Dropdown` con búsqueda (`filter`) cargado desde `/api/buildings` en lugar de input de texto.
- **Sesión y cierre de sesión**:
  - `auth.ts`: `loadUser()` verifica `localStorage.getItem('token')` siempre primero (evita sesiones fantasma en memoria tras logout). `login()` y `logout()` limpian `useTicketsStore().clearSessionData()`.
  - `App.vue`: sincroniza logout entre pestañas (`storage`) y `bfcache` (`pageshow`).
  - `BaseLayout.vue`: usa `router.replace({ name: 'Login' })`; en `main.css` el botón `.topbar-logout` ya permanece visible en móvil (`<= 680px`).
- **Login**: `LoginForm.vue` normaliza email (`trim().toLowerCase()`); `LoginView.vue` respeta `mustChangePassword` y `route.query.redirect` interno seguro; interceptor 401 en `api.ts` excluye rutas públicas (`/login`, `/register`, `/forgot-password`, `/reset-password`).
- **Evidencias (`DocumentUpload.vue`)**: miniaturas clickeables, lightbox de vista previa sin descargar (navegación anterior/siguiente y teclado `Esc`/flechas) y botón de eliminar con confirmación (admin: cualquiera; técnico: propias si el ticket no está cerrado/cancelado y en resuelto solo si queda ≥1 evidencia propia).
- **Recuperación de contraseña**: enlace en `LoginForm.vue` + vistas públicas `/forgot-password` (`ForgotPasswordView.vue`) y `/reset-password` (`ResetPasswordView.vue`), cubiertas en `tests/guard.test.ts`.
- **Verificación**: `vue-tsc --noEmit`, `npx vitest run` (**3 archivos, 22 tests OK**), `npm run build` OK.
