import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getSanityReadClient } from "@/sanity/lib/client";

/**
 * Configurable maximum Sanity asset storage quota in GB.
 * Adjust this constant if the project upgrades its Sanity plan.
 */
export const SANITY_STORAGE_LIMIT_GB = 10;

interface RawAssetMeta {
  _type: "sanity.imageAsset" | "sanity.fileAsset";
  size?: number;
  mimeType?: string;
}

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const limitBytes = SANITY_STORAGE_LIMIT_GB * 1024 * 1024 * 1024;
  const client = getSanityReadClient(false);

  if (!client) {
    return NextResponse.json({
      usedBytes: 0,
      usedMB: 0,
      usedGB: 0,
      limitGB: SANITY_STORAGE_LIMIT_GB,
      limitBytes,
      percentage: 0,
      photosCount: 0,
      videosCount: 0,
    });
  }

  try {
    const assets = await client.fetch<RawAssetMeta[]>(
      `*[_type in ["sanity.imageAsset", "sanity.fileAsset"]]{ _type, size, mimeType }`,
      {},
      { cache: "no-store" }
    );

    let usedBytes = 0;
    let photosCount = 0;
    let videosCount = 0;

    for (const item of assets || []) {
      const size = typeof item.size === "number" && item.size > 0 ? item.size : 0;
      usedBytes += size;
      if (item._type === "sanity.imageAsset") {
        photosCount += 1;
      } else if (
        item._type === "sanity.fileAsset" ||
        item.mimeType?.startsWith("video/")
      ) {
        videosCount += 1;
      }
    }

    const usedMB = Number((usedBytes / (1024 * 1024)).toFixed(2));
    const usedGB = Number((usedBytes / (1024 * 1024 * 1024)).toFixed(3));
    const percentage = Number(
      Math.min(100, (usedBytes / limitBytes) * 100).toFixed(2)
    );

    return NextResponse.json({
      usedBytes,
      usedMB,
      usedGB,
      limitGB: SANITY_STORAGE_LIMIT_GB,
      limitBytes,
      percentage,
      photosCount,
      videosCount,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "No se pudo consultar el almacenamiento de Sanity.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
