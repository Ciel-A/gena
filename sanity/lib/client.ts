import { createClient, type SanityClient } from "next-sanity";
import { apiVersion, dataset, isSanityConfigured, projectId } from "../env";

/**
 * Public read client using Sanity CDN.
 * Safe to call in Server Components; returns null if Sanity env vars aren't configured yet.
 */
export function getSanityReadClient(useCdn = true): SanityClient | null {
  if (!isSanityConfigured()) return null;
  return createClient({
    projectId,
    dataset,
    apiVersion,
    useCdn,
    perspective: "published",
  });
}

/**
 * Authenticated write client — STRICTLY SERVER-ONLY.
 * Requires SANITY_API_WRITE_TOKEN.
 */
export function getSanityWriteClient(): SanityClient {
  if (typeof window !== "undefined") {
    throw new Error("Sanity write client can only be used on the server.");
  }
  const token = process.env.SANITY_API_WRITE_TOKEN;
  if (!isSanityConfigured() || !token || token === "your_sanity_write_token_here") {
    throw new Error(
      "Sanity write credentials no configuradas (NEXT_PUBLIC_SANITY_PROJECT_ID / SANITY_API_WRITE_TOKEN)."
    );
  }
  return createClient({
    projectId,
    dataset,
    apiVersion,
    useCdn: false,
    token,
  });
}
