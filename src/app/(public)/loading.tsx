export default function PublicLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-slate-50"
    >
      <span className="sr-only">Chargement de la page en cours</span>

      {/* Squelette du bandeau d'en-tête */}
      <section className="bg-primary/90 py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-6 animate-pulse">
          <div className="space-y-3 max-w-2xl w-full">
            <div className="h-6 w-44 rounded-full bg-white/15" />
            <div className="h-9 w-80 max-w-full rounded-xl bg-white/15" />
            <div className="h-4 w-full max-w-xl rounded-md bg-white/15" />
            <div className="h-4 w-2/3 rounded-md bg-white/15" />
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="h-9 w-28 rounded-2xl bg-white/15" />
            <div className="h-9 w-36 rounded-full bg-white/20" />
          </div>
        </div>
      </section>

      {/* Grille de 4 cartes squelettes */}
      <section className="max-w-6xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="bg-white rounded-3xl border border-border p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="h-6 w-28 rounded-full bg-muted" />
                <div className="h-5 w-20 rounded-full bg-muted" />
              </div>
              <div className="space-y-2">
                <div className="h-5 w-3/4 rounded-md bg-muted" />
                <div className="h-3.5 w-1/2 rounded-md bg-muted" />
              </div>
              <div className="space-y-2">
                <div className="h-3 w-full rounded-md bg-muted" />
                <div className="h-3 w-5/6 rounded-md bg-muted" />
                <div className="h-3 w-2/3 rounded-md bg-muted" />
              </div>
              <div className="pt-4 border-t border-border/70 flex items-center justify-between">
                <div className="h-4 w-32 rounded-md bg-muted" />
                <div className="h-8 w-24 rounded-full bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
