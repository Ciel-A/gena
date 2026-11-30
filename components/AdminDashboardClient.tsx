"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CloudUpload,
  Crosshair,
  Database,
  Download,
  Edit3,
  ExternalLink,
  FileJson,
  Film,
  GripVertical,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  MapPin,
  Plus,
  Search,
  Shield,
  Star,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { EditorialImage } from "./EditorialImage";
import { AdminAnalyticsBar } from "./AdminAnalyticsBar";
import { AdminAppearanceTab } from "./AdminAppearanceTab";
import { AdminGuideModal } from "./AdminGuideModal";
import { AvailabilityCalendar } from "./AvailabilityCalendar";
import { AvailabilityRadarPill } from "./AvailabilityRadarPill";
import { FieldHint } from "./FieldHint";
import { ThemeToggle } from "./ThemeToggle";
import { formatCategoryLabel, siteConfig } from "@/lib/siteConfig";
import {
  isVideoMediaItem,
  MAX_SHORT_VIDEO_BYTES,
  parseVideoSource,
} from "@/lib/videoUtils";
import { DEFAULT_APPEARANCE, type SiteAppearance } from "@/lib/themePresets";
import type {
  AgencyItem,
  AlbumCategory,
  AlbumData,
  AlbumPhoto,
  AlbumVisibility,
  AvailabilityStatus,
  CustomBioLink,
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

const MAX_RAW_IMAGE_BYTES = 25 * 1024 * 1024; // Accept raw originals up to 25MB
const MAX_UPLOAD_PAYLOAD_BYTES = 4 * 1024 * 1024; // Serverless safe payload limit after compression
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function isSupportedImageFile(file: File): boolean {
  if (ALLOWED_IMAGE_MIME_TYPES.has(file.type)) return true;
  return /\.(jpe?g|png|webp)$/i.test(file.name);
}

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
    while (blob && blob.size > MAX_BYTES && quality > 0.35) {
      quality = Number((quality - 0.1).toFixed(2));
      blob = await encodeBlob(mimeType, quality);
    }

    // Extra dimension step-down safety for ultra-dense 25MB images
    if (blob && blob.size > MAX_BYTES) {
      canvas.width = Math.round(width * 0.78);
      canvas.height = Math.round(height * 0.78);
      const retryCtx = canvas.getContext("2d");
      if (retryCtx) {
        retryCtx.drawImage(img, 0, 0, canvas.width, canvas.height);
        blob = await encodeBlob(mimeType, 0.78);
      }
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
  initialAppearance?: SiteAppearance;
  userEmail: string;
  isDeveloper?: boolean;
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
    allowDownload: false,
    accessPassword: "",
    hasPassword: false,
    protectImages: false,
    watermarkText: "",
    coverImageUrl: "",
    photos: [],
  };
}

