import type { Metadata } from "next";
import { siteConfig } from "@/lib/siteConfig";
import { getProfileData, getPublicAlbums } from "@/sanity/lib/data";
import { HomePortfolioClient } from "@/components/HomePortfolioClient";

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getProfileData();
  const brand = profile.name.trim() || siteConfig.brandName;
  const title = profile.name.trim()
    ? `${profile.name.trim()} — ${siteConfig.siteSubtitle}`
    : siteConfig.siteTitle;
  const description = profile.bio.trim() || siteConfig.siteDescription;
  const ogImageUrl =
    profile.heroImageUrl.trim() || profile.polaroidImageUrl.trim() || "";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      locale: siteConfig.locale,
      type: "website",
      siteName: brand,
      ...(ogImageUrl
        ? {
            images: [
              {
                url: ogImageUrl,
                width: 1200,
                height: 630,
                alt: title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: ogImageUrl ? "summary_large_image" : "summary",
      title,
      description,
      ...(ogImageUrl ? { images: [ogImageUrl] } : {}),
    },
  };
}

export default async function HomePage() {
  const [{ profile }, { albums }] = await Promise.all([
    getProfileData(),
    getPublicAlbums(),
  ]);

  return <HomePortfolioClient profile={profile} albums={albums} />;
}
