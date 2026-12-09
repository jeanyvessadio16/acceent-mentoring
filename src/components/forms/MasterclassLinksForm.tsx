"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { updateMasterclassAction } from "@/lib/actions/catalogs";
import { updateMasterclassSchema } from "@/lib/schemas/catalogs";
import { getFirstZodError } from "@/lib/schemas/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface MasterclassLinksFormProps {
  masterclassId: string;
  initialLienLive: string | null;
  initialLienReplay: string | null;
  onUpdated: (links: {
    lienLive: string | null;
    lienReplay: string | null;
  }) => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

export function MasterclassLinksForm({
  masterclassId,
  initialLienLive,
  initialLienReplay,
  onUpdated,
  onFeedback,
}: MasterclassLinksFormProps) {
  const router = useRouter();
  const [editLienLive, setEditLienLive] = useState(initialLienLive ?? "");
  const [editLienReplay, setEditLienReplay] = useState(initialLienReplay ?? "");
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

    const rawPayload: { lienLive?: string; lienReplay?: string } = {};
    if (editLienLive.trim()) rawPayload.lienLive = editLienLive.trim();
    if (editLienReplay.trim()) rawPayload.lienReplay = editLienReplay.trim();

    const parsed = updateMasterclassSchema.safeParse(rawPayload);
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await updateMasterclassAction(masterclassId, parsed.data);
      if (!res.ok || !res.data) {
        reportError(
          res.error ?? "Impossible de mettre à jour les liens Live/Replay."
        );
        return;
      }
      onUpdated({
        lienLive: res.data.lienLive ?? null,
        lienReplay: res.data.lienReplay ?? null,
      });
      onFeedback?.({
        type: "success",
        text: "Liens Live / Replay mis à jour.",
      });
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2">
      <Label className="text-xs font-semibold">
        Liens de diffusion en direct et rediffusion
      </Label>

      {localError && !onFeedback && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}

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
          type="submit"
          size="xs"
          disabled={isPending}
          className="rounded-full"
        >
          {isPending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
          Enregistrer les liens Live / Replay
        </Button>
      </div>
    </form>
  );
}
