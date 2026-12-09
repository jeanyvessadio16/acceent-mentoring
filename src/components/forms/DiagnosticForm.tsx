"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Target,
} from "lucide-react";

import {
  submitDiagnosticAction,
  type DiagnosticRecommendation,
} from "@/lib/actions/diagnostic";
import { getFirstZodError } from "@/lib/schemas/common";
import {
  diagnosticSchema,
  diagnosticStep1Schema,
  diagnosticStep2Schema,
  diagnosticStep3Schema,
} from "@/lib/schemas/diagnostic";

export interface DiagnosticFormValues {
  situation: string;
  niveau: string;
  domaine: string;
  secteur: string;
  objectifPrincipal: string;
  competences: string[];
  besoins: string[];
  contraintes: string[];
  typeAccompagnement: string;
  disponibilite: string;
  preferenceMentoring: string;
}

export interface DiagnosticFormProps {
  initialData: DiagnosticFormValues;
  step: number;
  onStepChange: (step: number) => void;
  onCompleted: (
    data: DiagnosticFormValues,
    recommendations: DiagnosticRecommendation[]
  ) => void;
  onError?: (message: string | null) => void;
}

export const DIAGNOSTIC_SITUATION_OPTIONS = [
  {
    value: "ETUDIANT",
    label: "Étudiant(e)",
    desc: "En fin de cycle ou université",
  },
  {
    value: "EN_RECHERCHE",
    label: "En recherche d'emploi",
    desc: "En quête d'une première opportunité",
  },
  {
    value: "PORT_PROJET",
    label: "Porteur de projet / Entrepreneur",
    desc: "Création ou développement d'entreprise",
  },
  {
    value: "RECONVERSION",
    label: "En reconversion professionnelle",
    desc: "Transition vers un nouveau métier",
  },
  {
    value: "SALARIE",
    label: "Professionnel en activité",
    desc: "Volonté de monter en compétences",
  },
];

export const DIAGNOSTIC_NIVEAU_OPTIONS = [
  { value: "DEBUTANT", label: "Débutant", desc: "0 à 1 an" },
  { value: "INTERMEDIAIRE", label: "Intermédiaire", desc: "1 à 3 ans" },
  { value: "AVANCE", label: "Avancé", desc: "+ de 3 ans" },
];

export const DIAGNOSTIC_DOMAINE_OPTIONS = [
  {
    value: "NUMERIQUE",
    label: "Numérique & Technologies",
    desc: "Dév, Data, IA, Cybersécurité, Design",
  },
  {
    value: "AGRIBUSINESS",
    label: "Agrobusiness & Élevage",
    desc: "Agriculture durable, transformation",
  },
  {
    value: "ENERGIE",
    label: "Énergies & Environnement",
    desc: "Solaire, climat, développement durable",
  },
  {
    value: "SERVICES",
    label: "Services, Finance & Gestion",
    desc: "Comptabilité, marketing, logistique",
  },
  {
    value: "ARTISANAT",
    label: "Industrie & Artisanat",
    desc: "Production locale, textile, mécanique",
  },
];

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

export function DiagnosticForm({
  initialData,
  step,
  onStepChange,
  onCompleted,
  onError,
}: DiagnosticFormProps) {
  const [formData, setFormData] = useState<DiagnosticFormValues>(initialData);
  const [customSkill, setCustomSkill] = useState("");
  const [customConstraint, setCustomConstraint] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  function setError(message: string | null) {
    setLocalError(message);
    onError?.(message);
  }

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
      setError(getFirstZodError(check.error));
      return;
    }
    setError(null);
    onStepChange(2);
  };

  const goToStep3 = () => {
    const check = diagnosticStep2Schema.safeParse({
      domaine: formData.domaine,
      secteur: formData.secteur,
    });
    if (!check.success) {
      setError(getFirstZodError(check.error));
      return;
    }
    setError(null);
    onStepChange(3);
  };

  const goToStep4 = () => {
    const check = diagnosticStep3Schema.safeParse({
      objectifPrincipal: formData.objectifPrincipal,
      competences: formData.competences,
      besoins: formData.besoins,
    });
    if (!check.success) {
      setError(getFirstZodError(check.error));
      return;
    }
    setError(null);
    onStepChange(4);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = diagnosticSchema.safeParse(formData);
    if (!parsed.success) {
      setError(getFirstZodError(parsed.error));
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const res = await submitDiagnosticAction(parsed.data);

      if (!res.success) {
        setError(res.error || "Une erreur est survenue.");
        setIsSubmitting(false);
        return;
      }

      onCompleted(formData, res.data?.topRecommendations ?? []);
    } catch (err: unknown) {
      setError(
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
    <form onSubmit={handleSubmit} noValidate>
      {localError && !onError && (
        <div className="mb-4 p-3.5 rounded-xl bg-destructive/10 text-destructive text-xs font-medium border border-destructive/20">
          {localError}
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
              Situation professionnelle{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DIAGNOSTIC_SITUATION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, situation: opt.value })
                  }
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    formData.situation === opt.value
                      ? "border-secondary bg-secondary/5 ring-1 ring-secondary"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <p className="text-xs font-bold text-foreground">{opt.label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-foreground">
              Niveau d&apos;expérience global{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {DIAGNOSTIC_NIVEAU_OPTIONS.map((lvl) => (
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
            <label className="text-xs font-semibold text-foreground">
              Grand domaine{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DIAGNOSTIC_DOMAINE_OPTIONS.map((dom) => (
                <button
                  key={dom.value}
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, domaine: dom.value })
                  }
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    formData.domaine === dom.value
                      ? "border-secondary bg-secondary/5 ring-1 ring-secondary"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <p className="text-xs font-bold text-foreground">{dom.label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {dom.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground">
              Secteur ou métier précis{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
            <input
              type="text"
              value={formData.secteur}
              onChange={(e) =>
                setFormData({ ...formData, secteur: e.target.value })
              }
              placeholder="Ex. EdTech, Fintech, Agro-transformation, Énergie solaire..."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-secondary/40"
            />
          </div>

          <div className="flex justify-between pt-4">
            <button
              type="button"
              onClick={() => {
                setError(null);
                onStepChange(1);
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
              Quel est votre objectif prioritaire à atteindre dans ce parcours ?{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
            <textarea
              rows={3}
              value={formData.objectifPrincipal}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  objectifPrincipal: e.target.value,
                })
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
                setError(null);
                onStepChange(2);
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
              Type d&apos;accompagnement souhaité{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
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
              Créneaux horaires disponibles{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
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
              Canal de mentoring préféré{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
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
              onClick={() => {
                setError(null);
                onStepChange(3);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Précédent</span>
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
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
    </form>
  );
}
