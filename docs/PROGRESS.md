# Bitácora de avance — hexplore-frontend

## Estado actual
- Milestone: M4 · Interfaz
- Último checkpoint terminado: C4.2
- Siguiente checkpoint: C4.3
- Versión del motor: no se fija en este repositorio; se obtiene de `GET /api/parameters` (producción: 1.0.0)
- Versiones de documentos: 01 v1.1 · 02 v1.14 · 03 v1.0
- Issues cross-repo abiertos: en este repositorio, moissdev/hexplore-frontend#1 (interpretación de `/api/run`; puntos 1, 2, 6 y 7 atendidos en C4.2; 3–5 se atienden en C4.3); en el backend, ninguno abierto por este repositorio

## Entradas (la más reciente arriba)

### 2026-12-06 · C4.2
- Hecho: `getRun` en `lib/api.ts` (límite de 60 s en el cliente, tipo de error `timeout`, cancelación), `lib/playback.ts` (reductor de reproducción a 20 generaciones/s en 1× y mejor vigente por generación), `lib/chart.ts` (marcas legibles, escalas y trazos); componentes `EvolutionPanel` (espera con contador y «Cancelar», error con «Reintentar», valores de la generación actual, resumen con motivo de paro, evaluaciones y tiempo del motor), `EvolutionChart` (aptitud con eje según los datos y proporción de factibles, ancho medido con `ResizeObserver`), `PlaybackControls` (reproducir/pausar, ±1 generación, barra, 1×/2×/4×) y `ApiaryMarkers` (capa SVG); botón «Ejecutar algoritmo» en `ConfigPanel`; tres columnas desde 1280 px. *Fixture* `run-4821.json`. 80 pruebas (30 nuevas).
- Verificado (Node 24.11.0, cada commit en un clon limpio con `npm ci`): `npm run lint`, `npx tsc --noEmit`, `npm test` y `npm run build` en verde. En el navegador, con el backend de `main` en `uvicorn` local: corridas de 4821 (tope de 200 generaciones), 1001 (paciencia, 126) y 1007; reproducción automática a 60 cuadros/s (peor cuadro 16.8 ms); 4× avanza ≈80 generaciones/s; barra, retroceso y pausa; «Cancelar»; otro mapa durante la reproducción descarta la corrida; backend apagado con «Reintentar» que recupera; 390, 1100, 1280 y 1440 px sin desbordamiento.
- Issue #1: eje Y según los datos (punto 1), nota de la curva del mejor (2), `elapsed_ms` como tiempo del motor (6), espera de `/run` (7) y aptitud con 4 decimales (parte del 5). Quedan la escala del mapa de calor (3), los IDs (4) y el resto de la precisión (5) para C4.3.
- Decisiones: D41–D49 (ver DECISIONS.md); `02-tecnico.md` pasa a v1.14 (§3.2, §10.1, §10.2 y §13).
- Pendientes de sincronización: copiar `02-tecnico.md` v1.14 y `DECISIONS.md` (D25–D49) al repositorio del backend; subir `02-tecnico.md` v1.14 al proyecto de Claude.
- Siguiente paso concreto: C4.3, con `SolutionTabs` (Mejor 1/2/3), `ResultsPanel` con indicadores y `ApiaryTable` (IDs `A1…`, precisión de D23), y la capa de calor (`scale_max` 2.0, escala divergente centrada en 128); se activan al terminar o pausar la reproducción (§10.1).

