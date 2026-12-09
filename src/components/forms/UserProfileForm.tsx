"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import {
  deleteMentorCvAction,
  updateUserFullProfileAction,
  uploadMentorCvAction,
  type UserFullProfile,
} from "@/lib/actions/profile";
import { getFirstZodError, getZodFieldErrors } from "@/lib/schemas/common";
import {
  profileUpdateSchema,
  type PublicProfileField,
} from "@/lib/schemas/profile";
import { MAX_CV_FILE_BYTES } from "@/lib/utils/cv-upload";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { Button } from "@/components/ui/button";

const SUGGESTED_SKILLS = [
  "Développement Web",
  "Marketing Digital",
  "Gestion de Projet",
  "Comptabilité & Finance",
  "Agro-écologie",
  "Vente & Négociation",
  "Communication",
  "Design Graphique",
  "Réseaux Sociaux",
  "Leadership",
  "Intelligence Artificielle",
  "Électrotechnique",
];

const SUGGESTED_GOALS = [
  "Trouver un premier emploi",
  "Créer et lancer mon entreprise",
  "Améliorer mes compétences techniques",
  "Élargir mon réseau professionnel",
  "Préparer des entretiens d'embauche",
  "Obtenir un financement de projet",
];

const SUGGESTED_LANGUAGES = [
  "Français",
  "Wolof",
  "Anglais",
  "Pulaar",
  "Sérère",
  "Mandingue",
  "Diola",
];

const SUGGESTED_INTERESTS = [
  "Tech & Innovation",
  "Entrepreneuriat",
  "Impact Social",
  "Agrobusiness",
  "Énergie Verte",
  "Finance",
];

const SUGGESTED_AUDIENCES = [
  "Étudiants",
  "Jeunes diplômés",
  "Femmes entrepreneures",
  "Porteurs de projet",
  "Personnes en reconversion",
  "PME / Startups",
];

export type UserProfileFormTab =
  | "identity"
  | "inclusion"
  | "career"
  | "skills"
  | "mentor";

export interface UserProfileFormProps {
  profile: UserFullProfile;
  activeTab: UserProfileFormTab;
  photoUrl: string;
  displayedPhotoUrl: string;
  isUploadingPhoto: boolean;
  onTriggerPhotoPicker: () => void;
  onDropPhotoFile: (file: File) => void;
  onRemovePhoto: () => void;
  isPublic: boolean;
  publicFields: PublicProfileField[];
  isMentorOrExpert: boolean;
  mentorAvailable: boolean;
  isTogglingAvailability: boolean;
  onToggleMentorAvailability: () => Promise<void> | void;
  onProfileSaved: (updated: {
    firstName: string;
    lastName: string;
    phone: string;
    age: number | "";
    sexe: "HOMME" | "FEMME" | "";
    milieuResidence: "RURAL" | "URBAIN" | "";
    situationHandicap: boolean;
    ville: string;
    niveauEtude: string;
    secteurActivite: string;
    competences: string[];
    objectifs: string[];
    completionScore?: number;
  }) => void;
  onFeedback: (fb: { type: "success" | "error"; message: string } | null) => void;
}

