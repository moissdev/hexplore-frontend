export function Header() {
  return (
    <header className="border-b border-border bg-panel">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-4">
        <h1 className="font-display text-3xl font-bold tracking-tight">
          <span className="text-accent-dark">Hex</span>
          <span className="text-accent">plore</span>
        </h1>
        <p className="text-sm text-ink-muted">
          Ubicación evolutiva de apiarios con un algoritmo genético
        </p>
      </div>
    </header>
  );
}
