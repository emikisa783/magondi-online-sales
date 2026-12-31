export interface BannerSlide {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  imageUrl: string;
  ctaLabel: string;
  targetCategory: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  subtitle: string;
  imageUrl: string;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  category: string;
  priceUgx: number;
  salePriceUgx?: number | null;
  flashDealEndsAt?: string | null; // ISO timestamp for live countdown
  isTrending?: boolean;
  stockQuantity: number;
  material?: string;
  sizes: string[];
  colors: string[];
  imageUrl: string;
  galleryImages?: string[];
  createdAt?: string;
}

export interface CartItem {
  product: Product;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

export interface DeliveryLocation {
  lat: number;
  lng: number;
  label: string;
  mapUrl: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  provider: 'email' | 'google';
  avatarUrl?: string;
  savedLocation?: DeliveryLocation;
  savedNotes?: string;
  createdAt: string;
}

export interface OrderHistoryItem {
  id: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  deliveryLocation: string;
  mapUrl?: string | null;
  itemsSummary: string;
  totalUgx: number;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  whatsappNumber: string;
  tagline: string;
  deliveryNote: string;
  district: string;
  physicalAddress: string;
  supportEmail: string;
  termsText: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radiusKm: number;
  feeUgx: number;
}

export interface CustomerPinRequest {
  id: string;
  customerName: string;
  customerPhone: string;
  label: string;
  lat: number;
  lng: number;
  mapUrl: string;
  inRange: boolean;
  assigned: boolean;
  createdAt: string;
}
