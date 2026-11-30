export type TrackEventType =
  | "visit"
  | "album_view"
  | "comp_card"
  | "booking_click";

const SESSION_PREFIX = "atelier-tracked:";

/**
 * Fire-and-forget analytics event.
 * - Never runs on /admin routes.
 * - De-duplicated per browser session (sessionStorage) so reloads don't inflate counters.
 * - Uses sendBeacon / keepalive fetch so it never blocks navigation.
 */
export function trackEvent(type: TrackEventType, albumId?: string): void {
  if (typeof window === "undefined") return;
  if (window.location.pathname.startsWith("/admin")) return;

  const sessionKey = `${SESSION_PREFIX}${type}${albumId ? `:${albumId}` : ""}`;
  try {
    if (window.sessionStorage.getItem(sessionKey)) return;
    window.sessionStorage.setItem(sessionKey, "1");
  } catch {
    // sessionStorage unavailable — still send once per page load
  }

  const payload = JSON.stringify(albumId ? { type, albumId } : { type });

  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/track", blob)) return;
    }
    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // analytics must never break the UI
  }
}
