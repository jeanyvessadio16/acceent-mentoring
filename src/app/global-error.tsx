"use client";

import "./globals.css";
import { useEffect } from "react";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
      ? (error as { digest: string }).digest
      : null;

  return (
    <html lang="fr" className="h-full antialiased">
      <head>
        <title>Erreur inattendue | ACCEENT Mentoring</title>
      </head>
      <body className="min-h-screen bg-background text-foreground font-sans antialiased flex flex-col">
        <header className="w-full px-4 sm:px-6 lg:px-8 py-5">
          <div className="max-w-6xl mx-auto">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Rechargement complet intentionnel hors layout racine */}
            <a
              href="/"
              className="inline-flex items-center bg-white rounded-xl px-3 py-1.5 border border-border/60 shadow-xs text-sm font-extrabold text-[#0B1026]"
            >
              ACCEENT Mentoring
            </a>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <section className="max-w-xl w-full bg-card border border-border rounded-3xl p-8 sm:p-10 shadow-xs text-center space-y-6">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-destructive/10 text-destructive border border-destructive/20 flex items-center justify-center">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Une erreur inattendue est survenue
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                L’application a rencontré un problème temporaire. Vous pouvez
                relancer l’affichage ou revenir à la page d’accueil.
              </p>
              {digest && (
                <p className="text-xs text-muted-foreground">
                  Référence : <span className="font-mono">{digest}</span>
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => retry()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Réessayer</span>
              </button>

              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Rechargement complet intentionnel hors layout racine */}
              <a
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold border border-border bg-background text-foreground hover:bg-muted transition-colors"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Retour à l’accueil</span>
              </a>
            </div>
          </section>
        </main>

        <footer className="py-5 px-4 text-center text-xs text-muted-foreground">
          ACCEENT Mentoring
        </footer>
      </body>
    </html>
  );
}
