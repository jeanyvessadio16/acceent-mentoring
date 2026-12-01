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
  Loader2,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";

import {
  addMasterclassResourceAction,
  createMasterclassAction,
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
  createMasterclassResourceSchema,
  createMasterclassSchema,
  updateMasterclassSchema,
} from "@/lib/schemas/catalogs";
import { getFirstZodError } from "@/lib/schemas/common";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { readVisualFileAsDataUrl } from "@/lib/utils/visual-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

  const [titre, setTitre] = useState("");
  const [intervenant, setIntervenant] = useState("");
  const [categorie, setCategorie] = useState("");
  const [dateSession, setDateSession] = useState("");
  const [duree, setDuree] = useState("60");
  const [lienLive, setLienLive] = useState("");
  const [lienReplay, setLienReplay] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [maxParticipants, setMaxParticipants] = useState("");
  const [description, setDescription] = useState("");

  const [visualEditId, setVisualEditId] = useState<string | null>(null);
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editImageBase64, setEditImageBase64] = useState<string | null>(null);

  const [linksEditId, setLinksEditId] = useState<string | null>(null);
  const [editLienLive, setEditLienLive] = useState("");
  const [editLienReplay, setEditLienReplay] = useState("");
  const [resTitle, setResTitle] = useState("");
  const [resType, setResType] = useState<"DOCUMENT" | "LINK" | "VIDEO">("LINK");
  const [resUrl, setResUrl] = useState("");

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [registrationsMap, setRegistrationsMap] = useState<
    Record<string, MasterclassRegistrationApiItem[]>
  >({});

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSaveLinks(mcId: string) {
    setFeedback(null);
    const rawPayload: { lienLive?: string; lienReplay?: string } = {};
    if (editLienLive.trim()) rawPayload.lienLive = editLienLive.trim();
    if (editLienReplay.trim()) rawPayload.lienReplay = editLienReplay.trim();

    const parsed = updateMasterclassSchema.safeParse(rawPayload);
    if (!parsed.success) {
      setFeedback({
        type: "error",
        text: getFirstZodError(parsed.error),
      });
      return;
    }

    startTransition(async () => {
      const res = await updateMasterclassAction(mcId, parsed.data);
      if (!res.ok || !res.data) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible de mettre à jour les liens Live/Replay.",
        });
        return;
      }
      setMasterclasses((prev) =>
        prev.map((m) =>
          m.id === mcId
            ? {
                ...m,
                lienLive: res.data!.lienLive,
                lienReplay: res.data!.lienReplay,
              }
            : m
        )
      );
      setFeedback({
        type: "success",
        text: "Liens Live / Replay mis à jour.",
      });
      router.refresh();
    });
  }

  function handleAddResource(
    e: React.FormEvent<HTMLFormElement>,
    mcId: string
  ) {
    e.preventDefault();
    setFeedback(null);
    const parsed = createMasterclassResourceSchema.safeParse({
      titre: resTitle,
      type: resType,
      url: resUrl,
    });
    if (!parsed.success) {
      setFeedback({
        type: "error",
        text: getFirstZodError(parsed.error),
      });
      return;
    }

    startTransition(async () => {
      const res = await addMasterclassResourceAction(mcId, parsed.data);
      if (!res.ok || !res.data) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible d'ajouter la ressource pédagogique.",
        });
        return;
      }
      setMasterclasses((prev) =>
        prev.map((m) =>
          m.id === mcId
            ? { ...m, resources: [...(m.resources ?? []), res.data!] }
            : m
        )
      );
      setResTitle("");
      setResUrl("");
      setFeedback({ type: "success", text: "Ressource pédagogique ajoutée." });
      router.refresh();
    });
  }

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

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const parsedDate = dateSession ? new Date(dateSession) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      setFeedback({
        type: "error",
        text: "Veuillez sélectionner une date et une heure valides.",
      });
      return;
    }

    const parsed = createMasterclassSchema.safeParse({
      titre,
      intervenant,
      categorie,
      description,
      dateSession: parsedDate.toISOString(),
      duree: Number(duree),
      imageUrl: imageBase64 ? undefined : imageUrl,
      imageBase64: imageBase64 || undefined,
      lienLive,
      lienReplay,
      maxParticipants: maxParticipants ? Number(maxParticipants) : undefined,
    });

    if (!parsed.success) {
      setFeedback({
        type: "error",
        text: getFirstZodError(parsed.error),
      });
      return;
    }

    startTransition(async () => {
      const res = await createMasterclassAction(parsed.data);

      if (!res.ok || !res.data) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible de planifier cette masterclass.",
        });
        return;
      }

      setMasterclasses((prev) => [res.data!, ...prev]);
      setTitre("");
      setIntervenant("");
      setCategorie("");
      setDateSession("");
      setDuree("60");
      setLienLive("");
      setLienReplay("");
      setImageUrl("");
      setImageBase64(null);
      setMaxParticipants("");
      setDescription("");
      setShowCreateForm(false);
      setFeedback({ type: "success", text: "Masterclass planifiée !" });
      router.refresh();
    });
  }

  async function handleCreateVisualFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await readVisualFileAsDataUrl(file);
    if (!parsed.ok) {
      setFeedback({ type: "error", text: parsed.error });
      e.target.value = "";
      return;
    }
    setImageBase64(parsed.dataUrl);
  }

  async function handleEditVisualFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await readVisualFileAsDataUrl(file);
    if (!parsed.ok) {
      setFeedback({ type: "error", text: parsed.error });
      e.target.value = "";
      return;
    }
    setEditImageBase64(parsed.dataUrl);
  }

  function handleSaveVisual(mcId: string, clear = false) {
    setFeedback(null);
    startTransition(async () => {
      const payload = clear
        ? { imageUrl: null }
        : editImageBase64
          ? { imageBase64: editImageBase64 }
          : { imageUrl: editImageUrl.trim() || null };

      const res = await updateMasterclassAction(mcId, payload);
      if (!res.ok || !res.data) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible de mettre à jour le visuel.",
        });
        return;
      }
      setMasterclasses((prev) =>
        prev.map((m) => (m.id === mcId ? { ...m, imageUrl: res.data!.imageUrl } : m))
      );
      setVisualEditId(null);
      setEditImageUrl("");
      setEditImageBase64(null);
      setFeedback({ type: "success", text: "Visuel de la masterclass mis à jour." });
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
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-3xl border border-border p-6 shadow-xs space-y-4"
        >
          <h2 className="text-base font-bold text-foreground">
            Planifier une masterclass
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="mc-title">Titre *</Label>
              <Input
                id="mc-title"
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                required
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mc-speaker">Intervenant *</Label>
              <Input
                id="mc-speaker"
                value={intervenant}
                onChange={(e) => setIntervenant(e.target.value)}
                required
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mc-cat">Catégorie *</Label>
              <Input
                id="mc-cat"
                value={categorie}
                onChange={(e) => setCategorie(e.target.value)}
                placeholder="Ex : Finance, Leadership, AgriTech"
                required
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mc-date">Date &amp; heure *</Label>
              <Input
                id="mc-date"
                type="datetime-local"
                value={dateSession}
                onChange={(e) => setDateSession(e.target.value)}
                required
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mc-duration">Durée (minutes) *</Label>
              <Input
                id="mc-duration"
                type="number"
                min={15}
                value={duree}
                onChange={(e) => setDuree(e.target.value)}
                required
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mc-max">Participants max (optionnel)</Label>
              <Input
                id="mc-max"
                type="number"
                min={1}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mc-live">Lien Live</Label>
              <Input
                id="mc-live"
                type="url"
                value={lienLive}
                onChange={(e) => setLienLive(e.target.value)}
                placeholder="https://meet... (auto Google Meet si vide)"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mc-replay">Lien Replay</Label>
              <Input
                id="mc-replay"
                type="url"
                value={lienReplay}
                onChange={(e) => setLienReplay(e.target.value)}
                placeholder="https://youtube..."
                className="rounded-xl"
              />
            </div>

            <div className="md:col-span-2 space-y-2 rounded-2xl border border-border/80 bg-slate-50/60 p-4">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <ImagePlus className="h-3.5 w-3.5 text-primary" />
                Visuel / affiche de la session (optionnel — JPG, PNG ou WEBP, max 5 Mo)
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleCreateVisualFileChange}
                  className="rounded-xl bg-white text-xs"
                />
                <Input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    if (e.target.value.trim()) setImageBase64(null);
                  }}
                  placeholder="Ou coller un lien d'image https://..."
                  className="rounded-xl bg-white text-xs"
                />
              </div>
              {(imageBase64 || sanitizeExternalUrl(imageUrl)) && (
                <div className="flex items-center gap-3 pt-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageBase64 || sanitizeExternalUrl(imageUrl)!}
                    alt="Aperçu du visuel"
                    className="h-16 w-28 rounded-xl object-cover border border-border"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      setImageBase64(null);
                      setImageUrl("");
                    }}
                    className="rounded-full text-xs text-muted-foreground"
                  >
                    <X className="h-3.5 w-3.5 mr-1" />
                    Retirer l&apos;aperçu
                  </Button>
                </div>
              )}
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <Label htmlFor="mc-desc">Description *</Label>
              <textarea
                id="mc-desc"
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
              onClick={() => setShowCreateForm(false)}
              className="rounded-full"
            >
              Annuler
            </Button>
            <Button type="submit" disabled={isPending} className="rounded-full">
              {isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Enregistrer
            </Button>
          </div>
        </form>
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
                        if (visualEditId === mc.id) {
                          setVisualEditId(null);
                        } else {
                          setVisualEditId(mc.id);
                          setEditImageUrl(mc.imageUrl ?? "");
                          setEditImageBase64(null);
                        }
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
                        if (linksEditId === mc.id) {
                          setLinksEditId(null);
                        } else {
                          setLinksEditId(mc.id);
                          setEditLienLive(mc.lienLive ?? "");
                          setEditLienReplay(mc.lienReplay ?? "");
                          setResTitle("");
                          setResUrl("");
                        }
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
                      <option value="UPCOMING">UPCOMING</option>
                      <option value="LIVE">LIVE</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="CANCELLED">CANCELLED</option>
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
                  <div className="pt-3 border-t border-border/70 space-y-2.5">
                    <Label className="text-xs font-semibold">
                      Mettre à jour le visuel (JPG, PNG, WEBP max 5 Mo ou URL)
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleEditVisualFileChange}
                        className="h-9 rounded-xl text-xs"
                      />
                      <Input
                        type="url"
                        value={editImageUrl}
                        onChange={(e) => {
                          setEditImageUrl(e.target.value);
                          if (e.target.value.trim()) setEditImageBase64(null);
                        }}
                        placeholder="https://..."
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {safeImageUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          disabled={isPending}
                          onClick={() => handleSaveVisual(mc.id, true)}
                          className="rounded-full text-red-600 hover:text-red-700"
                        >
                          Supprimer le visuel
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="xs"
                        disabled={isPending}
                        onClick={() => handleSaveVisual(mc.id, false)}
                        className="rounded-full"
                      >
                        Enregistrer le visuel
                      </Button>
                    </div>
                  </div>
                )}

                {linksEditId === mc.id && (
                  <div className="pt-3 border-t border-border/70 space-y-4">
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">
                        Liens de diffusion Live &amp; Replay vidéo (F11)
                      </Label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Input
                          type="url"
                          value={editLienLive}
                          onChange={(e) => setEditLienLive(e.target.value)}
                          placeholder="Lien Live (https://meet.google.com/...)"
                          className="h-9 rounded-xl text-xs"
                        />
                        <Input
                          type="url"
                          value={editLienReplay}
                          onChange={(e) => setEditLienReplay(e.target.value)}
                          placeholder="Lien Replay (https://youtube.com/...)"
                          className="h-9 rounded-xl text-xs"
                        />
                      </div>
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          size="xs"
                          disabled={isPending}
                          onClick={() => handleSaveLinks(mc.id)}
                          className="rounded-full"
                        >
                          Enregistrer les liens Live / Replay
                        </Button>
                      </div>
                    </div>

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

                      <form
                        onSubmit={(e) => handleAddResource(e, mc.id)}
                        className="grid grid-cols-1 sm:grid-cols-7 gap-2 pt-1"
                      >
                        <Input
                          value={resTitle}
                          onChange={(e) => setResTitle(e.target.value)}
                          placeholder="Titre du support (slides, guide...)"
                          className="sm:col-span-2 h-9 rounded-xl text-xs"
                          required
                        />
                        <select
                          aria-label="Type de ressource"
                          value={resType}
                          onChange={(e) =>
                            setResType(
                              e.target.value as "DOCUMENT" | "LINK" | "VIDEO"
                            )
                          }
                          className="h-9 rounded-xl border border-input bg-white px-2 text-xs"
                        >
                          <option value="DOCUMENT">Document</option>
                          <option value="LINK">Lien</option>
                          <option value="VIDEO">Vidéo</option>
                        </select>
                        <Input
                          type="url"
                          value={resUrl}
                          onChange={(e) => setResUrl(e.target.value)}
                          placeholder="https://..."
                          className="sm:col-span-3 h-9 rounded-xl text-xs"
                          required
                        />
                        <Button
                          type="submit"
                          size="xs"
                          disabled={isPending}
                          className="h-9 rounded-xl"
                        >
                          <Plus className="h-3.5 w-3.5 mr-1" />
                          Ajouter
                        </Button>
                      </form>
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
