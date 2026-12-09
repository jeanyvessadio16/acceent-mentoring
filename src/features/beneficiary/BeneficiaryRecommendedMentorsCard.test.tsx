import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/lib/actions/mentoring", () => ({
  getMatchingRecommendationsAction: vi.fn(),
  recalculateMatchingAction: vi.fn(),
}));

vi.mock("@/lib/actions/admin", () => ({
  updateMatchingWeightsAction: vi.fn().mockResolvedValue({ ok: true }),
}));

import { BeneficiaryRecommendedMentorsCard } from "./BeneficiaryRecommendedMentorsCard";
import { AdminMatchingWeightsCard } from "@/features/administration/AdminMatchingWeightsCard";

describe("Conformité F05 — Recommandations & Pondérations Admin", () => {
  it("affiche la justification explicite et les sous-scores sur chaque mentor recommandé", () => {
    render(
      <BeneficiaryRecommendedMentorsCard
        mentors={[
          {
            id: "mp-1",
            mentorId: "u-1",
            nom: "Diallo",
            prenom: "Awa",
            fonction: "Directrice Financière",
            organisation: "FinAfrique",
            expertises: ["Finance", "Entrepreneuriat"],
            anneesExperience: 9,
            isAvailable: true,
            scoreTotal: 91.5,
            detailsScores: {
              expertiseScore: 95,
              objectiveScore: 90,
              sectorScore: 100,
              availabilityScore: 85,
              languageScore: 100,
              formatScore: 80,
            },
            justification:
              "Correspondance très forte : expertise en Finance, Entrepreneuriat + 9 ans d'expérience dans votre secteur.",
          },
        ]}
      />
    );

    expect(screen.getByText("Awa Diallo")).toBeInTheDocument();
    expect(screen.getByText("91.5% compatible")).toBeInTheDocument();
    expect(
      screen.getByText(/Correspondance très forte : expertise en Finance/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Expertise 95%")).toBeInTheDocument();
    expect(screen.getByText("Secteur 100%")).toBeInTheDocument();
  });

  it("vérifie que la somme des pondérations admin vaut 100 % avant d'autoriser l'enregistrement", () => {
    render(
      <AdminMatchingWeightsCard
        initialWeights={{
          expertiseWeight: 0.3,
          objectiveWeight: 0.25,
          sectorWeight: 0.15,
          availabilityWeight: 0.1,
          languageWeight: 0.1,
          formatWeight: 0.1,
        }}
      />
    );

    expect(screen.getByText("Total : 100 %")).toBeInTheDocument();
    const saveBtn = screen.getByRole("button", {
      name: /Enregistrer les pondérations/i,
    });
    expect(saveBtn).not.toBeDisabled();

    const expertiseInput = screen.getByLabelText(
      /^Expertise & expérience\s*\*?$/i
    );
    fireEvent.change(expertiseInput, { target: { value: "40" } });

    expect(screen.getByText("Total : 110 %")).toBeInTheDocument();
    expect(saveBtn).toBeDisabled();
  });
});
