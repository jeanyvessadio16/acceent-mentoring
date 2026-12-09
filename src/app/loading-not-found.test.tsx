import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    className,
  }: {
    src: string;
    alt: string;
    className?: string;
  }) => (
    <span
      role="img"
      aria-label={alt}
      data-src={src}
      className={className}
    />
  ),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
    className?: string;
    "aria-label"?: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import NotFound from "./not-found";
import Loading from "./loading";
import PublicLoading from "./(public)/loading";
import { WorkspaceLoadingSkeleton } from "@/components/shared/WorkspaceLoadingSkeleton";
import { ROUTES } from "@/lib/constants";

afterEach(() => {
  cleanup();
});

describe("Pages 404 et chargement", () => {
  it("affiche la page 404 avec les liens de navigation principaux", () => {
    render(<NotFound />);

    expect(screen.getByText("404")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Cette page est introuvable" })
    ).toBeTruthy();

    expect(
      screen.getByRole("link", { name: "Retour à l’accueil" }).getAttribute("href")
    ).toBe(ROUTES.HOME);
    expect(
      screen.getByRole("link", { name: "Découvrir les mentors" }).getAttribute("href")
    ).toBe(ROUTES.MENTORS_CATALOG);
    expect(
      screen.getByRole("link", { name: "Opportunités" }).getAttribute("href")
    ).toBe(ROUTES.OPPORTUNITIES_CATALOG);
    expect(
      screen.getByRole("link", { name: "Masterclasses" }).getAttribute("href")
    ).toBe(ROUTES.MASTERCLASSES_CATALOG);
    expect(
      screen.getByRole("link", { name: "Financement de projets" }).getAttribute("href")
    ).toBe(ROUTES.PROJECT_FUNDING);
    expect(
      screen.getByRole("link", { name: "Connexion" }).getAttribute("href")
    ).toBe(ROUTES.AUTH.LOGIN);
  });

  it("affiche la page de chargement globale avec un statut accessible", () => {
    render(<Loading />);

    const status = screen.getByRole("status");
    expect(status).toBeTruthy();
    expect(screen.getByText("Chargement en cours…")).toBeTruthy();
    expect(screen.getByText("Chargement de la page en cours")).toBeTruthy();
    expect(screen.getByRole("img", { name: "ACCEENT Mentoring" })).toBeTruthy();
  });

  it("affiche les squelettes de chargement des espaces connectés et publics", () => {
    render(<WorkspaceLoadingSkeleton />);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(
      screen.getByText("Chargement du tableau de bord en cours")
    ).toBeTruthy();

    cleanup();

    render(<PublicLoading />);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByText("Chargement de la page en cours")).toBeTruthy();
  });
});
