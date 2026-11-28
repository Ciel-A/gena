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
    alt
  },
  "polaroidImageUrl": coalesce(polaroidImage.asset->url, polaroidImageUrlFallback),
  polaroidImage {
    asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } },
    alt
  },
  measurements,
  agencies[]{ _key, city, agencyName },
  quote,
  contact
}`;

export const PUBLIC_ALBUMS_QUERY = `*[_type == "album" && isVisible != false] | order(order asc, _createdAt desc) {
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
  isVisible,
  order,
  "coverImageUrl": coalesce(coverImage.asset->url, coverImageUrlFallback, photos[isCover == true][0].image.asset->url, photos[0].image.asset->url, photos[0].externalUrl),
  coverImage {
    asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } }
  },
  photos[]{
    _key,
    caption,
    tag,
    isCover,
    "imageUrl": coalesce(image.asset->url, externalUrl),
    image {
      asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } }
    }
  }
}`;

export const ALL_ALBUMS_ADMIN_QUERY = `*[_type == "album"] | order(order asc, _updatedAt desc) {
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
  isVisible,
  order,
  "coverImageUrl": coalesce(coverImage.asset->url, coverImageUrlFallback, photos[isCover == true][0].image.asset->url, photos[0].image.asset->url, photos[0].externalUrl),
  coverImage {
    asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } }
  },
  photos[]{
    _key,
    caption,
    tag,
    isCover,
    "imageUrl": coalesce(image.asset->url, externalUrl),
    image {
      asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } }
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
  isVisible,
  order,
  "coverImageUrl": coalesce(coverImage.asset->url, coverImageUrlFallback, photos[isCover == true][0].image.asset->url, photos[0].image.asset->url, photos[0].externalUrl),
  coverImage {
    asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } }
  },
  photos[]{
    _key,
    caption,
    tag,
    isCover,
    "imageUrl": coalesce(image.asset->url, externalUrl),
    image {
      asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } }
    }
  }
}`;
