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
import { getFirstZodError } from "@/lib/schemas/common";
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
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reportError(message: string) {
    setLocalError(message);
    onFeedback?.({ type: "error", text: message });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);
    onFeedback?.(null);

    const parsedExp = dateExpiration
      ? new Date(`${dateExpiration}T23:59:59`)
      : null;
    if (!parsedExp || Number.isNaN(parsedExp.getTime())) {
      reportError("Veuillez indiquer une date limite valide.");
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
      className="bg-white rounded-3xl border border-border p-6 shadow-xs space-y-4"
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
            onChange={(e) => setTitre(e.target.value)}
            required
            className="rounded-xl"
          />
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
            onChange={(e) => setOrganisation(e.target.value)}
            required
            className="rounded-xl"
          />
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
            onChange={(e) =>
              setCategorie(e.target.value as OpportunityCategoryValue)
            }
            className="h-9 w-full rounded-xl border border-input bg-white px-3 text-sm"
          >
            {OPPORTUNITY_CATEGORY_VALUES.map((cat) => (
              <option key={cat} value={cat}>
                {formatOpportunityCategory(cat)}
              </option>
            ))}
          </select>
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
            onChange={(e) => setDateExpiration(e.target.value)}
            required
            className="rounded-xl"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="opp-loc">Localisation</Label>
          <Input
            id="opp-loc"
            value={localisation}
            onChange={(e) => setLocalisation(e.target.value)}
            placeholder="Ex : Dakar, Sénégal / À distance"
            className="rounded-xl"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="opp-contract">Type de contrat / format</Label>
          <Input
            id="opp-contract"
            value={typeContrat}
            onChange={(e) => setTypeContrat(e.target.value)}
            placeholder="Ex : CDI, Stage 6 mois, Subvention"
            className="rounded-xl"
          />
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
            onChange={(e) => setLienCandidature(e.target.value)}
            placeholder="https://..."
            required
            className="rounded-xl"
          />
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
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            required
            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
          />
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
