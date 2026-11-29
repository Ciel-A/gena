"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, ExternalLink, Mail, MessageCircle } from "lucide-react";
import { EditorialImage } from "./EditorialImage";
import { AmbilightHalo } from "./AmbilightHalo";
import { AvailabilityRadarPill } from "./AvailabilityRadarPill";
import { useAppearance } from "./AppearanceProvider";
import { LanguageToggle, useLanguage } from "./LanguageProvider";
import { ThemeToggle } from "./ThemeToggle";
import { siteConfig } from "@/lib/siteConfig";
import { translateSpecialties } from "@/lib/i18n";
import { trackEvent } from "@/lib/track";
import type { ProfileData } from "@/lib/types";

interface LinksBioClientProps {
  profile: ProfileData;
  latestAlbum: { title: string; slug: string } | null;
}

export function LinksBioClient({ profile, latestAlbum }: LinksBioClientProps) {
  const { t, lang } = useLanguage();
  const appearance = useAppearance();

  const displayName = profile.name.trim() || siteConfig.brandName;
  const rawSpecialties =
    profile.specialties.length > 0
      ? profile.specialties
      : siteConfig.defaultSpecialties;
  const subtitle =
    profile.tagline.trim() ||
    translateSpecialties(rawSpecialties, lang).join(" · ");

  const hasHero = Boolean(profile.heroImageUrl.trim());
  const avatarSrc = hasHero
    ? profile.heroImageUrl.trim()
    : profile.polaroidImageUrl.trim();
  const focalX = hasHero
    ? (profile.heroFocalX ?? 50)
    : (profile.polaroidFocalX ?? 50);
  const focalY = hasHero
    ? (profile.heroFocalY ?? 50)
    : (profile.polaroidFocalY ?? 30);

  const email = profile.contact.email.trim();
  const whatsappClean = profile.contact.whatsapp.replace(/[^\d]/g, "");
  const bookingMessage = t("bookingMessage");

  const whatsappUrl = whatsappClean
    ? `https://wa.me/${whatsappClean}?text=${encodeURIComponent(bookingMessage)}`
    : "";
  const emailUrl = email
    ? `mailto:${email}?subject=${encodeURIComponent(
        `Booking / Casting — ${displayName}`
      )}&body=${encodeURIComponent(bookingMessage)}`
    : "";

  const customLinks = (profile.customLinks || []).filter(
    (l) => l.label.trim() && l.url.trim()
  );

  return (
    <main className="min-h-screen w-full bg-surface text-on-surface px-4 py-8 sm:py-12 flex flex-col items-center justify-between">
      <div className="w-full max-w-md flex flex-col gap-6">
        {/* Top Minimalist Controls */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="font-label-sm uppercase tracking-[0.2em] text-on-surface-variant hover:text-on-surface transition-colors"
          >
            ← Portfolio
          </Link>
          <div className="flex items-center gap-2.5">
            <LanguageToggle />
            {appearance.allowThemeToggle && <ThemeToggle />}
          </div>
        </div>

        {/* Vertical Editorial Bio Card */}
        <div className="relative isolate w-full border border-outline-variant/40 bg-surface-container-lowest p-6 sm:p-7 flex flex-col items-center text-center gap-5 editorial-card-radius shadow-sm glass-surface">
          <AmbilightHalo
            src={avatarSrc}
            intensity="medium"
            className="-inset-6"
          />

          {/* Portrait Frame Respecting Focal Point */}
          <div className="relative isolate w-28 h-36 sm:w-32 sm:h-40">
            <AmbilightHalo
              src={avatarSrc}
              intensity="strong"
              className="-inset-3"
            />
            <div className="relative w-full h-full bg-surface-container overflow-hidden border border-outline-variant/35 editorial-card-radius">
              <EditorialImage
                src={avatarSrc}
                alt={displayName}
                fill
                priority
                sizes="160px"
                className="object-cover"
                style={{
                  objectPosition: `${focalX}% ${focalY}%`,
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5 flex flex-col items-center">
            <h1 className="font-headline-lg uppercase text-on-surface tracking-tight leading-none">
              {displayName}
            </h1>
            <p className="font-label-sm uppercase tracking-[0.2em] text-on-surface-variant">
              {subtitle}
            </p>
          </div>

          <AvailabilityRadarPill profile={profile} className="justify-center" />

          {/* Action Links Stack */}
          <div className="w-full flex flex-col gap-2.5 pt-1">
            <Link
              href="/"
              className="w-full py-3.5 px-4 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors font-label-caps uppercase tracking-widest flex items-center justify-between editorial-card-radius glass-sheen"
            >
              <span>{t("bioViewPortfolio")}</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" strokeWidth={1.7} />
            </Link>

            <Link
              href="/medidas"
              className="w-full py-3.5 px-4 bg-surface text-on-surface border border-outline-variant/55 hover:border-on-surface transition-colors font-label-caps uppercase tracking-widest flex items-center justify-between editorial-card-radius glass-pill"
            >
              <span>{t("bioMeasurementsCompCard")}</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" strokeWidth={1.7} />
            </Link>

            {latestAlbum && (
              <Link
                href={`/album/${latestAlbum.slug}`}
                className="w-full py-3.5 px-4 bg-surface text-on-surface border border-outline-variant/55 hover:border-on-surface transition-colors font-label-caps uppercase tracking-widest flex items-center justify-between gap-2 editorial-card-radius glass-pill"
              >
                <span className="truncate">
                  {t("bioLatestAlbum")}: {latestAlbum.title}
                </span>
                <ArrowUpRight className="w-4 h-4 shrink-0" strokeWidth={1.7} />
              </Link>
            )}

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent("booking_click")}
                className="w-full py-3.5 px-4 bg-surface text-on-surface border border-outline-variant/55 hover:border-on-surface transition-colors font-label-caps uppercase tracking-widest flex items-center justify-between editorial-card-radius glass-pill"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                  <span>{t("bioWhatsappBooking")}</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
              </a>
            )}

            {emailUrl && (
              <a
                href={emailUrl}
                onClick={() => trackEvent("booking_click")}
                className="w-full py-3.5 px-4 bg-surface text-on-surface border border-outline-variant/55 hover:border-on-surface transition-colors font-label-caps uppercase tracking-widest flex items-center justify-between editorial-card-radius glass-pill"
              >
                <span className="inline-flex items-center gap-2">
                  <Mail className="w-4 h-4" strokeWidth={1.6} />
                  <span>{t("bioEmailBooking")}</span>
                </span>
                <ArrowUpRight className="w-4 h-4 shrink-0 opacity-70" />
              </a>
            )}

            {customLinks.map((item, idx) => (
              <a
                key={item._key || `cl-${idx}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 bg-surface-container-low text-on-surface border border-outline-variant/40 hover:border-on-surface transition-colors font-label-caps uppercase tracking-widest flex items-center justify-between gap-2 editorial-card-radius glass-pill"
              >
                <span className="truncate">{item.label}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <footer className="pt-8 text-center">
        <p className="font-label-sm uppercase tracking-widest text-on-surface-variant/80">
          {t("designedBy")}{" "}
          <a
            href="https://www.instagram.com/maxi_ciel/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-on-surface hover:text-secondary underline underline-offset-4 transition-colors"
          >
            Maximiliano Montenegro
          </a>
        </p>
      </footer>
    </main>
  );
}
