"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";

import { createProgramCommentAction } from "@/lib/actions/mentoring";
import { getFirstZodError } from "@/lib/schemas/common";
import { createProgramCommentSchema } from "@/lib/schemas/mentoring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface ProgramCommentFormProps {
  programId: string;
  tasks: Array<{ id: string; titre: string }>;
  onSuccess: () => void;
  onError?: (message: string) => void;
}

export function ProgramCommentForm({
  programId,
  tasks,
  onSuccess,
  onError,
}: ProgramCommentFormProps) {
  const [commentContent, setCommentContent] = useState("");
  const [commentTargetTask, setCommentTargetTask] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reportError(message: string) {
    setLocalError(message);
    onError?.(message);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);

    const parsed = createProgramCommentSchema.safeParse({
      content: commentContent,
      taskId: commentTargetTask || undefined,
    });
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await createProgramCommentAction(programId, parsed.data);
      if (!res.ok) {
        reportError(res.error ?? "Impossible d'envoyer ce commentaire.");
        return;
      }
      setCommentContent("");
      setCommentTargetTask("");
      onSuccess();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="pt-3 border-t border-border/70 space-y-2.5"
    >
      {localError && !onError && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="sm:col-span-2 space-y-1">
          <Label htmlFor="prog-comment-content" className="text-xs">
            Nouveau commentaire de suivi{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="prog-comment-content"
            value={commentContent}
            onChange={(e) => setCommentContent(e.target.value)}
            placeholder="Partagez une note d'avancement, un retour ou une question..."
            maxLength={2000}
            className="h-9 rounded-xl text-xs"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="prog-comment-task" className="text-xs">
            Associer à une tâche (optionnel)
          </Label>
          <select
            id="prog-comment-task"
            aria-label="Tâche associée au commentaire"
            value={commentTargetTask}
            onChange={(e) => setCommentTargetTask(e.target.value)}
            className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-xs"
          >
            <option value="">Suivi général du parcours</option>
            {tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.titre}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          type="submit"
          size="sm"
          disabled={isPending || !commentContent.trim()}
          className="rounded-xl h-8 text-xs"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
          ) : (
            <Plus className="h-3.5 w-3.5 mr-1" />
          )}
          Publier le commentaire
        </Button>
      </div>
    </form>
  );
}
