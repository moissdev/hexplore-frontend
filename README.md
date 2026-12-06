# hexplore-frontend

Interfaz de **Hexplore**: ubicación evolutiva de apiarios y colmenas con un algoritmo genético. Next.js 16 (App Router), TypeScript y Tailwind CSS 4. El motor y la API viven en [moissdev/hexplore-backend](https://github.com/moissdev/hexplore-backend); lo único compartido es el contrato de la API (`docs/02-tecnico.md` §6).

- Producción: https://hexplore-frontend.vercel.app
- Backend: https://hexplore-backend.vercel.app
- Versión: 1.0.0 (etiqueta `v1.0.0`; la versión del motor se lee de `GET /api/parameters`)

## Qué hace

1. **Mapa:** al abrir la página se sortea una semilla y se dibuja su territorio de 20 × 20 km (zonas en celdas de 100 m). Se puede escribir otra semilla, sortear una o elegir una de ejemplo (4821, 1001, 1007).
2. **Ejecutar algoritmo:** pide `/api/run` para la semilla del mapa visible. La primera ejecución de cada semilla tarda de 5 a 15 s; después queda en la caché del CDN.
3. **Evolución:** reproduce la corrida generación por generación (1×, 2×, 4×), con la aptitud mejor, promedio y peor, la proporción de factibles y los apiarios del mejor vigente sobre el mapa.
4. **Resultados:** al terminar (o en pausa) se comparan las tres mejores soluciones: indicadores, ficha por apiario y capa de calor de pecoreo.

Accesibilidad: navegación completa con teclado, avisos para lectores de pantalla, contraste AA y respeto a «reducir movimiento» (la corrida llega al final sin animarse). Funciona desde 320 px de ancho.

## Requisitos

- Node 24.11.0 (`.nvmrc`; en Windows, con nvm-windows: `nvm install 24.11.0 && nvm use 24.11.0`) y npm 11.

## Desarrollo local

```bash
npm ci
cp .env.example .env.local   # BACKEND_URL=http://localhost:8000
npm run dev                  # http://localhost:3000
```

Las peticiones a `/api/*` se redirigen a `${BACKEND_URL}/api/*` con los `rewrites` de `next.config.ts`, así que el navegador no necesita CORS. Sin backend local, usa `BACKEND_URL=https://hexplore-backend.vercel.app` en `.env.local` y reinicia `npm run dev`.

## Comandos

| Comando | Uso |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Pruebas (Vitest) · `npm run test:watch` en modo observación |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Revisión de tipos |
| `npm run build` | Compilación de producción |

## Estructura

| Carpeta | Contenido |
|---|---|
| `app/` | Página, layout, página de error, ícono, estilos y fuentes locales (Inter y Space Grotesk) |
| `components/` | `ConfigPanel`, `MapCanvas`, `ApiaryMarkers`, `EvolutionPanel`, `EvolutionChart`, `PlaybackControls`, `SolutionTabs`, `ResultsPanel`, leyendas |
| `lib/` | Lógica pura y probada: contrato (`types.ts`), cliente de la API, decodificación, reproducción, gráficas, calor, resultados, textos |
| `tests/` | Pruebas de Vitest y respuestas reales de la semilla 4821 en `tests/fixtures/` |

## Despliegue (Vercel)

- Framework Preset: Next.js. Node 24 se toma de `engines` en `package.json`.
- Variable `BACKEND_URL=https://hexplore-backend.vercel.app` en Production y Preview. Si falta, el build falla a propósito (D29). Los `rewrites` se fijan al compilar: después de cambiarla hay que volver a desplegar.
- `main` = producción; `develop` = vista previa.

## Antes de presentar

Abre la app una vez (evita el arranque en frío) y precarga las semillas de ejemplo para que respondan al instante:

```bash
V=$(curl -s https://hexplore-frontend.vercel.app/api/parameters | sed -E 's/.*"engine_version":"([^"]+)".*/\1/')
for seed in 4821 1001 1007; do
  curl -s -o /dev/null -w "run $seed: %{http_code} en %{time_total} s\n" \
    "https://hexplore-frontend.vercel.app/api/run?seed=$seed&v=$V"
done
```

La primera pasada tarda de 8 a 13 s por semilla; una segunda pasada debe responder en menos de 1 s.

## Documentación

Los documentos canónicos están en `docs/`: `01-propuesta.md`, `02-tecnico.md`, `03-flujo-de-trabajo.md` y `DECISIONS.md`. La bitácora de este repositorio es `docs/PROGRESS.md`.

La evaluación experimental del algoritmo (AG frente a búsqueda aleatoria y heurística voraz en 10 mapas) está en el backend: [`results/summary.md`](https://github.com/moissdev/hexplore-backend/blob/main/results/summary.md).

## Autoría y créditos

Proyecto de la materia Fundamentos de Inteligencia Artificial, desarrollado por Moisés Pérez Sánchez ([@moissdev](https://github.com/moissdev)).

Las fuentes Inter y Space Grotesk se distribuyen bajo la SIL Open Font License 1.1 (`app/fonts/`).