export function UserProfileForm({
  profile,
  activeTab,
  photoUrl,
  displayedPhotoUrl,
  isUploadingPhoto,
  onTriggerPhotoPicker,
  onDropPhotoFile,
  onRemovePhoto,
  isPublic,
  publicFields,
  isMentorOrExpert,
  mentorAvailable,
  isTogglingAvailability,
  onToggleMentorAvailability,
  onProfileSaved,
  onFeedback,
}: UserProfileFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);

  // Champs d'identité
  const [firstName, setFirstName] = useState(profile.prenom);
  const [lastName, setLastName] = useState(profile.nom);
  const [phone, setPhone] = useState(profile.telephone || "");
  const [pays, setPays] = useState(profile.pays || "");
  const [ville, setVille] = useState(profile.ville || "");

  // Démographie
  const [age, setAge] = useState<number | "">(profile.age ?? "");
  const [sexe, setSexe] = useState<"HOMME" | "FEMME" | "">(profile.sexe || "");
  const [milieuResidence, setMilieuResidence] = useState<
    "RURAL" | "URBAIN" | ""
  >(profile.milieuResidence || "");
  const [situationHandicap, setSituationHandicap] = useState(
    profile.situationHandicap
  );

  // Formation & Carrière
  const [niveauEtude, setNiveauEtude] = useState(profile.niveauEtude || "");
  const [secteurActivite, setSecteurActivite] = useState(
    profile.secteurActivite || ""
  );
  const [anneesExperience, setAnneesExperience] = useState(
    profile.anneesExperience || 0
  );

  // Compétences, Centres d'intérêt, Objectifs
  const [competences, setCompetences] = useState<string[]>(
    profile.competences || []
  );
  const [newCompetenceInput, setNewCompetenceInput] = useState("");
  const [centresInteret, setCentresInteret] = useState<string[]>(
    profile.centresInteret || []
  );
  const [newInterestInput, setNewInterestInput] = useState("");
  const [objectifs, setObjectifs] = useState<string[]>(
    profile.objectifs || []
  );
  const [newObjectifInput, setNewObjectifInput] = useState("");
  const [langues, setLangues] = useState<string[]>(profile.langues || []);
  const [disponibilite, setDisponibilite] = useState(
    profile.disponibilite || ""
  );

  // Mentor spécifique
  const [fonction, setFonction] = useState(
    profile.mentorProfile?.fonction || ""
  );
  const [organisation, setOrganisation] = useState(
    profile.mentorProfile?.organisation || ""
  );
  const [biographie, setBiographie] = useState(
    profile.mentorProfile?.biographie || ""
  );
  const [typesMentoring, setTypesMentoring] = useState<
    "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX"
  >(
    profile.mentorProfile?.typesMentoring === "COLLECTIF" ||
      profile.mentorProfile?.typesMentoring === "LES_DEUX"
      ? profile.mentorProfile.typesMentoring
      : "INDIVIDUEL"
  );
  const [linkedinUrl, setLinkedinUrl] = useState(
    profile.mentorProfile?.linkedinUrl || ""
  );
  const [mentorExpertises, setMentorExpertises] = useState<string[]>(
    profile.mentorProfile?.expertises || []
  );
  const [newMentorExpertise, setNewMentorExpertise] = useState("");
  const [mentorSecteurs, setMentorSecteurs] = useState<string[]>(
    profile.mentorProfile?.secteurs || []
  );
  const [newMentorSecteur, setNewMentorSecteur] = useState("");
  const [mentorPublicsAccompagnes, setMentorPublicsAccompagnes] = useState<
    string[]
  >(profile.mentorProfile?.publicsAccompagnes || []);
  const [newMentorAudience, setNewMentorAudience] = useState("");
  const [mentorDisponibilites, setMentorDisponibilites] = useState(
    profile.mentorProfile?.disponibilites || ""
  );
  const [mentorReferences, setMentorReferences] = useState(
    profile.mentorProfile?.references || ""
  );
  const cvInputRef = useRef<HTMLInputElement | null>(null);
  const [mentorCvUrl, setMentorCvUrl] = useState<string | null>(
    profile.mentorProfile?.cvUrl || null
  );
  const [mentorSignedCvUrl, setMentorSignedCvUrl] = useState<string | null>(
    profile.mentorProfile?.signedCvUrl || null
  );
  const [isUploadingCv, setIsUploadingCv] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const initials =
    `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase() ||
    "U";

  const handleCvUpload = async (file: File) => {
    onFeedback(null);
    if (file.type && file.type !== "application/pdf") {
      onFeedback({
        type: "error",
        message: "Format non supporté. Veuillez sélectionner un document PDF.",
      });
      return;
    }
    if (file.size <= 0 || file.size > MAX_CV_FILE_BYTES) {
      onFeedback({
        type: "error",
        message: "Le CV PDF doit être non vide et ne pas dépasser 5 Mo.",
      });
      return;
    }

    setIsUploadingCv(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await uploadMentorCvAction(fd);
      if (!res.success) {
        onFeedback({ type: "error", message: res.message });
        return;
      }
      setMentorCvUrl(res.cvUrl ?? null);
      setMentorSignedCvUrl(res.signedCvUrl ?? null);
      onFeedback({ type: "success", message: res.message });
      router.refresh();
    } catch {
      onFeedback({
        type: "error",
        message: "Erreur réseau lors de l'envoi du CV PDF.",
      });
    } finally {
      setIsUploadingCv(false);
    }
  };

  const handleCvDelete = async () => {
    onFeedback(null);
    setIsUploadingCv(true);
    try {
      const res = await deleteMentorCvAction();
      if (!res.success) {
        onFeedback({ type: "error", message: res.message });
        return;
      }
      setMentorCvUrl(null);
      setMentorSignedCvUrl(null);
      onFeedback({ type: "success", message: res.message });
      router.refresh();
    } catch {
      onFeedback({
        type: "error",
        message: "Erreur réseau lors de la suppression du CV.",
      });
    } finally {
      setIsUploadingCv(false);
    }
  };

  const handleAddTag = (
    list: string[],
    setList: (val: string[]) => void,
    val: string,
    clearInput: () => void
  ) => {
    const trimmed = val.trim();
    if (!trimmed || list.includes(trimmed)) return;
    setList([...list, trimmed]);
    clearInput();
  };

  const handleRemoveTag = (
    list: string[],
    setList: (val: string[]) => void,
    val: string
  ) => {
    setList(list.filter((item) => item !== val));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onFeedback(null);

    const payload = {
      firstName,
      lastName,
      phone,
      photoUrl,
      pays,
      ville,
      localisation: profile.localisation || "",
      age: age === "" ? null : Number(age),
      sexe: sexe || undefined,
      milieuResidence: milieuResidence || undefined,
      situationHandicap,
      niveauEtude,
      secteurActivite,
      anneesExperience: Number(anneesExperience),
      competences,
      centresInteret,
      objectifs,
      langues,
      disponibilite,
      isPublic,
      publicFields,
      fonction,
      organisation,
      biographie,
      typesMentoring,
      linkedinUrl,
      ...(isMentorOrExpert
        ? {
            mentorExpertises,
            mentorSecteurs,
            mentorPublicsAccompagnes,
            mentorDisponibilites,
            mentorReferences,
          }
        : {}),
    };

    setFieldErrors({});
    const parsed = profileUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(getZodFieldErrors(parsed.error));
      onFeedback({
        type: "error",
        message: getFirstZodError(
          parsed.error,
          "Veuillez vérifier les champs de votre profil."
        ),
      });
      return;
    }

    startTransition(async () => {
      try {
        const result = await updateUserFullProfileAction(parsed.data);
        if (result.success) {
          onFeedback({
            type: "success",
            message: result.message,
          });
          onProfileSaved({
            firstName,
            lastName,
            phone,
            age,
            sexe,
            milieuResidence,
            situationHandicap,
            ville,
            niveauEtude,
            secteurActivite,
            competences,
            objectifs,
            completionScore: result.completionScore,
          });
        } else {
          onFeedback({
            type: "error",
            message: result.message || "Erreur lors de la mise à jour.",
          });
        }
      } catch {
        onFeedback({
          type: "error",
          message: "Une erreur réseau inattendue est survenue.",
        });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* SECTION 1 : IDENTITÉ & COORDONNÉES */}
      {activeTab === "identity" && (
        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-5 animate-in fade-in-50">
          <div>
            <h3 className="text-base font-bold text-foreground">
              Informations Personnelles
            </h3>
            <p className="text-xs text-muted-foreground">
              Vos coordonnées principales pour le contact et le suivi sur la plateforme.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Prénom{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                type="text"
                required
                aria-invalid={Boolean(fieldErrors.firstName)}
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  clearFieldError("firstName");
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  fieldErrors.firstName ? "border-destructive" : "border-border"
                }`}
                placeholder="Votre prénom"
              />
              {fieldErrors.firstName ? (
                <p className="text-xs text-destructive mt-1">
                  {fieldErrors.firstName}
                </p>
              ) : null}
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Nom{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                type="text"
                required
                aria-invalid={Boolean(fieldErrors.lastName)}
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  clearFieldError("lastName");
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  fieldErrors.lastName ? "border-destructive" : "border-border"
                }`}
                placeholder="Votre nom"
              />
              {fieldErrors.lastName ? (
                <p className="text-xs text-destructive mt-1">
                  {fieldErrors.lastName}
                </p>
              ) : null}
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Adresse Email{" "}
                <span className="text-muted-foreground font-normal">
                  (Compte vérifié)
                </span>
              </label>
              <input
                type="email"
                disabled
                value={profile.email}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-muted-foreground text-sm cursor-not-allowed"
              />
              <span className="text-[10px] text-muted-foreground mt-1 block">
                L&apos;adresse email est liée à vos identifiants d&apos;accès.
              </span>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Numéro de téléphone{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                type="tel"
                aria-invalid={Boolean(fieldErrors.phone)}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearFieldError("phone");
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  fieldErrors.phone ? "border-destructive" : "border-border"
                }`}
                placeholder="Votre numéro de téléphone"
              />
              {fieldErrors.phone ? (
                <p className="text-xs text-destructive mt-1">
                  {fieldErrors.phone}
                </p>
              ) : null}
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Pays de résidence{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                type="text"
                aria-invalid={Boolean(fieldErrors.pays)}
                value={pays}
                onChange={(e) => {
                  setPays(e.target.value);
                  clearFieldError("pays");
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  fieldErrors.pays ? "border-destructive" : "border-border"
                }`}
                placeholder="Votre pays de résidence"
              />
              {fieldErrors.pays ? (
                <p className="text-xs text-destructive mt-1">
                  {fieldErrors.pays}
                </p>
              ) : null}
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Ville / Région
              </label>
              <input
                type="text"
                aria-invalid={Boolean(fieldErrors.ville)}
                value={ville}
                onChange={(e) => {
                  setVille(e.target.value);
                  clearFieldError("ville");
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  fieldErrors.ville ? "border-destructive" : "border-border"
                }`}
                placeholder="Votre ville ou région"
              />
              {fieldErrors.ville ? (
                <p className="text-xs text-destructive mt-1">
                  {fieldErrors.ville}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-foreground block mb-1.5">
                Photo de profil
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingPhoto(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDraggingPhoto(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingPhoto(false);
                  const droppedFile = e.dataTransfer.files?.[0];
                  if (droppedFile) {
                    onDropPhotoFile(droppedFile);
                  }
                }}
                className={`p-4 rounded-2xl border-2 border-dashed transition-colors flex flex-col sm:flex-row items-center gap-4 ${
                  isDraggingPhoto
                    ? "border-primary bg-primary/5"
                    : "border-border bg-slate-50/70"
                }`}
              >
                <div className="relative shrink-0">
                  {displayedPhotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={displayedPhotoUrl}
                      alt={`${firstName} ${lastName}`}
                      className="w-20 h-20 rounded-full object-cover border-2 border-primary/30 shadow-xs"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-primary/10 text-primary font-bold text-xl flex items-center justify-center border border-primary/20">
                      {initials}
                    </div>
                  )}
                  {isUploadingPhoto && (
                    <div className="absolute inset-0 rounded-full bg-black/45 flex items-center justify-center">
                      <Loader2 className="h-5 w-5 text-white animate-spin" />
                    </div>
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left space-y-2">
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Téléversez votre photo depuis votre appareil
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Glissez-déposez une image ici ou cliquez sur le bouton ci-dessous.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUploadingPhoto}
                      onClick={onTriggerPhotoPicker}
                      className="text-xs gap-1.5 h-9 rounded-xl"
                    >
                      {isUploadingPhoto ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {photoUrl ? "Changer la photo" : "Choisir une photo"}
                      </span>
                    </Button>

                    {photoUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isUploadingPhoto}
                        onClick={onRemovePhoto}
                        className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5 h-9 rounded-xl"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Supprimer</span>
                      </Button>
                    )}
                  </div>

                  <p className="text-[11px] text-muted-foreground">
                    Formats acceptés : JPG ou PNG · Taille maximale : 5 Mo
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2 : DÉMOGRAPHIE & INCLUSION */}
      {activeTab === "inclusion" && (
        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-5 animate-in fade-in-50">
          <div>
            <h3 className="text-base font-bold text-foreground">
              Profil Démographique &amp; Inclusion Sociale
            </h3>
            <p className="text-xs text-muted-foreground">
              Ces informations nous permettent d&apos;adapter nos programmes d&apos;accompagnement et d&apos;assurer une inclusion équitable.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-secondary/10 border border-secondary/20 text-xs text-secondary-foreground space-y-1">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4 text-secondary" />
              Protection stricte de vos données sensibles
            </div>
            <p className="text-[11px] text-muted-foreground">
              Conformément à notre charte éthique, vos déclarations relatives au handicap (SDH) ou à votre milieu de résidence ne sont jamais transmises à des tiers sans votre consentement préalable.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Âge
              </label>
              <input
                type="number"
                min={15}
                max={100}
                aria-invalid={Boolean(fieldErrors.age)}
                value={age}
                onChange={(e) => {
                  setAge(e.target.value === "" ? "" : Number(e.target.value));
                  clearFieldError("age");
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  fieldErrors.age ? "border-destructive" : "border-border"
                }`}
                placeholder="Votre âge"
              />
              {fieldErrors.age ? (
                <p className="text-xs text-destructive mt-1">
                  {fieldErrors.age}
                </p>
              ) : null}
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Sexe
              </label>
              <select
                value={sexe}
                onChange={(e) =>
                  setSexe(e.target.value as "HOMME" | "FEMME" | "")
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">Sélectionnez votre sexe</option>
                <option value="FEMME">Femme</option>
                <option value="HOMME">Homme</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Milieu de résidence
              </label>
              <select
                value={milieuResidence}
                onChange={(e) =>
                  setMilieuResidence(e.target.value as "RURAL" | "URBAIN" | "")
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">Sélectionnez le milieu</option>
                <option value="URBAIN">
                  Urbain (Ville, centre métropolitain)
                </option>
                <option value="RURAL">Rural (Village, commune rurale)</option>
              </select>
            </div>

            <div className="p-4 rounded-2xl bg-muted/40 border border-border flex items-center justify-between">
              <div>
                <span className="font-semibold text-foreground block">
                  Situation de Handicap (SDH)
                </span>
                <span className="text-[11px] text-muted-foreground block mt-0.5">
                  Permet de bénéficier d&apos;aménagements et de mentors formés.
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={situationHandicap}
                  onChange={(e) => setSituationHandicap(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3 : FORMATION & CARRIÈRE */}
      {activeTab === "career" && (
        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-5 animate-in fade-in-50">
          <div>
            <h3 className="text-base font-bold text-foreground">
              Parcours, Études &amp; Expérience
            </h3>
            <p className="text-xs text-muted-foreground">
              Partagez votre formation et votre secteur d&apos;intérêt pour affiner le matching avec vos mentors.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Niveau d&apos;études
              </label>
              <select
                value={niveauEtude}
                onChange={(e) => setNiveauEtude(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">Sélectionnez votre niveau</option>
                <option value="Enseignement secondaire">
                  Enseignement secondaire (Collège / Lycée)
                </option>
                <option value="Baccalauréat">Baccalauréat</option>
                <option value="Bac +2 / BTS / DUT">
                  Bac +2 (BTS / DUT / DEUG)
                </option>
                <option value="Licence / Bachelor">
                  Licence / Bachelor (Bac +3)
                </option>
                <option value="Master / Ingénieur">
                  Master / Diplôme d&apos;Ingénieur (Bac +5)
                </option>
                <option value="Doctorat / PhD">Doctorat / PhD</option>
                <option value="Formation Professionnelle">
                  Formation Professionnelle certifiante
                </option>
                <option value="Autodidacte">Autodidacte</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Secteur d&apos;activité principal
              </label>
              <select
                value={secteurActivite}
                onChange={(e) => setSecteurActivite(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">Sélectionnez votre secteur</option>
                <option value="Technologies de l'Information & Digital">
                  Technologies de l&apos;Information &amp; Digital
                </option>
                <option value="Agriculture & Agro-industrie">
                  Agriculture &amp; Agro-industrie
                </option>
                <option value="Commerce, Vente & Distribution">
                  Commerce, Vente &amp; Distribution
                </option>
                <option value="Artisanat, Couture & Métiers d'Art">
                  Artisanat, Couture &amp; Métiers d&apos;Art
                </option>
                <option value="Santé & Action Sociale">
                  Santé &amp; Action Sociale
                </option>
                <option value="Éducation, Formation & Enseignement">
                  Éducation, Formation &amp; Enseignement
                </option>
                <option value="Banque, Microfinance & Assurance">
                  Banque, Microfinance &amp; Assurance
                </option>
                <option value="Énergies Renouvelables & Environnement">
                  Énergies Renouvelables &amp; Environnement
                </option>
                <option value="Transport & Logistique">
                  Transport &amp; Logistique
                </option>
                <option value="Tourisme, Hôtellerie & Restauration">
                  Tourisme, Hôtellerie &amp; Restauration
                </option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Années d&apos;expérience professionnelle
              </label>
              <input
                type="number"
                min={0}
                max={60}
                aria-invalid={Boolean(fieldErrors.anneesExperience)}
                value={anneesExperience}
                onChange={(e) => {
                  setAnneesExperience(Number(e.target.value));
                  clearFieldError("anneesExperience");
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  fieldErrors.anneesExperience
                    ? "border-destructive"
                    : "border-border"
                }`}
              />
              {fieldErrors.anneesExperience ? (
                <p className="text-xs text-destructive mt-1">
                  {fieldErrors.anneesExperience}
                </p>
              ) : null}
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Disponibilité hebdomadaire pour les sessions
              </label>
              <input
                type="text"
                value={disponibilite}
                onChange={(e) => setDisponibilite(e.target.value)}
                placeholder="Vos créneaux de disponibilité"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4 : COMPÉTENCES & OBJECTIFS */}
      {activeTab === "skills" && (
        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-6 animate-in fade-in-50">
          <div className="space-y-3">
            <div>
              <h4 className="font-bold text-sm text-foreground">
                Compétences Clés &amp; Savoir-faire
              </h4>
              <p className="text-xs text-muted-foreground">
                Indiquez vos compétences actuelles ou celles que vous souhaitez développer.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {competences.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() =>
                      handleRemoveTag(competences, setCompetences, tag)
                    }
                    className="hover:text-red-600 p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newCompetenceInput}
                onChange={(e) => setNewCompetenceInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag(
                      competences,
                      setCompetences,
                      newCompetenceInput,
                      () => setNewCompetenceInput("")
                    );
                  }
                }}
                placeholder="Ajouter une compétence..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-border text-xs focus:outline-none focus:border-primary"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  handleAddTag(
                    competences,
                    setCompetences,
                    newCompetenceInput,
                    () => setNewCompetenceInput("")
                  )
                }
                className="text-xs gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
              <span className="text-slate-400 font-medium">Suggestions :</span>
              {SUGGESTED_SKILLS.filter((s) => !competences.includes(s))
                .slice(0, 6)
                .map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setCompetences([...competences, s])}
                    className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                  >
                    + {s}
                  </button>
                ))}
            </div>
          </div>

          <hr className="border-border" />

          <div className="space-y-3">
            <div>
              <h4 className="font-bold text-sm text-foreground">
                Objectifs de Mentorat
              </h4>
              <p className="text-xs text-muted-foreground">
                Quels résultats concrets espérez-vous atteindre avec votre mentor ?
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {objectifs.map((obj) => (
                <span
                  key={obj}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                >
                  {obj}
                  <button
                    type="button"
                    onClick={() =>
                      handleRemoveTag(objectifs, setObjectifs, obj)
                    }
                    className="hover:text-red-600 p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newObjectifInput}
                onChange={(e) => setNewObjectifInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag(
                      objectifs,
                      setObjectifs,
                      newObjectifInput,
                      () => setNewObjectifInput("")
                    );
                  }
                }}
                placeholder="Ajouter un objectif précis..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-border text-xs focus:outline-none focus:border-primary"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  handleAddTag(
                    objectifs,
                    setObjectifs,
                    newObjectifInput,
                    () => setNewObjectifInput("")
                  )
                }
                className="text-xs gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
              <span className="text-slate-400 font-medium">Suggestions :</span>
              {SUGGESTED_GOALS.filter((g) => !objectifs.includes(g))
                .slice(0, 4)
                .map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setObjectifs([...objectifs, g])}
                    className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                  >
                    + {g}
                  </button>
                ))}
            </div>
          </div>

          <hr className="border-border" />

          <div className="space-y-3">
            <div>
              <h4 className="font-bold text-sm text-foreground">
                Langues de communication
              </h4>
              <p className="text-xs text-muted-foreground">
                Indiquez les langues dans lesquelles vous êtes à l&apos;aise pour échanger.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {langues.map((lang) => (
                <span
                  key={lang}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-secondary/15 text-secondary border border-secondary/30"
                >
                  {lang}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(langues, setLangues, lang)}
                    className="hover:text-red-600 p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-400 font-medium">
                Langues fréquentes :
              </span>
              {SUGGESTED_LANGUAGES.filter((l) => !langues.includes(l)).map(
                (l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLangues([...langues, l])}
                    className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                  >
                    + {l}
                  </button>
                )
              )}
            </div>
          </div>

          <hr className="border-border" />

          <div className="space-y-3">
            <div>
              <h4 className="font-bold text-sm text-foreground">
                Centres d&apos;intérêt
              </h4>
              <p className="text-xs text-muted-foreground">
                Ajoutez vos thématiques et centres d&apos;intérêt professionnels.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {centresInteret.map((interest) => (
                <span
                  key={interest}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200"
                >
                  {interest}
                  <button
                    type="button"
                    onClick={() =>
                      handleRemoveTag(
                        centresInteret,
                        setCentresInteret,
                        interest
                      )
                    }
                    className="hover:text-red-600 p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newInterestInput}
                onChange={(e) => setNewInterestInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag(
                      centresInteret,
                      setCentresInteret,
                      newInterestInput,
                      () => setNewInterestInput("")
                    );
                  }
                }}
                placeholder="Ajouter un centre d'intérêt..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-border text-xs focus:outline-none focus:border-primary"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  handleAddTag(
                    centresInteret,
                    setCentresInteret,
                    newInterestInput,
                    () => setNewInterestInput("")
                  )
                }
                className="text-xs gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
              <span className="text-slate-400 font-medium">Suggestions :</span>
              {SUGGESTED_INTERESTS.filter(
                (i) => !centresInteret.includes(i)
              ).map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCentresInteret([...centresInteret, i])}
                  className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                >
                  + {i}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5 : PROFIL MENTOR (SI MENTOR / EXPERT) */}
      {isMentorOrExpert && activeTab === "mentor" && (
        <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-5 animate-in fade-in-50">
          <div>
            <h3 className="text-base font-bold text-foreground">
              Profil Mentorat &amp; Expérience
            </h3>
            <p className="text-xs text-muted-foreground">
              Présentez votre parcours professionnel et vos méthodes d&apos;accompagnement.
            </p>
          </div>

          {profile.mentorProfile && (
            <div className="p-4 rounded-2xl bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-foreground block">
                  Recevoir de nouvelles demandes de mentorat
                </span>
                <span className="text-[11px] text-muted-foreground block mt-0.5">
                  {mentorAvailable
                    ? "Votre profil est actif dans les recherches (si validé par l'administration)."
                    : "Votre profil est temporairement masqué pour les nouvelles demandes."}
                </span>
              </div>
              <Button
                type="button"
                variant={mentorAvailable ? "outline" : "default"}
                size="sm"
                disabled={isTogglingAvailability}
                onClick={() => void onToggleMentorAvailability()}
                className="rounded-full text-xs font-semibold h-9 px-4 shrink-0"
              >
                {isTogglingAvailability ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : null}
                {mentorAvailable
                  ? "Suspendre ma disponibilité"
                  : "Réactiver ma disponibilité"}
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Fonction / Poste actuel
              </label>
              <input
                type="text"
                value={fonction}
                onChange={(e) => setFonction(e.target.value)}
                placeholder="Votre fonction ou poste actuel"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Organisation / Entreprise
              </label>
              <input
                type="text"
                value={organisation}
                onChange={(e) => setOrganisation(e.target.value)}
                placeholder="Votre organisation ou entreprise"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Format de mentorat proposé
              </label>
              <select
                value={typesMentoring}
                onChange={(e) =>
                  setTypesMentoring(
                    e.target.value as "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX"
                  )
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="INDIVIDUEL">Individuel (One-to-One)</option>
                <option value="COLLECTIF">
                  Collectif (Masterclass / Cohorte)
                </option>
                <option value="LES_DEUX">Les deux (Hybride)</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Profil LinkedIn
              </label>
              <input
                type="url"
                aria-invalid={Boolean(fieldErrors.linkedinUrl)}
                value={linkedinUrl}
                onChange={(e) => {
                  setLinkedinUrl(e.target.value);
                  clearFieldError("linkedinUrl");
                }}
                placeholder="Lien vers votre profil LinkedIn"
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  fieldErrors.linkedinUrl
                    ? "border-destructive"
                    : "border-border"
                }`}
              />
              {fieldErrors.linkedinUrl ? (
                <p className="text-xs text-destructive mt-1">
                  {fieldErrors.linkedinUrl}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-foreground block mb-1.5">
                Biographie professionnelle &amp; Vision du mentorat
              </label>
              <textarea
                rows={4}
                aria-invalid={Boolean(fieldErrors.biographie)}
                value={biographie}
                onChange={(e) => {
                  setBiographie(e.target.value);
                  clearFieldError("biographie");
                }}
                placeholder="Décrivez votre parcours, vos réussites et comment vous souhaitez accompagner les jeunes talents..."
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-y ${
                  fieldErrors.biographie
                    ? "border-destructive"
                    : "border-border"
                }`}
              />
              {fieldErrors.biographie ? (
                <p className="text-xs text-destructive mt-1">
                  {fieldErrors.biographie}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2 space-y-2 pt-2 border-t border-border/70">
              <label className="font-semibold text-foreground block">
                Domaines d&apos;expertise
              </label>
              <div className="flex flex-wrap gap-2">
                {mentorExpertises.map((exp) => (
                  <span
                    key={exp}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20"
                  >
                    {exp}
                    <button
                      type="button"
                      onClick={() =>
                        handleRemoveTag(
                          mentorExpertises,
                          setMentorExpertises,
                          exp
                        )
                      }
                      className="hover:text-red-600 p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMentorExpertise}
                  onChange={(e) => setNewMentorExpertise(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag(
                        mentorExpertises,
                        setMentorExpertises,
                        newMentorExpertise,
                        () => setNewMentorExpertise("")
                      );
                    }
                  }}
                  placeholder="Ajouter une expertise mentor..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-border text-xs focus:outline-none focus:border-primary"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    handleAddTag(
                      mentorExpertises,
                      setMentorExpertises,
                      newMentorExpertise,
                      () => setNewMentorExpertise("")
                    )
                  }
                  className="text-xs gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter
                </Button>
              </div>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="font-semibold text-foreground block">
                Secteurs d&apos;activité accompagnés
              </label>
              <div className="flex flex-wrap gap-2">
                {mentorSecteurs.map((sec) => (
                  <span
                    key={sec}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-secondary/10 text-secondary border border-secondary/20"
                  >
                    {sec}
                    <button
                      type="button"
                      onClick={() =>
                        handleRemoveTag(mentorSecteurs, setMentorSecteurs, sec)
                      }
                      className="hover:text-red-600 p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMentorSecteur}
                  onChange={(e) => setNewMentorSecteur(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag(
                        mentorSecteurs,
                        setMentorSecteurs,
                        newMentorSecteur,
                        () => setNewMentorSecteur("")
                      );
                    }
                  }}
                  placeholder="Ajouter un secteur..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-border text-xs focus:outline-none focus:border-primary"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    handleAddTag(
                      mentorSecteurs,
                      setMentorSecteurs,
                      newMentorSecteur,
                      () => setNewMentorSecteur("")
                    )
                  }
                  className="text-xs gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter
                </Button>
              </div>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="font-semibold text-foreground block">
                Publics accompagnés
              </label>
              <div className="flex flex-wrap gap-2">
                {mentorPublicsAccompagnes.map((pub) => (
                  <span
                    key={pub}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200"
                  >
                    {pub}
                    <button
                      type="button"
                      onClick={() =>
                        handleRemoveTag(
                          mentorPublicsAccompagnes,
                          setMentorPublicsAccompagnes,
                          pub
                        )
                      }
                      className="hover:text-red-600 p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMentorAudience}
                  onChange={(e) => setNewMentorAudience(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag(
                        mentorPublicsAccompagnes,
                        setMentorPublicsAccompagnes,
                        newMentorAudience,
                        () => setNewMentorAudience("")
                      );
                    }
                  }}
                  placeholder="Ex: Femmes entrepreneures, Étudiants..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-border text-xs focus:outline-none focus:border-primary"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    handleAddTag(
                      mentorPublicsAccompagnes,
                      setMentorPublicsAccompagnes,
                      newMentorAudience,
                      () => setNewMentorAudience("")
                    )
                  }
                  className="text-xs gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                <span className="text-slate-400 font-medium">
                  Suggestions :
                </span>
                {SUGGESTED_AUDIENCES.filter(
                  (a) => !mentorPublicsAccompagnes.includes(a)
                ).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() =>
                      setMentorPublicsAccompagnes([
                        ...mentorPublicsAccompagnes,
                        a,
                      ])
                    }
                    className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                  >
                    + {a}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Créneaux de disponibilité déclarés
              </label>
              <input
                type="text"
                value={mentorDisponibilites}
                onChange={(e) => setMentorDisponibilites(e.target.value)}
                placeholder="Ex: Soir en semaine et samedi matin"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1.5">
                Références professionnelles
              </label>
              <input
                type="text"
                value={mentorReferences}
                onChange={(e) => setMentorReferences(e.target.value)}
                placeholder="Ex: Mentor Programme YALI, Jury Hackathon..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="sm:col-span-2 pt-3 border-t border-border/70 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="font-semibold text-foreground block">
                    Mon CV PDF justificatif
                  </label>
                  <p className="text-[11px] text-muted-foreground">
                    Document strictement privé réservé à l&apos;équipe de validation administrative (PDF uniquement, max 5 Mo).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {sanitizeExternalUrl(mentorSignedCvUrl) && (
                    <a
                      href={sanitizeExternalUrl(mentorSignedCvUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-secondary/10 text-secondary hover:bg-secondary/15 transition-colors"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Consulter mon CV actuel</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <input
                    ref={cvInputRef}
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => {
                      const chosen = e.target.files?.[0];
                      if (chosen) {
                        void handleCvUpload(chosen);
                      }
                      e.target.value = "";
                    }}
                    className="hidden"
                  />

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isUploadingCv}
                    onClick={() => cvInputRef.current?.click()}
                    className="rounded-full text-xs gap-1.5"
                  >
                    {isUploadingCv ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {mentorCvUrl
                        ? "Remplacer mon CV PDF"
                        : "Téléverser mon CV PDF"}
                    </span>
                  </Button>

                  {mentorCvUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isUploadingCv}
                      onClick={() => void handleCvDelete()}
                      className="rounded-full text-xs text-red-600 hover:text-red-700 hover:bg-red-50 gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Retirer</span>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOUTON D'ENREGISTREMENT BAS DE PAGE */}
      <div className="p-4 bg-card rounded-2xl border border-border shadow-xs flex items-center justify-between">
        <p className="text-xs text-muted-foreground hidden sm:block">
          Vos modifications sont immédiatement enregistrées dans la base de données.
        </p>

        <Button
          type="submit"
          disabled={isPending}
          className="w-full sm:w-auto h-11 px-6 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-sm gap-2 ml-auto"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Enregistrement en cours...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Enregistrer mon profil
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
