"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  UserCheck,
} from "lucide-react";
import { signOutAction } from "@/lib/actions/auth";
import {
  updateAccountPrivacyAction,
  type UserFullProfile,
} from "@/lib/actions/profile";
import { ChangePasswordForm } from "@/components/forms/ChangePasswordForm";
import { DeleteAccountConfirmForm } from "@/components/forms/DeleteAccountConfirmForm";
import {
  DEFAULT_PUBLIC_PROFILE_FIELDS,
  PUBLIC_PROFILE_FIELDS_CATALOG,
  type PublicProfileField,
} from "@/lib/schemas/profile";
import { ROUTES } from "@/lib/constants";
import {
  readStoredThemePreference,
  setThemePreference,
  subscribeTheme,
  type ThemePreference,
} from "@/lib/theme";
import { Button } from "@/components/ui/button";

interface UserSettingsPanelProps {
  profile: UserFullProfile;
  isPublic: boolean;
  publicFields?: PublicProfileField[];
  onPrivacyChange: (nextIsPublic: boolean) => void;
  onPublicFieldsChange?: (nextFields: PublicProfileField[]) => void;
  isMentorOrExpert: boolean;
  mentorAvailable: boolean;
  isTogglingAvailability: boolean;
  onToggleMentorAvailability: () => Promise<void> | void;
}

function getServerThemePreference(): ThemePreference {
  return "light";
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrateur",
  BENEFICIAIRE: "Bénéficiaire",
  MENTOR: "Mentor",
  EXPERT: "Expert",
  PARTENAIRE: "Partenaire",
};

const ACCOUNT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Actif",
  PENDING: "En attente de validation",
  SUSPENDED: "Suspendu",
  REJECTED: "Refusé",
};

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof Sun;
}> = [
  {
    value: "light",
    label: "Clair",
    description: "Interface lumineuse par défaut",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Sombre",
    description: "Confort visuel en faible luminosité",
    icon: Moon,
  },
  {
    value: "system",
    label: "Système",
    description: "Suit les préférences de votre appareil",
    icon: Monitor,
  },
];

