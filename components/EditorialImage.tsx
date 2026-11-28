"use client";

import Image from "next/image";

interface EditorialImageProps {
  src?: string | null;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  priority?: boolean;
  sizes?: string;
  className?: string;
  emptyLabel?: string;
  style?: React.CSSProperties;
}

export function EditorialImage({
  src,
  alt,
  fill = false,
  width,
  height,
  priority = false,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  className = "",
  emptyLabel = "Archivo sin fotografía",
  style,
}: EditorialImageProps) {
  const trimmedSrc = src?.trim() || "";

  if (!trimmedSrc) {
    return (
      <div
        role="img"
        aria-label={alt || emptyLabel}
        className={`${
          fill ? "absolute inset-0 w-full h-full" : "w-full min-h-[240px]"
        } bg-surface-container flex flex-col items-center justify-center p-6 text-center select-none`}
      >
        <div className="w-8 h-px bg-outline-variant mb-2.5" />
        <span className="font-label-sm uppercase tracking-[0.2em] text-on-surface-variant">
          {emptyLabel}
        </span>
      </div>
    );
  }

  const isSanityCdn = trimmedSrc.includes("cdn.sanity.io");

  if (fill) {
    return (
      <Image
        src={trimmedSrc}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        unoptimized={!isSanityCdn}
        className={className}
        style={style}
      />
    );
  }

  return (
    <Image
      src={trimmedSrc}
      alt={alt}
      width={width || 1200}
      height={height || 1600}
      priority={priority}
      sizes={sizes}
      unoptimized={!isSanityCdn}
      className={className}
      style={style}
    />
  );
}

export default EditorialImage;
