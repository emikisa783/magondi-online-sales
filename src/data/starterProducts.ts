import { BannerSlide, CategoryItem, Product, StoreSettings } from '../types';

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Magondi Online Sales',
  whatsappNumber: '256789952611',
  tagline: 'Quality Fashion, Footwear & Everyday Goods in Busia District',
  deliveryNote:
    'Fast delivery across Busia Town, Majanji, Dabani, Lumino & Busia Border. Order directly via WhatsApp!',
  district: 'Busia District, Eastern Uganda',
  physicalAddress: 'Main Street, Busia Town Council, Busia District',
  supportEmail: 'magondionlinesales@gmail.com',
  termsText:
    'All orders are confirmed via WhatsApp before dispatch. Cash on delivery or Mobile Money is accepted within Busia District. Items may be exchanged within 48 hours if unworn with original tags intact.',
};

export const STARTER_BANNERS: BannerSlide[] = [
  {
    id: 'slide-1',
    badge: 'NEW SEASON DROPS',
    title: 'Fresh Streetwear & Dresses in Busia',
    subtitle: 'Shop curated men’s jackets, women’s dresses, and sneakers — delivered straight to your pin.',
    imageUrl: './images/bomber-jacket.jpg',
    ctaLabel: 'Shop Men’s Wear',
    targetCategory: "Men's Wear",
  },
  {
    id: 'slide-2',
    badge: 'WOMEN’S COLLECTION',
    title: 'Effortless Elegance Every Day',
    subtitle: 'Ribbed knit dresses, handbags, and footwear tailored for comfort and style.',
    imageUrl: './images/midi-dress.jpg',
    ctaLabel: 'Shop Women’s Wear',
    targetCategory: "Women's Wear",
  },
  {
    id: 'slide-3',
    badge: 'FOOTWEAR & DEALS',
    title: 'Step Out in Crisp Classics',
    subtitle: 'Limited-time flash deals on sneakers and two-piece sets across Busia District.',
    imageUrl: './images/sneakers.jpg',
    ctaLabel: 'Shop Sneakers',
    targetCategory: 'Shoes & Sneakers',
  },
];

export const STARTER_CATEGORIES: CategoryItem[] = [
  { id: 'cat-1', name: "Men's Wear", subtitle: 'Jackets, Shirts & Sets', imageUrl: './images/bomber-jacket.jpg' },
  { id: 'cat-2', name: "Women's Wear", subtitle: 'Dresses & Tops', imageUrl: './images/midi-dress.jpg' },
  { id: 'cat-3', name: 'Shoes & Sneakers', subtitle: 'Casual & Sport', imageUrl: './images/sneakers.jpg' },
  { id: 'cat-4', name: 'Bags & Accessories', subtitle: 'Leather & Everyday', imageUrl: './images/crossbody-bag.jpg' },
  { id: 'cat-5', name: 'Other Goods', subtitle: 'Home & Lifestyle', imageUrl: './images/hoodie-set.jpg' },
];

const futureIso = (hoursAhead: number) =>
  new Date(Date.now() + hoursAhead * 3600 * 1000).toISOString();

