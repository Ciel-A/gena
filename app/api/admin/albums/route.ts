import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { getSanityWriteClient } from "@/sanity/lib/client";
import type { AlbumData, AlbumPhoto } from "@/lib/types";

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
  return {
    _type: "albumPhoto",
    _key: photo._key || `photo-${index}-${Date.now()}`,
    caption: photo.caption || `Toma ${String(index + 1).padStart(2, "0")}`,
    tag: photo.tag || "Editorial · Hi-Res",
    isCover: Boolean(photo.isCover),
    ...(assetRef
      ? {
          image: {
            _type: "image",
            asset: { _type: "reference", _ref: assetRef },
          },
        }
      : {}),
    externalUrl: photo.imageUrl || undefined,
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
      isVisible: Boolean(album.isVisible),
      order: Number(album.order) || 1,
      ...(coverAssetRef
        ? {
            coverImage: {
              _type: "image",
              asset: { _type: "reference", _ref: coverAssetRef },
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
      });
    } else {
      savedDoc = await writeClient.createOrReplace({
        _id: album._id,
        _type: "album",
        ...sanityFields,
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
      _id: string;
      isVisible: boolean;
      slug?: string;
      fallbackAlbum?: AlbumData;
    };

    if (!body._id) {
      return NextResponse.json(
        { error: "Falta el identificador del álbum." },
        { status: 400 }
      );
    }

    const writeClient = getSanityWriteClient();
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
        isVisible: body.isVisible,
        order: fb.order,
        coverImageUrlFallback: fb.coverImageUrl,
        photos: fb.photos.map((p, i) => buildSanityPhotoItem(p, i)),
      });
    }

    await writeClient.patch(body._id).set({ isVisible: body.isVisible }).commit();

    revalidatePortfolioPaths([body.slug, body.fallbackAlbum?.slug]);

    return NextResponse.json({ ok: true, isVisible: body.isVisible });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Error al actualizar visibilidad en Sanity.";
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
