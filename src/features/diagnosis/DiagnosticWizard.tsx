"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Handshake,
  PencilLine,
} from "lucide-react";

import type {
  DiagnosticRecommendation,
  ExistingDiagnosticRecord,
} from "@/lib/actions/diagnostic";
import {
  DIAGNOSTIC_DOMAINE_OPTIONS,
  DIAGNOSTIC_NIVEAU_OPTIONS,
  DIAGNOSTIC_SITUATION_OPTIONS,
  DiagnosticForm,
  type DiagnosticFormValues,
} from "@/components/forms/DiagnosticForm";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { ROUTES } from "@/lib/constants";

interface DiagnosticWizardProps {
  initialDiagnostic?: ExistingDiagnosticRecord | null;
  initialRecommendations?: DiagnosticRecommendation[];
}

const ACCOMPAGNEMENT_LABELS: Record<string, string> = {
  INDIVIDUEL: "Mentoring individuel (1:1)",
  COLLECTIF: "Mentoring collectif (groupe)",
  LES_DEUX: "Individuel & Collectif",
};

const DISPONIBILITE_LABELS: Record<string, string> = {
  SEMAINE: "En semaine",
  SOIR: "En soirée",
  WEEKEND: "Le week-end",
  SOIR_ET_WEEKEND: "Soir & week-end",
  FLEXIBLE: "Très flexible",
};

const CANAL_LABELS: Record<string, string> = {
  VIRTUEL: "Visioconférence",
  PRESENTIEL: "Présentiel",
  HYBRIDE: "Hybride",
};

function findOptionLabel(
  options: Array<{ value: string; label: string }>,
  value: string
): string {
  return (
    options.find((opt) => opt.value === value)?.label ||
    value ||
    "Non renseigné"
  );
}

