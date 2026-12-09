import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import * as Forms from "./index";

describe("Centralisation des formulaires dans src/components/forms", () => {
  it("exporte tous les composants de formulaires de la plateforme", () => {
    const expectedFormNames = [
      // Authentification (5)
      "LoginForm",
      "RegisterForm",
      "ForgotPasswordForm",
      "ResetPasswordForm",
      "VerifyOtpForm",
      // Catalogues (5)
      "CreateOpportunityForm",
      "CreateMasterclassForm",
      "MasterclassVisualForm",
      "MasterclassLinksForm",
      "MasterclassResourceForm",
      // Administration & Modération (4)
      "MatchingWeightsForm",
      "AdminReportDecisionForm",
      "ReportForm",
      "AdminUserRoleForm",
      // Mentoring, Parcours & Recherche (8)
      "MentorshipRequestForm",
      "RespondMentorshipRequestForm",
      "ProgramGoalForm",
      "ProgramTaskForm",
      "ProgramResourceForm",
      "ProgramCommentForm",
      "MentorSearchFilterForm",
      "MatchingFilterForm",
      // Sessions & Messagerie (7)
      "BookSessionForm",
      "CreateAvailabilitySlotForm",
      "RescheduleSessionForm",
      "SessionFeedbackForm",
      "CompleteSessionForm",
      "SessionVisualForm",
      "SendMessageForm",
      // Profil, Paramètres & Diagnostic (4)
      "ChangePasswordForm",
      "DeleteAccountConfirmForm",
      "DiagnosticForm",
      "UserProfileForm",
    ] as const;

    for (const name of expectedFormNames) {
      expect(Forms[name]).toBeTypeOf("function");
    }
    expect(Object.keys(Forms).length).toBe(expectedFormNames.length);
  });
});
