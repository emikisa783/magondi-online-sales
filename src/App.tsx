import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  STARTER_BANNERS,
  STARTER_CATEGORIES,
  STARTER_PRODUCTS,
} from './data/starterProducts';
import {
  fetchBanners,
  fetchCategories,
  fetchProducts,
  fetchRegisteredUsers,
  fetchStoreSettings,
} from './lib/storeApi';
import {
  BannerSlide,
  CartItem,
  CategoryItem,
  Product,
  StoreSettings,
  UserProfile,
} from './types';
import { Storefront } from './components/Storefront';
import { CartDrawer } from './components/CartDrawer';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';

export function App() {
  const [view, setView] = useState<'store' | 'admin'>('store');
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const [banners, setBanners] = useState<BannerSlide[]>(STARTER_BANNERS);
  const [categories, setCategories] = useState<CategoryItem[]>(STARTER_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(STARTER_PRODUCTS);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);

  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('magondi_cart_v1');
    return saved ? JSON.parse(saved) : [];
  });
  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('magondi_wishlist_v1');
    return saved ? JSON.parse(saved) : [];
  });
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('magondi_user_v2');
    return saved ? JSON.parse(saved) : null;
  });

  const refreshData = useCallback(async () => {
    const [b, c, p, s, u] = await Promise.all([
      fetchBanners(),
      fetchCategories(),
      fetchProducts(),
      fetchStoreSettings(),
      fetchRegisteredUsers(),
    ]);
    setBanners(b);
    setCategories(c);
    setProducts(p);
    setSettings(s);
    setUsers(u);
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    localStorage.setItem('magondi_cart_v1', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('magondi_wishlist_v1', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('magondi_user_v2', JSON.stringify(user));
    } else {
      localStorage.removeItem('magondi_user_v2');
    }
  }, [user]);

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleAddToCart = (product: Product, selectedSize: string, selectedColor: string) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.product.id === product.id &&
          i.selectedSize === selectedSize &&
          i.selectedColor === selectedColor
      );
      if (idx > -1) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, selectedSize, selectedColor, quantity: 1 }];
    });
    setCartOpen(true);
  };

  const handleUpdateQty = (idx: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item, i) => (i === idx ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (idx: number) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  // Only allow AdminDashboard if user is authenticated with role === 'admin'
  if (view === 'admin' && user?.role === 'admin') {
    return (
      <AdminDashboard
        onBackToStore={() => setView('store')}
        banners={banners}
        categories={categories}
        products={products}
        users={users}
        settings={settings}
        onRefresh={refreshData}
      />
    );
  }

  return (
    <>
      <Storefront
        banners={banners}
        categories={categories}
        products={products}
        settings={settings}
        cart={cart}
        wishlist={wishlist}
        user={user}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        settings={settings}
        customer={user}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
      />
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        user={user}
        onSetUser={setUser}
        onOpenAdmin={() => {
          if (user?.role === 'admin') setView('admin');
        }}
      />
    </>
  );
}

export default App;
