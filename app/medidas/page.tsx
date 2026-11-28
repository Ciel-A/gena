import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getProfileData, getPublicAlbums } from "@/sanity/lib/data";
import { MedidasClient } from "@/components/MedidasClient";

export const metadata: Metadata = {
  title: "Medidas & Bio",
  description:
    "Medidas técnicas actualizadas, polaroids naturales, agencias de representación y descarga de Comp Card PDF.",
};

export default async function MedidasPage() {
  const [{ profile }, { albums }] = await Promise.all([
    getProfileData(),
    getPublicAlbums(),
  ]);

  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <MedidasClient profile={profile} featuredAlbums={albums.slice(0, 2)} />
    </Suspense>
  );
}
