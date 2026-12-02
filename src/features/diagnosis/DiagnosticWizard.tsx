"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Compass,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Handshake,
  Briefcase,
  GraduationCap,
  Target,
  Calendar,
  Loader2,
  PencilLine,
  AlertCircle,
} from "lucide-react";
import {
  submitDiagnosticAction,
  type DiagnosticRecommendation,
  type ExistingDiagnosticRecord,
} from "@/lib/actions/diagnostic";
import { getFirstZodError } from "@/lib/schemas/common";
import {
  diagnosticSchema,
  diagnosticStep1Schema,
  diagnosticStep2Schema,
  diagnosticStep3Schema,
} from "@/lib/schemas/diagnostic";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { ROUTES } from "@/lib/constants";

interface DiagnosticWizardProps {
  initialDiagnostic?: ExistingDiagnosticRecord | null;
  initialRecommendations?: DiagnosticRecommendation[];
}

const SITUATION_OPTIONS = [
  { value: "ETUDIANT", label: "Étudiant(e)", desc: "En fin de cycle ou université" },
  { value: "EN_RECHERCHE", label: "En recherche d'emploi", desc: "En quête d'une première opportunité" },
  { value: "PORT_PROJET", label: "Porteur de projet / Entrepreneur", desc: "Création ou développement d'entreprise" },
  { value: "RECONVERSION", label: "En reconversion professionnelle", desc: "Transition vers un nouveau métier" },
  { value: "SALARIE", label: "Professionnel en activité", desc: "Volonté de monter en compétences" },
];

const NIVEAU_OPTIONS = [
  { value: "DEBUTANT", label: "Débutant", desc: "0 à 1 an" },
  { value: "INTERMEDIAIRE", label: "Intermédiaire", desc: "1 à 3 ans" },
  { value: "AVANCE", label: "Avancé", desc: "+ de 3 ans" },
];

const DOMAINE_OPTIONS = [
  { value: "NUMERIQUE", label: "Numérique & Technologies", desc: "Dév, Data, IA, Cybersécurité, Design" },
  { value: "AGRIBUSINESS", label: "Agrobusiness & Élevage", desc: "Agriculture durable, transformation" },
  { value: "ENERGIE", label: "Énergies & Environnement", desc: "Solaire, climat, développement durable" },
  { value: "SERVICES", label: "Services, Finance & Gestion", desc: "Comptabilité, marketing, logistique" },
  { value: "ARTISANAT", label: "Industrie & Artisanat", desc: "Production locale, textile, mécanique" },
];

const ACCOMPAGNEMENT_LABELS: Record<string, string> = {
  INDIVIDUEL: "Mentoring individuel (1:1)",
  COLLECTIF: "Mentoring collectif (groupe)",
  LES_DEUX: "Individuel & Collectif",
};

const DISPONIBILITE_LABELS: Record<string, string> = {
  SEMAINE: "En semaine",
  SOIR: "En soirée",
  WEEKEND: "Le week-end",
  SOIR_ET_WEEKEND: "Soir & week-end",
  FLEXIBLE: "Très flexible",
};

const CANAL_LABELS: Record<string, string> = {
  VIRTUEL: "Visioconférence",
  PRESENTIEL: "Présentiel",
  HYBRIDE: "Hybride",
};

const SKILL_SUGGESTIONS = [
  "Développement Web & Mobile",
  "Gestion de projet",
  "Business Model & Stratégie",
  "Recherche de financement",
  "Marketing Digital",
  "Prise de parole & Pitch",
  "Comptabilité & Finance",
  "Management d'équipe",
];

const NEED_SUGGESTIONS = [
  "Conseil stratégique",
  "Revue de code technique",
  "Mise en réseau professionnelle",
  "Validation d'idée de startup",
  "Préparation aux entretiens",
  "Recherche de débouchés",
];

const CONSTRAINT_SUGGESTIONS = [
  "Connexion Internet faible débit",
  "Mobilité géographique limitée",
  "Horaires variables ou décalés",
  "Accès smartphone uniquement",
  "Besoin d'aménagements spécifiques",
];

function findOptionLabel(
  options: Array<{ value: string; label: string }>,
  value: string
): string {
  return options.find((opt) => opt.value === value)?.label || value || "Non renseigné";
}

