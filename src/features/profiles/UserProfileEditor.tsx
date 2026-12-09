"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  Loader2,
  Mail,
  Settings,
  Target,
  User as UserIcon,
  X,
} from "lucide-react";

import {
  deleteProfilePhotoAction,
  updateMentorAvailabilityAction,
  uploadProfilePhotoAction,
  type UserFullProfile,
} from "@/lib/actions/profile";
import type { PublicProfileField } from "@/lib/schemas/profile";
import {
  ALLOWED_PROFILE_PHOTO_MIME_TYPES,
  MAX_PROFILE_PHOTO_BYTES,
} from "@/lib/utils/avatar-upload";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { UserProfileForm } from "@/components/forms/UserProfileForm";
import { UserSettingsPanel } from "./UserSettingsPanel";

interface UserProfileEditorProps {
  initialProfile: UserFullProfile;
}

export function UserProfileEditor({ initialProfile }: UserProfileEditorProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<UserFullProfile>(initialProfile);
  const [activeTab, setActiveTab] = useState<
    "identity" | "inclusion" | "career" | "skills" | "mentor" | "settings"
  >("identity");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl || "");

  const [isPublic, setIsPublic] = useState(profile.isPublic);
  const [publicFields, setPublicFields] = useState<PublicProfileField[]>(
    profile.publicFields
  );

  const isMentorOrExpert =
    profile.role === "MENTOR" || profile.role === "EXPERT";
  const [mentorAvailable, setMentorAvailable] = useState(
    profile.mentorProfile?.isAvailable ?? true
  );
  const [isTogglingAvailability, setIsTogglingAvailability] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active || typeof window === "undefined") {
        return;
      }
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (
        tabParam === "identity" ||
        tabParam === "inclusion" ||
        tabParam === "career" ||
        tabParam === "skills" ||
        tabParam === "settings" ||
        (tabParam === "mentor" && isMentorOrExpert)
      ) {
        setActiveTab(tabParam);
      }
    });
    return () => {
      active = false;
    };
  }, [isMentorOrExpert]);

  const displayedPhotoUrl =
    localPreviewUrl || sanitizeExternalUrl(photoUrl) || "";

  const handlePhotoUpload = async (file: File) => {
    setFeedback(null);

    if (
      !(ALLOWED_PROFILE_PHOTO_MIME_TYPES as readonly string[]).includes(
        file.type
      )
    ) {
      setFeedback({
        type: "error",
        message:
          "Format non supporté. Veuillez sélectionner une image JPG ou PNG.",
      });
      return;
    }

    if (file.size <= 0) {
      setFeedback({
        type: "error",
        message: "Le fichier sélectionné est vide.",
      });
      return;
    }

    if (file.size > MAX_PROFILE_PHOTO_BYTES) {
      setFeedback({
        type: "error",
        message: "La photo ne doit pas dépasser 5 Mo.",
      });
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setLocalPreviewUrl(objectUrl);
    setIsUploadingPhoto(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await uploadProfilePhotoAction(formData);

      if (result.success) {
        const nextUrl = result.photoUrl || "";
        setPhotoUrl(nextUrl);
        setProfile((prev) => ({
          ...prev,
          photoUrl: result.photoUrl || null,
        }));
        setFeedback({
          type: "success",
          message: result.message,
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: result.message || "Impossible de téléverser la photo.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Une erreur réseau est survenue pendant le téléversement.",
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
      setLocalPreviewUrl(null);
      setIsUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemovePhoto = async () => {
    setFeedback(null);
    setIsUploadingPhoto(true);

    try {
      const result = await deleteProfilePhotoAction();
      if (result.success) {
        setPhotoUrl("");
        setProfile((prev) => ({
          ...prev,
          photoUrl: null,
        }));
        setFeedback({
          type: "success",
          message: result.message,
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: result.message || "Impossible de supprimer la photo.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Une erreur réseau est survenue lors de la suppression.",
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleToggleMentorAvailability = async () => {
    const nextValue = !mentorAvailable;
    setIsTogglingAvailability(true);
    setFeedback(null);
    try {
      const res = await updateMentorAvailabilityAction(nextValue);
      if (res.success) {
        setMentorAvailable(res.isAvailable ?? nextValue);
        setFeedback({ type: "success", message: res.message });
        router.refresh();
      } else {
        setFeedback({ type: "error", message: res.message });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Erreur lors de la mise à jour de votre disponibilité.",
      });
    } finally {
      setIsTogglingAvailability(false);
    }
  };

  const initials =
    `${profile.prenom?.charAt(0) || ""}${profile.nom?.charAt(0) || ""}`.toUpperCase() ||
    "U";

  return (
    <div className="space-y-6">
      {/* Toast de notification */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center justify-between border shadow-xs transition-all animate-in fade-in-50 ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-900 border-emerald-200"
              : "bg-red-50 text-red-900 border-red-200"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            )}
            <span className="font-semibold">{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-muted-foreground hover:text-foreground p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* BANNIÈRE DE COMPLÉTION DU PROFIL */}
      <div className="bg-white rounded-3xl p-6 border border-border shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              {displayedPhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayedPhotoUrl}
                  alt={`${profile.prenom} ${profile.nom}`}
                  className="w-16 h-16 rounded-full object-cover border-2 border-primary"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-primary text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-xs">
                  {initials}
                </div>
              )}
              {isUploadingPhoto && (
                <div className="absolute inset-0 rounded-full bg-black/45 flex items-center justify-center">
                  <Loader2 className="h-5 w-5 text-white animate-spin" />
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                title="Changer la photo de profil"
                aria-label="Changer la photo de profil"
                className="absolute -bottom-1 -right-1 bg-primary hover:bg-primary/90 text-white rounded-full p-1.5 border-2 border-white shadow-xs transition-colors disabled:opacity-60"
              >
                <Camera className="h-3 w-3" />
              </button>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-foreground">
                  {profile.prenom} {profile.nom}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-secondary/15 text-secondary border border-secondary/30">
                  {profile.role}
                </span>
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                {profile.email}
              </p>
            </div>
          </div>

          <div className="sm:text-right">
            <span className="text-xs font-semibold text-muted-foreground">
              Taux de complétion
            </span>
            <div className="flex items-center sm:justify-end gap-2 mt-0.5">
              <span
                className={`text-2xl font-black ${
                  profile.completionScore >= 80
                    ? "text-emerald-600"
                    : profile.completionScore >= 50
                      ? "text-primary"
                      : "text-amber-600"
                }`}
              >
                {profile.completionScore}%
              </span>
              <span className="text-xs text-muted-foreground">
                {profile.completionScore === 100
                  ? "Profil complet !"
                  : "à compléter"}
              </span>
            </div>
          </div>
        </div>

        {/* Barre de progression */}
        <div className="space-y-1.5">
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                profile.completionScore >= 80
                  ? "bg-emerald-500"
                  : profile.completionScore >= 50
                    ? "bg-primary"
                    : "bg-amber-500"
              }`}
              style={{ width: `${profile.completionScore}%` }}
            />
          </div>

          {profile.missingFields.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
              <span className="text-muted-foreground font-medium flex items-center gap-1">
                <Lightbulb className="h-3 w-3 text-amber-500" />
                Recommandé pour atteindre 100% :
              </span>
              {profile.missingFields.slice(0, 3).map((field, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 font-medium"
                >
                  + {field}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Input fichier caché (partagé entre la bannière et l'onglet Identité) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={(e) => {
          const selectedFile = e.target.files?.[0];
          if (selectedFile) {
            void handlePhotoUpload(selectedFile);
          }
        }}
      />

      {/* Navigation des onglets */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("identity")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
            activeTab === "identity"
              ? "bg-primary text-white shadow-xs"
              : "bg-card text-muted-foreground hover:text-foreground border border-border"
          }`}
        >
          <UserIcon className="h-3.5 w-3.5" />
          Identité &amp; Coordonnées
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("inclusion")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
            activeTab === "inclusion"
              ? "bg-primary text-white shadow-xs"
              : "bg-card text-muted-foreground hover:text-foreground border border-border"
          }`}
        >
          <HeartHandshake className="h-3.5 w-3.5" />
          Démographie &amp; Inclusion
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("career")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
            activeTab === "career"
              ? "bg-primary text-white shadow-xs"
              : "bg-card text-muted-foreground hover:text-foreground border border-border"
          }`}
        >
          <GraduationCap className="h-3.5 w-3.5" />
          Formation &amp; Métier
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("skills")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
            activeTab === "skills"
              ? "bg-primary text-white shadow-xs"
              : "bg-card text-muted-foreground hover:text-foreground border border-border"
          }`}
        >
          <Target className="h-3.5 w-3.5" />
          Compétences &amp; Objectifs
        </button>

        {isMentorOrExpert && (
          <button
            type="button"
            onClick={() => setActiveTab("mentor")}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === "mentor"
                ? "bg-primary text-white shadow-xs"
                : "bg-card text-muted-foreground hover:text-foreground border border-border"
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            Profil Mentorat
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
            activeTab === "settings"
              ? "bg-primary text-white shadow-xs"
              : "bg-card text-muted-foreground hover:text-foreground border border-border"
          }`}
        >
          <Settings className="h-3.5 w-3.5" />
          Paramètres &amp; Sécurité
        </button>
      </div>

      {activeTab === "settings" ? (
        <UserSettingsPanel
          profile={profile}
          isPublic={isPublic}
          publicFields={publicFields}
          onPrivacyChange={(nextIsPublic) => {
            setIsPublic(nextIsPublic);
            setProfile((prev) => ({ ...prev, isPublic: nextIsPublic }));
          }}
          onPublicFieldsChange={(nextFields) => {
            setPublicFields(nextFields);
            setProfile((prev) => ({ ...prev, publicFields: nextFields }));
          }}
          isMentorOrExpert={isMentorOrExpert}
          mentorAvailable={mentorAvailable}
          isTogglingAvailability={isTogglingAvailability}
          onToggleMentorAvailability={handleToggleMentorAvailability}
        />
      ) : (
        <UserProfileForm
          profile={profile}
          activeTab={activeTab}
          photoUrl={photoUrl}
          displayedPhotoUrl={displayedPhotoUrl}
          isUploadingPhoto={isUploadingPhoto}
          onTriggerPhotoPicker={() => fileInputRef.current?.click()}
          onDropPhotoFile={(file) => void handlePhotoUpload(file)}
          onRemovePhoto={() => void handleRemovePhoto()}
          isPublic={isPublic}
          publicFields={publicFields}
          isMentorOrExpert={isMentorOrExpert}
          mentorAvailable={mentorAvailable}
          isTogglingAvailability={isTogglingAvailability}
          onToggleMentorAvailability={handleToggleMentorAvailability}
          onFeedback={setFeedback}
          onProfileSaved={(updated) => {
            setProfile((prev) => ({
              ...prev,
              prenom: updated.firstName,
              nom: updated.lastName,
              telephone: updated.phone || null,
              age: updated.age === "" ? null : Number(updated.age),
              sexe: updated.sexe || null,
              milieuResidence: updated.milieuResidence || null,
              situationHandicap: updated.situationHandicap,
              ville: updated.ville || null,
              niveauEtude: updated.niveauEtude || null,
              secteurActivite: updated.secteurActivite || null,
              competences: updated.competences,
              objectifs: updated.objectifs,
              isPublic,
              publicFields,
              completionScore:
                typeof updated.completionScore === "number"
                  ? updated.completionScore
                  : prev.completionScore,
              missingFields:
                typeof updated.completionScore === "number"
                  ? prev.missingFields.filter(
                      (f) =>
                        !(
                          f.includes("Nom") &&
                          updated.firstName &&
                          updated.lastName
                        ) &&
                        !(f.includes("Téléphone") && updated.phone) &&
                        !(f.includes("Âge") && updated.age && updated.sexe) &&
                        !(f.includes("Milieu") && updated.milieuResidence) &&
                        !(f.includes("Ville") && updated.ville) &&
                        !(f.includes("Niveau") && updated.niveauEtude) &&
                        !(f.includes("Secteur") && updated.secteurActivite) &&
                        !(
                          f.includes("Compétences") &&
                          updated.competences.length > 0
                        ) &&
                        !(
                          f.includes("Objectifs") &&
                          updated.objectifs.length > 0
                        )
                    )
                  : prev.missingFields,
            }));
          }}
        />
      )}
    </div>
  );
}