export function DiagnosticWizard({
  initialDiagnostic = null,
  initialRecommendations = [],
}: DiagnosticWizardProps) {
  const router = useRouter();
  const hasCompletedDiagnostic = Boolean(initialDiagnostic?.isCompleted);

  const [step, setStep] = useState(hasCompletedDiagnostic ? 5 : 1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<
    DiagnosticRecommendation[]
  >(initialRecommendations);

  const [summaryData, setSummaryData] = useState<DiagnosticFormValues>({
    situation: initialDiagnostic?.situation ?? "",
    niveau: initialDiagnostic?.niveau ?? "",
    domaine: initialDiagnostic?.domaine ?? "",
    secteur: initialDiagnostic?.secteur ?? "",
    objectifPrincipal: initialDiagnostic?.objectifPrincipal ?? "",
    competences: initialDiagnostic?.competences ?? [],
    besoins: initialDiagnostic?.besoins ?? [],
    contraintes: initialDiagnostic?.contraintes ?? [],
    typeAccompagnement: initialDiagnostic?.typeAccompagnement ?? "",
    disponibilite: initialDiagnostic?.disponibilite ?? "",
    preferenceMentoring: initialDiagnostic?.preferenceMentoring ?? "",
  });

  return (
    <div className="max-w-3xl w-full mx-auto bg-card rounded-3xl p-6 sm:p-10 border border-border shadow-md space-y-8">
      {/* Barre de progression des étapes */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
          <span className="flex items-center gap-1.5 text-primary">
            <Compass className="h-4 w-4" />
            <span>
              {step === 5
                ? "Synthèse du diagnostic & recommandations"
                : `Étape ${step} sur 4`}
            </span>
          </span>
          <span>
            {step === 5
              ? "100% complété"
              : `${Math.round((step / 4) * 100)}% complété`}
          </span>
        </div>
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-secondary transition-all duration-300 rounded-full"
            style={{ width: `${Math.min(100, (step / 4) * 100)}%` }}
          />
        </div>
      </div>

      {hasCompletedDiagnostic && step <= 4 && (
        <div className="p-3.5 rounded-xl bg-secondary/10 text-secondary text-xs font-medium border border-secondary/20 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Votre diagnostic enregistré a été chargé. Ajustez vos réponses pour recalculer le matching.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              setStep(5);
            }}
            className="underline font-bold shrink-0"
          >
            Voir ma synthèse actuelle
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-destructive/10 text-destructive text-xs font-medium border border-destructive/20">
          {errorMessage}
        </div>
      )}

      {step <= 4 && (
        <DiagnosticForm
          initialData={summaryData}
          step={step}
          onStepChange={setStep}
          onError={setErrorMessage}
          onCompleted={(completedData, recs) => {
            setSummaryData(completedData);
            if (recs.length > 0) {
              setRecommendations(recs);
            }
            setStep(5);
          }}
        />
      )}

      {/* Étape 5 : Synthèse du Profil de Besoin & Mentors Recommandés */}
      {step === 5 && (
        <div className="space-y-6 animate-in zoom-in-95 duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-secondary/15 text-secondary">
                <Handshake className="h-3.5 w-3.5" />
                Diagnostic validé
              </span>
              <h2 className="text-2xl font-extrabold text-foreground">
                Votre profil de besoin &amp; mentors recommandés
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setStep(1);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-border text-foreground hover:bg-muted self-start sm:self-auto"
            >
              <PencilLine className="h-3.5 w-3.5" />
              <span>Modifier mes réponses</span>
            </button>
          </div>

          <section className="rounded-2xl border border-secondary/25 bg-secondary/5 p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                Synthèse du besoin identifié
              </p>
              <p className="text-sm font-bold text-foreground">
                {summaryData.objectifPrincipal || "Objectif non renseigné"}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-background p-3 border border-border/70 space-y-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Domaine &amp; Secteur
                </span>
                <p className="font-bold text-foreground">
                  {findOptionLabel(
                    DIAGNOSTIC_DOMAINE_OPTIONS,
                    summaryData.domaine
                  )}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {summaryData.secteur}
                </p>
              </div>

              <div className="rounded-xl bg-background p-3 border border-border/70 space-y-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Niveau &amp; Situation
                </span>
                <p className="font-bold text-foreground">
                  {findOptionLabel(
                    DIAGNOSTIC_NIVEAU_OPTIONS,
                    summaryData.niveau
                  )}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {findOptionLabel(
                    DIAGNOSTIC_SITUATION_OPTIONS,
                    summaryData.situation
                  )}
                </p>
              </div>

              <div className="rounded-xl bg-background p-3 border border-border/70 space-y-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Accompagnement souhaité
                </span>
                <p className="font-bold text-foreground">
                  {ACCOMPAGNEMENT_LABELS[summaryData.typeAccompagnement] ||
                    summaryData.typeAccompagnement}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {CANAL_LABELS[summaryData.preferenceMentoring] ||
                    summaryData.preferenceMentoring}
                </p>
              </div>

              <div className="rounded-xl bg-background p-3 border border-border/70 space-y-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Disponibilités
                </span>
                <p className="font-bold text-foreground">
                  {DISPONIBILITE_LABELS[summaryData.disponibilite] ||
                    summaryData.disponibilite}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {summaryData.contraintes.length > 0
                    ? `${summaryData.contraintes.length} contrainte(s) signalée(s)`
                    : "Aucune contrainte particulière"}
                </p>
              </div>
            </div>

            {(summaryData.competences.length > 0 ||
              summaryData.besoins.length > 0 ||
              summaryData.contraintes.length > 0) && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {summaryData.competences.map((skill) => (
                  <span
                    key={`skill-${skill}`}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-background border border-secondary/30 text-secondary"
                  >
                    {skill}
                  </span>
                ))}
                {summaryData.besoins.map((need) => (
                  <span
                    key={`need-${need}`}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-background border border-primary/30 text-primary"
                  >
                    {need}
                  </span>
                ))}
                {summaryData.contraintes.map((constraint) => (
                  <span
                    key={`constraint-${constraint}`}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 border border-amber-200 text-amber-800"
                  >
                    {constraint}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">
                Mentors recommandés pour vous ({recommendations.length})
              </h3>
              <button
                type="button"
                onClick={() => router.push(ROUTES.BENEFICIARY.MENTORS)}
                className="text-xs font-semibold text-secondary hover:underline"
              >
                Explorer tout le catalogue
              </button>
            </div>

            {recommendations.length > 0 ? (
              recommendations.map((mentor) => {
                const safePhoto = sanitizeExternalUrl(mentor.photoUrl);
                return (
                  <div
                    key={mentor.mentorId}
                    className="p-4 rounded-2xl bg-muted/40 border border-border hover:border-secondary/60 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      {safePhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={safePhoto}
                          alt={`${mentor.prenom} ${mentor.nom}`}
                          className="w-12 h-12 rounded-full object-cover shrink-0 border border-secondary/30"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-secondary/20 text-secondary font-bold text-sm flex items-center justify-center shrink-0 border border-secondary/30">
                          {mentor.prenom?.[0]}
                          {mentor.nom?.[0]}
                        </div>
                      )}
                      <div className="min-w-0 space-y-1 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-foreground truncate">
                            {mentor.prenom} {mentor.nom}
                          </p>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent/25 text-accent-foreground">
                            ★ {mentor.scoreTotal}% compatible
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {mentor.fonction} · {mentor.organisation}
                        </p>
                        <p className="text-xs text-secondary font-medium leading-relaxed">
                          {mentor.justification}
                        </p>
                        {mentor.detailsScores && (
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] text-muted-foreground">
                            <span className="px-2 py-0.5 rounded-md bg-background border border-border">
                              Expertise {mentor.detailsScores.expertiseScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-background border border-border">
                              Objectif {mentor.detailsScores.objectiveScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-background border border-border">
                              Secteur {mentor.detailsScores.sectorScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-background border border-border">
                              Dispo {mentor.detailsScores.availabilityScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-background border border-border">
                              Langue {mentor.detailsScores.languageScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-background border border-border">
                              Format {mentor.detailsScores.formatScore}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          ROUTES.BENEFICIARY.MENTOR_DETAIL(
                            mentor.mentorProfileId
                          )
                        )
                      }
                      className="shrink-0 w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold bg-secondary text-white hover:bg-secondary/90 transition-colors"
                    >
                      Voir le profil
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="p-6 rounded-2xl bg-muted/40 text-center text-xs text-muted-foreground">
                Votre diagnostic a été enregistré ! Les mentors correspondant à vos critères apparaîtront dès leur validation.
              </div>
            )}
          </section>

          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => router.push("/dashboard/beneficiaire")}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-xs font-bold text-white bg-secondary hover:bg-secondary/90 shadow-md transition-all"
            >
              <span>Accéder à mon espace bénéficiaire</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
