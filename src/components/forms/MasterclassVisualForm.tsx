"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { updateMasterclassAction } from "@/lib/actions/catalogs";
import { updateMasterclassSchema } from "@/lib/schemas/catalogs";
import { getFirstZodError } from "@/lib/schemas/common";
import { readVisualFileAsDataUrl } from "@/lib/utils/visual-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface MasterclassVisualFormProps {
  masterclassId: string;
  initialImageUrl: string | null;
  onUpdated: (imageUrl: string | null) => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

export function MasterclassVisualForm({
  masterclassId,
  initialImageUrl,
  onUpdated,
  onFeedback,
}: MasterclassVisualFormProps) {
  const router = useRouter();
  const [editImageUrl, setEditImageUrl] = useState(initialImageUrl ?? "");
  const [editImageBase64, setEditImageBase64] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reportError(message: string) {
    setLocalError(message);
    onFeedback?.({ type: "error", text: message });
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await readVisualFileAsDataUrl(file);
    if (!parsed.ok) {
      reportError(parsed.error);
      e.target.value = "";
      return;
    }
    setLocalError(null);
    setEditImageBase64(parsed.dataUrl);
  }

  function submitVisual(clear: boolean) {
    setLocalError(null);
    onFeedback?.(null);

    const rawPayload = clear
      ? { imageUrl: null }
      : editImageBase64
        ? { imageBase64: editImageBase64 }
        : { imageUrl: editImageUrl.trim() || null };

    const parsed = updateMasterclassSchema.safeParse(rawPayload);
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await updateMasterclassAction(masterclassId, parsed.data);
      if (!res.ok || !res.data) {
        reportError(res.error ?? "Impossible de mettre à jour le visuel.");
        return;
      }
      setEditImageUrl("");
      setEditImageBase64(null);
      onUpdated(res.data.imageUrl ?? null);
      onFeedback?.({
        type: "success",
        text: "Visuel de la masterclass mis à jour.",
      });
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitVisual(false);
      }}
      noValidate
      className="pt-3 border-t border-border/70 space-y-2.5"
    >
      <Label className="text-xs font-semibold">
        Mettre à jour le visuel (JPG, PNG, WEBP max 5 Mo ou URL)
      </Label>

      {localError && !onFeedback && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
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
        {initialImageUrl && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={isPending}
            onClick={() => submitVisual(true)}
            className="rounded-full text-red-600 hover:text-red-700"
          >
            Supprimer le visuel
          </Button>
        )}
        <Button
          type="submit"
          size="xs"
          disabled={isPending}
          className="rounded-full"
        >
          {isPending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
          Enregistrer le visuel
        </Button>
      </div>
    </form>
  );
}
