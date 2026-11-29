import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions, isDeveloperEmail } from "@/lib/auth";
import { getSanityWriteClient } from "@/sanity/lib/client";

const DOC_BATCH_SIZE = 50;
const ASSET_BATCH_SIZE = 25;

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;

  if (!email) {
    return NextResponse.json(
      { error: "No autenticado. Iniciá sesión con Google." },
      { status: 401 }
    );
  }

  // Strict developer-only guard: no other email in ALLOWED_EMAILS may execute reset
  if (!isDeveloperEmail(email)) {
    return NextResponse.json(
      {
        error:
          "403 Forbidden — Acción exclusiva para la cuenta de desarrollador.",
      },
      { status: 403 }
    );
  }

  let confirmText = "";
  try {
    const body = (await request.json()) as { confirmText?: string };
    confirmText = typeof body?.confirmText === "string" ? body.confirmText : "";
  } catch {
    // body is optional if omitted, checked below
  }

  if (confirmText !== "BORRAR TODO") {
    return NextResponse.json(
      { error: "Confirmación inválida. Escribí exactamente BORRAR TODO." },
      { status: 400 }
    );
  }

  try {
    const writeClient = getSanityWriteClient();

    // =========================================================================
    // STEP 1: Delete all content documents & drafts.* FIRST
    // Prevents Sanity referential integrity errors before deleting media assets
    // =========================================================================
    const docIds = await writeClient.fetch<string[]>(
      `*[_type in ["album", "profile", "modelProfile", "category", "siteAnalytics", "siteAppearance"]]._id`,
      {},
      { cache: "no-store" }
    );

    const uniqueDocIds = Array.from(new Set(docIds || []));
    // Ensure any potential draft siblings are also included in cleanup
    const allCandidateDocIds = new Set<string>(uniqueDocIds);
    for (const id of uniqueDocIds) {
      if (!id.startsWith("drafts.")) {
        allCandidateDocIds.add(`drafts.${id}`);
      }
    }

    for (const batch of chunkArray(Array.from(allCandidateDocIds), DOC_BATCH_SIZE)) {
      const tx = writeClient.transaction();
      for (const id of batch) {
        tx.delete(id);
      }
      await tx.commit({ visibility: "sync" });
    }

    const deletedDocs = uniqueDocIds.length;

    // =========================================================================
    // STEP 2: Delete all orphaned media assets (images & video/file assets)
    // =========================================================================
    const assetIds = await writeClient.fetch<string[]>(
      `*[_type in ["sanity.imageAsset", "sanity.fileAsset"]]._id`,
      {},
      { cache: "no-store" }
    );

    const uniqueAssetIds = Array.from(new Set(assetIds || []));
    let deletedAssets = 0;

    for (const batch of chunkArray(uniqueAssetIds, ASSET_BATCH_SIZE)) {
      try {
        const tx = writeClient.transaction();
        for (const id of batch) {
          tx.delete(id);
        }
        await tx.commit({ visibility: "sync" });
        deletedAssets += batch.length;
      } catch {
        // Fallback per-asset if an external document outside known schemas references one asset
        for (const id of batch) {
          try {
            await writeClient.delete(id, { visibility: "sync" });
            deletedAssets += 1;
          } catch {
            // Skip individual locked asset
          }
        }
      }
    }

    // Clear Next.js App Router cache across the entire site immediately
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/medidas");
    revalidatePath("/links");
    revalidatePath("/admin");

    return NextResponse.json({
      ok: true,
      deletedDocs,
      deletedAssets,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Error interno al resetear el portfolio en Sanity.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
