"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  updateAdminReportAction,
  type ReportStatusValue,
} from "@/lib/actions/catalogs";
import { updateAdminReportSchema } from "@/lib/schemas/catalogs";
import { getFirstZodError } from "@/lib/schemas/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface AdminReportDecisionFormProps {
  reportId: string;
  initialAdminNotes: string | null;
  onUpdated: (
    reportId: string,
    status: ReportStatusValue,
    adminNotes?: string
  ) => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

const DECISION_STATUSES: Array<{ value: ReportStatusValue; label: string }> = [
  { value: "REVIEWED", label: "Examiné" },
  { value: "RESOLVED", label: "Résolu" },
  { value: "DISMISSED", label: "Classé" },
];

export function AdminReportDecisionForm({
  reportId,
  initialAdminNotes,
  onUpdated,
  onFeedback,
}: AdminReportDecisionFormProps) {
  const router = useRouter();
  const [notes, setNotes] = useState(initialAdminNotes ?? "");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDecision(status: ReportStatusValue) {
    setLocalError(null);
    onFeedback?.(null);

    const parsed = updateAdminReportSchema.safeParse({
      status,
      adminNotes: notes,
    });
    if (!parsed.success) {
      const msg = getFirstZodError(parsed.error);
      setLocalError(msg);
      onFeedback?.({ type: "error", text: msg });
      return;
    }

    startTransition(async () => {
      const res = await updateAdminReportAction(reportId, parsed.data);
      if (!res.ok) {
        const msg = res.error ?? "Impossible de traiter le signalement.";
        setLocalError(msg);
        onFeedback?.({ type: "error", text: msg });
        return;
      }

      onUpdated(reportId, status, parsed.data.adminNotes);
      onFeedback?.({ type: "success", text: "Signalement mis à jour." });
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleDecision("RESOLVED");
      }}
      noValidate
      className="space-y-2 pt-2"
    >
      {localError && !onFeedback && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <Input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ajouter une note de suivi administratif..."
          aria-label="Note de suivi administratif"
          className="h-8 rounded-xl text-xs flex-1"
        />
        <div className="flex flex-wrap gap-1.5">
          {DECISION_STATUSES.map((next) => (
            <Button
              key={next.value}
              type="button"
              variant={next.value === "RESOLVED" ? "default" : "outline"}
              size="xs"
              disabled={isPending}
              onClick={() => handleDecision(next.value)}
              className="rounded-full"
            >
              {next.label}
            </Button>
          ))}
        </div>
      </div>
    </form>
  );
}
