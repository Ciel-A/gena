"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { ShortlistBar } from "./ShortlistBar";
import type { ProfileData } from "@/lib/types";
import { trackEvent } from "@/lib/track";

interface SiteChromeProps {
  profile: ProfileData;
  children: React.ReactNode;
}

export function SiteChrome({ profile, children }: SiteChromeProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const isBioLinks = pathname === "/links" || pathname.startsWith("/links/");

  // Count one visit per browser session on any public route (never /admin)
  useEffect(() => {
    if (!isAdmin) trackEvent("visit");
  }, [isAdmin]);

  if (isAdmin) {
    return <>{children}</>;
  }

  if (isBioLinks) {
    return (
      <>
        <div className="flex-1 w-full">{children}</div>
        <ShortlistBar profile={profile} />
      </>
    );
  }

  return (
    <>
      <Navbar profile={profile} />
      <div className="flex-1 w-full">{children}</div>
      <ShortlistBar profile={profile} />
      <Footer profile={profile} />
    </>
  );
}
