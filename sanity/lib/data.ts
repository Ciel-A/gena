import type { AlbumData, AlbumPhoto, ProfileData } from "@/lib/types";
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
  polaroidImageUrl: "",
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
};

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
    return {
      _key: p._key || `photo-${pIdx}`,
      imageUrl: p.imageUrl || urlForImage(p.image) || "",
      image: p.image,
      caption: p.caption || `Toma ${String(pIdx + 1).padStart(2, "0")}`,
      tag: p.tag || "Editorial · Hi-Res",
      isCover: Boolean(p.isCover),
      aspectRatio:
        p.aspectRatio || inferAspectRatioFromDimensions(dims?.width, dims?.height),
    };
  });

  const coverFromPhotos =
    photos.find((p) => p.isCover)?.imageUrl || photos[0]?.imageUrl || "";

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
    isVisible: raw.isVisible ?? true,
    order: raw.order ?? idx + 1,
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
    polaroidImageUrl:
      raw.polaroidImageUrl || urlForImage(raw.polaroidImage) || "",
    polaroidImage: raw.polaroidImage,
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
      if (single && single.isVisible !== false) {
        return {
          album: normalizeAlbum(single),
          prevAlbum: albums[0] || null,
          nextAlbum: albums[1] || albums[0] || null,
          index: 1,
          total: Math.max(1, albums.length),
        };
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
