"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { EditorialImage } from "@/components/EditorialImage";
import { AmbilightHalo } from "@/components/AmbilightHalo";
import { useLanguage } from "@/components/LanguageProvider";
import {
  buildShortlistItemId,
  useShortlist,
} from "@/components/ShortlistProvider";
import { isVideoMediaItem, parseVideoSource } from "@/lib/videoUtils";
import type { AlbumPhoto } from "@/lib/types";

interface LightboxProps {
  isOpen: boolean;
  albumTitle: string;
  albumSlug?: string;
  photos: AlbumPhoto[];
  currentIndex: number;
  protectImages?: boolean;
  watermarkText?: string;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function Lightbox({
  isOpen,
  albumTitle,
  albumSlug,
  photos,
  currentIndex,
  protectImages = false,
  watermarkText = "",
  onClose,
  onChangeIndex,
}: LightboxProps) {
  const { t } = useLanguage();
  const { isSelected, toggleItem } = useShortlist();
  const [zoomed, setZoomed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const total = photos.length;
  const safeIndex = total > 0 ? ((currentIndex % total) + total) % total : 0;
  const activePhoto = photos[safeIndex];
  const isActiveVideo = isVideoMediaItem(activePhoto);
  const parsedVideo = isActiveVideo
    ? parseVideoSource(activePhoto?.videoUrl)
    : null;

  const handleNext = useCallback(() => {
    if (total === 0) return;
    setZoomed(false);
    onChangeIndex((safeIndex + 1) % total);
  }, [onChangeIndex, safeIndex, total]);

  const handlePrev = useCallback(() => {
    if (total === 0) return;
    setZoomed(false);
    onChangeIndex((safeIndex - 1 + total) % total);
  }, [onChangeIndex, safeIndex, total]);

  const handleClose = useCallback(() => {
    setZoomed(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      } else if (e.key === "ArrowRight") {
        handleNext();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, handleClose, handleNext, handlePrev]);

  const toggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore fullscreen restrictions
    }
  };

  const handleDownloadHiRes = async () => {
    const targetUrl =
      isActiveVideo && parsedVideo?.kind === "direct"
        ? parsedVideo.url
        : activePhoto?.imageUrl;
    if (!targetUrl || downloading) return;
    setDownloading(true);
    try {
      const res = await fetch(targetUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      const ext =
        isActiveVideo && parsedVideo?.kind === "direct"
          ? parsedVideo.url.toLowerCase().includes(".webm")
            ? "webm"
            : "mp4"
          : "jpg";
      a.download = `${albumTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}-${String(safeIndex + 1).padStart(
        2,
        "0"
      )}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && activePhoto && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t("lightboxDialog")}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          className="no-print fixed inset-0 z-[100] bg-[#0a0a0a]/96 backdrop-blur-sm flex flex-col justify-between p-space-sm md:p-space-md text-[#f5f5f5]"
        >
          {/* Barra Superior del Lightbox */}
          <header className="w-full flex items-center justify-between py-space-xs px-space-sm z-20 gap-4">
            <div className="flex items-center gap-space-sm min-w-0">
              <span className="hidden md:inline font-label-caps uppercase tracking-wider text-[#a1a1aa] truncate">
                {albumTitle}
              </span>
              <span className="hidden md:inline text-[#52525b]">/</span>
              <span className="font-label-caps uppercase tracking-widest text-[#f5f5f5] truncate">
                {t("shot").toUpperCase()} {String(safeIndex + 1).padStart(2, "0")}
                {activePhoto.caption?.trim()
                  ? ` — ${activePhoto.caption.trim()}`
                  : ""}
              </span>
            </div>

            <div className="flex items-center gap-1.5 font-label-caps tracking-widest text-[#f5f5f5] shrink-0">
              <span>{String(safeIndex + 1).padStart(2, "0")}</span>
              <span className="text-[#71717a]">/</span>
              <span className="text-[#a1a1aa]">
                {String(total).padStart(2, "0")}
              </span>
            </div>

            <div className="flex items-center gap-space-sm shrink-0">
              <button
                type="button"
                onClick={toggleBrowserFullscreen}
                aria-label={t("fullscreen")}
                className="hidden sm:inline-flex items-center gap-1 font-label-caps uppercase text-[#a1a1aa] hover:text-white transition-colors cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" strokeWidth={1.6} />
                ) : (
                  <Maximize2 className="w-4 h-4" strokeWidth={1.6} />
                )}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="group inline-flex items-center gap-2 font-label-caps uppercase text-[#f5f5f5] hover:text-[#a1a1aa] transition-colors py-1 px-2 cursor-pointer"
              >
                <span>✕ {t("closeLightbox").toUpperCase()}</span>
                <span className="hidden sm:inline font-label-sm text-[#8e8e8e] group-hover:text-white">
                  [ESC]
                </span>
              </button>
            </div>
          </header>

          {/* Contenedor Central con Flechas, Aura Ambilight y Zoom */}
          <div className="relative isolate flex-1 w-full flex items-center justify-center py-space-xs overflow-hidden">
            {/* Dynamic Ambilight Aura that morphs smoothly as activePhoto changes */}
            <AmbilightHalo
              key={`lightbox-ambilight-${activePhoto._key}`}
              src={activePhoto.imageUrl}
              intensity="strong"
              className="inset-8 sm:inset-14 md:inset-20 max-w-5xl max-h-[76vh] m-auto"
            />

            {total > 1 && (
              <button
                type="button"
                onClick={handlePrev}
                aria-label={t("prevPhoto")}
                className="absolute left-2 md:left-space-md z-20 w-12 h-12 flex items-center justify-center text-white bg-white/10 hover:bg-white/20 border border-white/15 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={1.6} />
              </button>
            )}

            {isActiveVideo && parsedVideo ? (
              <motion.div
                key={activePhoto._key}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                className="relative w-[86vw] h-[74vh] flex items-center justify-center"
              >
                {parsedVideo.kind === "direct" ? (
                  <video
                    src={parsedVideo.url}
                    poster={activePhoto.imageUrl || undefined}
                    controls
                    autoPlay
                    playsInline
                    className="max-w-[86vw] max-h-[74vh] w-auto h-auto object-contain bg-black outline-none"
                  />
                ) : (
                  <div
                    className={`${
                      parsedVideo.isVerticalHint
                        ? "h-[74vh] aspect-[9/16]"
                        : "w-full max-w-5xl aspect-video max-h-[74vh]"
                    } bg-black border border-white/15 overflow-hidden`}
                  >
                    <iframe
                      src={parsedVideo.autoplayEmbedUrl || parsedVideo.embedUrl}
                      title={activePhoto.caption || albumTitle}
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key={activePhoto._key}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: zoomed ? 1.65 : 1 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setZoomed((z) => !z)}
                onContextMenu={
                  protectImages ? (e) => e.preventDefault() : undefined
                }
                onDragStart={
                  protectImages ? (e) => e.preventDefault() : undefined
                }
                className={`relative w-[86vw] h-[74vh] flex items-center justify-center select-none ${
                  zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
                }`}
              >
                <EditorialImage
                  src={activePhoto.imageUrl}
                  alt={activePhoto.caption || albumTitle}
                  fill
                  sizes="90vw"
                  className={`object-contain ${
                    protectImages ? "pointer-events-none select-none" : ""
                  }`}
                />
                {protectImages && watermarkText && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none select-none overflow-hidden"
                  >
                    <span className="opacity-15 -rotate-12 text-2xl sm:text-4xl font-semibold uppercase tracking-[0.3em] text-white whitespace-nowrap">
                      © {watermarkText}
                    </span>
                  </div>
                )}
              </motion.div>
            )}

            {total > 1 && (
              <button
                type="button"
                onClick={handleNext}
                aria-label={t("nextPhoto")}
                className="absolute right-2 md:right-space-md z-20 w-12 h-12 flex items-center justify-center text-white bg-white/10 hover:bg-white/20 border border-white/15 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-5 h-5" strokeWidth={1.6} />
              </button>
            )}
          </div>

          {/* Epígrafe opcional sutil al pie */}
          {activePhoto.caption?.trim() && (
            <div className="w-full text-center px-space-md pb-1 z-20">
              <p className="font-body-md text-[#d4d4d8] tracking-wide max-w-2xl mx-auto">
                {activePhoto.caption.trim()}
              </p>
            </div>
          )}

          {/* Barra Inferior Técnica del Lightbox */}
          <footer className="w-full flex flex-col sm:flex-row items-center justify-between py-space-xs px-space-sm z-20 gap-2">
            <div className="flex items-center gap-space-md text-[#a1a1aa] font-label-sm uppercase">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span>{t("hiResProfile")}</span>
              </span>
              {activePhoto.tag && (
                <span className="hidden md:inline">{activePhoto.tag}</span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 md:gap-space-md">
              {albumSlug && !isActiveVideo && Boolean(activePhoto.imageUrl?.trim()) && (() => {
                const shortlistId = buildShortlistItemId(
                  albumSlug,
                  activePhoto._key
                );
                const selected = isSelected(shortlistId);
                return (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        toggleItem({
                          id: shortlistId,
                          albumTitle,
                          albumSlug,
                          photoUrl: activePhoto.imageUrl,
                          photoIndex: safeIndex + 1,
                          caption: activePhoto.caption?.trim() || undefined,
                        })
                      }
                      aria-pressed={selected}
                      className={`font-label-caps uppercase px-3 py-1 border transition-colors cursor-pointer ${
                        selected
                          ? "bg-white text-[#0a0a0a] border-white"
                          : "border-white/35 text-[#f5f5f5] hover:border-white"
                      }`}
                    >
                      {selected ? t("selectedLook") : t("selectLook")}
                    </button>
                    <span className="text-[#52525b]">·</span>
                  </>
                );
              })()}

              {!isActiveVideo && (
                <>
                  <button
                    type="button"
                    onClick={() => setZoomed((z) => !z)}
                    className="font-label-caps uppercase text-[#a1a1aa] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {zoomed ? (
                      <>
                        <ZoomOut className="w-4 h-4" strokeWidth={1.6} />
                        <span>{t("fitView")}</span>
                      </>
                    ) : (
                      <>
                        <ZoomIn className="w-4 h-4" strokeWidth={1.6} />
                        <span>Zoom 165%</span>
                      </>
                    )}
                  </button>

                  {!protectImages && <span className="text-[#52525b]">·</span>}
                </>
              )}

              {!protectImages &&
                (!isActiveVideo || parsedVideo?.kind === "direct") && (
                <button
                  type="button"
                  onClick={handleDownloadHiRes}
                  disabled={downloading}
                  className="font-label-caps uppercase text-white hover:text-[#a1a1aa] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4" strokeWidth={1.6} />
                  <span>
                    {downloading ? t("preparingFile") : t("downloadPress")}
                  </span>
                </button>
              )}
            </div>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Lightbox;
