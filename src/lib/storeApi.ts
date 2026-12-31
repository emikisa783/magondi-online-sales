import {
  DEFAULT_SETTINGS,
  STARTER_BANNERS,
  STARTER_CATEGORIES,
  STARTER_PRODUCTS,
} from '../data/starterProducts';
import {
  BannerSlide,
  CategoryItem,
  Product,
  StoreSettings,
  UserProfile,
} from '../types';
import { isSupabaseConfigured, supabase } from './supabase';

const KEYS = {
  banners: 'magondi_banners_v2',
  categories: 'magondi_categories_v2',
  products: 'magondi_products_v2',
  settings: 'magondi_settings_v2',
  users: 'magondi_users_v2',
};

// ---------------- BANNERS ----------------
export async function fetchBanners(): Promise<BannerSlide[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('banner_slides')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map((r) => ({
        id: r.id,
        badge: r.badge,
        title: r.title,
        subtitle: r.subtitle,
        imageUrl: r.image_url,
        ctaLabel: r.cta_label,
        targetCategory: r.target_category,
      }));
    }
  }
  const saved = localStorage.getItem(KEYS.banners);
  if (saved !== null) return JSON.parse(saved);
  localStorage.setItem(KEYS.banners, JSON.stringify(STARTER_BANNERS));
  return STARTER_BANNERS;
}

export async function saveBanner(slide: Omit<BannerSlide, 'id'>): Promise<BannerSlide> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('banner_slides')
      .insert({
        badge: slide.badge,
        title: slide.title,
        subtitle: slide.subtitle,
        image_url: slide.imageUrl,
        cta_label: slide.ctaLabel,
        target_category: slide.targetCategory,
      })
      .select()
      .single();
    if (error) throw error;
    return { ...slide, id: data.id };
  }
  const existing = await fetchBanners();
  const created: BannerSlide = { ...slide, id: `slide-${Date.now()}` };
  localStorage.setItem(KEYS.banners, JSON.stringify([created, ...existing]));
  return created;
}

export async function deleteBanner(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('banner_slides').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  const existing = await fetchBanners();
  localStorage.setItem(KEYS.banners, JSON.stringify(existing.filter((b) => b.id !== id)));
}

// ---------------- CATEGORIES ----------------
export async function fetchCategories(): Promise<CategoryItem[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map((r) => ({
        id: r.id,
        name: r.name,
        subtitle: r.subtitle,
        imageUrl: r.image_url,
      }));
    }
  }
  const saved = localStorage.getItem(KEYS.categories);
  if (saved !== null) return JSON.parse(saved);
  localStorage.setItem(KEYS.categories, JSON.stringify(STARTER_CATEGORIES));
  return STARTER_CATEGORIES;
}

export async function saveCategory(cat: Omit<CategoryItem, 'id'>): Promise<CategoryItem> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('categories')
      .insert({ name: cat.name, subtitle: cat.subtitle, image_url: cat.imageUrl })
      .select()
      .single();
    if (error) throw error;
    return { ...cat, id: data.id };
  }
  const existing = await fetchCategories();
  const created: CategoryItem = { ...cat, id: `cat-${Date.now()}` };
  localStorage.setItem(KEYS.categories, JSON.stringify([...existing, created]));
  return created;
}

export async function deleteCategory(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  const existing = await fetchCategories();
  localStorage.setItem(KEYS.categories, JSON.stringify(existing.filter((c) => c.id !== id)));
}

// ---------------- PRODUCTS & STOCK ----------------
export async function fetchProducts(): Promise<Product[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data.map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        category: row.category,
        priceUgx: row.price_ugx,
        salePriceUgx: row.sale_price_ugx,
        flashDealEndsAt: row.flash_deal_ends_at,
        isTrending: row.is_trending,
        stockQuantity: row.stock_quantity,
        material: row.material,
        sizes: row.sizes ?? ['S', 'M', 'L', 'XL'],
        colors: row.colors ?? ['Black'],
        imageUrl: row.image_url,
        galleryImages: row.gallery_images ?? [row.image_url],
        createdAt: row.created_at,
      }));
    }
  }
  const saved = localStorage.getItem(KEYS.products);
  if (saved !== null) return JSON.parse(saved);
  localStorage.setItem(KEYS.products, JSON.stringify(STARTER_PRODUCTS));
  return STARTER_PRODUCTS;
}

