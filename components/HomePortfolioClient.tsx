"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { SplitText } from "./reactbits/SplitText";
import { Magnet } from "./reactbits/Magnet";
import { FadeContent } from "./reactbits/FadeContent";
import { EditorialImage } from "./EditorialImage";
import { siteConfig } from "@/lib/siteConfig";
import type { AlbumCategory, AlbumData, ProfileData } from "@/lib/types";

interface HomePortfolioClientProps {
  profile: ProfileData;
  albums: AlbumData[];
}

export function HomePortfolioClient({
  profile,
  albums,
}: HomePortfolioClientProps) {
  const [activeCategory, setActiveCategory] = useState<"all" | AlbumCategory>(
    "all"
  );

  const filteredAlbums =
    activeCategory === "all"
      ? albums
      : albums.filter((album) => album.category === activeCategory);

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
  const heightValue = profile.measurements.height.trim();
  const bustNum = profile.measurements.bust.replace(/[^\d]/g, "");
  const waistNum = profile.measurements.waist.replace(/[^\d]/g, "");
  const hipsNum = profile.measurements.hips.replace(/[^\d]/g, "");
  const hasCompactStats = Boolean(bustNum && waistNum && hipsNum);
  const compactStats = hasCompactStats
    ? `${bustNum} - ${waistNum} - ${hipsNum}`
    : "";

  const email = profile.contact.email.trim();
  const quoteText = profile.quote.text.trim();

  return (
    <div className="flex flex-col w-full">
      {/* 1. Editorial Hero Section (88vh bleeding under translucent navbar) */}
      <section className="relative w-full h-[88vh] min-h-[640px] -mt-20 overflow-hidden bg-[#111111] flex items-end justify-between px-margin-mobile md:px-margin pb-space-lg">
        {heroImage ? (
          <div className="absolute inset-0 w-full h-full overflow-hidden">
            <EditorialImage
              src={heroImage}
              alt={`Retrato editorial principal de ${displayName}`}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center brightness-[0.92] contrast-[1.05] transition-transform duration-1000 ease-out hover:scale-[1.015]"
            />
          </div>
        ) : (
          /* Minimalist Studio Architectural Canvas when no Hero photo is uploaded yet */
          <div
            aria-hidden="true"
            className="absolute inset-0 w-full h-full bg-[#111111]"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
              backgroundSize: "96px 96px",
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15 pointer-events-none" />

        <div className="relative z-10 w-full flex flex-col md:flex-row md:items-end justify-between gap-space-md pt-32">
          <div className="max-w-3xl">
            <span className="font-label-caps uppercase tracking-[0.25em] text-white/80 mb-space-xs block">
              {profile.tagline.trim() || siteConfig.heroKicker}
            </span>
            <SplitText
              text={displayName}
              as="h1"
              className="font-display-editorial text-white uppercase leading-none"
            />
            <p className="font-label-caps text-white/90 tracking-[0.2em] mt-space-sm uppercase">
              {displaySpecialties.join(" · ")}
            </p>
          </div>

          <div className="flex items-center gap-space-lg self-end md:self-auto">
            {(heightValue || compactStats) && (
              <div className="hidden md:flex flex-col items-end text-right">
                {heightValue && (
                  <span className="font-label-sm uppercase tracking-widest text-white/85">
                    ALTURA · {heightValue.toUpperCase()}
                  </span>
                )}
                {compactStats && (
                  <span className="font-label-sm uppercase tracking-widest text-white/75 mt-0.5">
                    MEDIDAS · {compactStats}
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={scrollToAlbums}
              className="flex flex-col items-center gap-2 text-white group cursor-pointer"
            >
              <span className="font-label-sm tracking-[0.25em] uppercase text-white/75 group-hover:text-white transition-colors">
                SCROLL
              </span>
              <div className="w-px h-10 bg-white/35 group-hover:bg-white transition-colors relative overflow-hidden">
                <div className="w-full h-1/2 bg-white animate-pulse" />
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Spec Ticker Bar */}
      <section className="w-full bg-surface-container-low border-b border-outline-variant/25 px-margin-mobile md:px-margin py-4">
        <div className="flex flex-wrap items-center justify-between gap-4 font-label-caps uppercase tracking-widest text-on-surface-variant">
          <div className="flex items-center gap-space-md">
            <span>{siteConfig.tickerCities}</span>
            <span className="hidden sm:inline text-outline-variant">•</span>
            <span className="hidden sm:inline">
              {siteConfig.tickerAvailability}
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
              {profile.bookingStatusText.trim() ||
                siteConfig.defaultBookingStatus}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Filter & Archive Header */}
      <section className="w-full px-margin-mobile md:px-margin pt-space-xl pb-space-md flex flex-col items-center">
        <span className="font-label-caps uppercase tracking-[0.25em] text-secondary mb-space-xs text-center">
          {siteConfig.archiveKicker}
        </span>
        <h2 className="font-headline-lg uppercase text-on-surface tracking-tight text-center">
          {siteConfig.archiveTitle}
        </h2>

        {albums.length > 0 && (
          <div className="mt-space-lg flex flex-wrap items-center justify-center gap-1 md:gap-space-sm bg-surface-container p-1 border border-outline-variant/25">
            {siteConfig.categories.map((cat) => {
              const isActive = activeCategory === cat.id;
              const countLabel =
                cat.id === "all"
                  ? `${cat.label} (${albums.length})`
                  : cat.label;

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
                  {countLabel}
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
                {siteConfig.emptyArchiveKicker}
              </span>
              <h3 className="font-headline-lg uppercase text-on-surface tracking-tight">
                {siteConfig.emptyArchiveTitle}
              </h3>
              <p className="font-body-lg text-on-surface-variant max-w-lg">
                {siteConfig.emptyArchiveDescription}
              </p>
              <Link
                href="/admin"
                className="mt-3 inline-flex items-center gap-1.5 font-label-caps uppercase tracking-widest text-on-surface-variant hover:text-on-surface border-b border-outline-variant hover:border-on-surface pb-1 transition-colors"
              >
                <span>Cargar primer álbum en CMS</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.6} />
              </Link>
            </div>
          </FadeContent>
        ) : filteredAlbums.length === 0 ? (
          <div className="w-full py-space-xl text-center border border-outline-variant/30 bg-surface-container-low flex flex-col items-center gap-3">
            <p className="font-label-caps uppercase text-on-surface-variant">
              No hay álbumes publicados en esta categoría.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className="font-label-caps uppercase underline underline-offset-4 text-on-surface hover:text-secondary cursor-pointer"
            >
              Ver todos los álbumes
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
                const categoryText =
                  siteConfig.categoryLabels[album.category] || album.category;
                const indexFormatted = String(idx + 1).padStart(2, "0");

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
                            emptyLabel="Portada pendiente"
                            sizes="(max-width: 768px) 100vw, 50vw"
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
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
                              {album.photos.length} FOTOGRAFÍAS
                              {album.credits.styling &&
                              album.credits.styling !== "—"
                                ? ` · ESTILISMO ${album.credits.styling}`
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
                {siteConfig.quoteKicker}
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
                {siteConfig.representationKicker}
              </span>
              <h2 className="font-headline-lg uppercase text-on-surface tracking-tight leading-none mb-space-sm">
                {siteConfig.representationTitle}
              </h2>
              <p className="font-body-lg text-on-surface-variant leading-relaxed mb-space-md">
                {siteConfig.representationBody}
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
                  DESCARGAR COMP CARD (PDF)
                </Link>
              </Magnet>

              {email ? (
                <a
                  href={`mailto:${email}?subject=${encodeURIComponent(
                    `Solicitud de Book Completo — ${displayName}`
                  )}`}
                  className="font-label-caps uppercase tracking-widest text-center px-space-md py-4 bg-surface text-on-surface border border-outline-variant/50 hover:bg-primary hover:text-on-primary transition-colors duration-150"
                >
                  SOLICITAR BOOK COMPLETO
                </a>
              ) : (
                <Link
                  href="/medidas"
                  className="font-label-caps uppercase tracking-widest text-center px-space-md py-4 bg-surface text-on-surface border border-outline-variant/50 hover:bg-primary hover:text-on-primary transition-colors duration-150"
                >
                  VER MEDIDAS &amp; BIO
                </Link>
              )}

              <span className="font-label-sm uppercase tracking-widest text-center text-on-surface-variant pt-2">
                {siteConfig.compCardUpdatedLabel}
              </span>
            </div>
          </div>
        </section>
      </FadeContent>
    </div>
  );
}
