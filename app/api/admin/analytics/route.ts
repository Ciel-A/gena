import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getSanityWriteClient } from "@/sanity/lib/client";
import { SITE_ANALYTICS_ID } from "@/sanity/schemaTypes/siteAnalytics";

export interface AdminAnalyticsResponse {
  totalVisits: number;
  compCardDownloads: number;
  bookingClicks: number;
  lastUpdated: string | null;
  topAlbum: { _id: string; title: string; views: number } | null;
  configured: boolean;
}

const EMPTY: AdminAnalyticsResponse = {
  totalVisits: 0,
  compCardDownloads: 0,
  bookingClicks: 0,
  lastUpdated: null,
  topAlbum: null,
  configured: false,
};

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let client;
  try {
    client = getSanityWriteClient();
  } catch {
    return NextResponse.json(EMPTY);
  }

  try {
    const data = await client.fetch<{
      stats: {
        totalVisits?: number;
        compCardDownloads?: number;
        bookingClicks?: number;
        lastUpdated?: string;
      } | null;
      topAlbum: { _id: string; title?: string; views?: number } | null;
    }>(
      `{
        "stats": *[_id == $id][0]{ totalVisits, compCardDownloads, bookingClicks, lastUpdated },
        "topAlbum": *[_type == "album" && !(_id in path("drafts.**")) && views > 0] | order(views desc)[0]{ _id, title, views }
      }`,
      { id: SITE_ANALYTICS_ID },
      { cache: "no-store" }
    );

    const response: AdminAnalyticsResponse = {
      totalVisits: data.stats?.totalVisits ?? 0,
      compCardDownloads: data.stats?.compCardDownloads ?? 0,
      bookingClicks: data.stats?.bookingClicks ?? 0,
      lastUpdated: data.stats?.lastUpdated ?? null,
      topAlbum: data.topAlbum
        ? {
            _id: data.topAlbum._id,
            title: data.topAlbum.title || "Álbum sin título",
            views: data.topAlbum.views ?? 0,
          }
        : null,
      configured: true,
    };
    return NextResponse.json(response);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudieron leer las métricas.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** Resets every counter (site + album views) — used before handing over a clean portfolio. */
export async function DELETE() {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const client = getSanityWriteClient();
    const albumIds = await client.fetch<string[]>(
      `*[_type == "album" && defined(views)]._id`,
      {},
      { cache: "no-store" }
    );
    const now = new Date().toISOString();
    const tx = client.transaction().createOrReplace({
      _id: SITE_ANALYTICS_ID,
      _type: "siteAnalytics",
      totalVisits: 0,
      compCardDownloads: 0,
      bookingClicks: 0,
      lastUpdated: now,
    });
    for (const id of albumIds) {
      tx.patch(id, (p) => p.set({ views: 0 }));
    }
    await tx.commit();
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudieron reiniciar las métricas.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
