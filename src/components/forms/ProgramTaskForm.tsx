"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";

import { createProgramTaskAction } from "@/lib/actions/mentoring";
import { getFirstZodError } from "@/lib/schemas/common";
import { createTaskSchema } from "@/lib/schemas/mentoring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface ProgramTaskFormProps {
  programId: string;
  goals: Array<{ id: string; titre: string }>;
  onSuccess: () => void;
  onError?: (message: string) => void;
}

export function ProgramTaskForm({
  programId,
  goals,
  onSuccess,
  onError,
}: ProgramTaskFormProps) {
  const [taskTitle, setTaskTitle] = useState("");
  const [taskGoalId, setTaskGoalId] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reportError(message: string) {
    setLocalError(message);
    onError?.(message);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);

    const parsed = createTaskSchema.safeParse({
      titre: taskTitle,
      goalId: taskGoalId || undefined,
      echeance: taskDue ? new Date(taskDue).toISOString() : undefined,
    });
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await createProgramTaskAction(programId, parsed.data);
      if (!res.ok) {
        reportError(res.error ?? "Erreur lors de l'ajout de la tâche.");
        return;
      }
      setTaskTitle("");
      setTaskGoalId("");
      setTaskDue("");
      onSuccess();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="pt-3 border-t border-border/70 space-y-2"
    >
      {localError && !onError && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <Input
          value={taskTitle}
          onChange={(e) => setTaskTitle(e.target.value)}
          placeholder="Ajouter une action à réaliser..."
          className="sm:col-span-4 h-9 rounded-xl text-xs"
          required
        />
        <select
          value={taskGoalId}
          onChange={(e) => setTaskGoalId(e.target.value)}
          aria-label="Rattacher à un objectif"
          className="sm:col-span-3 h-9 rounded-xl border border-input bg-background px-2 text-xs"
        >
          <option value="">Sans sous-objectif</option>
          {goals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.titre}
            </option>
          ))}
        </select>
        <Input
          type="date"
          value={taskDue}
          onChange={(e) => setTaskDue(e.target.value)}
          aria-label="Date d'échéance"
          className="sm:col-span-3 h-9 rounded-xl text-xs"
        />
        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="sm:col-span-2 rounded-xl h-9 text-xs"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
          ) : (
            <Plus className="h-3.5 w-3.5 mr-1" />
          )}
          Ajouter
        </Button>
      </div>
    </form>
  );
}
