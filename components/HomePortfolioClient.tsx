"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { ArrowUpRight, Film, Grid3X3, LayoutGrid, List } from "lucide-react";
import { SplitText } from "./reactbits/SplitText";
import { Magnet } from "./reactbits/Magnet";
import { FadeContent } from "./reactbits/FadeContent";
import { EditorialImage } from "./EditorialImage";
import { AmbilightHalo } from "./AmbilightHalo";
import { AvailabilityRadarPill } from "./AvailabilityRadarPill";
import { useAppearance } from "./AppearanceProvider";
import { useLanguage } from "./LanguageProvider";
import { formatCategoryLabel, siteConfig } from "@/lib/siteConfig";
import { translateCategory, translateSpecialties } from "@/lib/i18n";
import { formatMeasurement } from "@/lib/measurements";
import { trackEvent } from "@/lib/track";
import type { AlbumCategory, AlbumData, AlbumPhoto, ProfileData } from "@/lib/types";
import type { CardRatioId, HoverEffectId } from "@/lib/themePresets";

interface HomePortfolioClientProps {
  profile: ProfileData;
  albums: AlbumData[];
}

const PHOTO_ASPECT_CLASS: Record<
  NonNullable<AlbumPhoto["aspectRatio"]>,
  string
> = {
  "3/4": "aspect-[3/4]",
  "4/5": "aspect-[4/5]",
  "4/3": "aspect-[4/3]",
  "16/10": "aspect-[16/10]",
  "9/16": "aspect-[9/16]",
  "1/1": "aspect-square",
};

function resolveCardAspectClass(
  cardRatio: CardRatioId,
  naturalAspect?: AlbumPhoto["aspectRatio"]
): string {
  if (cardRatio === "4:5") return "aspect-[4/5]";
  if (cardRatio === "1:1") return "aspect-square";
  if (cardRatio === "original") {
    return PHOTO_ASPECT_CLASS[naturalAspect || "3/4"] || "aspect-[3/4]";
  }
  return "aspect-[3/4]";
}

function resolveHoverImageClass(hoverEffect: HoverEffectId): string {
  if (hoverEffect === "bw_to_color") {
    return "grayscale group-hover:grayscale-0 transition-all duration-700 ease-out group-hover:scale-[1.015]";
  }
  if (hoverEffect === "minimal_border") {
    return "transition-transform duration-500 ease-out";
  }
  return "transition-transform duration-700 ease-out group-hover:scale-[1.035]";
}

