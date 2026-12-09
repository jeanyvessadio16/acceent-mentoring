"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";

import { completeSessionAction } from "@/lib/actions/sessions";
import { getFirstZodError } from "@/lib/schemas/common";
import { completeSessionSchema } from "@/lib/schemas/sessions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface CompleteSessionFormProps {
  sessionId: string;
  onCompleted: (notes?: string) => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

export function CompleteSessionForm({
  sessionId,
  onCompleted,
  onFeedback,
}: CompleteSessionFormProps) {
  const router = useRouter();
  const [notes, setNotes] = useState("");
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

    const parsed = completeSessionSchema.safeParse({ notes });
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await completeSessionAction(sessionId, parsed.data.notes);
      if (!res.ok) {
        reportError(res.error ?? "Impossible de clôturer cette session.");
        return;
      }

      onCompleted(parsed.data.notes);
      onFeedback?.({
        type: "success",
        text: "Session marquée comme terminée.",
      });
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="pt-2 border-t border-border/60 space-y-2"
    >
      {localError && !onFeedback && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Compte-rendu ou points clés pour clôturer la session..."
          aria-label="Compte-rendu de session"
          className="h-8 rounded-xl text-xs flex-1"
        />
        <Button
          type="submit"
          size="xs"
          disabled={isPending}
          className="rounded-full"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
          )}
          Marquer terminée
        </Button>
      </div>
    </form>
  );
}
