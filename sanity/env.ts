export const apiVersion =
  process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2025-02-01";

export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "";
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";

export function isSanityConfigured(): boolean {
  return Boolean(
    projectId &&
      dataset &&
      projectId !== "your_sanity_project_id" &&
      /^[a-z0-9-]+$/.test(projectId)
  );
}

export function isSanityWriteConfigured(): boolean {
  return Boolean(
    isSanityConfigured() &&
      process.env.SANITY_API_WRITE_TOKEN &&
      process.env.SANITY_API_WRITE_TOKEN !== "your_sanity_write_token_here"
  );
}