export const STARTER_PRODUCTS: Product[] = [
  {
    id: 'starter-1',
    title: 'Olive & Noir Street Bomber Jacket',
    description:
      'Tailored heavyweight bomber with ribbed cuffs, smooth satin lining, and dual utility pockets. Available in multiple colors.',
    category: "Men's Wear",
    priceUgx: 145000,
    salePriceUgx: 115000,
    flashDealEndsAt: futureIso(18),
    isTrending: true,
    stockQuantity: 14,
    material: 'Heavyweight Cotton Twill & Satin Lining',
    sizes: ['M', 'L', 'XL', 'XXL'],
    colors: ['Olive Green', 'Jet Black', 'Navy Blue'],
    imageUrl: './images/bomber-jacket.jpg',
    galleryImages: ['./images/bomber-jacket.jpg', './images/hoodie-set.jpg'],
  },
  {
    id: 'starter-2',
    title: 'Terracotta Ribbed Knit Midi Dress',
    description:
      'Soft stretch-ribbed midi silhouette with mock neckline and flattering drape. Comfortable for work or weekend outings.',
    category: "Women's Wear",
    priceUgx: 120000,
    salePriceUgx: 92000,
    flashDealEndsAt: futureIso(12),
    isTrending: true,
    stockQuantity: 9,
    material: 'Breathable Ribbed Viscose Blend',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Terracotta', 'Espresso', 'Black'],
    imageUrl: './images/midi-dress.jpg',
    galleryImages: ['./images/midi-dress.jpg', './images/crossbody-bag.jpg'],
  },
  {
    id: 'starter-3',
    title: 'Court Classic White & Emerald Sneakers',
    description:
      'Full-grain synthetic leather upper with cushioned footbed and non-slip rubber cupsole for all-day comfort.',
    category: 'Shoes & Sneakers',
    priceUgx: 165000,
    salePriceUgx: 135000,
    flashDealEndsAt: futureIso(24),
    isTrending: true,
    stockQuantity: 18,
    material: 'PU Leather & Rubber Cupsole',
    sizes: ['39', '40', '41', '42', '43', '44'],
    colors: ['White / Green', 'Triple White', 'White / Navy'],
    imageUrl: './images/sneakers.jpg',
    galleryImages: ['./images/sneakers.jpg'],
  },
  {
    id: 'starter-4',
    title: 'Noir Calfskin Gold-Clasp Crossbody Bag',
    description:
      'Structured everyday crossbody with brushed gold push-lock hardware and adjustable shoulder strap.',
    category: 'Bags & Accessories',
    priceUgx: 110000,
    salePriceUgx: null,
    flashDealEndsAt: null,
    isTrending: false,
    stockQuantity: 7,
    material: 'Textured Vegan Leather',
    sizes: ['One Size'],
    colors: ['Black / Gold', 'Tan / Gold'],
    imageUrl: './images/crossbody-bag.jpg',
    galleryImages: ['./images/crossbody-bag.jpg'],
  },
  {
    id: 'starter-5',
    title: 'Heavyweight Charcoal Hoodie & Joggers Set',
    description:
      '420gsm fleece two-piece tracksuit with relaxed drop-shoulder hoodie and cuffed joggers. Breathable and warm.',
    category: "Men's Wear",
    priceUgx: 135000,
    salePriceUgx: 105000,
    flashDealEndsAt: null,
    isTrending: true,
    stockQuantity: 11,
    material: '420gsm Cotton Fleece',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['Charcoal', 'Heather Gray', 'Black'],
    imageUrl: './images/hoodie-set.jpg',
    galleryImages: ['./images/hoodie-set.jpg', './images/bomber-jacket.jpg'],
  },
];

export const formatUgx = (amount: number) =>
  `UGX ${amount.toLocaleString('en-UG')}`;

export const sanitizePhoneForWa = (raw: string) => {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    return `256${digits.slice(1)}`;
  }
  return digits || '256789952611';
};

export const STARTER_ZONES: import('../types').DeliveryZone[] = [
  {
    id: 'zone-1',
    name: 'Busia Town & Border',
    lat: 0.4608,
    lng: 34.0922,
    radiusKm: 3.5,
    feeUgx: 3000,
  },
  {
    id: 'zone-2',
    name: 'Dabani & Sofia',
    lat: 0.445,
    lng: 34.07,
    radiusKm: 7,
    feeUgx: 5000,
  },
  {
    id: 'zone-3',
    name: 'Masafu & Majanji Rd',
    lat: 0.405,
    lng: 34.045,
    radiusKm: 16,
    feeUgx: 8000,
  },
  {
    id: 'zone-4',
    name: 'Lumino & Bugiri Rd',
    lat: 0.34,
    lng: 33.99,
    radiusKm: 25,
    feeUgx: 12000,
  },
];

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findMatchingZone(
  lat: number,
  lng: number,
  zones: import('../types').DeliveryZone[]
): import('../types').DeliveryZone | null {
  const matches = zones
    .map((z) => ({ zone: z, dist: haversineKm(lat, lng, z.lat, z.lng) }))
    .filter((m) => m.dist <= m.zone.radiusKm)
    .sort((a, b) => a.dist - b.dist);
  return matches.length > 0 ? matches[0].zone : null;
}
