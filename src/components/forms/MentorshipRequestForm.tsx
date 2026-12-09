"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Send } from "lucide-react";

import { createMentorshipRequestAction } from "@/lib/actions/mentoring";
import { getFirstZodError, getZodFieldErrors } from "@/lib/schemas/common";
import { createMentorshipRequestSchema } from "@/lib/schemas/mentoring";
import { ROUTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface MentorshipRequestFormProps {
  mentorId: string;
  mentorName: string;
  onSuccess?: () => void;
  redirectOnSuccess?: boolean;
}

export function MentorshipRequestForm({
  mentorId,
  mentorName,
  onSuccess,
  redirectOnSuccess = true,
}: MentorshipRequestFormProps) {
  const router = useRouter();
  const [objectif, setObjectif] = useState("");
  const [problematique, setProblematique] = useState("");
  const [duree, setDuree] = useState("3 mois");
  const [frequence, setFrequence] = useState("2 sessions / mois");
  const [format, setFormat] = useState("INDIVIDUEL");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setFieldErrors({});

    const parsed = createMentorshipRequestSchema.safeParse({
      mentorId,
      objectif,
      problematique,
      duree,
      frequence,
      format,
      message,
    });

    if (!parsed.success) {
      setFieldErrors(getZodFieldErrors(parsed.error));
      setErrorMessage(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const result = await createMentorshipRequestAction(parsed.data);

      if (!result.ok) {
        setErrorMessage(
          result.error ?? "Impossible d'envoyer votre demande de mentoring."
        );
        return;
      }

      setSuccessMessage(
        `Votre demande de mentoring a bien été envoyée à ${mentorName}.`
      );
      if (onSuccess) {
        onSuccess();
      }
      if (redirectOnSuccess) {
        router.push(ROUTES.BENEFICIARY.PARCOURS);
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="req-objectif">
          Objectif principal{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <Input
          id="req-objectif"
          value={objectif}
          onChange={(e) => {
            clearFieldError("objectif");
            setObjectif(e.target.value);
          }}
          aria-invalid={Boolean(fieldErrors.objectif)}
          placeholder="Ex : Structurer le modèle économique et lancer la phase pilote"
          required
          className={`rounded-xl bg-background ${
            fieldErrors.objectif ? "border-destructive" : ""
          }`}
        />
        {fieldErrors.objectif && (
          <p className="text-xs text-destructive">{fieldErrors.objectif}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="req-problematique">
          Problématique / Contexte{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <textarea
          id="req-problematique"
          value={problematique}
          onChange={(e) => {
            clearFieldError("problematique");
            setProblematique(e.target.value);
          }}
          aria-invalid={Boolean(fieldErrors.problematique)}
          rows={3}
          required
          placeholder="Décrivez votre stade d'avancement et les défis à résoudre avec le mentor..."
          className={`w-full rounded-xl border bg-background text-foreground px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 ${
            fieldErrors.problematique ? "border-destructive" : "border-input"
          }`}
        />
        {fieldErrors.problematique && (
          <p className="text-xs text-destructive">
            {fieldErrors.problematique}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="req-duree">
            Durée souhaitée{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="req-duree"
            value={duree}
            onChange={(e) => {
              clearFieldError("duree");
              setDuree(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.duree)}
            className={`h-9 w-full rounded-xl border bg-background text-foreground px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 ${
              fieldErrors.duree ? "border-destructive" : "border-input"
            }`}
          >
            <option value="1 mois">1 mois</option>
            <option value="3 mois">3 mois</option>
            <option value="6 mois">6 mois</option>
            <option value="12 mois">12 mois</option>
          </select>
          {fieldErrors.duree && (
            <p className="text-xs text-destructive">{fieldErrors.duree}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="req-frequence">
            Fréquence{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="req-frequence"
            value={frequence}
            onChange={(e) => {
              clearFieldError("frequence");
              setFrequence(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.frequence)}
            className={`h-9 w-full rounded-xl border bg-background text-foreground px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 ${
              fieldErrors.frequence ? "border-destructive" : "border-input"
            }`}
          >
            <option value="1 session / semaine">1 session / semaine</option>
            <option value="2 sessions / mois">2 sessions / mois</option>
            <option value="1 session / mois">1 session / mois</option>
          </select>
          {fieldErrors.frequence && (
            <p className="text-xs text-destructive">{fieldErrors.frequence}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="req-format">
            Format{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="req-format"
            value={format}
            onChange={(e) => {
              clearFieldError("format");
              setFormat(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.format)}
            className={`h-9 w-full rounded-xl border bg-background text-foreground px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 ${
              fieldErrors.format ? "border-destructive" : "border-input"
            }`}
          >
            <option value="INDIVIDUEL">Individuel</option>
            <option value="COLLECTIF">Collectif</option>
            <option value="HYBRIDE">Hybride</option>
          </select>
          {fieldErrors.format && (
            <p className="text-xs text-destructive">{fieldErrors.format}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="req-message">
          Message de motivation au mentor{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <textarea
          id="req-message"
          value={message}
          onChange={(e) => {
            clearFieldError("message");
            setMessage(e.target.value);
          }}
          aria-invalid={Boolean(fieldErrors.message)}
          rows={3}
          required
          placeholder="Expliquez pourquoi vous souhaitez être accompagné par ce mentor..."
          className={`w-full rounded-xl border bg-background text-foreground px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 ${
            fieldErrors.message ? "border-destructive" : "border-input"
          }`}
        />
        {fieldErrors.message && (
          <p className="text-xs text-destructive">{fieldErrors.message}</p>
        )}
      </div>

      {errorMessage && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="rounded-full px-6">
          {isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Send className="h-4 w-4 mr-2" />
          )}
          Envoyer la demande de mentoring
        </Button>
      </div>
    </form>
  );
}
