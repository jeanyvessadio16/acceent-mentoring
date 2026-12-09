import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} />,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import AppError from "./error";
import {
  formatMasterclassStatus,
  formatOpportunityStatus,
  formatReportStatus,
} from "@/lib/utils/display-labels";

describe("AppError (src/app/error.tsx)", () => {
  it("affiche le message rassurant sans fuiter error.message, affiche le digest et déclenche retry", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    const err = Object.assign(new Error("Secret DB failure"), {
      digest: "DIGEST-XYZ-42",
    });

    render(<AppError error={err} retry={retry} />);

    expect(
      screen.getByRole("heading", { name: /Une erreur inattendue est survenue/i })
    ).toBeTruthy();
    expect(screen.getByText("DIGEST-XYZ-42")).toBeTruthy();
    expect(screen.queryByText(/Secret DB failure/i)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Réessayer/i }));
    expect(retry).toHaveBeenCalledTimes(1);

    const homeLink = screen.getByRole("link", { name: /Retour à l’accueil/i });
    expect(homeLink.getAttribute("href")).toBe("/");

    consoleSpy.mockRestore();
  });
});

describe("display-labels status formatters", () => {
  it("traduit les statuts masterclass, opportunité et signalement", () => {
    expect(formatMasterclassStatus("UPCOMING")).toBe("À venir");
    expect(formatMasterclassStatus("LIVE")).toBe("En direct");
    expect(formatMasterclassStatus("COMPLETED")).toBe("Terminée");
    expect(formatMasterclassStatus("CANCELLED")).toBe("Annulée");
    expect(formatMasterclassStatus(undefined)).toBe("À venir");

    expect(formatOpportunityStatus("ACTIVE")).toBe("Active");
    expect(formatOpportunityStatus("EXPIRED")).toBe("Expirée");
    expect(formatOpportunityStatus("ARCHIVED")).toBe("Archivée");
    expect(formatOpportunityStatus(null)).toBe("Active");

    expect(formatReportStatus("PENDING")).toBe("En attente");
    expect(formatReportStatus("REVIEWED")).toBe("En cours d'examen");
    expect(formatReportStatus("RESOLVED")).toBe("Résolu");
    expect(formatReportStatus("DISMISSED")).toBe("Classé sans suite");
    expect(formatReportStatus(undefined)).toBe("En attente");
  });
});
