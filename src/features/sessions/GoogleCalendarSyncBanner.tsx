"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheck2,
  CheckCircle2,
  Link2,
  Loader2,
  RefreshCw,
  Unplug,
  Video,
} from "lucide-react";

import {
  disconnectGoogleCalendarAction,
  getGoogleCalendarAuthUrlAction,
  syncUpcomingGoogleCalendarAction,
  type GoogleCalendarStatus,
} from "@/lib/actions/google-calendar";
import { Button } from "@/components/ui/button";

interface GoogleCalendarSyncBannerProps {
  initialStatus: GoogleCalendarStatus;
  returnTo: string;
}

type BannerNotice = {
  type: "success" | "error";
  text: string;
};

let cachedCalendarFlash: BannerNotice | null | undefined;
const emptySubscribe = () => () => {};
const getServerFlashSnapshot = (): BannerNotice | null => null;

function getClientFlashSnapshot(): BannerNotice | null {
  if (typeof window === "undefined") return null;
  if (cachedCalendarFlash !== undefined) return cachedCalendarFlash;

  const params = new URLSearchParams(window.location.search);
  const calState = params.get("calendar");
  if (!calState) {
    cachedCalendarFlash = null;
    return null;
  }

  const synced = Number(params.get("synced") || "0");
  if (calState === "connected") {
    cachedCalendarFlash = {
      type: "success",
      text:
        synced > 0
          ? `Google Agenda connecté avec succès ! ${synced} session(s) à venir ont été ajoutées automatiquement avec lien Google Meet.`
          : "Google Agenda connecté avec succès ! Vos prochaines sessions généreront automatiquement une invitation et un lien Google Meet.",
    };
  } else if (calState === "cancelled") {
    cachedCalendarFlash = {
      type: "error",
      text: "La connexion à Google Agenda a été annulée.",
    };
  } else if (calState === "missing_scope") {
    cachedCalendarFlash = {
      type: "error",
      text: "Autorisation incomplète : veuillez cocher la case « Voir et modifier les événements dans vos agendas » sur l'écran Google pour activer la synchronisation.",
    };
  } else if (calState === "error") {
    cachedCalendarFlash = {
      type: "error",
      text: "Impossible de finaliser la connexion Google Agenda. Veuillez réessayer.",
    };
  } else {
    cachedCalendarFlash = null;
  }

  return cachedCalendarFlash;
}

export function GoogleCalendarSyncBanner({
  initialStatus,
  returnTo,
}: GoogleCalendarSyncBannerProps) {
  const router = useRouter();
  const [optimisticDisconnected, setOptimisticDisconnected] = useState(false);
  const [actionNotice, setActionNotice] = useState<BannerNotice | null>(null);
  const flashNotice = useSyncExternalStore(
    emptySubscribe,
    getClientFlashSnapshot,
    getServerFlashSnapshot
  );
  const [flashDismissed, setFlashDismissed] = useState(false);
  const [isPending, startTransition] = useTransition();

  const status: GoogleCalendarStatus = optimisticDisconnected
    ? {
        ...initialStatus,
        connected: false,
        googleEmail: null,
      }
    : initialStatus;

  const notice = actionNotice ?? (flashDismissed ? null : flashNotice);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.has("calendar") || params.has("synced")) {
        params.delete("calendar");
        params.delete("synced");
        const qs = params.toString();
        const cleanUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
        window.history.replaceState(null, "", cleanUrl);
      }
    }
    return () => {
      cachedCalendarFlash = null;
    };
  }, []);

  function clearNotices() {
    cachedCalendarFlash = null;
    setFlashDismissed(true);
    setActionNotice(null);
  }

  function handleConnect() {
    clearNotices();
    setOptimisticDisconnected(false);
    startTransition(async () => {
      const res = await getGoogleCalendarAuthUrlAction(returnTo);
      if (!res.ok || !res.authUrl) {
        setActionNotice({
          type: "error",
          text:
            res.error ??
            "Impossible de démarrer l'autorisation Google Agenda.",
        });
        return;
      }
      window.location.assign(res.authUrl);
    });
  }

  function handleSyncUpcoming() {
    clearNotices();
    startTransition(async () => {
      const res = await syncUpcomingGoogleCalendarAction();
      if (!res.ok) {
        setActionNotice({
          type: "error",
          text: res.error ?? "Échec de la synchronisation Google Agenda.",
        });
        return;
      }

      const count = res.syncedCount ?? 0;
      setActionNotice({
        type: "success",
        text:
          count > 0
            ? `${count} session(s) synchronisée(s) vers Google Agenda avec lien Google Meet.`
            : "Toutes vos sessions à venir sont déjà synchronisées avec Google Agenda.",
      });
      router.refresh();
    });
  }

  function handleDisconnect() {
    clearNotices();
    startTransition(async () => {
      const res = await disconnectGoogleCalendarAction();
      if (!res.ok) {
        setActionNotice({
          type: "error",
          text: res.error ?? "Impossible de déconnecter Google Agenda.",
        });
        return;
      }
      setOptimisticDisconnected(true);
      setActionNotice({
        type: "success",
        text: "Votre compte Google Agenda a été déconnecté.",
      });
      router.refresh();
    });
  }

  if (!status.configured) {
    return null;
  }

  return (
    <section className="bg-white rounded-3xl border border-border p-5 sm:p-6 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              status.connected
                ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                : "bg-primary/10 text-primary"
            }`}
          >
            <CalendarCheck2 className="h-5 w-5" />
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-foreground">
                Synchronisation Google Agenda &amp; Google Meet
              </h2>
              {status.connected ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  Connecté
                </span>
              ) : status.scopeMissing ? (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  Autorisation Agenda manquante
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                  Non connecté
                </span>
              )}
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              {status.connected ? (
                <>
                  Synchronisation active
                  {status.googleEmail ? (
                    <>
                      {" "}
                      sur{" "}
                      <strong className="text-foreground">
                        {status.googleEmail}
                      </strong>
                    </>
                  ) : null}
                  . Les réservations, reports et annulations mettent à jour votre
                  agenda et génèrent automatiquement un lien{" "}
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <Video className="h-3 w-3 text-primary" />
                    Google Meet
                  </span>
                  .
                </>
              ) : status.scopeMissing ? (
                <>
                  Le compte{" "}
                  <strong className="text-foreground">
                    {status.googleEmail ?? "Google"}
                  </strong>{" "}
                  a été relié sans cocher l&apos;accès à Google Agenda. Cliquez sur{" "}
                  <strong className="text-foreground">
                    Reconnecter Google Agenda
                  </strong>{" "}
                  et cochez la case d&apos;autorisation des événements.
                </>
              ) : (
                <>
                  Connectez votre compte Google pour ajouter automatiquement vos
                  séances à votre agenda, envoyer les invitations aux
                  participants et générer un lien Google Meet à chaque
                  réservation.
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {status.connected ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={handleSyncUpcoming}
                className="rounded-full text-xs"
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                )}
                Synchroniser mes sessions
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isPending}
                onClick={handleDisconnect}
                className="rounded-full text-xs text-muted-foreground hover:text-red-600 hover:bg-red-50"
              >
                <Unplug className="h-3.5 w-3.5 mr-1.5" />
                Déconnecter
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={handleConnect}
              className="rounded-full text-xs px-4"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <Link2 className="h-3.5 w-3.5 mr-1.5" />
              )}
              {status.scopeMissing
                ? "Reconnecter Google Agenda"
                : "Connecter Google Agenda"}
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-2xl border text-xs font-medium ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {notice.text}
        </div>
      )}
    </section>
  );
}
