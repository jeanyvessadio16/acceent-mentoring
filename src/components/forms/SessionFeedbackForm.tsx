"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare } from "lucide-react";

import { submitSessionFeedbackAction } from "@/lib/actions/sessions";
import { getFirstZodError } from "@/lib/schemas/common";
import { sessionFeedbackSchema } from "@/lib/schemas/sessions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface SessionFeedbackFormProps {
  sessionId: string;
  onSubmitted: (data: { rating?: number; feedback?: string }) => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

export function SessionFeedbackForm({
  sessionId,
  onSubmitted,
  onFeedback,
}: SessionFeedbackFormProps) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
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

    const parsed = sessionFeedbackSchema.safeParse({
      rating,
      feedback: comment,
    });
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await submitSessionFeedbackAction(sessionId, parsed.data);
      if (!res.ok) {
        reportError(res.error ?? "Impossible d'envoyer votre évaluation.");
        return;
      }

      onSubmitted(parsed.data);
      onFeedback?.({
        type: "success",
        text: "Merci ! Votre retour sur la session a été enregistré.",
      });
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2">
      {localError && !onFeedback && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
      <div className="flex flex-col sm:flex-row gap-2 items-end">
        <div className="space-y-1">
          <Label className="text-xs">Note (/5)</Label>
          <select
            aria-label="Note de la session"
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
          >
            <option value={5}>5 / 5</option>
            <option value={4}>4 / 5</option>
            <option value={3}>3 / 5</option>
            <option value={2}>2 / 5</option>
            <option value={1}>1 / 5</option>
          </select>
        </div>
        <div className="flex-1 w-full space-y-1">
          <Label className="text-xs">Votre commentaire</Label>
          <Input
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Partagez votre retour sur cette séance..."
            className="h-9 rounded-xl text-xs"
          />
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="rounded-full h-9 text-xs shrink-0"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
          ) : (
            <MessageSquare className="h-3.5 w-3.5 mr-1.5" />
          )}
          Envoyer mon avis
        </Button>
      </div>
    </form>
  );
}
