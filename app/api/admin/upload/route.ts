import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getSanityWriteClient } from "@/sanity/lib/client";
import { MAX_SHORT_VIDEO_BYTES } from "@/lib/videoUtils";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/webm"]);
const MAX_IMAGE_SIZE = 25 * 1024 * 1024; // 25MB

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No se recibió un archivo válido." },
        { status: 400 }
      );
    }

    const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
    const isVideo = ALLOWED_VIDEO_TYPES.has(file.type);

    if (!isImage && !isVideo) {
      return NextResponse.json(
        {
          error:
            "Formato no permitido. Usá JPG, PNG o WEBP para fotos, o MP4 / WEBM para clips cortos.",
        },
        { status: 400 }
      );
    }

    if (isVideo && file.size > MAX_SHORT_VIDEO_BYTES) {
      return NextResponse.json(
        {
          error:
            "El clip supera el límite de 4MB para subida directa. Usá un link externo de Vimeo, YouTube o MP4.",
        },
        { status: 400 }
      );
    }

    if (isImage && file.size > MAX_IMAGE_SIZE) {
      return NextResponse.json(
        { error: "La imagen supera el límite máximo de 25MB." },
        { status: 400 }
      );
    }

    const writeClient = getSanityWriteClient();
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (isVideo) {
      const asset = await writeClient.assets.upload("file", buffer, {
        filename: file.name,
        contentType: file.type,
      });

      return NextResponse.json({
        assetId: asset._id,
        url: asset.url,
        assetType: "file",
        mimeType: file.type,
        size: file.size,
      });
    }

    const asset = await writeClient.assets.upload("image", buffer, {
      filename: file.name,
      contentType: file.type,
    });

    return NextResponse.json({
      assetId: asset._id,
      url: asset.url,
      assetType: "image",
      width: asset.metadata?.dimensions?.width,
      height: asset.metadata?.dimensions?.height,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Error interno al subir el archivo a Sanity Assets.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
