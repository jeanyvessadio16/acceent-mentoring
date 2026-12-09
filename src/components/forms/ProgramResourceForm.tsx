"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";

import { createProgramResourceAction } from "@/lib/actions/mentoring";
import { getFirstZodError } from "@/lib/schemas/common";
import { createResourceSchema } from "@/lib/schemas/mentoring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface ProgramResourceFormProps {
  programId: string;
  onSuccess: () => void;
  onError?: (message: string) => void;
}

export function ProgramResourceForm({
  programId,
  onSuccess,
  onError,
}: ProgramResourceFormProps) {
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceType, setResourceType] = useState<
    "DOCUMENT" | "LINK" | "VIDEO"
  >("LINK");
  const [resourceUrl, setResourceUrl] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reportError(message: string) {
    setLocalError(message);
    onError?.(message);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);

    const parsed = createResourceSchema.safeParse({
      titre: resourceTitle,
      type: resourceType,
      url: resourceUrl,
    });
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await createProgramResourceAction(programId, parsed.data);
      if (!res.ok) {
        reportError(res.error ?? "Impossible d'ajouter cette ressource.");
        return;
      }
      setResourceTitle("");
      setResourceUrl("");
      onSuccess();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="pt-3 border-t border-border/70 space-y-2"
    >
      {localError && !onError && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-4 space-y-1">
          <Label htmlFor="res-title" className="sr-only">
            Titre ressource
          </Label>
          <Input
            id="res-title"
            value={resourceTitle}
            onChange={(e) => setResourceTitle(e.target.value)}
            placeholder="Titre de la ressource"
            className="h-9 rounded-xl text-xs"
            required
          />
        </div>
        <div className="sm:col-span-2">
          <select
            value={resourceType}
            onChange={(e) =>
              setResourceType(
                e.target.value as "DOCUMENT" | "LINK" | "VIDEO"
              )
            }
            aria-label="Type de ressource"
            className="h-9 w-full rounded-xl border border-input bg-background px-2 text-xs"
          >
            <option value="LINK">Lien</option>
            <option value="DOCUMENT">Document</option>
            <option value="VIDEO">Vidéo</option>
          </select>
        </div>
        <div className="sm:col-span-4">
          <Input
            type="url"
            value={resourceUrl}
            onChange={(e) => setResourceUrl(e.target.value)}
            placeholder="https://..."
            className="h-9 rounded-xl text-xs"
            required
          />
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="sm:col-span-2 rounded-xl h-9 text-xs"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
          ) : (
            <Plus className="h-3.5 w-3.5 mr-1" />
          )}
          Partager
        </Button>
      </div>
    </form>
  );
}