export function DiagnosticWizard({
  initialDiagnostic = null,
  initialRecommendations = [],
}: DiagnosticWizardProps) {
  const router = useRouter();
  const hasCompletedDiagnostic = Boolean(initialDiagnostic?.isCompleted);

  // Étape actuelle : 1 à 4 (formulaire), 5 (synthèse du besoin & recommandations)
  const [step, setStep] = useState(hasCompletedDiagnostic ? 5 : 1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<DiagnosticRecommendation[]>(
    initialRecommendations
  );

  // Données du formulaire (pré-remplies si un diagnostic réel existe déjà en base)
  const [formData, setFormData] = useState({
    situation: initialDiagnostic?.situation ?? "",
    niveau: initialDiagnostic?.niveau ?? "",
    domaine: initialDiagnostic?.domaine ?? "",
    secteur: initialDiagnostic?.secteur ?? "",
    objectifPrincipal: initialDiagnostic?.objectifPrincipal ?? "",
    competences: initialDiagnostic?.competences ?? ([] as string[]),
    besoins: initialDiagnostic?.besoins ?? ([] as string[]),
    contraintes: initialDiagnostic?.contraintes ?? ([] as string[]),
    typeAccompagnement: initialDiagnostic?.typeAccompagnement ?? "",
    disponibilite: initialDiagnostic?.disponibilite ?? "",
    preferenceMentoring: initialDiagnostic?.preferenceMentoring ?? "",
  });

  const [customSkill, setCustomSkill] = useState("");
  const [customConstraint, setCustomConstraint] = useState("");

  const toggleSkill = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      competences: prev.competences.includes(skill)
        ? prev.competences.filter((s) => s !== skill)
        : [...prev.competences, skill],
    }));
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (trimmed && !formData.competences.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        competences: [...prev.competences, trimmed],
      }));
      setCustomSkill("");
    }
  };

  const toggleNeed = (need: string) => {
    setFormData((prev) => ({
      ...prev,
      besoins: prev.besoins.includes(need)
        ? prev.besoins.filter((n) => n !== need)
        : [...prev.besoins, need],
    }));
  };

  const toggleConstraint = (constraint: string) => {
    setFormData((prev) => ({
      ...prev,
      contraintes: prev.contraintes.includes(constraint)
        ? prev.contraintes.filter((c) => c !== constraint)
        : [...prev.contraintes, constraint],
    }));
  };

  const addCustomConstraint = () => {
    const trimmed = customConstraint.trim();
    if (trimmed && !formData.contraintes.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        contraintes: [...prev.contraintes, trimmed],
      }));
      setCustomConstraint("");
    }
  };

  const goToStep2 = () => {
    const check = diagnosticStep1Schema.safeParse({
      situation: formData.situation,
      niveau: formData.niveau,
    });
    if (!check.success) {
      setErrorMessage(getFirstZodError(check.error));
      return;
    }
    setErrorMessage(null);
    setStep(2);
  };

  const goToStep3 = () => {
    const check = diagnosticStep2Schema.safeParse({
      domaine: formData.domaine,
      secteur: formData.secteur,
    });
    if (!check.success) {
      setErrorMessage(getFirstZodError(check.error));
      return;
    }
    setErrorMessage(null);
    setStep(3);
  };

  const goToStep4 = () => {
    const check = diagnosticStep3Schema.safeParse({
      objectifPrincipal: formData.objectifPrincipal,
      competences: formData.competences,
      besoins: formData.besoins,
    });
    if (!check.success) {
      setErrorMessage(getFirstZodError(check.error));
      return;
    }
    setErrorMessage(null);
    setStep(4);
  };

  const handleSubmit = async () => {
    const parsed = diagnosticSchema.safeParse(formData);
    if (!parsed.success) {
      setErrorMessage(getFirstZodError(parsed.error));
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await submitDiagnosticAction(parsed.data);

      if (!res.success) {
        setErrorMessage(res.error || "Une erreur est survenue.");
        setIsSubmitting(false);
        return;
      }

      if (res.data?.topRecommendations) {
        setRecommendations(res.data.topRecommendations);
      }
      setStep(5);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Erreur de connexion."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const allDisplayedSkills = Array.from(
    new Set([...SKILL_SUGGESTIONS, ...formData.competences])
  );
  const allDisplayedConstraints = Array.from(
    new Set([...CONSTRAINT_SUGGESTIONS, ...formData.contraintes])
  );

  return (
    <div className="max-w-3xl w-full mx-auto bg-white rounded-3xl p-6 sm:p-10 border border-border shadow-md space-y-8">
      {/* Barre de progression des étapes */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
          <span className="flex items-center gap-1.5 text-primary">
            <Compass className="h-4 w-4" />
            <span>
              {step === 5
                ? "Synthèse du diagnostic & recommandations"
                : `Étape ${step} sur 4`}
            </span>
          </span>
          <span>
            {step === 5
              ? "100% complété"
              : `${Math.round((step / 4) * 100)}% complété`}
          </span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-secondary transition-all duration-300 rounded-full"
            style={{ width: `${Math.min(100, (step / 4) * 100)}%` }}
          />
        </div>
      </div>

      {hasCompletedDiagnostic && step <= 4 && (
        <div className="p-3.5 rounded-xl bg-secondary/10 text-secondary text-xs font-medium border border-secondary/20 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Votre diagnostic enregistré a été chargé. Ajustez vos réponses pour recalculer le matching.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              setStep(5);
            }}
            className="underline font-bold shrink-0"
          >
            Voir ma synthèse actuelle
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-destructive/10 text-destructive text-xs font-medium border border-destructive/20">
          {errorMessage}
        </div>
      )}

      {/* Étape 1 : Situation & Niveau */}
      {step === 1 && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-secondary" />
              <span>Votre situation actuelle &amp; maturité</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Afin de calibrer votre accompagnement, précisez votre statut.
            </p>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-foreground">
              Situation professionnelle
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SITUATION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, situation: opt.value })}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    formData.situation === opt.value
                      ? "border-secondary bg-secondary/5 ring-1 ring-secondary"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <p className="text-xs font-bold text-foreground">{opt.label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-foreground">
              Niveau d&apos;expérience global
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {NIVEAU_OPTIONS.map((lvl) => (
                <button
                  key={lvl.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, niveau: lvl.value })}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    formData.niveau === lvl.value
                      ? "border-secondary bg-secondary/5 font-semibold text-secondary"
                      : "border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <p className="text-xs">{lvl.label}</p>
                  <p className="text-[10px] text-muted-foreground">{lvl.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="button"
              onClick={goToStep2}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-secondary text-white text-xs font-semibold hover:bg-secondary/90 transition-colors"
            >
              <span>Continuer</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Étape 2 : Domaine & Secteur */}
      {step === 2 && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-secondary" />
              <span>Domaine &amp; Secteur d&apos;activité visé</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Permet au moteur de matching d&apos;identifier les mentors de votre écosystème.
            </p>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-foreground">Grand domaine</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DOMAINE_OPTIONS.map((dom) => (
                <button
                  key={dom.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, domaine: dom.value })}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    formData.domaine === dom.value
                      ? "border-secondary bg-secondary/5 ring-1 ring-secondary"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <p className="text-xs font-bold text-foreground">{dom.label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{dom.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground">
              Secteur ou métier précis
            </label>
            <input
              type="text"
              value={formData.secteur}
              onChange={(e) => setFormData({ ...formData, secteur: e.target.value })}
              placeholder="Ex. EdTech, Fintech, Agro-transformation, Énergie solaire..."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-secondary/40"
            />
          </div>

          <div className="flex justify-between pt-4">
            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setStep(1);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Précédent</span>
            </button>
            <button
              type="button"
              onClick={goToStep3}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-secondary text-white text-xs font-semibold hover:bg-secondary/90 transition-colors"
            >
              <span>Continuer</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Étape 3 : Objectif principal & Compétences cibles */}
      {step === 3 && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Target className="h-5 w-5 text-secondary" />
              <span>Votre objectif &amp; vos besoins</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Indiquez ce sur quoi vous souhaitez être accompagné en priorité.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground">
              Quel est votre objectif prioritaire à atteindre dans ce parcours ? *
            </label>
            <textarea
              rows={3}
              value={formData.objectifPrincipal}
              onChange={(e) =>
                setFormData({ ...formData, objectifPrincipal: e.target.value })
              }
              placeholder="Décrivez votre objectif principal..."
              className="w-full p-3 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-secondary/40"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-foreground">
              Compétences cibles recherchées
            </label>
            <div className="flex flex-wrap gap-2">
              {allDisplayedSkills.map((skill) => {
                const selected = formData.competences.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      selected
                        ? "bg-secondary text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {skill} {selected && "✓"}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" && (e.preventDefault(), addCustomSkill())
                }
                placeholder="Ajouter une autre compétence..."
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-secondary/40"
              />
              <button
                type="button"
                onClick={addCustomSkill}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-xs font-semibold rounded-xl text-slate-700"
              >
                Ajouter
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-foreground">
              Besoins prioritaires
            </label>
            <div className="flex flex-wrap gap-2">
              {NEED_SUGGESTIONS.map((need) => {
                const selected = formData.besoins.includes(need);
                return (
                  <button
                    key={need}
                    type="button"
                    onClick={() => toggleNeed(need)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      selected
                        ? "bg-primary text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {need} {selected && "✓"}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setStep(2);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Précédent</span>
            </button>
            <button
              type="button"
              onClick={goToStep4}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-secondary text-white text-xs font-semibold hover:bg-secondary/90 transition-colors"
            >
              <span>Continuer</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Étape 4 : Format de mentoring, Disponibilités & Contraintes */}
      {step === 4 && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Calendar className="h-5 w-5 text-secondary" />
              <span>Modalités, Disponibilités &amp; Contraintes</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Ajustez vos préférences de format, de créneaux et précisez vos éventuelles contraintes.
            </p>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-foreground">
              Type d&apos;accompagnement souhaité
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { value: "INDIVIDUEL", label: "Individuel (1:1)" },
                { value: "COLLECTIF", label: "Collectif (groupes)" },
                { value: "LES_DEUX", label: "Les deux" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, typeAccompagnement: opt.value })
                  }
                  className={`p-3 rounded-xl border text-center transition-all ${
                    formData.typeAccompagnement === opt.value
                      ? "border-secondary bg-secondary/5 font-semibold text-secondary"
                      : "border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <p className="text-xs">{opt.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-foreground">
              Créneaux horaires disponibles
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { value: "SEMAINE", label: "En semaine" },
                { value: "SOIR", label: "En soirée" },
                { value: "WEEKEND", label: "Le week-end" },
                { value: "FLEXIBLE", label: "Très flexible" },
              ].map((disp) => (
                <button
                  key={disp.value}
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, disponibilite: disp.value })
                  }
                  className={`p-3 rounded-xl border text-center transition-all ${
                    formData.disponibilite === disp.value
                      ? "border-secondary bg-secondary/5 font-semibold text-secondary"
                      : "border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <p className="text-xs">{disp.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-foreground">
              Canal de mentoring préféré
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { value: "VIRTUEL", label: "Visioconférence" },
                { value: "PRESENTIEL", label: "Présentiel" },
                { value: "HYBRIDE", label: "Hybride" },
              ].map((fmt) => (
                <button
                  key={fmt.value}
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, preferenceMentoring: fmt.value })
                  }
                  className={`p-3 rounded-xl border text-center transition-all ${
                    formData.preferenceMentoring === fmt.value
                      ? "border-secondary bg-secondary/5 font-semibold text-secondary"
                      : "border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <p className="text-xs">{fmt.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Contraintes éventuelles à prendre en compte (optionnel)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {allDisplayedConstraints.map((constraint) => {
                const selected = formData.contraintes.includes(constraint);
                return (
                  <button
                    key={constraint}
                    type="button"
                    onClick={() => toggleConstraint(constraint)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      selected
                        ? "bg-amber-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {constraint} {selected && "✓"}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customConstraint}
                onChange={(e) => setCustomConstraint(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" &&
                  (e.preventDefault(), addCustomConstraint())
                }
                placeholder="Préciser une autre contrainte (horaires, réseau, mobilité...)"
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-secondary/40"
              />
              <button
                type="button"
                onClick={addCustomConstraint}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-xs font-semibold rounded-xl text-slate-700"
              >
                Ajouter
              </button>
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Précédent</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-secondary text-white text-xs font-bold hover:bg-secondary/90 transition-colors shadow-md disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Recherche des meilleurs mentors...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Valider et voir mes mentors</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Étape 5 : Synthèse du Profil de Besoin (F04) & Mentors Recommandés (F05) */}
      {step === 5 && (
        <div className="space-y-6 animate-in zoom-in-95 duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-secondary/15 text-secondary">
                <Handshake className="h-3.5 w-3.5" />
                Diagnostic validé
              </span>
              <h2 className="text-2xl font-extrabold text-foreground">
                Votre profil de besoin &amp; mentors recommandés
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setStep(1);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-border text-foreground hover:bg-slate-50 self-start sm:self-auto"
            >
              <PencilLine className="h-3.5 w-3.5" />
              <span>Modifier mes réponses</span>
            </button>
          </div>

          {/* Synthèse structurée du diagnostic (Critères d'acceptation F04) */}
          <section className="rounded-2xl border border-secondary/25 bg-secondary/5 p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                Synthèse du besoin identifié
              </p>
              <p className="text-sm font-bold text-foreground">
                {formData.objectifPrincipal || "Objectif non renseigné"}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-white p-3 border border-border/70 space-y-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Domaine &amp; Secteur
                </span>
                <p className="font-bold text-foreground">
                  {findOptionLabel(DOMAINE_OPTIONS, formData.domaine)}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {formData.secteur}
                </p>
              </div>

              <div className="rounded-xl bg-white p-3 border border-border/70 space-y-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Niveau &amp; Situation
                </span>
                <p className="font-bold text-foreground">
                  {findOptionLabel(NIVEAU_OPTIONS, formData.niveau)}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {findOptionLabel(SITUATION_OPTIONS, formData.situation)}
                </p>
              </div>

              <div className="rounded-xl bg-white p-3 border border-border/70 space-y-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Accompagnement souhaité
                </span>
                <p className="font-bold text-foreground">
                  {ACCOMPAGNEMENT_LABELS[formData.typeAccompagnement] ||
                    formData.typeAccompagnement}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {CANAL_LABELS[formData.preferenceMentoring] ||
                    formData.preferenceMentoring}
                </p>
              </div>

              <div className="rounded-xl bg-white p-3 border border-border/70 space-y-0.5">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Disponibilités
                </span>
                <p className="font-bold text-foreground">
                  {DISPONIBILITE_LABELS[formData.disponibilite] ||
                    formData.disponibilite}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {formData.contraintes.length > 0
                    ? `${formData.contraintes.length} contrainte(s) signalée(s)`
                    : "Aucune contrainte particulière"}
                </p>
              </div>
            </div>

            {(formData.competences.length > 0 ||
              formData.besoins.length > 0 ||
              formData.contraintes.length > 0) && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {formData.competences.map((skill) => (
                  <span
                    key={`skill-${skill}`}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white border border-secondary/30 text-secondary"
                  >
                    {skill}
                  </span>
                ))}
                {formData.besoins.map((need) => (
                  <span
                    key={`need-${need}`}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white border border-primary/30 text-primary"
                  >
                    {need}
                  </span>
                ))}
                {formData.contraintes.map((constraint) => (
                  <span
                    key={`constraint-${constraint}`}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 border border-amber-200 text-amber-800"
                  >
                    {constraint}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Liste des mentors recommandés (F05) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">
                Mentors recommandés pour vous ({recommendations.length})
              </h3>
              <button
                type="button"
                onClick={() => router.push(ROUTES.BENEFICIARY.MENTORS)}
                className="text-xs font-semibold text-secondary hover:underline"
              >
                Explorer tout le catalogue
              </button>
            </div>

            {recommendations.length > 0 ? (
              recommendations.map((mentor) => {
                const safePhoto = sanitizeExternalUrl(mentor.photoUrl);
                return (
                  <div
                    key={mentor.mentorId}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-secondary/60 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      {safePhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={safePhoto}
                          alt={`${mentor.prenom} ${mentor.nom}`}
                          className="w-12 h-12 rounded-full object-cover shrink-0 border border-secondary/30"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-secondary/20 text-secondary font-bold text-sm flex items-center justify-center shrink-0 border border-secondary/30">
                          {mentor.prenom?.[0]}
                          {mentor.nom?.[0]}
                        </div>
                      )}
                      <div className="min-w-0 space-y-1 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-foreground truncate">
                            {mentor.prenom} {mentor.nom}
                          </p>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent/25 text-accent-foreground">
                            ★ {mentor.scoreTotal}% compatible
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {mentor.fonction} · {mentor.organisation}
                        </p>
                        <p className="text-xs text-secondary font-medium leading-relaxed">
                          {mentor.justification}
                        </p>
                        {mentor.detailsScores && (
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] text-muted-foreground">
                            <span className="px-2 py-0.5 rounded-md bg-white border border-border">
                              Expertise {mentor.detailsScores.expertiseScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white border border-border">
                              Objectif {mentor.detailsScores.objectiveScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white border border-border">
                              Secteur {mentor.detailsScores.sectorScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white border border-border">
                              Dispo {mentor.detailsScores.availabilityScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white border border-border">
                              Langue {mentor.detailsScores.languageScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white border border-border">
                              Format {mentor.detailsScores.formatScore}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          ROUTES.BENEFICIARY.MENTOR_DETAIL(mentor.mentorProfileId)
                        )
                      }
                      className="shrink-0 w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold bg-secondary text-white hover:bg-secondary/90 transition-colors"
                    >
                      Voir le profil
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="p-6 rounded-2xl bg-slate-50 text-center text-xs text-muted-foreground">
                Votre diagnostic a été enregistré ! Les mentors correspondant à vos critères apparaîtront dès leur validation.
              </div>
            )}
          </section>

          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => router.push("/dashboard/beneficiaire")}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-xs font-bold text-white bg-secondary hover:bg-secondary/90 shadow-md transition-all"
            >
              <span>Accéder à mon espace bénéficiaire</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
