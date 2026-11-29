"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  Copy,
  Link2,
  Mail,
  Menu,
  MessageCircle,
  User,
  X,
} from "lucide-react";
import { Magnet } from "./reactbits/Magnet";
import { ThemeToggle } from "./ThemeToggle";
import { useAppearance } from "./AppearanceProvider";
import { LanguageToggle, useLanguage } from "./LanguageProvider";
import type { ProfileData } from "@/lib/types";
import { siteConfig } from "@/lib/siteConfig";
import { trackEvent } from "@/lib/track";

interface NavbarProps {
  profile: ProfileData;
}

export function Navbar({ profile }: NavbarProps) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const appearance = useAppearance();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedBookLink, setCopiedBookLink] = useState(false);

  const brand = profile.name.trim() || siteConfig.brandName;
  const email = profile.contact.email.trim();
  const whatsappClean = profile.contact.whatsapp.replace(/[^\d]/g, "");
  const hasContactMethods = Boolean(email || whatsappClean);

  const bookingMessage = t("bookingMessage");

  const openContact = () => {
    setContactOpen(true);
    trackEvent("booking_click");
  };

  const whatsappHref = whatsappClean
    ? `https://wa.me/${whatsappClean}?text=${encodeURIComponent(bookingMessage)}`
    : "";

  const emailHref = email
    ? `mailto:${email}?subject=${encodeURIComponent(
        `Booking / Casting — ${brand}`
      )}&body=${encodeURIComponent(bookingMessage)}`
    : "";

  const handleCopyEmail = async () => {
    if (email && typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleCopyBookLink = async () => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedBookLink(true);
      setTimeout(() => setCopiedBookLink(false), 2400);
    }
  };

  return (
    <>
      <header className="no-print fixed top-0 left-0 w-full z-50 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25 transition-colors glass-surface">
        <div className="h-20 w-full px-margin-mobile md:px-margin flex items-center justify-between">
          <Link
            href="/"
            className="font-headline-md uppercase tracking-[0.2em] text-on-surface hover:opacity-70 transition-opacity truncate max-w-[44vw] sm:max-w-none"
          >
            {brand}
          </Link>

          <div className="flex items-center gap-2.5 md:gap-space-md">
            <nav className="hidden md:flex items-center gap-space-md">
              <Link
                href="/#albumes-grid"
                className={`font-label-caps uppercase transition-colors ${
                  pathname === "/" || pathname.startsWith("/album")
                    ? "text-on-surface"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {t("navAlbums")}
              </Link>
              <Link
                href="/medidas"
                className={`font-label-caps uppercase transition-colors ${
                  pathname === "/medidas"
                    ? "text-on-surface"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {t("navMeasurements")}
              </Link>
              <Magnet strength={0.26} maxOffset={8}>
                <button
                  type="button"
                  onClick={openContact}
                  className="font-label-caps uppercase px-space-md py-2.5 rounded-full bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors cursor-pointer glass-sheen"
                >
                  {t("navContact")}
                </button>
              </Magnet>
            </nav>

            <LanguageToggle />

            {appearance.allowThemeToggle && <ThemeToggle />}

            <Link
              href="/admin"
              aria-label="Panel de Gestión CMS (/admin)"
              title="Acceso Panel CMS (/admin)"
              className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center hover:opacity-80 transition-opacity"
            >
              <User className="w-4 h-4" strokeWidth={1.8} />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={t("navOpenMenu")}
              className="md:hidden w-8 h-8 flex items-center justify-center text-on-surface"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" strokeWidth={1.6} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.6} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden bg-surface border-t border-outline-variant/40 px-margin-mobile py-space-md flex flex-col gap-space-sm">
            <Link
              href="/#albumes-grid"
              onClick={() => setMobileOpen(false)}
              className="font-label-caps uppercase py-2 text-on-surface"
            >
              {t("navAlbums")}
            </Link>
            <Link
              href="/medidas"
              onClick={() => setMobileOpen(false)}
              className="font-label-caps uppercase py-2 text-on-surface"
            >
              {t("navMeasurements")}
            </Link>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="font-label-caps uppercase py-2 text-on-surface-variant"
            >
              {t("navCms")}
            </Link>
            <div className="py-2">
              <LanguageToggle />
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openContact();
              }}
              className="font-label-caps uppercase py-3 px-space-md bg-primary text-on-primary text-center mt-2"
            >
              {t("navContactDirect")}
            </button>
          </div>
        )}
      </header>

      {/* Editorial Direct Booking Modal */}
      {contactOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Contacto y Booking Directo"
          className="no-print fixed inset-0 z-[90] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setContactOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant/50 p-space-md md:p-space-lg flex flex-col gap-space-md glass-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-label-caps uppercase tracking-widest text-secondary block mb-1">
                  {t("bookingKicker")}
                </span>
                <h2 className="font-headline-md uppercase text-on-surface">
                  {brand}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                aria-label={t("close")}
                className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <p className="font-body-md text-on-surface-variant">
              {profile.bookingLocation.trim() || t("defaultBookingLocation")}.{" "}
              {t("contactIntro")}
            </p>

            {profile.agencies.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {profile.agencies.slice(0, 4).map((ag, idx) => (
                  <div
                    key={ag._key || `${ag.city}-${idx}`}
                    className="bg-surface-container-low p-3"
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
            )}

            <div className="flex flex-col gap-2.5 pt-2">
              {hasContactMethods ? (
                <>
                  {whatsappClean && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent("booking_click")}
                      className="w-full bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors py-3.5 px-space-md font-label-caps uppercase flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                      <span>{t("whatsappBooking")}</span>
                    </a>
                  )}

                  {email && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <a
                        href={emailHref}
                        onClick={() => trackEvent("booking_click")}
                        className="w-full bg-surface text-on-surface border border-on-surface hover:bg-primary hover:text-on-primary transition-colors py-3.5 px-space-sm font-label-caps uppercase flex items-center justify-center gap-2 text-center"
                      >
                        <Mail className="w-4 h-4" strokeWidth={1.6} />
                        <span>{t("sendEmail")}</span>
                      </a>

                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="w-full bg-surface text-on-surface border border-outline-variant/60 hover:border-on-surface transition-colors py-3.5 px-space-sm font-label-caps uppercase flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check className="w-4 h-4" strokeWidth={1.8} />
                            <span>{t("emailCopied")}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" strokeWidth={1.6} />
                            <span>{t("copyEmail")}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-surface-container-low border border-outline-variant/35 p-4 flex items-center justify-between gap-4">
                  <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                    {t("contactPending")}
                  </span>
                  <Link
                    href="/admin"
                    onClick={() => setContactOpen(false)}
                    className="font-label-caps uppercase text-on-surface hover:text-secondary inline-flex items-center gap-1"
                  >
                    <span>CMS</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={handleCopyBookLink}
                className="w-full bg-surface-container-low text-on-surface border border-outline-variant/40 hover:border-on-surface transition-colors py-3 px-space-md font-label-caps uppercase flex items-center justify-center gap-2 cursor-pointer"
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
      )}
    </>
  );
}
