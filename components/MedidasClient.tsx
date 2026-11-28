"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Check, Copy, Download, MessageCircle } from "lucide-react";
import { SplitText } from "./reactbits/SplitText";
import { Magnet } from "./reactbits/Magnet";
import { FadeContent } from "./reactbits/FadeContent";
import { EditorialImage } from "./EditorialImage";
import { siteConfig } from "@/lib/siteConfig";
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
  const [copiedEmail, setCopiedEmail] = useState(false);

  const shouldAutoPrint = searchParams.get("print") === "1";

  useEffect(() => {
    if (!shouldAutoPrint) return;
    const timer = setTimeout(() => {
      window.print();
    }, 650);
    return () => clearTimeout(timer);
  }, [shouldAutoPrint]);

  const handlePrintCompCard = () => {
    window.print();
  };

  const displayName = profile.name.trim() || siteConfig.brandName;
  const displayBio =
    profile.bio.trim() ||
    "Biografía editorial y especificaciones técnicas en preparación.";
  const displayLocation =
    profile.bookingLocation.trim() || siteConfig.defaultBookingLocation;
  const displaySpecialties =
    profile.specialties.length > 0
      ? profile.specialties
      : siteConfig.defaultSpecialties;

  const email = profile.contact.email.trim();
  const whatsappClean = profile.contact.whatsapp.replace(/[^\d]/g, "");
  const isProfileUnconfigured =
    !profile.name.trim() && !email && !profile.polaroidImageUrl.trim();

  const handleCopyEmail = async () => {
    if (email && typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    }
  };

  const whatsappUrl = whatsappClean
    ? `https://wa.me/${whatsappClean}?text=${encodeURIComponent(
        `Hola, quisiera consultar disponibilidad de booking para ${displayName}.`
      )}`
    : "";

  const specs = [
    { label: "Altura", value: profile.measurements.height.trim() || "—" },
    { label: "Busto", value: profile.measurements.bust.trim() || "—" },
    { label: "Cintura", value: profile.measurements.waist.trim() || "—" },
    { label: "Cadera", value: profile.measurements.hips.trim() || "—" },
    { label: "Calzado", value: profile.measurements.shoes.trim() || "—" },
    { label: "Ojos", value: profile.measurements.eyes.trim() || "—" },
    { label: "Pelo", value: profile.measurements.hair.trim() || "—" },
  ];

  // Pick 2 secondary editorial shots for the 1-page printable Comp Card
  const compCardSecondaryA =
    featuredAlbums[0]?.coverImageUrl || profile.heroImageUrl || "";
  const compCardSecondaryB =
    featuredAlbums[1]?.coverImageUrl || profile.heroImageUrl || "";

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
              alt={`Polaroid natural de ${displayName}`}
              fill
              priority
              emptyLabel="Polaroid pendiente de carga"
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover object-top"
            />
            <div className="absolute bottom-6 left-6 bg-surface/90 backdrop-blur-sm px-4 py-2 border border-outline-variant/30 z-10">
              <span className="font-label-sm uppercase tracking-widest text-on-surface">
                Digitales · Polaroid Natural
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
                  <span>Completar perfil en CMS</span>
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
                  Especificaciones &amp; Medidas
                </span>

                <div className="flex flex-col">
                  <div className="h-px w-full bg-surface-variant" />
                  {specs.map((spec) => (
                    <React.Fragment key={spec.label}>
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
              </div>
            </FadeContent>

            {/* Agencies Compact Row */}
            {profile.agencies.length > 0 && (
              <FadeContent delay={0.1}>
                <div className="flex flex-col pt-2">
                  <span className="font-label-caps uppercase text-on-surface-variant mb-space-sm">
                    Representación &amp; Agencias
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
                <span>Descargar Comp Card PDF</span>
              </button>
            </Magnet>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-surface text-on-surface border border-on-surface hover:bg-primary hover:text-on-primary transition-colors px-space-md py-4 font-label-caps uppercase"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                <span>Enviar WhatsApp</span>
              </a>
            )}

            {email && (
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center justify-center gap-2 bg-surface text-on-surface border border-on-surface hover:bg-primary hover:text-on-primary transition-colors px-space-md py-4 font-label-caps uppercase cursor-pointer"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-4 h-4" strokeWidth={1.8} />
                    <span>Email Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" strokeWidth={1.6} />
                    <span>Copiar Email</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ====================================================================
          PRINT-ONLY 1-PAGE MUSEUM EDITORIAL COMP CARD (@media print)
         ==================================================================== */}
      <section className="print-only flex-col justify-between w-full h-[274mm] bg-white text-[#0a0a0a] p-2">
        {/* Masthead */}
        <header className="flex items-end justify-between border-b-2 border-[#0a0a0a] pb-3">
          <div>
            <span className="text-[9pt] font-semibold tracking-[0.22em] uppercase text-[#5e5e5e] block">
              COMPOSITE CARD · DIRECT BOOKING &amp; REPRESENTATION
            </span>
            <h1
              style={{ fontFamily: "var(--font-syne), sans-serif" }}
              className="text-[28pt] font-bold uppercase tracking-tight leading-none mt-1 text-[#0a0a0a]"
            >
              {displayName}
            </h1>
          </div>
          <div className="text-right text-[8.5pt] uppercase tracking-[0.14em] text-[#444748]">
            <div>{displaySpecialties.join(" · ")}</div>
            {email && (
              <div className="font-semibold text-[#0a0a0a] mt-0.5">{email}</div>
            )}
          </div>
        </header>

        {/* Photographic Triptych */}
        <div className="grid grid-cols-12 gap-3 my-4 h-[175mm] overflow-hidden">
          <div className="col-span-7 relative h-full bg-[#f3f3f3] border border-[#e5e5e5] overflow-hidden">
            <EditorialImage
              src={profile.polaroidImageUrl}
              alt={displayName}
              fill
              priority
              emptyLabel="Polaroid Principal"
              className="object-cover object-top"
            />
          </div>
          <div className="col-span-5 flex flex-col gap-3 h-full">
            <div className="relative flex-1 bg-[#f3f3f3] border border-[#e5e5e5] overflow-hidden">
              <EditorialImage
                src={compCardSecondaryA}
                alt="Editorial Select 01"
                fill
                priority
                emptyLabel="Toma Editorial 01"
                className="object-cover object-center"
              />
            </div>
            <div className="relative flex-1 bg-[#f3f3f3] border border-[#e5e5e5] overflow-hidden">
              <EditorialImage
                src={compCardSecondaryB}
                alt="Editorial Select 02"
                fill
                priority
                emptyLabel="Toma Editorial 02"
                className="object-cover object-center"
              />
            </div>
          </div>
        </div>

        {/* Technical Measurements Strip */}
        <div className="border-y border-[#0a0a0a] py-3 grid grid-cols-7 gap-2 text-center">
          {specs.map((spec) => (
            <div key={`print-${spec.label}`} className="flex flex-col">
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
        <footer className="pt-3 flex items-center justify-between text-[8pt] uppercase tracking-[0.14em] text-[#444748]">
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
