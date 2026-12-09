"use client";

import { useState } from "react";
import type { AdminAssignableRole } from "@/lib/actions/admin";
import { adminUpdateUserRoleSchema } from "@/lib/schemas/admin";
import { getFirstZodError } from "@/lib/schemas/common";
import { Button } from "@/components/ui/button";

export interface AdminUserRoleFormProps {
  userId: string;
  currentRole: AdminAssignableRole;
  isSubmitting?: boolean;
  onSubmitRole: (userId: string, nextRole: AdminAssignableRole) => void;
}

export function AdminUserRoleForm({
  userId,
  currentRole,
  isSubmitting = false,
  onSubmitRole,
}: AdminUserRoleFormProps) {
  const [editingRole, setEditingRole] =
    useState<AdminAssignableRole>(currentRole);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    const parsed = adminUpdateUserRoleSchema.safeParse({
      userId,
      role: editingRole,
    });
    if (!parsed.success) {
      setErrorMessage(getFirstZodError(parsed.error));
      return;
    }

    onSubmitRole(parsed.data.userId, parsed.data.role);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2">
      <div className="flex items-center gap-2">
        <select
          aria-label="Nouveau rôle utilisateur"
          value={editingRole}
          onChange={(e) => {
            setErrorMessage(null);
            setEditingRole(e.target.value as AdminAssignableRole);
          }}
          className="flex-1 h-9 rounded-xl border border-border bg-background px-3 text-xs text-foreground focus:outline-none focus:border-primary"
        >
          <option value="BENEFICIAIRE">Bénéficiaire</option>
          <option value="MENTOR">Mentor</option>
          <option value="EXPERT">Expert</option>
          <option value="PARTENAIRE">Partenaire</option>
          <option value="ADMIN">Administrateur</option>
        </select>
        <Button
          type="submit"
          size="sm"
          disabled={isSubmitting || editingRole === currentRole}
          className="h-9 px-3 rounded-xl text-xs"
        >
          Enregistrer le rôle
        </Button>
      </div>
      {errorMessage && (
        <p className="text-xs font-medium text-red-600">{errorMessage}</p>
      )}
    </form>
  );
}
