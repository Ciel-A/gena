import { defineType, defineField } from "@sanity/types";

export const SITE_APPEARANCE_ID = "siteAppearance";

export const siteAppearanceSchema = defineType({
  name: "siteAppearance",
  title: "Identidad Visual & Apariencia (Singleton)",
  type: "document",
  fields: [
    defineField({
      name: "presetId",
      title: "Preset Base",
      type: "string",
      initialValue: "editorial_paris",
    }),
    defineField({
      name: "fontPair",
      title: "Par Tipográfico",
      type: "string",
      initialValue: "editorial_serif",
    }),
    defineField({
      name: "palette",
      title: "Paleta de Atmósfera",
      type: "string",
      initialValue: "pure_monochrome",
    }),
    defineField({
      name: "defaultMode",
      title: "Modo por Defecto",
      type: "string",
      initialValue: "light",
    }),
    defineField({
      name: "allowThemeToggle",
      title: "Permitir cambio de Modo Claro / Oscuro",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "accentColor",
      title: "Color de Acento",
      type: "string",
      initialValue: "monochrome",
    }),
    defineField({
      name: "heroLayout",
      title: "Diseño del Hero",
      type: "string",
      initialValue: "split",
    }),
    defineField({
      name: "gridStyle",
      title: "Estilo de Grilla de Álbumes",
      type: "string",
      initialValue: "editorial_asymmetric",
    }),
    defineField({
      name: "cardRatio",
      title: "Proporción de Tarjetas",
      type: "string",
      initialValue: "3:4",
    }),
    defineField({
      name: "density",
      title: "Densidad Visual",
      type: "string",
      initialValue: "museum",
    }),
    defineField({
      name: "radius",
      title: "Bordes / Esquinas",
      type: "string",
      initialValue: "sharp",
    }),
    defineField({
      name: "hoverEffect",
      title: "Efecto Hover",
      type: "string",
      initialValue: "slow_zoom",
    }),
    defineField({
      name: "showCardMeta",
      title: "Mostrar metadatos debajo de cada tarjeta",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "filmGrain",
      title: "Textura de Grano Analógico Sutil",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "glassSurfaces",
      title: "Superficies de Cristal (Aero Glass)",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "ambilightGlow",
      title: "Luz Ambilight (Halo con color de la foto)",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "lockAppearanceForClients",
      title: "Bloquear pestaña Apariencia para clientes (Solo Desarrollador)",
      type: "boolean",
      initialValue: false,
    }),
  ],
});
