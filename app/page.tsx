export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
      <h1 className="font-display text-5xl font-bold tracking-tight">
        <span className="text-accent-dark">Hex</span>
        <span className="text-accent">plore</span>
      </h1>
      <p className="text-ink-muted">
        Ubicación evolutiva de apiarios con un algoritmo genético
      </p>
    </main>
  );
}
