import { siteConfig } from "./siteConfig";

export type Lang = "es" | "en";

const es = {
  // Navigation
  navAlbums: "Álbumes",
  navMeasurements: "Medidas & Bio",
  navContact: "Contacto",
  navContactDirect: "Contacto Directo",
  navCms: "Panel CMS (/admin)",
  navOpenMenu: "Abrir menú",
  langToggleLabel: "Cambiar idioma",

  // Contact modal
  bookingKicker: "Booking & Representación",
  contactIntro:
    "Para opciones comerciales, pasarela, editoriales y solicitud de tarifas:",
  whatsappBooking: "WhatsApp Booking",
  sendEmail: "Enviar Email",
  copyEmail: "Copiar Email",
  emailCopied: "¡Email Copiado!",
  copyBookLink: "Copiar link del book",
  copied: "¡Copiado!",
  contactPending: "Canales de contacto en configuración",
  close: "Cerrar",
  bookingMessage:
    "Hola, te escribo por un booking / casting desde tu portfolio oficial",

  // Home
  heroKicker: siteConfig.heroKicker,
  heroCoverPending: "Portada Principal Pendiente",
  heroAlt: "Retrato editorial principal de",
  height: "Altura",
  measurementsShort: "Medidas",
  exploreAlbums: "Explorar Álbumes",
  measurementsCompCard: "Medidas & Comp Card",
  tickerCities: siteConfig.tickerCities,
  tickerAvailability: siteConfig.tickerAvailability,
  defaultBookingStatus: siteConfig.defaultBookingStatus,
  defaultBookingLocation: siteConfig.defaultBookingLocation,
  archiveKicker: siteConfig.archiveKicker,
  archiveTitle: siteConfig.archiveTitle,
  all: "Todos",
  emptyArchiveKicker: siteConfig.emptyArchiveKicker,
  emptyArchiveTitle: siteConfig.emptyArchiveTitle,
  emptyArchiveDescription: siteConfig.emptyArchiveDescription,
  uploadFirstAlbum: "Cargar primer álbum en CMS",
  noAlbumsInCategory: "No hay álbumes publicados en esta categoría.",
  seeAllAlbums: "Ver todos los álbumes",
  coverPending: "Portada pendiente",
  photographs: "Fotografías",
  quoteKicker: siteConfig.quoteKicker,
  representationKicker: siteConfig.representationKicker,
  representationTitle: siteConfig.representationTitle,
  representationBody: siteConfig.representationBody,
  downloadCompCard: "Descargar Comp Card",
  downloadCompCardPdf: "Descargar Comp Card (PDF)",
  requestFullBook: "Solicitar Book Completo",
  seeMeasurementsBio: "Ver Medidas & Bio",
  compCardUpdatedLabel: siteConfig.compCardUpdatedLabel,
  fullBookSubject: "Solicitud de Book Completo",

  // Credits
  photography: "Fotografía",
  styling: "Estilismo",
  makeup: "Maquillaje",
  artDirection: "Dirección de arte",
  location: "Locación",
  client: "Cliente",
  usage: "Uso",

  // Album detail
  backToAlbums: "Volver a Álbumes",
  albumOf: "Álbum {n} de {total}",
  infoCredits: "Info & Créditos",
  share: "Compartir",
  linkCopied: "Enlace Copiado",
  openGallery: "Abrir Modo Galería",
  downloadSet: "Descargar serie",
  downloadSetZip: "Descargar serie (.ZIP)",
  downloadingSet: "Descargando ({done}/{total})...",
  downloadingSetPct: "Descargando {pct}%",
  videoBadge: "Video",
  motionCoverBadge: "Motion",
  playWithSound: "Reproducir con audio",
  walkVideoKicker: "Presentación & Pasarela",
  walkVideoDefaultTitle: "Walk Video",
  productionSheet: "Ficha de Producción",
  defaultAlbumDescription:
    "Serie fotográfica parte del archivo editorial oficial.",
  shotIndex: "Índice de Tomas",
  grid: "Malla",
  detail: "Detalle",
  noPhotosInAlbum: "Este álbum aún no posee fotografías publicadas.",
  coverSelection: "Selección Portada",
  prevAlbum: "Álbum Anterior",
  nextAlbum: "Siguiente Álbum",
  projectMetadata: "Metadatos del Proyecto",
  closePanel: "Cerrar panel",
  representation: "Representación",
  clientCommissioner: "Cliente / Comitente",
  rightsUsage: "Derechos & Uso",
  creativeTeam: "Equipo Creativo",
  requestCastingMaterial: "Solicitar Material para Casting",
  inquiryAbout: "Consulta sobre",

  // Lightbox
  shot: "Toma",
  closeLightbox: "Cerrar",
  prevPhoto: "Fotografía anterior",
  nextPhoto: "Siguiente fotografía",
  fullscreen: "Pantalla completa",
  fitView: "Ajustar Vista",
  lightboxDialog: "Visor de fotografía en pantalla completa",
  hiResProfile: "RGB · Perfil Editorial · Hi-Res",
  preparingFile: "Preparando archivo...",
  downloadPress: "Descargar para Prensa (Hi-Res)",

  // Medidas
  polaroidLabel: "Digitales · Polaroid Natural",
  polaroidPending: "Polaroid pendiente de carga",
  polaroidAlt: "Polaroid natural de",
  completeProfile: "Completar perfil en CMS",
  defaultBio: "Biografía editorial y especificaciones técnicas en preparación.",
  specsMeasurements: "Especificaciones & Medidas",
  agenciesRepresentation: "Representación & Agencias",
  chest: "Pecho",
  waist: "Cintura",
  hips: "Cadera",
  shoes: "Calzado",
  eyes: "Ojos",
  hair: "Cabello",
  unitsNote: "Valores originales en sistema métrico (cm / EU).",
  officialPortfolio: "PORTFOLIO DIGITAL OFICIAL →",

  // Footer
  archive: "Archivo",
  designedBy: "Diseñado y desarrollado por",
  rightsReserved: siteConfig.footerCopyrightSuffix,

  // Empty / 404 & Placeholders
  emptyImageDefault: "Archivo sin fotografía",
  compCardMainPhoto: "Fotografía Principal 01",
  compCardShot: "Toma Editorial {n}",
  notFoundKicker: "ERROR 404 · ARCHIVO NO ENCONTRADO",
  notFoundTitle: "SERIE NO DISPONIBLE",
  notFoundBody:
    "El álbum o recurso solicitado no existe o se encuentra archivado fuera de circulación pública.",
  backToPortfolio: "Volver al Portfolio Oficial",

  // Dual Mode (Home Grid vs Index vs Light Table)
  viewGrid: "Grilla",
  viewIndex: "Índice",
  viewLightTable: "Mesa de Luz",
  indexColNum: "N.º",
  indexColTitle: "Título",
  indexColCategory: "Categoría",
  indexColClientLoc: "Cliente / Locación",
  indexColYear: "Año",

  // Casting Shortlist
  selectLook: "+ Seleccionar",
  selectedLook: "✓ Seleccionado",
  shortlistCountSingle: "1 look seleccionado",
  shortlistCountPlural: "{count} looks seleccionados",
  shortlistReview: "Revisar",
  shortlistHide: "Ocultar",
  shortlistTitle: "Preselección de Casting",
  shortlistClear: "Vaciar lista",
  shortlistRemove: "Quitar look",
  shortlistWhatsapp: "Enviar por WhatsApp",
  shortlistEmail: "Enviar por Email",
  shortlistCopy: "Copiar selección",
  shortlistMessageIntro:
    "Hola, te comparto nuestra preselección de casting desde el portfolio oficial de {name}:",
  shortlistEmailSubject: "Preselección de Casting ({count} looks) — {name}",
  shortlistPhotoLabel: "Look #{num}",

  // Availability & Travel Radar
  radarAvailable: "Disponible",
  radarOnSet: "En producción",
  radarClosed: "Agenda cerrada",
  radarIn: "en",
  radarNext: "Próximo",

  // Fresh Unconfigured Portfolio Welcome State
  readyToConfigureKicker: "PLANTILLA EDITORIAL OFICIAL",
  readyToConfigureTitle: "Portfolio listo para configurar",
  readyToConfigureBody:
    "Cargá tu perfil, fotografías principales, medidas y primeros álbumes desde el panel de administración para publicar el book oficial.",
  readyToConfigureCta: "Acceder al Panel (/admin)",

  // Password Gate (/album/[slug])
  privateAccessKicker: "EMBARGO · SERIE PROTEGIDA",
  privateAccessTitle: "Acceso Privado",
  privateAccessBody:
    "Esta producción se encuentra protegida con clave para agencias y clientes autorizados.",
  privateAccessPlaceholder: "Ingresá la contraseña de acceso",
  privateAccessUnlock: "Desbloquear",
  privateAccessUnlocking: "Verificando...",
  privateAccessError: "Contraseña incorrecta. Verificá e intentá nuevamente.",

  // Link-in-Bio (/links)
  bioViewPortfolio: "Ver Portfolio Oficial",
  bioMeasurementsCompCard: "Medidas & Comp Card",
  bioLatestAlbum: "Último Álbum",
  bioWhatsappBooking: "WhatsApp Directo",
  bioEmailBooking: "Email de Booking",

  // Availability Calendar (/medidas)
  calendarKicker: "AGENDA DE BOOKING",
  calendarTitle: "Calendario de Disponibilidad",
  calendarAvailable: "Disponible",
  calendarBusy: "Ocupado",
  calendarClickHint: "Tocá un día disponible para proponer fecha de booking.",
  calendarDateInquiry:
    "Hola, te escribo desde tu portfolio oficial para consultar disponibilidad el día {date}",
};