export async function saveProduct(product: Omit<Product, 'id'>): Promise<Product> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('products')
      .insert({
        title: product.title,
        description: product.description,
        category: product.category,
        price_ugx: product.priceUgx,
        sale_price_ugx: product.salePriceUgx ?? null,
        flash_deal_ends_at: product.flashDealEndsAt ?? null,
        is_trending: Boolean(product.isTrending),
        stock_quantity: product.stockQuantity,
        material: product.material ?? '',
        sizes: product.sizes,
        colors: product.colors,
        image_url: product.imageUrl,
        gallery_images: product.galleryImages ?? [product.imageUrl],
      })
      .select()
      .single();
    if (error) throw error;
    return { ...product, id: data.id, createdAt: data.created_at };
  }
  const existing = await fetchProducts();
  const created: Product = {
    ...product,
    id: `prod-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(KEYS.products, JSON.stringify([created, ...existing]));
  return created;
}

export async function updateProduct(id: string, patch: Partial<Product>): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const dbPatch: Record<string, unknown> = {};
    if (patch.stockQuantity !== undefined) dbPatch.stock_quantity = Math.max(0, patch.stockQuantity);
    if (patch.isTrending !== undefined) dbPatch.is_trending = patch.isTrending;
    if (patch.salePriceUgx !== undefined) dbPatch.sale_price_ugx = patch.salePriceUgx;
    if (patch.flashDealEndsAt !== undefined) dbPatch.flash_deal_ends_at = patch.flashDealEndsAt;
    const { error } = await supabase.from('products').update(dbPatch).eq('id', id);
    if (error) throw error;
    return;
  }
  const existing = await fetchProducts();
  localStorage.setItem(
    KEYS.products,
    JSON.stringify(
      existing.map((p) =>
        p.id === id
          ? {
              ...p,
              ...patch,
              stockQuantity:
                patch.stockQuantity !== undefined
                  ? Math.max(0, patch.stockQuantity)
                  : p.stockQuantity,
            }
          : p
      )
    )
  );
}

export async function deleteProduct(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  const existing = await fetchProducts();
  localStorage.setItem(KEYS.products, JSON.stringify(existing.filter((p) => p.id !== id)));
}

export async function clearAllProducts(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('products')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (error) throw error;
    return;
  }
  localStorage.setItem(KEYS.products, JSON.stringify([]));
}

export async function uploadProductImage(file: File): Promise<string> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
  if (!allowed.includes(file.type)) {
    throw new Error('Only JPG, PNG, WebP, or AVIF images are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }

  if (isSupabaseConfigured && supabase) {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `items/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('product-images').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw error;
    const { data } = supabase.storage.from('product-images').getPublicUrl(path);
    return data.publicUrl;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

// ---------------- SETTINGS & USERS ----------------
export async function fetchStoreSettings(): Promise<StoreSettings> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('store_settings').select('*').eq('id', 1).single();
    if (!error && data) {
      return {
        storeName: data.store_name,
        whatsappNumber: data.whatsapp_number,
        tagline: data.tagline,
        deliveryNote: data.delivery_note,
        district: data.district,
        physicalAddress: data.physical_address,
        supportEmail: data.support_email,
        termsText: data.terms_text,
      };
    }
  }
  const saved = localStorage.getItem(KEYS.settings);
  return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('store_settings')
      .update({
        store_name: settings.storeName,
        whatsapp_number: settings.whatsappNumber,
        tagline: settings.tagline,
        delivery_note: settings.deliveryNote,
        district: settings.district,
        physical_address: settings.physicalAddress,
        support_email: settings.supportEmail,
        terms_text: settings.termsText,
      })
      .eq('id', 1);
    if (error) throw error;
    return;
  }
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export async function fetchRegisteredUsers(): Promise<UserProfile[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data.map((r) => ({
        id: r.id,
        name: r.full_name,
        email: r.email,
        phone: r.phone,
        role: r.role,
        provider: 'email',
        avatarUrl: r.avatar_url || '',
        createdAt: r.created_at,
      }));
    }
  }
  const saved = localStorage.getItem(KEYS.users);
  return saved ? JSON.parse(saved) : [];
}

