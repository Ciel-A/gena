"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  CloudUpload,
  Crosshair,
  Database,
  Edit3,
  ExternalLink,
  GripVertical,
  Link2,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  User,
  X,
} from "lucide-react";
import { EditorialImage } from "./EditorialImage";
import { AdminAnalyticsBar } from "./AdminAnalyticsBar";
import { ThemeToggle } from "./ThemeToggle";
import { formatCategoryLabel, siteConfig } from "@/lib/siteConfig";
import type {
  AgencyItem,
  AlbumCategory,
  AlbumData,
  AlbumPhoto,
  AlbumVisibility,
  ProfileData,
} from "@/lib/types";

interface StorageStats {
  usedBytes: number;
  usedMB: number;
  usedGB: number;
  limitGB: number;
  limitBytes: number;
  percentage: number;
  photosCount: number;
  videosCount: number;
}

const BASE_SUGGESTED_CATEGORIES: { value: string; label: string }[] = [
  { value: "editorial", label: "Editorial" },
  { value: "campanas", label: "Campañas" },
  { value: "pasarela", label: "Pasarela" },
  { value: "digitals", label: "Digitals / Polas" },
];

async function compressImageBeforeUpload(file: File): Promise<File> {
  if (typeof window === "undefined") return file;
  try {
    const imgUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = (err) => reject(err);
      el.src = imgUrl;
    });
    URL.revokeObjectURL(imgUrl);

    const MAX_SIDE = 2400;
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > MAX_SIDE || height > MAX_SIDE) {
      if (width >= height) {
        height = Math.round((height * MAX_SIDE) / width);
        width = MAX_SIDE;
      } else {
        width = Math.round((width * MAX_SIDE) / height);
        height = MAX_SIDE;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const MAX_BYTES = 2.9 * 1024 * 1024; // Strictly under 3MB for Vercel Serverless payload limits
    const cleanBase = file.name.replace(/\.[^/.]+$/, "") || `photo-${Date.now()}`;

    const encodeBlob = (mime: string, q: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, q));

    // Try WebP 0.88 first, fallback to JPEG if browser doesn't support WebP encoding
    let mimeType = "image/webp";
    let ext = "webp";
    let quality = 0.88;
    let blob = await encodeBlob(mimeType, quality);

    if (!blob || blob.type !== "image/webp") {
      mimeType = "image/jpeg";
      ext = "jpg";
      blob = await encodeBlob(mimeType, quality);
    }

    // Step down quality if still above 3MB
    while (blob && blob.size > MAX_BYTES && quality > 0.5) {
      quality = Number((quality - 0.1).toFixed(2));
      blob = await encodeBlob(mimeType, quality);
    }

    if (!blob) return file;

    return new File([blob], `${cleanBase}.${ext}`, {
      type: mimeType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

interface AdminDashboardClientProps {
  initialAlbums: AlbumData[];
  initialProfile: ProfileData;
  userEmail: string;
  sanityWriteReady: boolean;
}

function createBlankAlbum(order: number): AlbumData {
  return {
    _id: `new-${Date.now()}`,
    title: "",
    slug: "",
    category: "editorial",
    year: new Date().getFullYear().toString(),
    location: "",
    client: "",
    usage: "Editorial / Global",
    description: "",
    credits: {
      photography: "",
      styling: "",
      makeup: "",
      artDirection: "",
    },
    visibility: "public",
    isVisible: true,
    order,
    coverImageUrl: "",
    photos: [],
  };
}

export function AdminDashboardClient({
  initialAlbums,
  initialProfile,
  userEmail,
  sanityWriteReady,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"albums" | "profile">("albums");

  // Albums state
  const [albums, setAlbums] = useState<AlbumData[]>(initialAlbums);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingAlbum, setEditingAlbum] = useState<AlbumData | null>(
    initialAlbums[0] || null
  );
  const [originalSlug, setOriginalSlug] = useState<string | undefined>(
    initialAlbums[0]?.slug
  );
  const [drawerTab, setDrawerTab] = useState<"datos" | "fotos">("datos");
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [customCategoryDraft, setCustomCategoryDraft] = useState("");
  const [selectedPhotoKey, setSelectedPhotoKey] = useState<string | null>(null);
  const [focalModalTarget, setFocalModalTarget] = useState<
    | { type: "albumPhoto"; photoKey: string }
    | { type: "profileHero" }
    | { type: "profilePolaroid" }
    | null
  >(null);
  const [dragPhotoIdx, setDragPhotoIdx] = useState<number | null>(null);
  const [dragOverPhotoIdx, setDragOverPhotoIdx] = useState<number | null>(null);
  const [dragAlbumIdx, setDragAlbumIdx] = useState<number | null>(null);
  const [dragOverAlbumIdx, setDragOverAlbumIdx] = useState<number | null>(null);
  const [reorderingAlbums, setReorderingAlbums] = useState(false);
  const [copiedAlbumId, setCopiedAlbumId] = useState<string | null>(null);
  const [isDropActive, setIsDropActive] = useState(false);

  // Storage usage & Comp Card Picker state
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [loadingStorage, setLoadingStorage] = useState(true);
  const [compCardSlotPicker, setCompCardSlotPicker] = useState<number | null>(
    null
  );

  // Delete confirmation modal state
  const [albumToDelete, setAlbumToDelete] = useState<AlbumData | null>(null);
  const [deletingAlbum, setDeletingAlbum] = useState(false);

  // Profile state
  const [profile, setProfile] = useState<ProfileData>(initialProfile);
  const [specialtiesText, setSpecialtiesText] = useState(
    initialProfile.specialties.join(", ")
  );

  // Status / Upload / Toast state
  const [uploadingStatus, setUploadingStatus] = useState<string | null>(null);
  const [savingAlbum, setSavingAlbum] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    isError?: boolean;
  } | null>(null);

  const albumFilesInputRef = useRef<HTMLInputElement | null>(null);
  const heroFileInputRef = useRef<HTMLInputElement | null>(null);
  const polaroidFileInputRef = useRef<HTMLInputElement | null>(null);
  const compCardFileInputRef = useRef<HTMLInputElement | null>(null);
  const editorPanelRef = useRef<HTMLElement | null>(null);

  const showToast = (message: string, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3400);
  };

  // Fetch Sanity asset storage usage
  const fetchStorageStats = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/storage", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as StorageStats;
        setStorageStats(data);
      }
    } catch {
      // ignore if offline
    } finally {
      setLoadingStorage(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/storage", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<StorageStats>) : null))
      .then((data) => {
        if (active && data) {
          setStorageStats(data);
        }
      })
      .catch(() => {
        // ignore if offline
      })
      .finally(() => {
        if (active) {
          setLoadingStorage(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Filtered albums for live search
  const filteredAlbums = albums.filter((album) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const categoryLabel = formatCategoryLabel(album.category).toLowerCase();
    return (
      album.title.toLowerCase().includes(q) ||
      album.category.toLowerCase().includes(q) ||
      categoryLabel.includes(q) ||
      album.year.toLowerCase().includes(q) ||
      album.location.toLowerCase().includes(q)
    );
  });

  // Merge base suggestions + already used categories in albums + current editingAlbum category
  const availableCategoryOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const base of BASE_SUGGESTED_CATEGORIES) {
      map.set(base.value, base.label);
    }
    for (const album of albums) {
      const cat = (album.category || "").trim();
      if (cat && !map.has(cat)) {
        map.set(cat, formatCategoryLabel(cat));
      }
    }
    if (editingAlbum?.category) {
      const cat = editingAlbum.category.trim();
      if (cat && !map.has(cat)) {
        map.set(cat, formatCategoryLabel(cat));
      }
    }
    return Array.from(map.entries()).map(([value, label]) => ({
      value,
      label,
    }));
  }, [albums, editingAlbum?.category]);

  const publishedCount = albums.filter(
    (a) => (a.visibility || (a.isVisible ? "public" : "private")) === "public"
  ).length;
  const unlistedCount = albums.filter((a) => a.visibility === "unlisted").length;
  const totalPhotosCount = albums.reduce((sum, a) => sum + a.photos.length, 0);

  // Pool of all photos across all albums + hero + polaroid for Comp Card selection
  const allLibraryPhotos = React.useMemo(() => {
    const seen = new Set<string>();
    const list: { url: string; label: string }[] = [];
    const addPhoto = (url?: string, label?: string) => {
      const clean = url?.trim();
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        list.push({ url: clean, label: label || "Fotografía" });
      }
    };
    addPhoto(profile.polaroidImageUrl, "Polaroid Principal");
    addPhoto(profile.heroImageUrl, "Hero Principal");
    for (const alb of albums) {
      addPhoto(alb.coverImageUrl, `${alb.title} (Portada)`);
      alb.photos.forEach((p, idx) => {
        addPhoto(
          p.imageUrl,
          `${alb.title} · #${String(idx + 1).padStart(2, "0")}`
        );
      });
    }
    return list;
  }, [albums, profile.polaroidImageUrl, profile.heroImageUrl]);

  // Resolved 4 Comp Card Slots (user choice or automatic fallback)
  const resolvedCompCardSlots = React.useMemo(() => {
    const custom = Array.isArray(profile.compCardPhotos)
      ? profile.compCardPhotos
      : [];
    const fallbacks = [
      profile.polaroidImageUrl,
      profile.heroImageUrl,
      ...allLibraryPhotos.map((p) => p.url),
    ].filter(Boolean);

    return [0, 1, 2, 3].map((slotIdx) => {
      const chosen = custom[slotIdx]?.trim();
      if (chosen) return chosen;
      return fallbacks[slotIdx] || "";
    });
  }, [profile.compCardPhotos, profile.polaroidImageUrl, profile.heroImageUrl, allLibraryPhotos]);

  // Upload helper to /api/admin/upload (with automatic Canvas compression < 3MB)
  const uploadSingleFile = async (file: File, progressPrefix?: string) => {
    if (progressPrefix) {
      setUploadingStatus(`${progressPrefix} (Comprimiendo a WebP/JPEG...)`);
    }
    const compressedFile = await compressImageBeforeUpload(file);
    if (progressPrefix) {
      const sizeKb = Math.round(compressedFile.size / 1024);
      setUploadingStatus(`${progressPrefix} (Subiendo ${sizeKb} KB a Sanity...)`);
    }
    const formData = new FormData();
    formData.append("file", compressedFile);
    const res = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });
    const data = (await res.json()) as {
      assetId?: string;
      url?: string;
      error?: string;
    };
    if (!res.ok || !data.assetId || !data.url) {
      throw new Error(data.error || "Error al subir imagen a Sanity Assets.");
    }
    return { assetId: data.assetId, url: data.url };
  };

  // Multiple album photos upload
  const handleUploadAlbumPhotos = async (files: FileList | File[]) => {
    if (!editingAlbum) return;
    const list = Array.from(files);
    if (list.length === 0) return;

    try {
      const uploadedPhotos: AlbumPhoto[] = [];
      const hadExistingCover = editingAlbum.photos.some((p) => p.isCover);
      for (let i = 0; i < list.length; i++) {
        const prefix = `Foto ${i + 1} de ${list.length}`;
        const { assetId, url } = await uploadSingleFile(list[i], prefix);
        uploadedPhotos.push({
          _key: `photo-${Date.now()}-${i}`,
          imageUrl: url,
          image: {
            _type: "image",
            asset: { _ref: assetId, _id: assetId, url },
          },
          caption: "",
          tag: "Editorial · Hi-Res",
          isCover: !hadExistingCover && editingAlbum.photos.length === 0 && i === 0,
          focalX: 50,
          focalY: 50,
        });
      }

      setEditingAlbum((prev) => {
        if (!prev) return prev;
        const merged = [...prev.photos, ...uploadedPhotos];
        if (merged.length > 0 && !merged.some((p) => p.isCover)) {
          merged[0] = { ...merged[0], isCover: true };
        }
        const coverPhoto = merged.find((p) => p.isCover) || merged[0];
        return {
          ...prev,
          coverImageUrl: coverPhoto?.imageUrl || prev.coverImageUrl || "",
          coverImage: coverPhoto?.image || prev.coverImage,
          photos: merged,
        };
      });

      showToast(`${uploadedPhotos.length} fotografía(s) comprimidas y cargadas`);
      void fetchStorageStats();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error al subir fotografías.",
        true
      );
    } finally {
      setUploadingStatus(null);
    }
  };

  // Update 3-state visibility ("public" | "unlisted" | "private") in real time
  const handleChangeVisibility = async (
    album: AlbumData,
    nextVisibility: AlbumVisibility
  ) => {
    const nextVisible = nextVisibility === "public";
    setTogglingId(album._id);

    // Optimistic update
    setAlbums((prev) =>
      prev.map((a) =>
        a._id === album._id
          ? { ...a, visibility: nextVisibility, isVisible: nextVisible }
          : a
      )
    );
    if (editingAlbum?._id === album._id) {
      setEditingAlbum((prev) =>
        prev
          ? { ...prev, visibility: nextVisibility, isVisible: nextVisible }
          : prev
      );
    }

    try {
      const res = await fetch("/api/admin/albums", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _id: album._id,
          visibility: nextVisibility,
          isVisible: nextVisible,
          slug: album.slug,
          fallbackAlbum: album,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo actualizar visibilidad.");
      }
      const statusLabels: Record<AlbumVisibility, string> = {
        public: "Público (Home & Link)",
        unlisted: "No listado (Solo con link)",
        private: "Privado (Borrador oculto)",
      };
      showToast(`"${album.title}": ${statusLabels[nextVisibility]}`);
      router.refresh();
    } catch (err) {
      // Revert optimistic update
      setAlbums((prev) =>
        prev.map((a) =>
          a._id === album._id
            ? { ...a, visibility: album.visibility, isVisible: album.isVisible }
            : a
        )
      );
      showToast(
        err instanceof Error ? err.message : "Error al actualizar visibilidad",
        true
      );
    } finally {
      setTogglingId(null);
    }
  };

  // Reorder albums (Drag & Drop or Up/Down arrows) and persist order in Sanity
  const handleMoveAlbumOrder = async (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= albums.length || fromIdx === toIdx) return;
    const prevAlbums = [...albums];
    const reordered = [...albums];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    const withUpdatedOrder = reordered.map((alb, idx) => ({
      ...alb,
      order: idx + 1,
    }));

    setAlbums(withUpdatedOrder);
    if (editingAlbum) {
      const match = withUpdatedOrder.find((a) => a._id === editingAlbum._id);
      if (match) {
        setEditingAlbum((prev) => (prev ? { ...prev, order: match.order } : prev));
      }
    }

    setReorderingAlbums(true);
    try {
      const res = await fetch("/api/admin/albums", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orders: withUpdatedOrder.map((a) => ({ _id: a._id, order: a.order })),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo guardar el nuevo orden.");
      }
      showToast("Orden de álbumes actualizado en Sanity");
      router.refresh();
    } catch (err) {
      setAlbums(prevAlbums);
      showToast(
        err instanceof Error ? err.message : "Error al reordenar álbumes",
        true
      );
    } finally {
      setReorderingAlbums(false);
    }
  };

  // Copy direct album URL (ideal for unlisted casting albums)
  const handleCopyAlbumDirectLink = async (album: AlbumData) => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      const url = `${window.location.origin}/album/${album.slug}`;
      await navigator.clipboard.writeText(url);
      setCopiedAlbumId(album._id);
      showToast(`Link copiado: /album/${album.slug}`);
      setTimeout(() => {
        setCopiedAlbumId((prev) => (prev === album._id ? null : prev));
      }, 2400);
    }
  };

  // Save (Create or Edit) Album
  const handleSaveAlbum = async () => {
    if (!editingAlbum) return;
    if (!editingAlbum.title.trim()) {
      showToast("Ingresá un título para el álbum.", true);
      return;
    }

    setSavingAlbum(true);
    try {
      const res = await fetch("/api/admin/albums", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          album: editingAlbum,
          previousSlug: originalSlug,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        _id?: string;
        slug?: string;
        error?: string;
      };
      if (!res.ok || !data._id || !data.slug) {
        throw new Error(data.error || "No se pudo guardar el álbum.");
      }

      const savedAlbum: AlbumData = {
        ...editingAlbum,
        _id: data._id,
        slug: data.slug,
        _updatedAt: new Date().toISOString(),
        coverImageUrl:
          editingAlbum.photos.find((p) => p.isCover)?.imageUrl ||
          editingAlbum.photos[0]?.imageUrl ||
          editingAlbum.coverImageUrl,
      };

      setAlbums((prev) => {
        const exists = prev.some((a) => a._id === editingAlbum._id);
        if (exists) {
          return prev.map((a) =>
            a._id === editingAlbum._id ? savedAlbum : a
          );
        }
        return [savedAlbum, ...prev];
      });
      setEditingAlbum(savedAlbum);
      setOriginalSlug(savedAlbum.slug);
      showToast("Cambios guardados exitosamente");
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error al guardar el álbum.",
        true
      );
    } finally {
      setSavingAlbum(false);
    }
  };

  // Confirm Delete Album
  const handleConfirmDeleteAlbum = async () => {
    if (!albumToDelete) return;
    setDeletingAlbum(true);
    try {
      const res = await fetch(
        `/api/admin/albums?id=${encodeURIComponent(
          albumToDelete._id
        )}&slug=${encodeURIComponent(albumToDelete.slug)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Error al eliminar el álbum.");
      }

      const remaining = albums.filter((a) => a._id !== albumToDelete._id);
      setAlbums(remaining);
      if (editingAlbum?._id === albumToDelete._id) {
        setEditingAlbum(remaining[0] || null);
        setOriginalSlug(remaining[0]?.slug);
      }
      setAlbumToDelete(null);
      showToast("Álbum eliminado correctamente");
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error al eliminar el álbum.",
        true
      );
    } finally {
      setDeletingAlbum(false);
    }
  };

  // Photo actions inside editingAlbum
  const handleMarkPhotoAsCover = (photoKey: string) => {
    setEditingAlbum((prev) => {
      if (!prev) return prev;
      const nextPhotos = prev.photos.map((p) => ({
        ...p,
        isCover: p._key === photoKey,
      }));
      const chosen = nextPhotos.find((p) => p._key === photoKey);
      return {
        ...prev,
        coverImageUrl: chosen?.imageUrl || prev.coverImageUrl,
        coverImage: chosen?.image || prev.coverImage,
        photos: nextPhotos,
      };
    });
  };

  const handleDeletePhoto = (photoKey: string) => {
    setEditingAlbum((prev) => {
      if (!prev) return prev;
      const remaining = prev.photos.filter((p) => p._key !== photoKey);
      if (remaining.length > 0 && !remaining.some((p) => p.isCover)) {
        remaining[0] = { ...remaining[0], isCover: true };
      }
      const nextCover =
        remaining.find((p) => p.isCover)?.imageUrl || remaining[0]?.imageUrl || "";
      return {
        ...prev,
        coverImageUrl: nextCover,
        photos: remaining,
      };
    });
    if (selectedPhotoKey === photoKey) {
      setSelectedPhotoKey(null);
    }
  };

  const handleMovePhoto = (fromIdx: number, toIdx: number) => {
    setEditingAlbum((prev) => {
      if (!prev) return prev;
      if (toIdx < 0 || toIdx >= prev.photos.length) return prev;
      const copy = [...prev.photos];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return { ...prev, photos: copy };
    });
  };

  // Profile image uploaders (Hero & Polaroid)
  const handleUploadProfileAsset = async (
    target: "hero" | "polaroid",
    file?: File
  ) => {
    if (!file) return;
    const label = target === "hero" ? "Foto Hero" : "Foto Polaroid";
    try {
      const { assetId, url } = await uploadSingleFile(file, label);
      setProfile((prev) =>
        target === "hero"
          ? {
              ...prev,
              heroImageUrl: url,
              heroImage: {
                _type: "image",
                asset: { _ref: assetId, _id: assetId, url },
              },
            }
          : {
              ...prev,
              polaroidImageUrl: url,
              polaroidImage: {
                _type: "image",
                asset: { _ref: assetId, _id: assetId, url },
              },
            }
      );
      showToast("Fotografía comprimida y subida. Guardá el perfil para publicar.");
      void fetchStorageStats();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error al subir imagen.",
        true
      );
    } finally {
      setUploadingStatus(null);
    }
  };

  // Upload new photo directly into a Comp Card slot (0..3)
  const handleUploadCompCardSlotPhoto = async (slotIdx: number, file?: File) => {
    if (!file) return;
    try {
      const { url } = await uploadSingleFile(
        file,
        `Comp Card Foto #${slotIdx + 1}`
      );
      setProfile((prev) => {
        const nextSlots = [...resolvedCompCardSlots];
        nextSlots[slotIdx] = url;
        return {
          ...prev,
          compCardPhotos: nextSlots,
        };
      });
      setCompCardSlotPicker(null);
      showToast(
        `Foto #${slotIdx + 1} asignada al Comp Card. Guardá el perfil para confirmar.`
      );
      void fetchStorageStats();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error al subir foto de Comp Card.",
        true
      );
    } finally {
      setUploadingStatus(null);
    }
  };

  // Set existing photo URL into a Comp Card slot (0..3)
  const handleSelectCompCardSlotPhoto = (slotIdx: number, url: string) => {
    setProfile((prev) => {
      const nextSlots = [...resolvedCompCardSlots];
      nextSlots[slotIdx] = url;
      return {
        ...prev,
        compCardPhotos: nextSlots,
      };
    });
    setCompCardSlotPicker(null);
  };
  // Save Profile & Measurements
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);

    const parsedSpecialties = specialtiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const nextProfile: ProfileData = {
      ...profile,
      specialties: parsedSpecialties,
    };

    try {
      const res = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: nextProfile }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo guardar el perfil.");
      }
      setProfile(nextProfile);
      showToast("Perfil y medidas actualizados exitosamente");
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error al guardar el perfil.",
        true
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const selectedPhoto =
    editingAlbum?.photos.find((p) => p._key === selectedPhotoKey) || null;

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* 1. Fixed Stitch CMS Topbar */}
      <header className="fixed top-0 left-0 right-0 w-full z-50 bg-surface/90 backdrop-blur-xl border-b border-outline-variant/30">
        <div className="h-16 w-full px-margin-mobile md:px-margin flex items-center justify-between gap-4">
          <div className="flex items-center gap-space-sm">
            <Link
              href="/"
              className="font-headline-md uppercase tracking-tight text-on-surface hover:text-secondary transition-colors"
            >
              {profile.name || siteConfig.brandName}
            </Link>
            <span className="bg-surface-container text-on-surface-variant font-label-caps px-2 py-0.5 tracking-widest uppercase">
              CMS
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-space-md h-full">
            <button
              type="button"
              onClick={() => setActiveTab("albums")}
              className={`h-full flex items-center font-label-caps uppercase transition-colors relative cursor-pointer ${
                activeTab === "albums"
                  ? "text-on-surface after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Mis Álbumes
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`h-full flex items-center font-label-caps uppercase transition-colors relative cursor-pointer ${
                activeTab === "profile"
                  ? "text-on-surface after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Mi Perfil y Medidas
            </button>
          </nav>

          <div className="flex items-center gap-3 md:gap-space-md">
            <ThemeToggle />

            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1 font-label-caps uppercase tracking-wider text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <span>Ver web</span>
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.6} />
            </Link>

            <div
              title={userEmail}
              className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center"
            >
              <User className="w-4 h-4" strokeWidth={1.8} />
            </div>

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="font-label-caps uppercase text-on-surface-variant hover:text-error transition-colors cursor-pointer"
            >
              Salir
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="md:hidden flex border-t border-outline-variant/25 bg-surface-container-low">
          <button
            type="button"
            onClick={() => setActiveTab("albums")}
            className={`flex-1 py-2.5 font-label-caps uppercase text-center ${
              activeTab === "albums"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant"
            }`}
          >
            Mis Álbumes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`flex-1 py-2.5 font-label-caps uppercase text-center ${
              activeTab === "profile"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant"
            }`}
          >
            Mi Perfil y Medidas
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full pt-24 md:pt-16 flex-1 bg-surface">
        {!sanityWriteReady && (
          <div className="w-full bg-surface-container border-b border-outline-variant/40 px-margin-mobile md:px-margin py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
              Modo Vista Previa: Configurá{" "}
              <strong className="text-on-surface">
                NEXT_PUBLIC_SANITY_PROJECT_ID
              </strong>{" "}
              y{" "}
              <strong className="text-on-surface">SANITY_API_WRITE_TOKEN</strong>{" "}
              para persistir cambios en Sanity CMS.
            </span>
          </div>
        )}

        {/* Editorial KPI bar: visits, top album, comp card downloads, booking clicks */}
        <AdminAnalyticsBar onNotify={showToast} />

        {/* ==================================================================
            TAB 1: MIS ÁLBUMES (Exact Stitch Screen 4 Layout)
           ================================================================== */}
        {activeTab === "albums" ? (
          <div className="w-full px-margin-mobile md:px-margin py-space-lg">
            {/* Editorial View Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md pb-space-md">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <span className="font-label-caps uppercase tracking-widest text-secondary">
                    ATELIER CMS / PORTFOLIO
                  </span>
                  <span className="text-xs text-outline-variant">/</span>
                  <span className="font-label-caps uppercase tracking-widest text-on-surface">
                    GESTIÓN
                  </span>
                </div>
                <h1 className="font-headline-lg text-on-surface tracking-tight">
                  Mis Álbumes
                </h1>
                <p className="font-body-md text-on-surface-variant">
                  <span className="font-medium text-on-surface">
                    {publishedCount} públicos
                  </span>
                  {unlistedCount > 0 ? ` · ${unlistedCount} no listados` : ""} ·{" "}
                  {totalPhotosCount} fotografías en alta resolución
                </p>
              </div>

              {/* Search + New Album Action */}
              <div className="flex flex-wrap items-center gap-space-sm">
                <div className="relative flex items-center bg-surface-container-low border border-outline-variant/30 px-3 py-2.5 w-full sm:w-72">
                  <Search
                    className="w-4 h-4 text-on-surface-variant mr-2 shrink-0"
                    strokeWidth={1.6}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por título, categoría..."
                    className="bg-transparent border-0 outline-none w-full font-body-md text-on-surface placeholder:text-on-surface-variant"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const blank = createBlankAlbum(albums.length + 1);
                    setEditingAlbum(blank);
                    setOriginalSlug(undefined);
                    setSelectedPhotoKey(null);
                    setDrawerTab("datos");
                    setIsCreatingCategory(false);
                    editorPanelRef.current?.scrollIntoView({
                      behavior: "smooth",
                    });
                  }}
                  className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-secondary text-on-primary hover:text-on-secondary font-label-caps uppercase px-space-md py-3 tracking-widest transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.8} />
                  <span>Nuevo Álbum</span>
                </button>
              </div>
            </div>

            {/* Asymmetric Workspace: Left List (7/12) + Right Docked Editor (5/12) */}
            <div className="relative w-full mt-space-md flex flex-col lg:flex-row gap-space-md items-start">
              {/* Left List of Albums */}
              <div className="w-full lg:w-7/12 flex flex-col gap-space-sm">
                {albums.length === 0 ? (
                  <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-xl text-center flex flex-col items-center gap-3">
                    <span className="font-label-caps uppercase tracking-widest text-secondary">
                      CATÁLOGO VACÍO
                    </span>
                    <p className="font-body-md text-on-surface-variant max-w-sm">
                      Aún no hay álbumes creados en Sanity CMS. Creá el primer
                      álbum editorial para publicarlo en el portfolio.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAlbum(createBlankAlbum(1));
                        setOriginalSlug(undefined);
                        setSelectedPhotoKey(null);
                      }}
                      className="mt-1 bg-primary text-on-primary font-label-caps uppercase px-space-md py-3 tracking-widest cursor-pointer"
                    >
                      + Crear Primer Álbum
                    </button>
                  </div>
                ) : filteredAlbums.length === 0 ? (
                  <div className="bg-surface-container-lowest border border-outline-variant/30 p-space-lg text-center">
                    <p className="font-label-caps uppercase text-on-surface-variant">
                      No se encontraron álbumes para “{searchQuery}”.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between px-1 pb-1 text-on-surface-variant font-label-sm uppercase tracking-wider">
                      <span>
                        Arrastrá las tarjetas o usá ↑ ↓ para ordenar el catálogo
                      </span>
                      {reorderingAlbums && (
                        <span className="inline-flex items-center gap-1.5 text-on-surface">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Guardando orden...</span>
                        </span>
                      )}
                    </div>

                    {filteredAlbums.map((album) => {
                      const albumIdx = albums.findIndex(
                        (a) => a._id === album._id
                      );
                      const isSelected = editingAlbum?._id === album._id;
                      const categoryLabel = formatCategoryLabel(album.category);
                      const coverPhoto =
                        album.photos.find((p) => p.isCover) || album.photos[0];
                      const focalX = coverPhoto?.focalX ?? 50;
                      const focalY = coverPhoto?.focalY ?? 50;
                      const currentVisibility: AlbumVisibility =
                        album.visibility ||
                        (album.isVisible === false ? "private" : "public");
                      const isDragOver = dragOverAlbumIdx === albumIdx;

                      return (
                        <article
                          key={album._id}
                          draggable={!searchQuery.trim()}
                          onDragStart={() => setDragAlbumIdx(albumIdx)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (
                              dragAlbumIdx !== null &&
                              dragAlbumIdx !== albumIdx
                            ) {
                              setDragOverAlbumIdx(albumIdx);
                            }
                          }}
                          onDragLeave={() => {
                            if (dragOverAlbumIdx === albumIdx) {
                              setDragOverAlbumIdx(null);
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragOverAlbumIdx(null);
                            if (
                              dragAlbumIdx !== null &&
                              dragAlbumIdx !== albumIdx
                            ) {
                              void handleMoveAlbumOrder(dragAlbumIdx, albumIdx);
                            }
                            setDragAlbumIdx(null);
                          }}
                          onDragEnd={() => {
                            setDragAlbumIdx(null);
                            setDragOverAlbumIdx(null);
                          }}
                          onClick={() => {
                            setEditingAlbum(album);
                            setOriginalSlug(album.slug);
                            setSelectedPhotoKey(null);
                            setDrawerTab("datos");
                            setIsCreatingCategory(false);
                          }}
                          className={`bg-surface-container-lowest p-space-md border transition-all duration-200 cursor-pointer ${
                            isDragOver
                              ? "border-primary ring-2 ring-primary/50 scale-[0.995]"
                              : isSelected
                                ? "border-primary"
                                : "border-outline-variant/30 hover:border-outline"
                          } ${
                            currentVisibility === "private" ? "opacity-75" : ""
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row gap-space-md items-start">
                            {/* Cover Preview */}
                            <div className="relative w-full sm:w-36 h-48 bg-surface-container overflow-hidden shrink-0">
                              {album.coverImageUrl && (
                                <EditorialImage
                                  src={album.coverImageUrl}
                                  alt={album.title}
                                  fill
                                  sizes="160px"
                                  className="object-cover grayscale contrast-115 transition-transform duration-500 hover:scale-105"
                                  style={{
                                    objectPosition: `${focalX}% ${focalY}%`,
                                  }}
                                />
                              )}
                              {currentVisibility === "public" ? (
                                <span className="absolute top-2 left-2 bg-primary text-on-primary font-label-sm px-1.5 py-0.5 tracking-widest uppercase">
                                  #{String(albumIdx + 1).padStart(2, "0")} · Público
                                </span>
                              ) : currentVisibility === "unlisted" ? (
                                <span className="absolute top-2 left-2 bg-amber-500/95 text-black font-label-sm px-1.5 py-0.5 tracking-widest uppercase">
                                  Solo con Link
                                </span>
                              ) : (
                                <div className="absolute inset-0 bg-surface-container-highest/65 flex items-center justify-center">
                                  <span className="font-label-caps text-on-surface bg-surface-container-lowest/95 px-2.5 py-1 uppercase tracking-widest">
                                    Privado
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Card Info, Reorder Controls & 3-State Visibility Selector */}
                            <div className="flex-1 flex flex-col justify-between w-full py-0.5">
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      title="Arrastrar para reordenar álbum"
                                      className="text-on-surface-variant hover:text-on-surface cursor-grab active:cursor-grabbing"
                                    >
                                      <GripVertical className="w-4 h-4" />
                                    </span>
                                    <span className="font-label-caps text-secondary tracking-widest uppercase">
                                      {categoryLabel} · {album.year}
                                    </span>
                                  </div>

                                  <div
                                    className="flex items-center gap-2"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {/* Up / Down Order Buttons (Mobile & Desktop Backup) */}
                                    <div className="flex items-center border border-outline-variant/35 bg-surface-container-low">
                                      <button
                                        type="button"
                                        disabled={
                                          albumIdx <= 0 || reorderingAlbums
                                        }
                                        onClick={() =>
                                          void handleMoveAlbumOrder(
                                            albumIdx,
                                            albumIdx - 1
                                          )
                                        }
                                        title="Subir posición"
                                        className="p-1 text-on-surface-variant hover:text-on-surface disabled:opacity-30 cursor-pointer"
                                      >
                                        <ArrowUp className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={
                                          albumIdx >= albums.length - 1 ||
                                          reorderingAlbums
                                        }
                                        onClick={() =>
                                          void handleMoveAlbumOrder(
                                            albumIdx,
                                            albumIdx + 1
                                          )
                                        }
                                        title="Bajar posición"
                                        className="p-1 text-on-surface-variant hover:text-on-surface disabled:opacity-30 cursor-pointer border-l border-outline-variant/35"
                                      >
                                        <ArrowDown className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    {/* 3-State Visibility Selector */}
                                    <div className="relative">
                                      <select
                                        value={currentVisibility}
                                        disabled={togglingId === album._id}
                                        onChange={(e) =>
                                          void handleChangeVisibility(
                                            album,
                                            e.target.value as AlbumVisibility
                                          )
                                        }
                                        aria-label="Estado de visibilidad del álbum"
                                        className={`appearance-none font-label-sm uppercase tracking-wider pl-2.5 pr-6 py-1 border outline-none cursor-pointer transition-colors ${
                                          currentVisibility === "public"
                                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                            : currentVisibility === "unlisted"
                                              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40"
                                              : "bg-surface-container text-on-surface-variant border-outline-variant/40"
                                        }`}
                                      >
                                        <option value="public">
                                          ● Público (Home)
                                        </option>
                                        <option value="unlisted">
                                          ◐ No listado (Solo link)
                                        </option>
                                        <option value="private">
                                          ○ Privado (Oculto)
                                        </option>
                                      </select>
                                      <ChevronDown className="w-3 h-3 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-70" />
                                    </div>
                                  </div>
                                </div>

                                <h2 className="font-headline-md text-on-surface mt-1">
                                  {album.title}
                                </h2>
                                <p className="font-body-md text-on-surface-variant mt-1">
                                  {album.photos.length} fotos · Fotografía:{" "}
                                  {album.credits.photography || "—"} · Styling:{" "}
                                  {album.credits.styling || "—"}
                                </p>
                              </div>

                              {/* Card Action Bar */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-space-sm mt-space-md border-t border-outline-variant/25">
                                <span className="font-label-sm text-on-surface-variant uppercase tracking-wider">
                                  /{album.slug}
                                </span>

                                <div className="flex flex-wrap items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void handleCopyAlbumDirectLink(album);
                                    }}
                                    title="Copiar link directo (ideal para castings privados / no listados)"
                                    className="font-label-caps uppercase tracking-widest text-on-surface-variant hover:text-on-surface inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                  >
                                    {copiedAlbumId === album._id ? (
                                      <>
                                        <Check
                                          className="w-3.5 h-3.5 text-emerald-500"
                                          strokeWidth={1.8}
                                        />
                                        <span>¡Link copiado!</span>
                                      </>
                                    ) : (
                                      <>
                                        <Link2
                                          className="w-3.5 h-3.5"
                                          strokeWidth={1.7}
                                        />
                                        <span>Copiar link directo</span>
                                      </>
                                    )}
                                  </button>

                                  <span className="text-outline-variant">|</span>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingAlbum(album);
                                      setOriginalSlug(album.slug);
                                      setSelectedPhotoKey(null);
                                      setDrawerTab("fotos");
                                      setIsCreatingCategory(false);
                                      editorPanelRef.current?.scrollIntoView({
                                        behavior: "smooth",
                                      });
                                    }}
                                    className="font-label-caps uppercase tracking-widest text-on-surface hover:text-secondary inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                  >
                                    <Edit3
                                      className="w-3.5 h-3.5"
                                      strokeWidth={1.7}
                                    />
                                    <span>Editar fotos</span>
                                  </button>

                                  <span className="text-outline-variant">|</span>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setAlbumToDelete(album);
                                    }}
                                    title="Eliminar álbum"
                                    className="text-on-surface-variant hover:text-error transition-colors p-1 cursor-pointer"
                                  >
                                    <Trash2
                                      className="w-4 h-4"
                                      strokeWidth={1.6}
                                    />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </>
                )}
              </div>

              {/* Right Docked Editor Panel */}
              <aside
                ref={editorPanelRef}
                className="w-full lg:w-5/12 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] bg-surface-container-lowest border border-outline-variant/40 flex flex-col"
              >
                {editingAlbum ? (
                  <>
                    {/* Panel Header */}
                    <div className="flex items-center justify-between px-space-md py-space-sm bg-surface-container-low border-b border-outline-variant/25 shrink-0">
                      <div className="flex flex-col min-w-0">
                        <span className="font-label-caps text-secondary uppercase tracking-widest">
                          {editingAlbum._id.startsWith("new-")
                            ? "Crear Nuevo Álbum"
                            : "Panel de Edición"}
                        </span>
                        <h3 className="font-headline-md text-on-surface truncate">
                          {editingAlbum.title || "Nuevo Álbum Editorial"}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingAlbum(null)}
                        title="Cerrar panel"
                        className="text-on-surface-variant hover:text-on-surface transition-colors p-1.5 cursor-pointer"
                      >
                        <X className="w-5 h-5" strokeWidth={1.6} />
                      </button>
                    </div>

                    {/* Fixed 2-Tab Navigation Header */}
                    <div className="grid grid-cols-2 border-b border-outline-variant/30 bg-surface-container-low shrink-0">
                      <button
                        type="button"
                        onClick={() => setDrawerTab("datos")}
                        className={`py-3 px-4 font-label-caps uppercase tracking-widest text-center transition-colors border-b-2 cursor-pointer ${
                          drawerTab === "datos"
                            ? "border-primary text-on-surface bg-surface-container-lowest font-semibold"
                            : "border-transparent text-on-surface-variant hover:text-on-surface"
                        }`}
                      >
                        Datos del Álbum
                      </button>
                      <button
                        type="button"
                        onClick={() => setDrawerTab("fotos")}
                        className={`py-3 px-4 font-label-caps uppercase tracking-widest text-center transition-colors border-b-2 cursor-pointer ${
                          drawerTab === "fotos"
                            ? "border-primary text-on-surface bg-surface-container-lowest font-semibold"
                            : "border-transparent text-on-surface-variant hover:text-on-surface"
                        }`}
                      >
                        {`Fotos (${editingAlbum.photos.length})`}
                      </button>
                    </div>

                    {/* Scrollable Form & Media Area */}
                    <div className="p-space-md space-y-space-md overflow-y-auto flex-1 min-h-0">
                      {drawerTab === "datos" ? (
                        <div className="space-y-3">
                          <div>
                            <label className="block font-label-caps uppercase text-secondary mb-1">
                              Título del álbum
                            </label>
                            <input
                              type="text"
                              value={editingAlbum.title}
                              onChange={(e) =>
                                setEditingAlbum({
                                  ...editingAlbum,
                                  title: e.target.value,
                                })
                              }
                              placeholder="Ej. Siluetas de Otoño — Vogue Italia"
                              className="w-full bg-surface-container-low/70 focus:bg-surface-container-low border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none transition-colors"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block font-label-caps uppercase text-secondary mb-1">
                                Categoría
                              </label>
                              {!isCreatingCategory ? (
                                <div className="relative">
                                  <select
                                    value={editingAlbum.category}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      if (val === "__create_new__") {
                                        setIsCreatingCategory(true);
                                        setCustomCategoryDraft("");
                                      } else {
                                        setEditingAlbum({
                                          ...editingAlbum,
                                          category: val as AlbumCategory,
                                        });
                                      }
                                    }}
                                    className="w-full appearance-none bg-surface-container-low/70 focus:bg-surface-container-low border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none cursor-pointer"
                                  >
                                    {availableCategoryOptions.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                    <option value="__create_new__">
                                      + Crear nueva categoría...
                                    </option>
                                  </select>
                                  <ChevronDown className="w-4 h-4 absolute right-2.5 top-2.5 text-on-surface-variant pointer-events-none" />
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    autoFocus
                                    value={customCategoryDraft}
                                    onChange={(e) =>
                                      setCustomCategoryDraft(e.target.value)
                                    }
                                    placeholder="Ej. Beauty / Lookbook"
                                    className="w-full bg-surface-container-low/70 border-b border-primary px-2.5 py-2 font-body-md text-on-surface outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const clean = customCategoryDraft.trim();
                                      if (clean) {
                                        setEditingAlbum({
                                          ...editingAlbum,
                                          category: clean,
                                        });
                                      }
                                      setIsCreatingCategory(false);
                                    }}
                                    className="px-2.5 py-2 bg-primary text-on-primary font-label-sm uppercase cursor-pointer shrink-0"
                                  >
                                    OK
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setIsCreatingCategory(false)}
                                    className="p-2 text-on-surface-variant hover:text-on-surface cursor-pointer"
                                    title="Cancelar nueva categoría"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              )}
                            </div>

                            <div>
                              <label className="block font-label-caps uppercase text-secondary mb-1">
                                Año
                              </label>
                              <input
                                type="text"
                                value={editingAlbum.year}
                                onChange={(e) =>
                                  setEditingAlbum({
                                    ...editingAlbum,
                                    year: e.target.value,
                                  })
                                }
                                placeholder="Ej. 2026"
                                className="w-full bg-surface-container-low/70 focus:bg-surface-container-low border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none transition-colors"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block font-label-caps uppercase text-secondary mb-1">
                                Locación
                              </label>
                              <input
                                type="text"
                                value={editingAlbum.location}
                                onChange={(e) =>
                                  setEditingAlbum({
                                    ...editingAlbum,
                                    location: e.target.value,
                                  })
                                }
                                placeholder="Ej. Buenos Aires, AR"
                                className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                              />
                            </div>
                            <div>
                              <label className="block font-label-caps uppercase text-secondary mb-1">
                                Cliente / Publicación
                              </label>
                              <input
                                type="text"
                                value={editingAlbum.client}
                                onChange={(e) =>
                                  setEditingAlbum({
                                    ...editingAlbum,
                                    client: e.target.value,
                                  })
                                }
                                placeholder="Ej. Vogue / Marca"
                                className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block font-label-caps uppercase text-secondary mb-1">
                                Fotografía
                              </label>
                              <input
                                type="text"
                                value={editingAlbum.credits.photography}
                                onChange={(e) =>
                                  setEditingAlbum({
                                    ...editingAlbum,
                                    credits: {
                                      ...editingAlbum.credits,
                                      photography: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Ej. Sofía Méndez"
                                className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                              />
                            </div>
                            <div>
                              <label className="block font-label-caps uppercase text-secondary mb-1">
                                Estilismo
                              </label>
                              <input
                                type="text"
                                value={editingAlbum.credits.styling}
                                onChange={(e) =>
                                  setEditingAlbum({
                                    ...editingAlbum,
                                    credits: {
                                      ...editingAlbum.credits,
                                      styling: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Ej. Lucas Vera"
                                className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                              />
                            </div>
                            <div>
                              <label className="block font-label-caps uppercase text-secondary mb-1">
                                Maquillaje
                              </label>
                              <input
                                type="text"
                                value={editingAlbum.credits.makeup}
                                onChange={(e) =>
                                  setEditingAlbum({
                                    ...editingAlbum,
                                    credits: {
                                      ...editingAlbum.credits,
                                      makeup: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Ej. Camila Ruiz"
                                className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                              />
                            </div>
                            <div>
                              <label className="block font-label-caps uppercase text-secondary mb-1">
                                Dirección de Arte
                              </label>
                              <input
                                type="text"
                                value={editingAlbum.credits.artDirection}
                                onChange={(e) =>
                                  setEditingAlbum({
                                    ...editingAlbum,
                                    credits: {
                                      ...editingAlbum.credits,
                                      artDirection: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Ej. Estudio Norte"
                                className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block font-label-caps uppercase text-secondary mb-1">
                              Visibilidad del Álbum
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  {
                                    id: "public",
                                    label: "Público",
                                    desc: "Visible en Home",
                                  },
                                  {
                                    id: "unlisted",
                                    label: "No listado",
                                    desc: "Solo con link",
                                  },
                                  {
                                    id: "private",
                                    label: "Privado",
                                    desc: "Borrador oculto",
                                  },
                                ] as const
                              ).map((opt) => {
                                const currentVis: AlbumVisibility =
                                  editingAlbum.visibility ||
                                  (editingAlbum.isVisible === false
                                    ? "private"
                                    : "public");
                                const active = currentVis === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                      setEditingAlbum({
                                        ...editingAlbum,
                                        visibility: opt.id,
                                        isVisible: opt.id === "public",
                                      })
                                    }
                                    className={`p-2 border text-left transition-colors cursor-pointer ${
                                      active
                                        ? "border-primary bg-surface-container-low text-on-surface"
                                        : "border-outline-variant/35 text-on-surface-variant hover:text-on-surface"
                                    }`}
                                  >
                                    <span className="font-label-sm uppercase block font-semibold">
                                      {opt.label}
                                    </span>
                                    <span className="text-[11px] text-neutral-400 block">
                                      {opt.desc}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <label className="block font-label-caps uppercase text-secondary mb-1">
                              Descripción Editorial
                            </label>
                            <textarea
                              rows={3}
                              value={editingAlbum.description}
                              onChange={(e) =>
                                setEditingAlbum({
                                  ...editingAlbum,
                                  description: e.target.value,
                                })
                              }
                              placeholder="Ej. Producción editorial en locación explorando sastrería minimalista y luz natural..."
                              className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none resize-none"
                            />
                          </div>

                          {/* Quick Shortcut to Photos Tab when creating or editing */}
                          <div className="pt-2 flex items-center justify-between border-t border-outline-variant/25">
                            <span className="font-label-sm uppercase text-on-surface-variant">
                              {editingAlbum.photos.length} foto(s) cargadas
                            </span>
                            <button
                              type="button"
                              onClick={() => setDrawerTab("fotos")}
                              className="font-label-caps uppercase text-on-surface hover:text-secondary underline underline-offset-4 cursor-pointer"
                            >
                              Ir a Fotos ({editingAlbum.photos.length}) →
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Drag & Drop Multi-Upload Zone */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="font-label-caps uppercase text-secondary">
                                Carga de Fotografías
                              </label>
                              <span className="font-label-sm text-on-surface-variant">
                                Compresión automática WebP/JPEG &lt; 3MB
                              </span>
                            </div>

                            <input
                              ref={albumFilesInputRef}
                              type="file"
                              multiple
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files) {
                                  void handleUploadAlbumPhotos(e.target.files);
                                  e.target.value = "";
                                }
                              }}
                            />

                            <div
                              onClick={() => albumFilesInputRef.current?.click()}
                              onDragOver={(e) => {
                                e.preventDefault();
                                setIsDropActive(true);
                              }}
                              onDragLeave={() => setIsDropActive(false)}
                              onDrop={(e) => {
                                e.preventDefault();
                                setIsDropActive(false);
                                if (e.dataTransfer.files?.length) {
                                  void handleUploadAlbumPhotos(
                                    e.dataTransfer.files
                                  );
                                }
                              }}
                              className={`w-full py-space-md px-space-sm border-2 border-dashed transition-colors flex flex-col items-center justify-center text-center cursor-pointer ${
                                isDropActive
                                  ? "border-primary bg-surface-container"
                                  : "border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low"
                              }`}
                            >
                              {uploadingStatus ? (
                                <div className="flex flex-col items-center gap-2 py-1">
                                  <Loader2 className="w-6 h-6 animate-spin text-on-surface" />
                                  <span className="font-label-caps uppercase text-on-surface">
                                    {uploadingStatus}
                                  </span>
                                </div>
                              ) : (
                                <>
                                  <CloudUpload
                                    className="w-7 h-7 text-secondary mb-1.5"
                                    strokeWidth={1.5}
                                  />
                                  <p className="font-title-md text-on-surface">
                                    Arrastrá tus fotos acá o hacé clic para subir
                                  </p>
                                  <p className="font-label-sm text-on-surface-variant mt-1 uppercase tracking-wider">
                                    Se optimizan automáticamente (máx 2400px · &lt;3MB)
                                  </p>
                                </>
                              )}
                            </div>
                          </div>

                          {/* 4-Column Thumbnail Grid with Cover, Focal Point, Caption, Reorder & Delete */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-label-caps uppercase tracking-wider text-on-surface">
                                Fotografías ({editingAlbum.photos.length})
                              </span>
                              <span className="font-label-sm text-on-surface-variant">
                                ★ Portada · ✎ Nota · ⌖ Punto focal
                              </span>
                            </div>

                            {editingAlbum.photos.length === 0 ? (
                              <p className="font-body-md text-on-surface-variant py-6 text-center bg-surface-container-low">
                                Aún no hay fotografías en este álbum. Subí tus
                                imágenes arriba para elegir la portada.
                              </p>
                            ) : (
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                {editingAlbum.photos.map((photo, idx) => {
                                  const hasCaption = Boolean(
                                    photo.caption?.trim()
                                  );
                                  const fx = photo.focalX ?? 50;
                                  const fy = photo.focalY ?? 50;

                                  return (
                                    <div
                                      key={photo._key}
                                      draggable
                                      onDragStart={() => setDragPhotoIdx(idx)}
                                      onDragOver={(e) => {
                                        e.preventDefault();
                                        if (
                                          dragPhotoIdx !== null &&
                                          dragPhotoIdx !== idx
                                        ) {
                                          setDragOverPhotoIdx(idx);
                                        }
                                      }}
                                      onDragLeave={() => {
                                        if (dragOverPhotoIdx === idx) {
                                          setDragOverPhotoIdx(null);
                                        }
                                      }}
                                      onDrop={(e) => {
                                        e.preventDefault();
                                        setDragOverPhotoIdx(null);
                                        if (
                                          dragPhotoIdx !== null &&
                                          dragPhotoIdx !== idx
                                        ) {
                                          handleMovePhoto(dragPhotoIdx, idx);
                                        }
                                        setDragPhotoIdx(null);
                                      }}
                                      onDragEnd={() => {
                                        setDragPhotoIdx(null);
                                        setDragOverPhotoIdx(null);
                                      }}
                                      className={`relative group aspect-[3/4] bg-surface-container overflow-hidden border transition-transform ${
                                        dragOverPhotoIdx === idx
                                          ? "border-primary ring-2 ring-primary scale-95"
                                          : selectedPhotoKey === photo._key
                                            ? "border-primary ring-1 ring-primary"
                                            : "border-outline-variant/30"
                                      }`}
                                    >
                                      <EditorialImage
                                        src={photo.imageUrl}
                                        alt={
                                          photo.caption ||
                                          `Fotografía ${idx + 1}`
                                        }
                                        fill
                                        sizes="160px"
                                        className="object-cover"
                                        style={{
                                          objectPosition: `${fx}% ${fy}%`,
                                        }}
                                      />

                                      {photo.isCover && (
                                        <div className="absolute top-1.5 left-1.5 z-10 bg-primary text-on-primary font-label-sm px-1.5 py-0.5 uppercase flex items-center gap-1">
                                          <span>★</span>
                                          <span>Portada</span>
                                        </div>
                                      )}

                                      {/* Persistent Discreet Caption & Focal Badges */}
                                      <div className="absolute bottom-1.5 right-1.5 z-10 flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setFocalModalTarget({
                                              type: "albumPhoto",
                                              photoKey: photo._key,
                                            });
                                          }}
                                          title="Fijar punto focal (rostro)"
                                          className="w-6 h-6 bg-black/75 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer"
                                        >
                                          <Crosshair className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedPhotoKey((prev) =>
                                              prev === photo._key
                                                ? null
                                                : photo._key
                                            );
                                          }}
                                          title="Escribir nota / epígrafe opcional (✎)"
                                          className={`w-6 h-6 flex items-center justify-center text-xs transition-colors cursor-pointer ${
                                            hasCaption ||
                                            selectedPhotoKey === photo._key
                                              ? "bg-primary text-on-primary"
                                              : "bg-black/75 hover:bg-black text-white"
                                          }`}
                                        >
                                          ✎
                                        </button>
                                      </div>

                                      {/* Hover Controls */}
                                      <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-1.5 z-20 pointer-events-none">
                                        <div className="flex items-center justify-between pointer-events-auto">
                                          <div className="flex items-center gap-0.5">
                                            <button
                                              type="button"
                                              disabled={idx === 0}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleMovePhoto(idx, idx - 1);
                                              }}
                                              title="Mover antes"
                                              className="w-5 h-5 bg-black/75 text-white flex items-center justify-center disabled:opacity-30 cursor-pointer"
                                            >
                                              <ArrowLeft className="w-3 h-3" />
                                            </button>
                                            <button
                                              type="button"
                                              disabled={
                                                idx ===
                                                editingAlbum.photos.length - 1
                                              }
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleMovePhoto(idx, idx + 1);
                                              }}
                                              title="Mover después"
                                              className="w-5 h-5 bg-black/75 text-white flex items-center justify-center disabled:opacity-30 cursor-pointer"
                                            >
                                              <ArrowRight className="w-3 h-3" />
                                            </button>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleDeletePhoto(photo._key);
                                            }}
                                            title="Eliminar foto"
                                            className="w-6 h-6 rounded-full bg-black/80 hover:bg-error text-white flex items-center justify-center cursor-pointer"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>

                                        <div className="flex items-center justify-between gap-1 pointer-events-auto">
                                          {!photo.isCover ? (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleMarkPhotoAsCover(
                                                  photo._key
                                                );
                                              }}
                                              className="bg-white text-[#0a0a0a] font-label-sm uppercase py-1 px-2 text-center hover:bg-neutral-200 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                            >
                                              <Star className="w-2.5 h-2.5" />
                                              <span>★ Portada</span>
                                            </button>
                                          ) : (
                                            <span className="text-[10px] uppercase tracking-wider text-white/90 bg-black/70 px-1.5 py-0.5">
                                              ★ Portada
                                            </span>
                                          )}

                                          <div className="flex items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setFocalModalTarget({
                                                  type: "albumPhoto",
                                                  photoKey: photo._key,
                                                });
                                              }}
                                              title="Ajustar punto focal"
                                              className="w-6 h-6 bg-black/80 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                                            >
                                              <Crosshair className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedPhotoKey((prev) =>
                                                  prev === photo._key
                                                    ? null
                                                    : photo._key
                                                );
                                              }}
                                              title="Editar nota opcional (✎)"
                                              className="w-6 h-6 bg-white text-[#0a0a0a] hover:bg-neutral-200 flex items-center justify-center text-xs font-semibold cursor-pointer"
                                            >
                                              ✎
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Selected Photo Optional Caption / Note Editor */}
                            {selectedPhoto && (
                              <div className="bg-surface-container-low p-3 border border-outline-variant/40 space-y-2.5 mt-2">
                                <div className="flex items-center justify-between">
                                  <span className="font-label-sm uppercase text-secondary">
                                    ✎ Nota / Epígrafe opcional de la foto
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedPhotoKey(null)}
                                    className="text-on-surface-variant hover:text-on-surface text-xs uppercase cursor-pointer"
                                  >
                                    Cerrar
                                  </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <div>
                                    <label className="block font-label-sm uppercase text-on-surface-variant mb-1">
                                      Epígrafe (se muestra al pie en Lightbox)
                                    </label>
                                    <input
                                      type="text"
                                      value={selectedPhoto.caption || ""}
                                      placeholder="Ej: Look 02 — Sastrería Marca X"
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setEditingAlbum((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                photos: prev.photos.map((p) =>
                                                  p._key === selectedPhoto._key
                                                    ? { ...p, caption: val }
                                                    : p
                                                ),
                                              }
                                            : prev
                                        );
                                      }}
                                      className="w-full bg-surface px-2.5 py-1.5 font-body-md text-on-surface border border-outline-variant/40 outline-none"
                                    />
                                  </div>
                                  <div>
                                    <label className="block font-label-sm uppercase text-on-surface-variant mb-1">
                                      Etiqueta técnica
                                    </label>
                                    <input
                                      type="text"
                                      value={selectedPhoto.tag}
                                      placeholder="Ej: Editorial · Hi-Res"
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setEditingAlbum((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                photos: prev.photos.map((p) =>
                                                  p._key === selectedPhoto._key
                                                    ? { ...p, tag: val }
                                                    : p
                                                ),
                                              }
                                            : prev
                                        );
                                      }}
                                      className="w-full bg-surface px-2.5 py-1.5 font-body-md text-on-surface border border-outline-variant/40 outline-none"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Sticky Bottom Panel Footer */}
                    <div className="sticky bottom-0 z-20 p-space-md bg-surface-container-lowest border-t border-outline-variant/30 flex items-center justify-end gap-space-sm shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingAlbum(null)}
                        className="bg-surface-container-low hover:bg-surface-container text-on-surface font-label-caps uppercase px-space-md py-3 tracking-widest transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={savingAlbum}
                        onClick={() => void handleSaveAlbum()}
                        className="bg-primary hover:bg-secondary text-on-primary hover:text-on-secondary font-label-caps uppercase px-space-md py-3 tracking-widest transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
                      >
                        {savingAlbum && (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        )}
                        <span>
                          {savingAlbum ? "Guardando..." : "Guardar Cambios"}
                        </span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-space-xl text-center flex flex-col items-center gap-space-sm">
                    <p className="font-body-md text-on-surface-variant">
                      Seleccioná un álbum de la izquierda para editar sus
                      fotografías y créditos, o creá uno nuevo.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingAlbum(createBlankAlbum(albums.length + 1))
                      }
                      className="bg-primary text-on-primary font-label-caps uppercase px-space-md py-3 cursor-pointer"
                    >
                      + Crear Nuevo Álbum
                    </button>
                  </div>
                )}
              </aside>
            </div>
          </div>
        ) : (
          /* ==================================================================
             TAB 2: MI PERFIL Y MEDIDAS (Editorial Profile Singleton Editor)
             ================================================================== */
          <form
            onSubmit={handleSaveProfile}
            className="w-full px-margin-mobile md:px-margin py-space-lg space-y-space-lg"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md pb-space-sm border-b border-outline-variant/25">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <span className="font-label-caps uppercase tracking-widest text-secondary">
                    ATELIER CMS / SINGLETON
                  </span>
                  <span className="text-xs text-outline-variant">/</span>
                  <span className="font-label-caps uppercase tracking-widest text-on-surface">
                    PERFIL &amp; MEDIDAS
                  </span>
                </div>
                <h1 className="font-headline-lg text-on-surface tracking-tight">
                  Mi Perfil y Medidas
                </h1>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="bg-primary hover:bg-secondary text-on-primary hover:text-on-secondary font-label-caps uppercase px-space-md py-3.5 tracking-widest transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {savingProfile
                    ? "Guardando Perfil..."
                    : "Guardar Perfil y Medidas"}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
              {/* Left 5 Cols: Hero & Polaroid Photos + Booking Status */}
              <div className="lg:col-span-5 space-y-space-md">
                {/* Hero & Polaroid Cards */}
                <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-space-md">
                  <span className="font-label-caps uppercase tracking-widest text-secondary block">
                    Fotografías Principales
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
                    {/* Hero Photo */}
                    <div className="space-y-2">
                      <span className="font-label-sm uppercase text-on-surface-variant block">
                        Foto Hero (Portada Split 50/50)
                      </span>
                      <div className="relative aspect-[3/4] bg-surface-container overflow-hidden border border-outline-variant/30">
                        {profile.heroImageUrl && (
                          <EditorialImage
                            src={profile.heroImageUrl}
                            alt="Hero Preview"
                            fill
                            sizes="240px"
                            className="object-cover"
                            style={{
                              objectPosition: `${profile.heroFocalX ?? 50}% ${profile.heroFocalY ?? 50}%`,
                            }}
                          />
                        )}
                        {profile.heroImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setFocalModalTarget({ type: "profileHero" })
                            }
                            title="Ajustar punto focal de Foto Hero"
                            className="absolute bottom-2 right-2 z-10 bg-black/75 hover:bg-black text-white px-2 py-1 font-label-sm uppercase inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Crosshair className="w-3 h-3" />
                            <span>Punto Focal</span>
                          </button>
                        )}
                      </div>
                      <input
                        ref={heroFileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadProfileAsset("hero", f);
                          e.target.value = "";
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => heroFileInputRef.current?.click()}
                        className="w-full py-2 px-3 bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 font-label-caps uppercase text-on-surface cursor-pointer"
                      >
                        Cambiar Foto Hero
                      </button>
                    </div>

                    {/* Polaroid Photo */}
                    <div className="space-y-2">
                      <span className="font-label-sm uppercase text-on-surface-variant block">
                        Foto Polaroid (/medidas)
                      </span>
                      <div className="relative aspect-[3/4] bg-surface-container overflow-hidden border border-outline-variant/30">
                        {profile.polaroidImageUrl && (
                          <EditorialImage
                            src={profile.polaroidImageUrl}
                            alt="Polaroid Preview"
                            fill
                            sizes="240px"
                            className="object-cover"
                            style={{
                              objectPosition: `${profile.polaroidFocalX ?? 50}% ${profile.polaroidFocalY ?? 30}%`,
                            }}
                          />
                        )}
                        {profile.polaroidImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setFocalModalTarget({ type: "profilePolaroid" })
                            }
                            title="Ajustar punto focal de Polaroid"
                            className="absolute bottom-2 right-2 z-10 bg-black/75 hover:bg-black text-white px-2 py-1 font-label-sm uppercase inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Crosshair className="w-3 h-3" />
                            <span>Punto Focal</span>
                          </button>
                        )}
                      </div>
                      <input
                        ref={polaroidFileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadProfileAsset("polaroid", f);
                          e.target.value = "";
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => polaroidFileInputRef.current?.click()}
                        className="w-full py-2 px-3 bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 font-label-caps uppercase text-on-surface cursor-pointer"
                      >
                        Cambiar Polaroid
                      </button>
                    </div>
                  </div>
                </div>

                {/* Booking Availability Box */}
                <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label-caps uppercase tracking-widest text-secondary">
                      Estado de Disponibilidad
                    </span>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={profile.availableForBooking}
                      onClick={() =>
                        setProfile({
                          ...profile,
                          availableForBooking: !profile.availableForBooking,
                        })
                      }
                      className="inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span className="font-label-sm uppercase text-on-surface">
                        {profile.availableForBooking ? "Activa" : "En Pausa"}
                      </span>
                      <span
                        className={`w-9 h-4.5 rounded-full relative transition-colors ${
                          profile.availableForBooking
                            ? "bg-primary"
                            : "bg-surface-container-highest"
                        }`}
                      >
                        <span
                          className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                            profile.availableForBooking
                              ? "translate-x-4"
                              : "translate-x-0"
                          }`}
                        />
                      </span>
                    </button>
                  </div>

                  <div>
                    <label className="block font-label-sm uppercase text-secondary mb-1">
                      Estado de Booking (Hero &amp; Barra Ticker)
                    </label>
                    <input
                      type="text"
                      value={profile.bookingStatusText}
                      placeholder="Ej. DISPONIBLE PARA CAMPAÑAS & PASARELA SS27"
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          bookingStatusText: e.target.value,
                        })
                      }
                      className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                    />
                    <p className="text-xs text-neutral-400 mt-1">
                      Aparece junto al punto indicador verde en el bloque izquierdo del Hero y en la barra inferior de estado.
                    </p>
                  </div>

                  <div>
                    <label className="block font-label-sm uppercase text-secondary mb-1">
                      Ciudades / Ubicación (Hero &amp; /medidas)
                    </label>
                    <input
                      type="text"
                      value={profile.bookingLocation}
                      placeholder="Ej. BUENOS AIRES · PARÍS · MILÁN"
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          bookingLocation: e.target.value,
                        })
                      }
                      className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                    />
                    <p className="text-xs text-neutral-400 mt-1">
                      Se muestra debajo de tus especialidades en el Hero principal y como etiqueta superior en /medidas.
                    </p>
                  </div>
                </div>

                {/* Animated Sanity Asset Storage Progress Card */}
                <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-secondary" strokeWidth={1.6} />
                      <span className="font-label-caps uppercase tracking-widest text-secondary">
                        Espacio en Sanity Assets
                      </span>
                    </div>
                    {storageStats && (
                      <span className="font-label-sm uppercase text-on-surface">
                        {storageStats.percentage}% usado
                      </span>
                    )}
                  </div>

                  {(() => {
                    const pct = storageStats?.percentage ?? 0;
                    const usedMb = storageStats?.usedMB ?? 0;
                    const usedGb = storageStats?.usedGB ?? 0;
                    const limitGb = storageStats?.limitGB ?? 10;
                    const availGb = Math.max(0, Number((limitGb - usedGb).toFixed(2)));
                    const barColorClass =
                      pct > 90
                        ? "bg-red-500"
                        : pct >= 70
                          ? "bg-amber-500"
                          : "bg-emerald-500";

                    return (
                      <>
                        <div className="w-full h-2.5 bg-surface-container-high overflow-hidden rounded-full">
                          <div
                            style={{
                              width: `${Math.max(pct > 0 ? 2 : 0, Math.min(100, pct))}%`,
                            }}
                            className={`h-full ${barColorClass} transition-all duration-1000 ease-out`}
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
                          <span>
                            <strong className="text-on-surface">
                              {usedMb < 1024 ? `${usedMb} MB` : `${usedGb} GB`}
                            </strong>{" "}
                            usados de {limitGb} GB ({availGb} GB libres)
                          </span>
                          <span>
                            {loadingStorage
                              ? "Calculando..."
                              : `${storageStats?.photosCount ?? 0} fotos · ${storageStats?.videosCount ?? 0} videos`}
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </div>

                {/* Comp Card / Sed Card PDF Customizer (4 Photos + Live Preview) */}
                <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-label-caps uppercase tracking-widest text-secondary block">
                        Comp Card / Sed Card PDF (4 Fotos)
                      </span>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        Elegí las 4 fotografías que aparecerán en tu Comp Card descargable junto a tus medidas y código QR.
                      </p>
                    </div>
                    <Link
                      href="/medidas?print=1"
                      target="_blank"
                      className="font-label-sm uppercase text-on-surface hover:text-secondary underline underline-offset-4 shrink-0"
                    >
                      Probar PDF ↗
                    </Link>
                  </div>

                  {/* Live 4-Photo Composite Layout Preview */}
                  <div className="grid grid-cols-12 gap-2 bg-surface-container-low p-2.5 border border-outline-variant/30">
                    {/* Slot 0: Main Left Portrait */}
                    <div className="col-span-6 flex flex-col gap-1">
                      <span className="font-label-sm uppercase text-on-surface-variant">
                        Foto 1 · Principal
                      </span>
                      <div
                        onClick={() =>
                          setCompCardSlotPicker((prev) =>
                            prev === 0 ? null : 0
                          )
                        }
                        className={`relative aspect-[3/4] bg-surface-container overflow-hidden border cursor-pointer group ${
                          compCardSlotPicker === 0
                            ? "border-primary ring-2 ring-primary"
                            : "border-outline-variant/40"
                        }`}
                      >
                        {resolvedCompCardSlots[0] && (
                          <EditorialImage
                            src={resolvedCompCardSlots[0]}
                            alt="Comp Card Slot 1"
                            fill
                            sizes="180px"
                            className="object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="bg-white text-black font-label-sm uppercase px-2 py-1">
                            Cambiar Foto 1
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Slots 1, 2, 3: Right Grid */}
                    <div className="col-span-6 flex flex-col justify-between gap-1.5">
                      <span className="font-label-sm uppercase text-on-surface-variant">
                        Fotos 2, 3 y 4 · Secundarias
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 flex-1">
                        {[1, 2, 3].map((slotIdx) => (
                          <div
                            key={`cc-slot-${slotIdx}`}
                            onClick={() =>
                              setCompCardSlotPicker((prev) =>
                                prev === slotIdx ? null : slotIdx
                              )
                            }
                            className={`relative ${
                              slotIdx === 1 ? "col-span-2 aspect-[16/10]" : "aspect-[3/4]"
                            } bg-surface-container overflow-hidden border cursor-pointer group ${
                              compCardSlotPicker === slotIdx
                                ? "border-primary ring-2 ring-primary"
                                : "border-outline-variant/40"
                            }`}
                          >
                            {resolvedCompCardSlots[slotIdx] && (
                              <EditorialImage
                                src={resolvedCompCardSlots[slotIdx]}
                                alt={`Comp Card Slot ${slotIdx + 1}`}
                                fill
                                sizes="140px"
                                className="object-cover"
                              />
                            )}
                            <span className="absolute top-1 left-1 bg-black/70 text-white text-[10px] font-label-sm px-1.5 py-0.5 uppercase">
                              #{slotIdx + 1}
                            </span>
                            <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <span className="bg-white text-black font-label-sm uppercase px-2 py-0.5 text-[10px]">
                                Elegir #{slotIdx + 1}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Slot Photo Picker Drawer */}
                  {compCardSlotPicker !== null && (
                    <div className="bg-surface-container p-3 border border-outline-variant/40 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-label-sm uppercase text-on-surface">
                          Seleccionar imagen para Foto #{compCardSlotPicker + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCompCardSlotPicker(null)}
                          className="text-on-surface-variant hover:text-on-surface text-xs uppercase cursor-pointer"
                        >
                          Cerrar
                        </button>
                      </div>

                      <input
                        ref={compCardFileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f && compCardSlotPicker !== null) {
                            void handleUploadCompCardSlotPhoto(
                              compCardSlotPicker,
                              f
                            );
                          }
                          e.target.value = "";
                        }}
                      />

                      <button
                        type="button"
                        onClick={() => compCardFileInputRef.current?.click()}
                        className="w-full py-2 px-3 bg-primary text-on-primary font-label-sm uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <CloudUpload className="w-3.5 h-3.5" />
                        <span>Subir nueva foto para Slot #{compCardSlotPicker + 1}</span>
                      </button>

                      {allLibraryPhotos.length > 0 && (
                        <div>
                          <span className="block text-[11px] uppercase text-on-surface-variant mb-1.5">
                            O elegí una foto ya cargada en tus álbumes:
                          </span>
                          <div className="grid grid-cols-4 gap-1.5 max-h-44 overflow-y-auto p-1">
                            {allLibraryPhotos.map((item, i) => {
                              const isCurrent =
                                resolvedCompCardSlots[compCardSlotPicker] ===
                                item.url;
                              return (
                                <button
                                  key={`lib-${i}`}
                                  type="button"
                                  onClick={() =>
                                    handleSelectCompCardSlotPhoto(
                                      compCardSlotPicker,
                                      item.url
                                    )
                                  }
                                  title={item.label}
                                  className={`relative aspect-[3/4] overflow-hidden border cursor-pointer ${
                                    isCurrent
                                      ? "border-primary ring-2 ring-primary"
                                      : "border-outline-variant/30 hover:border-on-surface"
                                  }`}
                                >
                                  <EditorialImage
                                    src={item.url}
                                    alt={item.label}
                                    fill
                                    sizes="80px"
                                    className="object-cover"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right 7 Cols: Identity, Measurements, Agencies, Quote, Contact */}
              <div className="lg:col-span-7 space-y-space-md">
                {/* Identity & Bio */}
                <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                  <span className="font-label-caps uppercase tracking-widest text-secondary block">
                    Identidad &amp; Biografía
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1">
                        Nombre Artístico
                      </label>
                      <input
                        type="text"
                        value={profile.name}
                        placeholder="Ej. GENA MONTENEGRO"
                        onChange={(e) =>
                          setProfile({ ...profile, name: e.target.value })
                        }
                        className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                      />
                      <p className="text-xs text-neutral-400 mt-1">
                        Título principal gigante de la portada (Hero), encabezado de la web y Comp Card PDF.
                      </p>
                    </div>
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1">
                        Etiqueta Superior Hero (Tagline)
                      </label>
                      <input
                        type="text"
                        value={profile.tagline}
                        placeholder="Ej. PORTFOLIO & ARCHIVO OFICIAL"
                        onChange={(e) =>
                          setProfile({ ...profile, tagline: e.target.value })
                        }
                        className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                      />
                      <p className="text-xs text-neutral-400 mt-1">
                        Aparece arriba de tu nombre principal en la portada (Hero) en letras mayúsculas espaciadas.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block font-label-sm uppercase text-secondary mb-1">
                      Subtítulo / Especialidades (separadas por coma)
                    </label>
                    <input
                      type="text"
                      value={specialtiesText}
                      onChange={(e) => setSpecialtiesText(e.target.value)}
                      placeholder="Ej. EDITORIAL, PASARELA, CAMPAÑAS, DIRECT"
                      className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                    />
                    <p className="text-xs text-neutral-400 mt-1">
                      Se muestra inmediatamente debajo de tu nombre en el Hero, separadas por puntos (·).
                    </p>
                  </div>

                  <div>
                    <label className="block font-label-sm uppercase text-secondary mb-1">
                      Biografía Editorial
                    </label>
                    <textarea
                      rows={4}
                      value={profile.bio}
                      placeholder="Ej. Modelo editorial y de pasarela con experiencia en campañas de moda, lookbooks de autor y producciones internacionales..."
                      onChange={(e) =>
                        setProfile({ ...profile, bio: e.target.value })
                      }
                      className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none resize-none"
                    />
                  </div>
                </div>

                {/* Measurements Grid */}
                <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                  <span className="font-label-caps uppercase tracking-widest text-secondary block">
                    Tabla de Medidas
                  </span>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(
                      [
                        { key: "height", label: "Altura", placeholder: "Ej. 1.78 m" },
                        { key: "bust", label: "Busto", placeholder: "Ej. 82 cm" },
                        { key: "waist", label: "Cintura", placeholder: "Ej. 60 cm" },
                        { key: "hips", label: "Cadera", placeholder: "Ej. 89 cm" },
                        { key: "shoes", label: "Calzado", placeholder: "Ej. 39 EU" },
                        { key: "eyes", label: "Ojos", placeholder: "Ej. Marrones" },
                        { key: "hair", label: "Pelo", placeholder: "Ej. Castaño Oscuro" },
                      ] as const
                    ).map((field) => (
                      <div key={field.key}>
                        <label className="block font-label-sm uppercase text-secondary mb-1">
                          {field.label}
                        </label>
                        <input
                          type="text"
                          value={profile.measurements[field.key]}
                          placeholder={field.placeholder}
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              measurements: {
                                ...profile.measurements,
                                [field.key]: e.target.value,
                              },
                            })
                          }
                          className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Agencies List */}
                <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label-caps uppercase tracking-widest text-secondary">
                      Agencias de Representación
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextAgencies: AgencyItem[] = [
                          ...profile.agencies,
                          {
                            _key: `ag-${Date.now()}`,
                            city: "",
                            agencyName: "",
                          },
                        ];
                        setProfile({ ...profile, agencies: nextAgencies });
                      }}
                      className="font-label-caps uppercase text-on-surface hover:text-secondary inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar Agencia</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {profile.agencies.map((ag, idx) => (
                      <div
                        key={ag._key || `ag-row-${idx}`}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={ag.city}
                          onChange={(e) => {
                            const copy = [...profile.agencies];
                            copy[idx] = { ...copy[idx], city: e.target.value };
                            setProfile({ ...profile, agencies: copy });
                          }}
                          placeholder="Ciudad (Ej: PARÍS)"
                          className="w-1/2 bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                        />
                        <input
                          type="text"
                          value={ag.agencyName}
                          onChange={(e) => {
                            const copy = [...profile.agencies];
                            copy[idx] = {
                              ...copy[idx],
                              agencyName: e.target.value,
                            };
                            setProfile({ ...profile, agencies: copy });
                          }}
                          placeholder="Agencia (Ej: ELITE)"
                          className="w-1/2 bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setProfile({
                              ...profile,
                              agencies: profile.agencies.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="text-on-surface-variant hover:text-error p-2 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quote & Contact */}
                <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                  <span className="font-label-caps uppercase tracking-widest text-secondary block">
                    Cita Editorial &amp; Contacto Directo
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1">
                        Cita Destacada (Home)
                      </label>
                      <input
                        type="text"
                        value={profile.quote.text}
                        placeholder="Ej. «Presencia magnética y versatilidad frente a cámara.»"
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            quote: { ...profile.quote, text: e.target.value },
                          })
                        }
                        className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1">
                        Fuente de la Cita
                      </label>
                      <input
                        type="text"
                        value={profile.quote.source}
                        placeholder="Ej. VOGUE / CASTING DIRECTOR"
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            quote: { ...profile.quote, source: e.target.value },
                          })
                        }
                        className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1">
                        Email de Booking
                      </label>
                      <input
                        type="email"
                        value={profile.contact.email}
                        placeholder="Ej. booking@dominio.com"
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            contact: {
                              ...profile.contact,
                              email: e.target.value,
                            },
                          })
                        }
                        className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1">
                        WhatsApp (con código de país)
                      </label>
                      <input
                        type="text"
                        value={profile.contact.whatsapp}
                        placeholder="Ej. 5491123456789"
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            contact: {
                              ...profile.contact,
                              whatsapp: e.target.value,
                            },
                          })
                        }
                        className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1">
                        Instagram (URL o @usuario)
                      </label>
                      <input
                        type="text"
                        value={profile.contact.instagram}
                        placeholder="Ej. @usuario_oficial"
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            contact: {
                              ...profile.contact,
                              instagram: e.target.value,
                            },
                          })
                        }
                        className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}
      </main>

      {/* Interactive Focal Point Selector Modal */}
      {focalModalTarget && (() => {
        let imageUrl = "";
        let currentX = 50;
        let currentY = 50;
        let titleLabel = "Punto Focal";

        if (focalModalTarget.type === "albumPhoto" && editingAlbum) {
          const targetPhoto = editingAlbum.photos.find(
            (p) => p._key === focalModalTarget.photoKey
          );
          if (targetPhoto) {
            imageUrl = targetPhoto.imageUrl;
            currentX = targetPhoto.focalX ?? 50;
            currentY = targetPhoto.focalY ?? 50;
            titleLabel = targetPhoto.caption || "Fotografía del Álbum";
          }
        } else if (focalModalTarget.type === "profileHero") {
          imageUrl = profile.heroImageUrl;
          currentX = profile.heroFocalX ?? 50;
          currentY = profile.heroFocalY ?? 50;
          titleLabel = "Foto Hero Principal";
        } else if (focalModalTarget.type === "profilePolaroid") {
          imageUrl = profile.polaroidImageUrl;
          currentX = profile.polaroidFocalX ?? 50;
          currentY = profile.polaroidFocalY ?? 30;
          titleLabel = "Foto Polaroid (/medidas)";
        }

        if (!imageUrl) return null;

        const updateFocalCoordinates = (nextX: number, nextY: number) => {
          const clampedX = Math.max(0, Math.min(100, Math.round(nextX)));
          const clampedY = Math.max(0, Math.min(100, Math.round(nextY)));

          if (focalModalTarget.type === "albumPhoto") {
            setEditingAlbum((prev) =>
              prev
                ? {
                    ...prev,
                    photos: prev.photos.map((p) =>
                      p._key === focalModalTarget.photoKey
                        ? { ...p, focalX: clampedX, focalY: clampedY }
                        : p
                    ),
                  }
                : prev
            );
          } else if (focalModalTarget.type === "profileHero") {
            setProfile((prev) => ({
              ...prev,
              heroFocalX: clampedX,
              heroFocalY: clampedY,
            }));
          } else if (focalModalTarget.type === "profilePolaroid") {
            setProfile((prev) => ({
              ...prev,
              polaroidFocalX: clampedX,
              polaroidFocalY: clampedY,
            }));
          }
        };

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Selector de Punto Focal"
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setFocalModalTarget(null)}
          >
            <div
              className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant/50 p-space-md space-y-space-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-label-caps uppercase text-secondary tracking-widest block">
                    Selector de Punto Focal (Hotspot)
                  </span>
                  <h3 className="font-headline-md text-on-surface truncate">
                    {titleLabel}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Hacé clic sobre el rostro o centro de interés para evitar que se recorte en tarjetas y grillas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFocalModalTarget(null)}
                  className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                {/* Interactive Clickable Full Image */}
                <div className="sm:col-span-8 flex flex-col items-center justify-center bg-surface-container p-2 border border-outline-variant/30">
                  <div
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = ((e.clientX - rect.left) / rect.width) * 100;
                      const y = ((e.clientY - rect.top) / rect.height) * 100;
                      updateFocalCoordinates(x, y);
                    }}
                    className="relative inline-block cursor-crosshair select-none overflow-hidden max-h-[52vh]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt={titleLabel}
                      className="max-h-[52vh] w-auto h-auto block select-none pointer-events-none"
                    />
                    {/* Target Reticle */}
                    <div
                      style={{
                        left: `${currentX}%`,
                        top: `${currentY}%`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 border-white bg-black/40 shadow-lg pointer-events-none flex items-center justify-center"
                    >
                      <span className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  </div>
                </div>

                {/* Live Cropped Card Preview */}
                <div className="sm:col-span-4 flex flex-col gap-2">
                  <span className="font-label-sm uppercase text-on-surface-variant">
                    Vista previa (Recorte 3:4)
                  </span>
                  <div className="relative w-full aspect-[3/4] bg-surface-container overflow-hidden border border-outline-variant/40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt="Vista previa recorte"
                      style={{
                        objectPosition: `${currentX}% ${currentY}%`,
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="font-label-sm uppercase text-secondary text-center">
                    X: {currentX}% · Y: {currentY}%
                  </span>
                  <button
                    type="button"
                    onClick={() => updateFocalCoordinates(50, 50)}
                    className="w-full py-1.5 px-2 bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface font-label-sm uppercase border border-outline-variant/30 cursor-pointer"
                  >
                    Centrar (50% / 50%)
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/25">
                <button
                  type="button"
                  onClick={() => setFocalModalTarget(null)}
                  className="px-space-md py-2.5 bg-primary text-on-primary font-label-caps uppercase tracking-widest cursor-pointer"
                >
                  Listo
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Delete Confirmation Modal */}
      {albumToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !deletingAlbum && setAlbumToDelete(null)}
        >
          <div
            className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/50 p-space-md space-y-space-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <span className="font-label-caps uppercase text-error tracking-widest block mb-1">
                CONFIRMAR ELIMINACIÓN
              </span>
              <h3 className="font-headline-md text-on-surface">
                ¿Eliminar “{albumToDelete.title}”?
              </h3>
              <p className="font-body-md text-on-surface-variant mt-2">
                Esta acción eliminará el álbum del catálogo publicado en Sanity
                CMS. No se puede deshacer.
              </p>
            </div>

            <div className="flex items-center justify-end gap-space-sm">
              <button
                type="button"
                disabled={deletingAlbum}
                onClick={() => setAlbumToDelete(null)}
                className="px-space-md py-2.5 bg-surface-container-low text-on-surface font-label-caps uppercase cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deletingAlbum}
                onClick={() => void handleConfirmDeleteAlbum()}
                className="px-space-md py-2.5 bg-error text-on-error font-label-caps uppercase cursor-pointer inline-flex items-center gap-2"
              >
                {deletingAlbum && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{deletingAlbum ? "Eliminando..." : "Eliminar"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-space-md py-3.5 shadow-xl flex items-center gap-2.5 ${
            toast.isError
              ? "bg-error text-on-error"
              : "bg-primary text-on-primary"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.8} />
          <span className="font-label-caps uppercase tracking-wider">
            {toast.message}
          </span>
        </div>
      )}

      {/* CMS Footer */}
      <footer className="w-full bg-surface-container-low border-t border-outline-variant/25 mt-space-xl py-space-md">
        <div className="w-full px-margin-mobile md:px-margin flex flex-col sm:flex-row items-center justify-between gap-2 text-on-surface-variant font-label-sm uppercase tracking-wider">
          <div>
            © {new Date().getFullYear()}{" "}
            {(profile.name.trim() || siteConfig.brandName).toUpperCase()}.{" "}
            {siteConfig.footerCopyrightSuffix}
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
            <span>{siteConfig.cmsVersionLabel}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
