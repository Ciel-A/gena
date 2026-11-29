import { createHmac, timingSafeEqual } from "crypto";
import { getSanityReadClient, getSanityWriteClient } from "@/sanity/lib/client";

function getSigningSecret(): string {
  return (
    process.env.NEXTAUTH_SECRET ||
    "atelier-editorial-fallback-secret-replace-in-env"
  );
}

export function getAlbumUnlockCookieName(slug: string): string {
  const safe = slug.replace(/[^a-zA-Z0-9_-]/g, "_");
  return `album_unlock_${safe}`;
}

export function createAlbumUnlockToken(
  slug: string,
  accessPassword: string
): string {
  return createHmac("sha256", getSigningSecret())
    .update(`${slug}::${accessPassword.trim()}`)
    .digest("hex");
}

export function verifyAlbumUnlockToken(
  slug: string,
  accessPassword: string,
  token?: string | null
): boolean {
  if (!token || !accessPassword.trim()) return false;
  const expected = createAlbumUnlockToken(slug, accessPassword);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function safeComparePassword(
  candidate: string,
  expected: string
): boolean {
  const a = Buffer.from(candidate.trim(), "utf8");
  const b = Buffer.from(expected.trim(), "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function fetchAlbumStoredPassword(
  slug: string
): Promise<string | null> {
  let client = null;
  try {
    client = getSanityWriteClient();
  } catch {
    client = getSanityReadClient(false);
  }
  if (!client) return null;

  try {
    const doc = await client.fetch<{ accessPassword?: string } | null>(
      `*[_type == "album" && slug.current == $slug][0]{ accessPassword }`,
      { slug },
      { cache: "no-store" }
    );
    return doc?.accessPassword?.trim() || null;
  } catch {
    return null;
  }
}
