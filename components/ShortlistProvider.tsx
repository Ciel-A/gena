"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ShortlistItem } from "@/lib/types";

const STORAGE_KEY = "atelier-editorial-shortlist-v1";
const EMPTY_SHORTLIST: ShortlistItem[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: ShortlistItem[] = EMPTY_SHORTLIST;

function sanitizeShortlist(parsed: unknown): ShortlistItem[] {
  if (!Array.isArray(parsed)) return EMPTY_SHORTLIST;
  const valid: ShortlistItem[] = [];
  const seen = new Set<string>();
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const raw = entry as Partial<ShortlistItem>;
    const id = typeof raw.id === "string" ? raw.id.trim() : "";
    const photoUrl = typeof raw.photoUrl === "string" ? raw.photoUrl.trim() : "";
    const albumSlug =
      typeof raw.albumSlug === "string" ? raw.albumSlug.trim() : "";
    if (!id || !photoUrl || !albumSlug || seen.has(id)) continue;
    seen.add(id);
    valid.push({
      id,
      albumTitle:
        typeof raw.albumTitle === "string" && raw.albumTitle.trim()
          ? raw.albumTitle.trim()
          : albumSlug,
      albumSlug,
      photoUrl,
      photoIndex:
        typeof raw.photoIndex === "number" && raw.photoIndex > 0
          ? raw.photoIndex
          : 1,
      ...(typeof raw.caption === "string" && raw.caption.trim()
        ? { caption: raw.caption.trim() }
        : {}),
    });
  }
  return valid.length > 0 ? valid : EMPTY_SHORTLIST;
}

function readShortlistSnapshot(): ShortlistItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_SHORTLIST;
      return cachedParsed;
    }
    cachedParsed = sanitizeShortlist(JSON.parse(raw));
    return cachedParsed;
  } catch {
    return EMPTY_SHORTLIST;
  }
}

function writeShortlist(next: ShortlistItem[]) {
  try {
    if (next.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
      cachedRaw = null;
      cachedParsed = EMPTY_SHORTLIST;
    } else {
      const json = JSON.stringify(next);
      window.localStorage.setItem(STORAGE_KEY, json);
      cachedRaw = json;
      cachedParsed = next;
    }
  } catch {
    cachedParsed = next;
  }
  listeners.forEach((l) => l());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

// Always empty on SSR and initial hydration pass → zero hydration mismatch
const getServerSnapshot = (): ShortlistItem[] => EMPTY_SHORTLIST;

export function buildShortlistItemId(
  albumSlug: string,
  photoKey: string
): string {
  return `${albumSlug}::${photoKey}`;
}

interface ShortlistContextValue {
  items: ShortlistItem[];
  isSelected: (id: string) => boolean;
  toggleItem: (item: ShortlistItem) => void;
  removeItem: (id: string) => void;
  clearShortlist: () => void;
}

const ShortlistContext = createContext<ShortlistContextValue>({
  items: EMPTY_SHORTLIST,
  isSelected: () => false,
  toggleItem: () => {},
  removeItem: () => {},
  clearShortlist: () => {},
});

export function ShortlistProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribe,
    readShortlistSnapshot,
    getServerSnapshot
  );

  const selectedIds = useMemo(
    () => new Set(items.map((item) => item.id)),
    [items]
  );

  const isSelected = useCallback(
    (id: string) => selectedIds.has(id),
    [selectedIds]
  );

  const toggleItem = useCallback((candidate: ShortlistItem) => {
    const current = readShortlistSnapshot();
    const exists = current.some((entry) => entry.id === candidate.id);
    const next = exists
      ? current.filter((entry) => entry.id !== candidate.id)
      : [...current, candidate];
    writeShortlist(next);
  }, []);

  const removeItem = useCallback((id: string) => {
    const current = readShortlistSnapshot();
    writeShortlist(current.filter((entry) => entry.id !== id));
  }, []);

  const clearShortlist = useCallback(() => {
    writeShortlist(EMPTY_SHORTLIST);
  }, []);

  const value = useMemo<ShortlistContextValue>(
    () => ({
      items,
      isSelected,
      toggleItem,
      removeItem,
      clearShortlist,
    }),
    [items, isSelected, toggleItem, removeItem, clearShortlist]
  );

  return (
    <ShortlistContext.Provider value={value}>
      {children}
    </ShortlistContext.Provider>
  );
}

export function useShortlist() {
  return useContext(ShortlistContext);
}
