"use client";

import "temporal-polyfill/global";
import "@schedule-x/theme-default/dist/index.css";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { ScheduleXCalendar, useNextCalendarApp } from "@schedule-x/react";
import {
  createViewDay,
  createViewList,
  createViewMonthAgenda,
  createViewMonthGrid,
  createViewWeek,
  type CalendarEventExternal,
} from "@schedule-x/calendar";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  PlayCircle,
  User,
  Video,
  X,
} from "lucide-react";

import { ROUTES } from "@/lib/constants";
import {
  getResolvedThemeSnapshot,
  subscribeTheme,
  type ResolvedTheme,
} from "@/lib/theme";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_CALENDAR_TIMEZONE,
  MASTERCLASS_CALENDARS,
  mapMasterclassesToScheduleXEvents,
  pickInitialSelectedDate,
  sanitizeScheduleXEventId,
  type CalendarMasterclassInput,
} from "@/features/sessions/schedule-x-mapper";

interface MasterclassesScheduleCalendarProps {
  masterclasses: CalendarMasterclassInput[];
  mode: "manage" | "beneficiary" | "public";
  registeredIds?: string[];
  accessMap?: Record<
    string,
    {
      lienLive: string | null;
      lienReplay: string | null;
      resources?: Array<{
        id: string;
        titre: string;
        type: string;
        url: string;
      }>;
    }
  >;
  onRegister?: (id: string) => void;
  onUnregister?: (id: string) => void;
  onLoadAccess?: (id: string) => void;
  isPending?: boolean;
  compact?: boolean;
  defaultView?: "week" | "month-grid" | "day" | "month-agenda" | "list";
}

function getServerThemeSnapshot(): ResolvedTheme {
  return "light";
}

const MASTERCLASS_STATUS_BADGES: Record<
  string,
  { label: string; className: string }
