"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";

import {
  deleteOpportunityAction,
  updateOpportunityAction,
  type OpportunityApiItem,
  type OpportunityStatusValue,
} from "@/lib/actions/catalogs";
import { CreateOpportunityForm } from "@/components/forms/CreateOpportunityForm";
import {
  formatOpportunityCategory,
  formatOpportunityStatus,
} from "@/lib/utils/display-labels";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { Button } from "@/components/ui/button";

interface OpportunityManagerClientProps {
  initialOpportunities: OpportunityApiItem[];
}

export function OpportunityManagerClient({
  initialOpportunities,
}: OpportunityManagerClientProps) {
  const router = useRouter();
  const [opportunities, setOpportunities] =
    useState<OpportunityApiItem[]>(initialOpportunities);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleStatusChange(id: string, status: OpportunityStatusValue) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateOpportunityAction(id, { status });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible de changer le statut.",
        });
        return;
      }
      setOpportunities((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteOpportunityAction(id);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible de supprimer cette opportunité.",
        });
        return;
      }
      setOpportunities((prev) => prev.filter((item) => item.id !== id));
      setFeedback({ type: "success", text: "Opportunité supprimée." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="rounded-full px-5"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          {showCreateForm ? "Fermer le formulaire" : "Créer une opportunité"}
        </Button>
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

      {showCreateForm && (
        <CreateOpportunityForm
          onCreated={(item) => {
            setOpportunities((prev) => [item, ...prev]);
            setShowCreateForm(false);
          }}
          onCancel={() => setShowCreateForm(false)}
          onFeedback={setFeedback}
        />
      )}

      {opportunities.length === 0 ? (
        <div className="bg-white rounded-3xl border border-border p-10 text-center space-y-2">
          <Briefcase className="h-9 w-9 text-muted-foreground mx-auto" />
          <h2 className="text-base font-bold text-foreground">
            Aucune opportunité publiée
          </h2>
          <p className="text-xs text-muted-foreground">
            Cliquez sur &quot;Créer une opportunité&quot; pour partager une offre ou un
            financement avec les bénéficiaires.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {opportunities.map((opp) => {
            const safeUrl = sanitizeExternalUrl(opp.lienCandidature);
            return (
              <div
                key={opp.id}
                className="bg-white rounded-2xl border border-border p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-foreground">
                      {opp.titre}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-secondary/10 text-secondary">
                      {formatOpportunityCategory(opp.categorie)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {opp.organisation}
                      {opp.localisation ? ` · ${opp.localisation}` : ""}
                    </span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Expire le{" "}
                    {new Date(opp.dateExpiration).toLocaleDateString("fr-FR")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/15"
                    >
                      <span>Voir l&apos;offre</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <select
                    aria-label="Statut de l'opportunité"
                    value={opp.status}
                    disabled={isPending}
                    onChange={(e) =>
                      handleStatusChange(
                        opp.id,
                        e.target.value as OpportunityStatusValue
                      )
                    }
                    className="h-8 rounded-full border border-input bg-white px-3 text-xs font-semibold"
                  >
                    <option value="ACTIVE">{formatOpportunityStatus("ACTIVE")}</option>
                    <option value="EXPIRED">{formatOpportunityStatus("EXPIRED")}</option>
                    <option value="ARCHIVED">{formatOpportunityStatus("ARCHIVED")}</option>
                  </select>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(opp.id)}
                    aria-label="Supprimer l'opportunité"
                    className="p-2 rounded-full text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
