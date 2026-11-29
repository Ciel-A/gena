import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { getSanityWriteClient } from "@/sanity/lib/client";
import type { AlbumData, AlbumPhoto, AlbumVisibility } from "@/lib/types";

function slugifyTitle(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

function buildSanityPhotoItem(photo: AlbumPhoto, index: number) {
  const assetRef = photo.image?.asset?._ref || photo.image?.asset?._id;
  const videoAssetRef =
    photo.videoAsset?.asset?._ref || photo.videoAsset?.asset?._id;
  const cleanVideoUrl = photo.videoUrl?.trim() || "";
  const isVideo = photo.mediaType === "video" || Boolean(cleanVideoUrl) || Boolean(videoAssetRef);
  const focalX = typeof photo.focalX === "number" ? photo.focalX : 50;
  const focalY = typeof photo.focalY === "number" ? photo.focalY : 50;
  return {
    _type: "albumPhoto",
    _key: photo._key || `photo-${index}-${Date.now()}`,
    mediaType: isVideo ? "video" : "photo",
    caption: typeof photo.caption === "string" ? photo.caption.trim() : "",
    tag: photo.tag || (isVideo ? "Editorial · Motion" : "Editorial · Hi-Res"),
    isCover: Boolean(photo.isCover),
    focalX,
    focalY,
    ...(assetRef
      ? {
          image: {
            _type: "image",
            asset: { _type: "reference", _ref: assetRef },
            hotspot: {
              _type: "sanity.imageHotspot",
              x: Number((focalX / 100).toFixed(4)),
              y: Number((focalY / 100).toFixed(4)),
              height: 1,
              width: 1,
            },
          },
        }
      : {}),
    externalUrl: photo.imageUrl || undefined,
    ...(videoAssetRef
      ? {
          videoAsset: {
            _type: "file",
            asset: { _type: "reference", _ref: videoAssetRef },
          },
        }
      : {}),
    ...(cleanVideoUrl ? { videoUrl: cleanVideoUrl } : {}),
  };
}

function revalidatePortfolioPaths(slugs: (string | undefined)[]) {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/medidas");
  revalidatePath("/admin");
  for (const slug of slugs) {
    if (slug) {
      revalidatePath(`/album/${slug}`);
    }
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = (await request.json()) as {
      album: AlbumData;
      previousSlug?: string;
    };
    const { album, previousSlug } = body;

    if (!album?.title?.trim()) {
      return NextResponse.json(
        { error: "El título del álbum es obligatorio." },
        { status: 400 }
      );
    }

    const cleanSlug =
      slugifyTitle(album.slug || album.title) || `album-${Date.now()}`;
    const writeClient = getSanityWriteClient();

    const coverPhoto =
      album.photos.find((p) => p.isCover) || album.photos[0] || null;
    const coverAssetRef =
      coverPhoto?.image?.asset?._ref ||
      coverPhoto?.image?.asset?._id ||
      album.coverImage?.asset?._ref ||
      album.coverImage?.asset?._id;

    const visibility: AlbumVisibility =
      album.visibility === "public" ||
      album.visibility === "unlisted" ||
      album.visibility === "private"
        ? album.visibility
        : album.isVisible === false
          ? "private"
          : "public";

    const cleanPassword =
      typeof album.accessPassword === "string"
        ? album.accessPassword.trim()
        : "";
    const cleanWatermark =
      typeof album.watermarkText === "string"
        ? album.watermarkText.trim()
        : "";

    const sanityFields = {
      title: album.title.trim(),
      slug: { _type: "slug", current: cleanSlug },
      category: album.category || "editorial",
      year: album.year || new Date().getFullYear().toString(),
      location: album.location || "",
      client: album.client || "",
      usage: album.usage || "",
      description: album.description || "",
      credits: {
        photography: album.credits?.photography || "",
        styling: album.credits?.styling || "",
        makeup: album.credits?.makeup || "",
        artDirection: album.credits?.artDirection || "",
      },
      visibility,
      isVisible: visibility === "public",
      order: Number(album.order) || 1,
      allowDownload: Boolean(album.allowDownload),
      ...(cleanPassword ? { accessPassword: cleanPassword } : {}),
      protectImages: Boolean(album.protectImages),
      ...(cleanWatermark ? { watermarkText: cleanWatermark } : {}),
      ...(coverAssetRef
        ? {
            coverImage: {
              _type: "image",
              asset: { _type: "reference", _ref: coverAssetRef },
              ...(coverPhoto &&
              (typeof coverPhoto.focalX === "number" ||
                typeof coverPhoto.focalY === "number")
                ? {
                    hotspot: {
                      _type: "sanity.imageHotspot",
                      x: Number(((coverPhoto.focalX ?? 50) / 100).toFixed(4)),
                      y: Number(((coverPhoto.focalY ?? 50) / 100).toFixed(4)),
                      height: 1,
                      width: 1,
                    },
                  }
                : {}),
            },
          }
        : {}),
      coverImageUrlFallback:
        coverPhoto?.imageUrl || album.coverImageUrl || undefined,
      photos: (album.photos || []).map((p, i) => buildSanityPhotoItem(p, i)),
    };

    const isNew = !album._id || album._id.startsWith("new-");
    let savedDoc: { _id: string };

    if (isNew) {
      // Let Sanity generate _id for newly created documents
      savedDoc = await writeClient.create({
        _type: "album",
        ...sanityFields,
        views: 0,
      });
    } else {
      // Preserve the automatic view counter across full document replacements
      const existingViews = await writeClient.fetch<number | null>(
        `*[_id == $id][0].views`,
        { id: album._id }
      );
      savedDoc = await writeClient.createOrReplace({
        _id: album._id,
        _type: "album",
        ...sanityFields,
        views: typeof existingViews === "number" ? existingViews : 0,
      });
    }

    revalidatePortfolioPaths([cleanSlug, previousSlug]);

    return NextResponse.json({
      ok: true,
      _id: savedDoc._id,
      slug: cleanSlug,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al guardar el álbum.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = (await request.json()) as {
      _id?: string;
      isVisible?: boolean;
      visibility?: AlbumVisibility;
      slug?: string;
      fallbackAlbum?: AlbumData;
      orders?: { _id: string; order: number }[];
    };

    const writeClient = getSanityWriteClient();

    // Case A: Batch reorder albums
    if (Array.isArray(body.orders) && body.orders.length > 0) {
      const tx = writeClient.transaction();
      for (const item of body.orders) {
        if (item._id && !item._id.startsWith("new-")) {
          tx.patch(item._id, (p) => p.set({ order: Number(item.order) || 1 }));
        }
      }
      await tx.commit();
      revalidatePortfolioPaths([]);
      return NextResponse.json({ ok: true });
    }

    // Case B: Update visibility (3-state or legacy boolean)
    if (!body._id) {
      return NextResponse.json(
        { error: "Falta el identificador del álbum." },
        { status: 400 }
      );
    }

    const nextVisibility: AlbumVisibility =
      body.visibility === "public" ||
      body.visibility === "unlisted" ||
      body.visibility === "private"
        ? body.visibility
        : body.isVisible === false
          ? "private"
          : "public";
    const nextIsVisible = nextVisibility === "public";

    const existing = await writeClient.getDocument(body._id);

    if (!existing && body.fallbackAlbum) {
      const fb = body.fallbackAlbum;
      await writeClient.createIfNotExists({
        _id: body._id,
        _type: "album",
        title: fb.title,
        slug: { _type: "slug", current: fb.slug },
        category: fb.category,
        year: fb.year,
        location: fb.location,
        client: fb.client,
        usage: fb.usage,
        description: fb.description,
        credits: fb.credits,
        visibility: nextVisibility,
        isVisible: nextIsVisible,
        order: fb.order,
        allowDownload: Boolean(fb.allowDownload),
        coverImageUrlFallback: fb.coverImageUrl,
        photos: fb.photos.map((p, i) => buildSanityPhotoItem(p, i)),
      });
    }

    await writeClient
      .patch(body._id)
      .set({ visibility: nextVisibility, isVisible: nextIsVisible })
      .commit();

    revalidatePortfolioPaths([body.slug, body.fallbackAlbum?.slug]);

    return NextResponse.json({
      ok: true,
      visibility: nextVisibility,
      isVisible: nextIsVisible,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Error al actualizar álbum en Sanity.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const slug = searchParams.get("slug") || undefined;

    if (!id) {
      return NextResponse.json(
        { error: "ID de álbum requerido para eliminar." },
        { status: 400 }
      );
    }

    const writeClient = getSanityWriteClient();
    await writeClient.delete(id);

    revalidatePortfolioPaths([slug]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al eliminar el álbum.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