export async function registerUserLocal(user: UserProfile): Promise<void> {
  const existing = await fetchRegisteredUsers();
  const filtered = existing.filter((u) => u.email !== user.email);
  localStorage.setItem(KEYS.users, JSON.stringify([user, ...filtered]));
}

// ---------------- PROFILE EDIT & ORDER HISTORY ----------------
const HISTORY_KEY = 'magondi_history_v1';

export async function updateUserProfile(profile: UserProfile): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.updateUser({
      data: {
        full_name: profile.name,
        phone: profile.phone,
        avatar_url: profile.avatarUrl ?? '',
      },
    });
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: profile.name,
        phone: profile.phone,
        avatar_url: profile.avatarUrl ?? '',
        saved_location: profile.savedLocation ?? null,
        saved_notes: profile.savedNotes ?? '',
      })
      .eq('id', profile.id);
    if (error) throw error;
  }
  await registerUserLocal(profile);
}

export async function fetchOrderHistory(userId?: string): Promise<import('../types').OrderHistoryItem[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('order_history')
      .select('*')
      .order('created_at', { ascending: false });
    if (userId) query = query.eq('user_id', userId);
    const { data, error } = await query;
    if (!error && data) {
      return data.map((r) => ({
        id: r.id,
        userId: r.user_id,
        customerName: r.customer_name,
        customerPhone: r.customer_phone,
        deliveryLocation: r.delivery_location,
        mapUrl: r.map_url,
        itemsSummary: r.items_summary,
        totalUgx: r.total_ugx,
        createdAt: r.created_at,
      }));
    }
  }
  const saved = localStorage.getItem(HISTORY_KEY);
  const all = saved ? (JSON.parse(saved) as import('../types').OrderHistoryItem[]) : [];
  return userId ? all.filter((h) => h.userId === userId) : all;
}

