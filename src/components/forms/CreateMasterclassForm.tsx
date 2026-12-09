"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, X } from "lucide-react";

import {
  createMasterclassAction,
  type MasterclassApiItem,
} from "@/lib/actions/catalogs";
import { createMasterclassSchema } from "@/lib/schemas/catalogs";
import { getFirstZodError } from "@/lib/schemas/common";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { readVisualFileAsDataUrl } from "@/lib/utils/visual-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface CreateMasterclassFormProps {
  onCreated: (item: MasterclassApiItem) => void;
  onCancel: () => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

export function CreateMasterclassForm({
  onCreated,
  onCancel,
  onFeedback,
}: CreateMasterclassFormProps) {
  const router = useRouter();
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
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reportError(message: string) {
    setLocalError(message);
    onFeedback?.({ type: "error", text: message });
  }

  async function handleVisualFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await readVisualFileAsDataUrl(file);
    if (!parsed.ok) {
      reportError(parsed.error);
      e.target.value = "";
      return;
    }
    setLocalError(null);
    setImageBase64(parsed.dataUrl);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);
    onFeedback?.(null);

    const parsedDate = dateSession ? new Date(dateSession) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      reportError("Veuillez sélectionner une date et une heure valides.");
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
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await createMasterclassAction(parsed.data);

      if (!res.ok || !res.data) {
        reportError(res.error ?? "Impossible de planifier cette masterclass.");
        return;
      }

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
      onCreated(res.data);
      onFeedback?.({ type: "success", text: "Masterclass planifiée !" });
      router.refresh();
    });
  }

  const previewUrl = imageBase64 || sanitizeExternalUrl(imageUrl);

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white rounded-3xl border border-border p-6 shadow-xs space-y-4"
    >
      <h2 className="text-base font-bold text-foreground">
        Planifier une masterclass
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
          <Label htmlFor="mc-title">
            Titre{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="mc-title"
            value={titre}
            onChange={(e) => setTitre(e.target.value)}
            required
            className="rounded-xl"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="mc-speaker">
            Intervenant{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="mc-speaker"
            value={intervenant}
            onChange={(e) => setIntervenant(e.target.value)}
            required
            className="rounded-xl"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="mc-cat">
            Catégorie{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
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
          <Label htmlFor="mc-date">
            Date &amp; heure{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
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
          <Label htmlFor="mc-duration">
            Durée (minutes){" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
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
              onChange={handleVisualFileChange}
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
          {previewUrl && (
            <div className="flex items-center gap-3 pt-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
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
          <Label htmlFor="mc-desc">
            Description{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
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
          onClick={onCancel}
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
  );
}
