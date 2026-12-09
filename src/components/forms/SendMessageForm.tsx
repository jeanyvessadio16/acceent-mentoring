"use client";

import { useRef, useState, useTransition } from "react";
import { Loader2, Paperclip, Send, X } from "lucide-react";

import {
  sendConversationMessageAction,
  uploadMessageAttachmentAction,
  type ChatMessageApiItem,
  type UploadedAttachmentPayload,
} from "@/lib/actions/messaging";
import { getFirstZodError } from "@/lib/schemas/common";
import { sendMessageSchema } from "@/lib/schemas/messaging";
import { Button } from "@/components/ui/button";

export interface SendMessageFormProps {
  conversationId: string;
  onMessageSent: (message: ChatMessageApiItem) => void;
  onError?: (message: string | null) => void;
}

function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function SendMessageForm({
  conversationId,
  onMessageSent,
  onError,
}: SendMessageFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [draft, setDraft] = useState("");
  const [pendingAttachments, setPendingAttachments] = useState<
    UploadedAttachmentPayload[]
  >([]);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reportError(message: string | null) {
    setLocalError(message);
    onError?.(message);
  }

  async function handleSelectAttachment(file: File) {
    if (pendingAttachments.length >= 3) {
      reportError("Vous pouvez joindre au maximum 3 fichiers par message.");
      return;
    }

    reportError(null);
    setIsUploadingAttachment(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadMessageAttachmentAction(conversationId, formData);
      if (!res.ok || !res.data) {
        reportError(
          res.error ?? "Impossible de téléverser cette pièce jointe."
        );
        return;
      }
      setPendingAttachments((prev) => [...prev, res.data!]);
    } catch {
      reportError("Erreur réseau pendant le téléversement du fichier.");
    } finally {
      setIsUploadingAttachment(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleSend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedContent = draft.trim();
    if (!trimmedContent && pendingAttachments.length === 0) return;

    const finalContent = trimmedContent || "Pièce jointe partagée";
    const attachmentsToSend = [...pendingAttachments];

    const parsed = sendMessageSchema.safeParse({
      conversationId,
      content: finalContent,
      attachments:
        attachmentsToSend.length > 0 ? attachmentsToSend : undefined,
    });
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    reportError(null);

    startTransition(async () => {
      const res = await sendConversationMessageAction(
        parsed.data.conversationId,
        parsed.data.content,
        parsed.data.attachments
      );
      if (!res.ok || !res.data) {
        reportError(res.error ?? "Impossible d'envoyer ce message.");
        return;
      }

      setDraft("");
      setPendingAttachments([]);
      onMessageSent(res.data);
    });
  }

  return (
    <div className="border-t border-border bg-white">
      {localError && !onError && (
        <p className="px-4 pt-2 text-xs font-medium text-red-600">
          {localError}
        </p>
      )}

      {pendingAttachments.length > 0 && (
        <div className="px-4 pt-3 flex flex-wrap gap-2">
          {pendingAttachments.map((att, idx) => (
            <span
              key={`${att.fileName}-${idx}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-primary/10 text-primary border border-primary/20"
            >
              <Paperclip className="h-3 w-3 shrink-0" />
              <span className="max-w-[160px] truncate">{att.fileName}</span>
              <span className="text-[10px] opacity-75">
                ({formatAttachmentSize(att.fileSize)})
              </span>
              <button
                type="button"
                onClick={() =>
                  setPendingAttachments((prev) =>
                    prev.filter((_, i) => i !== idx)
                  )
                }
                aria-label={`Retirer ${att.fileName}`}
                className="hover:text-red-600"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSend}
        noValidate
        className="p-4 flex items-center gap-2"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void handleSelectAttachment(file);
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={isUploadingAttachment || isPending}
          onClick={() => fileInputRef.current?.click()}
          title="Joindre un fichier (PDF, JPG, PNG, WEBP · max 5 Mo)"
          aria-label="Joindre une pièce jointe"
          className="rounded-full h-10 w-10 shrink-0"
        >
          {isUploadingAttachment ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Paperclip className="h-4 w-4" />
          )}
        </Button>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Écrivez votre message..."
          aria-label="Message"
          className="flex-1 h-10 rounded-full border border-input bg-slate-50 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <Button
          type="submit"
          disabled={
            isPending ||
            isUploadingAttachment ||
            (!draft.trim() && pendingAttachments.length === 0)
          }
          className="rounded-full h-10 px-5"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4 mr-1.5" />
          )}
          Envoyer
        </Button>
      </form>
    </div>
  );
}
