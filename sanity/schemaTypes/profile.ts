import { defineType, defineField, defineArrayMember } from "@sanity/types";

export const profileSchema = defineType({
  name: "profile",
  title: "Perfil y Medidas (Singleton)",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Nombre Completo",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "tagline",
      title: "Subtítulo / Kicker Editorial",
      type: "string",
    }),
    defineField({
      name: "specialties",
      title: "Especialidades",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "bio",
      title: "Biografía Editorial",
      type: "text",
      rows: 4,
    }),
    defineField({
      name: "availableForBooking",
      title: "Disponible para Booking",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "bookingStatusText",
      title: "Texto Estado de Booking (Ticker)",
      type: "string",
    }),
    defineField({
      name: "bookingLocation",
      title: "Ubicación / Disponibilidad Actual",
      type: "string",
    }),
    defineField({
      name: "heroImage",
      title: "Fotografía Hero Principal",
      type: "image",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Texto Alternativo",
          type: "string",
        }),
      ],
    }),
    defineField({
      name: "polaroidImage",
      title: "Fotografía Polaroid (/medidas)",
      type: "image",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Texto Alternativo",
          type: "string",
        }),
      ],
    }),
    defineField({
      name: "measurements",
      title: "Medidas Técnicas",
      type: "object",
      fields: [
        defineField({ name: "height", title: "Altura", type: "string" }),
        defineField({ name: "bust", title: "Busto", type: "string" }),
        defineField({ name: "waist", title: "Cintura", type: "string" }),
        defineField({ name: "hips", title: "Cadera", type: "string" }),
        defineField({ name: "shoes", title: "Calzado", type: "string" }),
        defineField({ name: "eyes", title: "Ojos", type: "string" }),
        defineField({ name: "hair", title: "Pelo", type: "string" }),
      ],
    }),
    defineField({
      name: "agencies",
      title: "Agencias de Representación",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({ name: "city", title: "Ciudad / Mercado", type: "string" }),
            defineField({ name: "agencyName", title: "Agencia", type: "string" }),
          ],
        }),
      ],
    }),
    defineField({
      name: "quote",
      title: "Cita Editorial",
      type: "object",
      fields: [
        defineField({ name: "text", title: "Cita", type: "text", rows: 2 }),
        defineField({ name: "source", title: "Fuente / Publicación", type: "string" }),
      ],
    }),
    defineField({
      name: "contact",
      title: "Datos de Contacto Directo",
      type: "object",
      fields: [
        defineField({ name: "email", title: "Email de Booking", type: "string" }),
        defineField({ name: "whatsapp", title: "WhatsApp (con código de país)", type: "string" }),
        defineField({ name: "instagram", title: "URL o Usuario de Instagram", type: "string" }),
      ],
    }),
  ],
});
