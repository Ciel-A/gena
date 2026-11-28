"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { SplitText } from "./reactbits/SplitText";
import { Magnet } from "./reactbits/Magnet";
import { FadeContent } from "./reactbits/FadeContent";
import { EditorialImage } from "./EditorialImage";
import { useLanguage } from "./LanguageProvider";
import { formatCategoryLabel, siteConfig } from "@/lib/siteConfig";
import { translateCategory } from "@/lib/i18n";
import { formatMeasurement } from "@/lib/measurements";
import { trackEvent } from "@/lib/track";
import type { AlbumCategory, AlbumData, ProfileData } from "@/lib/types";

interface HomePortfolioClientProps {
  profile: ProfileData;
  albums: AlbumData[];
}

export function HomePortfolioClient({
  profile,
  albums,
}: HomePortfolioClientProps) {
  const { t, lang } = useLanguage();
  const categoryLabel = (c: string) =>
    translateCategory(c, lang, formatCategoryLabel);
  const [activeCategory, setActiveCategory] = useState<"all" | AlbumCategory>(
    "all"
  );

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
  const displaySpecialties =
    profile.specialties.length > 0
      ? profile.specialties
      : siteConfig.defaultSpecialties;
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

  return (
    <div className="flex flex-col w-full">
      {/* 1. Split Editorial Hero Section (50/50 Desktop, Stacked Mobile without cropping) */}
      <section className="relative w-full min-h-[calc(100vh-5rem)] bg-surface border-b border-outline-variant/25 px-margin-mobile md:px-margin py-space-md md:py-space-lg flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-space-lg lg:gap-space-xl items-center">
          {/* Mobile: Photo Stacked on Top (order-1) / Desktop: Right 50% (lg:order-2 lg:col-span-6) */}
          <div className="order-1 lg:order-2 lg:col-span-6 w-full flex items-center justify-center">
            {heroImage ? (
              <div className="relative w-full flex items-center justify-center bg-surface-container-lowest border border-outline-variant/25 p-2 sm:p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={heroImage}
                  alt={`${t("heroAlt")} ${displayName}`}
                  className="w-auto h-auto max-w-full max-h-[72vh] lg:max-h-[82vh] object-contain mx-auto block select-none transition-transform duration-700 ease-out"
                />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="w-full aspect-[3/4] max-h-[75vh] bg-surface-container-low border border-outline-variant/30 flex flex-col items-center justify-center p-8 text-center"
              >
                <div className="w-10 h-px bg-outline-variant mb-3" />
                <span className="font-label-sm uppercase tracking-[0.22em] text-on-surface-variant">
                  {t("heroCoverPending")}
                </span>
              </div>
            )}
          </div>

          {/* Mobile: Text Below Photo (order-2) / Desktop: Left 50% (lg:order-1 lg:col-span-6) */}
          <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col justify-center items-start gap-space-md">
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

            {/* Cities / Booking Status & Technical Specs */}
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

            {/* Primary Editorial CTAs */}
            <div className="flex flex-wrap items-center gap-space-sm pt-2">
              <Magnet strength={0.2}>
                <button
                  type="button"
                  onClick={scrollToAlbums}
                  className="font-label-caps uppercase tracking-widest px-space-md py-3.5 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors cursor-pointer"
                >
                  {t("exploreAlbums")}
                </button>
              </Magnet>

              <Link
                href="/medidas"
                className="font-label-caps uppercase tracking-widest px-space-md py-3.5 bg-surface text-on-surface border border-outline-variant/50 hover:border-on-surface transition-colors"
              >
                {t("measurementsCompCard")}
              </Link>
            </div>
          </div>
        </div>
      </section>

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
      <section className="w-full px-margin-mobile md:px-margin pt-space-xl pb-space-md flex flex-col items-center">
        <span className="font-label-caps uppercase tracking-[0.25em] text-secondary mb-space-xs text-center">
          {t("archiveKicker")}
        </span>
        <h2 className="font-headline-lg uppercase text-on-surface tracking-tight text-center">
          {t("archiveTitle")}
        </h2>

        {albums.length > 0 && dynamicCategories.length > 1 && (
          <div className="mt-space-lg flex flex-wrap items-center justify-center gap-1 md:gap-space-sm bg-surface-container p-1 border border-outline-variant/25">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`font-label-caps uppercase tracking-wider px-space-md py-2.5 transition-all duration-200 cursor-pointer ${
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
                  className={`font-label-caps uppercase tracking-wider px-space-md py-2.5 transition-all duration-200 cursor-pointer ${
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
        )}
      </section>

      {/* 4. 2-Column Monograph Grid or Minimalist Editorial Empty State */}
      <section
        id="albumes-grid"
        className="w-full px-margin-mobile md:px-margin py-space-md pb-space-xl"
      >
        {albums.length === 0 ? (
          <FadeContent>
            <div className="max-w-3xl mx-auto py-space-xl px-space-md border border-outline-variant/35 bg-surface-container-lowest flex flex-col items-center text-center gap-space-sm">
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
          <div className="w-full py-space-xl text-center border border-outline-variant/30 bg-surface-container-low flex flex-col items-center gap-3">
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
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 gap-x-gutter gap-y-space-xl"
          >
            <AnimatePresence mode="popLayout">
              {filteredAlbums.map((album, idx) => {
                const isOffset = idx % 2 === 1;
                const categoryText = categoryLabel(album.category);
                const indexFormatted = String(idx + 1).padStart(2, "0");
                const coverPhoto =
                  album.photos.find((p) => p.isCover) || album.photos[0];
                const focalX = coverPhoto?.focalX ?? 50;
                const focalY = coverPhoto?.focalY ?? 50;

                return (
                  <motion.article
                    layout
                    key={album._id}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className={`group flex flex-col ${
                      isOffset ? "md:translate-y-8" : ""
                    }`}
                  >
                    <FadeContent delay={Math.min(idx * 0.06, 0.25)}>
                      <Link
                        href={`/album/${album.slug}`}
                        className="flex flex-col w-full"
                      >
                        <div className="relative w-full aspect-[3/4] bg-surface-container overflow-hidden border border-outline-variant/25">
                          <EditorialImage
                            src={album.coverImageUrl}
                            alt={album.title}
                            fill
                            emptyLabel={t("coverPending")}
                            sizes="(max-width: 768px) 100vw, 50vw"
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                            style={{
                              objectPosition: `${focalX}% ${focalY}%`,
                            }}
                          />
                          <div className="absolute top-4 left-4 z-10">
                            <span className="font-label-caps uppercase tracking-widest px-3 py-1 bg-surface/90 text-on-surface backdrop-blur-sm">
                              {categoryText}
                            </span>
                          </div>
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
                        </div>

                        <div className="pt-space-sm flex items-start justify-between gap-4">
                          <div>
                            <h3 className="font-headline-md uppercase tracking-tight text-on-surface group-hover:opacity-75 transition-opacity">
                              {album.title}
                            </h3>
                            <p className="font-label-sm uppercase tracking-widest text-on-surface-variant mt-1">
                              {album.location ? `${album.location} · ` : ""}
                              {album.photos.length} {t("photographs").toUpperCase()}
                              {album.credits.styling &&
                              album.credits.styling !== "—"
                                ? ` · ${t("styling").toUpperCase()} ${album.credits.styling}`
                                : ""}
                            </p>
                          </div>
                          <span className="font-label-caps uppercase tracking-wider text-secondary pt-1 shrink-0">
                            {indexFormatted}
                          </span>
                        </div>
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
          <div className="bg-surface-container border border-outline-variant/30 p-space-md md:p-space-xl flex flex-col lg:flex-row lg:items-center justify-between gap-space-lg">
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
                      className="p-3 bg-surface border border-outline-variant/25"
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
                  className="w-full block font-label-caps uppercase tracking-widest text-center px-space-md py-4 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors duration-150"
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
                  className="font-label-caps uppercase tracking-widest text-center px-space-md py-4 bg-surface text-on-surface border border-outline-variant/50 hover:bg-primary hover:text-on-primary transition-colors duration-150"
                >
                  {t("requestFullBook")}
                </a>
              ) : (
                <Link
                  href="/medidas"
                  className="font-label-caps uppercase tracking-widest text-center px-space-md py-4 bg-surface text-on-surface border border-outline-variant/50 hover:bg-primary hover:text-on-primary transition-colors duration-150"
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
