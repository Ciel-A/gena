export const PROFILE_QUERY = `*[_type == "profile"][0]{
  _id,
  name,
  tagline,
  specialties,
  bio,
  availableForBooking,
  bookingStatusText,
  bookingLocation,
  "heroImageUrl": coalesce(heroImage.asset->url, heroImageUrlFallback),
  heroImage {
    asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
    hotspot,
    alt
  },
  heroFocalX,
  heroFocalY,
  "polaroidImageUrl": coalesce(polaroidImage.asset->url, polaroidImageUrlFallback),
  polaroidImage {
    asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
    hotspot,
    alt
  },
  polaroidFocalX,
  polaroidFocalY,
  measurements,
  agencies[]{ _key, city, agencyName },
  quote,
  contact,
  compCardPhotos,
  "walkVideoUrl": coalesce(walkVideoFile.asset->url, walkVideoUrl),
  "walkVideoAsset": walkVideoFile {
    asset->{ _id, url, mimeType, size }
  },
  walkVideoLabel,
  currentCity,
  availabilityStatus,
  upcomingLocation,
  upcomingDates,
  customLinks[]{ _key, label, url },
  busyDates,
  showAvailabilityCalendar
}`;

const ALBUM_BASE_PROJECTION = `
  _id,
  _updatedAt,
  title,
  "slug": slug.current,
  category,
  year,
  location,
  client,
  usage,
  description,
  credits,
  visibility,
  isVisible,
  order,
  views,
  allowDownload,
  "hasPassword": defined(accessPassword) && accessPassword != "",
  protectImages,
  watermarkText,
  "coverImageUrl": coalesce(coverImage.asset->url, coverImageUrlFallback, photos[isCover == true][0].image.asset->url, photos[0].image.asset->url, photos[0].externalUrl),
  coverImage {
    asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
    hotspot
  },
  photos[]{
    _key,
    mediaType,
    caption,
    tag,
    isCover,
    focalX,
    focalY,
    "imageUrl": coalesce(image.asset->url, externalUrl),
    image {
      asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
      hotspot
    },
    "videoUrl": coalesce(videoAsset.asset->url, videoUrl),
    videoAsset {
      asset->{ _id, url, mimeType, size }
    }
  }
`;

export const PUBLIC_ALBUMS_QUERY = `*[_type == "album" && (visibility == "public" || (!defined(visibility) && isVisible != false))] | order(order asc, _createdAt desc) {${ALBUM_BASE_PROJECTION}}`;

export const ALL_ALBUMS_ADMIN_QUERY = `*[_type == "album"] | order(order asc, _createdAt desc) {
  accessPassword,
  ${ALBUM_BASE_PROJECTION}
}`;

export const ALBUM_BY_SLUG_QUERY = `*[_type == "album" && slug.current == $slug][0] {${ALBUM_BASE_PROJECTION}}`;

export const SITE_APPEARANCE_QUERY = `*[_type == "siteAppearance"][0]{
  presetId,
  fontPair,
  palette,
  defaultMode,
  allowThemeToggle,
  accentColor,
  heroLayout,
  gridStyle,
  cardRatio,
  density,
  radius,
  hoverEffect,
  showCardMeta,
  filmGrain,
  glassSurfaces,
  ambilightGlow,
  lockAppearanceForClients
}`;
