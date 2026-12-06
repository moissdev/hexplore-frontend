# Bitácora de avance — hexplore-frontend

## Estado actual
- Milestone: M0 · Base (se cierra con C0.2 en este repositorio)
- Último checkpoint terminado: C0.2
- Siguiente checkpoint: C4.1
- Versión del motor: no se fija en este repositorio; se obtiene de `GET /api/parameters` (producción: 1.0.0)
- Versiones de documentos: 01 v1.1 · 02 v1.12 · 03 v1.0
- Issues cross-repo abiertos: en este repositorio, moissdev/hexplore-frontend#1 (interpretación de `/api/run`; se atiende en C4.2–C4.3); en el backend, ninguno abierto por este repositorio

## Entradas (la más reciente arriba)

### 2026-12-06 · C0.2
- Hecho: proyecto Next.js 16.5.0 + React 19.3.1 desde la plantilla oficial (TypeScript 5.9.3, Tailwind 4.3.5, ESLint 10 con `eslint-config-next`), Node 24 (`.nvmrc` y `engines`); `rewrites` de `/api/*` a `BACKEND_URL` con `lib/backend-url.ts`; paleta de §10.3 (tokens de Tailwind en `app/globals.css` y `lib/palette.ts`); Inter y Space Grotesk locales con `next/font/local`; página provisional con el wordmark; Vitest con 15 pruebas (paleta y `BACKEND_URL`); `CLAUDE.md` (§13.2), `AGENTS.md` (D32), `README.md` y copia de `docs/`.
- Verificado (Node 24.11.0, npm 11.6.1, cada commit por separado en un clon limpio): `npm run lint`, `npx tsc --noEmit`, `npm test` (desde el commit de Vitest) y `npm run build` en verde. `npm run dev` responde 200 con fondo, wordmark y fuentes correctos. Los `rewrites` llevan `/api/health` y `/api/map?seed=4821&v=1.0.0` a un servidor de prueba en `:8000`. Con `VERCEL=1` y sin `BACKEND_URL`, el build falla con el mensaje esperado. No se probó contra el backend de producción (el entorno de Claude no alcanza ese dominio).
- Decisiones: D25–D32 (ver DECISIONS.md); `02-tecnico.md` pasa a v1.12 (§1, §3.2, §8.2, §10.3, §11 y §13).
- Pendientes de sincronización: copiar `02-tecnico.md` v1.12 y `DECISIONS.md` (D25–D32) al repositorio del backend; subir `02-tecnico.md` v1.12 al proyecto de Claude.
- Pendientes de configuración en Vercel (Moisés): Framework Preset = Next.js; `BACKEND_URL=https://hexplore-backend.vercel.app` en Production y Preview. Sin ellos, las vistas previas y producción no compilan (D29).
- Siguiente paso concreto: C4.1, con `lib/types.ts` (§6), `lib/api.ts`, `lib/decode.ts`, `lib/labels.ts`, *fixtures* de la semilla 4821 en `tests/fixtures/` y el layout con `ConfigPanel` y `MapCanvas` (zonas); pedir autorización para jsdom y Testing Library si se prueban componentes.
