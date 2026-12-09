"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";

import {
  addMasterclassResourceAction,
  type MasterclassApiItem,
} from "@/lib/actions/catalogs";
import { createMasterclassResourceSchema } from "@/lib/schemas/catalogs";
import { getFirstZodError } from "@/lib/schemas/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface MasterclassResourceFormProps {
  masterclassId: string;
  onAdded: (
    resource: NonNullable<MasterclassApiItem["resources"]>[number]
  ) => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

export function MasterclassResourceForm({
  masterclassId,
  onAdded,
  onFeedback,
}: MasterclassResourceFormProps) {
  const router = useRouter();
  const [resTitle, setResTitle] = useState("");
  const [resType, setResType] = useState<"DOCUMENT" | "LINK" | "VIDEO">("LINK");
  const [resUrl, setResUrl] = useState("");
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

    const parsed = createMasterclassResourceSchema.safeParse({
      titre: resTitle,
      type: resType,
      url: resUrl,
    });
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await addMasterclassResourceAction(masterclassId, parsed.data);
      if (!res.ok || !res.data) {
        reportError(
          res.error ?? "Impossible d'ajouter la ressource pédagogique."
        );
        return;
      }
      setResTitle("");
      setResUrl("");
      onAdded(res.data);
      onFeedback?.({
        type: "success",
        text: "Ressource pédagogique ajoutée.",
      });
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2">
      {localError && !onFeedback && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-7 gap-2 pt-1">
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
            setResType(e.target.value as "DOCUMENT" | "LINK" | "VIDEO")
          }
          className="h-9 rounded-xl border border-input bg-background px-2 text-xs"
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
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
          ) : (
            <Plus className="h-3.5 w-3.5 mr-1" />
          )}
          Ajouter
        </Button>
      </div>
    </form>
  );
}
