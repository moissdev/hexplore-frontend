# hexplore-frontend

Interfaz de **Hexplore**: ubicación evolutiva de apiarios y colmenas con un algoritmo genético. Next.js (App Router), TypeScript y Tailwind CSS. El motor y la API viven en [moissdev/hexplore-backend](https://github.com/moissdev/hexplore-backend); lo único compartido es el contrato de la API (`docs/02-tecnico.md` §6).

- Producción: https://hexplore-frontend.vercel.app
- Backend: https://hexplore-backend.vercel.app

## Requisitos

- Node 24.11.0 (`.nvmrc`) y npm 11.

## Desarrollo local

```bash
npm ci
cp .env.example .env.local   # BACKEND_URL=http://localhost:8000
npm run dev                  # http://localhost:3000
```

Las peticiones a `/api/*` se redirigen a `${BACKEND_URL}/api/*` con los `rewrites` de `next.config.ts`, así que el navegador no necesita CORS. Para usar el backend de producción en local, coloca `BACKEND_URL=https://hexplore-backend.vercel.app` en `.env.local`.

## Comandos

| Comando | Uso |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Pruebas (Vitest) · `npm run test:watch` en modo observación |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Revisión de tipos |
| `npm run build` | Compilación de producción |

## Despliegue (Vercel)

- Framework Preset: Next.js. Node 24 se toma de `engines` en `package.json`.
- Variable `BACKEND_URL=https://hexplore-backend.vercel.app` en Production y Preview. Si falta, el build falla a propósito (D29). Los `rewrites` se fijan al compilar: después de cambiarla hay que volver a desplegar.
- `main` = producción; `develop` = vista previa.

## Documentación

Los documentos canónicos están en `docs/`: `01-propuesta.md`, `02-tecnico.md`, `03-flujo-de-trabajo.md` y `DECISIONS.md`. La bitácora de este repositorio es `docs/PROGRESS.md`.

## Créditos

Las fuentes Inter y Space Grotesk se distribuyen bajo la SIL Open Font License 1.1 (`app/fonts/`).
