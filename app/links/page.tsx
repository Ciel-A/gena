import type { Metadata } from "next";
import { siteConfig } from "@/lib/siteConfig";
import { getProfileData, getPublicAlbums } from "@/sanity/lib/data";
import { LinksBioClient } from "@/components/LinksBioClient";

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getProfileData();
  const brand = profile.name.trim() || siteConfig.brandName;
  return {
    title: `Links — ${brand}`,
    description: profile.bio.trim() || siteConfig.siteDescription,
  };
}

export default async function LinksPage() {
  const [{ profile }, { albums }] = await Promise.all([
    getProfileData(),
    getPublicAlbums(),
  ]);

  const latestAlbum = albums[0]
    ? { title: albums[0].title, slug: albums[0].slug }
    : null;

  return <LinksBioClient profile={profile} latestAlbum={latestAlbum} />;
}