export type TranslationKey = keyof typeof es;

const en: Record<TranslationKey, string> = {
  navAlbums: "Albums",
  navMeasurements: "Measurements & Bio",
  navContact: "Contact",
  navContactDirect: "Direct Contact",
  navCms: "CMS Panel (/admin)",
  navOpenMenu: "Open menu",
  langToggleLabel: "Change language",

  bookingKicker: "Booking & Representation",
  contactIntro:
    "For commercial options, runway, editorials and rate requests:",
  whatsappBooking: "WhatsApp Booking",
  sendEmail: "Send Email",
  copyEmail: "Copy Email",
  emailCopied: "Email Copied!",
  copyBookLink: "Copy book link",
  copied: "Copied!",
  contactPending: "Contact channels being configured",
  close: "Close",
  bookingMessage:
    "Hi, I'm reaching out about a booking / casting from your official portfolio",

  heroKicker: "OFFICIAL PORTFOLIO & ARCHIVE",
  heroCoverPending: "Main Cover Pending",
  heroAlt: "Main editorial portrait of",
  height: "Height",
  measurementsShort: "Measurements",
  exploreAlbums: "Explore Albums",
  measurementsCompCard: "Measurements & Comp Card",
  tickerCities: "PARIS · MILAN · LONDON · NEW YORK",
  tickerAvailability: "OFFICIAL ARCHIVE & BOOKING",
  defaultBookingStatus: "ASK FOR AVAILABILITY",
  defaultBookingLocation: "Availability upon request",
  archiveKicker: "SELECTED EDITORIAL COLLECTION",
  archiveTitle: "ALBUMS & SERIES",
  all: "All",
  emptyArchiveKicker: "EDITORIAL CURATION",
  emptyArchiveTitle: "Archive in preparation",
  emptyArchiveDescription:
    "Official photo series, campaigns and polaroids are currently being edited.",
  uploadFirstAlbum: "Upload first album in CMS",
  noAlbumsInCategory: "There are no published albums in this category.",
  seeAllAlbums: "See all albums",
  coverPending: "Cover pending",
  photographs: "Photographs",
  quoteKicker: "CASTING DIRECTORS & FASHION HOUSES",
  representationKicker: "REPRESENTATION & BOOKING",
  representationTitle: "AGENCIES & DIRECT CONTACT",
  representationBody:
    "For availability requests, commercial options, runway and editorial productions, contact the booking team or check representation.",
  downloadCompCard: "Download Comp Card",
  downloadCompCardPdf: "Download Comp Card (PDF)",
  requestFullBook: "Request Full Book",
  seeMeasurementsBio: "See Measurements & Bio",
  compCardUpdatedLabel: "A4 EDITORIAL FORMAT · 300 DPI HI-RES",
  fullBookSubject: "Full Book Request",

  photography: "Photography",
  styling: "Styling",
  makeup: "Makeup",
  artDirection: "Art Direction",
  location: "Location",
  client: "Client",
  usage: "Usage",

  backToAlbums: "Back to Albums",
  albumOf: "Album {n} of {total}",
  infoCredits: "Info & Credits",
  share: "Share",
  linkCopied: "Link Copied",
  openGallery: "Open Gallery Mode",
  downloadSet: "Download Set",
  downloadSetZip: "Download Set (.ZIP)",
  downloadingSet: "Downloading ({done}/{total})...",
  downloadingSetPct: "Downloading {pct}%",
  videoBadge: "Video",
  motionCoverBadge: "Motion",
  playWithSound: "Play with audio",
  walkVideoKicker: "Presentation & Runway",
  walkVideoDefaultTitle: "Walk Video",
  productionSheet: "Production Sheet",
  defaultAlbumDescription:
    "Photo series from the official editorial archive.",
  shotIndex: "Shot Index",
  grid: "Grid",
  detail: "Detail",
  noPhotosInAlbum: "This album has no published photographs yet.",
  coverSelection: "Cover Selection",
  prevAlbum: "Previous Album",
  nextAlbum: "Next Album",
  projectMetadata: "Project Metadata",
  closePanel: "Close panel",
  representation: "Representation",
  clientCommissioner: "Client / Commissioner",
  rightsUsage: "Rights & Usage",
  creativeTeam: "Creative Team",
  requestCastingMaterial: "Request Casting Material",
  inquiryAbout: "Inquiry about",

  shot: "Shot",
  closeLightbox: "Close",
  prevPhoto: "Previous photograph",
  nextPhoto: "Next photograph",
  fullscreen: "Fullscreen",
  fitView: "Fit View",
  lightboxDialog: "Fullscreen photo viewer",
  hiResProfile: "RGB · Editorial Profile · Hi-Res",
  preparingFile: "Preparing file...",
  downloadPress: "Download for Press (Hi-Res)",

  polaroidLabel: "Digitals · Natural Polaroid",
  polaroidPending: "Polaroid pending upload",
  polaroidAlt: "Natural polaroid of",
  completeProfile: "Complete profile in CMS",
  defaultBio: "Editorial biography and technical specs in preparation.",
  specsMeasurements: "Specs & Measurements",
  agenciesRepresentation: "Representation & Agencies",
  chest: "Chest",
  waist: "Waist",
  hips: "Hips",
  shoes: "Shoes",
  eyes: "Eyes",
  hair: "Hair",
  unitsNote: "Converted to imperial units (ft / in / US).",
  officialPortfolio: "OFFICIAL DIGITAL PORTFOLIO →",

  archive: "Archive",
  designedBy: "Designed and developed by",
  rightsReserved: siteConfig.footerCopyrightSuffix,

  emptyImageDefault: "No photograph uploaded",
  compCardMainPhoto: "Main Photograph 01",
  compCardShot: "Editorial Shot {n}",
  notFoundKicker: "ERROR 404 · ARCHIVE NOT FOUND",
  notFoundTitle: "SERIES UNAVAILABLE",
  notFoundBody:
    "The requested album or resource does not exist or is archived out of public circulation.",
  backToPortfolio: "Back to Official Portfolio",

  viewGrid: "Grid",
  viewIndex: "Index",
  viewLightTable: "Light Table",
  indexColNum: "No.",
  indexColTitle: "Title",
  indexColCategory: "Category",
  indexColClientLoc: "Client / Location",
  indexColYear: "Year",

  selectLook: "+ Select",
  selectedLook: "✓ Selected",
  shortlistCountSingle: "1 look selected",
  shortlistCountPlural: "{count} looks selected",
  shortlistReview: "Review",
  shortlistHide: "Hide",
  shortlistTitle: "Casting Shortlist",
  shortlistClear: "Clear list",
  shortlistRemove: "Remove look",
  shortlistWhatsapp: "Send via WhatsApp",
  shortlistEmail: "Send via Email",
  shortlistCopy: "Copy selection",
  shortlistMessageIntro:
    "Hi, sharing our casting shortlist from {name}'s official portfolio:",
  shortlistEmailSubject: "Casting Shortlist ({count} looks) — {name}",
  shortlistPhotoLabel: "Look #{num}",

  radarAvailable: "Available",
  radarOnSet: "On Set",
  radarClosed: "Booked",
  radarIn: "in",
  radarNext: "Next",

  readyToConfigureKicker: "OFFICIAL EDITORIAL TEMPLATE",
  readyToConfigureTitle: "Portfolio ready to configure",
  readyToConfigureBody:
    "Upload your profile, main photographs, measurements and first albums from the admin panel to publish your official book.",
  readyToConfigureCta: "Open Admin Panel (/admin)",

  privateAccessKicker: "EMBARGO · PROTECTED SERIES",
  privateAccessTitle: "Private Access",
  privateAccessBody:
    "This production is password-protected for authorized agencies and clients.",
  privateAccessPlaceholder: "Enter access password",
  privateAccessUnlock: "Unlock",
  privateAccessUnlocking: "Verifying...",
  privateAccessError: "Incorrect password. Please check and try again.",

  bioViewPortfolio: "View Official Portfolio",
  bioMeasurementsCompCard: "Measurements & Comp Card",
  bioLatestAlbum: "Latest Album",
  bioWhatsappBooking: "Direct WhatsApp",
  bioEmailBooking: "Booking Email",

  calendarKicker: "BOOKING SCHEDULE",
  calendarTitle: "Availability Calendar",
  calendarAvailable: "Available",
  calendarBusy: "Booked",
  calendarClickHint: "Tap an available date to propose a booking.",
  calendarDateInquiry:
    "Hi, reaching out from your official portfolio to check availability on {date}",
};

