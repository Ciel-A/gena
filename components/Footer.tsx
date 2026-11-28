"use client";

import React from "react";
import Link from "next/link";
import type { ProfileData } from "@/lib/types";
import { siteConfig } from "@/lib/siteConfig";
import { trackEvent } from "@/lib/track";
import { useLanguage } from "./LanguageProvider";

interface FooterProps {
  profile: ProfileData;
}

export function Footer({ profile }: FooterProps) {
  const { t } = useLanguage();
  const rawInstagram = profile.contact.instagram.trim();
  const instagramUrl = rawInstagram
    ? rawInstagram.startsWith("http")
      ? rawInstagram
      : `https://instagram.com/${rawInstagram.replace(/^@/, "")}`
    : "";
  const email = profile.contact.email.trim();
  const whatsappClean = profile.contact.whatsapp.replace(/[^\d]/g, "");
  const hasSocialLinks = Boolean(instagramUrl || email || whatsappClean);

  const brand = (profile.name.trim() || siteConfig.brandName).toUpperCase();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="no-print w-full bg-surface-container-low mt-space-xl border-t border-outline-variant/25">
      <div className="w-full px-margin-mobile md:px-margin py-space-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
        <div className="flex flex-wrap items-center gap-space-md">
          {hasSocialLinks ? (
            <>
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-label-caps uppercase text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Instagram
                </a>
              )}
              {email && (
                <a
                  href={`mailto:${email}`}
                  onClick={() => trackEvent("booking_click")}
                  className="font-label-caps uppercase text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Email
                </a>
              )}
              {whatsappClean && (
                <a
                  href={`https://wa.me/${whatsappClean}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("booking_click")}
                  className="font-label-caps uppercase text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  WhatsApp
                </a>
              )}
            </>
          ) : (
            <>
              <Link
                href="/"
                className="font-label-caps uppercase text-on-surface-variant hover:text-on-surface transition-colors"
              >
                {t("archive")}
              </Link>
              <Link
                href="/medidas"
                className="font-label-caps uppercase text-on-surface-variant hover:text-on-surface transition-colors"
              >
                {t("navMeasurements")}
              </Link>
              <Link
                href="/admin"
                className="font-label-caps uppercase text-on-surface-variant hover:text-on-surface transition-colors"
              >
                CMS
              </Link>
            </>
          )}
        </div>

        <div className="flex flex-col md:items-end gap-1.5">
          <p className="font-label-sm uppercase tracking-widest text-on-surface-variant">
            © {currentYear} {brand}. {t("rightsReserved")}
          </p>
          <p className="font-label-sm uppercase tracking-widest text-on-surface-variant/80">
            {t("designedBy")}{" "}
            <a
              href="https://www.instagram.com/maxi_ciel/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-on-surface hover:text-secondary underline underline-offset-4 decoration-outline-variant/60 hover:decoration-on-surface transition-all duration-300"
            >
              Maximiliano Montenegro
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
