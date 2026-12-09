"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";

import { changePasswordAction } from "@/lib/actions/auth";
import { changePasswordSchema } from "@/lib/schemas/auth";
import { getFirstZodError } from "@/lib/schemas/common";
import { Button } from "@/components/ui/button";

export function ChangePasswordForm() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handlePasswordSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordFeedback(null);

    const parsed = changePasswordSchema.safeParse({
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setPasswordFeedback({
        type: "error",
        message: getFirstZodError(
          parsed.error,
          "Veuillez vérifier le format du mot de passe saisi."
        ),
      });
      return;
    }

    setIsUpdatingPassword(true);

    try {
      const result = await changePasswordAction(parsed.data);

      if (result.success) {
        setNewPassword("");
        setConfirmPassword("");
        setPasswordFeedback({
          type: "success",
          message:
            result.message || "Votre mot de passe a été mis à jour avec succès.",
        });
      } else {
        setPasswordFeedback({
          type: "error",
          message:
            result.error || "Impossible de mettre à jour votre mot de passe.",
        });
      }
    } catch {
      setPasswordFeedback({
        type: "error",
        message:
          "Une erreur réseau est survenue lors du changement de mot de passe.",
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-4">
      {passwordFeedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs flex items-center gap-2 border ${
            passwordFeedback.type === "success"
              ? "bg-emerald-50 text-emerald-900 border-emerald-200"
              : "bg-red-50 text-red-900 border-red-200"
          }`}
        >
          {passwordFeedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
          )}
          <span className="font-semibold">{passwordFeedback.message}</span>
        </div>
      )}

      <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label
              htmlFor="settings-new-password"
              className="font-semibold text-foreground block mb-1.5"
            >
              Nouveau mot de passe{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative">
              <input
                id="settings-new-password"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                required
                placeholder="8 caractères minimum"
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={
                  showNewPassword
                    ? "Masquer le nouveau mot de passe"
                    : "Afficher le nouveau mot de passe"
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="settings-confirm-password"
              className="font-semibold text-foreground block mb-1.5"
            >
              Confirmer le mot de passe{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative">
              <input
                id="settings-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
                placeholder="Répétez le nouveau mot de passe"
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? "Masquer la confirmation"
                    : "Afficher la confirmation"
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-muted-foreground">
            Exigences : au moins 8 caractères, 1 majuscule, 1 minuscule, 1 chiffre
            et 1 caractère spécial.
          </p>
          <Button
            type="submit"
            disabled={isUpdatingPassword}
            className="rounded-xl text-xs font-semibold h-10 px-5 shrink-0"
          >
            {isUpdatingPassword ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Mise à jour...
              </>
            ) : (
              "Mettre à jour le mot de passe"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
