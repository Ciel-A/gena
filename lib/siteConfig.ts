import type { AlbumCategory } from "./types";

/**
 * MASTER CLIENT TEMPLATE CONFIGURATION
 * Neutral commercial defaults — ready to clone for new clients without mock data.
 */
export const siteConfig = {
  brandName: "PORTFOLIO EDITORIAL",
  siteSubtitle: "Archivo & Book Oficial",
  siteTitle: "PORTFOLIO EDITORIAL — Archivo & Book Oficial",
  siteDescription:
    "Archivo fotográfico oficial, series editoriales, campañas, pasarela y especificaciones técnicas actualizadas.",
  siteUrl: process.env.NEXTAUTH_URL || "https://localhost:3000",
  locale: "es_AR",
  heroKicker: "PORTFOLIO & ARCHIVO OFICIAL",
  defaultSpecialties: ["EDITORIAL", "PASARELA", "CAMPAÑAS", "DIRECT"],
  tickerCities: "PARÍS · MILÁN · LONDRES · NUEVA YORK",
  tickerAvailability: "ARCHIVO & BOOKING OFICIAL",
  defaultBookingStatus: "CONSULTAR DISPONIBILIDAD",
  defaultBookingLocation: "Disponibilidad bajo consulta",
  archiveKicker: "COLECCIÓN EDITORIAL SELECCIONADA",
  archiveTitle: "ÁLBUMES & SERIES",
  emptyArchiveKicker: "CURADURÍA EDITORIAL",
  emptyArchiveTitle: "Archivo en preparación",
  emptyArchiveDescription:
    "Las series fotográficas, campañas y polaroids oficiales se encuentran actualmente en proceso de edición.",
  quoteKicker: "DIRECTORES DE CASTING & CASAS DE MODA",
  representationKicker: "REPRESENTACIÓN & BOOKING",
  representationTitle: "AGENCIAS & CONTACTO DIRECTO",
  representationBody:
    "Para solicitudes de disponibilidad, opciones comerciales, pasarela y producciones editoriales, contactar al equipo de booking o consultar representación.",
  compCardUpdatedLabel: "FORMATO EDITORIAL A4 · 300 DPI HI-RES",
  footerCopyrightSuffix: "ALL RIGHTS RESERVED. PORTFOLIO & ARCHIVE.",
  cmsVersionLabel: "SISTEMA CMS EN LÍNEA / ATELIER V2.4",
  categories: [
    { id: "all" as const, label: "TODOS" },
    { id: "editorial" as AlbumCategory, label: "EDITORIAL" },
    { id: "campanas" as AlbumCategory, label: "CAMPAÑAS" },
    { id: "pasarela" as AlbumCategory, label: "PASARELA" },
    { id: "digitals" as AlbumCategory, label: "DIGITALS / POLAS" },
  ],
  categoryLabels: {
    editorial: "EDITORIAL",
    campanas: "CAMPAÑAS",
    pasarela: "PASARELA",
    digitals: "DIGITALS / POLAS",
  } as Record<string, string>,
} as const;

export function formatCategoryLabel(category: string): string {
  const key = category.trim().toLowerCase();
  if (siteConfig.categoryLabels[key]) {
    return siteConfig.categoryLabels[key];
  }
  return category.trim().toUpperCase() || "EDITORIAL";
}
