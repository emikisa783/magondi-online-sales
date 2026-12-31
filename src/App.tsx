import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  STARTER_BANNERS,
  STARTER_CATEGORIES,
  STARTER_PRODUCTS,
  STARTER_ZONES,
} from './data/starterProducts';
import {
  fetchBanners,
  fetchCategories,
  fetchCustomerPinRequests,
  fetchDeliveryZones,
  fetchOrderHistory,
  fetchProducts,
  fetchRegisteredUsers,
  fetchStoreSettings,
} from './lib/storeApi';
import {
  BannerSlide,
  CartItem,
  CategoryItem,
  CustomerPinRequest,
  DeliveryZone,
  OrderHistoryItem,
  Product,
  StoreSettings,
  UserProfile,
} from './types';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { Storefront } from './components/Storefront';
import { CartDrawer } from './components/CartDrawer';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { decodeOrderFromUrl, OrderCardView, SharedOrderPayload } from './components/OrderCardView';

export function App() {
  const [view, setViewState] = useState<'store' | 'admin'>(() =>
    window.location.hash === '#/admin' ? 'admin' : 'store'
  );
  const setView = (next: 'store' | 'admin') => {
    setViewState(next);
    window.location.hash = next === 'admin' ? '#/admin' : '#/';
  };

  useEffect(() => {
    const onHash = () => {
      setViewState(window.location.hash === '#/admin' ? 'admin' : 'store');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const [sharedOrder, setSharedOrder] = useState<SharedOrderPayload | null>(() =>
    decodeOrderFromUrl()
  );
  const [oauthBannerError, setOauthBannerError] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('error_description') || params.get('error') || '';
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const [banners, setBanners] = useState<BannerSlide[]>(STARTER_BANNERS);
  const [categories, setCategories] = useState<CategoryItem[]>(STARTER_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(STARTER_PRODUCTS);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [history, setHistory] = useState<OrderHistoryItem[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>(STARTER_ZONES);
  const [pinRequests, setPinRequests] = useState<CustomerPinRequest[]>([]);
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
    const [b, c, p, s, u, h, z, pr] = await Promise.all([
      fetchBanners(),
      fetchCategories(),
      fetchProducts(),
      fetchStoreSettings(),
      fetchRegisteredUsers(),
      fetchOrderHistory(),
      fetchDeliveryZones(),
      fetchCustomerPinRequests(),
    ]);
    setBanners(b);
    setCategories(c);
    setProducts(p);
    setSettings(s);
    setUsers(u);
    setHistory(h);
    setZones(z);
    setPinRequests(pr);
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Sync Supabase Auth session (including Google OAuth redirect)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const syncSession = async () => {
      const { data } = await supabase!.auth.getSession();
      const authUser = data.session?.user;
      if (authUser) {
        const isAdmin = authUser.app_metadata?.role === 'admin';
        const { data: dbProfile } = await supabase!
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .maybeSingle();

        const fullName =
          dbProfile?.full_name ||
          (authUser.user_metadata?.full_name as string) ||
          (authUser.user_metadata?.name as string) ||
          authUser.email?.split('@')[0] ||
          'Customer';
        const avatarUrl =
          dbProfile?.avatar_url ||
          (authUser.user_metadata?.avatar_url as string) ||
          '';
        const phone =
          dbProfile?.phone ||
          (authUser.user_metadata?.phone as string) ||
          '';

        const profile: UserProfile = {
          id: authUser.id,
          name: fullName,
          email: authUser.email || '',
          phone,
          role: isAdmin ? 'admin' : 'customer',
          provider: authUser.app_metadata?.provider === 'google' ? 'google' : 'email',
          avatarUrl,
          savedLocation: dbProfile?.saved_location ?? undefined,
          savedNotes: dbProfile?.saved_notes ?? '',
          createdAt: authUser.created_at,
        };
        setUser(profile);
        if (!dbProfile) {
          await supabase!.from('profiles').upsert({
            id: authUser.id,
            full_name: fullName,
            email: authUser.email || '',
            phone,
            avatar_url: avatarUrl,
            role: isAdmin ? 'admin' : 'customer',
          });
        }
      }
    };

    syncSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUser(null);
      } else {
        syncSession();
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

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

  if (sharedOrder) {
    return (
      <OrderCardView
        order={sharedOrder}
        settings={settings}
        onBackToStore={() => {
          window.history.replaceState({}, '', '/');
          setSharedOrder(null);
        }}
      />
    );
  }

  // Only allow AdminDashboard if user is authenticated with role === 'admin'
  if (view === 'admin' && user?.role === 'admin') {
    return (
      <AdminDashboard
        onBackToStore={() => setView('store')}
        banners={banners}
        categories={categories}
        products={products}
        users={users}
        history={history}
        zones={zones}
        pinRequests={pinRequests}
        settings={settings}
        onRefresh={refreshData}
      />
    );
  }

  return (
    <>
      {oauthBannerError && (
        <div className="bg-rose-600 text-white text-xs px-4 py-2.5 flex items-center justify-between gap-3">
          <span>
            <strong>Sign-In Error:</strong> {oauthBannerError}
          </span>
          <button
            onClick={() => {
              setOauthBannerError('');
              window.history.replaceState({}, '', '/');
            }}
            className="underline font-bold cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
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
        zones={zones}
        settings={settings}
        customer={user}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onRequireAuth={() => {
          setCartOpen(false);
          setAuthOpen(true);
        }}
        onUpdateUser={setUser}
        onOrderRecorded={refreshData}
      />
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        user={user}
        history={history.filter((h) => !user || h.userId === user.id)}
        onSetUser={setUser}
        onOpenAdmin={() => setView('admin')}
      />
    </>
  );
}

export default App;
