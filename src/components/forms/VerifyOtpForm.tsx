"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

import {
  OTP_VERIFICATION_TYPES,
  verifyOtpSchema,
  type VerifyOtpFormData,
} from "@/lib/schemas/auth";
import { verifyOtpAction } from "@/lib/actions/auth";
import { ROUTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type OtpType = (typeof OTP_VERIFICATION_TYPES)[number];

function resolveInitialType(raw: string | null): OtpType {
  if (raw && (OTP_VERIFICATION_TYPES as readonly string[]).includes(raw)) {
    return raw as OtpType;
  }
  return "signup";
}

export function VerifyOtpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const initialType = resolveInitialType(searchParams.get("type"));

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<VerifyOtpFormData>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: {
      email: initialEmail,
      token: "",
      type: initialType,
    },
  });

  const onSubmit = async (data: VerifyOtpFormData) => {
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await verifyOtpAction(data);
      if (res.success) {
        setFeedback({
          type: "success",
          message:
            res.message ||
            "Compte vérifié avec succès. Redirection en cours...",
        });
        const destination =
          res.redirectUrl || res.dashboardUrl || ROUTES.AUTH.LOGIN;
        router.push(destination);
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: res.error || "Code OTP invalide ou expiré.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message:
          "Une erreur est survenue lors de la vérification. Veuillez réessayer.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {feedback && (
        <div
          role="alert"
          className={`p-3 rounded-lg text-sm flex items-start gap-2.5 ${
            feedback.type === "success"
              ? "bg-success/10 text-success border border-success/20"
              : "bg-destructive/10 text-destructive border border-destructive/20"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="verify-email" className="text-foreground">
          Adresse email <span className="text-destructive" aria-hidden>*</span>
        </Label>
        <Input
          id="verify-email"
          type="email"
          autoComplete="email"
          placeholder="Votre adresse email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "verify-email-error" : undefined}
          disabled={isSubmitting}
          className="h-10 rounded-full"
          {...register("email")}
        />
        {errors.email && (
          <p id="verify-email-error" className="text-xs text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="verify-token" className="text-foreground">
          Code à 6 chiffres{" "}
          <span className="text-destructive" aria-hidden>*</span>
        </Label>
        <Input
          id="verify-token"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          aria-invalid={!!errors.token}
          aria-describedby={errors.token ? "verify-token-error" : undefined}
          disabled={isSubmitting}
          className="h-10 rounded-full tracking-widest"
          {...register("token")}
        />
        {errors.token && (
          <p id="verify-token-error" className="text-xs text-destructive">
            {errors.token.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="verify-type" className="text-foreground">
          Type de vérification{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <select
          id="verify-type"
          disabled={isSubmitting}
          className="h-10 w-full rounded-full border border-input bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          {...register("type")}
        >
          <option value="signup">Confirmation d&apos;inscription</option>
          <option value="email">Vérification d&apos;email</option>
          <option value="recovery">Récupération de compte</option>
          <option value="magiclink">Lien magique</option>
          <option value="email_change">Changement d&apos;email</option>
          <option value="invite">Invitation</option>
        </select>
        {errors.type && (
          <p className="text-xs text-destructive">{errors.type.message}</p>
        )}
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full h-10 bg-primary hover:bg-primary/90 text-white font-semibold py-2.5 mt-2 rounded-full"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            Vérification en cours...
          </>
        ) : (
          "Vérifier mon compte"
        )}
      </Button>
    </form>
  );
}