export async function saveOrderHistory(
  entry: Omit<import('../types').OrderHistoryItem, 'id' | 'createdAt'>
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('order_history').insert({
      user_id: entry.userId,
      customer_name: entry.customerName,
      customer_phone: entry.customerPhone,
      delivery_location: entry.deliveryLocation,
      map_url: entry.mapUrl ?? null,
      items_summary: entry.itemsSummary,
      total_ugx: entry.totalUgx,
    });
    return;
  }
  const existing = await fetchOrderHistory();
  const created: import('../types').OrderHistoryItem = {
    ...entry,
    id: `hist-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(HISTORY_KEY, JSON.stringify([created, ...existing]));
}

// ---------------- DELIVERY ZONES & SHIPPING FEES ----------------
const ZONES_KEY = 'magondi_zones_v1';
const ZONES_INIT_KEY = 'magondi_zones_init_v1';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function fetchDeliveryZones(): Promise<import('../types').DeliveryZone[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('delivery_zones')
      .select('*')
      .order('fee_ugx', { ascending: true });
    if (!error && data) {
      if (data.length > 0) {
        return data.map((r) => ({
          id: r.id,
          name: r.name,
          lat: r.lat,
          lng: r.lng,
          radiusKm: r.radius_km,
          feeUgx: r.fee_ugx,
        }));
      }
      if (localStorage.getItem(ZONES_INIT_KEY) === 'done') {
        return [];
      }
    }
  }
  const saved = localStorage.getItem(ZONES_KEY);
  if (saved !== null) return JSON.parse(saved);
  const { STARTER_ZONES } = await import('../data/starterProducts');
  localStorage.setItem(ZONES_KEY, JSON.stringify(STARTER_ZONES));
  return STARTER_ZONES;
}

async function seedStarterZonesToSupabaseExcept(
  excludeId?: string,
  overrideFee?: { id: string; feeUgx: number }
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  localStorage.setItem(ZONES_INIT_KEY, 'done');
  const current = JSON.parse(localStorage.getItem(ZONES_KEY) || '[]') as import('../types').DeliveryZone[];
  const { STARTER_ZONES } = await import('../data/starterProducts');
  const base = current.length > 0 ? current : STARTER_ZONES;
  const rows = base
    .filter((z) => z.id !== excludeId)
    .map((z) => ({
      name: z.name,
      lat: z.lat,
      lng: z.lng,
      radius_km: z.radiusKm,
      fee_ugx: overrideFee && z.id === overrideFee.id ? overrideFee.feeUgx : z.feeUgx,
    }));
  if (rows.length > 0) {
    await supabase.from('delivery_zones').insert(rows);
  }
}

export async function saveDeliveryZone(
  zone: Omit<import('../types').DeliveryZone, 'id'>
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    localStorage.setItem(ZONES_INIT_KEY, 'done');
    const { error } = await supabase.from('delivery_zones').insert({
      name: zone.name,
      lat: zone.lat,
      lng: zone.lng,
      radius_km: zone.radiusKm,
      fee_ugx: zone.feeUgx,
    });
    if (error) throw error;
    return;
  }
  const existing = await fetchDeliveryZones();
  localStorage.setItem(
    ZONES_KEY,
    JSON.stringify([...existing, { ...zone, id: `zone-${Date.now()}` }])
  );
}

export async function updateDeliveryZoneFee(id: string, feeUgx: number): Promise<void> {
  const safeFee = Math.max(0, feeUgx);
  if (isSupabaseConfigured && supabase) {
    if (!UUID_RE.test(id)) {
      await seedStarterZonesToSupabaseExcept(undefined, { id, feeUgx: safeFee });
      return;
    }
    const { error } = await supabase
      .from('delivery_zones')
      .update({ fee_ugx: safeFee })
      .eq('id', id);
    if (error) throw error;
    return;
  }
  const existing = await fetchDeliveryZones();
  localStorage.setItem(
    ZONES_KEY,
    JSON.stringify(existing.map((z) => (z.id === id ? { ...z, feeUgx: safeFee } : z)))
  );
}

export async function deleteDeliveryZone(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    if (!UUID_RE.test(id)) {
      await seedStarterZonesToSupabaseExcept(id);
      return;
    }
    localStorage.setItem(ZONES_INIT_KEY, 'done');
    const { error } = await supabase.from('delivery_zones').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  const existing = await fetchDeliveryZones();
  localStorage.setItem(ZONES_KEY, JSON.stringify(existing.filter((z) => z.id !== id)));
}

// ---------------- CUSTOMER PIN REQUESTS (FOR ADMIN ZONE ASSIGNMENT) ----------------
const PIN_REQ_KEY = 'magondi_pin_requests_v1';

export async function fetchCustomerPinRequests(): Promise<import('../types').CustomerPinRequest[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('customer_pin_requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data.map((r) => ({
        id: r.id,
        customerName: r.customer_name,
        customerPhone: r.customer_phone,
        label: r.label,
        lat: r.lat,
        lng: r.lng,
        mapUrl: r.map_url,
        inRange: r.in_range,
        assigned: r.assigned,
        createdAt: r.created_at,
      }));
    }
  }
  const saved = localStorage.getItem(PIN_REQ_KEY);
  return saved ? JSON.parse(saved) : [];
}

export async function saveCustomerPinRequest(
  req: Omit<import('../types').CustomerPinRequest, 'id' | 'assigned' | 'createdAt'>
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('customer_pin_requests').insert({
      customer_name: req.customerName,
      customer_phone: req.customerPhone,
      label: req.label,
      lat: req.lat,
      lng: req.lng,
      map_url: req.mapUrl,
      in_range: req.inRange,
      assigned: false,
    });
    return;
  }
  const existing = await fetchCustomerPinRequests();
  const created: import('../types').CustomerPinRequest = {
    ...req,
    id: `pin-${Date.now()}`,
    assigned: false,
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(PIN_REQ_KEY, JSON.stringify([created, ...existing]));
}

export async function markPinRequestAssigned(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('customer_pin_requests').update({ assigned: true }).eq('id', id);
    return;
  }
  const existing = await fetchCustomerPinRequests();
  localStorage.setItem(
    PIN_REQ_KEY,
    JSON.stringify(existing.map((r) => (r.id === id ? { ...r, assigned: true } : r)))
  );
}
