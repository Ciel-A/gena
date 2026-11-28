import type {
  AlbumData,
  AlbumPhoto,
  AlbumVisibility,
  ProfileData,
} from "@/lib/types";
import { getSanityReadClient } from "./client";
import { urlForImage } from "./image";
import {
  ALBUM_BY_SLUG_QUERY,
  ALL_ALBUMS_ADMIN_QUERY,
  PROFILE_QUERY,
  PUBLIC_ALBUMS_QUERY,
} from "./queries";

export const EMPTY_PROFILE: ProfileData = {
  _id: "profile",
  name: "",
  tagline: "",
  specialties: [],
  bio: "",
  availableForBooking: false,
  bookingStatusText: "",
  bookingLocation: "",
  heroImageUrl: "",
  heroFocalX: 50,
  heroFocalY: 50,
  polaroidImageUrl: "",
  polaroidFocalX: 50,
  polaroidFocalY: 30,
  measurements: {
    height: "",
    bust: "",
    waist: "",
    hips: "",
    shoes: "",
    eyes: "",
    hair: "",
  },
  agencies: [],
  quote: {
    text: "",
    source: "",
  },
  contact: {
    email: "",
    whatsapp: "",
    instagram: "",
  },
  compCardPhotos: [],
};

function resolveVisibility(
  rawVisibility?: AlbumVisibility | string | null,
  rawIsVisible?: boolean | null
): AlbumVisibility {
  if (
    rawVisibility === "public" ||
    rawVisibility === "unlisted" ||
    rawVisibility === "private"
  ) {
    return rawVisibility;
  }
  return rawIsVisible === false ? "private" : "public";
}

function inferAspectRatioFromDimensions(
  width?: number,
  height?: number
): AlbumPhoto["aspectRatio"] {
  if (!width || !height) return "3/4";
  const ratio = width / height;
  if (ratio > 1.45) return "16/10";
  if (ratio > 1.15) return "4/3";
  if (ratio > 0.92) return "1/1";
  if (ratio > 0.77) return "4/5";
  if (ratio < 0.63) return "9/16";
  return "3/4";
}

function normalizeAlbum(raw: Partial<AlbumData>, idx = 0): AlbumData {
  const photos: AlbumPhoto[] = (raw.photos || []).map((p, pIdx) => {
    const dims = p.image?.asset?.metadata?.dimensions;
    const hotspotX =
      typeof p.focalX === "number"
        ? p.focalX
        : typeof p.image?.hotspot?.x === "number"
          ? Math.round(p.image.hotspot.x * 100)
          : 50;
    const hotspotY =
      typeof p.focalY === "number"
        ? p.focalY
        : typeof p.image?.hotspot?.y === "number"
          ? Math.round(p.image.hotspot.y * 100)
          : 50;
    return {
      _key: p._key || `photo-${pIdx}`,
      imageUrl: p.imageUrl || urlForImage(p.image) || "",
      image: p.image,
      caption: typeof p.caption === "string" ? p.caption : "",
      tag: p.tag || "Editorial · Hi-Res",
      isCover: Boolean(p.isCover),
      focalX: hotspotX,
      focalY: hotspotY,
      aspectRatio:
        p.aspectRatio || inferAspectRatioFromDimensions(dims?.width, dims?.height),
    };
  });

  const coverFromPhotos =
    photos.find((p) => p.isCover)?.imageUrl || photos[0]?.imageUrl || "";
  const visibility = resolveVisibility(raw.visibility, raw.isVisible);

  return {
    _id: raw._id || `album-${idx}`,
    _updatedAt: raw._updatedAt,
    title: raw.title || "Álbum sin título",
    slug: raw.slug || `album-${idx + 1}`,
    category: raw.category || "editorial",
    year: raw.year || "",
    location: raw.location || "",
    client: raw.client || "",
    usage: raw.usage || "",
    description: raw.description || "",
    credits: {
      photography: raw.credits?.photography || "",
      styling: raw.credits?.styling || "",
      makeup: raw.credits?.makeup || "",
      artDirection: raw.credits?.artDirection || "",
    },
    visibility,
    isVisible: visibility === "public",
    order: raw.order ?? idx + 1,
    views: typeof raw.views === "number" ? raw.views : 0,
    coverImageUrl:
      raw.coverImageUrl || urlForImage(raw.coverImage) || coverFromPhotos || "",
    coverImage: raw.coverImage,
    photos,
  };
}

