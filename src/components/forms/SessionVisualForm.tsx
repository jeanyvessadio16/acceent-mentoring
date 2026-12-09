"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { updateSessionVisualAction } from "@/lib/actions/sessions";
import { getFirstZodError } from "@/lib/schemas/common";
import { sessionVisualSchema } from "@/lib/schemas/sessions";
import { readVisualFileAsDataUrl } from "@/lib/utils/visual-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface SessionVisualFormProps {
  sessionId: string;
  initialImageUrl: string | null;
  onUpdated: (imageUrl: string | null) => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

export function SessionVisualForm({
  sessionId,
  initialImageUrl,
  onUpdated,
  onFeedback,
}: SessionVisualFormProps) {
  const router = useRouter();
  const [visualUrlInput, setVisualUrlInput] = useState(initialImageUrl ?? "");
  const [visualBase64Input, setVisualBase64Input] = useState<string | null>(
    null
  );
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
    setVisualBase64Input(parsed.dataUrl);
  }

  function submitVisual(clear: boolean) {
    setLocalError(null);
    onFeedback?.(null);

    const rawPayload = clear
      ? { imageUrl: null }
      : visualBase64Input
        ? { imageBase64: visualBase64Input }
        : { imageUrl: visualUrlInput.trim() || null };

    const parsed = sessionVisualSchema.safeParse(rawPayload);
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await updateSessionVisualAction(sessionId, parsed.data);
      if (!res.ok || !res.data) {
        reportError(res.error ?? "Impossible de mettre à jour le visuel.");
        return;
      }

      setVisualUrlInput("");
      setVisualBase64Input(null);
      onUpdated(res.data.imageUrl ?? null);
      onFeedback?.({
        type: "success",
        text: clear
          ? "Visuel de la session retiré."
          : "Visuel de la session enregistré.",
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
      className="pt-3 border-t border-border/60 space-y-2"
    >
      <Label className="text-xs font-semibold">
        Visuel de la session (JPG, PNG, WEBP max 5 Mo ou URL)
      </Label>

      {localError && !onFeedback && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleVisualFileChange}
          className="h-8 rounded-xl text-xs"
        />
        <Input
          type="url"
          value={visualUrlInput}
          onChange={(e) => {
            setVisualUrlInput(e.target.value);
            if (e.target.value.trim()) setVisualBase64Input(null);
          }}
          placeholder="https://..."
          className="h-8 rounded-xl text-xs"
        />
      </div>

      <div className="flex justify-end gap-2">
        {initialImageUrl && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={isPending}
            onClick={() => submitVisual(true)}
            className="rounded-full text-red-600"
          >
            Retirer
          </Button>
        )}
        <Button
          type="submit"
          size="xs"
          disabled={isPending}
          className="rounded-full"
        >
          {isPending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
          Enregistrer
        </Button>
      </div>
    </form>
  );
}
