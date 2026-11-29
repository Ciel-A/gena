import { defineType, defineField, defineArrayMember } from "@sanity/types";

export const albumSchema = defineType({
  name: "album",
  title: "Álbum Editorial",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Título del Álbum",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug (URL)",
      type: "slug",
      options: { source: "title", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "category",
      title: "Categoría",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "year",
      title: "Año",
      type: "string",
    }),
    defineField({
      name: "location",
      title: "Locación",
      type: "string",
    }),
    defineField({
      name: "client",
      title: "Cliente / Publicación",
      type: "string",
    }),
    defineField({
      name: "usage",
      title: "Derechos / Uso",
      type: "string",
    }),
    defineField({
      name: "description",
      title: "Descripción Editorial",
      type: "text",
      rows: 4,
    }),
    defineField({
      name: "credits",
      title: "Créditos de Producción",
      type: "object",
      fields: [
        defineField({ name: "photography", title: "Fotografía", type: "string" }),
        defineField({ name: "styling", title: "Estilismo", type: "string" }),
        defineField({ name: "makeup", title: "Maquillaje / Pelo", type: "string" }),
        defineField({ name: "artDirection", title: "Dirección de Arte", type: "string" }),
      ],
    }),
    defineField({
      name: "visibility",
      title: "Estado de Visibilidad",
      type: "string",
      options: {
        list: [
          { title: "Público (Home & Link)", value: "public" },
          { title: "No listado (Solo con link directo)", value: "unlisted" },
          { title: "Privado (Borrador oculto)", value: "private" },
        ],
        layout: "radio",
      },
      initialValue: "public",
    }),
    defineField({
      name: "isVisible",
      title: "Visible en el Portfolio Público (Legacy)",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "order",
      title: "Orden de Aparición",
      type: "number",
      initialValue: 1,
    }),
    defineField({
      name: "views",
      title: "Vistas (métrica automática)",
      type: "number",
      initialValue: 0,
      readOnly: true,
    }),
    defineField({
      name: "allowDownload",
      title: "Permitir descarga a agencias (.ZIP)",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "accessPassword",
      title: "Contraseña de acceso (Opcional — Embargos / Privados)",
      type: "string",
    }),
    defineField({
      name: "protectImages",
      title: "Proteger fotos (marca de agua y bloqueo de clic derecho)",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "watermarkText",
      title: "Texto de marca de agua (Opcional)",
      type: "string",
    }),
    defineField({
      name: "coverImage",
      title: "Imagen de Portada",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "coverImageUrlFallback",
      title: "URL Externa de Portada (Opcional)",
      type: "url",
    }),
    defineField({
      name: "photos",
      title: "Fotografías de la Serie",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "albumPhoto",
          fields: [
            defineField({
              name: "mediaType",
              title: "Tipo de Media",
              type: "string",
              options: {
                list: [
                  { title: "Fotografía", value: "photo" },
                  { title: "Video", value: "video" },
                ],
              },
              initialValue: "photo",
            }),
            defineField({
              name: "image",
              title: "Fotografía / Póster",
              type: "image",
              options: { hotspot: true },
            }),
            defineField({
              name: "externalUrl",
              title: "URL Externa de Imagen (Opcional)",
              type: "url",
            }),
            defineField({
              name: "videoAsset",
              title: "Clip de Video Corto (.mp4 / .webm, máx. 4MB)",
              type: "file",
              options: { accept: "video/mp4,video/webm" },
            }),
            defineField({
              name: "videoUrl",
              title: "Link Externo de Video (MP4, Vimeo o YouTube)",
              type: "url",
            }),
            defineField({
              name: "caption",
              title: "Título / Pie de Toma",
              type: "string",
            }),
            defineField({
              name: "tag",
              title: "Etiqueta Técnica (Ej: Full Shot · B&W)",
              type: "string",
            }),
            defineField({
              name: "isCover",
              title: "Es Portada",
              type: "boolean",
              initialValue: false,
            }),
            defineField({
              name: "focalX",
              title: "Punto Focal X (0 a 100)",
              type: "number",
              initialValue: 50,
            }),
            defineField({
              name: "focalY",
              title: "Punto Focal Y (0 a 100)",
              type: "number",
              initialValue: 50,
            }),
          ],
        }),
      ],
    }),
  ],
});
