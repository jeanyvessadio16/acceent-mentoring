"use client";

import { useState } from "react";
import { CheckCircle2, ShieldAlert, Sliders } from "lucide-react";

import {
  updateMatchingWeightsAction,
  type MatchingWeightsApiData,
  type ReportApiItem,
} from "@/lib/actions/catalogs";
import { AdminReportDecisionForm } from "@/components/forms/AdminReportDecisionForm";
import { MatchingWeightsForm } from "@/components/forms/MatchingWeightsForm";
import { formatReportStatus } from "@/lib/utils/display-labels";

interface AdminModerationClientProps {
  initialReports: ReportApiItem[];
  initialWeights: MatchingWeightsApiData;
}

const REPORT_BADGES: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  REVIEWED: "bg-blue-50 text-blue-700 border-blue-200",
  RESOLVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DISMISSED: "bg-slate-100 text-slate-600 border-slate-200",
};

export function AdminModerationClient({
  initialReports,
  initialWeights,
}: AdminModerationClientProps) {
  const [reports, setReports] = useState<ReportApiItem[]>(initialReports);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filteredReports =
    statusFilter === "ALL"
      ? reports
      : reports.filter((r) => r.status === statusFilter);

  return (
    <div className="space-y-8">
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Section 1 : Modération des signalements */}
      <section className="bg-white rounded-3xl border border-border p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-600" />
            <div>
              <h2 className="text-base font-bold text-foreground">
                Signalements &amp; Modération ({reports.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Examinez les signalements soumis par les utilisateurs et
                consignez vos décisions.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "PENDING", "REVIEWED", "RESOLVED", "DISMISSED"] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    statusFilter === st
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-muted-foreground border-border"
                  }`}
                >
                  {st === "ALL" ? "Tous" : formatReportStatus(st)}
                </button>
              )
            )}
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">
            Aucun signalement dans cette catégorie.
          </p>
        ) : (
          <div className="space-y-4">
            {filteredReports.map((rep) => {
              const badgeClass =
                REPORT_BADGES[rep.status] ?? REPORT_BADGES.PENDING;
              return (
                <div
                  key={rep.id}
                  className="p-4 rounded-2xl border border-border/80 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-foreground">
                          Cible : {rep.targetType} ({rep.targetId})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeClass}`}
                        >
                          {formatReportStatus(rep.status)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Signalé par :{" "}
                        {rep.reporter
                          ? `${rep.reporter.prenom} ${rep.reporter.nom} (${rep.reporter.email})`
                          : rep.reporterId}
                        {rep.reportedUser
                          ? ` · Utilisateur concerné : ${rep.reportedUser.prenom} ${rep.reportedUser.nom}`
                          : ""}
                      </p>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(rep.createdAt).toLocaleString("fr-FR")}
                    </span>
                  </div>

                  <p className="p-3 rounded-xl bg-slate-50 text-xs text-foreground">
                    {rep.motif}
                  </p>

                  {rep.adminNotes && (
                    <p className="text-xs text-primary font-medium">
                      Note modération : {rep.adminNotes}
                    </p>
                  )}

                  <AdminReportDecisionForm
                    reportId={rep.id}
                    initialAdminNotes={rep.adminNotes}
                    onUpdated={(reportId, status, adminNotes) => {
                      setReports((prev) =>
                        prev.map((r) =>
                          r.id === reportId
                            ? {
                                ...r,
                                status,
                                adminNotes: adminNotes ?? r.adminNotes,
                              }
                            : r
                        )
                      );
                    }}
                    onFeedback={setFeedback}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2 : Pondérations du moteur de matching */}
      <section className="bg-white rounded-3xl border border-border p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2 border-b border-border/70 pb-4">
          <Sliders className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-base font-bold text-foreground">
              Pondérations de l&apos;algorithme de matching
            </h2>
            <p className="text-xs text-muted-foreground">
              Ajustez les coefficients utilisés lors des recommandations
              automatiques (somme totale requise = 1.00).
            </p>
          </div>
        </div>

        <MatchingWeightsForm
          initialWeights={initialWeights}
          variant="decimal"
          onSave={updateMatchingWeightsAction}
          onFeedback={setFeedback}
        />
      </section>
    </div>
  );
}
