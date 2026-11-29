export type VideoKind = "direct" | "youtube" | "vimeo";

export const MAX_SHORT_VIDEO_BYTES = 4 * 1024 * 1024; // 4 MB limit for Vercel Serverless functions

export interface ParsedVideo {
  kind: VideoKind;
  url: string;
  embedUrl?: string;
  autoplayEmbedUrl?: string;
  thumbnailUrl?: string;
  isVerticalHint?: boolean;
}

function parseYouTube(rawUrl: string): { id: string; isShorts: boolean } | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id ? { id, isShorts: false } : null;
    }
    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (u.pathname === "/watch") {
        const id = u.searchParams.get("v");
        return id ? { id, isShorts: false } : null;
      }
      const parts = u.pathname.split("/").filter(Boolean);
      if ((parts[0] === "shorts" || parts[0] === "embed") && parts[1]) {
        return { id: parts[1], isShorts: parts[0] === "shorts" };
      }
    }
  } catch {
    // ignore invalid URL
  }
  return null;
}

function parseVimeo(rawUrl: string): { id: string; hash?: string } | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "vimeo.com" && host !== "player.vimeo.com") return null;

    const parts = u.pathname.split("/").filter(Boolean);
    // Formats: /123456789, /123456789/abcdef, /video/123456789, /manage/videos/123456789
    const numericIdx = parts.findIndex((seg) => /^\d+$/.test(seg));
    if (numericIdx === -1) return null;

    const id = parts[numericIdx];
    const hashFromPath = parts[numericIdx + 1];
    const hashFromQuery = u.searchParams.get("h") || undefined;
    const hash =
      hashFromPath && /^[a-zA-Z0-9]+$/.test(hashFromPath)
        ? hashFromPath
        : hashFromQuery;
    return { id, hash };
  } catch {
    return null;
  }
}

export function parseVideoSource(rawUrl?: string | null): ParsedVideo | null {
  const clean = rawUrl?.trim() || "";
  if (!clean) return null;

  const yt = parseYouTube(clean);
  if (yt) {
    const safeId = encodeURIComponent(yt.id);
    return {
      kind: "youtube",
      url: clean,
      embedUrl: `https://www.youtube-nocookie.com/embed/${safeId}?rel=0&modestbranding=1&playsinline=1`,
      autoplayEmbedUrl: `https://www.youtube-nocookie.com/embed/${safeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`,
      thumbnailUrl: `https://i.ytimg.com/vi/${safeId}/hqdefault.jpg`,
      isVerticalHint: yt.isShorts,
    };
  }

  const vimeo = parseVimeo(clean);
  if (vimeo) {
    const safeId = encodeURIComponent(vimeo.id);
    const hParam = vimeo.hash ? `h=${encodeURIComponent(vimeo.hash)}&` : "";
    return {
      kind: "vimeo",
      url: clean,
      embedUrl: `https://player.vimeo.com/video/${safeId}?${hParam}title=0&byline=0&portrait=0&dnt=1`,
      autoplayEmbedUrl: `https://player.vimeo.com/video/${safeId}?${hParam}autoplay=1&title=0&byline=0&portrait=0&dnt=1`,
    };
  }

  return {
    kind: "direct",
    url: clean,
  };
}

export function isVideoMediaItem(item?: {
  mediaType?: string | null;
  videoUrl?: string | null;
} | null): boolean {
  if (!item) return false;
  return item.mediaType === "video" || Boolean(item.videoUrl?.trim());
}
