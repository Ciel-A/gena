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
      options: {
        list: [
          { title: "Editorial", value: "editorial" },
          { title: "Campañas", value: "campanas" },
          { title: "Pasarela", value: "pasarela" },
          { title: "Digitals / Polas", value: "digitals" },
        ],
        layout: "radio",
      },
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
      name: "isVisible",
      title: "Visible en el Portfolio Público",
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
              name: "image",
              title: "Fotografía",
              type: "image",
              options: { hotspot: true },
            }),
            defineField({
              name: "externalUrl",
              title: "URL Externa (Opcional)",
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
          ],
        }),
      ],
    }),
  ],
});
