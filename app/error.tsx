"use client";

import { useEffect } from "react";

/** Fallback when the page fails to render (Next.js error boundary). */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-4 py-12">
      <h2 className="font-display text-2xl font-semibold">Algo salió mal</h2>
      <p className="text-ink-muted">
        La página no se pudo mostrar. Intenta de nuevo; si el problema continúa, recarga el
        navegador.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="min-h-11 rounded-md bg-accent px-4 font-medium text-white hover:bg-accent-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Reintentar
      </button>
    </main>
  );
}
