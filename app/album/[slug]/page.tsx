import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { getServerSession } from "next-auth";
import type { Metadata } from "next";
import { authOptions, isEmailAllowed } from "@/lib/auth";
import {
  fetchAlbumStoredPassword,
  getAlbumUnlockCookieName,
  verifyAlbumUnlockToken,
} from "@/lib/albumAuth";
import { formatCategoryLabel, siteConfig } from "@/lib/siteConfig";
import { getAlbumBySlug, getProfileData } from "@/sanity/lib/data";
import { AlbumDetailClient } from "@/components/AlbumDetailClient";
import { AlbumPasswordGate } from "@/components/AlbumPasswordGate";

export const dynamicParams = true;

interface AlbumPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: AlbumPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [{ album }, { profile }] = await Promise.all([
    getAlbumBySlug(slug),
    getProfileData(),
  ]);
  if (!album) {
    return { title: "Álbum no encontrado" };
  }

  const brand = profile.name.trim() || siteConfig.brandName;
  const fullTitle = `${album.title} — ${brand}`;
  const categoryText = formatCategoryLabel(album.category);
  const description = album.hasPassword
    ? `${categoryText} · Serie con acceso privado en ${brand}.`
    : album.description.trim() ||
      `${categoryText}${album.year ? ` (${album.year})` : ""} · ${album.photos.length} fotografías en ${brand}.`;
  // Avoid leaking embargoed cover images on password-protected albums
  const coverImage = album.hasPassword
    ? profile.heroImageUrl || profile.polaroidImageUrl || ""
    : album.coverImageUrl ||
      album.photos.find((p) => p.isCover)?.imageUrl ||
      album.photos[0]?.imageUrl ||
      profile.heroImageUrl ||
      "";

  return {
    title: album.title,
    description,
    openGraph: {
      title: fullTitle,
      description,
      locale: siteConfig.locale,
      type: "article",
      siteName: brand,
      ...(coverImage
        ? {
            images: [
              {
                url: coverImage,
                width: 1200,
                height: 630,
                alt: fullTitle,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: coverImage ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      ...(coverImage ? { images: [coverImage] } : {}),
    },
  };
}

export default async function AlbumPage({ params }: AlbumPageProps) {
  const { slug } = await params;
  const [{ album, prevAlbum, nextAlbum, index, total }, { profile }] =
    await Promise.all([getAlbumBySlug(slug), getProfileData()]);

  if (!album) {
    notFound();
  }

  // Enforce server-side password gate: never send protected photos to unauthenticated visitors
  if (album.hasPassword) {
    const [cookieStore, session, storedPassword] = await Promise.all([
      cookies(),
      getServerSession(authOptions),
      fetchAlbumStoredPassword(album.slug),
    ]);

    const isAdmin = isEmailAllowed(session?.user?.email);
    const cookieToken = cookieStore.get(
      getAlbumUnlockCookieName(album.slug)
    )?.value;
    const hasValidCookie =
      storedPassword !== null &&
      verifyAlbumUnlockToken(album.slug, storedPassword, cookieToken);

    if (!isAdmin && storedPassword && !hasValidCookie) {
      return (
        <AlbumPasswordGate
          slug={album.slug}
          title={album.title}
          category={album.category}
          year={album.year}
        />
      );
    }
  }

  return (
    <AlbumDetailClient
      album={album}
      profile={profile}
      prevAlbum={prevAlbum}
      nextAlbum={nextAlbum}
      index={index}
      total={total}
    />
  );
}