export const dictionaries: Record<Lang, Record<TranslationKey, string>> = {
  es,
  en,
};

export function translate(
  lang: Lang,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  let text = dictionaries[lang][key] ?? dictionaries.es[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}

const categoryLabelsEn: Record<string, string> = {
  editorial: "EDITORIAL",
  campanas: "CAMPAIGNS",
  "campañas": "CAMPAIGNS",
  pasarela: "RUNWAY",
  digitals: "DIGITALS / POLAS",
};

export function translateCategory(
  category: string,
  lang: Lang,
  fallback: (c: string) => string
): string {
  if (lang === "en") {
    const key = category.trim().toLowerCase();
    if (categoryLabelsEn[key]) return categoryLabelsEn[key];
  }
  return fallback(category);
}

const specialtyLabelsEn: Record<string, string> = {
  pasarela: "RUNWAY",
  campanas: "CAMPAIGNS",
  "campañas": "CAMPAIGNS",
  campana: "CAMPAIGN",
  "campaña": "CAMPAIGN",
  comercial: "COMMERCIAL",
  "alta costura": "HAUTE COUTURE",
  fotografia: "PHOTOGRAPHY",
  "fotografía": "PHOTOGRAPHY",
};

export function translateSpecialties(items: readonly string[], lang: Lang): string[] {
  if (lang !== "en") return [...items];
  return items.map((item) => {
    const mapped = specialtyLabelsEn[item.trim().toLowerCase()];
    return mapped ?? item;
  });
}
