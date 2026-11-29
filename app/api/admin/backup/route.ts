import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isDeveloperEmail, requireAdminSession } from "@/lib/auth";
import { getSanityReadClient, getSanityWriteClient } from "@/sanity/lib/client";
import { SITE_APPEARANCE_ID } from "@/sanity/schemaTypes/siteAppearance";
import { normalizeAppearance, type SiteAppearance } from "@/lib/themePresets";

interface RawSanityDoc {
  _id: string;
  _type: string;
  [key: string]: unknown;
}

interface BackupPayload {
  version: number;
  exportedAt: string;
  profile: RawSanityDoc | null;
  siteAppearance: Partial<SiteAppearance> | null;
  albums: RawSanityDoc[];
}

function stripAssetRefsIfMissing(
  value: unknown,
  existingAssets: Set<string>
): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripAssetRefsIfMissing(item, existingAssets));
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    // Sanity image / file object containing asset._ref
    if (
      (obj._type === "image" || obj._type === "file") &&
      obj.asset &&
      typeof obj.asset === "object"
    ) {
      const ref = (obj.asset as { _ref?: string })._ref;
      if (!ref || !existingAssets.has(ref)) {
        return undefined;
      }
    }
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k === "_rev" || k === "_createdAt" || k === "_updatedAt") continue;
      const cleaned = stripAssetRefsIfMissing(v, existingAssets);
      if (cleaned !== undefined) {
        next[k] = cleaned;
      }
    }
    return next;
  }
  return value;
}

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let client = null;
  try {
    client = getSanityWriteClient();
  } catch {
    client = getSanityReadClient(false);
  }

  const today = new Date().toISOString().slice(0, 10);

  if (!client) {
    const emptyBackup: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: null,
      siteAppearance: null,
      albums: [],
    };
    return new NextResponse(JSON.stringify(emptyBackup, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="portfolio-backup-${today}.json"`,
      },
    });
  }

  try {
    const data = await client.fetch<{
      profile: RawSanityDoc | null;
      siteAppearance: Partial<SiteAppearance> | null;
      albums: RawSanityDoc[];
    }>(
      `{
        "profile": *[_type == "profile" && !(_id in path("drafts.**"))][0],
        "siteAppearance": *[_type == "siteAppearance" && !(_id in path("drafts.**"))][0],
        "albums": *[_type == "album" && !(_id in path("drafts.**"))] | order(order asc, _createdAt desc)
      }`,
      {},
      { cache: "no-store" }
    );

    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: data.profile || null,
      siteAppearance: data.siteAppearance || null,
      albums: Array.isArray(data.albums) ? data.albums : [],
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="portfolio-backup-${today}.json"`,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "No se pudo generar la copia de seguridad.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const isDev = isDeveloperEmail(auth.email);

  try {
    const body = (await request.json()) as Partial<BackupPayload>;
    if (!body || typeof body !== "object" || !Array.isArray(body.albums)) {
      return NextResponse.json(
        { error: "El archivo .JSON no tiene un formato de respaldo válido." },
        { status: 400 }
      );
    }

    const writeClient = getSanityWriteClient();

    // Check which media assets currently exist so we never write dangling asset references
    const assetIds = await writeClient.fetch<string[]>(
      `*[_type in ["sanity.imageAsset", "sanity.fileAsset"]]._id`,
      {},
      { cache: "no-store" }
    );
    const existingAssets = new Set(assetIds || []);

    const existingAppearance =
      await writeClient.fetch<Partial<SiteAppearance> | null>(
        `*[_id == $id][0]{ lockAppearanceForClients }`,
        { id: SITE_APPEARANCE_ID },
        { cache: "no-store" }
      );

    const tx = writeClient.transaction();

    // 1. Restore profile singleton safely
    if (body.profile && typeof body.profile === "object") {
      const cleanedProfile = stripAssetRefsIfMissing(
        body.profile,
        existingAssets
      ) as RawSanityDoc;
      tx.createOrReplace({
        ...cleanedProfile,
        _id: "profile",
        _type: "profile",
      });
    }

    // 2. Restore siteAppearance singleton (respecting developer lock if non-developer)
    if (
      body.siteAppearance &&
      typeof body.siteAppearance === "object" &&
      (isDev || !existingAppearance?.lockAppearanceForClients)
    ) {
      const normalizedApp = normalizeAppearance({
        ...body.siteAppearance,
        lockAppearanceForClients: isDev
          ? Boolean(body.siteAppearance.lockAppearanceForClients)
          : Boolean(existingAppearance?.lockAppearanceForClients),
      });
      tx.createOrReplace({
        _id: SITE_APPEARANCE_ID,
        _type: "siteAppearance",
        ...normalizedApp,
      });
    }

    // 3. Restore albums metadata, credits, order & existing asset refs
    let restoredAlbums = 0;
    for (const rawAlbum of body.albums) {
      if (!rawAlbum || typeof rawAlbum !== "object" || !rawAlbum._id) continue;
      const safeId = String(rawAlbum._id).replace(/^drafts\./, "");
      const cleanedAlbum = stripAssetRefsIfMissing(
        rawAlbum,
        existingAssets
      ) as RawSanityDoc;
      tx.createOrReplace({
        ...cleanedAlbum,
        _id: safeId,
        _type: "album",
      });
      restoredAlbums += 1;
    }

    await tx.commit({ visibility: "sync" });

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/medidas");
    revalidatePath("/links");
    revalidatePath("/admin");

    return NextResponse.json({
      ok: true,
      restoredAlbums,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Error al restaurar la copia de seguridad.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
