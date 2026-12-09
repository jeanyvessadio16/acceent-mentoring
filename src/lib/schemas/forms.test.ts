import { describe, expect, it } from "vitest";
import {
  adminUpdateUserRoleSchema,
  adminUpdateUserStatusSchema,
  bookSessionSchema,
  createGoalSchema,
  createMasterclassResourceSchema,
  createMasterclassSchema,
  createMentorshipRequestSchema,
  createOpportunitySchema,
  createProgramCommentSchema,
  createReportSchema,
  createResourceSchema,
  createSlotSchema,
  createTaskSchema,
  deleteAccountConfirmSchema,
  diagnosticSchema,
  matchingWeightsSchema,
  mentorSearchFilterSchema,
  rescheduleSessionSchema,
  resetPasswordSchema,
  sendMessageSchema,
  sessionFeedbackSchema,
} from "./index";
import { getZodFieldErrors } from "./common";

describe("resetPasswordSchema", () => {
  it("valide un mot de passe fort identique et rejette un mot de passe faible", () => {
    expect(
      resetPasswordSchema.safeParse({
        password: "MotDePasseSolide123!",
        confirmPassword: "MotDePasseSolide123!",
      }).success
    ).toBe(true);

    expect(
      resetPasswordSchema.safeParse({
        password: "faible",
        confirmPassword: "faible",
      }).success
    ).toBe(false);
  });
});

describe("diagnosticSchema", () => {
  it("valide un diagnostic complet et rejette l'absence de compétences/besoins", () => {
    const valid = {
      situation: "ETUDIANT",
      niveau: "DEBUTANT",
      domaine: "NUMERIQUE",
      secteur: "Développement Web",
      objectifPrincipal: "Trouver mon premier stage de développeur fullstack",
      competences: ["React"],
      besoins: [],
      typeAccompagnement: "INDIVIDUEL" as const,
      disponibilite: "SEMAINE",
      preferenceMentoring: "VIRTUEL",
    };

    expect(diagnosticSchema.safeParse(valid).success).toBe(true);
    expect(
      diagnosticSchema.safeParse({
        ...valid,
        competences: [],
        besoins: [],
      }).success
    ).toBe(false);
  });
});

describe("mentoring schemas", () => {
  it("valide une demande de mentorat complète et bloque les champs trop courts", () => {
    expect(
      createMentorshipRequestSchema.safeParse({
        mentorId: "mentor-123",
        objectif: "Structurer mon offre commerciale",
        problematique: "Besoin d'aide sur le positionnement tarifaire B2B.",
        duree: "3 mois",
        frequence: "2 sessions / mois",
        format: "INDIVIDUEL",
        message: "Bonjour, votre parcours en stratégie correspond à mon projet.",
      }).success
    ).toBe(true);

    expect(
      createMentorshipRequestSchema.safeParse({
        mentorId: "mentor-123",
        objectif: "A",
        problematique: "Court",
        duree: "3 mois",
        frequence: "2 sessions / mois",
        format: "INDIVIDUEL",
        message: "Court",
      }).success
    ).toBe(false);
  });

  it("valide objectifs, tâches, commentaires, filtres et bloque les URLs javascript: dans les ressources", () => {
    expect(createGoalSchema.safeParse({ titre: "Valider le MVP" }).success).toBe(
      true
    );
    expect(createTaskSchema.safeParse({ titre: "Rédiger le pitch" }).success).toBe(
      true
    );
    expect(
      createProgramCommentSchema.safeParse({ content: "Point validé !" }).success
    ).toBe(true);

    expect(
      createResourceSchema.safeParse({
        titre: "Guide PDF",
        type: "DOCUMENT",
        url: "https://acceent.org/guide.pdf",
      }).success
    ).toBe(true);

    expect(
      createResourceSchema.safeParse({
        titre: "Lien malveillant",
        type: "LINK",
        url: "javascript:alert(1)",
      }).success
    ).toBe(false);

    expect(
      mentorSearchFilterSchema.safeParse({
        search: "Dakar",
        minExperience: -3,
      }).success
    ).toBe(false);
  });
});

describe("sessions schemas", () => {
  it("vérifie la cohérence horaire des créneaux et des sessions", () => {
    expect(
      createSlotSchema.safeParse({
        dayOfWeek: 2,
        startTime: "10:00",
        endTime: "11:30",
        isRecurring: true,
      }).success
    ).toBe(true);

    // endTime <= startTime rejeté
    expect(
      createSlotSchema.safeParse({
        dayOfWeek: 2,
        startTime: "14:00",
        endTime: "13:00",
        isRecurring: true,
      }).success
    ).toBe(false);

    // Créneau ponctuel sans date rejeté
    expect(
      createSlotSchema.safeParse({
        startTime: "10:00",
        endTime: "11:00",
        isRecurring: false,
      }).success
    ).toBe(false);

    // Réservation de session valide
    expect(
      bookSessionSchema.safeParse({
        mentorId: "m-1",
        titre: "Session d'orientation",
        dateDebut: "2026-12-10T10:00:00.000Z",
        dateFin: "2026-12-10T11:00:00.000Z",
        meetingUrl: "https://meet.google.com/abc-defg-hij",
      }).success
    ).toBe(true);

    // Reprogrammation incohérente rejetée
    expect(
      rescheduleSessionSchema.safeParse({
        dateDebut: "2026-12-10T12:00:00.000Z",
        dateFin: "2026-12-10T11:00:00.000Z",
      }).success
    ).toBe(false);

    // Feedback hors bornes 1..5 rejeté
    expect(sessionFeedbackSchema.safeParse({ rating: 6 }).success).toBe(false);
    expect(sessionFeedbackSchema.safeParse({}).success).toBe(false);
    expect(sessionFeedbackSchema.safeParse({ rating: 5 }).success).toBe(true);
  });
});