function normalizeProfile(raw?: Partial<ProfileData> | null): ProfileData {
  if (!raw) return EMPTY_PROFILE;
  return {
    _id: raw._id || "profile",
    name: raw.name || "",
    tagline: raw.tagline || "",
    specialties: Array.isArray(raw.specialties) ? raw.specialties : [],
    bio: raw.bio || "",
    availableForBooking:
      typeof raw.availableForBooking === "boolean"
        ? raw.availableForBooking
        : false,
    bookingStatusText: raw.bookingStatusText || "",
    bookingLocation: raw.bookingLocation || "",
    heroImageUrl: raw.heroImageUrl || urlForImage(raw.heroImage) || "",
    heroImage: raw.heroImage,
    heroFocalX:
      typeof raw.heroFocalX === "number"
        ? raw.heroFocalX
        : typeof raw.heroImage?.hotspot?.x === "number"
          ? Math.round(raw.heroImage.hotspot.x * 100)
          : 50,
    heroFocalY:
      typeof raw.heroFocalY === "number"
        ? raw.heroFocalY
        : typeof raw.heroImage?.hotspot?.y === "number"
          ? Math.round(raw.heroImage.hotspot.y * 100)
          : 50,
    polaroidImageUrl:
      raw.polaroidImageUrl || urlForImage(raw.polaroidImage) || "",
    polaroidImage: raw.polaroidImage,
    polaroidFocalX:
      typeof raw.polaroidFocalX === "number"
        ? raw.polaroidFocalX
        : typeof raw.polaroidImage?.hotspot?.x === "number"
          ? Math.round(raw.polaroidImage.hotspot.x * 100)
          : 50,
    polaroidFocalY:
      typeof raw.polaroidFocalY === "number"
        ? raw.polaroidFocalY
        : typeof raw.polaroidImage?.hotspot?.y === "number"
          ? Math.round(raw.polaroidImage.hotspot.y * 100)
          : 30,
    measurements: {
      height: raw.measurements?.height || "",
      bust: raw.measurements?.bust || "",
      waist: raw.measurements?.waist || "",
      hips: raw.measurements?.hips || "",
      shoes: raw.measurements?.shoes || "",
      eyes: raw.measurements?.eyes || "",
      hair: raw.measurements?.hair || "",
    },
    agencies: Array.isArray(raw.agencies) ? raw.agencies : [],
    quote: {
      text: raw.quote?.text || "",
      source: raw.quote?.source || "",
    },
    contact: {
      email: raw.contact?.email || "",
      whatsapp: raw.contact?.whatsapp || "",
      instagram: raw.contact?.instagram || "",
    },
    compCardPhotos: Array.isArray(raw.compCardPhotos)
      ? raw.compCardPhotos.filter((u): u is string => typeof u === "string" && Boolean(u.trim())).slice(0, 4)
      : [],
  };
}

export async function getProfileData(): Promise<{
  profile: ProfileData;
  isEmpty: boolean;
}> {
  const client = getSanityReadClient(true);
  if (!client) {
    return { profile: EMPTY_PROFILE, isEmpty: true };
  }
  try {
    const raw = await client.fetch<Partial<ProfileData> | null>(
      PROFILE_QUERY,
      {},
      { next: { revalidate: 60 } }
    );
    if (!raw) {
      return { profile: EMPTY_PROFILE, isEmpty: true };
    }
    return { profile: normalizeProfile(raw), isEmpty: false };
  } catch {
    return { profile: EMPTY_PROFILE, isEmpty: true };
  }
}

export async function getPublicAlbums(): Promise<{
  albums: AlbumData[];
}> {
  const client = getSanityReadClient(true);
  if (!client) {
    return { albums: [] };
  }
  try {
    const raw = await client.fetch<Partial<AlbumData>[]>(
      PUBLIC_ALBUMS_QUERY,
      {},
      { next: { revalidate: 60 } }
    );
    if (!raw || raw.length === 0) {
      return { albums: [] };
    }
    return {
      albums: raw.map((item, idx) => normalizeAlbum(item, idx)),
    };
  } catch {
    return { albums: [] };
  }
}

export const getAlbums = getPublicAlbums;

export async function getAllAlbumsForAdmin(): Promise<{
  albums: AlbumData[];
}> {
  const client = getSanityReadClient(false);
  if (!client) {
    return { albums: [] };
  }
  try {
    const raw = await client.fetch<Partial<AlbumData>[]>(
      ALL_ALBUMS_ADMIN_QUERY,
      {},
      { cache: "no-store" }
    );
    if (!raw || raw.length === 0) {
      return { albums: [] };
    }
    return {
      albums: raw.map((item, idx) => normalizeAlbum(item, idx)),
    };
  } catch {
    return { albums: [] };
  }
}

export async function getAlbumBySlug(slug: string): Promise<{
  album: AlbumData | null;
  prevAlbum: AlbumData | null;
  nextAlbum: AlbumData | null;
  index: number;
  total: number;
}> {
  const { albums } = await getPublicAlbums();
  const idx = albums.findIndex((a) => a.slug === slug);

  if (idx !== -1) {
    const prevAlbum =
      albums.length > 1
        ? albums[(idx - 1 + albums.length) % albums.length]
        : null;
    const nextAlbum =
      albums.length > 1 ? albums[(idx + 1) % albums.length] : null;
    return {
      album: albums[idx],
      prevAlbum,
      nextAlbum,
      index: idx + 1,
      total: albums.length,
    };
  }

  const client = getSanityReadClient(false);
  if (client) {
    try {
      const single = await client.fetch<Partial<AlbumData> | null>(
        ALBUM_BY_SLUG_QUERY,
        { slug },
        { next: { revalidate: 30 } }
      );
      if (single) {
        const normalized = normalizeAlbum(single);
        // Only "public" and "unlisted" are accessible via direct link; "private" returns null (notFound)
        if (normalized.visibility !== "private") {
          return {
            album: normalized,
            prevAlbum: albums[0] || null,
            nextAlbum: albums[1] || albums[0] || null,
            index: 1,
            total: Math.max(1, albums.length),
          };
        }
      }
    } catch {
      // Return null cleanly so /album/[slug] triggers notFound()
    }
  }

  return {
    album: null,
    prevAlbum: null,
    nextAlbum: null,
    index: 0,
    total: albums.length,
  };
}
