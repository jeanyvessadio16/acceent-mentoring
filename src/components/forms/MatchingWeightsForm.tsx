"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, RotateCcw, Scale } from "lucide-react";

import type { MatchingWeightsApiData } from "@/lib/actions/catalogs";
import { matchingWeightsSchema } from "@/lib/schemas/catalogs";
import { getFirstZodError } from "@/lib/schemas/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface MatchingWeightsPayload {
  expertiseWeight: number;
  objectiveWeight: number;
  sectorWeight: number;
  availabilityWeight: number;
  languageWeight: number;
  formatWeight: number;
}

export interface MatchingWeightsFormProps {
  initialWeights: MatchingWeightsApiData;
  variant?: "sliders" | "decimal";
  onSave: (
    weights: MatchingWeightsPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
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

export function MatchingWeightsForm({
  initialWeights,
  variant = "sliders",
  onSave,
  onFeedback,
}: MatchingWeightsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // État pour la variante "sliders" (0..100%)
  const [weightsPct, setWeightsPct] = useState({
    expertise: toPercent(initialWeights.expertiseWeight),
    objective: toPercent(initialWeights.objectiveWeight),
    sector: toPercent(initialWeights.sectorWeight),
    availability: toPercent(initialWeights.availabilityWeight),
    language: toPercent(initialWeights.languageWeight),
    format: toPercent(initialWeights.formatWeight),
  });

  // État pour la variante "decimal" (0.00..1.00)
  const [expertiseWeight, setExpertiseWeight] = useState(
    String(initialWeights.expertiseWeight)
  );
  const [objectiveWeight, setObjectiveWeight] = useState(
    String(initialWeights.objectiveWeight)
  );
  const [sectorWeight, setSectorWeight] = useState(
    String(initialWeights.sectorWeight)
  );
  const [availabilityWeight, setAvailabilityWeight] = useState(
    String(initialWeights.availabilityWeight)
  );
  const [languageWeight, setLanguageWeight] = useState(
    String(initialWeights.languageWeight)
  );
  const [formatWeight, setFormatWeight] = useState(
    String(initialWeights.formatWeight)
  );

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function notify(next: { type: "success" | "error"; text: string } | null) {
    setFeedback(next);
    onFeedback?.(next);
  }

  const totalPct =
    weightsPct.expertise +
    weightsPct.objective +
    weightsPct.sector +
    weightsPct.availability +
    weightsPct.language +
    weightsPct.format;
  const isValidPctSum = totalPct === 100;

  const weightSum =
    (Number(expertiseWeight) || 0) +
    (Number(objectiveWeight) || 0) +
    (Number(sectorWeight) || 0) +
    (Number(availabilityWeight) || 0) +
    (Number(languageWeight) || 0) +
    (Number(formatWeight) || 0);
  const isValidDecimalSum = weightSum >= 0.99 && weightSum <= 1.01;

  function handleSliderChange(key: keyof typeof weightsPct, rawValue: string) {
    notify(null);
    const parsed = Math.max(0, Math.min(100, Math.round(Number(rawValue) || 0)));
    setWeightsPct((prev) => ({ ...prev, [key]: parsed }));
  }

  function handleResetDefaults() {
    notify(null);
    setWeightsPct(DEFAULT_WEIGHTS_PERCENT);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    notify(null);

    const candidatePayload: MatchingWeightsPayload =
      variant === "sliders"
        ? {
            expertiseWeight: Number((weightsPct.expertise / 100).toFixed(2)),
            objectiveWeight: Number((weightsPct.objective / 100).toFixed(2)),
            sectorWeight: Number((weightsPct.sector / 100).toFixed(2)),
            availabilityWeight: Number((weightsPct.availability / 100).toFixed(2)),
            languageWeight: Number((weightsPct.language / 100).toFixed(2)),
            formatWeight: Number((weightsPct.format / 100).toFixed(2)),
          }
        : {
            expertiseWeight: Number(expertiseWeight),
            objectiveWeight: Number(objectiveWeight),
            sectorWeight: Number(sectorWeight),
            availabilityWeight: Number(availabilityWeight),
            languageWeight: Number(languageWeight),
            formatWeight: Number(formatWeight),
          };

    const parsed = matchingWeightsSchema.safeParse(candidatePayload);
    if (!parsed.success) {
      const fallbackMessage =
        variant === "sliders"
          ? `La somme des pondérations doit être exactement égale à 100 % (actuellement ${totalPct} %).`
          : `La somme des pondérations doit être égale à 1.00 (actuellement ${weightSum.toFixed(2)}).`;
      notify({
        type: "error",
        text: getFirstZodError(parsed.error, fallbackMessage),
      });
      return;
    }

    startTransition(async () => {
      const res = await onSave(parsed.data);

      if (!res.ok) {
        notify({
          type: "error",
          text:
            res.error ??
            "Impossible de mettre à jour les pondérations du matching.",
        });
        return;
      }

      notify({
        type: "success",
        text:
          variant === "sliders"
            ? "Pondérations du moteur de matching enregistrées. Les futures recommandations utilisent désormais cette configuration."
            : "Pondérations du moteur de matching enregistrées.",
      });
      router.refresh();
    });
  }

  if (variant === "decimal") {
    return (
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex justify-end">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
              isValidDecimalSum
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-amber-50 border-amber-200 text-amber-800"
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
            <span>Somme : {weightSum.toFixed(2)}</span>
          </div>
        </div>

        {feedback && !onFeedback && (
          <div
            className={`p-3 rounded-xl border text-xs font-medium ${
              feedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="w-exp">
              Expertises (ex: 0.30){" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="w-exp"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={expertiseWeight}
              onChange={(e) => setExpertiseWeight(e.target.value)}
              required
              className="rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="w-obj">
              Objectifs (ex: 0.25){" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="w-obj"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={objectiveWeight}
              onChange={(e) => setObjectiveWeight(e.target.value)}
              required
              className="rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="w-sec">
              Secteur (ex: 0.15){" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="w-sec"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={sectorWeight}
              onChange={(e) => setSectorWeight(e.target.value)}
              required
              className="rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="w-avail">
              Disponibilités (ex: 0.10){" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="w-avail"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={availabilityWeight}
              onChange={(e) => setAvailabilityWeight(e.target.value)}
              required
              className="rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="w-lang">
              Langues (ex: 0.10){" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="w-lang"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={languageWeight}
              onChange={(e) => setLanguageWeight(e.target.value)}
              required
              className="rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="w-fmt">
              Format de mentoring (ex: 0.10){" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="w-fmt"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={formatWeight}
              onChange={(e) => setFormatWeight(e.target.value)}
              required
              className="rounded-xl"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isPending || !isValidDecimalSum}
            className="rounded-full px-6"
          >
            {isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
            Enregistrer les pondérations
          </Button>
        </div>
      </form>
    );
  }

  const sliderFields: Array<{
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
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span
          className={`px-3 py-1 rounded-full text-xs font-bold border ${
            isValidPctSum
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

      {feedback && !onFeedback && (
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sliderFields.map((field) => (
          <div
            key={field.key}
            className="p-4 rounded-2xl bg-slate-50/80 border border-border/70 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`weight-${field.key}`}
                className="text-xs font-bold text-foreground"
              >
                {field.label}{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </label>
              <div className="flex items-center gap-1">
                <input
                  id={`weight-${field.key}`}
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={weightsPct[field.key]}
                  onChange={(e) => handleSliderChange(field.key, e.target.value)}
                  className="w-16 h-8 rounded-lg border border-input bg-background px-2 text-right text-xs font-bold text-foreground"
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
              onChange={(e) => handleSliderChange(field.key, e.target.value)}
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
          disabled={isPending || !isValidPctSum}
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
  );
}
