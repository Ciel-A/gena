"use client";

import React from "react";
import { useLanguage } from "./LanguageProvider";
import type { AvailabilityStatus, ProfileData } from "@/lib/types";

interface AvailabilityRadarPillProps {
  profile: Pick<
    ProfileData,
    "currentCity" | "availabilityStatus" | "upcomingLocation" | "upcomingDates"
  >;
  className?: string;
}

export function AvailabilityRadarPill({
  profile,
  className = "",
}: AvailabilityRadarPillProps) {
  const { t } = useLanguage();
  const city = profile.currentCity?.trim() || "";

  // Hide completely when currentCity is empty
  if (!city) return null;

  const status: AvailabilityStatus =
    profile.availabilityStatus === "on_set" ||
    profile.availabilityStatus === "closed"
      ? profile.availabilityStatus
      : "available";

  const nextLoc = profile.upcomingLocation?.trim() || "";
  const nextDates = profile.upcomingDates?.trim() || "";

  const dotColorClass =
    status === "available"
      ? "bg-emerald-500"
      : status === "on_set"
        ? "bg-amber-500"
        : "bg-neutral-400 dark:bg-neutral-500";

  const primaryLabel =
    status === "available"
      ? `${t("radarAvailable")} ${t("radarIn")} ${city}`
      : status === "on_set"
        ? `${t("radarOnSet")} · ${city}`
        : `${t("radarClosed")} · ${city}`;

  const upcomingLabel = nextLoc
    ? nextDates
      ? `${t("radarNext")}: ${nextLoc} (${nextDates})`
      : `${t("radarNext")}: ${nextLoc}`
    : "";

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-2.5 px-3.5 py-1.5 bg-surface-container-low border border-outline-variant/35 font-label-sm uppercase tracking-[0.16em] text-on-surface ${className}`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {status === "available" && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-65" />
        )}
        <span
          className={`relative inline-flex rounded-full h-2 w-2 ${dotColorClass}`}
        />
      </span>

      <span>{primaryLabel}</span>

      {upcomingLabel && (
        <>
          <span className="text-outline-variant">·</span>
          <span className="text-on-surface-variant">{upcomingLabel}</span>
        </>
      )}
    </div>
  );
}