function AlbumCardCoverMedia({
  album,
  focalX,
  focalY,
  aspectClass,
  hoverEffect,
  showCardMeta,
  categoryText,
  emptyLabel,
  motionLabel,
}: {
  album: AlbumData;
  focalX: number;
  focalY: number;
  aspectClass: string;
  hoverEffect: HoverEffectId;
  showCardMeta: boolean;
  categoryText: string;
  emptyLabel: string;
  motionLabel: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isHovering, setIsHovering] = useState(false);
  const hasCoverVideo = Boolean(album.coverVideoUrl?.trim());
  const hasStaticPoster = Boolean(album.coverImageUrl?.trim());

  const startPreview = () => {
    if (!hasCoverVideo) return;
    setIsHovering(true);
    videoRef.current?.play().catch(() => {});
  };

  const stopPreview = () => {
    if (!hasCoverVideo) return;
    setIsHovering(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  const imgHoverClass = resolveHoverImageClass(hoverEffect);
  const frameBorderClass =
    hoverEffect === "minimal_border"
      ? "border border-outline-variant/30 group-hover:border-primary group-hover:ring-1 group-hover:ring-primary transition-all duration-300"
      : "border border-outline-variant/25";

  return (
    <div
      onMouseEnter={startPreview}
      onMouseLeave={stopPreview}
      onFocus={startPreview}
      onBlur={stopPreview}
      className="relative isolate w-full glass-card"
    >
      <AmbilightHalo
        src={album.coverImageUrl}
        intensity="subtle"
        hoverBoost
        className="-inset-2.5 sm:-inset-3.5"
      />

      <div
        className={`relative z-10 w-full ${aspectClass} editorial-card-radius bg-surface-container overflow-hidden ${frameBorderClass}`}
      >
        {(!hasCoverVideo || hasStaticPoster) && (
          <EditorialImage
            src={album.coverImageUrl}
            alt={album.title}
            fill
            emptyLabel={emptyLabel}
            sizes="(max-width: 768px) 100vw, 50vw"
            className={`object-cover ${imgHoverClass}`}
            style={{
              objectPosition: `${focalX}% ${focalY}%`,
            }}
          />
        )}

        {hasCoverVideo && (
          <video
            ref={videoRef}
            src={album.coverVideoUrl}
            poster={album.coverImageUrl || undefined}
            muted
            loop
            playsInline
            preload="metadata"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
              hoverEffect === "bw_to_color"
                ? "grayscale group-hover:grayscale-0"
                : ""
            } ${
              hasStaticPoster
                ? isHovering
                  ? "opacity-100"
                  : "opacity-0"
                : "opacity-100"
            }`}
          />
        )}

        {showCardMeta && (
          <div className="absolute top-4 left-4 z-10">
            <span className="font-label-caps uppercase tracking-widest px-3 py-1 bg-surface/90 text-on-surface backdrop-blur-sm editorial-card-radius glass-surface">
              {categoryText}
            </span>
          </div>
        )}

        {hasCoverVideo && (
          <div className="absolute top-4 right-4 z-10">
            <span className="font-label-sm uppercase tracking-widest px-2.5 py-1 bg-black/75 text-white backdrop-blur-sm inline-flex items-center gap-1.5 editorial-card-radius">
              <Film className="w-3 h-3" strokeWidth={1.7} />
              <span>{motionLabel}</span>
            </span>
          </div>
        )}

        {!showCardMeta ? (
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5 z-10 pointer-events-none">
            <span className="font-label-sm uppercase tracking-[0.2em] text-white/75">
              {categoryText}
              {album.year ? ` · ${album.year}` : ""}
            </span>
            <h3 className="font-headline-md uppercase text-white mt-0.5">
              {album.title}
            </h3>
          </div>
        ) : (
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300 pointer-events-none" />
        )}
      </div>
    </div>
  );
}

export function HomePortfolioClient({
  profile,
  albums,
}: HomePortfolioClientProps) {
  const { t, lang } = useLanguage();
  const appearance = useAppearance();
  const categoryLabel = (c: string) =>
    translateCategory(c, lang, formatCategoryLabel);
  const [activeCategory, setActiveCategory] = useState<"all" | AlbumCategory>(
    "all"
  );
  const [homeViewMode, setHomeViewMode] = useState<
    "grid" | "index" | "light_table"
  >("grid");
  const [hoveredIndexAlbum, setHoveredIndexAlbum] = useState<AlbumData | null>(
    null
  );
  const [hoveredLightTableId, setHoveredLightTableId] = useState<string | null>(
    null
  );

  // Smooth spring-interpolated coordinates for the desktop floating Index preview
  const rawPointerX = useMotionValue(-400);
  const rawPointerY = useMotionValue(-400);
  const smoothPointerX = useSpring(rawPointerX, {
    stiffness: 260,
    damping: 28,
    mass: 0.42,
  });
  const smoothPointerY = useSpring(rawPointerY, {
    stiffness: 260,
    damping: 28,
    mass: 0.42,
  });

  const handleIndexMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const cardWidth = 248;
    const cardHeight = 330;
    const maxX =
      typeof window !== "undefined" ? window.innerWidth - cardWidth - 20 : 1200;
    const maxY =
      typeof window !== "undefined"
        ? window.innerHeight - cardHeight - 20
        : 800;
    const nextX = Math.min(maxX, Math.max(16, e.clientX + 28));
    const nextY = Math.min(maxY, Math.max(88, e.clientY - cardHeight / 2));
    rawPointerX.set(nextX);
    rawPointerY.set(nextY);
  };

  // Dynamically derive unique categories that have at least 1 visible album
  const dynamicCategories = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const album of albums) {
      const cat = (album.category || "editorial").trim();
      if (!cat) continue;
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([id, count]) => ({
      id,
      count,
    }));
  }, [albums]);

  const effectiveCategory =
    activeCategory === "all" ||
    dynamicCategories.some((c) => c.id === activeCategory)
      ? activeCategory
      : "all";

  const filteredAlbums =
    effectiveCategory === "all"
      ? albums
      : albums.filter((album) => album.category === effectiveCategory);

  const scrollToAlbums = () => {
    const target = document.getElementById("albumes-grid");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  const displayName = profile.name.trim() || siteConfig.brandName;
  const rawSpecialties =
    profile.specialties.length > 0
      ? profile.specialties
      : siteConfig.defaultSpecialties;
  const displaySpecialties = translateSpecialties(rawSpecialties, lang);
  const heroImage = profile.heroImageUrl.trim();
  const heightValue = formatMeasurement(
    profile.measurements.height,
    "height",
    lang
  );
  const bustVal = formatMeasurement(profile.measurements.bust, "body", lang);
  const waistVal = formatMeasurement(profile.measurements.waist, "body", lang);
  const hipsVal = formatMeasurement(profile.measurements.hips, "body", lang);
  const stripUnit = (v: string) =>
    lang === "en" ? v : v.replace(/\s*cm\.?$/i, "");
  const hasCompactStats = Boolean(bustVal && waistVal && hipsVal);
  const compactStats = hasCompactStats
    ? `${stripUnit(bustVal)} - ${stripUnit(waistVal)} - ${stripUnit(hipsVal)}`
    : "";

  const email = profile.contact.email.trim();
  const quoteText = profile.quote.text.trim();
  const isPortfolioFresh =
    !profile.name.trim() &&
    !profile.heroImageUrl.trim() &&
    !profile.bio.trim() &&
    albums.length === 0;

  if (isPortfolioFresh) {
    return (
      <div className="flex flex-col w-full">
        <section className="w-full min-h-[calc(100vh-5rem)] px-margin-mobile md:px-margin py-space-lg md:py-space-xl flex items-center justify-center bg-surface glass-transparent-bg">
          <FadeContent>
            <div className="w-full max-w-4xl mx-auto overflow-hidden grid grid-cols-1 md:grid-cols-12 gap-space-lg md:gap-space-xl items-center border border-outline-variant/30 bg-surface-container-lowest p-6 sm:p-10 lg:p-12 editorial-card-radius glass-surface">
              {/* Architectural Portrait Frame (Never an empty dark hole) */}
              <div className="md:col-span-5 flex justify-center">
                <div
                  aria-hidden="true"
                  className="w-full max-w-[260px] aspect-[3/4] bg-surface-container-low/55 border border-outline-variant/35 flex flex-col items-center justify-center p-6 text-center editorial-card-radius select-none"
                >
                  <svg
                    viewBox="0 0 80 104"
                    fill="none"
                    className="w-20 h-24 stroke-current text-on-surface/25"
                    strokeWidth="1.15"
                  >
                    <circle cx="40" cy="30" r="13" />
                    <path d="M16 92c2-19 12-30 24-30s22 11 24 30" />
                  </svg>
                  <div className="w-8 h-px bg-outline-variant/70 my-3" />
                  <span className="font-label-sm uppercase tracking-[0.22em] text-on-surface-variant/75">
                    {t("readyToConfigureTitle")}
                  </span>
                </div>
              </div>

              {/* Clean Editorial Copy & Discreet /admin Link */}
              <div className="md:col-span-7 min-w-0 flex flex-col items-center md:items-start text-center md:text-left gap-space-sm">
                <span className="font-label-caps uppercase tracking-[0.26em] text-secondary">
                  {t("readyToConfigureKicker")}
                </span>
                <h1 className="font-headline font-semibold text-3xl sm:text-4xl lg:text-5xl leading-[1.08] tracking-tight break-words uppercase text-on-surface max-w-full">
                  {t("readyToConfigureTitle")}
                </h1>
                <p className="font-body-lg text-on-surface-variant max-w-md leading-relaxed pt-1">
                  {t("readyToConfigureBody")}
                </p>
                <div className="pt-3">
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 font-label-sm uppercase tracking-[0.2em] text-on-surface-variant hover:text-on-surface border-b border-outline-variant/60 hover:border-on-surface pb-1 transition-colors"
                  >
                    <span>{t("readyToConfigureCta")}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                  </Link>
                </div>
              </div>
            </div>
          </FadeContent>
        </section>
      </div>
    );
  }

  const isCompact = appearance.density === "compact";
  const heroLayout = appearance.heroLayout;
  const gridStyle = appearance.gridStyle;

  const renderAlbumMetadataBelow = (album: AlbumData, indexFormatted: string) => {
    if (!appearance.showCardMeta) return null;
    return (
      <div className="pt-space-sm flex items-start justify-between gap-4">
        <div>
          <h3 className="font-headline-md uppercase tracking-tight text-on-surface group-hover:opacity-75 transition-opacity">
            {album.title}
          </h3>
          <p className="font-label-sm uppercase tracking-widest text-on-surface-variant mt-1">
            {album.location ? `${album.location} · ` : ""}
            {album.photos.length} {t("photographs").toUpperCase()}
            {album.credits.styling && album.credits.styling !== "—"
              ? ` · ${t("styling").toUpperCase()} ${album.credits.styling}`
              : ""}
          </p>
        </div>
        <span className="font-label-caps uppercase tracking-wider text-secondary pt-1 shrink-0">
          {indexFormatted}
        </span>
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full">
      {/* 1. Dynamic Editorial Hero Section (split | centered | cinematic when heroImage exists) */}
      {heroLayout === "cinematic" && Boolean(heroImage) ? (
        <section className="relative w-full min-h-[calc(100vh-5rem)] bg-black border-b border-outline-variant/25 overflow-hidden flex items-end">
          {heroImage ? (
            <EditorialImage
              src={heroImage}
              alt={`${t("heroAlt")} ${displayName}`}
              fill
              priority
              sizes="100vw"
              className="object-cover"
              style={{
                objectPosition: `${profile.heroFocalX ?? 50}% ${profile.heroFocalY ?? 50}%`,
              }}
            />
          ) : (
            <div className="absolute inset-0 bg-neutral-900" />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

          <div className="relative z-10 w-full px-margin-mobile md:px-margin py-space-lg md:py-space-xl text-white flex flex-col items-start gap-space-md max-w-5xl">
            <AvailabilityRadarPill
              profile={profile}
              className="bg-black/60 border-white/25 text-white backdrop-blur-sm"
            />

            <div>
              <span className="font-label-caps uppercase tracking-[0.25em] text-white/75 mb-space-xs block">
                {profile.tagline.trim() || t("heroKicker")}
              </span>
              <SplitText
                text={displayName}
                as="h1"
                className="font-display-editorial text-white uppercase leading-none"
              />
              <p className="font-label-caps text-white/80 tracking-[0.2em] mt-space-sm uppercase">
                {displaySpecialties.join(" · ")}
              </p>
            </div>

            {(heightValue || compactStats) && (
              <div className="flex flex-wrap items-center gap-4 font-label-sm uppercase tracking-widest text-white/80">
                {heightValue && (
                  <span>
                    {t("height")} · {heightValue.toUpperCase()}
                  </span>
                )}
                {compactStats && (
                  <span>
                    {t("measurementsShort")} · {compactStats}
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-space-sm pt-1">
              <Magnet strength={0.2}>
                <button
                  type="button"
                  onClick={scrollToAlbums}
                  className="font-label-caps uppercase tracking-widest px-space-md py-3.5 bg-white text-[#0a0a0a] hover:bg-white/90 transition-colors cursor-pointer editorial-card-radius"
                >
                  {t("exploreAlbums")}
                </button>
              </Magnet>

              <Link
                href="/medidas"
                className="font-label-caps uppercase tracking-widest px-space-md py-3.5 bg-black/45 text-white border border-white/40 hover:border-white backdrop-blur-xs transition-colors editorial-card-radius"
              >
                {t("measurementsCompCard")}
              </Link>
            </div>
          </div>
        </section>
      ) : heroLayout === "centered" ? (
        <section className="relative isolate w-full min-h-[calc(100vh-5rem)] bg-surface glass-transparent-bg border-b border-outline-variant/25 px-margin-mobile md:px-margin py-space-lg flex flex-col items-center justify-center text-center gap-space-md overflow-hidden">
          {heroImage && (
            <AmbilightHalo
              src={heroImage}
              intensity="subtle"
              className="-top-24 inset-x-12 h-[65vh]"
            />
          )}

          <AvailabilityRadarPill profile={profile} />

          <div className="max-w-4xl flex flex-col items-center">
            <span className="font-label-caps uppercase tracking-[0.25em] text-secondary mb-space-xs block">
              {profile.tagline.trim() || t("heroKicker")}
            </span>
            <SplitText
              text={displayName}
              as="h1"
              className="font-display-editorial text-on-surface uppercase leading-none"
            />
          </div>

          <div className="w-full max-w-xl flex items-center justify-center my-1">
            {heroImage ? (
              <div className="relative isolate flex items-center justify-center bg-surface-container-lowest border border-outline-variant/25 p-2 sm:p-3 editorial-card-radius glass-surface">
                <AmbilightHalo
                  src={heroImage}
                  intensity="strong"
                  className="-inset-8 sm:-inset-12"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={heroImage}
                  alt={`${t("heroAlt")} ${displayName}`}
                  className="relative z-10 w-auto h-auto max-w-full max-h-[62vh] object-contain mx-auto block select-none editorial-card-radius"
                />
              </div>
            ) : (
              <div className="w-full max-w-sm aspect-[3/4] max-h-[56vh] bg-surface-container-lowest border border-outline-variant/30 flex flex-col items-center justify-center p-8 text-center editorial-card-radius glass-surface">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 80 104"
                  fill="none"
                  className="w-16 h-20 stroke-current text-on-surface/25 mb-3"
                  strokeWidth="1.15"
                >
                  <circle cx="40" cy="30" r="13" />
                  <path d="M16 92c2-19 12-30 24-30s22 11 24 30" />
                </svg>
                <span className="font-label-sm uppercase tracking-[0.22em] text-on-surface-variant">
                  {t("heroCoverPending")}
                </span>
                <Link
                  href="/admin"
                  className="mt-2.5 inline-flex items-center gap-1 font-label-sm uppercase tracking-widest text-secondary hover:text-on-surface underline underline-offset-4 transition-colors"
                >
                  <span>/admin</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-2">
            <p className="font-label-caps text-on-surface-variant tracking-[0.2em] uppercase">
              {displaySpecialties.join(" · ")}
            </p>
            {(heightValue || compactStats) && (
              <div className="flex flex-wrap items-center justify-center gap-4 font-label-sm uppercase tracking-widest text-on-surface-variant">
                {heightValue && (
                  <span>
                    {t("height")} · {heightValue.toUpperCase()}
                  </span>
                )}
                {compactStats && (
                  <span>
                    {t("measurementsShort")} · {compactStats}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-space-sm pt-1">
            <Magnet strength={0.2}>
              <button
                type="button"
                onClick={scrollToAlbums}
                className="font-label-caps uppercase tracking-widest px-space-md py-3.5 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors cursor-pointer editorial-card-radius glass-sheen"
              >
                {t("exploreAlbums")}
              </button>
            </Magnet>

            <Link
              href="/medidas"
              className="font-label-caps uppercase tracking-widest px-space-md py-3.5 bg-surface text-on-surface border border-outline-variant/50 hover:border-on-surface transition-colors editorial-card-radius glass-pill"
            >
              {t("measurementsCompCard")}
            </Link>
          </div>
        </section>
      ) : (
        <section className="relative isolate w-full min-h-[calc(100vh-5rem)] bg-surface glass-transparent-bg border-b border-outline-variant/25 px-margin-mobile md:px-margin py-space-md md:py-space-lg flex items-center overflow-hidden">
          {heroImage && (
            <AmbilightHalo
              src={heroImage}
              intensity="subtle"
              className="-top-24 right-0 left-1/4 h-[78vh]"
            />
          )}

          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-space-lg lg:gap-space-xl items-center">
            {/* Mobile: Photo Stacked on Top (order-1) / Desktop: Right 50% */}
            <div className="order-1 lg:order-2 lg:col-span-6 w-full flex items-center justify-center">
              {heroImage ? (
                <div className="relative isolate w-full flex items-center justify-center bg-surface-container-lowest border border-outline-variant/25 p-2 sm:p-3 editorial-card-radius glass-surface">
                  <AmbilightHalo
                    src={heroImage}
                    intensity="strong"
                    className="-inset-8 sm:-inset-14"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroImage}
                    alt={`${t("heroAlt")} ${displayName}`}
                    className="relative z-10 w-auto h-auto max-w-full max-h-[72vh] lg:max-h-[82vh] object-contain mx-auto block select-none transition-transform duration-700 ease-out editorial-card-radius"
                  />
                </div>
              ) : (
                <div className="w-full max-w-md aspect-[3/4] max-h-[70vh] bg-surface-container-lowest border border-outline-variant/30 flex flex-col items-center justify-center p-8 text-center editorial-card-radius glass-surface">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 80 104"
                    fill="none"
                    className="w-20 h-24 stroke-current text-on-surface/25 mb-3"
                    strokeWidth="1.15"
                  >
                    <circle cx="40" cy="30" r="13" />
                    <path d="M16 92c2-19 12-30 24-30s22 11 24 30" />
                  </svg>
                  <span className="font-label-sm uppercase tracking-[0.22em] text-on-surface-variant">
                    {t("heroCoverPending")}
                  </span>
                  <Link
                    href="/admin"
                    className="mt-2.5 inline-flex items-center gap-1 font-label-sm uppercase tracking-widest text-secondary hover:text-on-surface underline underline-offset-4 transition-colors"
                  >
                    <span>/admin</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile: Text Below Photo (order-2) / Desktop: Left 50% */}
            <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col justify-center items-start gap-space-md">
              <AvailabilityRadarPill profile={profile} />

              <div>
                <span className="font-label-caps uppercase tracking-[0.25em] text-secondary mb-space-xs block">
                  {profile.tagline.trim() || t("heroKicker")}
                </span>
                <SplitText
                  text={displayName}
                  as="h1"
                  className="font-display-editorial text-on-surface uppercase leading-none"
                />
                <p className="font-label-caps text-on-surface-variant tracking-[0.2em] mt-space-sm uppercase">
                  {displaySpecialties.join(" · ")}
                </p>
              </div>

              <div className="w-full pt-space-sm border-t border-outline-variant/25 flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2 font-label-sm uppercase tracking-widest text-on-surface-variant">
                  <span>
                    {profile.bookingLocation.trim() || t("tickerCities")}
                  </span>
                </div>

                <div className="flex items-center gap-space-sm text-on-surface font-label-caps uppercase">
                  <span className="relative flex h-2 w-2">
                    {profile.availableForBooking && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                    )}
                    <span
                      className={`relative inline-flex rounded-full h-2 w-2 ${
                        profile.availableForBooking
                          ? "bg-emerald-500"
                          : "bg-outline-variant"
                      }`}
                    />
                  </span>
                  <span className="tracking-[0.15em]">
                    {profile.bookingStatusText.trim() ||
                      t("defaultBookingStatus")}
                  </span>
                </div>

                {(heightValue || compactStats) && (
                  <div className="flex flex-wrap items-center gap-4 pt-1 font-label-sm uppercase tracking-widest text-on-surface-variant">
                    {heightValue && (
                      <span>
                        {t("height")} · {heightValue.toUpperCase()}
                      </span>
                    )}
                    {compactStats && (
                      <span>
                        {t("measurementsShort")} · {compactStats}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-space-sm pt-2">
                <Magnet strength={0.2}>
                  <button
                    type="button"
                    onClick={scrollToAlbums}
                    className="font-label-caps uppercase tracking-widest px-space-md py-3.5 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors cursor-pointer editorial-card-radius glass-sheen"
                  >
                    {t("exploreAlbums")}
                  </button>
                </Magnet>

                <Link
                  href="/medidas"
                  className="font-label-caps uppercase tracking-widest px-space-md py-3.5 bg-surface text-on-surface border border-outline-variant/50 hover:border-on-surface transition-colors editorial-card-radius glass-pill"
                >
                  {t("measurementsCompCard")}
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. Spec Ticker Bar */}
      <section className="w-full bg-surface-container-low border-b border-outline-variant/25 px-margin-mobile md:px-margin py-4">
        <div className="flex flex-wrap items-center justify-between gap-4 font-label-caps uppercase tracking-widest text-on-surface-variant">
          <div className="flex items-center gap-space-md">
            <span>{t("tickerCities")}</span>
            <span className="hidden sm:inline text-outline-variant">•</span>
            <span className="hidden sm:inline">
              {t("tickerAvailability")}
            </span>
          </div>

          <div className="flex items-center gap-space-sm text-on-surface">
            <span className="relative flex h-2 w-2">
              {profile.availableForBooking && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  profile.availableForBooking
                    ? "bg-emerald-500"
                    : "bg-outline-variant"
                }`}
              />
            </span>
            <span className="tracking-[0.15em]">
              {profile.bookingStatusText.trim() || t("defaultBookingStatus")}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Filter & Archive Header */}
      <section
        className={`w-full px-margin-mobile md:px-margin ${
          isCompact ? "pt-space-lg pb-space-sm" : "pt-space-xl pb-space-md"
        } flex flex-col items-center`}
      >
        <span className="font-label-caps uppercase tracking-[0.25em] text-secondary mb-space-xs text-center">
          {t("archiveKicker")}
        </span>
        <h2 className="font-headline-lg uppercase text-on-surface tracking-tight text-center">
          {t("archiveTitle")}
        </h2>

        {albums.length > 0 && (
          <div className="mt-space-lg w-full flex flex-col md:flex-row items-center justify-between gap-3">
            {dynamicCategories.length > 1 ? (
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-1 md:gap-space-xs bg-surface-container p-1 border border-outline-variant/25 editorial-card-radius glass-surface">
                <button
                  type="button"
                  onClick={() => setActiveCategory("all")}
                  className={`font-label-caps uppercase tracking-wider px-space-md py-2.5 transition-all duration-200 cursor-pointer editorial-card-radius ${
                    effectiveCategory === "all"
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {`${t("all")} (${albums.length})`}
                </button>
                {dynamicCategories.map((cat) => {
                  const isActive = effectiveCategory === cat.id;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`font-label-caps uppercase tracking-wider px-space-md py-2.5 transition-all duration-200 cursor-pointer editorial-card-radius ${
                        isActive
                          ? "bg-primary text-on-primary"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {categoryLabel(cat.id)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="hidden md:block" />
            )}

            {/* Minimalist 3-Way View Switch: GRILLA vs ÍNDICE vs MESA DE LUZ */}
            <div
              role="group"
              aria-label="Selector de vista de álbumes"
              className="inline-flex flex-wrap items-center justify-center bg-surface-container p-1 border border-outline-variant/25 shrink-0 editorial-card-radius glass-surface"
            >
              <button
                type="button"
                onClick={() => {
                  setHomeViewMode("grid");
                  setHoveredIndexAlbum(null);
                  setHoveredLightTableId(null);
                }}
                aria-pressed={homeViewMode === "grid"}
                className={`inline-flex items-center gap-1.5 font-label-caps uppercase tracking-wider px-3.5 py-2 transition-colors cursor-pointer editorial-card-radius ${
                  homeViewMode === "grid"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>{t("viewGrid")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHomeViewMode("index");
                  setHoveredLightTableId(null);
                }}
                aria-pressed={homeViewMode === "index"}
                className={`inline-flex items-center gap-1.5 font-label-caps uppercase tracking-wider px-3.5 py-2 transition-colors cursor-pointer editorial-card-radius ${
                  homeViewMode === "index"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <List className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>{t("viewIndex")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHomeViewMode("light_table");
                  setHoveredIndexAlbum(null);
                }}
                aria-pressed={homeViewMode === "light_table"}
                className={`inline-flex items-center gap-1.5 font-label-caps uppercase tracking-wider px-3.5 py-2 transition-colors cursor-pointer editorial-card-radius ${
                  homeViewMode === "light_table"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>{t("viewLightTable")}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 4. Dual Monograph View (4 Grid Styles OR Editorial Typographic Index) */}
      <section
        id="albumes-grid"
        className={`w-full ${
          homeViewMode === "grid" && gridStyle === "full_bleed"
            ? "px-1.5 md:px-2"
            : "px-margin-mobile md:px-margin"
        } ${isCompact ? "py-space-sm pb-space-lg" : "py-space-md pb-space-xl"}`}
      >
        {albums.length === 0 ? (
          <FadeContent>
            <div className="max-w-3xl mx-auto py-space-xl px-space-md border border-outline-variant/35 bg-surface-container-lowest flex flex-col items-center text-center gap-space-sm editorial-card-radius">
              <span className="font-label-caps uppercase tracking-[0.28em] text-secondary">
                {t("emptyArchiveKicker")}
              </span>
              <h3 className="font-headline-lg uppercase text-on-surface tracking-tight">
                {t("emptyArchiveTitle")}
              </h3>
              <p className="font-body-lg text-on-surface-variant max-w-lg">
                {t("emptyArchiveDescription")}
              </p>
              <Link
                href="/admin"
                className="mt-3 inline-flex items-center gap-1.5 font-label-caps uppercase tracking-widest text-on-surface-variant hover:text-on-surface border-b border-outline-variant hover:border-on-surface pb-1 transition-colors"
              >
                <span>{t("uploadFirstAlbum")}</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.6} />
              </Link>
            </div>
          </FadeContent>
        ) : filteredAlbums.length === 0 ? (
          <div className="w-full py-space-xl text-center border border-outline-variant/30 bg-surface-container-low flex flex-col items-center gap-3 editorial-card-radius">
            <p className="font-label-caps uppercase text-on-surface-variant">
              {t("noAlbumsInCategory")}
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className="font-label-caps uppercase underline underline-offset-4 text-on-surface hover:text-secondary cursor-pointer"
            >
              {t("seeAllAlbums")}
            </button>
          </div>
        ) : homeViewMode === "index" ? (
          <div
            onMouseMove={handleIndexMouseMove}
            onMouseLeave={() => setHoveredIndexAlbum(null)}
            className="w-full"
          >
            <div className="hidden md:grid md:grid-cols-12 gap-4 pb-3 border-b border-outline-variant/40 font-label-sm uppercase tracking-[0.2em] text-secondary">
              <span className="col-span-1">{t("indexColNum")}</span>
              <span className="col-span-5">{t("indexColTitle")}</span>
              <span className="col-span-2">{t("indexColCategory")}</span>
              <span className="col-span-3">{t("indexColClientLoc")}</span>
              <span className="col-span-1 text-right">{t("indexColYear")}</span>
            </div>

            <div className="divide-y divide-outline-variant/30 border-t md:border-t-0 border-b border-outline-variant/40">
              {filteredAlbums.map((album, idx) => {
                const indexFormatted = String(idx + 1).padStart(2, "0");
                const categoryText = categoryLabel(album.category);
                const coverPhoto =
                  album.photos.find((p) => p.isCover) || album.photos[0];
                const focalX = coverPhoto?.focalX ?? 50;
                const focalY = coverPhoto?.focalY ?? 50;
                const clientLocation =
                  [album.client?.trim(), album.location?.trim()]
                    .filter(Boolean)
                    .join(" · ") || "—";

                return (
                  <Link
                    key={`idx-${album._id}`}
                    href={`/album/${album.slug}`}
                    onMouseEnter={(e) => {
                      rawPointerX.set(e.clientX + 28);
                      rawPointerY.set(e.clientY - 165);
                      setHoveredIndexAlbum(album);
                    }}
                    onFocus={() => setHoveredIndexAlbum(album)}
                    onBlur={() => setHoveredIndexAlbum(null)}
                    className="group py-4 md:py-5 flex items-center gap-3.5 md:grid md:grid-cols-12 md:gap-4 hover:bg-surface-container-low/65 transition-colors px-1 md:px-2"
                  >
                    <span className="font-label-caps uppercase tracking-widest text-secondary md:col-span-1 shrink-0">
                      {indexFormatted}
                    </span>

                    <div className="md:hidden relative w-14 aspect-[3/4] bg-surface-container overflow-hidden border border-outline-variant/30 shrink-0 editorial-card-radius">
                      {album.coverImageUrl ? (
                        <EditorialImage
                          src={album.coverImageUrl}
                          alt={album.title}
                          fill
                          sizes="64px"
                          className="object-cover"
                          style={{
                            objectPosition: `${focalX}% ${focalY}%`,
                          }}
                        />
                      ) : album.coverVideoUrl ? (
                        <video
                          src={album.coverVideoUrl}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>

                    <div className="flex-1 min-w-0 md:col-span-5">
                      <h3 className="font-headline-md uppercase tracking-tight text-on-surface group-hover:translate-x-1 transition-transform truncate">
                        {album.title}
                      </h3>
                      <div className="md:hidden flex flex-wrap items-center gap-1.5 mt-0.5 font-label-sm uppercase tracking-wider text-on-surface-variant">
                        <span>{categoryText}</span>
                        {clientLocation !== "—" && (
                          <>
                            <span>·</span>
                            <span className="truncate">{clientLocation}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <span className="hidden md:inline-block md:col-span-2 font-label-caps uppercase tracking-wider text-on-surface-variant truncate">
                      {categoryText}
                    </span>

                    <span className="hidden md:inline-block md:col-span-3 font-body-md text-on-surface-variant truncate">
                      {clientLocation}
                    </span>

                    <span className="md:col-span-1 font-label-caps uppercase tracking-wider text-on-surface-variant group-hover:text-on-surface inline-flex items-center justify-end gap-1 shrink-0">
                      <span>{album.year || "—"}</span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                        strokeWidth={1.7}
                      />
                    </span>
                  </Link>
                );
              })}
            </div>

            <AnimatePresence>
              {hoveredIndexAlbum && (
                <motion.div
                  key={hoveredIndexAlbum._id}
                  style={{ x: smoothPointerX, y: smoothPointerY }}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="hidden md:block pointer-events-none fixed top-0 left-0 z-40 w-60 bg-surface-container-lowest border border-outline-variant/50 p-1.5 shadow-2xl editorial-card-radius glass-surface"
                >
                  {(() => {
                    const cp =
                      hoveredIndexAlbum.photos.find((p) => p.isCover) ||
                      hoveredIndexAlbum.photos[0];
                    const fx = cp?.focalX ?? 50;
                    const fy = cp?.focalY ?? 50;
                    return (
                      <div className="relative w-full aspect-[3/4] bg-surface-container overflow-hidden editorial-card-radius">
                        {hoveredIndexAlbum.coverVideoUrl ? (
                          <video
                            src={hoveredIndexAlbum.coverVideoUrl}
                            poster={hoveredIndexAlbum.coverImageUrl || undefined}
                            autoPlay
                            muted
                            loop
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <EditorialImage
                            src={hoveredIndexAlbum.coverImageUrl}
                            alt={hoveredIndexAlbum.title}
                            fill
                            emptyLabel={t("coverPending")}
                            sizes="240px"
                            className="object-cover"
                            style={{
                              objectPosition: `${fx}% ${fy}%`,
                            }}
                          />
                        )}
                      </div>
                    );
                  })()}
                  <div className="pt-1.5 px-1 pb-0.5 flex items-center justify-between gap-2">
                    <span className="font-label-sm uppercase tracking-wider text-on-surface truncate">
                      {hoveredIndexAlbum.title}
                    </span>
                    <span className="font-label-sm uppercase text-secondary shrink-0">
                      {hoveredIndexAlbum.photos.length}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : homeViewMode === "light_table" ? (
          /* 3rd View: MESA DE LUZ (Panoramic Aerial Contact Sheet) */
          <div
            onMouseLeave={() => setHoveredLightTableId(null)}
            className="w-full py-space-md md:py-space-lg px-3 sm:px-8 md:px-12 bg-surface-container-lowest/65 border border-outline-variant/25 editorial-card-radius glass-surface"
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5 sm:gap-7 md:gap-9 items-start">
              {filteredAlbums.map((album, idx) => {
                const indexFormatted = String(idx + 1).padStart(2, "0");
                const categoryText = categoryLabel(album.category);
                const coverPhoto =
                  album.photos.find((p) => p.isCover) || album.photos[0];
                const focalX = coverPhoto?.focalX ?? 50;
                const focalY = coverPhoto?.focalY ?? 50;
                const isHovered = hoveredLightTableId === album._id;
                const isDimmed =
                  hoveredLightTableId !== null &&
                  hoveredLightTableId !== album._id;

                return (
                  <Link
                    key={`lt-${album._id}`}
                    href={`/album/${album.slug}`}
                    onMouseEnter={() => setHoveredLightTableId(album._id)}
                    onFocus={() => setHoveredLightTableId(album._id)}
                    onBlur={() => setHoveredLightTableId(null)}
                    className={`group relative isolate flex flex-col transition-all duration-500 ease-out ${
                      isHovered
                        ? "scale-[1.06] z-10 opacity-100"
                        : isDimmed
                          ? "opacity-45"
                          : "opacity-100"
                    }`}
                  >
                    {/* Contact-Sheet Top Numbering */}
                    <div className="flex items-center justify-between pb-1.5 px-0.5 font-label-sm uppercase tracking-[0.2em] text-secondary">
                      <span>{indexFormatted}</span>
                      <span>{album.photos.length}F</span>
                    </div>

                    {/* Framed Thumbnail + Ambilight Halo on Hover */}
                    <div className="relative isolate w-full glass-card">
                      <AmbilightHalo
                        src={album.coverImageUrl}
                        intensity={isHovered ? "strong" : "subtle"}
                        hoverBoost
                        className={`-inset-3.5 transition-opacity duration-500 ${
                          isHovered ? "opacity-100" : "opacity-35"
                        }`}
                      />

                      <div className="relative z-10 w-full aspect-[3/4] bg-surface-container overflow-hidden border border-outline-variant/35 group-hover:border-primary transition-colors editorial-card-radius p-1 sm:p-1.5">
                        <div className="relative w-full h-full overflow-hidden editorial-card-radius bg-surface-container-low">
                          {album.coverVideoUrl && isHovered ? (
                            <video
                              src={album.coverVideoUrl}
                              poster={album.coverImageUrl || undefined}
                              autoPlay
                              muted
                              loop
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <EditorialImage
                              src={album.coverImageUrl}
                              alt={album.title}
                              fill
                              emptyLabel={t("coverPending")}
                              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 25vw, 18vw"
                              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                              style={{
                                objectPosition: `${focalX}% ${focalY}%`,
                              }}
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Floating Caption Below (Always visible on mobile, floats into focus on desktop hover) */}
                    <div
                      className={`pt-2 px-0.5 flex flex-col transition-all duration-300 ${
                        isHovered
                          ? "md:opacity-100 md:translate-y-0"
                          : "md:opacity-80 md:group-hover:opacity-100"
                      }`}
                    >
                      <span className="font-title-md uppercase tracking-tight text-on-surface truncate leading-snug">
                        {album.title}
                      </span>
                      <span className="font-label-sm uppercase tracking-widest text-secondary truncate">
                        {categoryText}
                        {album.year ? ` · ${album.year}` : ""}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : gridStyle === "masonry" ? (
          <div
            className={`columns-1 md:columns-2 lg:columns-3 ${
              isCompact ? "gap-4 space-y-4" : "gap-6 space-y-8"
            }`}
          >
            {filteredAlbums.map((album, idx) => {
              const categoryText = categoryLabel(album.category);
              const indexFormatted = String(idx + 1).padStart(2, "0");
              const coverPhoto =
                album.photos.find((p) => p.isCover) || album.photos[0];
              const focalX = coverPhoto?.focalX ?? 50;
              const focalY = coverPhoto?.focalY ?? 50;
              // Alternate organic masonry ratios when photos don't carry heterogeneous dimensions
              const fallbackNaturalRatio: AlbumPhoto["aspectRatio"] =
                coverPhoto?.aspectRatio ||
                (idx % 3 === 1 ? "1/1" : idx % 3 === 2 ? "4/5" : "3/4");
              const aspectClass = resolveCardAspectClass(
                appearance.cardRatio,
                fallbackNaturalRatio
              );

              return (
                <article
                  key={album._id}
                  className="break-inside-avoid group flex flex-col"
                >
                  <FadeContent delay={Math.min(idx * 0.05, 0.22)}>
                    <Link
                      href={`/album/${album.slug}`}
                      className="flex flex-col w-full"
                    >
                      <AlbumCardCoverMedia
                        album={album}
                        focalX={focalX}
                        focalY={focalY}
                        aspectClass={aspectClass}
                        hoverEffect={appearance.hoverEffect}
                        showCardMeta={appearance.showCardMeta}
                        categoryText={categoryText}
                        emptyLabel={t("coverPending")}
                        motionLabel={t("motionCoverBadge")}
                      />
                      {renderAlbumMetadataBelow(album, indexFormatted)}
                    </Link>
                  </FadeContent>
                </article>
              );
            })}
          </div>
        ) : (
          <motion.div
            layout
            className={
              gridStyle === "editorial_asymmetric"
                ? `grid grid-cols-1 md:grid-cols-12 ${
                    isCompact
                      ? "gap-x-5 gap-y-10"
                      : "gap-x-gutter gap-y-space-xl"
                  }`
                : gridStyle === "full_bleed"
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 md:gap-2"
                  : `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${
                      isCompact
                        ? "gap-4 md:gap-5"
                        : "gap-x-gutter gap-y-space-lg"
                    }`
            }
          >
            <AnimatePresence mode="popLayout">
              {filteredAlbums.map((album, idx) => {
                const categoryText = categoryLabel(album.category);
                const indexFormatted = String(idx + 1).padStart(2, "0");
                const coverPhoto =
                  album.photos.find((p) => p.isCover) || album.photos[0];
                const focalX = coverPhoto?.focalX ?? 50;
                const focalY = coverPhoto?.focalY ?? 50;

                const isWideFeature =
                  gridStyle === "editorial_asymmetric" &&
                  (idx % 4 === 0 || idx % 4 === 3);
                const asymmetricSpanClass =
                  gridStyle === "editorial_asymmetric"
                    ? isWideFeature
                      ? "md:col-span-7"
                      : "md:col-span-5 md:mt-10"
                    : "";

                const aspectClass = resolveCardAspectClass(
                  appearance.cardRatio,
                  coverPhoto?.aspectRatio
                );

                return (
                  <motion.article
                    layout
                    key={album._id}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className={`group flex flex-col ${asymmetricSpanClass}`}
                  >
                    <FadeContent delay={Math.min(idx * 0.06, 0.25)}>
                      <Link
                        href={`/album/${album.slug}`}
                        className="flex flex-col w-full"
                      >
                        <AlbumCardCoverMedia
                          album={album}
                          focalX={focalX}
                          focalY={focalY}
                          aspectClass={aspectClass}
                          hoverEffect={appearance.hoverEffect}
                          showCardMeta={
                            gridStyle === "full_bleed"
                              ? false
                              : appearance.showCardMeta
                          }
                          categoryText={categoryText}
                          emptyLabel={t("coverPending")}
                          motionLabel={t("motionCoverBadge")}
                        />

                        {gridStyle !== "full_bleed" &&
                          renderAlbumMetadataBelow(album, indexFormatted)}
                      </Link>
                    </FadeContent>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </section>

      {/* 5. Editorial Quote Section (Rendered only when quote text exists) */}
      {quoteText && (
        <FadeContent>
          <section className="w-full px-margin-mobile md:px-margin py-space-xl bg-surface-container-lowest border-y border-outline-variant/25 my-space-lg">
            <div className="max-w-4xl mx-auto flex flex-col items-center text-center">
              <span className="font-label-caps uppercase tracking-[0.3em] text-secondary mb-space-sm">
                {t("quoteKicker")}
              </span>
              <p className="font-headline-lg uppercase tracking-tight text-on-surface leading-tight max-w-3xl">
                {quoteText}
              </p>
              {profile.quote.source.trim() && (
                <div className="mt-space-md flex items-center gap-space-sm">
                  <span className="w-12 h-px bg-outline-variant" />
                  <span className="font-label-sm uppercase tracking-[0.2em] text-on-surface-variant">
                    {profile.quote.source}
                  </span>
                  <span className="w-12 h-px bg-outline-variant" />
                </div>
              )}
            </div>
          </section>
        </FadeContent>
      )}

      {/* 6. International Representation & Comp Card CTA */}
      <FadeContent>
        <section className="w-full px-margin-mobile md:px-margin py-space-xl">
          <div className="bg-surface-container border border-outline-variant/30 p-space-md md:p-space-xl flex flex-col lg:flex-row lg:items-center justify-between gap-space-lg editorial-card-radius glass-surface">
            <div className="max-w-2xl">
              <span className="font-label-caps uppercase tracking-[0.2em] text-secondary mb-space-xs block">
                {t("representationKicker")}
              </span>
              <h2 className="font-headline-lg uppercase text-on-surface tracking-tight leading-none mb-space-sm">
                {t("representationTitle")}
              </h2>
              <p className="font-body-lg text-on-surface-variant leading-relaxed mb-space-md">
                {t("representationBody")}
              </p>

              {profile.agencies.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-sm font-label-caps uppercase">
                  {profile.agencies.map((agency, idx) => (
                    <div
                      key={agency._key || `${agency.city}-${idx}`}
                      className="p-3 bg-surface border border-outline-variant/25 editorial-card-radius glass-surface"
                    >
                      <span className="text-secondary block">
                        {agency.city}
                      </span>
                      <span className="text-on-surface font-title-md">
                        {agency.agencyName}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-space-sm items-stretch lg:min-w-[280px]">
              <Magnet className="w-full" strength={0.22}>
                <Link
                  href="/medidas?print=1"
                  className="w-full block font-label-caps uppercase tracking-widest text-center px-space-md py-4 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors duration-150 editorial-card-radius glass-sheen"
                >
                  {t("downloadCompCardPdf")}
                </Link>
              </Magnet>

              {email ? (
                <a
                  href={`mailto:${email}?subject=${encodeURIComponent(
                    `${t("fullBookSubject")} — ${displayName}`
                  )}`}
                  onClick={() => trackEvent("booking_click")}
                  className="font-label-caps uppercase tracking-widest text-center px-space-md py-4 bg-surface text-on-surface border border-outline-variant/50 hover:bg-primary hover:text-on-primary transition-colors duration-150 editorial-card-radius glass-pill"
                >
                  {t("requestFullBook")}
                </a>
              ) : (
                <Link
                  href="/medidas"
                  className="font-label-caps uppercase tracking-widest text-center px-space-md py-4 bg-surface text-on-surface border border-outline-variant/50 hover:bg-primary hover:text-on-primary transition-colors duration-150 editorial-card-radius glass-pill"
                >
                  {t("seeMeasurementsBio")}
                </Link>
              )}

              <span className="font-label-sm uppercase tracking-widest text-center text-on-surface-variant pt-2">
                {t("compCardUpdatedLabel")}
              </span>
            </div>
          </div>
        </section>
      </FadeContent>
    </div>
  );
}
