import createImageUrlBuilder from "@sanity/image-url";
import { dataset, isSanityConfigured, projectId } from "../env";
import type { SanityImageAssetRef } from "@/lib/types";

export function urlForImage(source?: SanityImageAssetRef | string | null): string {
  if (!source) return "";
  if (typeof source === "string") return source;
  if (source.url) return source.url;
  if (source.asset?.url) return source.asset.url;

  if (isSanityConfigured() && source.asset?._ref) {
    return createImageUrlBuilder({ projectId, dataset })
      .image(source)
      .auto("format")
      .quality(90)
      .url();
  }

  return "";
}
