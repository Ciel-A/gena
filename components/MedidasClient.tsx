"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  Download,
  Link2,
  Mail,
  MessageCircle,
} from "lucide-react";
import { SplitText } from "./reactbits/SplitText";
import { Magnet } from "./reactbits/Magnet";
import { FadeContent } from "./reactbits/FadeContent";
import { EditorialImage } from "./EditorialImage";
import { QrCodeSvg } from "./QrCodeSvg";
import { useLanguage } from "./LanguageProvider";
import { siteConfig } from "@/lib/siteConfig";
import { formatMeasurement, type MeasurementKind } from "@/lib/measurements";
import { trackEvent } from "@/lib/track";
import type { AlbumData, ProfileData } from "@/lib/types";

interface MedidasClientProps {
  profile: ProfileData;
  featuredAlbums: AlbumData[];
}

export function MedidasClient({
  profile,
  featuredAlbums,
}: MedidasClientProps) {
  const searchParams = useSearchParams();
  const { t, lang } = useLanguage();
  const [copiedBookLink, setCopiedBookLink] = useState(false);
  const publicPortfolioUrl = siteConfig.siteUrl;

  const shouldAutoPrint = searchParams.get("print") === "1";

  useEffect(() => {
    if (!shouldAutoPrint) return;
    trackEvent("comp_card");
    const timer = setTimeout(() => {
      window.print();
    }, 650);
    return () => clearTimeout(timer);
  }, [shouldAutoPrint]);

  const handlePrintCompCard = () => {
    trackEvent("comp_card");
    window.print();
  };

  const displayName = profile.name.trim() || siteConfig.brandName;
  const displayBio = profile.bio.trim() || t("defaultBio");
  const displayLocation =
    profile.bookingLocation.trim() || t("defaultBookingLocation");
  const displaySpecialties =
    profile.specialties.length > 0
      ? profile.specialties
      : siteConfig.defaultSpecialties;

  const email = profile.contact.email.trim();
  const whatsappClean = profile.contact.whatsapp.replace(/[^\d]/g, "");
  const isProfileUnconfigured =
    !profile.name.trim() && !email && !profile.polaroidImageUrl.trim();

  const bookingMessage = t("bookingMessage");

  const handleCopyBookLink = async () => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedBookLink(true);
      setTimeout(() => setCopiedBookLink(false), 2500);
    }
  };

  const whatsappUrl = whatsappClean
    ? `https://wa.me/${whatsappClean}?text=${encodeURIComponent(bookingMessage)}`
    : "";

  const emailUrl = email
    ? `mailto:${email}?subject=${encodeURIComponent(
        `Booking / Casting — ${displayName}`
      )}&body=${encodeURIComponent(bookingMessage)}`
    : "";

  const m = profile.measurements;
  const specRows: {
    key: "height" | "chest" | "waist" | "hips" | "shoes" | "eyes" | "hair";
    raw: string;
    kind: MeasurementKind;
  }[] = [
    { key: "height", raw: m.height, kind: "height" },
    { key: "chest", raw: m.bust, kind: "body" },
    { key: "waist", raw: m.waist, kind: "body" },
    { key: "hips", raw: m.hips, kind: "body" },
    { key: "shoes", raw: m.shoes, kind: "shoes" },
    { key: "eyes", raw: m.eyes, kind: "text" },
    { key: "hair", raw: m.hair, kind: "text" },
  ];
  const specs = specRows.map((row) => ({
    id: row.key,
    label: t(row.key),
    value: formatMeasurement(row.raw, row.kind, lang) || "—",
  }));

  // Resolve 4 Comp Card Photos: user-chosen profile.compCardPhotos (up to 4) with automatic fallback to polaroid, hero, and album photos
  const compCardFourPhotos = React.useMemo(() => {
    const custom = Array.isArray(profile.compCardPhotos)
      ? profile.compCardPhotos
      : [];
    const seen = new Set<string>();
    const fallbacks: string[] = [];
    const pushUnique = (u?: string) => {
      const clean = u?.trim();
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        fallbacks.push(clean);
      }
    };
    pushUnique(profile.polaroidImageUrl);
    pushUnique(profile.heroImageUrl);
    for (const alb of featuredAlbums) {
      pushUnique(alb.coverImageUrl);
      for (const p of alb.photos) {
        pushUnique(p.imageUrl);
      }
    }

    return [0, 1, 2, 3].map((slotIdx) => {
      const chosen = custom[slotIdx]?.trim();
      if (chosen) return chosen;
      return fallbacks[slotIdx] || fallbacks[0] || "";
    });
  }, [
    profile.compCardPhotos,
    profile.polaroidImageUrl,
    profile.heroImageUrl,
    featuredAlbums,
  ]);

  const printContactParts = [
    whatsappClean ? `WHATSAPP: +${whatsappClean}` : "",
    email,
  ].filter(Boolean);

  return (
    <>
      {/* ====================================================================
          WEB VIEW: Exact Stitch Split-Screen (45% Sticky Polaroid / 55% Specs)
         ==================================================================== */}
      <div className="no-print flex flex-col lg:flex-row w-full">
        {/* Left 45% Sticky Polaroid */}
        <div className="w-full lg:w-[45%] lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] bg-surface-container-low overflow-hidden border-b lg:border-b-0 lg:border-r border-outline-variant/25">
          <div className="relative w-full h-[640px] lg:h-full">
            <EditorialImage
              src={profile.polaroidImageUrl}
              alt={`${t("polaroidAlt")} ${displayName}`}
              fill
              priority
              emptyLabel={t("polaroidPending")}
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover"
              style={{
                objectPosition: `${profile.polaroidFocalX ?? 50}% ${profile.polaroidFocalY ?? 30}%`,
              }}
            />
            <div className="absolute bottom-6 left-6 bg-surface/90 backdrop-blur-sm px-4 py-2 border border-outline-variant/30 z-10">
              <span className="font-label-sm uppercase tracking-widest text-on-surface">
                {t("polaroidLabel")}
              </span>
            </div>
          </div>
        </div>

        {/* Right 55% Bio, Measurements & Actions */}
        <div className="w-full lg:w-[55%] px-margin-mobile md:px-margin py-space-lg lg:py-space-xl flex flex-col justify-between gap-space-xl">
          <div className="flex flex-col gap-space-lg">
            {/* Availability Status Pill */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2.5 bg-surface-container-low border border-outline-variant/30 px-3.5 py-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    profile.availableForBooking
                      ? "bg-[#16a34a]"
                      : "bg-outline-variant"
                  }`}
                />
                <span className="font-label-caps uppercase text-on-surface">
                  {displayLocation}
                </span>
              </div>

              {isProfileUnconfigured && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 font-label-sm uppercase tracking-wider text-on-surface-variant hover:text-on-surface border-b border-outline-variant pb-0.5"
                >
                  <span>{t("completeProfile")}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            {/* Name & Bio */}
            <div className="flex flex-col gap-space-md">
              <SplitText
                text={displayName}
                as="h1"
                className="font-display-editorial uppercase text-on-surface"
              />
              <p className="font-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
                {displayBio}
              </p>
            </div>

            {/* Measurements Table */}
            <FadeContent>
              <div className="flex flex-col pt-space-md">
                <span className="font-label-caps uppercase text-on-surface-variant mb-space-sm">
                  {t("specsMeasurements")}
                </span>

                <div className="flex flex-col">
                  <div className="h-px w-full bg-surface-variant" />
                  {specs.map((spec) => (
                    <React.Fragment key={spec.id}>
                      <div className="flex items-center justify-between py-4">
                        <span className="font-label-caps uppercase text-on-surface-variant">
                          {spec.label}
                        </span>
                        <span className="font-title-md text-on-surface">
                          {spec.value}
                        </span>
                      </div>
                      <div className="h-px w-full bg-surface-variant" />
                    </React.Fragment>
                  ))}
                </div>
                <span className="font-label-sm uppercase tracking-widest text-on-surface-variant/70 mt-space-sm">
                  {t("unitsNote")}
                </span>
              </div>
            </FadeContent>

            {/* Agencies Compact Row */}
            {profile.agencies.length > 0 && (
              <FadeContent delay={0.1}>
                <div className="flex flex-col pt-2">
                  <span className="font-label-caps uppercase text-on-surface-variant mb-space-sm">
                    {t("agenciesRepresentation")}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {profile.agencies.map((ag, idx) => (
                      <div
                        key={ag._key || `${ag.city}-${idx}`}
                        className="p-3 bg-surface-container-low border border-outline-variant/25"
                      >
                        <span className="font-label-sm uppercase text-secondary block">
                          {ag.city}
                        </span>
                        <span className="font-title-md text-on-surface">
                          {ag.agencyName}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </FadeContent>
            )}
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-space-sm pt-space-md">
            <Magnet strength={0.24}>
              <button
                type="button"
                onClick={handlePrintCompCard}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors px-space-md py-4 font-label-caps uppercase cursor-pointer"
              >
                <Download className="w-4 h-4" strokeWidth={1.7} />
                <span>{t("downloadCompCard")} PDF</span>
              </button>
            </Magnet>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent("booking_click")}
                className="inline-flex items-center justify-center gap-2 bg-surface text-on-surface border border-on-surface hover:bg-primary hover:text-on-primary transition-colors px-space-md py-4 font-label-caps uppercase"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                <span>WhatsApp</span>
              </a>
            )}

            {emailUrl && (
              <a
                href={emailUrl}
                onClick={() => trackEvent("booking_click")}
                className="inline-flex items-center justify-center gap-2 bg-surface text-on-surface border border-on-surface hover:bg-primary hover:text-on-primary transition-colors px-space-md py-4 font-label-caps uppercase"
              >
                <Mail className="w-4 h-4" strokeWidth={1.6} />
                <span>Email</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleCopyBookLink}
              className="inline-flex items-center justify-center gap-2 bg-surface-container-low text-on-surface border border-outline-variant/60 hover:border-on-surface transition-colors px-space-md py-4 font-label-caps uppercase cursor-pointer"
            >
              {copiedBookLink ? (
                <>
                  <Check className="w-4 h-4" strokeWidth={1.8} />
                  <span>{t("copied")}</span>
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4" strokeWidth={1.6} />
                  <span>{t("copyBookLink")}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ====================================================================
          PRINT-ONLY 1-PAGE MUSEUM EDITORIAL COMP CARD (@media print)
          4 Chosen Photos + Current Measurements + Portfolio QR Code
         ==================================================================== */}
      <section className="print-only flex-col justify-between w-full h-[274mm] bg-white text-[#0a0a0a] p-2">
        {/* Masthead + Clean QR Code */}
        <header className="flex items-center justify-between border-b-2 border-[#0a0a0a] pb-3 gap-4">
          <div>
            <span className="text-[9pt] font-semibold tracking-[0.22em] uppercase text-[#5e5e5e] block">
              COMPOSITE CARD · DIRECT BOOKING &amp; REPRESENTATION
            </span>
            <h1
              style={{ fontFamily: "var(--font-syne), sans-serif" }}
              className="text-[26pt] font-bold uppercase tracking-tight leading-none mt-1 text-[#0a0a0a]"
            >
              {displayName}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right text-[8pt] uppercase tracking-[0.14em] text-[#444748]">
              <div>{displaySpecialties.join(" · ")}</div>
              {email && (
                <div className="font-semibold text-[#0a0a0a] mt-0.5">
                  {email}
                </div>
              )}
              <div className="text-[7pt] text-[#5e5e5e] mt-0.5">
                {t("officialPortfolio")}
              </div>
            </div>
            <div className="p-1 border border-[#0a0a0a] bg-white shrink-0">
              <QrCodeSvg value={publicPortfolioUrl} size={52} />
            </div>
          </div>
        </header>

        {/* 4-Photo Editorial Composite Grid */}
        <div className="grid grid-cols-12 gap-3 my-3.5 h-[175mm] overflow-hidden">
          {/* Photo 1: Primary Left Portrait (7 cols) */}
          <div className="col-span-7 relative h-full bg-[#f3f3f3] border border-[#e5e5e5] overflow-hidden">
            <EditorialImage
              src={compCardFourPhotos[0]}
              alt={`${displayName} — Comp Card 01`}
              fill
              priority
              emptyLabel="Fotografía Principal 01"
              className="object-cover object-top"
            />
          </div>

          {/* Photos 2, 3, 4: Right Column (5 cols: 1 top + 2 bottom side-by-side) */}
          <div className="col-span-5 flex flex-col gap-3 h-full">
            <div className="relative flex-1 bg-[#f3f3f3] border border-[#e5e5e5] overflow-hidden">
              <EditorialImage
                src={compCardFourPhotos[1]}
                alt={`${displayName} — Comp Card 02`}
                fill
                priority
                emptyLabel="Toma Editorial 02"
                className="object-cover object-center"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 flex-1">
              <div className="relative h-full bg-[#f3f3f3] border border-[#e5e5e5] overflow-hidden">
                <EditorialImage
                  src={compCardFourPhotos[2]}
                  alt={`${displayName} — Comp Card 03`}
                  fill
                  priority
                  emptyLabel="Toma Editorial 03"
                  className="object-cover object-center"
                />
              </div>
              <div className="relative h-full bg-[#f3f3f3] border border-[#e5e5e5] overflow-hidden">
                <EditorialImage
                  src={compCardFourPhotos[3]}
                  alt={`${displayName} — Comp Card 04`}
                  fill
                  priority
                  emptyLabel="Toma Editorial 04"
                  className="object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Technical Measurements Strip */}
        <div className="border-y border-[#0a0a0a] py-2.5 grid grid-cols-7 gap-2 text-center">
          {specs.map((spec) => (
            <div key={`print-${spec.id}`} className="flex flex-col">
              <span className="text-[7.5pt] uppercase tracking-[0.16em] text-[#5e5e5e]">
                {spec.label}
              </span>
              <span className="text-[10.5pt] font-semibold text-[#0a0a0a] mt-0.5">
                {spec.value}
              </span>
            </div>
          ))}
        </div>

        {/* Representation & Contact Footer */}
        <footer className="pt-2.5 flex items-center justify-between text-[8pt] uppercase tracking-[0.14em] text-[#444748]">
          <div className="flex items-center gap-4">
            {profile.agencies.map((ag, idx) => (
              <span key={`print-ag-${idx}`}>
                <strong className="text-[#0a0a0a]">{ag.city}:</strong>{" "}
                {ag.agencyName}
              </span>
            ))}
          </div>
          <div>{printContactParts.join(" · ")}</div>
        </footer>
      </section>
    </>
  );
}
