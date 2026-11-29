# QA Findings — SGM-ITVER frontend

## Anti-patrones recurrentes

| Patrón | Frecuencia | Riesgo | Archivos ejemplo |
|--------|------------|--------|------------------|
| Servicio Railway sin dominio público | alta en despliegue | El estado “Online” no produce una URL utilizable | configuración Railway |
| Build de producción sin `VITE_API_URL` | alta en despliegue | El navegador intenta usar `/api` en el host del frontend | `src/services/api.ts`, variables Railway |
| Uso amplio de `any` en vistas/componentes | media | Pérdida de garantías del contrato API | `src/views/TicketsView.vue`, componentes de tickets |
| Imports y variables no usadas tolerados por la configuración | baja | Ruido y mantenimiento innecesario | varios services/views |

## Deuda técnica identificada

- [x] Reducir el chunk principal, actualmente superior a 500 kB minificado. (2026-11-28: `manualChunks`; app ~11 kB, ningún chunk > 500 kB. Ver ADR-001 frontend.)
- [x] Eliminar el paquete de temas PrimeVue deprecado y conservar `@primeuix/themes`. (2026-11-28: `@primevue/themes` retirado.)
- [x] Revisar las cuatro alertas de seguridad reportadas por npm. (2026-11-28: vite 8, vue-tsc 3, axios → `npm audit` 0 vulnerabilidades.)
- [x] Tipar edificios, documentos y errores sin `any`. (2026-11-28: 0 `any` en `src`.)
- [x] Añadir pruebas de stores, guardas de router y servicios. (2026-11-28: Vitest + jsdom, 21 tests.)

## Áreas sin cobertura de tests

Cubiertas con Vitest (2026-11-28):

- [x] Guard de router (`resolveNavigation`): auth, cambio de contraseña, adminOnly.
- [x] Store de auth: login/logout/restauración de sesión.
- [x] Store de tickets: carga, filtros y creación.
- [x] Servicios de auth y tickets (URLs y efectos sobre localStorage).

Pendiente (requiere montar componentes / e2e):

- [ ] Render de vistas y formularios (componentes) y fallback SPA en producción.

## Verificación de despliegue 001

- Dominio HTTPS público creado y servicio activo.
- Bundle verificado con la URL pública correcta de la API.
- Raíz y ruta profunda `/tickets` respondieron HTTP 200.
- Login real completado hasta la pantalla de cambio obligatorio de contraseña.
- Persiste como deuda la advertencia de chunk principal mayor a 500 kB.
