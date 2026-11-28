"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Check, Copy, Menu, MessageCircle, User, X } from "lucide-react";
import { Magnet } from "./reactbits/Magnet";
import { ThemeToggle } from "./ThemeToggle";
import type { ProfileData } from "@/lib/types";
import { siteConfig } from "@/lib/siteConfig";

interface NavbarProps {
  profile: ProfileData;
}

export function Navbar({ profile }: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const brand = profile.name.trim() || siteConfig.brandName;
  const email = profile.contact.email.trim();
  const whatsappClean = profile.contact.whatsapp.replace(/[^\d]/g, "");
  const hasContactMethods = Boolean(email || whatsappClean);

  const whatsappHref = whatsappClean
    ? `https://wa.me/${whatsappClean}?text=${encodeURIComponent(
        `Hola, escribo por una consulta de booking / disponibilidad para ${brand}.`
      )}`
    : "";

  const handleCopyEmail = async () => {
    if (email && typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <>
      <header className="no-print fixed top-0 left-0 w-full z-50 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25 transition-colors">
        <div className="h-20 w-full px-margin-mobile md:px-margin flex items-center justify-between">
          <Link
            href="/"
            className="font-headline-md uppercase tracking-[0.2em] text-on-surface hover:opacity-70 transition-opacity"
          >
            {brand}
          </Link>

          <div className="flex items-center gap-3 md:gap-space-md">
            <nav className="hidden md:flex items-center gap-space-md">
              <Link
                href="/#albumes-grid"
                className={`font-label-caps uppercase transition-colors ${
                  pathname === "/" || pathname.startsWith("/album")
                    ? "text-on-surface"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Álbumes
              </Link>
              <Link
                href="/medidas"
                className={`font-label-caps uppercase transition-colors ${
                  pathname === "/medidas"
                    ? "text-on-surface"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Medidas &amp; Bio
              </Link>
              <Magnet strength={0.26} maxOffset={8}>
                <button
                  type="button"
                  onClick={() => setContactOpen(true)}
                  className="font-label-caps uppercase px-space-md py-2.5 rounded-full bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors cursor-pointer"
                >
                  Contacto
                </button>
              </Magnet>
            </nav>

            <ThemeToggle />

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
              aria-label="Abrir menú"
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
              Álbumes
            </Link>
            <Link
              href="/medidas"
              onClick={() => setMobileOpen(false)}
              className="font-label-caps uppercase py-2 text-on-surface"
            >
              Medidas &amp; Bio
            </Link>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="font-label-caps uppercase py-2 text-on-surface-variant"
            >
              Panel CMS (/admin)
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setContactOpen(true);
              }}
              className="font-label-caps uppercase py-3 px-space-md bg-primary text-on-primary text-center mt-2"
            >
              Contacto Directo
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
            className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant/50 p-space-md md:p-space-lg flex flex-col gap-space-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-label-caps uppercase tracking-widest text-secondary block mb-1">
                  Booking &amp; Representación
                </span>
                <h2 className="font-headline-md uppercase text-on-surface">
                  {brand}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                aria-label="Cerrar"
                className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <p className="font-body-md text-on-surface-variant">
              {profile.bookingLocation.trim() ||
                siteConfig.defaultBookingLocation}
              . Para opciones comerciales, pasarela, editoriales y solicitud de
              tarifas:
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

            {hasContactMethods ? (
              <div className="flex flex-col gap-2.5 pt-2">
                {whatsappClean && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors py-3.5 px-space-md font-label-caps uppercase flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                    <span>Enviar WhatsApp Directo</span>
                  </a>
                )}

                {email && (
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="w-full bg-surface text-on-surface border border-on-surface hover:bg-primary hover:text-on-primary transition-colors py-3.5 px-space-md font-label-caps uppercase flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" strokeWidth={1.8} />
                        <span>Email Copiado: {email}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" strokeWidth={1.6} />
                        <span>Copiar Email ({email})</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            ) : (
              <div className="bg-surface-container-low border border-outline-variant/35 p-4 flex items-center justify-between gap-4">
                <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                  Canales de contacto en configuración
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
          </div>
        </div>
      )}
    </>
  );
}
