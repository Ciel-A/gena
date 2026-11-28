import { getProfileData, getPublicAlbums } from "@/sanity/lib/data";
import { HomePortfolioClient } from "@/components/HomePortfolioClient";

export default async function HomePage() {
  const [{ profile }, { albums }] = await Promise.all([
    getProfileData(),
    getPublicAlbums(),
  ]);

  return <HomePortfolioClient profile={profile} albums={albums} />;
}
