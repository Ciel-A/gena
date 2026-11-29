import JSZip from "jszip";
import type { AlbumPhoto } from "./types";
import { isVideoMediaItem } from "./videoUtils";

function guessExtension(mime: string, url: string): string {
  if (mime.includes("webp")) return "webp";
  if (mime.includes("png")) return "png";
  if (mime.includes("avif")) return "avif";
  if (mime.includes("webm")) return "webm";
  if (mime.includes("mp4")) return "mp4";
  const cleanUrl = url.split("?")[0].toLowerCase();
  if (cleanUrl.endsWith(".webp")) return "webp";
  if (cleanUrl.endsWith(".png")) return "png";
  if (cleanUrl.endsWith(".webm")) return "webm";
  if (cleanUrl.endsWith(".mp4")) return "mp4";
  return "jpg";
}

export async function downloadAlbumSetZip(
  albumSlug: string,
  photos: AlbumPhoto[],
  onProgress?: (percent: number) => void
): Promise<void> {
  // Prioritize high-resolution photographs for agency casting packages
  const photoItems = photos.filter(
    (p) => !isVideoMediaItem(p) && Boolean(p.imageUrl?.trim())
  );
  const targets =
    photoItems.length > 0
      ? photoItems.map((p) => p.imageUrl.trim())
      : photos
          .map((p) => p.imageUrl?.trim() || p.videoUrl?.trim() || "")
          .filter(Boolean);

  if (targets.length === 0) return;

  const safeSlug =
    albumSlug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "editorial";

  const zip = new JSZip();
  let addedCount = 0;
  onProgress?.(2);

  for (let i = 0; i < targets.length; i++) {
    const targetUrl = targets[i];
    try {
      // Append Sanity high-res download quality if hosted on Sanity CDN
      const fetchUrl = targetUrl.includes("cdn.sanity.io/images/")
        ? `${targetUrl}${targetUrl.includes("?") ? "&" : "?"}q=95`
        : targetUrl;
      const res = await fetch(fetchUrl);
      if (res.ok) {
        const mime = res.headers.get("content-type") || "";
        const buffer = await res.arrayBuffer();
        const ext = guessExtension(mime, targetUrl);
        const indexStr = String(i + 1).padStart(2, "0");
        zip.file(`${safeSlug}-${indexStr}.${ext}`, buffer);
        addedCount += 1;
      }
    } catch {
      // Skip individual unreachable external asset
    }
    const fetchPct = Math.round(((i + 1) / targets.length) * 85);
    onProgress?.(Math.max(5, fetchPct));
  }

  if (addedCount === 0) {
    window.open(targets[0], "_blank", "noopener,noreferrer");
    return;
  }

  const zipBlob = await zip.generateAsync(
    {
      type: "blob",
      compression: "STORE",
    },
    (metadata) => {
      const totalPct = 85 + Math.round(metadata.percent * 0.15);
      onProgress?.(Math.min(100, totalPct));
    }
  );

  onProgress?.(100);

  const blobUrl = URL.createObjectURL(zipBlob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = `${safeSlug}-portfolio.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
}
