import { notFound } from "next/navigation";
import type { Metadata } from "next";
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
  const { album } = await getAlbumBySlug(slug);
  if (!album) {
    return { title: "Álbum no encontrado" };
  }
  return {
    title: album.title,
    description: album.description || undefined,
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
