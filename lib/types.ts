export type AlbumCategory = "editorial" | "campanas" | "pasarela" | "digitals";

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
  alt?: string;
  url?: string;
}

export interface AgencyItem {
  _key?: string;
  city: string;
  agencyName: string;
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
  polaroidImageUrl: string;
  polaroidImage?: SanityImageAssetRef;
  measurements: ModelMeasurements;
  agencies: AgencyItem[];
  quote: {
    text: string;
    source: string;
  };
  contact: ContactInfo;
}

export interface AlbumPhoto {
  _key: string;
  imageUrl: string;
  image?: SanityImageAssetRef;
  caption: string;
  tag: string;
  isCover?: boolean;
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
  isVisible: boolean;
  order: number;
  coverImageUrl: string;
  coverImage?: SanityImageAssetRef;
  photos: AlbumPhoto[];
}
