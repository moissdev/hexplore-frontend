# Hexplore — Frontend

Interfaz (Next.js) de Hexplore: ubicación evolutiva de apiarios con un algoritmo genético.
El backend vive en otro repositorio (moissdev/hexplore-backend); lo único compartido es el contrato de la API.

## Lee primero
1. docs/03-flujo-de-trabajo.md — reglas, permisos y protocolo de sesión.
2. docs/PROGRESS.md — dónde vamos y qué sigue en este repositorio.
3. docs/02-tecnico.md — contrato de la API (§6), frontend (§10) y pruebas.
4. docs/01-propuesta.md — modelo del problema, para entender qué se muestra.

## Reglas clave
- Nunca hagas commit ni push a main ni a develop; trabaja en feature/* y abre PR.
- lib/types.ts refleja exactamente el contrato de docs/02-tecnico.md §6; si necesitas un cambio, abre un issue cross-repo en el backend.
- No escribas ENGINE_VERSION a mano: se obtiene de GET /api/parameters.
- Usa la paleta, tipografía y etiquetas de 02-tecnico.md §10.3 y §10.4.
- Pruebas, lint y tipos en verde antes de cada commit.
- Al terminar, actualiza docs/PROGRESS.md.

## Comandos
- Desarrollo: `npm run dev` (requiere `.env.local` con BACKEND_URL)
- Pruebas: `npm test` · Lint: `npm run lint` · Tipos: `npx tsc --noEmit`
