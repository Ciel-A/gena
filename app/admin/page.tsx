import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import {
  authOptions,
  isDeveloperEmail,
  isEmailAllowed,
  isGoogleOAuthConfigured,
} from "@/lib/auth";
import { isSanityWriteConfigured } from "@/sanity/env";
import {
  getAllAlbumsForAdmin,
  getProfileData,
  getSiteAppearance,
} from "@/sanity/lib/data";
import {
  AdminRestrictedView,
  AdminSignInView,
} from "@/components/AdminAuthViews";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel de Gestión CMS",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;

  if (!email) {
    return <AdminSignInView oauthConfigured={isGoogleOAuthConfigured()} />;
  }

  if (!isEmailAllowed(email)) {
    return <AdminRestrictedView email={email} />;
  }

  const [{ albums }, { profile }, appearance] = await Promise.all([
    getAllAlbumsForAdmin(),
    getProfileData(),
    getSiteAppearance(true),
  ]);

  return (
    <AdminDashboardClient
      initialAlbums={albums}
      initialProfile={profile}
      initialAppearance={appearance}
      userEmail={email}
      isDeveloper={isDeveloperEmail(email)}
      sanityWriteReady={isSanityWriteConfigured()}
    />
  );
}
