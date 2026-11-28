"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CloudUpload,
  Edit3,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  User,
  X,
} from "lucide-react";
import { EditorialImage } from "./EditorialImage";
import { ThemeToggle } from "./ThemeToggle";
import { siteConfig } from "@/lib/siteConfig";
import type {
  AgencyItem,
  AlbumCategory,
  AlbumData,
  AlbumPhoto,
  ProfileData,
} from "@/lib/types";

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
    location: "París, FR",
    client: "",
    usage: "Editorial / Global",
    description: "",
    credits: {
      photography: "",
      styling: "",
      makeup: "",
      artDirection: "",
    },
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
  const [selectedPhotoKey, setSelectedPhotoKey] = useState<string | null>(null);
  const [dragPhotoIdx, setDragPhotoIdx] = useState<number | null>(null);
  const [isDropActive, setIsDropActive] = useState(false);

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
  const editorPanelRef = useRef<HTMLElement | null>(null);

  const showToast = (message: string, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3400);
  };

  // Filtered albums for live search
  const filteredAlbums = albums.filter((album) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const categoryLabel =
      siteConfig.categoryLabels[album.category]?.toLowerCase() || "";
    return (
      album.title.toLowerCase().includes(q) ||
      album.category.toLowerCase().includes(q) ||
      categoryLabel.includes(q) ||
      album.year.toLowerCase().includes(q) ||
      album.location.toLowerCase().includes(q)
    );
  });

  const publishedCount = albums.filter((a) => a.isVisible).length;
  const totalPhotosCount = albums.reduce((sum, a) => sum + a.photos.length, 0);

  // Upload helper to /api/admin/upload
  const uploadSingleFile = async (file: File) => {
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
      for (let i = 0; i < list.length; i++) {
        setUploadingStatus(
          `Subiendo fotografía ${i + 1} de ${list.length} a Sanity Assets...`
        );
        const { assetId, url } = await uploadSingleFile(list[i]);
        const cleanName = list[i].name.replace(/\.[^/.]+$/, "");
        uploadedPhotos.push({
          _key: `photo-${Date.now()}-${i}`,
          imageUrl: url,
          image: {
            _type: "image",
            asset: { _ref: assetId, _id: assetId, url },
          },
          caption: cleanName || `Toma ${editingAlbum.photos.length + i + 1}`,
          tag: "Editorial · Hi-Res",
          isCover: editingAlbum.photos.length === 0 && i === 0,
        });
      }

      setEditingAlbum((prev) => {
        if (!prev) return prev;
        const nextPhotos = [...prev.photos, ...uploadedPhotos];
        const nextCover =
          nextPhotos.find((p) => p.isCover)?.imageUrl ||
          prev.coverImageUrl ||
          nextPhotos[0]?.imageUrl ||
          "";
        return {
          ...prev,
          coverImageUrl: nextCover,
          photos: nextPhotos,
        };
      });

      showToast(`${uploadedPhotos.length} fotografía(s) cargadas en Sanity`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error al subir fotografías.",
        true
      );
    } finally {
      setUploadingStatus(null);
    }
  };

  // Toggle visibility switch in real time
  const handleToggleVisibility = async (album: AlbumData) => {
    const nextVisible = !album.isVisible;
    setTogglingId(album._id);

    // Optimistic update
    setAlbums((prev) =>
      prev.map((a) =>
        a._id === album._id ? { ...a, isVisible: nextVisible } : a
      )
    );
    if (editingAlbum?._id === album._id) {
      setEditingAlbum((prev) =>
        prev ? { ...prev, isVisible: nextVisible } : prev
      );
    }

    try {
      const res = await fetch("/api/admin/albums", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _id: album._id,
          isVisible: nextVisible,
          slug: album.slug,
          fallbackAlbum: album,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo actualizar visibilidad.");
      }
      showToast(
        nextVisible ? `Álbum "${album.title}" visible` : `Álbum "${album.title}" oculto`
      );
      router.refresh();
    } catch (err) {
      // Revert optimistic update
      setAlbums((prev) =>
        prev.map((a) =>
          a._id === album._id ? { ...a, isVisible: album.isVisible } : a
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
    setUploadingStatus(
      `Subiendo foto ${target === "hero" ? "Hero" : "Polaroid"} a Sanity...`
    );
    try {
      const { assetId, url } = await uploadSingleFile(file);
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
      showToast("Fotografía subida correctamente. Guardá el perfil para publicar.");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error al subir imagen.",
        true
      );
    } finally {
      setUploadingStatus(null);
    }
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
                    {publishedCount} álbumes publicados
                  </span>{" "}
                  · {totalPhotosCount} fotografías en alta resolución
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
                  filteredAlbums.map((album) => {
                    const isSelected = editingAlbum?._id === album._id;
                    const categoryLabel =
                      siteConfig.categoryLabels[album.category] ||
                      album.category;

                    return (
                      <article
                        key={album._id}
                        className={`bg-surface-container-lowest p-space-md border transition-all duration-200 ${
                          isSelected
                            ? "border-primary"
                            : "border-outline-variant/30 hover:border-outline"
                        } ${!album.isVisible ? "opacity-80" : ""}`}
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
                              />
                            )}
                            {album.isVisible ? (
                              <span className="absolute top-2 left-2 bg-primary text-on-primary font-label-sm px-1.5 py-0.5 tracking-widest uppercase">
                                Portada
                              </span>
                            ) : (
                              <div className="absolute inset-0 bg-surface-container-highest/65 flex items-center justify-center">
                                <span className="font-label-caps text-on-surface bg-surface-container-lowest/95 px-2.5 py-1 uppercase tracking-widest">
                                  Oculto
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Card Info & Switch */}
                          <div className="flex-1 flex flex-col justify-between w-full py-0.5">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-label-caps text-secondary tracking-widest uppercase">
                                  {categoryLabel} · {album.year}
                                </span>

                                {/* Real-time Visible / Oculto Switch */}
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={album.isVisible}
                                  disabled={togglingId === album._id}
                                  onClick={() => handleToggleVisibility(album)}
                                  className="inline-flex items-center gap-2 cursor-pointer select-none disabled:opacity-50"
                                >
                                  <span
                                    className={`font-label-sm uppercase tracking-wider ${
                                      album.isVisible
                                        ? "text-on-surface"
                                        : "text-on-surface-variant"
                                    }`}
                                  >
                                    {album.isVisible ? "Visible" : "Oculto"}
                                  </span>
                                  <span
                                    className={`w-9 h-4.5 rounded-full relative transition-colors ${
                                      album.isVisible
                                        ? "bg-primary"
                                        : "bg-surface-container-highest"
                                    }`}
                                  >
                                    <span
                                      className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                                        album.isVisible
                                          ? "translate-x-4"
                                          : "translate-x-0"
                                      }`}
                                    />
                                  </span>
                                </button>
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
                            <div className="flex items-center justify-between pt-space-sm mt-space-md border-t border-outline-variant/25">
                              <span className="font-label-sm text-on-surface-variant uppercase tracking-wider">
                                /{album.slug}
                              </span>

                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAlbum(album);
                                    setOriginalSlug(album.slug);
                                    setSelectedPhotoKey(null);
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
                                  onClick={() => setAlbumToDelete(album)}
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
                  })
                )}
              </div>

              {/* Right Docked Editor Panel */}
              <aside
                ref={editorPanelRef}
                className="w-full lg:w-5/12 lg:sticky lg:top-20 bg-surface-container-lowest border border-outline-variant/40 flex flex-col"
              >
                {editingAlbum ? (
                  <>
                    {/* Panel Header */}
                    <div className="flex items-center justify-between px-space-md py-space-sm bg-surface-container-low border-b border-outline-variant/25">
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

                    {/* Scrollable Form & Media Area */}
                    <div className="p-space-md space-y-space-md overflow-y-auto max-h-[calc(100vh-14rem)]">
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
                            placeholder="Ej: Campaña Otoño / Invierno"
                            className="w-full bg-surface-container-low/70 focus:bg-surface-container-low border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none transition-colors"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-label-caps uppercase text-secondary mb-1">
                              Categoría
                            </label>
                            <div className="relative">
                              <select
                                value={editingAlbum.category}
                                onChange={(e) =>
                                  setEditingAlbum({
                                    ...editingAlbum,
                                    category: e.target.value as AlbumCategory,
                                  })
                                }
                                className="w-full appearance-none bg-surface-container-low/70 focus:bg-surface-container-low border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none cursor-pointer"
                              >
                                <option value="campanas">Campañas</option>
                                <option value="editorial">Editorial</option>
                                <option value="pasarela">Pasarela</option>
                                <option value="digitals">
                                  Digitals / Polas
                                </option>
                              </select>
                              <ChevronDown className="w-4 h-4 absolute right-2.5 top-2.5 text-on-surface-variant pointer-events-none" />
                            </div>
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
                              placeholder="París, FR"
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
                              placeholder="Maison V. / Vogue"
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
                              className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                            />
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
                            placeholder="Narrativa editorial de la serie..."
                            className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none resize-none"
                          />
                        </div>
                      </div>

                      {/* Drag & Drop Multi-Upload Zone */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="font-label-caps uppercase text-secondary">
                            Carga de Fotografías
                          </label>
                          <span className="font-label-sm text-on-surface-variant">
                            {editingAlbum.photos.length} fotografías en álbum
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
                                Formatos aceptados: JPG, PNG, WEBP (Hasta 25MB)
                              </p>
                            </>
                          )}
                        </div>
                      </div>

                      {/* 4-Column Thumbnail Grid with Cover, Reorder & Delete */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-label-caps uppercase tracking-wider text-on-surface">
                            Fotografías del Álbum
                          </span>
                          <span className="font-label-sm text-on-surface-variant">
                            Arrastrá o usá flechas para reordenar
                          </span>
                        </div>

                        {editingAlbum.photos.length === 0 ? (
                          <p className="font-body-md text-on-surface-variant py-4 text-center bg-surface-container-low">
                            Aún no hay fotografías en este álbum.
                          </p>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {editingAlbum.photos.map((photo, idx) => (
                              <div
                                key={photo._key}
                                draggable
                                onDragStart={() => setDragPhotoIdx(idx)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => {
                                  if (
                                    dragPhotoIdx !== null &&
                                    dragPhotoIdx !== idx
                                  ) {
                                    handleMovePhoto(dragPhotoIdx, idx);
                                  }
                                  setDragPhotoIdx(null);
                                }}
                                onClick={() =>
                                  setSelectedPhotoKey((prev) =>
                                    prev === photo._key ? null : photo._key
                                  )
                                }
                                className={`relative group aspect-[3/4] bg-surface-container overflow-hidden border cursor-pointer ${
                                  selectedPhotoKey === photo._key
                                    ? "border-primary ring-1 ring-primary"
                                    : "border-outline-variant/30"
                                }`}
                              >
                                <EditorialImage
                                  src={photo.imageUrl}
                                  alt={photo.caption}
                                  fill
                                  sizes="120px"
                                  className="object-cover"
                                />

                                {photo.isCover && (
                                  <div className="absolute top-1.5 left-1.5 z-10 bg-primary text-on-primary font-label-sm px-1.5 py-0.5 uppercase flex items-center gap-1">
                                    <span>★</span>
                                    <span>Portada</span>
                                  </div>
                                )}

                                {/* Hover Controls */}
                                <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-1.5 z-20">
                                  <div className="flex items-center justify-between">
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
                                          idx === editingAlbum.photos.length - 1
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

                                  {!photo.isCover && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMarkPhotoAsCover(photo._key);
                                      }}
                                      className="bg-white text-[#0a0a0a] font-label-sm uppercase py-1 px-1 text-center hover:bg-neutral-200 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                    >
                                      <Star className="w-2.5 h-2.5" />
                                      <span>Portada</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Selected Photo Quick Caption/Tag Editor */}
                        {selectedPhoto && (
                          <div className="bg-surface-container-low p-3 border border-outline-variant/40 grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2">
                            <div>
                              <label className="block font-label-sm uppercase text-secondary mb-1">
                                Pie de Toma seleccionada
                              </label>
                              <input
                                type="text"
                                value={selectedPhoto.caption}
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
                              <label className="block font-label-sm uppercase text-secondary mb-1">
                                Etiqueta técnica
                              </label>
                              <input
                                type="text"
                                value={selectedPhoto.tag}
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
                        )}
                      </div>
                    </div>

                    {/* Panel Footer */}
                    <div className="p-space-md bg-surface-container-lowest border-t border-outline-variant/30 flex items-center justify-end gap-space-sm mt-auto">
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
                        Foto Hero (Home 88vh)
                      </span>
                      <div className="relative aspect-[3/4] bg-surface-container overflow-hidden border border-outline-variant/30">
                        {profile.heroImageUrl && (
                          <EditorialImage
                            src={profile.heroImageUrl}
                            alt="Hero Preview"
                            fill
                            sizes="240px"
                            className="object-cover"
                          />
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
                            className="object-cover object-top"
                          />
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
                      Texto Ticker Booking (Home)
                    </label>
                    <input
                      type="text"
                      value={profile.bookingStatusText}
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
                    <label className="block font-label-sm uppercase text-secondary mb-1">
                      Ubicación / Etiqueta (/medidas)
                    </label>
                    <input
                      type="text"
                      value={profile.bookingLocation}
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
                        onChange={(e) =>
                          setProfile({ ...profile, name: e.target.value })
                        }
                        className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1">
                        Tagline / Subtítulo Hero
                      </label>
                      <input
                        type="text"
                        value={profile.tagline}
                        onChange={(e) =>
                          setProfile({ ...profile, tagline: e.target.value })
                        }
                        className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-label-sm uppercase text-secondary mb-1">
                      Especialidades (separadas por coma)
                    </label>
                    <input
                      type="text"
                      value={specialtiesText}
                      onChange={(e) => setSpecialtiesText(e.target.value)}
                      placeholder="EDITORIAL, PASARELA, CAMPAÑAS, DIRECT"
                      className="w-full bg-surface-container-low/70 border-b border-outline-variant focus:border-primary px-3 py-2 font-body-md text-on-surface outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-label-sm uppercase text-secondary mb-1">
                      Biografía Editorial
                    </label>
                    <textarea
                      rows={4}
                      value={profile.bio}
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
                        { key: "height", label: "Altura" },
                        { key: "bust", label: "Busto" },
                        { key: "waist", label: "Cintura" },
                        { key: "hips", label: "Cadera" },
                        { key: "shoes", label: "Calzado" },
                        { key: "eyes", label: "Ojos" },
                        { key: "hair", label: "Pelo" },
                      ] as const
                    ).map((field) => (
                      <div key={field.key}>
                        <label className="block font-label-sm uppercase text-secondary mb-1">
                          {field.label}
                        </label>
                        <input
                          type="text"
                          value={profile.measurements[field.key]}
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
                        WhatsApp (Ej: 54911...)
                      </label>
                      <input
                        type="text"
                        value={profile.contact.whatsapp}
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
