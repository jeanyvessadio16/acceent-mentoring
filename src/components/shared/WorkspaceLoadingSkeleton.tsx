export function WorkspaceLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-6 animate-pulse"
    >
      <span className="sr-only">Chargement du tableau de bord en cours</span>

      {/* Bandeau de titre */}
      <div className="space-y-2.5">
        <div className="h-7 w-56 rounded-lg bg-muted" />
        <div className="h-4 w-80 max-w-full rounded-md bg-muted" />
      </div>

      {/* Grille de 3 cartes métriques */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="bg-card border border-border rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="h-4 w-24 rounded-md bg-muted" />
              <div className="h-8 w-8 rounded-xl bg-muted" />
            </div>
            <div className="h-7 w-16 rounded-lg bg-muted" />
            <div className="h-3 w-32 rounded-md bg-muted" />
          </div>
        ))}
      </div>

      {/* Grille principale : contenu + panneau latéral */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="h-5 w-44 rounded-md bg-muted" />
          <div className="space-y-3">
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="flex items-center justify-between gap-4 py-3 border-b border-border/60 last:border-b-0"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="h-10 w-10 shrink-0 rounded-full bg-muted" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-48 max-w-full rounded-md bg-muted" />
                    <div className="h-3 w-32 rounded-md bg-muted" />
                  </div>
                </div>
                <div className="h-8 w-20 shrink-0 rounded-full bg-muted" />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="h-5 w-36 rounded-md bg-muted" />
          <div className="space-y-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="p-3.5 rounded-xl border border-border/60 space-y-2"
              >
                <div className="h-4 w-3/4 rounded-md bg-muted" />
                <div className="h-3 w-1/2 rounded-md bg-muted" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
