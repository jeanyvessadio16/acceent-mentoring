"use client";

import { Download, FileSpreadsheet, FileText } from "lucide-react";

export function AdminExportControls() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href="/api/exports/admin/exports/impact?format=pdf"
        download
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-primary text-white hover:bg-primary/90 shadow-2xs transition-colors"
      >
        <FileText className="h-3.5 w-3.5" />
        <span>Rapport Impact (PDF)</span>
      </a>
      <a
        href="/api/exports/admin/exports/impact?format=xlsx"
        download
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border border-primary/25 bg-white text-primary hover:bg-primary/5 transition-colors"
      >
        <FileSpreadsheet className="h-3.5 w-3.5 text-secondary" />
        <span>Rapport Impact (Excel)</span>
      </a>
      <a
        href="/api/exports/admin/exports/users?format=xlsx"
        download
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-secondary text-white hover:bg-secondary/90 shadow-2xs transition-colors"
      >
        <FileSpreadsheet className="h-3.5 w-3.5" />
        <span>Utilisateurs (Excel)</span>
      </a>
      <a
        href="/api/exports/admin/exports/users?format=pdf"
        download
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border border-secondary/30 bg-white text-secondary hover:bg-secondary/5 transition-colors"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Utilisateurs (PDF)</span>
      </a>
    </div>
  );
}
