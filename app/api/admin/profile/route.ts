import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { getSanityWriteClient } from "@/sanity/lib/client";
import type { ProfileData } from "@/lib/types";

export async function PUT(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = (await request.json()) as { profile: ProfileData };
    const profile = body.profile;

    if (!profile?.name?.trim()) {
      return NextResponse.json(
        { error: "El nombre del perfil es obligatorio." },
        { status: 400 }
      );
    }

    const writeClient = getSanityWriteClient();

    const heroAssetRef =
      profile.heroImage?.asset?._ref || profile.heroImage?.asset?._id;
    const polaroidAssetRef =
      profile.polaroidImage?.asset?._ref || profile.polaroidImage?.asset?._id;

    const heroFocalX =
      typeof profile.heroFocalX === "number" ? profile.heroFocalX : 50;
    const heroFocalY =
      typeof profile.heroFocalY === "number" ? profile.heroFocalY : 50;
    const polaroidFocalX =
      typeof profile.polaroidFocalX === "number" ? profile.polaroidFocalX : 50;
    const polaroidFocalY =
      typeof profile.polaroidFocalY === "number" ? profile.polaroidFocalY : 30;

    const cleanWalkVideoUrl = profile.walkVideoUrl?.trim() || "";
    const walkVideoAssetRef =
      cleanWalkVideoUrl
        ? profile.walkVideoAsset?.asset?._ref ||
          profile.walkVideoAsset?.asset?._id
        : undefined;
    const walkVideoLabel = profile.walkVideoLabel?.trim() || "";
    const currentCity = profile.currentCity?.trim() || "";
    const availabilityStatus =
      profile.availabilityStatus === "on_set" ||
      profile.availabilityStatus === "closed"
        ? profile.availabilityStatus
        : "available";
    const upcomingLocation = profile.upcomingLocation?.trim() || "";
    const upcomingDates = profile.upcomingDates?.trim() || "";
    const customLinks = Array.isArray(profile.customLinks)
      ? profile.customLinks
          .filter(
            (l) =>
              l &&
              typeof l.label === "string" &&
              typeof l.url === "string" &&
              l.label.trim() &&
              l.url.trim()
          )
          .slice(0, 3)
          .map((l, idx) => {
            const rawUrl = l.url.trim();
            const normalizedUrl = /^https?:\/\//i.test(rawUrl)
              ? rawUrl
              : `https://${rawUrl}`;
            return {
              _key: l._key || `bio-link-${idx}-${Date.now()}`,
              label: l.label.trim(),
              url: normalizedUrl,
            };
          })
      : [];
    const busyDates = Array.isArray(profile.busyDates)
      ? Array.from(
          new Set(
            profile.busyDates.filter(
              (d): d is string =>
                typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.trim())
            )
          )
        ).sort()
      : [];
    const showAvailabilityCalendar = Boolean(profile.showAvailabilityCalendar);

    const doc = {
      _id: "profile",
      _type: "profile",
      name: profile.name.trim(),
      tagline: profile.tagline || "",
      specialties: (profile.specialties || [])
        .map((s) => s.trim())
        .filter(Boolean),
      bio: profile.bio || "",
      availableForBooking: Boolean(profile.availableForBooking),
      bookingStatusText: profile.bookingStatusText || "",
      bookingLocation: profile.bookingLocation || "",
      heroFocalX,
      heroFocalY,
      polaroidFocalX,
      polaroidFocalY,
      ...(heroAssetRef
        ? {
            heroImage: {
              _type: "image",
              asset: { _type: "reference", _ref: heroAssetRef },
              hotspot: {
                _type: "sanity.imageHotspot",
                x: Number((heroFocalX / 100).toFixed(4)),
                y: Number((heroFocalY / 100).toFixed(4)),
                height: 1,
                width: 1,
              },
            },
          }
        : {}),
      heroImageUrlFallback: profile.heroImageUrl || undefined,
      ...(polaroidAssetRef
        ? {
            polaroidImage: {
              _type: "image",
              asset: { _type: "reference", _ref: polaroidAssetRef },
              hotspot: {
                _type: "sanity.imageHotspot",
                x: Number((polaroidFocalX / 100).toFixed(4)),
                y: Number((polaroidFocalY / 100).toFixed(4)),
                height: 1,
                width: 1,
              },
            },
          }
        : {}),
      polaroidImageUrlFallback: profile.polaroidImageUrl || undefined,
      measurements: {
        height: profile.measurements?.height || "",
        bust: profile.measurements?.bust || "",
        waist: profile.measurements?.waist || "",
        hips: profile.measurements?.hips || "",
        shoes: profile.measurements?.shoes || "",
        eyes: profile.measurements?.eyes || "",
        hair: profile.measurements?.hair || "",
      },
      agencies: (profile.agencies || []).map((ag, idx) => ({
        _key: ag._key || `agency-${idx}-${Date.now()}`,
        city: ag.city || "",
        agencyName: ag.agencyName || "",
      })),
      quote: {
        text: profile.quote?.text || "",
        source: profile.quote?.source || "",
      },
      contact: {
        email: profile.contact?.email || "",
        whatsapp: profile.contact?.whatsapp || "",
        instagram: profile.contact?.instagram || "",
      },
      compCardPhotos: Array.isArray(profile.compCardPhotos)
        ? profile.compCardPhotos
            .filter((u): u is string => typeof u === "string" && Boolean(u.trim()))
            .slice(0, 4)
        : [],
      ...(walkVideoAssetRef
        ? {
            walkVideoFile: {
              _type: "file",
              asset: { _type: "reference", _ref: walkVideoAssetRef },
            },
          }
        : {}),
      ...(cleanWalkVideoUrl ? { walkVideoUrl: cleanWalkVideoUrl } : {}),
      ...(walkVideoLabel ? { walkVideoLabel } : {}),
      currentCity,
      availabilityStatus,
      upcomingLocation,
      upcomingDates,
      customLinks,
      busyDates,
      showAvailabilityCalendar,
    };

    await writeClient.createOrReplace(doc);

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/medidas");
    revalidatePath("/links");
    revalidatePath("/admin");

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al guardar el perfil.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
