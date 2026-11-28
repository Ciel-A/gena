"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import type { ProfileData } from "@/lib/types";
import { trackEvent } from "@/lib/track";

interface SiteChromeProps {
  profile: ProfileData;
  children: React.ReactNode;
}

export function SiteChrome({ profile, children }: SiteChromeProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  // Count one visit per browser session on any public route (never /admin)
  useEffect(() => {
    if (!isAdmin) trackEvent("visit");
  }, [isAdmin]);

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar profile={profile} />
      <div className="flex-1 w-full">{children}</div>
      <Footer profile={profile} />
    </>
  );
}
