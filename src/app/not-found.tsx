import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass, Home } from "lucide-react";

import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Page introuvable | ACCEENT Mentoring",
  description:
    "La page que vous recherchez n'existe pas ou a été déplacée.",
};

const QUICK_LINKS = [
  { label: "Opportunités", href: ROUTES.OPPORTUNITIES_CATALOG },
  { label: "Masterclasses", href: ROUTES.MASTERCLASSES_CATALOG },
  { label: "Financement de projets", href: ROUTES.PROJECT_FUNDING },
  { label: "Connexion", href: ROUTES.AUTH.LOGIN },
] as const;

export default function NotFound() {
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
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-secondary/10 text-secondary border border-secondary/20">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>404</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Cette page est introuvable
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Le lien que vous avez suivi est peut-être expiré ou la page a été
              déplacée. Revenez à l’accueil ou explorez nos espaces.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link
              href={ROUTES.HOME}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Retour à l’accueil</span>
            </Link>

            <Link
              href={ROUTES.MENTORS_CATALOG}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold border border-border bg-background text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Découvrir les mentors</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="pt-6 border-t border-border/80 space-y-3">
            <p className="text-xs font-medium text-muted-foreground">
              Accès rapides
            </p>
            <nav
              aria-label="Liens rapides"
              className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
            >
              {QUICK_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-xs sm:text-sm font-medium text-secondary hover:text-primary transition-colors underline-offset-4 hover:underline"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </section>
      </main>

      <footer className="py-5 px-4 text-center text-xs text-muted-foreground">
        ACCEENT Mentoring
      </footer>
    </div>
  );
}