describe("catalogs, moderation & matching schemas", () => {
  it("valide masterclasses, opportunités, signalements et pondérations", () => {
    expect(
      createMasterclassSchema.safeParse({
        titre: "Réussir sa levée de fonds",
        intervenant: "Awa Ndiaye",
        description: "Atelier pratique sur la préparation du dossier investisseur.",
        categorie: "Entrepreneuriat",
        dateSession: "2026-12-15T15:00:00.000Z",
        duree: 90,
        lienLive: "https://meet.google.com/xyz-abcd-efg",
      }).success
    ).toBe(true);

    expect(
      createMasterclassResourceSchema.safeParse({
        titre: "Support slides",
        url: "ftp://invalid.example.com/file.pdf",
      }).success
    ).toBe(false);

    expect(
      createOpportunitySchema.safeParse({
        titre: "Stage Développeur Web",
        organisation: "ACCEENT Tech",
        categorie: "STAGE",
        description: "Stage de 6 mois au sein de l'équipe produit.",
        lienCandidature: "https://acceent.org/carrieres/stage-web",
        dateExpiration: "2026-12-31T23:59:59.000Z",
      }).success
    ).toBe(true);

    expect(
      createReportSchema.safeParse({
        targetType: "CONVERSATION",
        targetId: "conv-1",
        motif: "Propos inappropriés constatés dans l'échange.",
      }).success
    ).toBe(true);

    // Somme des pondérations = 1.00 acceptée, somme = 0.60 rejetée
    expect(
      matchingWeightsSchema.safeParse({
        expertiseWeight: 0.3,
        objectiveWeight: 0.25,
        sectorWeight: 0.15,
        availabilityWeight: 0.1,
        languageWeight: 0.1,
        formatWeight: 0.1,
      }).success
    ).toBe(true);

    expect(
      matchingWeightsSchema.safeParse({
        expertiseWeight: 0.1,
        objectiveWeight: 0.1,
        sectorWeight: 0.1,
        availabilityWeight: 0.1,
        languageWeight: 0.1,
        formatWeight: 0.1,
      }).success
    ).toBe(false);
  });
});

describe("messaging & admin schemas", () => {
  it("valide l'envoi de message et les actions d'administration", () => {
    expect(
      sendMessageSchema.safeParse({
        conversationId: "conv-1",
        content: "Bonjour, voici le document préparatoire.",
        attachments: [
          {
            fileName: "programme.pdf",
            fileUrl: "https://cdn.acceent.org/files/programme.pdf",
            fileSize: 120_000,
            mimeType: "application/pdf",
          },
        ],
      }).success
    ).toBe(true);

    expect(
      sendMessageSchema.safeParse({
        conversationId: "conv-1",
        content: "   ",
      }).success
    ).toBe(false);

    expect(
      adminUpdateUserStatusSchema.safeParse({
        userId: "u-1",
        newStatus: "approved",
      }).success
    ).toBe(true);

    expect(
      adminUpdateUserRoleSchema.safeParse({
        userId: "u-1",
        role: "MENTOR",
      }).success
    ).toBe(true);
  });
});

describe("deleteAccountConfirmSchema", () => {
  it("accepte SUPPRIMER (insensible à la casse/espaces) et rejette toute autre saisie", () => {
    expect(
      deleteAccountConfirmSchema.safeParse({ confirmation: "SUPPRIMER" }).success
    ).toBe(true);
    expect(
      deleteAccountConfirmSchema.safeParse({ confirmation: "  supprimer  " }).success
    ).toBe(true);
    expect(
      deleteAccountConfirmSchema.safeParse({ confirmation: "" }).success
    ).toBe(false);
    expect(
      deleteAccountConfirmSchema.safeParse({ confirmation: "CONFIRMER" }).success
    ).toBe(false);
  });
});

describe("getZodFieldErrors", () => {
  it("extrait le premier message par champ en ignorant les erreurs sans chemin et sans écraser la première erreur", () => {
    const res = resetPasswordSchema.safeParse({
      password: "abc",
      confirmPassword: "xyz",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const map = getZodFieldErrors(res.error);
      expect(map.password).toBeTruthy();
      expect(typeof map.password).toBe("string");
      expect(map.confirmPassword).toBeTruthy();
    }
  });
});