export function UserSettingsPanel({
  profile,
  isPublic,
  publicFields: controlledPublicFields,
  onPrivacyChange,
  onPublicFieldsChange,
  isMentorOrExpert,
  mentorAvailable,
  isTogglingAvailability,
  onToggleMentorAvailability,
}: UserSettingsPanelProps) {
  const router = useRouter();
  const themePreference = useSyncExternalStore(
    subscribeTheme,
    readStoredThemePreference,
    getServerThemePreference
  );

  // Confidentialité
  const [selectedPublicFields, setSelectedPublicFields] = useState<
    PublicProfileField[]
  >(
    controlledPublicFields ??
      profile.publicFields ?? [...DEFAULT_PUBLIC_PROFILE_FIELDS]
  );
  const [hasUnsavedFields, setHasUnsavedFields] = useState(false);
  const [isUpdatingPrivacy, setIsUpdatingPrivacy] = useState(false);
  const [isSavingPublicFields, setIsSavingPublicFields] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Session
  const [isSigningOut, setIsSigningOut] = useState(false);

  // RGPD Suppression
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const formattedCreatedAt = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Non renseignée";

  const handleTogglePrivacy = async () => {
    const nextValue = !isPublic;
    setPrivacyFeedback(null);
    setIsUpdatingPrivacy(true);

    try {
      const result = await updateAccountPrivacyAction(nextValue);
      if (result.success) {
        onPrivacyChange(result.isPublic ?? nextValue);
        setPrivacyFeedback({
          type: "success",
          message: result.message,
        });
        router.refresh();
      } else {
        setPrivacyFeedback({
          type: "error",
          message: result.message,
        });
      }
    } catch {
      setPrivacyFeedback({
        type: "error",
        message: "Erreur lors de la mise à jour de votre confidentialité.",
      });
    } finally {
      setIsUpdatingPrivacy(false);
    }
  };

  const handleTogglePublicField = (field: PublicProfileField) => {
    setPrivacyFeedback(null);
    setHasUnsavedFields(true);
    setSelectedPublicFields((prev) =>
      prev.includes(field)
        ? prev.filter((item) => item !== field)
        : PUBLIC_PROFILE_FIELDS_CATALOG.map((c) => c.field).filter(
            (f) => f === field || prev.includes(f)
          )
    );
  };

  const handleResetDefaultPublicFields = () => {
    setPrivacyFeedback(null);
    setHasUnsavedFields(true);
    setSelectedPublicFields([...DEFAULT_PUBLIC_PROFILE_FIELDS]);
  };

  const handleSelectAllPublicFields = () => {
    setPrivacyFeedback(null);
    setHasUnsavedFields(true);
    setSelectedPublicFields(
      PUBLIC_PROFILE_FIELDS_CATALOG.map((item) => item.field)
    );
  };

  const handleSavePublicFields = async () => {
    setPrivacyFeedback(null);
    setIsSavingPublicFields(true);

    try {
      const result = await updateAccountPrivacyAction({
        publicFields: selectedPublicFields,
      });
      if (result.success) {
        const nextFields = result.publicFields ?? selectedPublicFields;
        setSelectedPublicFields(nextFields);
        onPublicFieldsChange?.(nextFields);
        setHasUnsavedFields(false);
        setPrivacyFeedback({
          type: "success",
          message: result.message,
        });
        router.refresh();
      } else {
        setPrivacyFeedback({
          type: "error",
          message: result.message,
        });
      }
    } catch {
      setPrivacyFeedback({
        type: "error",
        message: "Erreur lors de l'enregistrement de vos préférences publiques.",
      });
    } finally {
      setIsSavingPublicFields(false);
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOutAction();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in-50">
      {/* 1. APPARENCE & THÈME */}
      <section className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-bold text-foreground">
            Apparence &amp; Thème
          </h3>
          <p className="text-xs text-muted-foreground">
            Choisissez le thème d&apos;affichage appliqué à vos tableaux de bord.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = themePreference === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setThemePreference(option.value)}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                  isSelected
                    ? "border-primary bg-primary/10 text-foreground shadow-xs"
                    : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    isSelected
                      ? "bg-primary text-white"
                      : "bg-card text-muted-foreground border border-border"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-foreground block">
                    {option.label}
                  </span>
                  <span className="text-[11px] text-muted-foreground block mt-0.5">
                    {option.description}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. SÉCURITÉ & MOT DE PASSE */}
      <section className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              Sécurité &amp; Mot de passe
            </h3>
            <p className="text-xs text-muted-foreground">
              Modifiez votre mot de passe à tout moment tout en conservant votre session active.
            </p>
          </div>
        </div>

        <ChangePasswordForm />
      </section>

      {/* 3. CONFIDENTIALITÉ & VISIBILITÉ */}
      <section className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-bold text-foreground">
            Confidentialité &amp; Visibilité
          </h3>
          <p className="text-xs text-muted-foreground">
            Contrôlez la visibilité de votre profil dans la communauté ACCEENT.
          </p>
        </div>

        {privacyFeedback && (
          <div
            className={`p-3 rounded-2xl text-xs flex items-center gap-2 border ${
              privacyFeedback.type === "success"
                ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                : "bg-red-50 text-red-900 border-red-200"
            }`}
          >
            {privacyFeedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            )}
            <span className="font-semibold">{privacyFeedback.message}</span>
          </div>
        )}

        <div className="p-4 rounded-2xl bg-muted/50 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-foreground block">
              Profil visible dans la communauté
            </span>
            <span className="text-[11px] text-muted-foreground block mt-0.5">
              {isPublic
                ? "Votre profil public est consultable uniquement avec les informations cochées ci-dessous."
                : "Votre profil est entièrement masqué des consultations publiques."}
            </span>
            {isPublic && (
              <Link
                href={ROUTES.PUBLIC_USER_PROFILE(profile.id)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline mt-1"
              >
                <span>Aperçu de mon profil public</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>
          <Button
            type="button"
            variant={isPublic ? "default" : "outline"}
            size="sm"
            role="switch"
            aria-checked={isPublic}
            disabled={isUpdatingPrivacy}
            onClick={() => void handleTogglePrivacy()}
            className="rounded-xl text-xs font-semibold h-9 px-4 shrink-0"
          >
            {isUpdatingPrivacy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
            ) : null}
            <span>{isPublic ? "Public" : "Privé"}</span>
          </Button>
        </div>

        {isPublic && (
          <div className="p-4 sm:p-5 rounded-2xl bg-muted/30 border border-border space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-foreground">
                  Informations affichées sur mon profil public ({selectedPublicFields.length}/
                  {PUBLIC_PROFILE_FIELDS_CATALOG.length})
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Cochez uniquement les éléments que vous souhaitez partager.
                </p>
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={handleSelectAllPublicFields}
                  className="font-semibold text-secondary hover:underline"
                >
                  Tout cocher
                </button>
                <span className="text-muted-foreground">·</span>
                <button
                  type="button"
                  onClick={handleResetDefaultPublicFields}
                  className="font-semibold text-muted-foreground hover:text-foreground hover:underline"
                >
                  Par défaut
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PUBLIC_PROFILE_FIELDS_CATALOG.map((item) => {
                const checked = selectedPublicFields.includes(item.field);
                return (
                  <button
                    key={item.field}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => handleTogglePublicField(item.field)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                      checked
                        ? "border-secondary/50 bg-secondary/5 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                        checked
                          ? "bg-secondary border-secondary text-white"
                          : "border-border bg-background"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0">
                      <span className="text-xs font-semibold text-foreground block">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground block leading-snug">
                        {item.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-secondary shrink-0" />
                <span>
                  E-mail, téléphone et données personnelles sensibles restent toujours privés.
                </span>
              </p>

              <Button
                type="button"
                size="sm"
                disabled={isSavingPublicFields || !hasUnsavedFields}
                onClick={() => void handleSavePublicFields()}
                className="rounded-xl text-xs font-semibold h-9 px-4 shrink-0"
              >
                {isSavingPublicFields && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                )}
                <span>Enregistrer mes choix</span>
              </Button>
            </div>
          </div>
        )}

        {isMentorOrExpert && (
          <div className="p-4 rounded-2xl bg-muted/50 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Award className="h-4 w-4 text-secondary mt-0.5 shrink-0" />
              <div>
                <span className="text-xs font-semibold text-foreground block">
                  Disponibilité mentorat
                </span>
                <span className="text-[11px] text-muted-foreground block mt-0.5">
                  {mentorAvailable
                    ? "Vous êtes visible dans le catalogue pour recevoir de nouvelles demandes."
                    : "Votre disponibilité est suspendue temporairement."}
                </span>
              </div>
            </div>
            <Button
              type="button"
              variant={mentorAvailable ? "outline" : "default"}
              size="sm"
              disabled={isTogglingAvailability}
              onClick={() => void onToggleMentorAvailability()}
              className="rounded-xl text-xs font-semibold h-9 px-4 shrink-0"
            >
              {isTogglingAvailability ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              ) : null}
              <span>
                {mentorAvailable
                  ? "Suspendre ma disponibilité"
                  : "Réactiver ma disponibilité"}
              </span>
            </Button>
          </div>
        )}
      </section>

      {/* 4. INFORMATIONS DU COMPTE & SESSION */}
      <section className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-secondary/10 text-secondary shrink-0">
            <UserCheck className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              Informations du compte &amp; Session
            </h3>
            <p className="text-xs text-muted-foreground">
              Détails généraux associés à votre identifiant ACCEENT.
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-2xl bg-muted/40 border border-border">
            <dt className="text-[11px] text-muted-foreground">Adresse e-mail</dt>
            <dd className="font-semibold text-foreground mt-0.5 truncate">
              {profile.email}
            </dd>
          </div>
          <div className="p-3 rounded-2xl bg-muted/40 border border-border">
            <dt className="text-[11px] text-muted-foreground">Rôle</dt>
            <dd className="font-semibold text-foreground mt-0.5">
              {ROLE_LABELS[profile.role] || profile.role}
            </dd>
          </div>
          <div className="p-3 rounded-2xl bg-muted/40 border border-border">
            <dt className="text-[11px] text-muted-foreground">Statut du compte</dt>
            <dd className="font-semibold text-foreground mt-0.5">
              {ACCOUNT_STATUS_LABELS[profile.statutCompte] || profile.statutCompte}
            </dd>
          </div>
          <div className="p-3 rounded-2xl bg-muted/40 border border-border">
            <dt className="text-[11px] text-muted-foreground">Membre depuis</dt>
            <dd className="font-semibold text-foreground mt-0.5">
              {formattedCreatedAt}
            </dd>
          </div>
        </dl>

        <div className="pt-1 flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSigningOut}
            onClick={() => void handleSignOut()}
            className="rounded-xl text-xs font-semibold h-9 px-4 gap-1.5"
          >
            {isSigningOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            <span>Se déconnecter</span>
          </Button>
        </div>
      </section>

      {/* 5. DROITS RGPD & ZONE DE DANGER */}
      <section className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground uppercase tracking-wide">
            Mes droits RGPD &amp; Données personnelles
          </h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Conformément au RGPD, vous pouvez exporter l&apos;ensemble de vos données au format JSON ou supprimer définitivement votre compte et tous vos documents associés.
        </p>

        {deleteError && (
          <div className="p-3 rounded-2xl text-xs flex items-center gap-2 border bg-red-50 text-red-900 border-red-200">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            <span className="font-semibold">{deleteError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/api/exports/users/me/export"
            download="acceent-mes-donnees-rgpd.json"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-primary/30 text-xs font-semibold text-primary hover:bg-primary/5 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Télécharger mes données (JSON)</span>
          </a>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowDeleteConfirm((prev) => !prev)}
            className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl h-9 px-3"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1.5" />
            Supprimer mon compte
          </Button>
        </div>

        {showDeleteConfirm && (
          <DeleteAccountConfirmForm onError={setDeleteError} />
        )}
      </section>
    </div>
  );
}