### 2026-12-06 · C4.1
- Hecho: `lib/types.ts` (contrato completo de §6, incluido `/run`, con las notas del issue #1), `lib/api.ts` (`getParameters`, `getMap`, `ApiError` por tipo: validación, servidor con código, red, respuesta inválida; cancelación con `AbortController`), `lib/decode.ts`, `lib/labels.ts` (§10.4 y mensajes de error), `lib/seed.ts`, `lib/raster.ts`, `lib/format.ts` (es-MX); componentes `Header`, `ConfigPanel` (semilla, «Generar mapa», «Aleatoria», 7 parámetros con ayuda visible), `MapCanvas` (canvas 200 × 200 pixelado + capa SVG en metros), `MapLegend` y `HexploreApp` (`useReducer`): al cargar, parámetros → semilla aleatoria → mapa (D33). *Fixtures* `parameters.json` y `map-4821.json` (D40). 50 pruebas (35 nuevas).
- Verificado (Node 24.11.0, cada commit en un clon limpio con `npm ci`): `npm run lint`, `npx tsc --noEmit`, `npm test` y `npm run build` en verde. En el navegador, con el backend de `main` en `uvicorn` local: carga inicial con semilla aleatoria, semilla 4821 (poblados en la posición del contrato: `y` hacia el sur), semilla inválida («abc», 3 000 000 000) con mensaje y sin petición, «Aleatoria», backend apagado (aviso con «Reintentar» que recupera al volver el backend), móvil de 390 px sin desbordamiento y botones de 44 px; consola sin errores ni avisos de hidratación en `next build` y `next dev`.
- Decisiones: D33–D40 (ver DECISIONS.md); `02-tecnico.md` pasa a v1.13 (§3.2, §8.2, §10.1, §10.2 y §13).
- Pendientes de sincronización: copiar `02-tecnico.md` v1.13 y `DECISIONS.md` (D25–D40) al repositorio del backend; subir `02-tecnico.md` v1.13 al proyecto de Claude.
- Notas: Vitest avisa que `vitest.config.ts` usa ESM en un paquete CommonJS (aviso de Vite, sin efecto); se puede resolver renombrándolo a `vitest.config.mts` en un checkpoint posterior. Con el backend apagado, el *rewrite* de Next responde 500 sin cuerpo del contrato, así que el aviso es el genérico de error del servidor.
- Siguiente paso concreto: C4.2, con `/api/run` (indicador de carga de 8–12.5 s en producción), `EvolutionChart` (eje Y según los datos, D22; `best` puede bajar una vez, D20), `PlaybackControls`, `lib/playback.ts` y marcadores de apiarios en la capa SVG; *fixture* `run-4821.json`; reevaluar jsdom y Testing Library (D39).

### 2026-12-06 · C0.2
- Hecho: proyecto Next.js 16.5.0 + React 19.3.1 desde la plantilla oficial (TypeScript 5.9.3, Tailwind 4.3.5, ESLint 10 con `eslint-config-next`), Node 24 (`.nvmrc` y `engines`); `rewrites` de `/api/*` a `BACKEND_URL` con `lib/backend-url.ts`; paleta de §10.3 (tokens de Tailwind en `app/globals.css` y `lib/palette.ts`); Inter y Space Grotesk locales con `next/font/local`; página provisional con el wordmark; Vitest con 15 pruebas (paleta y `BACKEND_URL`); `CLAUDE.md` (§13.2), `AGENTS.md` (D32), `README.md` y copia de `docs/`.
- Verificado (Node 24.11.0, npm 11.6.1, cada commit por separado en un clon limpio): `npm run lint`, `npx tsc --noEmit`, `npm test` (desde el commit de Vitest) y `npm run build` en verde. `npm run dev` responde 200 con fondo, wordmark y fuentes correctos. Los `rewrites` llevan `/api/health` y `/api/map?seed=4821&v=1.0.0` a un servidor de prueba en `:8000`. Con `VERCEL=1` y sin `BACKEND_URL`, el build falla con el mensaje esperado. No se probó contra el backend de producción (el entorno de Claude no alcanza ese dominio).
- Decisiones: D25–D32 (ver DECISIONS.md); `02-tecnico.md` pasa a v1.12 (§1, §3.2, §8.2, §10.3, §11 y §13).
- Pendientes de sincronización: copiar `02-tecnico.md` v1.12 y `DECISIONS.md` (D25–D32) al repositorio del backend; subir `02-tecnico.md` v1.12 al proyecto de Claude.
- Pendientes de configuración en Vercel (Moisés): Framework Preset = Next.js; `BACKEND_URL=https://hexplore-backend.vercel.app` en Production y Preview. Sin ellos, las vistas previas y producción no compilan (D29).
- Siguiente paso concreto: C4.1, con `lib/types.ts` (§6), `lib/api.ts`, `lib/decode.ts`, `lib/labels.ts`, *fixtures* de la semilla 4821 en `tests/fixtures/` y el layout con `ConfigPanel` y `MapCanvas` (zonas); pedir autorización para jsdom y Testing Library si se prueban componentes.
