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
