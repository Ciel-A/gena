"use client";

import React from "react";
import { useAppearance } from "./AppearanceProvider";

export type AmbilightIntensity = "subtle" | "medium" | "strong";

interface AmbilightHaloProps {
  src?: string | null;
  intensity?: AmbilightIntensity;
  hoverBoost?: boolean;
  forceActive?: boolean;
  className?: string;
}

const INTENSITY_CLASSES: Record<AmbilightIntensity, string> = {
  subtle: "opacity-25 dark:opacity-35",
  medium: "opacity-35 dark:opacity-50",
  strong: "opacity-45 dark:opacity-65",
};

export function AmbilightHalo({
  src,
  intensity = "medium",
  hoverBoost = false,
  forceActive,
  className = "",
}: AmbilightHaloProps) {
  const appearance = useAppearance();
  const isEnabled =
    typeof forceActive === "boolean"
      ? forceActive
      : Boolean(appearance.ambilightGlow);

  const cleanSrc = src?.trim() || "";
  if (!isEnabled || !cleanSrc) {
    return null;
  }

  const baseOpacity = INTENSITY_CLASSES[intensity];
  const hoverClasses = hoverBoost
    ? "group-hover:opacity-60 dark:group-hover:opacity-75 group-hover:scale-125"
    : "";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute -inset-3 -z-10 overflow-visible transition-all duration-700 ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={cleanSrc}
        alt=""
        decoding="async"
        className={`w-full h-full object-cover rounded-[inherit] pointer-events-none select-none blur-3xl saturate-150 scale-110 transition-all duration-700 ${baseOpacity} ${hoverClasses}`}
      />
    </div>
  );
}
