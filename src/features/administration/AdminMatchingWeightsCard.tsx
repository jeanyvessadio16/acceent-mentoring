"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, RotateCcw, Sliders } from "lucide-react";
import {
  updateMatchingWeightsAction,
  type MatchingWeightsConfig,
} from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";

interface AdminMatchingWeightsCardProps {
  initialWeights: MatchingWeightsConfig;
}

const DEFAULT_WEIGHTS_PERCENT = {
  expertise: 30,
  objective: 25,
  sector: 15,
  availability: 10,
  language: 10,
  format: 10,
};

function toPercent(val: number): number {
  return Math.round((Number(val) || 0) * 100);
}

export function AdminMatchingWeightsCard({
  initialWeights,
}: AdminMatchingWeightsCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [weightsPct, setWeightsPct] = useState({
    expertise: toPercent(initialWeights.expertiseWeight),
    objective: toPercent(initialWeights.objectiveWeight),
    sector: toPercent(initialWeights.sectorWeight),
    availability: toPercent(initialWeights.availabilityWeight),
    language: toPercent(initialWeights.languageWeight),
    format: toPercent(initialWeights.formatWeight),
  });

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const totalPct =
    weightsPct.expertise +
    weightsPct.objective +
    weightsPct.sector +
    weightsPct.availability +
    weightsPct.language +
    weightsPct.format;

  const isValidSum = totalPct === 100;

  function handleChange(
    key: keyof typeof weightsPct,
    rawValue: string
  ) {
    setFeedback(null);
    const parsed = Math.max(0, Math.min(100, Math.round(Number(rawValue) || 0)));
    setWeightsPct((prev) => ({
      ...prev,
      [key]: parsed,
    }));
  }

  function handleResetDefaults() {
    setFeedback(null);
    setWeightsPct(DEFAULT_WEIGHTS_PERCENT);
  }

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    if (!isValidSum) {
      setFeedback({
        type: "error",
        text: `La somme des pondérations doit être exactement égale à 100 % (actuellement ${totalPct} %).`,
      });
      return;
    }

    startTransition(async () => {
      const res = await updateMatchingWeightsAction({
        expertiseWeight: Number((weightsPct.expertise / 100).toFixed(2)),
        objectiveWeight: Number((weightsPct.objective / 100).toFixed(2)),
        sectorWeight: Number((weightsPct.sector / 100).toFixed(2)),
        availabilityWeight: Number((weightsPct.availability / 100).toFixed(2)),
        languageWeight: Number((weightsPct.language / 100).toFixed(2)),
        formatWeight: Number((weightsPct.format / 100).toFixed(2)),
      });

      if (!res.ok) {
        setFeedback({
          type: "error",
          text:
            res.error ??
            "Impossible de mettre à jour les pondérations du matching.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: "Pondérations du moteur de matching enregistrées. Les futures recommandations utilisent désormais cette configuration.",
      });
      router.refresh();
    });
  }

  const fields: Array<{
    key: keyof typeof weightsPct;
    label: string;
    hint: string;
  }> = [
    {
      key: "expertise",
      label: "Expertise & expérience",
      hint: "Compétences cibles, besoins techniques et séniorité du mentor",
    },
    {
      key: "objective",
      label: "Objectif & public cible",
      hint: "Adéquation avec l'objectif principal, la problématique et le profil",
    },
    {
      key: "sector",
      label: "Secteur & domaine",
      hint: "Correspondance sectorielle et domaine d'activité",
    },
    {
      key: "availability",
      label: "Disponibilité",
      hint: "Créneaux d'agenda actifs et plages horaires compatibles",
    },
    {
      key: "language",
      label: "Langue",
      hint: "Langues communes d'accompagnement (FR, EN, Wolof...)",
    },
    {
      key: "format",
      label: "Format & localisation",
      hint: "Individuel/collectif, canal visio/présentiel et proximité",
    },
  ];

  return (
    <section className="bg-white rounded-3xl border border-border p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-secondary" />
            <h2 className="text-base font-bold text-foreground">
              Pondérations du moteur de matching (F05)
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Ajustez le poids relatif de chaque critère utilisé pour classer les mentors recommandés aux bénéficiaires.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border ${
              isValidSum
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-700 border-amber-200"
            }`}
          >
            Total : {totalPct} %
          </span>

          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={isPending}
            onClick={handleResetDefaults}
            className="rounded-full"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Valeurs recommandées
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-medium ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {fields.map((field) => (
            <div
              key={field.key}
              className="p-4 rounded-2xl bg-slate-50/80 border border-border/70 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`weight-${field.key}`}
                  className="text-xs font-bold text-foreground"
                >
                  {field.label}
                </label>
                <div className="flex items-center gap-1">
                  <input
                    id={`weight-${field.key}`}
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={weightsPct[field.key]}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className="w-16 h-8 rounded-lg border border-input bg-white px-2 text-right text-xs font-bold text-foreground"
                  />
                  <span className="text-xs font-semibold text-muted-foreground">
                    %
                  </span>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                step={5}
                aria-label={`Curseur ${field.label}`}
                value={weightsPct[field.key]}
                onChange={(e) => handleChange(field.key, e.target.value)}
                className="w-full accent-secondary cursor-pointer"
              />

              <p className="text-[11px] text-muted-foreground leading-snug">
                {field.hint}
              </p>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            size="sm"
            disabled={isPending || !isValidSum}
            className="rounded-full px-6 text-xs"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
            )}
            Enregistrer les pondérations
          </Button>
        </div>
      </form>
    </section>
  );
}
