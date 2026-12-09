/**
 * Traductions simples et naturelles des statuts et catégories techniques
 * pour garantir une interface compréhensible par tous les utilisateurs.
 */

const TASK_STATUS_LABELS: Record<string, string> = {
  PENDING: "À faire",
  IN_PROGRESS: "En cours",
  COMPLETED: "Terminée",
};

const PROGRAM_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "En cours",
  COMPLETED: "Terminé",
  PAUSED: "En pause",
  CANCELLED: "Annulé",
};

const SESSION_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Planifiée",
  RESCHEDULED: "Reprogrammée",
  COMPLETED: "Terminée",
  CANCELLED: "Annulée",
};

const VALIDATION_STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente de validation",
  ACTIVE: "Validé",
  APPROVED: "Validé",
  REJECTED: "Non retenu",
  SUSPENDED: "Suspendu",
};

const RESOURCE_TYPE_LABELS: Record<string, string> = {
  DOCUMENT: "Document",
  LINK: "Lien web",
  VIDEO: "Vidéo",
};

const OPPORTUNITY_CATEGORY_LABELS: Record<string, string> = {
  EMPLOI: "Emploi",
  STAGE: "Stage",
  FORMATION: "Formation",
  CONCOURS: "Concours",
  BOURSE: "Bourse",
  FINANCEMENT: "Financement",
  APPEL_PROJETS: "Appel à projets",
  EVENEMENT: "Événement",
};

const MASTERCLASS_STATUS_LABELS: Record<string, string> = {
  UPCOMING: "À venir",
  LIVE: "En direct",
  COMPLETED: "Terminée",
  CANCELLED: "Annulée",
};

const OPPORTUNITY_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  EXPIRED: "Expirée",
  ARCHIVED: "Archivée",
};

const REPORT_STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente",
  REVIEWED: "En cours d'examen",
  RESOLVED: "Résolu",
  DISMISSED: "Classé sans suite",
};

export function formatTaskStatus(status?: string | null): string {
  if (!status) return "À faire";
  return TASK_STATUS_LABELS[status] ?? status;
}

export function formatProgramStatus(status?: string | null): string {
  if (!status) return "En cours";
  return PROGRAM_STATUS_LABELS[status] ?? status;
}

export function formatSessionStatus(status?: string | null): string {
  if (!status) return "Planifiée";
  return SESSION_STATUS_LABELS[status] ?? status;
}

export function formatValidationStatus(status?: string | null): string {
  if (!status) return "En attente de validation";
  return VALIDATION_STATUS_LABELS[status] ?? status;
}

export function formatResourceType(type?: string | null): string {
  if (!type) return "Ressource";
  return RESOURCE_TYPE_LABELS[type] ?? type;
}

export function formatOpportunityCategory(category?: string | null): string {
  if (!category) return "Opportunité";
  return OPPORTUNITY_CATEGORY_LABELS[category] ?? category;
}

export function formatMasterclassStatus(status?: string | null): string {
  if (!status) return "À venir";
  return MASTERCLASS_STATUS_LABELS[status] ?? status;
}

export function formatOpportunityStatus(status?: string | null): string {
  if (!status) return "Active";
  return OPPORTUNITY_STATUS_LABELS[status] ?? status;
}

export function formatReportStatus(status?: string | null): string {
  if (!status) return "En attente";
  return REPORT_STATUS_LABELS[status] ?? status;
}
