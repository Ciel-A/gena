"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Maximize2,
  Share2,
  X,
  ZoomIn,
} from "lucide-react";
import { SplitText } from "./reactbits/SplitText";
import { Magnet } from "./reactbits/Magnet";
import { FadeContent } from "./reactbits/FadeContent";
import { EditorialImage } from "./EditorialImage";
import { Lightbox } from "./Lightbox";
import { useLanguage } from "./LanguageProvider";
import { formatCategoryLabel, siteConfig } from "@/lib/siteConfig";
import { translateCategory } from "@/lib/i18n";
import { trackEvent } from "@/lib/track";
import type { AlbumData, AlbumPhoto, ProfileData } from "@/lib/types";

interface AlbumDetailClientProps {
  album: AlbumData;
  profile: ProfileData;
  prevAlbum: AlbumData | null;
  nextAlbum: AlbumData | null;
  index: number;
  total: number;
}

const aspectClassMap: Record<NonNullable<AlbumPhoto["aspectRatio"]>, string> = {
  "3/4": "aspect-[3/4]",
  "4/5": "aspect-[4/5]",
  "4/3": "aspect-[4/3]",
  "16/10": "aspect-[16/10]",
  "9/16": "aspect-[9/16]",
  "1/1": "aspect-square",
};

export function AlbumDetailClient({
  album,
  profile,
  prevAlbum,
  nextAlbum,
  index,
  total,
}: AlbumDetailClientProps) {
  // Lightbox starts CLOSED by default
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "detail">("grid");

  const { t, lang } = useLanguage();
  const categoryLabel = translateCategory(
    album.category,
    lang,
    formatCategoryLabel
  );
  const displayName = profile.name.trim() || siteConfig.brandName;
  const email = profile.contact.email.trim();

  // One view per album per browser session (works for public & unlisted albums)
  useEffect(() => {
    trackEvent("album_view", album._id);
  }, [album._id]);

  const handleOpenGalleryMode = () => {
    if (album.photos.length === 0) return;
    const coverIdx = album.photos.findIndex((p) => p.isCover);
    setLightboxIndex(coverIdx >= 0 ? coverIdx : 0);
    setLightboxOpen(true);
  };

  const handleOpenPhoto = (photoIdx: number) => {
    if (album.photos.length === 0) return;
    setLightboxIndex(photoIdx);
    setLightboxOpen(true);
  };

  const handleShare = async () => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2400);
    }
  };

  // Distribute photos across 3 Masonry columns while keeping original global index
  const columns: { photo: AlbumPhoto; originalIndex: number }[][] = [
    [],
    [],
    [],
  ];
  album.photos.forEach((photo, idx) => {
    columns[idx % 3].push({ photo, originalIndex: idx });
  });

  return (
    <div className="flex flex-col w-full">
      {/* 1. Breadcrumb & Quick Actions Bar */}
      <section className="w-full px-margin-mobile md:px-margin pt-space-md pb-space-sm bg-surface">
        <div className="w-full flex items-center justify-between bg-surface-container-low border border-outline-variant/25 px-space-md py-2.5">
          <Link
            href="/#albumes-grid"
            className="group inline-flex items-center gap-2 font-label-caps uppercase text-on-surface hover:text-secondary transition-colors"
          >
            <ArrowLeft
              className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1"
              strokeWidth={1.6}
            />
            <span>{t("backToAlbums")}</span>
          </Link>

          <div className="flex items-center gap-3 md:gap-space-md">
            <span className="font-label-sm uppercase tracking-widest text-on-surface-variant hidden sm:inline">
              {t("albumOf", {
                n: String(index).padStart(2, "0"),
                total: String(total).padStart(2, "0"),
              })}
            </span>
            <span className="w-1 h-1 rounded-full bg-outline-variant hidden sm:inline" />

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 font-label-caps uppercase text-on-surface hover:text-secondary transition-colors cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span className="hidden sm:inline">{t("infoCredits")}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 font-label-caps uppercase text-on-surface hover:text-secondary transition-colors cursor-pointer"
            >
              {copiedUrl ? (
                <>
                  <Check className="w-3.5 h-3.5" strokeWidth={1.8} />
                  <span>{t("linkCopied")}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                  <span className="hidden sm:inline">{t("share")}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* 2. Editorial Header & Production Sheet */}
      <header className="w-full px-margin-mobile md:px-margin pt-space-lg pb-space-xl bg-surface">
        <div className="max-w-6xl">
          <div className="flex flex-wrap items-center gap-space-sm mb-space-xs">
            <span className="font-label-caps uppercase tracking-widest text-secondary">
              Editorial Focus
            </span>
            <span className="w-10 h-px bg-outline-variant" />
            <span className="font-label-sm uppercase tracking-widest text-on-surface-variant">
              {categoryLabel}
              {album.year ? ` · ${album.year}` : ""} · {album.photos.length}{" "}
              {t("photographs").toUpperCase()}
            </span>
          </div>

          <SplitText
            text={album.title}
            as="h1"
            className="font-display-editorial uppercase text-on-surface mb-space-md"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg pt-space-md">
            <div className="lg:col-span-7 flex flex-col justify-between">
              <p className="font-body-lg text-on-surface leading-relaxed max-w-2xl font-light">
                {album.description || t("defaultAlbumDescription")}
              </p>

              <div className="flex flex-wrap items-center gap-space-md mt-space-md">
                {album.photos.length > 0 && (
                  <Magnet strength={0.25}>
                    <button
                      type="button"
                      onClick={handleOpenGalleryMode}
                      className="bg-primary text-on-primary font-label-caps uppercase px-space-md py-3.5 hover:bg-secondary hover:text-on-secondary transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <Maximize2 className="w-4 h-4" strokeWidth={1.6} />
                      <span>{t("openGallery")}</span>
                    </button>
                  </Magnet>
                )}

                <Link
                  href="/medidas?print=1"
                  className="font-label-caps uppercase text-on-surface underline underline-offset-4 hover:text-secondary transition-colors"
                >
                  {t("downloadCompCard")} PDF
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 bg-surface-container-low border border-outline-variant/30 p-space-md flex flex-col justify-between">
              <div>
                <span className="font-label-caps uppercase tracking-widest text-secondary block mb-space-xs">
                  {t("productionSheet")}
                </span>
                <dl className="space-y-1 font-body-md text-on-surface">
                  <div className="flex justify-between py-1.5 bg-surface/60 px-2.5">
                    <dt className="font-label-caps uppercase text-on-surface-variant">
                      {t("photography")}
                    </dt>
                    <dd className="font-title-md text-on-surface text-right">
                      {album.credits.photography || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5 px-2.5">
                    <dt className="font-label-caps uppercase text-on-surface-variant">
                      {t("styling")}
                    </dt>
                    <dd className="font-title-md text-on-surface text-right">
                      {album.credits.styling || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5 bg-surface/60 px-2.5">
                    <dt className="font-label-caps uppercase text-on-surface-variant">
                      {t("makeup")}
                    </dt>
                    <dd className="font-title-md text-on-surface text-right">
                      {album.credits.makeup || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5 px-2.5">
                    <dt className="font-label-caps uppercase text-on-surface-variant">
                      {t("artDirection")}
                    </dt>
                    <dd className="font-title-md text-on-surface text-right">
                      {album.credits.artDirection || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5 bg-surface/60 px-2.5">
                    <dt className="font-label-caps uppercase text-on-surface-variant">
                      {t("location")}
                    </dt>
                    <dd className="font-title-md text-on-surface text-right">
                      {album.location || "—"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="pt-space-sm mt-2 border-t border-outline-variant/25 flex items-center justify-between text-on-surface-variant font-label-sm uppercase">
                <span>
                  {t("client")}: {album.client || "—"}
                </span>
                <span>
                  {t("usage")}: {album.usage || "—"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 3. Asymmetric 3-Column Masonry Gallery */}
      <section className="w-full px-margin-mobile md:px-margin pb-space-xl">
        <div className="w-full flex items-center justify-between py-space-sm mb-space-md border-b border-outline-variant/25">
          <span className="font-label-caps uppercase tracking-widest text-on-surface-variant">
            {album.photos.length > 0
              ? `${t("shotIndex")} [01 — ${String(album.photos.length).padStart(
                  2,
                  "0"
                )}]`
              : t("shotIndex")}
          </span>

          {album.photos.length > 0 && (
            <div className="flex items-center gap-space-xs font-label-caps uppercase text-secondary">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`cursor-pointer transition-colors ${
                  viewMode === "grid"
                    ? "text-on-surface"
                    : "hover:text-on-surface"
                }`}
              >
                {t("grid")}
              </button>
              <span>/</span>
              <button
                type="button"
                onClick={() => setViewMode("detail")}
                className={`cursor-pointer transition-colors ${
                  viewMode === "detail"
                    ? "text-on-surface"
                    : "hover:text-on-surface"
                }`}
              >
                {t("detail")}
              </button>
            </div>
          )}
        </div>

        {album.photos.length === 0 ? (
          <div className="py-space-xl text-center bg-surface-container-lowest border border-outline-variant/30">
            <p className="font-label-caps uppercase text-on-surface-variant">
              {t("noPhotosInAlbum")}
            </p>
          </div>
        ) : viewMode === "detail" ? (
          <div className="max-w-4xl mx-auto flex flex-col gap-space-xl">
            {album.photos.map((photo, idx) => {
              const aspectClass =
                aspectClassMap[photo.aspectRatio || "3/4"] || "aspect-[3/4]";
              return (
                <FadeContent key={photo._key}>
                  <article
                    onClick={() => handleOpenPhoto(idx)}
                    className="group relative cursor-pointer bg-surface-container-low border border-outline-variant/25"
                  >
                    <div
                      className={`relative overflow-hidden w-full bg-surface-container ${aspectClass}`}
                    >
                      <EditorialImage
                        src={photo.imageUrl}
                        alt={photo.caption || `${album.title} ${idx + 1}`}
                        fill
                        sizes="(max-width: 1024px) 100vw, 896px"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.015]"
                        style={{
                          objectPosition: `${photo.focalX ?? 50}% ${photo.focalY ?? 50}%`,
                        }}
                      />
                    </div>
                    <div className="p-3 flex items-center justify-between">
                      <span className="font-label-caps uppercase text-on-surface">
                        [{String(idx + 1).padStart(2, "0")}]
                        {photo.caption?.trim() ? ` ${photo.caption.trim()}` : ""}
                      </span>
                      <span className="font-label-sm uppercase text-on-surface-variant">
                        {photo.tag}
                      </span>
                    </div>
                  </article>
                </FadeContent>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-md items-start">
            {columns.map((colItems, colIdx) => (
              <div
                key={`masonry-col-${colIdx}`}
                className={`flex flex-col gap-space-md ${
                  colIdx === 1 ? "lg:-mt-6" : ""
                }`}
              >
                {colItems.map(({ photo, originalIndex }) => {
                  const aspectClass =
                    aspectClassMap[photo.aspectRatio || "3/4"] ||
                    "aspect-[3/4]";

                  return (
                    <FadeContent
                      key={photo._key}
                      delay={Math.min(colIdx * 0.08, 0.2)}
                    >
                      <article
                        onClick={() => handleOpenPhoto(originalIndex)}
                        className="group relative cursor-pointer bg-surface-container-low border border-outline-variant/25"
                      >
                        <div
                          className={`relative overflow-hidden w-full bg-surface-container ${aspectClass}`}
                        >
                          {photo.isCover && (
                            <div className="absolute top-3 left-3 z-10 bg-primary text-on-primary font-label-sm px-2 py-1 uppercase tracking-widest">
                              {t("coverSelection")}
                            </div>
                          )}

                          <EditorialImage
                            src={photo.imageUrl}
                            alt={
                              photo.caption
                                ? `${album.title} — ${photo.caption}`
                                : `${album.title} — ${originalIndex + 1}`
                            }
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                            style={{
                              objectPosition: `${photo.focalX ?? 50}% ${photo.focalY ?? 50}%`,
                            }}
                          />

                          <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                            <span className="w-10 h-10 bg-surface/90 text-on-surface rounded-full flex items-center justify-center backdrop-blur-sm">
                              <ZoomIn className="w-4 h-4" strokeWidth={1.7} />
                            </span>
                          </div>
                        </div>

                        <div className="p-2.5 flex items-center justify-between gap-2">
                          <span className="font-label-caps uppercase text-on-surface truncate">
                            [{String(originalIndex + 1).padStart(2, "0")}]
                            {photo.caption?.trim()
                              ? ` ${photo.caption.trim()}`
                              : ""}
                          </span>
                          <span className="font-label-sm uppercase text-on-surface-variant shrink-0">
                            {photo.tag}
                          </span>
                        </div>
                      </article>
                    </FadeContent>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* 4. Previous / Next Album Navigation */}
        {(prevAlbum || nextAlbum) && (
          <div className="w-full pt-space-xl mt-space-xl border-t border-outline-variant/30 flex flex-col sm:flex-row items-center justify-between gap-space-md bg-surface">
            {prevAlbum ? (
              <Link
                href={`/album/${prevAlbum.slug}`}
                className="group flex items-center gap-space-sm text-left self-start sm:self-auto"
              >
                <ArrowLeft
                  className="w-5 h-5 text-on-surface group-hover:-translate-x-1 transition-transform"
                  strokeWidth={1.6}
                />
                <div>
                  <span className="block font-label-sm uppercase tracking-widest text-on-surface-variant">
                    {t("prevAlbum")}
                  </span>
                  <span className="font-title-md uppercase text-on-surface group-hover:text-secondary transition-colors">
                    {prevAlbum.title}
                  </span>
                </div>
              </Link>
            ) : (
              <div />
            )}

            <div className="h-8 w-px bg-surface-container-highest hidden sm:block" />

            {nextAlbum ? (
              <Link
                href={`/album/${nextAlbum.slug}`}
                className="group flex items-center gap-space-sm text-right self-end sm:self-auto"
              >
                <div>
                  <span className="block font-label-sm uppercase tracking-widest text-on-surface-variant">
                    {t("nextAlbum")}
                  </span>
                  <span className="font-title-md uppercase text-on-surface group-hover:text-secondary transition-colors">
                    {nextAlbum.title}
                  </span>
                </div>
                <ArrowRight
                  className="w-5 h-5 text-on-surface group-hover:translate-x-1 transition-transform"
                  strokeWidth={1.6}
                />
              </Link>
            ) : (
              <div />
            )}
          </div>
        )}
      </section>

      {/* 5. Lateral Info & Credits Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="no-print fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full md:w-[420px] h-full bg-surface-container-lowest border-l border-outline-variant/40 p-space-md flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-space-md border-b border-outline-variant/25 mb-space-md">
                  <span className="font-label-caps uppercase tracking-widest text-secondary">
                    {t("projectMetadata")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label={t("closePanel")}
                    className="text-on-surface hover:text-secondary p-1 cursor-pointer"
                  >
                    <X className="w-5 h-5" strokeWidth={1.6} />
                  </button>
                </div>

                <h3 className="font-headline-md uppercase text-on-surface mb-space-sm">
                  {album.title}
                </h3>
                {album.description && (
                  <p className="font-body-md text-on-surface-variant mb-space-md">
                    {album.description}
                  </p>
                )}

                <div className="space-y-2.5 font-body-md">
                  {profile.agencies.length > 0 && (
                    <div className="bg-surface-container-low p-3">
                      <span className="block font-label-caps uppercase text-on-surface-variant">
                        {t("representation")}
                      </span>
                      <span className="text-on-surface font-title-md">
                        {profile.agencies
                          .slice(0, 2)
                          .map((a) => `${a.city} (${a.agencyName})`)
                          .join(" · ")}
                      </span>
                    </div>
                  )}
                  <div className="bg-surface-container-low p-3">
                    <span className="block font-label-caps uppercase text-on-surface-variant">
                      {t("clientCommissioner")}
                    </span>
                    <span className="text-on-surface font-title-md">
                      {album.client || "—"}
                    </span>
                  </div>
                  <div className="bg-surface-container-low p-3">
                    <span className="block font-label-caps uppercase text-on-surface-variant">
                      {t("rightsUsage")}
                    </span>
                    <span className="text-on-surface font-title-md">
                      {album.usage || "—"}
                      {album.year ? ` (${album.year})` : ""}
                    </span>
                  </div>
                  <div className="bg-surface-container-low p-3">
                    <span className="block font-label-caps uppercase text-on-surface-variant">
                      {t("creativeTeam")}
                    </span>
                    <span className="text-on-surface font-body-md block mt-1">
                      {t("photography")}: {album.credits.photography || "—"} ·{" "}
                      {t("styling")}: {album.credits.styling || "—"} ·{" "}
                      {t("makeup")}: {album.credits.makeup || "—"} ·{" "}
                      {t("artDirection")}: {album.credits.artDirection || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {email && (
                <div className="pt-space-md">
                  <a
                    href={`mailto:${email}?subject=${encodeURIComponent(
                      `${t("inquiryAbout")} ${album.title} — ${displayName}`
                    )}`}
                    onClick={() => trackEvent("booking_click")}
                    className="w-full bg-primary text-on-primary font-label-caps uppercase py-3.5 text-center block hover:bg-secondary hover:text-on-secondary transition-colors"
                  >
                    {t("requestCastingMaterial")}
                  </a>
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6. Fullscreen Lightbox (Starts CLOSED by default) */}
      <Lightbox
        isOpen={lightboxOpen}
        albumTitle={album.title}
        photos={album.photos}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxOpen(false)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
