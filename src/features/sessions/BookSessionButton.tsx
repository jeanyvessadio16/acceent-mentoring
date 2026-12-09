"use client";

import { useState } from "react";
import { CalendarPlus, X } from "lucide-react";

import {
  getMentorSlotsAction,
  type AvailabilitySlotApiItem,
} from "@/lib/actions/sessions";
import { BookSessionForm } from "@/components/forms/BookSessionForm";
import { Button } from "@/components/ui/button";

interface BookSessionButtonProps {
  mentorId: string;
  mentorName: string;
  programId?: string;
  isAvailable?: boolean;
}

export function BookSessionButton({
  mentorId,
  mentorName,
  programId,
  isAvailable = true,
}: BookSessionButtonProps) {
  const [open, setOpen] = useState(false);
  const [slots, setSlots] = useState<AvailabilitySlotApiItem[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  function handleOpenModal() {
    setOpen(true);
    setLoadingSlots(true);
    getMentorSlotsAction(mentorId)
      .then((res) => {
        if (res.ok) {
          setSlots(res.data);
        }
      })
      .finally(() => {
        setLoadingSlots(false);
      });
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={handleOpenModal}
        disabled={!isAvailable}
        className="rounded-full px-5"
      >
        <CalendarPlus className="h-4 w-4 mr-2" />
        Réserver une session
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-session-title"
        >
          <div className="bg-white rounded-3xl border border-border shadow-xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h2
                  id="book-session-title"
                  className="text-lg font-bold text-foreground"
                >
                  Réserver une session avec {mentorName}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Choisissez un créneau disponible dans le calendrier ou proposez un horaire.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer"
                className="p-1.5 rounded-full text-muted-foreground hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <BookSessionForm
              mentorId={mentorId}
              mentorName={mentorName}
              programId={programId}
              slots={slots}
              loadingSlots={loadingSlots}
              onClose={() => setOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}
