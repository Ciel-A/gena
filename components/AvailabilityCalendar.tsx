"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { trackEvent } from "@/lib/track";

const MONTHS_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS_ES = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];
const WEEKDAYS_EN = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function toIsoDate(year: number, monthZeroBased: number, day: number): string {
  const m = String(monthZeroBased + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function buildMonthCells(year: number, monthZeroBased: number) {
  const firstDay = new Date(year, monthZeroBased, 1);
  // Monday-first index (0 = Mon ... 6 = Sun)
  const leadingBlanks = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthZeroBased + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return cells;
}

interface AdminCalendarProps {
  mode: "admin";
  busyDates: string[];
  onChangeBusyDates: (next: string[]) => void;
}

interface PublicCalendarProps {
  mode: "public";
  busyDates: string[];
  whatsappClean?: string;
  email?: string;
  brandName?: string;
}

type AvailabilityCalendarProps = AdminCalendarProps | PublicCalendarProps;

export function AvailabilityCalendar(props: AvailabilityCalendarProps) {
  const { t, lang } = useLanguage();
  const todayIso = useMemo(() => getTodayIso(), []);
  const [monthOffset, setMonthOffset] = useState(0);

  const busySet = useMemo(
    () => new Set(props.busyDates || []),
    [props.busyDates]
  );

  const baseNow = useMemo(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  }, []);

  if (props.mode === "admin") {
    const targetDate = new Date(baseNow.year, baseNow.month + monthOffset, 1);
    const yr = targetDate.getFullYear();
    const mo = targetDate.getMonth();
    const cells = buildMonthCells(yr, mo);

    const toggleDate = (iso: string) => {
      const next = new Set(busySet);
      if (next.has(iso)) {
        next.delete(iso);
      } else {
        next.add(iso);
      }
      props.onChangeBusyDates(Array.from(next).sort());
    };

    const handleClearPast = () => {
      const filtered = (props.busyDates || []).filter((d) => d >= todayIso);
      props.onChangeBusyDates(filtered);
    };

    const pastCount = (props.busyDates || []).filter(
      (d) => d < todayIso
    ).length;

    return (
      <div className="bg-surface-container-low/60 border border-outline-variant/35 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMonthOffset((m) => m - 1)}
              className="p-1 border border-outline-variant/40 hover:border-on-surface text-on-surface cursor-pointer"
              title="Mes anterior"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-label-caps uppercase text-on-surface">
              {MONTHS_ES[mo]} {yr}
            </span>
            <button
              type="button"
              onClick={() => setMonthOffset((m) => m + 1)}
              className="p-1 border border-outline-variant/40 hover:border-on-surface text-on-surface cursor-pointer"
              title="Siguiente mes"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pastCount > 0 && (
            <button
              type="button"
              onClick={handleClearPast}
              className="inline-flex items-center gap-1 font-label-sm uppercase text-secondary hover:text-on-surface underline underline-offset-4 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Limpiar fechas pasadas ({pastCount})</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS_ES.map((wd) => (
            <span
              key={wd}
              className="text-[10px] font-label-sm uppercase text-on-surface-variant py-1"
            >
              {wd}
            </span>
          ))}
          {cells.map((day, i) => {
            if (!day) {
              return <span key={`empty-${i}`} className="h-8" />;
            }
            const iso = toIsoDate(yr, mo, day);
            const isBusy = busySet.has(iso);
            const isPast = iso < todayIso;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => toggleDate(iso)}
                title={isBusy ? `${iso} · Ocupado` : `${iso} · Disponible`}
                className={`h-8 text-xs font-medium border transition-colors cursor-pointer ${
                  isBusy
                    ? "bg-primary text-on-primary border-primary line-through"
                    : isPast
                      ? "bg-surface/40 text-on-surface-variant/45 border-outline-variant/20"
                      : "bg-surface text-on-surface hover:border-on-surface border-outline-variant/30"
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-1">
          <span>Hacé clic en un día para marcarlo como Ocupado o Disponible.</span>
          <span>{busySet.size} ocupado(s)</span>
        </div>
      </div>
    );
  }

  // PUBLIC MODE (/medidas): Current Month + Next Month
  const monthNames = lang === "en" ? MONTHS_EN : MONTHS_ES;
  const weekdays = lang === "en" ? WEEKDAYS_EN : WEEKDAYS_ES;
  const twoMonths = [0, 1].map((delta) => {
    const d = new Date(baseNow.year, baseNow.month + delta, 1);
    return {
      year: d.getFullYear(),
      month: d.getMonth(),
      cells: buildMonthCells(d.getFullYear(), d.getMonth()),
    };
  });

  const handleProposeDate = (iso: string) => {
    const [y, m, d] = iso.split("-");
    const humanDate = lang === "en" ? `${y}-${m}-${d}` : `${d}/${m}/${y}`;
    const msg = t("calendarDateInquiry", { date: humanDate });

    if (props.whatsappClean) {
      trackEvent("booking_click");
      window.open(
        `https://wa.me/${props.whatsappClean}?text=${encodeURIComponent(msg)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    if (props.email) {
      trackEvent("booking_click");
      const subject = `Booking (${humanDate}) — ${props.brandName || "Portfolio"}`;
      const mailtoUrl = `mailto:${props.email}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(msg)}`;
      window.location.assign(mailtoUrl);
    }
  };

  const canContact = Boolean(props.whatsappClean || props.email);

  return (
    <div className="flex flex-col pt-2">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-space-sm">
        <div>
          <span className="font-label-sm uppercase tracking-[0.22em] text-secondary block">
            {t("calendarKicker")}
          </span>
          <h2 className="font-headline-md uppercase text-on-surface mt-0.5">
            {t("calendarTitle")}
          </h2>
        </div>

        <div className="flex items-center gap-3 font-label-sm uppercase text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 border border-on-surface bg-surface inline-block" />
            <span>{t("calendarAvailable")}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-surface-container-high border border-outline-variant inline-block" />
            <span>{t("calendarBusy")}</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {twoMonths.map(({ year, month, cells }) => (
          <div
            key={`${year}-${month}`}
            className="border border-outline-variant/30 bg-surface-container-lowest p-3.5 editorial-card-radius"
          >
            <div className="font-label-caps uppercase tracking-widest text-on-surface mb-2 text-center">
              {monthNames[month]} {year}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {weekdays.map((wd) => (
                <span
                  key={`${month}-${wd}`}
                  className="text-[10px] font-label-sm uppercase text-on-surface-variant py-1"
                >
                  {wd}
                </span>
              ))}

              {cells.map((day, idx) => {
                if (!day) return <span key={`pub-e-${idx}`} className="h-8" />;
                const iso = toIsoDate(year, month, day);
                const isPast = iso < todayIso;
                const isBusy = busySet.has(iso);
                const isClickable = !isPast && !isBusy && canContact;

                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={!isClickable}
                    onClick={() => isClickable && handleProposeDate(iso)}
                    className={`h-8 text-xs transition-colors editorial-card-radius ${
                      isPast
                        ? "text-on-surface-variant/30 cursor-default"
                        : isBusy
                          ? "bg-surface-container-high/80 text-on-surface-variant/55 line-through cursor-not-allowed"
                          : isClickable
                            ? "bg-surface border border-outline-variant/35 text-on-surface hover:bg-primary hover:text-on-primary hover:border-primary cursor-pointer font-medium"
                            : "bg-surface border border-outline-variant/25 text-on-surface cursor-default"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {canContact && (
        <span className="font-label-sm uppercase tracking-widest text-on-surface-variant/75 mt-2">
          {t("calendarClickHint")}
        </span>
      )}
    </div>
  );
}
