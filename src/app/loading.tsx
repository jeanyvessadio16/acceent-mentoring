import Image from "next/image";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6"
    >
      <div className="flex flex-col items-center text-center gap-6">
        <div className="bg-white rounded-2xl px-5 py-3 shadow-xs border border-border/60">
          <Image
            src="/logo/Logo-violet-AccEent-Mentoring.png"
            alt="ACCEENT Mentoring"
            width={140}
            height={48}
            className="h-10 w-auto object-contain"
            priority
          />
        </div>

        <div
          aria-hidden="true"
          className="h-10 w-10 rounded-full border-[3px] border-accent/40 border-t-secondary animate-spin"
        />

        <div className="space-y-1">
          <p className="text-base font-semibold text-foreground">
            Chargement en cours…
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Préparation de votre espace ACCEENT
          </p>
        </div>

        <span className="sr-only">Chargement de la page en cours</span>
      </div>
    </div>
  );
}
