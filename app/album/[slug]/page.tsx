import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { formatCategoryLabel, siteConfig } from "@/lib/siteConfig";
import { getAlbumBySlug, getProfileData } from "@/sanity/lib/data";
import { AlbumDetailClient } from "@/components/AlbumDetailClient";

export const revalidate = 60;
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
  const description =
    album.description.trim() ||
    `${categoryText}${album.year ? ` (${album.year})` : ""} · ${album.photos.length} fotografías en ${brand}.`;
  const coverImage =
    album.coverImageUrl ||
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
