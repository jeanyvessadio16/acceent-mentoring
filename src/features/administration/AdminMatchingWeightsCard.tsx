"use client";

import { useState } from "react";
import { Sliders } from "lucide-react";
import {
  updateMatchingWeightsAction,
  type MatchingWeightsConfig,
} from "@/lib/actions/admin";
import { MatchingWeightsForm } from "@/components/forms/MatchingWeightsForm";

interface AdminMatchingWeightsCardProps {
  initialWeights: MatchingWeightsConfig;
}

export function AdminMatchingWeightsCard({
  initialWeights,
}: AdminMatchingWeightsCardProps) {
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  return (
    <section className="bg-white rounded-3xl border border-border p-6 shadow-xs space-y-5">
      <div className="space-y-1 border-b border-border/70 pb-4">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-secondary" />
          <h2 className="text-base font-bold text-foreground">
            Pondérations du moteur de matching
          </h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Ajustez le poids relatif de chaque critère utilisé pour classer les mentors recommandés aux bénéficiaires.
        </p>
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

      <MatchingWeightsForm
        initialWeights={initialWeights}
        variant="sliders"
        onSave={updateMatchingWeightsAction}
        onFeedback={setFeedback}
      />
    </section>
  );
}
