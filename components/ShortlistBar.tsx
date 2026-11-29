"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Mail,
  MessageCircle,
  Trash2,
  X,
} from "lucide-react";
import { EditorialImage } from "./EditorialImage";
import { useLanguage } from "./LanguageProvider";
import { useShortlist } from "./ShortlistProvider";
import { siteConfig } from "@/lib/siteConfig";
import { trackEvent } from "@/lib/track";
import type { ProfileData, ShortlistItem } from "@/lib/types";

interface ShortlistBarProps {
  profile: ProfileData;
}

export function ShortlistBar({ profile }: ShortlistBarProps) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { items, removeItem, clearShortlist } = useShortlist();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const isAdmin = pathname.startsWith("/admin");
  const displayName = profile.name.trim() || siteConfig.brandName;
  const email = profile.contact.email.trim();
  const whatsappClean = profile.contact.whatsapp.replace(/[^\d]/g, "");

  const groupedByAlbum = useMemo(() => {
    const groups = new Map<
      string,
      { albumTitle: string; albumSlug: string; looks: ShortlistItem[] }
    >();
    for (const item of items) {
      const existing = groups.get(item.albumSlug);
      if (existing) {
        existing.looks.push(item);
      } else {
        groups.set(item.albumSlug, {
          albumTitle: item.albumTitle,
          albumSlug: item.albumSlug,
          looks: [item],
        });
      }
    }
    return Array.from(groups.values());
  }, [items]);

  const buildSummaryMessage = () => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : siteConfig.siteUrl;

    const lines: string[] = [
      t("shortlistMessageIntro", { name: displayName }),
      "",
    ];

    for (const group of groupedByAlbum) {
      lines.push(`• ${group.albumTitle} (${origin}/album/${group.albumSlug})`);
      const sorted = [...group.looks].sort(
        (a, b) => a.photoIndex - b.photoIndex
      );
      for (const look of sorted) {
        const num = String(look.photoIndex).padStart(2, "0");
        const label = t("shortlistPhotoLabel", { num });
        lines.push(
          look.caption ? `  - ${label} — ${look.caption}` : `  - ${label}`
        );
      }
      lines.push("");
    }

    return lines.join("\n").trim();
  };

  if (isAdmin || items.length === 0) {
    return null;
  }

  const countLabel =
    items.length === 1
      ? t("shortlistCountSingle")
      : t("shortlistCountPlural", { count: items.length });

  const handleSendWhatsApp = () => {
    const text = buildSummaryMessage();
    const targetUrl = whatsappClean
      ? `https://wa.me/${whatsappClean}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    trackEvent("booking_click");
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  const handleSendEmail = () => {
    const text = buildSummaryMessage();
    const subject = t("shortlistEmailSubject", {
      count: items.length,
      name: displayName,
    });
    trackEvent("booking_click");
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(text)}`;
  };

  const handleCopySelection = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(buildSummaryMessage());
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <div className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-[80] w-[calc(100%-1.5rem)] max-w-3xl">
      {/* Expandable Mini Review Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mb-2 bg-surface-container-lowest/98 backdrop-blur-md border border-outline-variant/50 shadow-2xl p-space-sm sm:p-space-md glass-panel"
          >
            <div className="flex items-center justify-between gap-3 pb-2.5 mb-3 border-b border-outline-variant/25">
              <div>
                <span className="font-label-sm uppercase tracking-[0.2em] text-secondary block">
                  {t("shortlistTitle")}
                </span>
                <span className="font-title-md text-on-surface">
                  {countLabel}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    clearShortlist();
                    setDrawerOpen(false);
                  }}
                  className="inline-flex items-center gap-1 font-label-sm uppercase tracking-wider text-on-surface-variant hover:text-error transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>{t("shortlistClear")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label={t("close")}
                  className="p-1 text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.6} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-60 overflow-y-auto pr-1">
              {items.map((item) => {
                const num = String(item.photoIndex).padStart(2, "0");
                return (
                  <div
                    key={item.id}
                    className="group relative bg-surface-container-low border border-outline-variant/30 flex flex-col"
                  >
                    <Link
                      href={`/album/${item.albumSlug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="relative aspect-[3/4] w-full overflow-hidden bg-surface-container block"
                    >
                      <EditorialImage
                        src={item.photoUrl}
                        alt={`${item.albumTitle} #${num}`}
                        fill
                        sizes="150px"
                        className="object-cover"
                      />
                    </Link>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={t("shortlistRemove")}
                      title={t("shortlistRemove")}
                      className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/80 hover:bg-error text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.8} />
                    </button>

                    <div className="p-2 flex flex-col gap-0.5 min-w-0">
                      <span className="font-label-sm uppercase text-on-surface truncate">
                        #{num} · {item.albumTitle}
                      </span>
                      {item.caption && (
                        <span className="text-[11px] text-on-surface-variant truncate">
                          {item.caption}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Minimalist Floating Bottom Bar */}
      <div className="bg-surface-container-lowest/95 backdrop-blur-md border border-on-surface/25 shadow-xl px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 editorial-card-radius glass-surface">
        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          className="inline-flex items-center gap-2.5 text-left cursor-pointer group"
        >
          <span className="w-6 h-6 bg-primary text-on-primary font-label-sm flex items-center justify-center">
            {items.length}
          </span>
          <span className="font-label-caps uppercase tracking-wider text-on-surface">
            {countLabel}
          </span>
          <span className="inline-flex items-center gap-1 font-label-sm uppercase text-secondary group-hover:text-on-surface transition-colors">
            <span>{drawerOpen ? t("shortlistHide") : t("shortlistReview")}</span>
            {drawerOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="px-3 py-2 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors font-label-sm uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span className="hidden sm:inline">{t("shortlistWhatsapp")}</span>
            <span className="sm:hidden">WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handleSendEmail}
            className="px-3 py-2 bg-surface text-on-surface border border-outline-variant/60 hover:border-on-surface transition-colors font-label-sm uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span className="hidden sm:inline">{t("shortlistEmail")}</span>
            <span className="sm:hidden">Email</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopySelection()}
            className="px-3 py-2 bg-surface-container-low text-on-surface border border-outline-variant/40 hover:border-on-surface transition-colors font-label-sm uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" strokeWidth={1.8} />
                <span>{t("copied")}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span className="hidden md:inline">{t("shortlistCopy")}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
