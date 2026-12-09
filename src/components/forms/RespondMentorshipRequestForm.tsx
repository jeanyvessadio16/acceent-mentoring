"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, HelpCircle, Loader2, XCircle } from "lucide-react";

import { respondMentorshipRequestAction } from "@/lib/actions/mentoring";
import { getFirstZodError } from "@/lib/schemas/common";
import { respondMentorshipRequestSchema } from "@/lib/schemas/mentoring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface RespondMentorshipRequestFormProps {
  requestId: string;
  requestObjectif: string;
  onResponded: (
    requestId: string,
    action: "ACCEPT" | "REJECT" | "CLARIFY",
    responseMessage?: string
  ) => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

export function RespondMentorshipRequestForm({
  requestId,
  requestObjectif,
  onResponded,
  onFeedback,
}: RespondMentorshipRequestFormProps) {
  const router = useRouter();
  const [programTitle, setProgramTitle] = useState("");
  const [responseMessage, setResponseMessage] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAction(action: "ACCEPT" | "REJECT" | "CLARIFY") {
    setLocalError(null);
    onFeedback?.(null);

    const parsed = respondMentorshipRequestSchema.safeParse({
      action,
      responseMessage,
      programTitle,
    });
    if (!parsed.success) {
      const msg = getFirstZodError(parsed.error);
      setLocalError(msg);
      onFeedback?.({ type: "error", text: msg });
      return;
    }

    startTransition(async () => {
      const result = await respondMentorshipRequestAction(requestId, parsed.data);
      if (!result.ok) {
        const msg =
          result.error ?? "Impossible de traiter cette demande de mentoring.";
        setLocalError(msg);
        onFeedback?.({ type: "error", text: msg });
        return;
      }

      onResponded(requestId, action, parsed.data.responseMessage);
      onFeedback?.({
        type: "success",
        text:
          action === "ACCEPT"
            ? "Demande acceptée ! Le parcours d'accompagnement a été créé."
            : action === "REJECT"
              ? "Demande refusée et notification envoyée au bénéficiaire."
              : "Demande de précisions transmise au bénéficiaire.",
      });
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleAction("ACCEPT");
      }}
      noValidate
      className="pt-2 border-t border-border/70 space-y-3"
    >
      {localError && !onFeedback && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor={`title-${requestId}`} className="text-xs font-semibold">
            Titre du parcours (si acceptée)
          </Label>
          <Input
            id={`title-${requestId}`}
            value={programTitle}
            onChange={(e) => setProgramTitle(e.target.value)}
            placeholder={`Parcours : ${requestObjectif}`}
            className="h-9 rounded-xl text-xs"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`resp-${requestId}`} className="text-xs font-semibold">
            Message / précision au bénéficiaire
          </Label>
          <Input
            id={`resp-${requestId}`}
            value={responseMessage}
            onChange={(e) => setResponseMessage(e.target.value)}
            placeholder="Ex : Ravi de vous accompagner, réservons un premier créneau..."
            className="h-9 rounded-xl text-xs"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => handleAction("CLARIFY")}
          className="rounded-full text-xs"
        >
          <HelpCircle className="h-3.5 w-3.5 mr-1.5" />
          Demander des précisions
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={isPending}
          onClick={() => handleAction("REJECT")}
          className="rounded-full text-xs"
        >
          <XCircle className="h-3.5 w-3.5 mr-1.5" />
          Refuser
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="rounded-full text-xs"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
          )}
          Accepter et ouvrir le parcours
        </Button>
      </div>
    </form>
  );
}
