"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import {
  createOpportunityAction,
  type OpportunityApiItem,
  type OpportunityCategoryValue,
} from "@/lib/actions/catalogs";
import {
  createOpportunitySchema,
  OPPORTUNITY_CATEGORY_VALUES,
} from "@/lib/schemas/catalogs";
import { getFirstZodError, getZodFieldErrors } from "@/lib/schemas/common";
import { formatOpportunityCategory } from "@/lib/utils/display-labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface CreateOpportunityFormProps {
  onCreated: (item: OpportunityApiItem) => void;
  onCancel: () => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

export function CreateOpportunityForm({
  onCreated,
  onCancel,
  onFeedback,
}: CreateOpportunityFormProps) {
  const router = useRouter();
  const [titre, setTitre] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [categorie, setCategorie] =
    useState<OpportunityCategoryValue>("EMPLOI");
  const [description, setDescription] = useState("");
  const [localisation, setLocalisation] = useState("");
  const [typeContrat, setTypeContrat] = useState("");
  const [lienCandidature, setLienCandidature] = useState("");
  const [dateExpiration, setDateExpiration] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function reportError(message: string) {
    setLocalError(message);
    onFeedback?.({ type: "error", text: message });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);
    setFieldErrors({});
    onFeedback?.(null);

    const parsedExp = dateExpiration
      ? new Date(`${dateExpiration}T23:59:59`)
      : null;
    if (!parsedExp || Number.isNaN(parsedExp.getTime())) {
      const msg = "Veuillez indiquer une date limite valide.";
      setFieldErrors({ dateExpiration: msg });
      reportError(msg);
      return;
    }

    const parsed = createOpportunitySchema.safeParse({
      titre,
      organisation,
      categorie,
      description,
      localisation,
      typeContrat,
      lienCandidature,
      dateExpiration: parsedExp.toISOString(),
    });

    if (!parsed.success) {
      setFieldErrors(getZodFieldErrors(parsed.error));
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await createOpportunityAction(parsed.data);

      if (!res.ok || !res.data) {
        reportError(res.error ?? "Impossible de publier cette opportunité.");
        return;
      }

      setTitre("");
      setOrganisation("");
      setDescription("");
      setLocalisation("");
      setTypeContrat("");
      setLienCandidature("");
      setDateExpiration("");
      setFieldErrors({});
      onCreated(res.data);
      onFeedback?.({
        type: "success",
        text: "Opportunité publiée avec succès.",
      });
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-card rounded-3xl border border-border p-6 shadow-xs space-y-4"
    >
      <h2 className="text-base font-bold text-foreground">
        Publier une nouvelle opportunité
      </h2>

      {localError && !onFeedback && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
        >
          {localError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="opp-title">
            Titre{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="opp-title"
            value={titre}
            onChange={(e) => {
              clearFieldError("titre");
              setTitre(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.titre)}
            required
            className={`rounded-xl bg-background ${
              fieldErrors.titre ? "border-destructive" : ""
            }`}
          />
          {fieldErrors.titre && (
            <p className="text-xs text-destructive">{fieldErrors.titre}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="opp-org">
            Organisation{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="opp-org"
            value={organisation}
            onChange={(e) => {
              clearFieldError("organisation");
              setOrganisation(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.organisation)}
            required
            className={`rounded-xl bg-background ${
              fieldErrors.organisation ? "border-destructive" : ""
            }`}
          />
          {fieldErrors.organisation && (
            <p className="text-xs text-destructive">
              {fieldErrors.organisation}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="opp-cat">
            Catégorie{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="opp-cat"
            value={categorie}
            onChange={(e) => {
              clearFieldError("categorie");
              setCategorie(e.target.value as OpportunityCategoryValue);
            }}
            aria-invalid={Boolean(fieldErrors.categorie)}
            className={`h-9 w-full rounded-xl border bg-background text-foreground px-3 text-sm ${
              fieldErrors.categorie ? "border-destructive" : "border-input"
            }`}
          >
            {OPPORTUNITY_CATEGORY_VALUES.map((cat) => (
              <option key={cat} value={cat}>
                {formatOpportunityCategory(cat)}
              </option>
            ))}
          </select>
          {fieldErrors.categorie && (
            <p className="text-xs text-destructive">{fieldErrors.categorie}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="opp-exp">
            Date limite{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="opp-exp"
            type="date"
            value={dateExpiration}
            onChange={(e) => {
              clearFieldError("dateExpiration");
              setDateExpiration(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.dateExpiration)}
            required
            className={`rounded-xl bg-background ${
              fieldErrors.dateExpiration ? "border-destructive" : ""
            }`}
          />
          {fieldErrors.dateExpiration && (
            <p className="text-xs text-destructive">
              {fieldErrors.dateExpiration}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="opp-loc">Localisation</Label>
          <Input
            id="opp-loc"
            value={localisation}
            onChange={(e) => {
              clearFieldError("localisation");
              setLocalisation(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.localisation)}
            placeholder="Ex : Dakar, Sénégal / À distance"
            className={`rounded-xl bg-background ${
              fieldErrors.localisation ? "border-destructive" : ""
            }`}
          />
          {fieldErrors.localisation && (
            <p className="text-xs text-destructive">
              {fieldErrors.localisation}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="opp-contract">Type de contrat / format</Label>
          <Input
            id="opp-contract"
            value={typeContrat}
            onChange={(e) => {
              clearFieldError("typeContrat");
              setTypeContrat(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.typeContrat)}
            placeholder="Ex : CDI, Stage 6 mois, Subvention"
            className={`rounded-xl bg-background ${
              fieldErrors.typeContrat ? "border-destructive" : ""
            }`}
          />
          {fieldErrors.typeContrat && (
            <p className="text-xs text-destructive">
              {fieldErrors.typeContrat}
            </p>
          )}
        </div>

        <div className="md:col-span-2 space-y-1.5">
          <Label htmlFor="opp-url">
            Lien de candidature{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="opp-url"
            type="url"
            value={lienCandidature}
            onChange={(e) => {
              clearFieldError("lienCandidature");
              setLienCandidature(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.lienCandidature)}
            placeholder="https://..."
            required
            className={`rounded-xl bg-background ${
              fieldErrors.lienCandidature ? "border-destructive" : ""
            }`}
          />
          {fieldErrors.lienCandidature && (
            <p className="text-xs text-destructive">
              {fieldErrors.lienCandidature}
            </p>
          )}
        </div>

        <div className="md:col-span-2 space-y-1.5">
          <Label htmlFor="opp-desc">
            Description{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <textarea
            id="opp-desc"
            value={description}
            onChange={(e) => {
              clearFieldError("description");
              setDescription(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.description)}
            rows={3}
            required
            className={`w-full rounded-xl border bg-background text-foreground px-3 py-2 text-sm ${
              fieldErrors.description ? "border-destructive" : "border-input"
            }`}
          />
          {fieldErrors.description && (
            <p className="text-xs text-destructive">
              {fieldErrors.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="rounded-full"
        >
          Annuler
        </Button>
        <Button type="submit" disabled={isPending} className="rounded-full">
          {isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
          Publier l&apos;opportunité
        </Button>
      </div>
    </form>
  );
}
