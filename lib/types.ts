export type AlbumCategory = string;

export type AlbumVisibility = "public" | "unlisted" | "private";

export type AvailabilityStatus = "available" | "on_set" | "closed";

export interface ShortlistItem {
  id: string;
  albumTitle: string;
  albumSlug: string;
  photoUrl: string;
  photoIndex: number;
  caption?: string;
}

export interface SanityImageAssetRef {
  _type?: "image";
  asset?: {
    _ref?: string;
    _id?: string;
    url?: string;
    metadata?: {
      lqip?: string;
      dimensions?: {
        width: number;
        height: number;
        aspectRatio: number;
      };
    };
  };
  hotspot?: {
    x: number;
    y: number;
    width?: number;
    height?: number;
  };
  alt?: string;
  url?: string;
}

export interface SanityFileAssetRef {
  _type?: "file";
  asset?: {
    _ref?: string;
    _id?: string;
    url?: string;
    mimeType?: string;
    size?: number;
  };
}

export interface AgencyItem {
  _key?: string;
  city: string;
  agencyName: string;
}

export interface CustomBioLink {
  _key?: string;
  label: string;
  url: string;
}

export interface ModelMeasurements {
  height: string;
  bust: string;
  waist: string;
  hips: string;
  shoes: string;
  eyes: string;
  hair: string;
}

export interface ContactInfo {
  email: string;
  whatsapp: string;
  instagram: string;
}

export interface ProfileData {
  _id: string;
  name: string;
  tagline: string;
  specialties: string[];
  bio: string;
  availableForBooking: boolean;
  bookingStatusText: string;
  bookingLocation: string;
  heroImageUrl: string;
  heroImage?: SanityImageAssetRef;
  heroFocalX?: number;
  heroFocalY?: number;
  polaroidImageUrl: string;
  polaroidImage?: SanityImageAssetRef;
  polaroidFocalX?: number;
  polaroidFocalY?: number;
  measurements: ModelMeasurements;
  agencies: AgencyItem[];
  quote: {
    text: string;
    source: string;
  };
  contact: ContactInfo;
  compCardPhotos: string[];
  walkVideoUrl?: string;
  walkVideoAsset?: SanityFileAssetRef;
  walkVideoLabel?: string;
  currentCity?: string;
  availabilityStatus?: AvailabilityStatus;
  upcomingLocation?: string;
  upcomingDates?: string;
  customLinks?: CustomBioLink[];
  busyDates?: string[];
  showAvailabilityCalendar?: boolean;
}

export interface AlbumPhoto {
  _key: string;
  mediaType?: "photo" | "video";
  imageUrl: string;
  image?: SanityImageAssetRef;
  videoUrl?: string;
  videoAsset?: SanityFileAssetRef;
  caption?: string;
  tag: string;
  isCover?: boolean;
  focalX?: number;
  focalY?: number;
  aspectRatio?: "3/4" | "4/5" | "4/3" | "16/10" | "9/16" | "1/1";
}

export interface AlbumCredits {
  photography: string;
  styling: string;
  makeup: string;
  artDirection: string;
}

export interface AlbumData {
  _id: string;
  _updatedAt?: string;
  title: string;
  slug: string;
  category: AlbumCategory;
  year: string;
  location: string;
  client: string;
  usage: string;
  description: string;
  credits: AlbumCredits;
  visibility: AlbumVisibility;
  isVisible: boolean;
  order: number;
  views?: number;
  allowDownload?: boolean;
  accessPassword?: string;
  hasPassword?: boolean;
  protectImages?: boolean;
  watermarkText?: string;
  coverImageUrl: string;
  coverVideoUrl?: string;
  coverImage?: SanityImageAssetRef;
  photos: AlbumPhoto[];
}
