# ADR-001: Remediación de deuda técnica (frontend)

> Fecha: 2026-11-28
> Estado: aceptado

## Contexto

`qa-findings.md` registraba deuda del frontend: chunk principal > 500 kB, paquete
de temas PrimeVue deprecado, alertas de `npm audit`, uso de `any` y ausencia de
pruebas. Parte de la remediación requería upgrades breaking de la cadena de build.

## Decisión

1. **Chunking**: `build.rollupOptions.output.manualChunks` separa `vue`, `primevue`,
   `primevue-theme` y `vendor`. El chunk de aplicación bajó de ~682 kB a ~11 kB y
   ningún chunk supera el umbral de 500 kB.
2. **Temas**: se elimina `@primevue/themes` (deprecado y sin uso); se conserva
   `@primeuix/themes`, que es el que consume `main.ts`.
3. **Upgrades** (resuelven `npm audit` → 0): `vite` 5 → 8, `@vitejs/plugin-vue` → 6,
   `vue-tsc` 2 → 3 y `axios` actualizado (alerta de `follow-redirects`).
4. **Tipado**: se eliminan todos los `any` de `src` (catches tipados como `unknown`
   con un helper, `ref<Building[]>`/`ref<TicketDocument[]>`, y se quita `as any` del
   store de tickets).
5. **Pruebas**: se adopta **Vitest** + **jsdom**. La lógica del guard de router se
   extrae a `src/router/guard.ts` (función pura `resolveNavigation`) para poder
   probarla. Cobertura: guard, stores (auth y tickets con servicios mockeados) y
   servicios (auth y tickets con la capa HTTP mockeada).

## Consecuencias

- `npm audit` reporta 0 vulnerabilidades.
- Carga inicial más ligera y mejor cacheo por dependencia.
- Nuevas dependencias de desarrollo (Vitest, jsdom); no afectan el artefacto estático.
- El contrato con el backend no cambia.