export function AdminDashboardClient({
  initialAlbums,
  initialProfile,
  initialAppearance = DEFAULT_APPEARANCE,
  userEmail,
  isDeveloper = false,
  sanityWriteReady,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "albums" | "profile" | "appearance"
  >("albums");
  const [appearance, setAppearance] =
    useState<SiteAppearance>(initialAppearance);
  const [togglingAppearanceLock, setTogglingAppearanceLock] = useState(false);

  const canSeeAppearanceTab =
    isDeveloper || !appearance.lockAppearanceForClients;
  const effectiveTab =
    activeTab === "appearance" && !canSeeAppearanceTab ? "albums" : activeTab;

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
  const [externalVideoUrlDraft, setExternalVideoUrlDraft] = useState("");

  // Storage usage & Comp Card Picker state
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [loadingStorage, setLoadingStorage] = useState(true);
  const [compCardSlotPicker, setCompCardSlotPicker] = useState<number | null>(
    null
  );

  // Delete confirmation modal state
  const [albumToDelete, setAlbumToDelete] = useState<AlbumData | null>(null);
  const [deletingAlbum, setDeletingAlbum] = useState(false);

  // Developer-only full portfolio reset modal state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmInput, setResetConfirmInput] = useState("");
  const [resettingPortfolio, setResettingPortfolio] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  // Link-in-Bio (/links) & 1-Click JSON Backup state
  const [copiedBioLink, setCopiedBioLink] = useState(false);
  const [exportingBackup, setExportingBackup] = useState(false);
  const [importingBackup, setImportingBackup] = useState(false);
  const [pendingBackupImport, setPendingBackupImport] = useState<{
    fileName: string;
    exportedAt?: string;
    albumsCount: number;
    payload: Record<string, unknown>;
  } | null>(null);

  // Profile state
  const [profile, setProfile] = useState<ProfileData>(initialProfile);
  const [specialtiesText, setSpecialtiesText] = useState(
    initialProfile.specialties.join(", ")
  );
  const [profileSubTab, setProfileSubTab] = useState<
    "esenciales" | "book" | "agenda" | "sistema"
  >("esenciales");
  const [mobileHeroPreviewOpen, setMobileHeroPreviewOpen] = useState(true);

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
  const walkVideoInputRef = useRef<HTMLInputElement | null>(null);
  const compCardFileInputRef = useRef<HTMLInputElement | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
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
        if (!isVideoMediaItem(p)) {
          addPhoto(
            p.imageUrl,
            `${alb.title} · #${String(idx + 1).padStart(2, "0")}`
          );
        }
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

  // Upload helper to /api/admin/upload (accepts up to 25MB raw, compresses < 3MB before validating payload)
  const uploadSingleFile = async (file: File, progressPrefix?: string) => {
    if (!isSupportedImageFile(file)) {
      throw new Error(
        "Formato de imagen no soportado. Usá archivos JPG, PNG o WEBP."
      );
    }
    if (file.size > MAX_RAW_IMAGE_BYTES) {
      throw new Error(
        "La imagen original supera los 25MB permitidos. Elegí un JPG, PNG o WEBP de hasta 25MB."
      );
    }
    if (progressPrefix) {
      setUploadingStatus(`${progressPrefix} (Optimizando foto en alta calidad...)`);
    }
    const compressedFile = await compressImageBeforeUpload(file);
    if (compressedFile.size > MAX_UPLOAD_PAYLOAD_BYTES) {
      throw new Error(
        "La imagen optimizada supera el límite de envío (4MB). Probá con una resolución menor."
      );
    }
    if (progressPrefix) {
      const sizeKb = Math.round(compressedFile.size / 1024);
      setUploadingStatus(`${progressPrefix} (Subiendo ${sizeKb} KB...)`);
    }
    const formData = new FormData();
    formData.append("file", compressedFile);
    const res = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });
    let data: { assetId?: string; url?: string; error?: string } = {};
    try {
      data = (await res.json()) as {
        assetId?: string;
        url?: string;
        error?: string;
      };
    } catch {
      throw new Error("El archivo excede el tamaño permitido por el servidor.");
    }
    if (!res.ok || !data.assetId || !data.url) {
      throw new Error(data.error || "Error al subir imagen.");
    }
    return { assetId: data.assetId, url: data.url };
  };

  // Upload short video clip (.mp4 / .webm, strictly <= 4MB for Vercel Serverless)
  const uploadShortVideoClip = async (file: File, progressPrefix?: string) => {
    if (file.type !== "video/mp4" && file.type !== "video/webm") {
      throw new Error("Formato de video no soportado. Usá archivos .MP4 o .WebM.");
    }
    if (file.size > MAX_SHORT_VIDEO_BYTES) {
      throw new Error(
        "El clip supera los 4MB permitidos para subida directa. Usá un link externo de Vimeo, YouTube o MP4."
      );
    }
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    if (progressPrefix) {
      setUploadingStatus(`${progressPrefix} (Subiendo clip ${sizeMb} MB...)`);
    }
    const formData = new FormData();
    formData.append("file", file);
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
      throw new Error(data.error || "Error al subir el clip de video.");
    }
    return { assetId: data.assetId, url: data.url };
  };

  // Multiple album photos & short video clips upload
  const handleUploadAlbumPhotos = async (files: FileList | File[]) => {
    if (!editingAlbum) return;
    const list = Array.from(files);
    if (list.length === 0) return;

    try {
      const uploadedItems: AlbumPhoto[] = [];
      const hadExistingCover = editingAlbum.photos.some((p) => p.isCover);
      for (let i = 0; i < list.length; i++) {
        const currentFile = list[i];
        const isVideo = currentFile.type.startsWith("video/");
        const prefix = `${isVideo ? "Clip" : "Foto"} ${i + 1} de ${list.length}`;

        if (isVideo) {
          const { assetId, url } = await uploadShortVideoClip(currentFile, prefix);
          uploadedItems.push({
            _key: `video-${Date.now()}-${i}`,
            mediaType: "video",
            imageUrl: "",
            videoUrl: url,
            videoAsset: {
              _type: "file",
              asset: {
                _ref: assetId,
                _id: assetId,
                url,
                mimeType: currentFile.type,
                size: currentFile.size,
              },
            },
            caption: "",
            tag: "Editorial · Motion",
            isCover:
              !hadExistingCover && editingAlbum.photos.length === 0 && i === 0,
            focalX: 50,
            focalY: 50,
          });
        } else {
          const { assetId, url } = await uploadSingleFile(currentFile, prefix);
          uploadedItems.push({
            _key: `photo-${Date.now()}-${i}`,
            mediaType: "photo",
            imageUrl: url,
            image: {
              _type: "image",
              asset: { _ref: assetId, _id: assetId, url },
            },
            caption: "",
            tag: "Editorial · Hi-Res",
            isCover:
              !hadExistingCover && editingAlbum.photos.length === 0 && i === 0,
            focalX: 50,
            focalY: 50,
          });
        }
      }

      setEditingAlbum((prev) => {
        if (!prev) return prev;
        const merged = [...prev.photos, ...uploadedItems];
        if (merged.length > 0 && !merged.some((p) => p.isCover)) {
          merged[0] = { ...merged[0], isCover: true };
        }
        const coverItem = merged.find((p) => p.isCover) || merged[0];
        const fallbackStatic =
          coverItem?.imageUrl ||
          merged.find((p) => Boolean(p.imageUrl))?.imageUrl ||
          prev.coverImageUrl ||
          "";
        const parsedVid =
          coverItem && isVideoMediaItem(coverItem)
            ? parseVideoSource(coverItem.videoUrl)
            : null;
        return {
          ...prev,
          coverImageUrl: fallbackStatic,
          coverVideoUrl:
            parsedVid?.kind === "direct" ? parsedVid.url : undefined,
          coverImage: coverItem?.image || prev.coverImage,
          photos: merged,
        };
      });

      showToast(`${uploadedItems.length} archivo(s) cargados al álbum`);
      void fetchStorageStats();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error al subir archivos.",
        true
      );
    } finally {
      setUploadingStatus(null);
    }
  };

  // Add external video link (.mp4, Vimeo, or YouTube) to album
  const handleAddExternalVideoToAlbum = () => {
    if (!editingAlbum) return;
    const raw = externalVideoUrlDraft.trim();
    if (!raw) return;
    try {
      const u = new URL(raw);
      if (u.protocol !== "http:" && u.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
    } catch {
      showToast(
        "Ingresá una URL válida (https://...) de Vimeo, YouTube o .MP4.",
        true
      );
      return;
    }

    const parsed = parseVideoSource(raw);
    const defaultTag =
      parsed?.kind === "youtube"
        ? "YouTube · Reel"
        : parsed?.kind === "vimeo"
          ? "Vimeo · Reel"
          : "Editorial · Motion";

    const newItem: AlbumPhoto = {
      _key: `extvid-${Date.now()}`,
      mediaType: "video",
      imageUrl: parsed?.thumbnailUrl || "",
      videoUrl: raw,
      caption: "",
      tag: defaultTag,
      isCover:
        parsed?.kind === "direct" && editingAlbum.photos.length === 0,
      focalX: 50,
      focalY: 50,
    };

    setEditingAlbum((prev) => {
      if (!prev) return prev;
      const merged = [...prev.photos, newItem];
      const coverItem = merged.find((p) => p.isCover) || merged[0];
      const parsedCover =
        coverItem && isVideoMediaItem(coverItem)
          ? parseVideoSource(coverItem.videoUrl)
          : null;
      return {
        ...prev,
        coverImageUrl:
          coverItem?.imageUrl ||
          merged.find((p) => Boolean(p.imageUrl))?.imageUrl ||
          prev.coverImageUrl ||
          "",
        coverVideoUrl:
          parsedCover?.kind === "direct" ? parsedCover.url : prev.coverVideoUrl,
        photos: merged,
      };
    });

    setExternalVideoUrlDraft("");
    showToast("Video externo agregado al álbum. Guardá para publicar.");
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
      showToast("Orden de álbumes actualizado");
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

  // Copy Link-in-Bio (/links) URL with visual confirmation
  const handleCopyBioLink = async () => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      const url = `${window.location.origin}/links`;
      await navigator.clipboard.writeText(url);
      setCopiedBioLink(true);
      showToast("Link-in-Bio copiado: /links");
      setTimeout(() => {
        setCopiedBioLink(false);
      }, 2400);
    }
  };

  // Export 1-Click JSON Backup
  const handleExportBackup = async () => {
    if (exportingBackup) return;
    setExportingBackup(true);
    try {
      const res = await fetch("/api/admin/backup", { cache: "no-store" });
      if (!res.ok) {
        let errMsg = "No se pudo exportar la copia de seguridad.";
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson.error) errMsg = errJson.error;
        } catch {
          // fallback message
        }
        throw new Error(errMsg);
      }
      const blob = await res.blob();
      const today = new Date().toISOString().slice(0, 10);
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `portfolio-backup-${today}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(downloadUrl);
      showToast(`Respaldo descargado: portfolio-backup-${today}.json`);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Error al exportar respaldo .JSON.",
        true
      );
    } finally {
      setExportingBackup(false);
    }
  };

  // Parse & stage JSON backup file for confirmation before restoring
  const handleSelectBackupFile = async (file?: File) => {
    if (!file) return;
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.albums)) {
        throw new Error(
          "El archivo seleccionado no es un respaldo válido (.JSON)."
        );
      }
      setPendingBackupImport({
        fileName: file.name,
        exportedAt:
          typeof parsed.exportedAt === "string" ? parsed.exportedAt : undefined,
        albumsCount: parsed.albums.length,
        payload: parsed,
      });
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "No se pudo leer el archivo .JSON seleccionado.",
        true
      );
    }
  };

  // Confirm & execute JSON Backup Restore
  const handleConfirmImportBackup = async () => {
    if (!pendingBackupImport || importingBackup) return;
    setImportingBackup(true);
    try {
      const res = await fetch("/api/admin/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pendingBackupImport.payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        restoredAlbums?: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(
          data.error || "No se pudo restaurar la copia de seguridad."
        );
      }
      setPendingBackupImport(null);
      showToast(
        `Respaldo restaurado (${data.restoredAlbums ?? 0} álbumes actualizados)`
      );
      setTimeout(() => {
        window.location.reload();
      }, 650);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Error al restaurar copia de seguridad.",
        true
      );
      setImportingBackup(false);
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

      const chosenCover =
        editingAlbum.photos.find((p) => p.isCover) || editingAlbum.photos[0];
      const parsedChosenVid =
        chosenCover && isVideoMediaItem(chosenCover)
          ? parseVideoSource(chosenCover.videoUrl)
          : null;
      const cleanPass = editingAlbum.accessPassword?.trim() || "";
      const savedAlbum: AlbumData = {
        ...editingAlbum,
        _id: data._id,
        slug: data.slug,
        _updatedAt: new Date().toISOString(),
        accessPassword: cleanPass || undefined,
        hasPassword: Boolean(cleanPass),
        coverImageUrl:
          chosenCover?.imageUrl ||
          editingAlbum.photos.find((p) => Boolean(p.imageUrl))?.imageUrl ||
          editingAlbum.coverImageUrl,
        coverVideoUrl:
          parsedChosenVid?.kind === "direct" ? parsedChosenVid.url : undefined,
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

  // Developer-only toggle: lock/unlock Appearance tab for non-developer clients
  const handleToggleAppearanceLock = async () => {
    if (!isDeveloper || togglingAppearanceLock) return;
    const nextLocked = !appearance.lockAppearanceForClients;
    const prevAppearance = appearance;
    const optimistic: SiteAppearance = {
      ...appearance,
      lockAppearanceForClients: nextLocked,
    };
    setAppearance(optimistic);
    setTogglingAppearanceLock(true);

    try {
      const res = await fetch("/api/admin/appearance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appearance: optimistic }),
      });
      const data = (await res.json()) as {
        appearance?: SiteAppearance;
        error?: string;
      };
      if (!res.ok || !data.appearance) {
        throw new Error(data.error || "No se pudo actualizar el candado.");
      }
      setAppearance(data.appearance);
      showToast(
        nextLocked
          ? "Pestaña Apariencia bloqueada y oculta para clientes"
          : "Pestaña Apariencia habilitada para clientes"
      );
      router.refresh();
    } catch (err) {
      setAppearance(prevAppearance);
      showToast(
        err instanceof Error ? err.message : "Error al cambiar candado.",
        true
      );
    } finally {
      setTogglingAppearanceLock(false);
    }
  };

  // Developer-only full portfolio reset (two-step Sanity wipe)
  const handleExecuteDeveloperReset = async () => {
    if (!isDeveloper || resetConfirmInput !== "BORRAR TODO") return;
    setResettingPortfolio(true);
    try {
      const res = await fetch("/api/admin/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmText: resetConfirmInput }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        deletedDocs?: number;
        deletedAssets?: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo resetear el portfolio.");
      }

      try {
        window.localStorage.removeItem("atelier-editorial-shortlist-v1");
      } catch {
        // ignore storage errors
      }

      setResetModalOpen(false);
      setResetConfirmInput("");
      showToast(
        `Portfolio vacío (${data.deletedDocs ?? 0} docs · ${data.deletedAssets ?? 0} archivos eliminados)`
      );
      setTimeout(() => {
        window.location.reload();
      }, 650);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Error al ejecutar el reseteo de desarrollador.",
        true
      );
      setResettingPortfolio(false);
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
      const parsedChosenVid =
        chosen && isVideoMediaItem(chosen)
          ? parseVideoSource(chosen.videoUrl)
          : null;
      const fallbackPoster =
        chosen?.imageUrl ||
        nextPhotos.find((p) => Boolean(p.imageUrl))?.imageUrl ||
        prev.coverImageUrl;
      return {
        ...prev,
        coverImageUrl: fallbackPoster,
        coverVideoUrl:
          parsedChosenVid?.kind === "direct" ? parsedChosenVid.url : undefined,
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
      const chosen = remaining.find((p) => p.isCover) || remaining[0];
      const parsedChosenVid =
        chosen && isVideoMediaItem(chosen)
          ? parseVideoSource(chosen.videoUrl)
          : null;
      const nextCover =
        chosen?.imageUrl ||
        remaining.find((p) => Boolean(p.imageUrl))?.imageUrl ||
        "";
      return {
        ...prev,
        coverImageUrl: nextCover,
        coverVideoUrl:
          parsedChosenVid?.kind === "direct" ? parsedChosenVid.url : undefined,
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

  // Upload short Walk Video clip (.mp4 / .webm <= 4MB) for /medidas
  const handleUploadWalkVideo = async (file?: File) => {
    if (!file) return;
    try {
      const { assetId, url } = await uploadShortVideoClip(file, "Walk Video");
      setProfile((prev) => ({
        ...prev,
        walkVideoUrl: url,
        walkVideoAsset: {
          _type: "file",
          asset: {
            _ref: assetId,
            _id: assetId,
            url,
            mimeType: file.type,
            size: file.size,
          },
        },
      }));
      showToast("Walk Video subido. Guardá el perfil para publicar.");
      void fetchStorageStats();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error al subir Walk Video.",
        true
      );
    } finally {
      setUploadingStatus(null);
    }
  };

  const handleRemoveWalkVideo = () => {
    setProfile((prev) => ({
      ...prev,
      walkVideoUrl: "",
      walkVideoAsset: undefined,
    }));
    showToast("Walk Video eliminado. Guardá el perfil para confirmar.");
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
                effectiveTab === "albums"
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
                effectiveTab === "profile"
                  ? "text-on-surface after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Mi Perfil y Medidas
            </button>
            {canSeeAppearanceTab && (
              <button
                type="button"
                onClick={() => setActiveTab("appearance")}
                className={`h-full flex items-center gap-1.5 font-label-caps uppercase transition-colors relative cursor-pointer ${
                  effectiveTab === "appearance"
                    ? "text-on-surface after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span>Apariencia</span>
                {isDeveloper && appearance.lockAppearanceForClients && (
                  <span
                    title="Bloqueada para clientes"
                    className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35"
                  >
                    <Lock className="w-2.5 h-2.5" />
                    <span>Bloqueada</span>
                  </span>
                )}
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2.5 md:gap-space-md">
            <ThemeToggle />

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              title="Abrir Guía Rápida de uso"
              className="px-2.5 py-1 border border-outline-variant/50 hover:border-on-surface bg-surface-container-low/70 hover:bg-surface-container font-label-caps uppercase tracking-wider text-on-surface transition-colors cursor-pointer shrink-0"
            >
              ? Guía
            </button>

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
              effectiveTab === "albums"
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
              effectiveTab === "profile"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant"
            }`}
          >
            Perfil
          </button>
          {canSeeAppearanceTab && (
            <button
              type="button"
              onClick={() => setActiveTab("appearance")}
              className={`flex-1 py-2.5 font-label-caps uppercase text-center inline-flex items-center justify-center gap-1 ${
                effectiveTab === "appearance"
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant"
              }`}
            >
              <span>Apariencia</span>
              {isDeveloper && appearance.lockAppearanceForClients && (
                <Lock className="w-3 h-3" />
              )}
            </button>
          )}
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
        {effectiveTab === "appearance" && canSeeAppearanceTab ? (
          <AdminAppearanceTab
            appearance={appearance}
            profile={profile}
            albums={albums}
            isDeveloper={isDeveloper}
            onSaved={(next) => setAppearance(next)}
            onNotify={showToast}
          />
        ) : effectiveTab === "albums" ? (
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
                      Aún no hay álbumes creados. Creá tu primer álbum editorial
                      para publicarlo en el portfolio.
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
                              {album.coverImageUrl ? (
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
                              ) : album.coverVideoUrl ? (
                                <video
                                  src={album.coverVideoUrl}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className="w-full h-full object-cover grayscale"
                                />
                              ) : null}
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

                                <div className="flex items-center gap-2 mt-1">
                                  <h2 className="font-headline-md text-on-surface">
                                    {album.title}
                                  </h2>
                                  {Boolean(
                                    album.accessPassword?.trim() ||
                                      album.hasPassword
                                  ) && (
                                    <span
                                      title="Protegido con contraseña de acceso"
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-surface-container border border-outline-variant/45 text-secondary font-label-sm uppercase shrink-0"
                                    >
                                      <Lock className="w-3 h-3" strokeWidth={1.8} />
                                      <span className="hidden sm:inline">Clave</span>
                                    </span>
                                  )}
                                  {Boolean(album.protectImages) && (
                                    <span
                                      title="Marca de agua y bloqueo de clic derecho activos"
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-surface-container border border-outline-variant/45 text-secondary font-label-sm uppercase shrink-0"
                                    >
                                      <Shield className="w-3 h-3" strokeWidth={1.8} />
                                    </span>
                                  )}
                                </div>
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
                        {`Fotos & Media (${editingAlbum.photos.length})`}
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

                          {/* Optional Access Password (Embargos / Unreleased Campaigns) */}
                          <div>
                            <label className="font-label-caps uppercase text-secondary mb-1 flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5" />
                              <span>Contraseña de acceso (opcional)</span>
                            </label>
                            <input
                              type="text"
                              value={editingAlbum.accessPassword || ""}
                              onChange={(e) =>
                                setEditingAlbum({
                                  ...editingAlbum,
                                  accessPassword: e.target.value,
                                  hasPassword: Boolean(e.target.value.trim()),
                                })
                              }
                              placeholder="Dejar vacío para acceso libre"
                              className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                            />
                            <p className="text-[11px] text-neutral-400 mt-1">
                              Ideal para embargos o campañas inéditas: pide clave antes de mostrar las fotos a visitantes externos.
                            </p>
                          </div>

                          {/* Agency .ZIP Download Permission Toggle */}
                          <div className="bg-surface-container-low/70 border border-outline-variant/35 p-3 flex items-center justify-between gap-3">
                            <div>
                              <span className="font-label-caps uppercase text-on-surface flex items-center gap-1.5">
                                <Download className="w-3.5 h-3.5 text-secondary" />
                                <span>Permitir descarga a agencias (.ZIP)</span>
                              </span>
                              <p className="text-[11px] text-neutral-400 mt-0.5">
                                Muestra el botón &ldquo;Descargar serie (.ZIP)&rdquo; en /album/{editingAlbum.slug || "slug"} para directores de casting.
                              </p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={Boolean(editingAlbum.allowDownload)}
                              onClick={() =>
                                setEditingAlbum({
                                  ...editingAlbum,
                                  allowDownload: !editingAlbum.allowDownload,
                                })
                              }
                              className="inline-flex items-center gap-2 shrink-0 cursor-pointer"
                            >
                              <span
                                className={`w-9 h-4.5 rounded-full relative transition-colors ${
                                  editingAlbum.allowDownload
                                    ? "bg-primary"
                                    : "bg-surface-container-highest"
                                }`}
                              >
                                <span
                                  className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                                    editingAlbum.allowDownload
                                      ? "translate-x-4"
                                      : "translate-x-0"
                                  }`}
                                />
                              </span>
                            </button>
                          </div>

                          {/* Subtle Watermark + Right-Click Protection Toggle */}
                          <div className="bg-surface-container-low/70 border border-outline-variant/35 p-3 space-y-2.5">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <span className="font-label-caps uppercase text-on-surface flex items-center gap-1.5">
                                  <Shield className="w-3.5 h-3.5 text-secondary" />
                                  <span>
                                    Proteger fotos (marca de agua y bloqueo de clic derecho)
                                  </span>
                                </span>
                                <p className="text-[11px] text-neutral-400 mt-0.5">
                                  Bloquea clic derecho y arrastre, y aplica una firma tipográfica sutil sobre cada toma.
                                </p>
                              </div>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={Boolean(editingAlbum.protectImages)}
                                onClick={() =>
                                  setEditingAlbum({
                                    ...editingAlbum,
                                    protectImages: !editingAlbum.protectImages,
                                  })
                                }
                                className="inline-flex items-center gap-2 shrink-0 cursor-pointer"
                              >
                                <span
                                  className={`w-9 h-4.5 rounded-full relative transition-colors ${
                                    editingAlbum.protectImages
                                      ? "bg-primary"
                                      : "bg-surface-container-highest"
                                  }`}
                                >
                                  <span
                                    className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                                      editingAlbum.protectImages
                                        ? "translate-x-4"
                                        : "translate-x-0"
                                    }`}
                                  />
                                </span>
                              </button>
                            </div>

                            {editingAlbum.protectImages && (
                              <div className="pt-1 border-t border-outline-variant/25">
                                <label className="block font-label-sm uppercase text-secondary mb-1">
                                  Texto de marca de agua (opcional)
                                </label>
                                <input
                                  type="text"
                                  value={editingAlbum.watermarkText || ""}
                                  onChange={(e) =>
                                    setEditingAlbum({
                                      ...editingAlbum,
                                      watermarkText: e.target.value,
                                    })
                                  }
                                  placeholder={`Vacío = © ${profile.name.trim() || siteConfig.brandName}`}
                                  className="w-full bg-surface border border-outline-variant/40 focus:border-primary px-2.5 py-1.5 font-body-md text-on-surface outline-none"
                                />
                              </div>
                            )}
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
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <label className="font-label-caps uppercase text-secondary">
                                Carga de Fotos y Clips Cortos
                              </label>
                              <span className="font-label-sm text-on-surface-variant">
                                Fotos en alta calidad (auto-optimizadas) · Clips MP4/WebM &lt;4MB
                              </span>
                            </div>

                            <input
                              ref={albumFilesInputRef}
                              type="file"
                              multiple
                              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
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
                                    Arrastrá fotos o clips cortos acá, o hacé clic para subir
                                  </p>
                                  <p className="font-label-sm text-on-surface-variant mt-1 uppercase tracking-wider">
                                    FOTOS JPG, PNG, WEBP (SE OPTIMIZAN SOLAS) · CLIPS .MP4 / .WEBM (MÁX. 4MB)
                                  </p>
                                </>
                              )}
                            </div>

                            {/* External Video URL Adder (Vimeo, YouTube or direct .MP4) */}
                            <div className="bg-surface-container-low/70 border border-outline-variant/35 p-2.5 space-y-1.5">
                              <label className="font-label-sm uppercase text-secondary flex items-center gap-1.5">
                                <Film className="w-3.5 h-3.5" />
                                <span>O agregar reel / video por link externo (sin límite de peso)</span>
                              </label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="url"
                                  value={externalVideoUrlDraft}
                                  onChange={(e) =>
                                    setExternalVideoUrlDraft(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleAddExternalVideoToAlbum();
                                    }
                                  }}
                                  placeholder="Ej. https://vimeo.com/..., https://youtu.be/... o URL .mp4"
                                  className="flex-1 bg-surface border border-outline-variant/40 focus:border-primary px-2.5 py-1.5 font-body-md text-on-surface outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={handleAddExternalVideoToAlbum}
                                  className="px-3 py-1.5 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary font-label-sm uppercase tracking-wider cursor-pointer shrink-0"
                                >
                                  + Agregar
                                </button>
                              </div>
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
                                  const isVid = isVideoMediaItem(photo);
                                  const parsedVid = isVid
                                    ? parseVideoSource(photo.videoUrl)
                                    : null;
                                  const canBeCover =
                                    !isVid || parsedVid?.kind === "direct";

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
                                      {isVid && parsedVid?.kind === "direct" ? (
                                        <video
                                          src={parsedVid.url}
                                          poster={photo.imageUrl || undefined}
                                          muted
                                          loop
                                          playsInline
                                          preload="metadata"
                                          className="w-full h-full object-cover"
                                        />
                                      ) : photo.imageUrl ? (
                                        <EditorialImage
                                          src={photo.imageUrl}
                                          alt={
                                            photo.caption ||
                                            `Media ${idx + 1}`
                                          }
                                          fill
                                          sizes="160px"
                                          className="object-cover"
                                          style={{
                                            objectPosition: `${fx}% ${fy}%`,
                                          }}
                                        />
                                      ) : (
                                        <div className="w-full h-full bg-neutral-900 text-white flex flex-col items-center justify-center p-3 text-center gap-1.5">
                                          <Film className="w-6 h-6 opacity-80" />
                                          <span className="font-label-sm uppercase tracking-widest text-[10px]">
                                            {parsedVid?.kind === "vimeo"
                                              ? "Vimeo Reel"
                                              : parsedVid?.kind === "youtube"
                                                ? "YouTube Reel"
                                                : "Video"}
                                          </span>
                                        </div>
                                      )}

                                      {isVid && (
                                        <div className="absolute bottom-1.5 left-1.5 z-10 bg-black/80 text-white font-label-sm px-1.5 py-0.5 uppercase flex items-center gap-1 text-[10px]">
                                          <Film className="w-3 h-3" />
                                          <span>
                                            {parsedVid?.kind === "youtube"
                                              ? "YT"
                                              : parsedVid?.kind === "vimeo"
                                                ? "Vimeo"
                                                : "Clip"}
                                          </span>
                                        </div>
                                      )}

                                      {photo.isCover && (
                                        <div className="absolute top-1.5 left-1.5 z-10 bg-primary text-on-primary font-label-sm px-1.5 py-0.5 uppercase flex items-center gap-1">
                                          <span>★</span>
                                          <span>Portada</span>
                                        </div>
                                      )}

                                      {/* Persistent Discreet Caption & Focal Badges */}
                                      <div className="absolute bottom-1.5 right-1.5 z-10 flex items-center gap-1">
                                        {!isVid && (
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
                                        )}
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
                                            title="Eliminar ítem"
                                            className="w-6 h-6 rounded-full bg-black/80 hover:bg-error text-white flex items-center justify-center cursor-pointer"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>

                                        <div className="flex items-center justify-between gap-1 pointer-events-auto">
                                          {!photo.isCover ? (
                                            canBeCover ? (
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
                                              <span
                                                title="Solo fotos o clips cortos MP4/WebM pueden usarse como portada"
                                                className="text-[9px] uppercase tracking-wider text-white/75 bg-black/70 px-1.5 py-0.5"
                                              >
                                                Reel Externo
                                              </span>
                                            )
                                          ) : (
                                            <span className="text-[10px] uppercase tracking-wider text-white/90 bg-black/70 px-1.5 py-0.5">
                                              ★ Portada
                                            </span>
                                          )}

                                          <div className="flex items-center gap-1">
                                            {!isVid && (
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
                                            )}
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
             TAB 2: MI PERFIL Y MEDIDAS (4 Clean Sub-Tabs + Live Ghost Preview)
             ================================================================== */
          <form
            onSubmit={handleSaveProfile}
            className="w-full px-margin-mobile md:px-margin py-space-lg space-y-space-md"
          >
            {/* Header + Primary Actions */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md pb-space-sm border-b border-outline-variant/25">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <span className="font-label-caps uppercase tracking-widest text-secondary">
                    ATELIER CMS / PORTFOLIO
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

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyBioLink()}
                  className="bg-surface-container-low hover:bg-surface-container border border-outline-variant/45 text-on-surface font-label-caps uppercase px-space-md py-3.5 tracking-widest transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {copiedBioLink ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-500" strokeWidth={1.9} />
                      <span>¡Link-in-Bio copiado!</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-4 h-4" strokeWidth={1.7} />
                      <span>Copiar Link-in-Bio (/links)</span>
                    </>
                  )}
                </button>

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
            </div>

            {/* 4 Compact Sub-Tabs Navigation */}
            <div
              role="tablist"
              aria-label="Secciones de Mi Perfil y Medidas"
              className="flex flex-wrap items-center gap-1.5 bg-surface-container-low/70 p-1.5 border border-outline-variant/30"
            >
              {(
                [
                  { id: "esenciales", label: "Esenciales" },
                  { id: "book", label: "Book & Comp Card" },
                  { id: "agenda", label: "Agenda & Links" },
                  { id: "sistema", label: "Sistema" },
                ] as const
              ).map((sub) => {
                const active = profileSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setProfileSubTab(sub.id)}
                    className={`flex-1 sm:flex-none px-4 py-2.5 font-label-caps uppercase tracking-wider transition-colors cursor-pointer text-center ${
                      active
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>

            {/* Hidden File Inputs Kept Mounted So Any Trigger Works Cleanly */}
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
            <input
              ref={walkVideoInputRef}
              type="file"
              accept="video/mp4,video/webm"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUploadWalkVideo(f);
                e.target.value = "";
              }}
            />
            <input
              ref={compCardFileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f && compCardSlotPicker !== null) {
                  void handleUploadCompCardSlotPhoto(compCardSlotPicker, f);
                }
                e.target.value = "";
              }}
            />
            <input
              ref={backupFileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleSelectBackupFile(f);
                e.target.value = "";
              }}
            />

            {/* ==============================================================
                SUB-TAB 1: ESENCIALES (Quick Checklist + Inputs + Ghost Preview)
               ============================================================== */}
            {profileSubTab === "esenciales" && (() => {
              const hasName = Boolean(profile.name.trim());
              const hasHero = Boolean(profile.heroImageUrl.trim());
              const hasAnyContact = Boolean(
                profile.contact.email.trim() ||
                  profile.contact.whatsapp.trim() ||
                  profile.contact.instagram.trim()
              );
              const essentialsCompleted =
                Number(hasName) + Number(hasHero) + Number(hasAnyContact);

              const liveSpecialties = specialtiesText
                .split(",")
                .map((s) => s.trim().toUpperCase())
                .filter(Boolean);
              const hasLiveSpecialties = liveSpecialties.length > 0;
              const liveCity =
                profile.currentCity?.trim() || profile.bookingLocation.trim();
              const isAllGhost =
                !hasName &&
                !hasHero &&
                !profile.tagline.trim() &&
                !hasLiveSpecialties &&
                !liveCity;

              return (
                <div className="space-y-space-md">
                  {/* Auto-collapsing Quick-Start Checklist (Hides automatically at 100%) */}
                  {essentialsCompleted < 3 && (
                    <div className="bg-surface-container-lowest border border-outline-variant/40 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <span className="font-label-sm uppercase tracking-widest text-secondary mr-1">
                          Inicio rápido ({essentialsCompleted}/3):
                        </span>

                        {(
                          [
                            { num: 1, label: "Nombre artístico", done: hasName },
                            { num: 2, label: "Foto Hero", done: hasHero },
                            {
                              num: 3,
                              label: "Al menos un contacto",
                              done: hasAnyContact,
                            },
                          ] as const
                        ).map((step) => (
                          <span
                            key={step.num}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 border font-label-sm uppercase tracking-wider ${
                              step.done
                                ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300"
                                : "bg-surface-container-low border-outline-variant/35 text-on-surface"
                            }`}
                          >
                            {step.done ? (
                              <Check className="w-3 h-3 shrink-0" strokeWidth={2.2} />
                            ) : (
                              <span className="opacity-65">{step.num}.</span>
                            )}
                            <span>
                              {step.done ? step.label : `${step.label}`}
                            </span>
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-on-surface-variant">
                        Con estos 3 datos tu portfolio ya queda listo; las demás pestañas son opcionales.
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
                    {/* Left 7 Cols on Desktop (order-2 on mobile so preview can sit on top) */}
                    <div className="order-2 lg:order-1 lg:col-span-7 space-y-space-md">
                      {/* Card 1: Foto Hero + Identidad & Biografía */}
                      <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-4">
                        <span className="font-label-caps uppercase tracking-widest text-secondary block">
                          Portada &amp; Identidad
                        </span>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-space-md items-start">
                          {/* Guided Foto Hero Slot */}
                          <div className="sm:col-span-4 space-y-2">
                            <label className="font-label-sm uppercase text-secondary flex items-center">
                              <span>Foto Hero</span>
                              <FieldHint text="Retrato principal de bienvenida en la portada de tu web. Se muestra entero sin recortar." />
                            </label>

                            {hasHero ? (
                              <div className="relative aspect-[3/4] bg-surface-container overflow-hidden border border-outline-variant/35 group">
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
                              </div>
                            ) : (
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => heroFileInputRef.current?.click()}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    heroFileInputRef.current?.click();
                                  }
                                }}
                                className="relative aspect-[3/4] border border-dashed border-outline-variant/75 hover:border-primary bg-surface-container-low/35 hover:bg-surface-container-low/75 transition-all flex flex-col items-center justify-center p-4 text-center gap-2.5 cursor-pointer group"
                              >
                                <div className="w-10 h-12 border border-outline-variant/60 group-hover:border-primary flex items-center justify-center bg-surface transition-colors">
                                  <ImagePlus
                                    className="w-4 h-4 text-secondary group-hover:text-on-surface transition-colors"
                                    strokeWidth={1.6}
                                  />
                                </div>
                                <span className="font-label-sm uppercase tracking-wider text-on-surface group-hover:text-primary transition-colors leading-snug">
                                  + Subir foto · Vertical 3:4
                                </span>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => heroFileInputRef.current?.click()}
                              className="w-full py-2 px-3 bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 font-label-caps uppercase text-on-surface cursor-pointer transition-colors"
                            >
                              {hasHero ? "Cambiar Foto Hero" : "Elegir Foto Hero"}
                            </button>
                          </div>

                          {/* Core Identity Fields */}
                          <div className="sm:col-span-8 space-y-3.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                                  <span>Nombre artístico</span>
                                  <FieldHint text="Título principal de tu portada, barra superior y Comp Card descargable." />
                                </label>
                                <input
                                  type="text"
                                  value={profile.name}
                                  placeholder="Ej. ALEX VERA"
                                  onChange={(e) =>
                                    setProfile({
                                      ...profile,
                                      name: e.target.value,
                                    })
                                  }
                                  className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                                />
                              </div>

                              <div>
                                <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                                  <span>Etiqueta superior</span>
                                  <FieldHint text="Línea corta en mayúsculas espaciadas arriba de tu nombre en la portada." />
                                </label>
                                <input
                                  type="text"
                                  value={profile.tagline}
                                  placeholder="Ej. PORTFOLIO & ARCHIVO OFICIAL"
                                  onChange={(e) =>
                                    setProfile({
                                      ...profile,
                                      tagline: e.target.value,
                                    })
                                  }
                                  className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                                <span>Especialidades</span>
                                <FieldHint text="Escribilas separadas por coma. Se muestran debajo de tu nombre separadas por puntos (·)." />
                              </label>
                              <input
                                type="text"
                                value={specialtiesText}
                                onChange={(e) =>
                                  setSpecialtiesText(e.target.value)
                                }
                                placeholder="Ej. EDITORIAL, PASARELA, CAMPAÑAS, DIRECT"
                                className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                              />
                            </div>

                            <div>
                              <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                                <span>Biografía</span>
                                <FieldHint text="Presentación breve sobre tu perfil y experiencia visible en /medidas." />
                              </label>
                              <textarea
                                rows={3}
                                value={profile.bio}
                                placeholder="Ej. Modelo editorial y de pasarela con experiencia en campañas de moda, lookbooks de autor y producciones internacionales..."
                                onChange={(e) =>
                                  setProfile({ ...profile, bio: e.target.value })
                                }
                                className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none resize-none"
                              />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                              <div>
                                <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                                  <span>Cita destacada</span>
                                  <FieldHint text="Frase opcional que destaca como bloque editorial en la página principal." />
                                </label>
                                <input
                                  type="text"
                                  value={profile.quote.text}
                                  placeholder="Ej. «Presencia magnética frente a cámara.»"
                                  onChange={(e) =>
                                    setProfile({
                                      ...profile,
                                      quote: {
                                        ...profile.quote,
                                        text: e.target.value,
                                      },
                                    })
                                  }
                                  className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                                />
                              </div>

                              <div>
                                <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                                  <span>Fuente de la cita</span>
                                  <FieldHint text="Nombre de la revista, marca o director de casting." />
                                </label>
                                <input
                                  type="text"
                                  value={profile.quote.source}
                                  placeholder="Ej. VOGUE / CASTING DIRECTOR"
                                  onChange={(e) =>
                                    setProfile({
                                      ...profile,
                                      quote: {
                                        ...profile.quote,
                                        source: e.target.value,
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

                      {/* Card 2: Contacto Directo */}
                      <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                        <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center">
                          <span>Contacto Directo</span>
                          <FieldHint text="Activa los botones de booking en el encabezado, /medidas y /links." />
                        </span>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                              <span>Email</span>
                              <FieldHint text="Correo oficial para propuestas de agencias y clientes." />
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
                            <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                              <span>WhatsApp</span>
                              <FieldHint text="Número con código de país sin '+' ni espacios (ej. 5491123456789)." />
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
                            <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                              <span>Instagram</span>
                              <FieldHint text="Podés escribir @usuario o pegar la URL completa de tu perfil." />
                            </label>
                            <input
                              type="text"
                              value={profile.contact.instagram}
                              placeholder="Ej. @alexvera"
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

                    {/* Right 5 Cols on Desktop (Sticky) / Top Collapsible on Mobile: Live Ghost Hero Preview */}
                    <div className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-20">
                      <div className="border border-outline-variant/40 bg-surface-container-lowest overflow-hidden shadow-sm">
                        {/* Preview Header Bar */}
                        <div className="px-3.5 py-2.5 bg-surface-container-low border-b border-outline-variant/30 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-outline-variant/70" />
                            <span className="w-2 h-2 rounded-full bg-outline-variant/70" />
                            <span className="ml-1.5 font-label-sm uppercase tracking-widest text-on-surface-variant">
                              Portada Hero
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 font-label-sm uppercase tracking-wider border ${
                                isAllGhost
                                  ? "bg-surface text-on-surface-variant border-outline-variant/50"
                                  : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                              }`}
                            >
                              {isAllGhost
                                ? "VISTA PREVIA DE EJEMPLO"
                                : "VISTA PREVIA EN VIVO"}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                setMobileHeroPreviewOpen((prev) => !prev)
                              }
                              className="lg:hidden p-1 text-on-surface-variant hover:text-on-surface cursor-pointer"
                              aria-label="Alternar vista previa"
                            >
                              <ChevronDown
                                className={`w-4 h-4 transition-transform ${
                                  mobileHeroPreviewOpen ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        {/* Simulated Hero Header Canvas */}
                        <div
                          className={`${
                            mobileHeroPreviewOpen ? "block" : "hidden lg:block"
                          } p-4 sm:p-5 bg-surface`}
                        >
                          {/* Simulated Mini Navbar */}
                          <div className="pb-3 mb-4 border-b border-outline-variant/25 flex items-center justify-between">
                            <span
                              className={`font-headline-md text-xs uppercase tracking-[0.2em] truncate max-w-[160px] ${
                                hasName
                                  ? "text-on-surface"
                                  : "text-on-surface/40"
                              }`}
                            >
                              {profile.name.trim() || "ALEX VERA"}
                            </span>
                            <div className="flex items-center gap-2 text-[9px] font-label-sm uppercase tracking-widest text-on-surface-variant/70">
                              <span>Álbumes</span>
                              <span>Medidas</span>
                              <span className="px-2 py-0.5 bg-primary text-on-primary rounded-full">
                                Contacto
                              </span>
                            </div>
                          </div>

                          {/* Simulated Split Hero */}
                          <div className="grid grid-cols-12 gap-3.5 items-center">
                            <div className="col-span-7 space-y-2">
                              <span
                                className={`block font-label-sm uppercase tracking-[0.22em] text-[10px] ${
                                  profile.tagline.trim()
                                    ? "text-secondary"
                                    : "text-secondary/50"
                                }`}
                              >
                                {profile.tagline.trim() ||
                                  "PORTFOLIO & ARCHIVO OFICIAL"}
                              </span>

                              <div
                                className={`font-headline-lg uppercase leading-none tracking-tight break-words ${
                                  hasName
                                    ? "text-on-surface"
                                    : "text-on-surface/35"
                                }`}
                              >
                                {profile.name.trim() || "ALEX VERA"}
                              </div>

                              <p
                                className={`font-label-sm uppercase tracking-[0.16em] text-[10px] leading-relaxed ${
                                  hasLiveSpecialties
                                    ? "text-on-surface-variant"
                                    : "text-on-surface-variant/45"
                                }`}
                              >
                                {hasLiveSpecialties
                                  ? liveSpecialties.join(" · ")
                                  : "EDITORIAL · PASARELA · CAMPAÑAS"}
                              </p>

                              <div className="pt-2 border-t border-outline-variant/25 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                <span
                                  className={`font-label-sm uppercase tracking-widest text-[10px] truncate ${
                                    liveCity
                                      ? "text-on-surface-variant"
                                      : "text-on-surface-variant/45"
                                  }`}
                                >
                                  {liveCity || "BUENOS AIRES"}
                                </span>
                              </div>
                            </div>

                            {/* Portrait Preview or Editorial Ghost Silhouette */}
                            <div className="col-span-5">
                              <div className="relative aspect-[3/4] w-full bg-surface-container-low border border-outline-variant/35 overflow-hidden flex items-center justify-center p-1.5">
                                {hasHero ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={profile.heroImageUrl}
                                    alt={profile.name.trim() || "Vista previa"}
                                    style={{
                                      objectPosition: `${profile.heroFocalX ?? 50}% ${profile.heroFocalY ?? 50}%`,
                                    }}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div
                                    aria-hidden="true"
                                    className="w-full h-full flex flex-col items-center justify-center text-on-surface/25 select-none"
                                  >
                                    <svg
                                      viewBox="0 0 80 104"
                                      fill="none"
                                      className="w-16 h-20 stroke-current"
                                      strokeWidth="1.25"
                                    >
                                      <circle cx="40" cy="30" r="13" />
                                      <path d="M16 92c2-19 12-30 24-30s22 11 24 30" />
                                    </svg>
                                    <span className="text-[9px] font-label-sm uppercase tracking-[0.2em] mt-1">
                                      RETRATO 3:4
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* ==============================================================
                SUB-TAB 2: BOOK & COMP CARD (Polaroid, Medidas, Agencias, Walk Video, Comp Card 4 Fotos)
               ============================================================== */}
            {profileSubTab === "book" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
                {/* Left 5 Cols: Polaroid + Comp Card 4 Photos + Walk Video */}
                <div className="lg:col-span-5 space-y-space-md">
                  {/* Guided Polaroid Card */}
                  <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center">
                        <span>Foto Polaroid (/medidas)</span>
                        <FieldHint text="Retrato natural / digital que encabeza tu ficha técnica en /medidas." />
                      </span>
                    </div>

                    <div className="max-w-[240px] space-y-2">
                      {profile.polaroidImageUrl.trim() ? (
                        <div className="relative aspect-[3/4] bg-surface-container overflow-hidden border border-outline-variant/35">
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
                        </div>
                      ) : (
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => polaroidFileInputRef.current?.click()}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              polaroidFileInputRef.current?.click();
                            }
                          }}
                          className="relative aspect-[3/4] border border-dashed border-outline-variant/75 hover:border-primary bg-surface-container-low/35 hover:bg-surface-container-low/75 transition-all flex flex-col items-center justify-center p-4 text-center gap-2.5 cursor-pointer group"
                        >
                          <div className="w-10 h-12 border border-outline-variant/60 group-hover:border-primary flex items-center justify-center bg-surface transition-colors">
                            <ImagePlus
                              className="w-4 h-4 text-secondary group-hover:text-on-surface transition-colors"
                              strokeWidth={1.6}
                            />
                          </div>
                          <span className="font-label-sm uppercase tracking-wider text-on-surface group-hover:text-primary transition-colors leading-snug">
                            + Subir foto · Vertical 3:4
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => polaroidFileInputRef.current?.click()}
                        className="w-full py-2 px-3 bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 font-label-caps uppercase text-on-surface cursor-pointer transition-colors"
                      >
                        {profile.polaroidImageUrl.trim()
                          ? "Cambiar Polaroid"
                          : "Elegir Polaroid"}
                      </button>
                    </div>
                  </div>

                  {/* Comp Card / Sed Card PDF Customizer (4 Guided Slots) */}
                  <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center">
                        <span>Comp Card / Sed Card PDF</span>
                        <FieldHint text="Elegí las 4 fotos que saldrán junto a tus medidas y código QR al descargar el PDF en /medidas." />
                      </span>
                      <Link
                        href="/medidas?print=1"
                        target="_blank"
                        className="font-label-sm uppercase text-on-surface hover:text-secondary underline underline-offset-4 shrink-0"
                      >
                        Probar PDF ↗
                      </Link>
                    </div>

                    {/* Live 4-Photo Composite Layout Preview */}
                    <div className="grid grid-cols-12 gap-2 bg-surface-container-low/60 p-2.5 border border-outline-variant/30">
                      {/* Slot 0: Main Left Portrait */}
                      <div className="col-span-6 flex flex-col gap-1">
                        <span className="font-label-sm uppercase text-on-surface-variant">
                          Foto 1 · Principal
                        </span>
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() =>
                            setCompCardSlotPicker((prev) =>
                              prev === 0 ? null : 0
                            )
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setCompCardSlotPicker((prev) =>
                                prev === 0 ? null : 0
                              );
                            }
                          }}
                          className={`relative aspect-[3/4] overflow-hidden cursor-pointer group transition-all ${
                            compCardSlotPicker === 0
                              ? "border border-primary ring-2 ring-primary bg-surface-container"
                              : resolvedCompCardSlots[0]
                                ? "border border-outline-variant/40 bg-surface-container"
                                : "border border-dashed border-outline-variant/75 hover:border-primary bg-surface-container-low/35 hover:bg-surface-container-low/75"
                          }`}
                        >
                          {resolvedCompCardSlots[0] ? (
                            <>
                              <EditorialImage
                                src={resolvedCompCardSlots[0]}
                                alt="Comp Card Slot 1"
                                fill
                                sizes="180px"
                                className="object-cover"
                              />
                              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="bg-white text-black font-label-sm uppercase px-2 py-1">
                                  Cambiar Foto 1
                                </span>
                              </div>
                            </>
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center gap-2">
                              <ImagePlus
                                className="w-4 h-4 text-secondary group-hover:text-on-surface transition-colors"
                                strokeWidth={1.6}
                              />
                              <span className="font-label-sm uppercase tracking-wider text-on-surface group-hover:text-primary leading-snug">
                                + Subir foto · Vertical 3:4
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Slots 1, 2, 3: Right Grid */}
                      <div className="col-span-6 flex flex-col justify-between gap-1.5">
                        <span className="font-label-sm uppercase text-on-surface-variant">
                          Fotos 2, 3 y 4 · Secundarias
                        </span>
                        <div className="grid grid-cols-2 gap-1.5 flex-1">
                          {[1, 2, 3].map((slotIdx) => {
                            const hasSlotImg = Boolean(
                              resolvedCompCardSlots[slotIdx]
                            );
                            return (
                              <div
                                key={`cc-slot-${slotIdx}`}
                                role="button"
                                tabIndex={0}
                                onClick={() =>
                                  setCompCardSlotPicker((prev) =>
                                    prev === slotIdx ? null : slotIdx
                                  )
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    setCompCardSlotPicker((prev) =>
                                      prev === slotIdx ? null : slotIdx
                                    );
                                  }
                                }}
                                className={`relative ${
                                  slotIdx === 1
                                    ? "col-span-2 aspect-[16/10]"
                                    : "aspect-[3/4]"
                                } overflow-hidden cursor-pointer group transition-all ${
                                  compCardSlotPicker === slotIdx
                                    ? "border border-primary ring-2 ring-primary bg-surface-container"
                                    : hasSlotImg
                                      ? "border border-outline-variant/40 bg-surface-container"
                                      : "border border-dashed border-outline-variant/75 hover:border-primary bg-surface-container-low/35 hover:bg-surface-container-low/75"
                                }`}
                              >
                                {hasSlotImg ? (
                                  <>
                                    <EditorialImage
                                      src={resolvedCompCardSlots[slotIdx]}
                                      alt={`Comp Card Slot ${slotIdx + 1}`}
                                      fill
                                      sizes="140px"
                                      className="object-cover"
                                    />
                                    <span className="absolute top-1 left-1 bg-black/70 text-white text-[10px] font-label-sm px-1.5 py-0.5 uppercase">
                                      #{slotIdx + 1}
                                    </span>
                                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                      <span className="bg-white text-black font-label-sm uppercase px-2 py-0.5 text-[10px]">
                                        Elegir #{slotIdx + 1}
                                      </span>
                                    </div>
                                  </>
                                ) : (
                                  <div className="w-full h-full flex flex-col items-center justify-center p-1.5 text-center gap-1">
                                    <ImagePlus
                                      className="w-3.5 h-3.5 text-secondary group-hover:text-on-surface transition-colors"
                                      strokeWidth={1.6}
                                    />
                                    <span className="text-[10px] font-label-sm uppercase tracking-wider text-on-surface group-hover:text-primary leading-tight">
                                      {slotIdx === 1
                                        ? "+ Subir foto · 16:10"
                                        : "+ Subir foto · Vertical 3:4"}
                                    </span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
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

                        <button
                          type="button"
                          onClick={() => compCardFileInputRef.current?.click()}
                          className="w-full py-2 px-3 bg-primary text-on-primary font-label-sm uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <CloudUpload className="w-3.5 h-3.5" />
                          <span>
                            Subir nueva foto para Slot #{compCardSlotPicker + 1}
                          </span>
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

                  {/* Walk Video / Presentación (/medidas) */}
                  <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center gap-1.5">
                        <Film className="w-4 h-4" />
                        <span>Walk Video (/medidas)</span>
                        <FieldHint text="Opcional. Subí un clip corto (.MP4/.WebM máx. 4MB) o pegá un link de Vimeo / YouTube. Si queda vacío no aparece." />
                      </span>
                      {profile.walkVideoUrl?.trim() && (
                        <button
                          type="button"
                          onClick={handleRemoveWalkVideo}
                          className="inline-flex items-center gap-1 font-label-sm uppercase text-error hover:opacity-80 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar</span>
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1">
                        Título del video
                      </label>
                      <input
                        type="text"
                        value={profile.walkVideoLabel || ""}
                        placeholder="Ej. Walk Video 2026"
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            walkVideoLabel: e.target.value,
                          })
                        }
                        className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled={Boolean(uploadingStatus)}
                        onClick={() => walkVideoInputRef.current?.click()}
                        className="w-full py-2.5 px-3 bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 font-label-caps uppercase text-on-surface cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {uploadingStatus?.startsWith("Walk Video") ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>{uploadingStatus}</span>
                          </>
                        ) : (
                          <>
                            <CloudUpload className="w-4 h-4" />
                            <span>Subir clip corto (.MP4 / .WebM · máx 4MB)</span>
                          </>
                        )}
                      </button>

                      <div>
                        <label className="block font-label-sm uppercase text-on-surface-variant mb-1">
                          Link externo (Vimeo, YouTube o .MP4)
                        </label>
                        <input
                          type="url"
                          value={profile.walkVideoUrl || ""}
                          placeholder="Ej. https://vimeo.com/123456789"
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setProfile((prev) => ({
                              ...prev,
                              walkVideoUrl: nextVal,
                              walkVideoAsset:
                                prev.walkVideoAsset?.asset?.url === nextVal
                                  ? prev.walkVideoAsset
                                  : undefined,
                            }));
                          }}
                          className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                        />
                      </div>
                    </div>

                    {profile.walkVideoUrl?.trim() && (() => {
                      const parsedWalk = parseVideoSource(profile.walkVideoUrl);
                      if (!parsedWalk) return null;
                      return (
                        <div className="pt-1">
                          <span className="block font-label-sm uppercase text-on-surface-variant mb-1.5">
                            Vista previa activa
                          </span>
                          <div className="w-full bg-black border border-outline-variant/35 overflow-hidden">
                            {parsedWalk.kind === "direct" ? (
                              <video
                                src={parsedWalk.url}
                                controls
                                muted
                                playsInline
                                preload="metadata"
                                className="w-full max-h-64 object-contain mx-auto"
                              />
                            ) : (
                              <iframe
                                src={parsedWalk.embedUrl}
                                title={profile.walkVideoLabel || "Walk Video"}
                                allow="fullscreen; picture-in-picture"
                                allowFullScreen
                                className="w-full aspect-video border-0"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Right 7 Cols: Measurements Table + Agencies */}
                <div className="lg:col-span-7 space-y-space-md">
                  {/* Measurements Grid */}
                  <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                    <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center">
                      <span>Tabla de Medidas</span>
                      <FieldHint text="Cargalas en sistema métrico (cm / EU). Al cambiar la web a inglés se convierten solas a pies, pulgadas y talle US." />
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
                          { key: "hair", label: "Pelo", placeholder: "Ej. Castaño" },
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
                      <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center">
                        <span>Agencias de Representación</span>
                        <FieldHint text="Opcional. Se listan en el Home, el modal de contacto y tu Comp Card PDF." />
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

                    {profile.agencies.length === 0 ? (
                      <p className="text-xs text-on-surface-variant bg-surface-container-low/40 border border-outline-variant/25 px-3 py-2.5">
                        Sin agencias cargadas (ideal si trabajás como freelance / direct booking, o tocá Agregar Agencia para sumarlas).
                      </p>
                    ) : (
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
                                copy[idx] = {
                                  ...copy[idx],
                                  city: e.target.value,
                                };
                                setProfile({ ...profile, agencies: copy });
                              }}
                              placeholder="Ciudad (Ej. PARÍS)"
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
                              placeholder="Agencia (Ej. ELITE)"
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
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                SUB-TAB 3: AGENDA & LINKS (Estado, Radar, Calendario, /links)
               ============================================================== */}
            {profileSubTab === "agenda" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
                {/* Left 6 Cols: Booking Availability + Travel Radar */}
                <div className="lg:col-span-6 space-y-space-md">
                  {/* Booking Availability Box */}
                  <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center">
                        <span>Estado de Disponibilidad</span>
                        <FieldHint text="Controla el punto indicador verde y el mensaje de estado en el Hero y la barra inferior." />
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                          <span>Mensaje de estado</span>
                          <FieldHint text="Texto breve junto al indicador verde en el Hero." />
                        </label>
                        <input
                          type="text"
                          value={profile.bookingStatusText}
                          placeholder="Ej. DISPONIBLE SS27"
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              bookingStatusText: e.target.value,
                            })
                          }
                          className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-label-sm uppercase text-secondary mb-1 flex items-center">
                          <span>Ciudades base</span>
                          <FieldHint text="Mercados principales visibles en el Hero y en /medidas." />
                        </label>
                        <input
                          type="text"
                          value={profile.bookingLocation}
                          placeholder="Ej. BUENOS AIRES · MILÁN"
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              bookingLocation: e.target.value,
                            })
                          }
                          className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Radar de Disponibilidad & Viajes */}
                  <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                    <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      <span>Radar de Disponibilidad &amp; Viajes</span>
                      <FieldHint text="Muestra una píldora en el Hero, /medidas y /links con tu ciudad actual y próximo destino. Si Ciudad Actual queda vacía, se oculta." />
                    </span>

                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1">
                        Estado del Radar
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            {
                              id: "available",
                              label: "Disponible",
                              dot: "bg-emerald-500",
                            },
                            {
                              id: "on_set",
                              label: "En producción",
                              dot: "bg-amber-500",
                            },
                            {
                              id: "closed",
                              label: "Agenda cerrada",
                              dot: "bg-neutral-400",
                            },
                          ] as const
                        ).map((opt) => {
                          const currentStatus: AvailabilityStatus =
                            profile.availabilityStatus || "available";
                          const active = currentStatus === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setProfile({
                                  ...profile,
                                  availabilityStatus: opt.id,
                                })
                              }
                              className={`p-2 border text-left transition-colors flex items-center gap-2 cursor-pointer ${
                                active
                                  ? "border-primary bg-surface-container-low text-on-surface"
                                  : "border-outline-variant/35 text-on-surface-variant hover:text-on-surface"
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${opt.dot}`}
                              />
                              <span className="font-label-sm uppercase font-semibold truncate">
                                {opt.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-label-sm uppercase text-secondary mb-1">
                          Ciudad Actual
                        </label>
                        <input
                          type="text"
                          value={profile.currentCity || ""}
                          placeholder="Ej. Buenos Aires, AR"
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              currentCity: e.target.value,
                            })
                          }
                          className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-label-sm uppercase text-secondary mb-1">
                          Próximo Destino
                        </label>
                        <input
                          type="text"
                          value={profile.upcomingLocation || ""}
                          placeholder="Ej. Madrid, ES"
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              upcomingLocation: e.target.value,
                            })
                          }
                          className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-label-sm uppercase text-secondary mb-1">
                          Fechas del Viaje
                        </label>
                        <input
                          type="text"
                          value={profile.upcomingDates || ""}
                          placeholder="Ej. 10 – 18 Mar"
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              upcomingDates: e.target.value,
                            })
                          }
                          className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                        />
                      </div>
                    </div>

                    {Boolean(profile.currentCity?.trim()) && (
                      <div className="pt-1">
                        <AvailabilityRadarPill profile={profile} />
                      </div>
                    )}
                  </div>
                </div>

                {/* Right 6 Cols: Availability Calendar + Native Link-in-Bio */}
                <div className="lg:col-span-6 space-y-space-md">
                  {/* Mini Availability Calendar (/medidas) */}
                  <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center gap-1.5">
                        <CalendarDays className="w-4 h-4" />
                        <span>Calendario de disponibilidad</span>
                        <FieldHint text="Muestra mes actual y siguiente en /medidas. Al tocar un día libre, las agencias pueden proponerte booking por WhatsApp o Email." />
                      </span>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(profile.showAvailabilityCalendar)}
                        onClick={() =>
                          setProfile({
                            ...profile,
                            showAvailabilityCalendar:
                              !profile.showAvailabilityCalendar,
                          })
                        }
                        className="inline-flex items-center gap-2 shrink-0 cursor-pointer"
                      >
                        <span className="font-label-sm uppercase text-on-surface-variant">
                          {profile.showAvailabilityCalendar
                            ? "Visible"
                            : "Oculto"}
                        </span>
                        <span
                          className={`w-9 h-4.5 rounded-full relative transition-colors ${
                            profile.showAvailabilityCalendar
                              ? "bg-primary"
                              : "bg-surface-container-highest"
                          }`}
                        >
                          <span
                            className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                              profile.showAvailabilityCalendar
                                ? "translate-x-4"
                                : "translate-x-0"
                            }`}
                          />
                        </span>
                      </button>
                    </div>

                    <AvailabilityCalendar
                      mode="admin"
                      busyDates={profile.busyDates || []}
                      onChangeBusyDates={(nextBusyDates) =>
                        setProfile({
                          ...profile,
                          busyDates: nextBusyDates,
                        })
                      }
                    />
                  </div>

                  {/* Native Link-in-Bio (/links) Custom Links & Quick Copy */}
                  <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center gap-1.5">
                        <Link2 className="w-4 h-4" />
                        <span>Link-in-Bio nativo (/links)</span>
                        <FieldHint text="Tarjeta vertical para Instagram/TikTok con Portfolio, Medidas, último álbum, WhatsApp y Email automáticos, más hasta 3 links extra." />
                      </span>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <Link
                          href="/links"
                          target="_blank"
                          className="font-label-sm uppercase text-on-surface hover:text-secondary underline underline-offset-4"
                        >
                          Ver /links ↗
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleCopyBioLink()}
                          className="px-2.5 py-1.5 bg-surface-container-low hover:bg-surface-container border border-outline-variant/45 font-label-sm uppercase tracking-wider text-on-surface cursor-pointer inline-flex items-center gap-1.5"
                        >
                          {copiedBioLink ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span>¡Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Link2 className="w-3.5 h-3.5" />
                              <span>Copiar Link-in-Bio (/links)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="font-label-sm uppercase text-secondary">
                          Links Extra ({(profile.customLinks || []).length}/3)
                        </span>
                        {(profile.customLinks || []).length < 3 && (
                          <button
                            type="button"
                            onClick={() => {
                              const current: CustomBioLink[] = Array.isArray(
                                profile.customLinks
                              )
                                ? profile.customLinks
                                : [];
                              if (current.length >= 3) return;
                              setProfile({
                                ...profile,
                                customLinks: [
                                  ...current,
                                  {
                                    _key: `link-${Date.now()}`,
                                    label: "",
                                    url: "",
                                  },
                                ],
                              });
                            }}
                            className="font-label-sm uppercase text-on-surface hover:text-secondary inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>+ Agregar link extra</span>
                          </button>
                        )}
                      </div>

                      {(profile.customLinks || []).length === 0 ? (
                        <p className="text-xs text-on-surface-variant bg-surface-container-low/40 border border-outline-variant/25 px-3 py-2">
                          Sin links extra opcionales (podés sumar prensa, agencia madre o TikTok).
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {(profile.customLinks || []).map((item, idx) => (
                            <div
                              key={item._key || `custom-link-${idx}`}
                              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-surface-container-low/50 border border-outline-variant/30 p-2"
                            >
                              <input
                                type="text"
                                value={item.label}
                                placeholder="Etiqueta (ej. Nota en Vogue)"
                                onChange={(e) => {
                                  const next = [...(profile.customLinks || [])];
                                  next[idx] = {
                                    ...next[idx],
                                    label: e.target.value,
                                  };
                                  setProfile({ ...profile, customLinks: next });
                                }}
                                className="sm:col-span-5 bg-surface border border-outline-variant/40 focus:border-primary px-2.5 py-1.5 font-body-md text-on-surface outline-none"
                              />
                              <input
                                type="text"
                                value={item.url}
                                placeholder="https://..."
                                onChange={(e) => {
                                  const next = [...(profile.customLinks || [])];
                                  next[idx] = {
                                    ...next[idx],
                                    url: e.target.value,
                                  };
                                  setProfile({ ...profile, customLinks: next });
                                }}
                                className="sm:col-span-6 bg-surface border border-outline-variant/40 focus:border-primary px-2.5 py-1.5 font-body-md text-on-surface outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = (
                                    profile.customLinks || []
                                  ).filter((_, i) => i !== idx);
                                  setProfile({ ...profile, customLinks: next });
                                }}
                                title="Eliminar link"
                                className="sm:col-span-1 p-1.5 text-on-surface-variant hover:text-error flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                SUB-TAB 4: SISTEMA (Almacenamiento 100GB, Backup .JSON y Zona Dev)
               ============================================================== */}
            {profileSubTab === "sistema" && (
              <div className="max-w-4xl space-y-space-md">
                {/* Storage Progress Card */}
                <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Database
                        className="w-4 h-4 text-secondary"
                        strokeWidth={1.6}
                      />
                      <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center">
                        <span>Almacenamiento Disponible</span>
                        <FieldHint text="Capacidad total incluida para tus fotografías en alta resolución y clips de video." />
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
                    const usedBytes = storageStats?.usedBytes ?? 0;
                    const usedMb = storageStats?.usedMB ?? 0;
                    const usedGb = storageStats?.usedGB ?? 0;
                    const limitGb = storageStats?.limitGB ?? 100;
                    const availGb = Math.max(
                      0,
                      Number((limitGb - usedGb).toFixed(2))
                    );
                    const totalFiles =
                      (storageStats?.photosCount ?? 0) +
                      (storageStats?.videosCount ?? 0);
                    const hasAnyAsset = usedBytes > 0 || totalFiles > 0;
                    const visualWidthPct = loadingStorage
                      ? 0
                      : hasAnyAsset
                        ? Math.max(2.5, Math.min(100, pct))
                        : 0;

                    const usedFormatted =
                      usedMb >= 1000
                        ? `${usedGb} GB`
                        : usedBytes > 0 && usedMb < 0.1
                          ? `${Math.max(1, Math.round(usedBytes / 1000))} KB`
                          : usedMb >= 10
                            ? `${Math.round(usedMb)} MB`
                            : `${Number(usedMb.toFixed(2))} MB`;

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
                              width: `${visualWidthPct}%`,
                            }}
                            className={`h-full ${barColorClass} transition-all duration-1000 ease-out`}
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
                          <span>
                            <strong className="text-on-surface">
                              {usedFormatted} / {limitGb} GB usados
                            </strong>{" "}
                            ({availGb} GB libres)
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

                {/* 1-Click Backup Card (Separate from Developer Zone) */}
                <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      <FileJson className="w-4 h-4 text-secondary" />
                      <span className="font-label-caps uppercase tracking-widest text-secondary">
                        Copia de seguridad
                      </span>
                      <FieldHint text="Descargá o restaurá en 1 clic tu perfil, medidas, diseño y el orden/créditos de todos tus álbumes en formato .JSON." />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={exportingBackup || importingBackup}
                        onClick={() => void handleExportBackup()}
                        className="px-3.5 py-2.5 bg-surface-container-low hover:bg-surface-container border border-outline-variant/45 font-label-caps uppercase tracking-wider text-on-surface cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {exportingBackup ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>Exportar respaldo (.JSON)</span>
                      </button>

                      <button
                        type="button"
                        disabled={exportingBackup || importingBackup}
                        onClick={() => backupFileInputRef.current?.click()}
                        className="px-3.5 py-2.5 bg-surface-container-low hover:bg-surface-container border border-outline-variant/45 font-label-caps uppercase tracking-wider text-on-surface cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Importar respaldo (.JSON)</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Developer-Only Zone: Appearance Lock & Full Template Reset */}
                {isDeveloper && (
                  <div className="border border-red-500/35 bg-surface-container-lowest p-space-md space-y-4">
                    {/* Appearance Client Lock Switch */}
                    <div className="flex items-center justify-between gap-4 pb-3.5 border-b border-outline-variant/25">
                      <div className="space-y-0.5">
                        <span className="font-label-caps uppercase tracking-widest text-on-surface flex items-center gap-1.5">
                          <Lock
                            className="w-3.5 h-3.5 text-secondary"
                            strokeWidth={1.8}
                          />
                          <span>Bloquear pestaña Apariencia para clientes</span>
                        </span>
                        <p className="text-xs text-neutral-400">
                          Si lo activás, ningún otro correo en ALLOWED_EMAILS verá ni podrá modificar la identidad visual; vos siempre tendrás acceso.
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        disabled={togglingAppearanceLock}
                        aria-checked={appearance.lockAppearanceForClients}
                        onClick={() => void handleToggleAppearanceLock()}
                        className="inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        <span className="font-label-sm uppercase text-on-surface-variant">
                          {appearance.lockAppearanceForClients
                            ? "Bloqueada"
                            : "Abierta"}
                        </span>
                        <span
                          className={`w-9 h-4.5 rounded-full relative transition-colors ${
                            appearance.lockAppearanceForClients
                              ? "bg-primary"
                              : "bg-surface-container-highest"
                          }`}
                        >
                          <span
                            className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                              appearance.lockAppearanceForClients
                                ? "translate-x-4"
                                : "translate-x-0"
                            }`}
                          />
                        </span>
                      </button>
                    </div>

                    {/* Full Template Reset */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
                      <div className="space-y-1 max-w-xl">
                        <span className="font-label-caps uppercase tracking-widest text-red-600 dark:text-red-400 flex items-center gap-1.5">
                          <AlertTriangle
                            className="w-3.5 h-3.5"
                            strokeWidth={1.8}
                          />
                          <span>Zona de Desarrollador — Resetear Plantilla</span>
                        </span>
                        <p className="text-xs text-neutral-400 leading-relaxed">
                          Visible exclusivamente para tu cuenta de desarrollador ({userEmail}). Elimina todos los álbumes, perfil, medidas, apariencia, métricas y archivos subidos para entregar la plantilla limpia en cero.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setResetConfirmInput("");
                          setResetModalOpen(true);
                        }}
                        className="px-space-md py-3 border border-red-500/60 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white transition-colors font-label-caps uppercase tracking-wider shrink-0 cursor-pointer"
                      >
                        Borrar todo y dejar web vacía
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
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

        const rawFileSegment = imageUrl.split("/").pop()?.split("?")[0] || "";
        let decodedFileSegment = rawFileSegment;
        try {
          decodedFileSegment = decodeURIComponent(rawFileSegment);
        } catch {
          // keep rawFileSegment if malformed URI component
        }
        const fileName =
          focalModalTarget.type === "albumPhoto" &&
          titleLabel === "Fotografía del Álbum" &&
          decodedFileSegment
            ? decodedFileSegment
            : decodedFileSegment && !titleLabel.includes(decodedFileSegment)
              ? `${titleLabel} · ${decodedFileSegment}`
              : titleLabel;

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
              className="overflow-hidden w-full max-w-2xl bg-surface-container-lowest border border-outline-variant/50 p-space-md space-y-space-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="font-label-caps uppercase text-secondary tracking-widest block">
                    Selector de Punto Focal (Hotspot)
                  </span>
                  <h3
                    title={fileName}
                    className="font-headline-md text-on-surface truncate"
                  >
                    {fileName}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Hacé clic sobre el rostro o centro de interés para evitar que se recorte en tarjetas y grillas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFocalModalTarget(null)}
                  className="shrink-0 text-on-surface-variant hover:text-on-surface p-1 cursor-pointer"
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
                Esta acción eliminará el álbum del catálogo publicado. No se
                puede deshacer.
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

      {/* Backup Import Confirmation Modal */}
      {pendingBackupImport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar restauración de copia de seguridad"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !importingBackup && setPendingBackupImport(null)}
        >
          <div
            className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/50 p-space-md space-y-space-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <span className="font-label-caps uppercase text-secondary tracking-widest flex items-center gap-1.5 mb-1">
                <FileJson className="w-4 h-4" strokeWidth={1.7} />
                <span>RESTAURAR COPIA DE SEGURIDAD</span>
              </span>
              <h3 className="font-headline-md text-on-surface">
                ¿Importar respaldo y actualizar datos?
              </h3>
              <p className="font-body-md text-on-surface-variant mt-2 leading-relaxed">
                Se sobrescribirán los textos de tu perfil y los metadatos de{" "}
                <strong className="text-on-surface">
                  {pendingBackupImport.albumsCount} álbum(es)
                </strong>{" "}
                desde{" "}
                <strong className="text-on-surface break-all">
                  {pendingBackupImport.fileName}
                </strong>
                . Tus fotos y videos ya subidos se conservan intactos.
              </p>
            </div>

            <div className="flex items-center justify-end gap-space-sm pt-1">
              <button
                type="button"
                disabled={importingBackup}
                onClick={() => setPendingBackupImport(null)}
                className="px-space-md py-2.5 bg-surface-container-low text-on-surface font-label-caps uppercase cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={importingBackup}
                onClick={() => void handleConfirmImportBackup()}
                className="px-space-md py-2.5 bg-primary hover:bg-secondary text-on-primary hover:text-on-secondary font-label-caps uppercase cursor-pointer inline-flex items-center gap-2 disabled:opacity-50 transition-colors"
              >
                {importingBackup && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>
                  {importingBackup
                    ? "Importando..."
                    : "Confirmar e Importar"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Developer-Only Full Reset Confirmation Modal */}
      {isDeveloper && resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar reseteo completo de plantilla"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !resettingPortfolio && setResetModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface-container-lowest border border-red-500/50 p-space-md space-y-space-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <span className="font-label-caps uppercase text-red-600 dark:text-red-400 tracking-widest flex items-center gap-1.5 mb-1">
                <AlertTriangle className="w-4 h-4" strokeWidth={1.8} />
                <span>ACCIÓN IRREVERSIBLE · DESARROLLADOR</span>
              </span>
              <h3 className="font-headline-md text-on-surface">
                Resetear Portfolio a Cero
              </h3>
              <p className="font-body-md text-on-surface-variant mt-2 leading-relaxed">
                Se eliminarán todos los álbumes, textos de perfil, medidas, analíticas y el 100% de las fotos y videos almacenados en Sanity Assets.
              </p>
            </div>

            <div>
              <label className="block font-label-sm uppercase text-on-surface-variant mb-1.5">
                Escribí exactamente{" "}
                <strong className="text-on-surface">BORRAR TODO</strong> para habilitar:
              </label>
              <input
                type="text"
                autoFocus
                disabled={resettingPortfolio}
                value={resetConfirmInput}
                onChange={(e) => setResetConfirmInput(e.target.value)}
                placeholder="BORRAR TODO"
                className="w-full bg-surface-container-low border border-outline-variant/60 focus:border-red-500 px-3 py-2.5 font-label-caps tracking-widest text-on-surface outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-space-sm pt-1">
              <button
                type="button"
                disabled={resettingPortfolio}
                onClick={() => {
                  setResetModalOpen(false);
                  setResetConfirmInput("");
                }}
                className="px-space-md py-2.5 bg-surface-container-low text-on-surface font-label-caps uppercase cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={
                  resetConfirmInput !== "BORRAR TODO" || resettingPortfolio
                }
                onClick={() => void handleExecuteDeveloperReset()}
                className="px-space-md py-2.5 bg-red-600 hover:bg-red-700 text-white font-label-caps uppercase cursor-pointer inline-flex items-center gap-2 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                {resettingPortfolio && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>
                  {resettingPortfolio
                    ? "Vaciando Sanity..."
                    : "Confirmar y Vaciar"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Interactive User Guide Modal */}
      <AdminGuideModal
        isOpen={guideOpen}
        onClose={() => setGuideOpen(false)}
        appearanceLocked={Boolean(appearance.lockAppearanceForClients)}
        onNavigateTab={(targetTab) => {
          if (targetTab === "appearance" && !canSeeAppearanceTab) return;
          setActiveTab(targetTab);
        }}
      />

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
