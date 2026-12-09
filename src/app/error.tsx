"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

import { ROUTES } from "@/lib/constants";

export default function AppError({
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
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="w-full px-4 sm:px-6 lg:px-8 py-5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link
            href={ROUTES.HOME}
            className="inline-flex items-center bg-white rounded-xl px-3 py-1.5 border border-border/60 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="ACCEENT Mentoring – Accueil"
          >
            <Image
              src="/logo/Logo-violet-AccEent-Mentoring.png"
              alt="ACCEENT Mentoring"
              width={140}
              height={48}
              className="h-9 w-auto object-contain"
              priority
            />
          </Link>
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
              L’affichage de cette page a été interrompu momentanément. Vous
              pouvez réessayer immédiatement ou revenir à l’accueil.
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
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Réessayer</span>
            </button>

            <Link
              href={ROUTES.HOME}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold border border-border bg-background text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Retour à l’accueil</span>
            </Link>
          </div>
        </section>
      </main>

      <footer className="py-5 px-4 text-center text-xs text-muted-foreground">
        ACCEENT Mentoring
      </footer>
    </div>
  );
}
