import { redirect } from "next/navigation";
import { connection } from "next/server";
import { apiRequest } from "@/lib/api/server-client";
import { ROUTES } from "@/lib/constants";

export const instant = false;

const ROLE_WORKSPACE_MAP: Record<string, string> = {
  ADMIN: ROUTES.ADMIN.DASHBOARD,
  BENEFICIAIRE: ROUTES.BENEFICIARY.DASHBOARD,
  MENTOR: ROUTES.MENTOR.DASHBOARD,
  EXPERT: ROUTES.EXPERT.DASHBOARD,
  PARTENAIRE: ROUTES.PARTNER.DASHBOARD,
};

interface DashboardIndexPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function DashboardIndexPage({
  searchParams,
}: DashboardIndexPageProps) {
  await connection();
  const resolvedParams = await searchParams;

  const meRes = await apiRequest<{
    role?: string;
    statutCompte?: string;
    redirectUrl?: string;
  }>("/auth/me");

  if (
    !meRes.ok ||
    !meRes.data?.role ||
    meRes.data.statutCompte === "SUSPENDED" ||
    meRes.data.statutCompte === "REJECTED"
  ) {
    redirect(ROUTES.AUTH.LOGIN);
  }

  const baseTarget =
    ROLE_WORKSPACE_MAP[meRes.data.role] ||
    (meRes.data.redirectUrl && meRes.data.redirectUrl !== "/dashboard"
      ? meRes.data.redirectUrl
      : ROUTES.BENEFICIARY.DASHBOARD);

  const forwardQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(resolvedParams)) {
    if (typeof value === "string") {
      forwardQuery.set(key, value);
    }
  }
  const qs = forwardQuery.toString();

  redirect(`${baseTarget}${qs ? `?${qs}` : ""}`);
}
