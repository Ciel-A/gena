import { defineType, defineField } from "@sanity/types";

/** Singleton document (_id: "siteAnalytics") holding lightweight portfolio metrics. */
export const SITE_ANALYTICS_ID = "siteAnalytics";

export const siteAnalyticsSchema = defineType({
  name: "siteAnalytics",
  title: "Métricas del Sitio",
  type: "document",
  fields: [
    defineField({
      name: "totalVisits",
      title: "Visitas totales",
      type: "number",
      initialValue: 0,
      readOnly: true,
    }),
    defineField({
      name: "compCardDownloads",
      title: "Descargas de Comp Card",
      type: "number",
      initialValue: 0,
      readOnly: true,
    }),
    defineField({
      name: "bookingClicks",
      title: "Clics a Booking / Contacto",
      type: "number",
      initialValue: 0,
      readOnly: true,
    }),
    defineField({
      name: "lastUpdated",
      title: "Última actualización",
      type: "datetime",
      readOnly: true,
    }),
  ],
});
