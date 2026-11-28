import { NextResponse, after } from "next/server";
import { getSanityWriteClient } from "@/sanity/lib/client";
import { SITE_ANALYTICS_ID } from "@/sanity/schemaTypes/siteAnalytics";

type TrackType = "visit" | "album_view" | "comp_card" | "booking_click";

const COUNTER_BY_TYPE: Record<
  Exclude<TrackType, "album_view">,
  "totalVisits" | "compCardDownloads" | "bookingClicks"
> = {
  visit: "totalVisits",
  comp_card: "compCardDownloads",
  booking_click: "bookingClicks",
};

const ALBUM_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

function isTrackType(value: unknown): value is TrackType {
  return (
    value === "visit" ||
    value === "album_view" ||
    value === "comp_card" ||
    value === "booking_click"
  );
}

async function incrementCounters(type: TrackType, albumId?: string) {
  let client;
  try {
    client = getSanityWriteClient();
  } catch {
    return; // Sanity write credentials not configured — silently skip
  }

  const now = new Date().toISOString();

  if (type === "album_view") {
    if (!albumId) return;
    // Only increment real, published album documents
    const exists = await client.fetch<number>(
      `count(*[_type == "album" && _id == $id])`,
      { id: albumId }
    );
    if (!exists) return;
    await client
      .transaction()
      .patch(albumId, (p) => p.setIfMissing({ views: 0 }).inc({ views: 1 }))
      .createIfNotExists({ _id: SITE_ANALYTICS_ID, _type: "siteAnalytics" })
      .patch(SITE_ANALYTICS_ID, (p) => p.set({ lastUpdated: now }))
      .commit({ visibility: "async" });
    return;
  }

  const field = COUNTER_BY_TYPE[type];
  await client
    .transaction()
    .createIfNotExists({
      _id: SITE_ANALYTICS_ID,
      _type: "siteAnalytics",
      totalVisits: 0,
      compCardDownloads: 0,
      bookingClicks: 0,
    })
    .patch(SITE_ANALYTICS_ID, (p) =>
      p
        .setIfMissing({ [field]: 0 })
        .inc({ [field]: 1 })
        .set({ lastUpdated: now })
    )
    .commit({ visibility: "async" });
}

/**
 * Lightweight public tracking endpoint.
 * Responds immediately (202) and performs the Sanity increment after the response.
 */
export async function POST(request: Request) {
  let body: { type?: unknown; albumId?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!isTrackType(body.type)) {
    return NextResponse.json({ error: "Invalid event type" }, { status: 400 });
  }

  const type = body.type;
  const albumId =
    typeof body.albumId === "string" &&
    ALBUM_ID_PATTERN.test(body.albumId) &&
    !body.albumId.startsWith("drafts.")
      ? body.albumId
      : undefined;

  if (type === "album_view" && !albumId) {
    return NextResponse.json({ error: "Invalid albumId" }, { status: 400 });
  }

  // Ignore events coming from the admin panel
  const referer = request.headers.get("referer") || "";
  try {
    if (referer && new URL(referer).pathname.startsWith("/admin")) {
      return new NextResponse(null, { status: 204 });
    }
  } catch {
    // malformed referer — continue
  }

  after(async () => {
    try {
      await incrementCounters(type, albumId);
    } catch {
      // analytics failures must never surface to visitors
    }
  });

  return new NextResponse(null, { status: 202 });
}
