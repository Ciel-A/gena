import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getSanityReadClient, getSanityWriteClient } from "@/sanity/lib/client";

/**
 * Default Sanity asset storage quota in GB (official SI decimal units).
 * Override via SANITY_STORAGE_LIMIT_GB in environment variables if needed.
 */
export const DEFAULT_SANITY_STORAGE_LIMIT_GB = 100;

const SI_MB = 1_000_000;
const SI_GB = 1_000_000_000;

function resolveStorageLimitGb(): number {
  const envVal = Number(process.env.SANITY_STORAGE_LIMIT_GB);
  return Number.isFinite(envVal) && envVal > 0
    ? envVal
    : DEFAULT_SANITY_STORAGE_LIMIT_GB;
}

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

  const limitGB = resolveStorageLimitGb();
  const limitBytes = limitGB * SI_GB;

  let client = null;
  try {
    client = getSanityWriteClient();
  } catch {
    client = getSanityReadClient(false);
  }

  if (!client) {
    return NextResponse.json({
      usedBytes: 0,
      usedMB: 0,
      usedGB: 0,
      limitGB,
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

    const usedMB = Number((usedBytes / SI_MB).toFixed(2));
    const usedGB = Number((usedBytes / SI_GB).toFixed(3));
    const percentage = Number(
      Math.min(100, (usedBytes / limitBytes) * 100).toFixed(2)
    );

    return NextResponse.json({
      usedBytes,
      usedMB,
      usedGB,
      limitGB,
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