> = {
  UPCOMING: {
    label: "À venir",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  LIVE: {
    label: "En direct",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  COMPLETED: {
    label: "Replay / Terminée",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  CANCELLED: {
    label: "Annulée",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

interface InnerMasterclassScheduleXProps {
  events: CalendarEventExternal[];
  selectedDate: ReturnType<typeof pickInitialSelectedDate>;
  defaultView: "week" | "month-grid" | "day" | "month-agenda" | "list";
  resolvedTheme: ResolvedTheme;
  compact: boolean;
  onEventClick: (eventId: string) => void;
}

function InnerMasterclassScheduleX({
  events,
  selectedDate,
  defaultView,
  resolvedTheme,
  compact,
  onEventClick,
}: InnerMasterclassScheduleXProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onEventClickRef = useRef(onEventClick);

  useEffect(() => {
    onEventClickRef.current = onEventClick;
  }, [onEventClick]);

  const gridHeight = compact ? 1080 : 1320;

  const calendarApp = useNextCalendarApp({
    views: [
      createViewMonthGrid(),
      createViewWeek(),
      createViewDay(),
      createViewMonthAgenda(),
      createViewList(),
    ],
    defaultView,
    selectedDate,
    firstDayOfWeek: 1,
    locale: "fr-FR",
    timezone: DEFAULT_CALENDAR_TIMEZONE,
    isDark: resolvedTheme === "dark",
    calendars: MASTERCLASS_CALENDARS,
    weekOptions: {
      gridHeight,
      nDays: 7,
      eventWidth: 95,
    },
    events,
    callbacks: {
      onEventClick(calendarEvent) {
        onEventClickRef.current(String(calendarEvent.id));
      },
    },
  });

  useEffect(() => {
    calendarApp?.events.set(events);
  }, [calendarApp, events]);

  useEffect(() => {
    calendarApp?.setTheme(resolvedTheme);
  }, [calendarApp, resolvedTheme]);

  useEffect(() => {
    if (!calendarApp || !containerRef.current) return;
    const timer = window.setTimeout(() => {
      const scrollEl = containerRef.current?.querySelector(
        ".sx__view-container"
      );
      if (scrollEl instanceof HTMLElement && scrollEl.scrollTop === 0) {
        scrollEl.scrollTop = Math.round((8 / 24) * gridHeight);
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [calendarApp, gridHeight]);

  return (
    <div
      ref={containerRef}
      className={
        compact
          ? "sx-calendar-compact rounded-2xl border border-border bg-card overflow-hidden"
          : "rounded-2xl border border-border bg-card overflow-hidden"
      }
    >
      <ScheduleXCalendar calendarApp={calendarApp} />
    </div>
  );
}

export function MasterclassesScheduleCalendar({
  masterclasses,
  mode,
  registeredIds = [],
  accessMap = {},
  onRegister,
  onUnregister,
  onLoadAccess,
  isPending = false,
  compact = false,
  defaultView = "week",
}: MasterclassesScheduleCalendarProps) {
  const resolvedTheme = useSyncExternalStore(
    subscribeTheme,
    getResolvedThemeSnapshot,
    getServerThemeSnapshot
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const events = useMemo(
    () =>
      mapMasterclassesToScheduleXEvents(
        masterclasses,
        DEFAULT_CALENDAR_TIMEZONE,
        registeredIds
      ),
    [masterclasses, registeredIds]
  );

  const initialSelectedDate = useMemo(
    () => pickInitialSelectedDate(events, DEFAULT_CALENDAR_TIMEZONE),
    [events]
  );

  const selectedMasterclass = useMemo(
    () =>
      selectedId
        ? masterclasses.find(
            (mc) => sanitizeScheduleXEventId(mc.id) === selectedId
          ) ?? null
        : null,
    [masterclasses, selectedId]
  );

  const isSelectedRegistered = selectedMasterclass
    ? registeredIds.includes(selectedMasterclass.id)
    : false;
  const selectedBadge = selectedMasterclass
    ? MASTERCLASS_STATUS_BADGES[selectedMasterclass.statut] ??
      MASTERCLASS_STATUS_BADGES.UPCOMING
    : null;
  const safeSelectedImageUrl = selectedMasterclass
    ? sanitizeExternalUrl(selectedMasterclass.imageUrl)
    : null;

  const resolvedAccess = selectedMasterclass
    ? mode === "manage"
      ? {
          lienLive: selectedMasterclass.lienLive ?? null,
          lienReplay: selectedMasterclass.lienReplay ?? null,
          resources: selectedMasterclass.resources ?? [],
        }
      : accessMap[selectedMasterclass.id] ?? null
    : null;
  const safeLiveUrl = sanitizeExternalUrl(resolvedAccess?.lienLive);
  const safeReplayUrl = sanitizeExternalUrl(resolvedAccess?.lienReplay);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <CalendarDays className="h-4 w-4 text-primary shrink-0" />
          <span>
            {events.length} masterclass{events.length > 1 ? "es" : ""} au calendrier — cliquez sur un atelier pour voir les détails
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            <span>À venir</span>
          </span>
          {mode === "beneficiary" && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
              <span>Inscrit(e)</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
            <span>En direct</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            <span>Replay / Terminée</span>
          </span>
        </div>
      </div>

      <InnerMasterclassScheduleX
        key={`${initialSelectedDate.toString()}:${defaultView}`}
        events={events}
        selectedDate={initialSelectedDate}
        defaultView={defaultView}
        resolvedTheme={resolvedTheme}
        compact={compact}
        onEventClick={(id) => setSelectedId(id)}
      />

      {selectedMasterclass && selectedBadge && (
        <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-secondary/10 text-secondary">
                  <GraduationCap className="h-3 w-3 inline mr-1" />
                  {selectedMasterclass.categorie}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${selectedBadge.className}`}
                >
                  {selectedBadge.label}
                </span>
                {isSelectedRegistered && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="h-3 w-3" />
                    Inscrit(e)
                  </span>
                )}
              </div>

              <h4 className="text-sm font-bold text-foreground">
                {selectedMasterclass.titre}
              </h4>

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-primary" />
                  <span>{selectedMasterclass.intervenant}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-secondary" />
                  <span>
                    {new Date(selectedMasterclass.dateSession).toLocaleString(
                      "fr-FR"
                    )}{" "}
                    · {selectedMasterclass.duree} min
                  </span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Fermer les détails de la masterclass"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {safeSelectedImageUrl && (
            <div className="overflow-hidden rounded-xl border border-border max-w-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={safeSelectedImageUrl}
                alt={selectedMasterclass.titre}
                className="w-full max-h-40 object-cover"
              />
            </div>
          )}

          {selectedMasterclass.description && (
            <p className="text-xs text-muted-foreground bg-card rounded-xl border border-border px-3 py-2">
              {selectedMasterclass.description}
            </p>
          )}

          {resolvedAccess?.resources && resolvedAccess.resources.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide">
                Supports &amp; ressources ({resolvedAccess.resources.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {resolvedAccess.resources.map((resItem) => {
                  const safeResUrl = sanitizeExternalUrl(resItem.url);
                  if (!safeResUrl) return null;
                  return (
                    <a
                      key={resItem.id}
                      href={safeResUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-card border border-border text-foreground hover:bg-muted transition-colors"
                    >
                      <span>{resItem.titre}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {mode === "public" && (
              <Link
                href={ROUTES.AUTH.REGISTER}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-primary text-white hover:bg-primary/90 transition-colors"
              >
                <span>S&apos;inscrire sur la plateforme</span>
              </Link>
            )}

            {mode === "beneficiary" &&
              selectedMasterclass.statut !== "CANCELLED" &&
              (isSelectedRegistered ? (
                selectedMasterclass.statut !== "COMPLETED" &&
                onUnregister && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={isPending}
                    onClick={() => onUnregister(selectedMasterclass.id)}
                    className="rounded-full"
                  >
                    Se désinscrire
                  </Button>
                )
              ) : (
                onRegister && (
                  <Button
                    type="button"
                    size="xs"
                    disabled={isPending}
                    onClick={() => onRegister(selectedMasterclass.id)}
                    className="rounded-full"
                  >
                    {selectedMasterclass.statut === "COMPLETED"
                      ? "S'inscrire pour accéder au replay"
                      : "S'inscrire à la masterclass"}
                  </Button>
                )
              ))}

            {mode === "beneficiary" &&
              isSelectedRegistered &&
              !resolvedAccess &&
              onLoadAccess && (
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  disabled={isPending}
                  onClick={() => onLoadAccess(selectedMasterclass.id)}
                  className="rounded-full"
                >
                  {selectedMasterclass.statut === "COMPLETED" ? (
                    <>
                      <PlayCircle className="h-3.5 w-3.5 mr-1" />
                      Voir le replay &amp; ressources
                    </>
                  ) : (
                    <>
                      <Video className="h-3.5 w-3.5 mr-1" />
                      Obtenir les liens &amp; ressources
                    </>
                  )}
                </Button>
              )}

            {safeLiveUrl && (
              <a
                href={safeLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-primary text-white hover:bg-primary/90 transition-colors"
              >
                <Video className="h-3.5 w-3.5" />
                <span>Rejoindre le Live</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}

            {safeReplayUrl && (
              <a
                href={safeReplayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                <span>Visionner le Replay</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
