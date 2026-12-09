"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  ImagePlus,
  Link2,
  Plus,
  Trash2,
  Users,
} from "lucide-react";

import {
  deleteMasterclassAction,
  deleteMasterclassResourceAction,
  listMasterclassRegistrationsAction,
  markMasterclassAttendanceAction,
  updateMasterclassAction,
  type MasterclassApiItem,
  type MasterclassRegistrationApiItem,
  type MasterclassStatusValue,
} from "@/lib/actions/catalogs";
import {
  CreateMasterclassForm,
} from "@/components/forms/CreateMasterclassForm";
import { formatMasterclassStatus } from "@/lib/utils/display-labels";
import { MasterclassLinksForm } from "@/components/forms/MasterclassLinksForm";
import { MasterclassResourceForm } from "@/components/forms/MasterclassResourceForm";
import { MasterclassVisualForm } from "@/components/forms/MasterclassVisualForm";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MasterclassesScheduleCalendar } from "./MasterclassesScheduleCalendar";

interface MasterclassManagerClientProps {
  initialMasterclasses: MasterclassApiItem[];
}

export function MasterclassManagerClient({
  initialMasterclasses,
}: MasterclassManagerClientProps) {
  const router = useRouter();
  const [masterclasses, setMasterclasses] =
    useState<MasterclassApiItem[]>(initialMasterclasses);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [visualEditId, setVisualEditId] = useState<string | null>(null);
  const [linksEditId, setLinksEditId] = useState<string | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [registrationsMap, setRegistrationsMap] = useState<
    Record<string, MasterclassRegistrationApiItem[]>
  >({});

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDeleteResource(mcId: string, resourceId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteMasterclassResourceAction(mcId, resourceId);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible de supprimer la ressource.",
        });
        return;
      }
      setMasterclasses((prev) =>
        prev.map((m) =>
          m.id === mcId
            ? {
                ...m,
                resources: (m.resources ?? []).filter(
                  (r) => r.id !== resourceId
                ),
              }
            : m
        )
      );
      router.refresh();
    });
  }

  function handleStatusChange(id: string, statut: MasterclassStatusValue) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateMasterclassAction(id, { statut });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible de modifier le statut.",
        });
        return;
      }
      setMasterclasses((prev) =>
        prev.map((m) => (m.id === id ? { ...m, statut } : m))
      );
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteMasterclassAction(id);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible de supprimer la masterclass.",
        });
        return;
      }
      setMasterclasses((prev) => prev.filter((m) => m.id !== id));
      setFeedback({ type: "success", text: "Masterclass supprimée." });
      router.refresh();
    });
  }

  function handleToggleRegistrations(id: string) {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    startTransition(async () => {
      const res = await listMasterclassRegistrationsAction(id);
      if (res.ok) {
        setRegistrationsMap((prev) => ({ ...prev, [id]: res.data }));
      }
    });
  }

  function handleToggleAttendance(
    masterclassId: string,
    userId: string,
    currentAttended: boolean
  ) {
    startTransition(async () => {
      const res = await markMasterclassAttendanceAction(
        masterclassId,
        userId,
        !currentAttended
      );
      if (!res.ok) return;
      setRegistrationsMap((prev) => ({
        ...prev,
        [masterclassId]: (prev[masterclassId] ?? []).map((reg) =>
          reg.userId === userId ? { ...reg, attended: !currentAttended } : reg
        ),
      }));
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
          {showCreateForm ? "Fermer le formulaire" : "Planifier une session"}
        </Button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-medium ${feedback.type === "success"
            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
            : "bg-red-50 border-red-200 text-red-700"
            }`}
        >
          {feedback.text}
        </div>
      )}

      {showCreateForm && (
        <CreateMasterclassForm
          onCreated={(item) => {
            setMasterclasses((prev) => [item, ...prev]);
            setShowCreateForm(false);
          }}
          onCancel={() => setShowCreateForm(false)}
          onFeedback={setFeedback}
        />
      )}

      {/* Calendrier interactif Schedule-X des masterclasses */}
      <section className="bg-card rounded-3xl border border-border p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-border/70 pb-3">
          <Calendar className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-base font-bold text-foreground">
              Calendrier des masterclasses
            </h2>
            <p className="text-xs text-muted-foreground">
              Vue par semaine, mois, jour ou liste.
            </p>
          </div>
        </div>

        <MasterclassesScheduleCalendar
          masterclasses={masterclasses}
          mode="manage"
        />
      </section>

      {masterclasses.length === 0 ? (
        <div className="bg-white rounded-3xl border border-border p-10 text-center space-y-2">
          <GraduationCap className="h-9 w-9 text-muted-foreground mx-auto" />
          <h2 className="text-base font-bold text-foreground">
            Aucune masterclass planifiée
          </h2>
          <p className="text-xs text-muted-foreground">
            Utilisez le bouton &quot;Planifier une session&quot; pour programmer
            une nouvelle masterclass.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {masterclasses.map((mc) => {
            const safeLive = sanitizeExternalUrl(mc.lienLive);
            const safeReplay = sanitizeExternalUrl(mc.lienReplay);
            const safeCalendarUrl = sanitizeExternalUrl(mc.googleEventHtmlLink);
            const safeImageUrl = sanitizeExternalUrl(mc.imageUrl);
            const regs = registrationsMap[mc.id];
            const isExpanded = expandedId === mc.id;

            return (
              <div
                key={mc.id}
                className="bg-white rounded-2xl border border-border p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    {safeImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={safeImageUrl}
                        alt={mc.titre}
                        className="w-20 h-14 rounded-xl object-cover border border-border shrink-0"
                      />
                    )}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-foreground">
                          {mc.titre}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary">
                          {mc.categorie}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-2">
                        <span>{mc.intervenant}</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(mc.dateSession).toLocaleString("fr-FR")} (
                          {mc.duree} min)
                        </span>
                        {mc._count?.registrations !== undefined && (
                          <span>
                            · {mc._count.registrations} inscrit
                            {mc._count.registrations > 1 ? "s" : ""}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setVisualEditId(visualEditId === mc.id ? null : mc.id);
                      }}
                      className="rounded-full"
                    >
                      <ImagePlus className="h-3.5 w-3.5 mr-1" />
                      Visuel
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setLinksEditId(linksEditId === mc.id ? null : mc.id);
                      }}
                      className="rounded-full"
                    >
                      <Link2 className="h-3.5 w-3.5 mr-1" />
                      Liens &amp; Ressources ({(mc.resources ?? []).length})
                    </Button>
                    {safeLive && (
                      <a
                        href={safeLive}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-primary/10 text-primary"
                      >
                        <span>Live</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {safeCalendarUrl && (
                      <a
                        href={safeCalendarUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
                      >
                        <Calendar className="h-3 w-3" />
                        <span>Agenda</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {safeReplay && (
                      <a
                        href={safeReplay}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-secondary/10 text-secondary"
                      >
                        <span>Replay</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => handleToggleRegistrations(mc.id)}
                      className="rounded-full"
                    >
                      <Users className="h-3.5 w-3.5 mr-1" />
                      Inscrits
                    </Button>
                    <select
                      aria-label="Statut masterclass"
                      value={mc.statut}
                      disabled={isPending}
                      onChange={(e) =>
                        handleStatusChange(
                          mc.id,
                          e.target.value as MasterclassStatusValue
                        )
                      }
                      className="h-8 rounded-full border border-input bg-white px-3 text-xs font-semibold"
                    >
                      <option value="UPCOMING">{formatMasterclassStatus("UPCOMING")}</option>
                      <option value="LIVE">{formatMasterclassStatus("LIVE")}</option>
                      <option value="COMPLETED">{formatMasterclassStatus("COMPLETED")}</option>
                      <option value="CANCELLED">{formatMasterclassStatus("CANCELLED")}</option>
                    </select>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(mc.id)}
                      aria-label="Supprimer la masterclass"
                      className="p-2 rounded-full text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {visualEditId === mc.id && (
                  <MasterclassVisualForm
                    masterclassId={mc.id}
                    initialImageUrl={mc.imageUrl ?? null}
                    onUpdated={(nextImageUrl) => {
                      setMasterclasses((prev) =>
                        prev.map((m) =>
                          m.id === mc.id ? { ...m, imageUrl: nextImageUrl } : m
                        )
                      );
                      setVisualEditId(null);
                    }}
                    onFeedback={setFeedback}
                  />
                )}

                {linksEditId === mc.id && (
                  <div className="pt-3 border-t border-border/70 space-y-4">
                    <MasterclassLinksForm
                      masterclassId={mc.id}
                      initialLienLive={mc.lienLive ?? null}
                      initialLienReplay={mc.lienReplay ?? null}
                      onUpdated={({ lienLive: nextLive, lienReplay: nextReplay }) => {
                        setMasterclasses((prev) =>
                          prev.map((m) =>
                            m.id === mc.id
                              ? { ...m, lienLive: nextLive, lienReplay: nextReplay }
                              : m
                          )
                        );
                      }}
                      onFeedback={setFeedback}
                    />

                    <div className="space-y-2 pt-2 border-t border-border/50">
                      <Label className="text-xs font-semibold">
                        Supports &amp; ressources pédagogiques (
                        {(mc.resources ?? []).length})
                      </Label>

                      {(mc.resources ?? []).length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          Aucune ressource attachée pour le moment.
                        </p>
                      ) : (
                        <ul className="space-y-1.5">
                          {(mc.resources ?? []).map((resItem) => {
                            const safeResUrl = sanitizeExternalUrl(resItem.url);
                            return (
                              <li
                                key={resItem.id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-1.5 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                                    {resItem.type}
                                  </span>
                                  {safeResUrl ? (
                                    <a
                                      href={safeResUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-medium text-primary hover:underline truncate inline-flex items-center gap-1"
                                    >
                                      <span>{resItem.titre}</span>
                                      <ExternalLink className="h-3 w-3 shrink-0" />
                                    </a>
                                  ) : (
                                    <span className="truncate">
                                      {resItem.titre}
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() =>
                                    handleDeleteResource(mc.id, resItem.id)
                                  }
                                  aria-label="Supprimer la ressource"
                                  className="text-muted-foreground hover:text-red-600 shrink-0"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      <MasterclassResourceForm
                        masterclassId={mc.id}
                        onAdded={(newRes) => {
                          setMasterclasses((prev) =>
                            prev.map((m) =>
                              m.id === mc.id
                                ? { ...m, resources: [...(m.resources ?? []), newRes] }
                                : m
                            )
                          );
                        }}
                        onFeedback={setFeedback}
                      />
                    </div>
                  </div>
                )}

                {isExpanded && (
                  <div className="pt-3 border-t border-border/70 space-y-2">
                    <h4 className="text-xs font-bold text-foreground">
                      Liste des participants inscrits
                    </h4>
                    {!regs ? (
                      <p className="text-xs text-muted-foreground">
                        Chargement...
                      </p>
                    ) : regs.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        Aucun inscrit pour le moment.
                      </p>
                    ) : (
                      <ul className="divide-y divide-border/60">
                        {regs.map((reg) => (
                          <li
                            key={reg.id}
                            className="py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <span>
                              {reg.user
                                ? `${reg.user.prenom} ${reg.user.nom} (${reg.user.email})`
                                : reg.userId}
                            </span>
                            <Button
                              type="button"
                              variant={reg.attended ? "default" : "outline"}
                              size="xs"
                              disabled={isPending}
                              onClick={() =>
                                handleToggleAttendance(
                                  mc.id,
                                  reg.userId,
                                  reg.attended
                                )
                              }
                              className="rounded-full"
                            >
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              {reg.attended ? "Présent" : "Marquer présent"}
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
