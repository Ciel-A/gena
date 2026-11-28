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
  compCardPhotos
}`;

export const PUBLIC_ALBUMS_QUERY = `*[_type == "album" && (visibility == "public" || (!defined(visibility) && isVisible != false))] | order(order asc, _createdAt desc) {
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
  "coverImageUrl": coalesce(coverImage.asset->url, coverImageUrlFallback, photos[isCover == true][0].image.asset->url, photos[0].image.asset->url, photos[0].externalUrl),
  coverImage {
    asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
    hotspot
  },
  photos[]{
    _key,
    caption,
    tag,
    isCover,
    focalX,
    focalY,
    "imageUrl": coalesce(image.asset->url, externalUrl),
    image {
      asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
      hotspot
    }
  }
}`;

export const ALL_ALBUMS_ADMIN_QUERY = `*[_type == "album"] | order(order asc, _createdAt desc) {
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
  "coverImageUrl": coalesce(coverImage.asset->url, coverImageUrlFallback, photos[isCover == true][0].image.asset->url, photos[0].image.asset->url, photos[0].externalUrl),
  coverImage {
    asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
    hotspot
  },
  photos[]{
    _key,
    caption,
    tag,
    isCover,
    focalX,
    focalY,
    "imageUrl": coalesce(image.asset->url, externalUrl),
    image {
      asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
      hotspot
    }
  }
}`;

export const ALBUM_BY_SLUG_QUERY = `*[_type == "album" && slug.current == $slug][0] {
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
  "coverImageUrl": coalesce(coverImage.asset->url, coverImageUrlFallback, photos[isCover == true][0].image.asset->url, photos[0].image.asset->url, photos[0].externalUrl),
  coverImage {
    asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
    hotspot
  },
  photos[]{
    _key,
    caption,
    tag,
    isCover,
    focalX,
    focalY,
    "imageUrl": coalesce(image.asset->url, externalUrl),
    image {
      asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
      hotspot
    }
  }
}`;
