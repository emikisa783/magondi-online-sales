import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Download,
  Flame,
  Heart,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Ruler,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Truck,
  User,
  X,
} from 'lucide-react';
import {
  BannerSlide,
  CartItem,
  CategoryItem,
  Product,
  StoreSettings,
  UserProfile,
} from '../types';
import { formatUgx, sanitizePhoneForWa } from '../data/starterProducts';
import { encodeOrderLink } from './OrderCardView';

interface StorefrontProps {
  banners: BannerSlide[];
  categories: CategoryItem[];
  products: Product[];
  settings: StoreSettings;
  cart: CartItem[];
  wishlist: string[];
  user: UserProfile | null;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, size: string, color: string) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
}

function useCountdown(targetIso?: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!targetIso) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [targetIso]);

  if (!targetIso) return null;
  const diff = new Date(targetIso).getTime() - now;
  if (diff <= 0) return null;
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return `${String(hrs).padStart(2, '0')}h : ${String(mins).padStart(2, '0')}m : ${String(
    secs
  ).padStart(2, '0')}s`;
}

const DealCountdownPill: React.FC<{ endsAt: string }> = ({ endsAt }) => {
  const label = useCountdown(endsAt);
  if (!label) return null;
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/85 text-[#fbbf24] text-[10px] font-bold">
      <Clock className="w-3 h-3" /> {label}
    </span>
  );
};

export const Storefront: React.FC<StorefrontProps> = ({
  banners,
  categories,
  products,
  settings,
  cart,
  wishlist,
  user,
  onToggleWishlist,
  onAddToCart,
  onOpenCart,
  onOpenAuth,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [priceRange, setPriceRange] = useState<'all' | 'under100' | '100to150' | 'over150'>('all');
  const [colorFilter, setColorFilter] = useState<string>('All');
  const [sizeFilter, setSizeFilter] = useState<string>('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'low' | 'high'>('newest');
  const [showFilters, setShowFilters] = useState(false);

  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [activePhoto, setActivePhoto] = useState('');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [selSize, setSelSize] = useState('');
  const [selColor, setSelColor] = useState('');
  const [installPrompt, setInstallPrompt] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: string }>;
  } | null>(null);
  const [installHint, setInstallHint] = useState('');

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(
        e as unknown as {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: string }>;
        }
      );
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleDownloadApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      return;
    }
    setInstallHint(
      'On iPhone/Safari: tap Share (↑) then "Add to Home Screen". On Chrome/Android: tap Menu (⋮) → "Install app".'
    );
  };

  // Auto-advance sliding banner
  useEffect(() => {
    if (banners.length <= 1) return;
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(id);
  }, [banners.length]);

  const activeSlide = banners[slideIdx % Math.max(1, banners.length)];
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const flashDeals = useMemo(
    () =>
      products.filter(
        (p) =>
          p.flashDealEndsAt &&
          new Date(p.flashDealEndsAt).getTime() > Date.now() &&
          p.salePriceUgx &&
          p.salePriceUgx < p.priceUgx
      ),
    [products]
  );

  const trendingProducts = useMemo(
    () => products.filter((p) => p.isTrending),
    [products]
  );

  const allColors = useMemo(
    () => ['All', ...Array.from(new Set(products.flatMap((p) => p.colors)))],
    [products]
  );
  const allSizes = useMemo(
    () => ['All', ...Array.from(new Set(products.flatMap((p) => p.sizes)))],
    [products]
  );

  const filtered = useMemo(() => {
    const list = products.filter((p) => {
      const effectivePrice = p.salePriceUgx ?? p.priceUgx;
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSearch =
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase());
      const matchesPrice =
        priceRange === 'all' ||
        (priceRange === 'under100' && effectivePrice < 100000) ||
        (priceRange === '100to150' && effectivePrice >= 100000 && effectivePrice <= 150000) ||
        (priceRange === 'over150' && effectivePrice > 150000);
      const matchesColor = colorFilter === 'All' || p.colors.includes(colorFilter);
      const matchesSize = sizeFilter === 'All' || p.sizes.includes(sizeFilter);
      const matchesStock = !inStockOnly || p.stockQuantity > 0;
      return (
        matchesCat &&
        matchesSearch &&
        matchesPrice &&
        matchesColor &&
        matchesSize &&
        matchesStock
      );
    });

    if (sortBy === 'low') {
      return [...list].sort(
        (a, b) => (a.salePriceUgx ?? a.priceUgx) - (b.salePriceUgx ?? b.priceUgx)
      );
    }
    if (sortBy === 'high') {
      return [...list].sort(
        (a, b) => (b.salePriceUgx ?? b.priceUgx) - (a.salePriceUgx ?? a.priceUgx)
      );
    }
    return list;
  }, [products, selectedCategory, search, priceRange, colorFilter, sizeFilter, inStockOnly, sortBy]);

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  const openDetail = (p: Product) => {
    setDetailProduct(p);
    setActivePhoto(p.imageUrl);
    setShowSizeGuide(false);
    setSelSize(p.sizes[0] || 'M');
    setSelColor(p.colors[0] || 'Black');
  };

  const handleQuickWhatsApp = (p: Product, size: string, color: string) => {
    if (!user) {
      setDetailProduct(null);
      onOpenAuth();
      return;
    }
    const price = p.salePriceUgx ?? p.priceUgx;
    const orderId = `MG-${Date.now().toString().slice(-5)}`;
    const orderCardUrl = encodeOrderLink({
      orderId,
      createdAt: new Date().toISOString(),
      customerName: user.name,
      customerPhone: user.phone || user.email,
      deliveryLocation: settings.district,
      mapUrl: null,
      totalUgx: price,
      items: [
        {
          title: p.title,
          imageUrl: p.imageUrl,
          size,
          color,
          quantity: 1,
          unitPriceUgx: price,
        },
      ],
    });
    const msg = `*${settings.storeName}* — Quick Order #${orderId}\n*${p.title}* (${size}, ${color}) • *${formatUgx(price)}*\n\nView Full Order Card (Photo & Details):\n${orderCardUrl}`;
    const wa = sanitizePhoneForWa(settings.whatsappNumber);
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const relatedProducts = detailProduct
    ? products
        .filter((p) => p.category === detailProduct.category && p.id !== detailProduct.id)
        .slice(0, 3)
    : [];

  return (
    <div className="min-h-screen w-full overflow-x-hidden neu-surface text-slate-900 pb-20 md:pb-0">
      {/* Top Delivery Strip */}
      <div className="bg-[#0f214d] text-white text-[11px] sm:text-xs py-2 px-4 text-center font-medium">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
          {settings.deliveryNote}
        </span>
      </div>

      {/* Sticky Header (NO Admin button on homepage!) */}
      <header className="sticky top-0 z-40 neu-surface/95 backdrop-blur-md px-3 sm:px-6 py-2.5">
        <div className="max-w-7xl mx-auto neu-card-sm px-3.5 sm:px-5 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="bg-white p-1 rounded-xl shadow-sm border border-slate-200/70">
              <img
                src="./images/magondi-logo.jpg"
                alt="Magondi Online Sales"
                className="h-9 w-9 object-contain rounded-lg"
              />
            </div>
            <div>
              <div className="font-heading font-extrabold text-sm sm:text-lg text-[#0f214d] leading-tight">
                {settings.storeName}
              </div>
              <div className="text-[10px] font-bold text-[#f95738] tracking-wider uppercase">
                {settings.district}
              </div>
            </div>
          </div>

          <div className="hidden md:block flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clothes, shoes, bags, goods..."
              className="w-full pl-10 pr-4 py-2.5 neu-inset text-xs focus:outline-none"
            />
          </div>

          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={() => setWishlistOpen(true)}
              className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl neu-btn text-xs font-semibold text-slate-700 cursor-pointer"
              aria-label="Wishlist"
            >
              <Heart
                className={`w-4 h-4 ${
                  wishlist.length > 0 ? 'fill-[#f95738] text-[#f95738]' : 'text-slate-600'
                }`}
              />
              <span>Wishlist ({wishlist.length})</span>
            </button>

            <button
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl neu-btn text-xs font-semibold text-[#0f214d] cursor-pointer"
            >
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-5 h-5 rounded-full object-cover" />
              ) : (
                <User className="w-4 h-4" />
              )}
              <span>
                {user ? user.name.split(' ')[0] : 'Sign In'}
              </span>
            </button>

            <button
              onClick={onOpenCart}
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl neu-btn-dark text-xs font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bag</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#f95738] text-white text-[10px] font-bold">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden max-w-7xl mx-auto mt-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Magondi Busia store..."
            className="w-full pl-10 pr-4 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
          />
        </div>
      </header>

      {/* Dynamic Sliding Hero Banner (Words Left, Clear Product Right, In Motion) */}
      {activeSlide && (
        <section className="px-3 sm:px-6 pt-3 pb-7">
          <div
            style={{ background: 'linear-gradient(135deg, #0f214d 0%, #152e6e 55%, #1e408f 100%)' }}
            className="max-w-7xl mx-auto rounded-3xl shadow-2xl overflow-hidden text-white p-5 sm:p-10 relative"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-center">
              {/* Left: Words & CTAs */}
              <div className="lg:col-span-6 min-w-0 space-y-4 z-10">
                <span className="inline-block px-3.5 py-1 rounded-full bg-[#f95738] text-[11px] font-bold uppercase tracking-wider shadow">
                  {activeSlide.badge}
                </span>
                <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-[1.1]">
                  {activeSlide.title}
                </h1>
                <p className="text-xs sm:text-base text-slate-200 leading-relaxed max-w-xl">
                  {activeSlide.subtitle}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    onClick={() => {
                      setSelectedCategory(activeSlide.targetCategory || 'All');
                      setShowFilters(true);
                      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-5 py-3 rounded-xl bg-white text-[#0f214d] font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-lg cursor-pointer hover:bg-slate-100"
                  >
                    {activeSlide.ctaLabel} <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#flash-deals"
                    className="px-5 py-3 rounded-xl bg-[#f95738] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-lg hover:bg-[#e0482b]"
                  >
                    <Flame className="w-4 h-4" /> Flash Deals
                  </a>
                </div>

                {banners.length > 1 && (
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={() => setSlideIdx((slideIdx - 1 + banners.length) % banners.length)}
                      className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                      aria-label="Previous slide"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="flex gap-1.5">
                      {banners.map((b, i) => (
                        <button
                          key={b.id}
                          onClick={() => setSlideIdx(i)}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            i === slideIdx ? 'w-7 bg-[#f95738]' : 'w-2 bg-white/45'
                          }`}
                          aria-label={`Slide ${i + 1}`}
                        />
                      ))}
                    </div>
                    <button
                      onClick={() => setSlideIdx((slideIdx + 1) % banners.length)}
                      className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                      aria-label="Next slide"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Right: Clear Product Showcase in Motion (NOT in background) */}
              <div className="lg:col-span-6 min-w-0 flex justify-center">
                <div className="animate-float-slow w-full max-w-sm sm:max-w-md bg-white rounded-3xl p-3 sm:p-4 shadow-2xl border border-white/80 text-slate-900">
                  <div className="rounded-2xl overflow-hidden bg-slate-100 h-60 sm:h-80">
                    <img
                      key={activeSlide.id}
                      src={activeSlide.imageUrl}
                      alt={activeSlide.title}
                      className="w-full h-full object-cover object-top transition-opacity duration-500"
                    />
                  </div>
                  <div className="pt-3 px-1 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#f95738]">
                        {activeSlide.targetCategory === 'All' ? 'Featured Drop' : activeSlide.targetCategory}
                      </div>
                      <div className="font-heading font-bold text-xs sm:text-sm text-[#0f214d] truncate max-w-[200px]">
                        {activeSlide.title}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedCategory(activeSlide.targetCategory || 'All');
                        document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#0f214d] text-white text-[11px] font-semibold cursor-pointer shrink-0"
                    >
                      View
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Dynamic Flash Deals with Live Countdown */}
      {flashDeals.length > 0 && (
        <section id="flash-deals" className="px-3 sm:px-6 pb-8">
          <div className="max-w-7xl mx-auto neu-card p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#f95738] text-white flex items-center justify-center">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-heading font-extrabold text-base sm:text-xl text-[#0f214d]">
                    Flash Deals (Limited Time)
                  </h2>
                  <p className="text-[11px] text-slate-500">Grab discounted drops before the timer ends</p>
                </div>
              </div>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
              {flashDeals.map((p) => {
                const pct = Math.round(((p.priceUgx - (p.salePriceUgx ?? p.priceUgx)) / p.priceUgx) * 100);
                return (
                  <div
                    key={p.id}
                    onClick={() => openDetail(p)}
                    className="shrink-0 w-52 sm:w-60 neu-card-sm p-3 space-y-2.5 cursor-pointer hover:-translate-y-0.5 transition-transform"
                  >
                    <div className="relative neu-photo-mat p-1">
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        className="w-full h-40 object-cover rounded-xl"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#f95738] text-white text-[10px] font-bold">
                        -{pct}%
                      </span>
                      {p.flashDealEndsAt && (
                        <div className="absolute bottom-2.5 left-2.5">
                          <DealCountdownPill endsAt={p.flashDealEndsAt} />
                        </div>
                      )}
                    </div>
                    <div className="font-heading font-bold text-xs text-slate-900 truncate">
                      {p.title}
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-extrabold text-sm text-[#0f214d]">
                        {formatUgx(p.salePriceUgx ?? p.priceUgx)}
                      </span>
                      <span className="text-[11px] text-slate-400 line-through">
                        {formatUgx(p.priceUgx)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}



      {/* Dynamic Trending Strip */}
      {trendingProducts.length > 0 && (
        <section className="px-3 sm:px-6 pb-8">
          <div className="max-w-7xl mx-auto space-y-3">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#f95738]" />
              <h2 className="font-heading font-bold text-base sm:text-lg text-[#0f214d]">
                Trending in Busia Now
              </h2>
            </div>
            <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 no-scrollbar">
              {trendingProducts.map((p) => (
                <div
                  key={p.id}
                  onClick={() => openDetail(p)}
                  className="shrink-0 w-44 sm:w-52 neu-card-sm p-2.5 space-y-2 cursor-pointer"
                >
                  <div className="neu-photo-mat p-1">
                    <img src={p.imageUrl} alt={p.title} className="w-full h-36 object-cover rounded-xl" />
                  </div>
                  <div className="font-bold text-xs text-slate-900 truncate">{p.title}</div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#0f214d]">
                      {formatUgx(p.salePriceUgx ?? p.priceUgx)}
                    </span>
                    <span className="text-[10px] text-emerald-700 font-semibold">
                      {p.stockQuantity} left
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Full Catalog with Advanced Filters */}
      <section id="catalog" className="px-3 sm:px-6 pb-12">
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0f214d]">
              {selectedCategory === 'All' ? 'Complete Store Catalog' : selectedCategory}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  showFilters ? 'neu-btn-dark' : 'neu-btn text-slate-700'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
              </button>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="neu-inset px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="newest">Sort: Newest</option>
                <option value="low">Price: Low → High</option>
                <option value="high">Price: High → Low</option>
              </select>
            </div>
          </div>

          {showFilters && (
            <div className="neu-card-sm p-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Price Range</label>
                <select
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value as typeof priceRange)}
                  className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                >
                  <option value="all">All Prices</option>
                  <option value="under100">Under UGX 100,000</option>
                  <option value="100to150">UGX 100,000 – 150,000</option>
                  <option value="over150">Above UGX 150,000</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Color</label>
                <select
                  value={colorFilter}
                  onChange={(e) => setColorFilter(e.target.value)}
                  className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                >
                  {allColors.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Size</label>
                <select
                  value={sizeFilter}
                  onChange={(e) => setSizeFilter(e.target.value)}
                  className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                >
                  {allSizes.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer py-2">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="rounded"
                  />
                  In Stock Only
                </label>
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="neu-card p-10 text-center space-y-2">
              <div className="font-heading font-bold text-lg text-slate-800">No matching items</div>
              <p className="text-xs text-slate-500">Try clearing your filters or search query.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
              {filtered.map((product) => {
                const isSaved = wishlist.includes(product.id);
                const onSale = Boolean(
                  product.salePriceUgx && product.salePriceUgx < product.priceUgx
                );
                const discountPct = onSale
                  ? Math.round(
                      ((product.priceUgx - (product.salePriceUgx ?? product.priceUgx)) /
                        product.priceUgx) *
                        100
                    )
                  : 0;
                const outOfStock = product.stockQuantity <= 0;

                return (
                  <div key={product.id} className="neu-card min-w-0 p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 sm:gap-3">
                    <div>
                      <div className="relative neu-photo-mat p-1.5 overflow-hidden group">
                        <img
                          onClick={() => openDetail(product)}
                          src={product.imageUrl}
                          alt={product.title}
                          className="w-full h-44 sm:h-60 object-cover rounded-xl cursor-pointer group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        {onSale && (
                          <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-[#f95738] text-white text-[10px] font-bold shadow">
                            -{discountPct}%
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(product.id)}
                          aria-label="I like this one"
                          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 shadow flex items-center justify-center cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isSaved ? 'fill-[#f95738] text-[#f95738]' : 'text-slate-600'
                            }`}
                          />
                        </button>
                        {outOfStock && (
                          <span className="absolute inset-0 bg-[#0f214d]/65 flex items-center justify-center text-white font-bold text-xs rounded-xl">
                            OUT OF STOCK
                          </span>
                        )}
                      </div>

                      <div className="pt-3 space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
                          <span className="uppercase tracking-wider">{product.category}</span>
                          <span className={outOfStock ? 'text-rose-600' : 'text-emerald-700'}>
                            {outOfStock ? '0 left' : `${product.stockQuantity} in stock`}
                          </span>
                        </div>
                        <h3
                          onClick={() => openDetail(product)}
                          className="font-heading font-bold text-xs sm:text-sm text-slate-900 line-clamp-2 cursor-pointer hover:text-[#f95738]"
                        >
                          {product.title}
                        </h3>
                        <div className="flex flex-wrap items-baseline gap-1.5 pt-0.5">
                          <span className="font-heading font-extrabold text-sm sm:text-base text-[#0f214d]">
                            {formatUgx(product.salePriceUgx ?? product.priceUgx)}
                          </span>
                          {onSale && (
                            <span className="text-[11px] text-slate-400 line-through">
                              {formatUgx(product.priceUgx)}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          Colors: {product.colors.join(', ')}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-1.5 pt-1">
                      <button
                        disabled={outOfStock}
                        onClick={() =>
                          onAddToCart(
                            product,
                            product.sizes[0] || 'M',
                            product.colors[0] || 'Default'
                          )
                        }
                        className="flex-1 min-w-0 py-2 rounded-xl neu-btn-dark disabled:opacity-40 text-[10px] sm:text-xs font-semibold cursor-pointer truncate px-1.5"
                      >
                        Add to Bag
                      </button>
                      <button
                        onClick={() => openDetail(product)}
                        className="px-2 sm:px-2.5 py-2 rounded-xl neu-btn text-[10px] sm:text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Tablet & Desktop Footer (with Terms, Contact & Busia Address) */}
      <footer className="bg-[#0f214d] text-slate-200 pt-12 pb-24 md:pb-10 px-4 sm:px-6 mt-8">
        <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-white/10">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="./images/magondi-logo.jpg"
                alt="Magondi Logo"
                className="h-10 w-10 rounded-xl bg-white p-1 object-contain"
              />
              <div className="font-heading font-bold text-base text-white">{settings.storeName}</div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{settings.tagline}</p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-bold text-white uppercase tracking-wider mb-2">Shop Categories</div>
            {categories.slice(0, 5).map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setSelectedCategory(c.name);
                  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="block text-slate-300 hover:text-white cursor-pointer"
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-bold text-white uppercase tracking-wider mb-2">Find Us &amp; Contact</div>
            <p className="flex items-start gap-2 text-slate-300">
              <MapPin className="w-4 h-4 text-[#f95738] shrink-0 mt-0.5" />
              {settings.physicalAddress}
            </p>
            <p className="flex items-center gap-2 text-slate-300">
              <Phone className="w-4 h-4 text-[#f95738] shrink-0" />
              +{sanitizePhoneForWa(settings.whatsappNumber)}
            </p>
            <p className="flex items-center gap-2 text-slate-300">
              <Mail className="w-4 h-4 text-[#f95738] shrink-0" />
              {settings.supportEmail}
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-bold text-white uppercase tracking-wider mb-2">Customer Care</div>
            <button
              onClick={() => setTermsOpen(true)}
              className="block text-slate-300 hover:text-white underline cursor-pointer"
            >
              Terms &amp; Conditions
            </button>
            <button
              onClick={() => setWishlistOpen(true)}
              className="block text-slate-300 hover:text-white cursor-pointer"
            >
              Saved Wishlist ({wishlist.length})
            </button>
            <div className="inline-flex items-center gap-1.5 text-emerald-300 pt-1">
              <Truck className="w-4 h-4" /> Busia District Same-Day Delivery
            </div>
            <button
              onClick={handleDownloadApp}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f95738] hover:bg-[#e0482b] text-white font-bold text-xs shadow cursor-pointer"
            >
              <Download className="w-4 h-4" /> Download App
            </button>
            {installHint && (
              <p className="text-[11px] text-amber-200 leading-relaxed pt-1">{installHint}</p>
            )}
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
          <span>
            © {new Date().getFullYear()} {settings.storeName} • {settings.district}
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Direct WhatsApp Checkout Enabled
          </span>
        </div>
      </footer>

      {/* Mobile App Sticky Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 neu-surface/95 backdrop-blur-md border-t border-slate-300/60 px-3 py-2 flex items-center justify-around">
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-[#0f214d] cursor-pointer"
        >
          <Home className="w-4 h-4" />
          Home
        </button>
        <button
          onClick={() => document.getElementById('flash-deals')?.scrollIntoView({ behavior: 'smooth' })}
          className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-[#f95738] cursor-pointer"
        >
          <Flame className="w-4 h-4" />
          Deals
        </button>
        <button
          onClick={() => setWishlistOpen(true)}
          className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-slate-700 cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${wishlist.length > 0 ? 'fill-[#f95738] text-[#f95738]' : ''}`} />
          Wishlist ({wishlist.length})
        </button>
        <button
          onClick={onOpenCart}
          className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-emerald-700 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          Bag ({cartCount})
        </button>
        <button
          onClick={onOpenAuth}
          className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-slate-700 cursor-pointer"
        >
          <User className="w-4 h-4" />
          {user ? 'Account' : 'Sign In'}
        </button>
      </nav>

      {/* Rich Product Detail & Related Catalog Modal */}
      {detailProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="neu-card max-w-3xl w-full p-5 sm:p-6 relative max-h-[92vh] overflow-y-auto space-y-6">
            <button
              onClick={() => setDetailProduct(null)}
              className="absolute right-4 top-4 w-8 h-8 rounded-full neu-btn flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="grid sm:grid-cols-2 gap-5">
              {/* Gallery */}
              <div className="space-y-2.5">
                <div className="neu-photo-mat p-2">
                  <img
                    src={activePhoto || detailProduct.imageUrl}
                    alt={detailProduct.title}
                    className="w-full h-64 sm:h-80 object-cover rounded-xl"
                  />
                </div>
                {detailProduct.galleryImages && detailProduct.galleryImages.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto">
                    {detailProduct.galleryImages.map((img, i) => (
                      <button
                        key={i}
                        onClick={() => setActivePhoto(img)}
                        className={`w-14 h-16 rounded-xl overflow-hidden border-2 cursor-pointer ${
                          activePhoto === img ? 'border-[#f95738]' : 'border-transparent'
                        }`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Details */}
              <div className="flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pr-8">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#f95738]">
                      {detailProduct.category}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        detailProduct.stockQuantity > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {detailProduct.stockQuantity > 0
                        ? `${detailProduct.stockQuantity} in stock`
                        : 'Out of stock'}
                    </span>
                  </div>

                  <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#0f214d]">
                    {detailProduct.title}
                  </h3>

                  <div className="flex items-baseline gap-2">
                    <span className="font-heading text-xl font-extrabold text-[#0f214d]">
                      {formatUgx(detailProduct.salePriceUgx ?? detailProduct.priceUgx)}
                    </span>
                    {detailProduct.salePriceUgx && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatUgx(detailProduct.priceUgx)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{detailProduct.description}</p>
                  {detailProduct.material && (
                    <div className="text-[11px] text-slate-500">
                      <strong>Material:</strong> {detailProduct.material}
                    </div>
                  )}

                  {/* Sizes + Size Guide */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">Size</span>
                      <button
                        type="button"
                        onClick={() => setShowSizeGuide(!showSizeGuide)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f214d] hover:underline cursor-pointer"
                      >
                        <Ruler className="w-3 h-3" /> {showSizeGuide ? 'Hide Guide' : 'Size Guide'}
                      </button>
                    </div>
                    {showSizeGuide && (
                      <div className="neu-inset p-2.5 text-[11px] text-slate-600">
                        S: 36–38&quot; • M: 39–41&quot; • L: 42–44&quot; • XL: 45–47&quot; • Shoes: EU 39–44
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {detailProduct.sizes.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSelSize(s)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                            selSize === s ? 'neu-btn-dark' : 'neu-btn text-slate-700'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Colors */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      Available Colors ({detailProduct.colors.length})
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {detailProduct.colors.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSelColor(c)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                            selColor === c ? 'neu-btn-dark' : 'neu-btn text-slate-700'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex gap-2">
                    <button
                      disabled={detailProduct.stockQuantity <= 0}
                      onClick={() => {
                        onAddToCart(detailProduct, selSize, selColor);
                        setDetailProduct(null);
                      }}
                      className="flex-1 py-3 rounded-xl neu-btn-dark disabled:opacity-40 text-xs font-semibold cursor-pointer"
                    >
                      Add to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(detailProduct.id)}
                      className="px-3.5 py-3 rounded-xl neu-btn text-xs font-semibold text-rose-600 cursor-pointer"
                      aria-label="Like this item"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          wishlist.includes(detailProduct.id) ? 'fill-[#f95738] text-[#f95738]' : ''
                        }`}
                      />
                    </button>
                  </div>
                  <button
                    disabled={detailProduct.stockQuantity <= 0}
                    onClick={() => handleQuickWhatsApp(detailProduct, selSize, selColor)}
                    className="w-full py-3 rounded-xl neu-btn-whatsapp disabled:opacity-40 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {user ? 'Order on WhatsApp' : 'Sign In to Order on WhatsApp'}
                  </button>
                </div>
              </div>
            </div>

            {/* Related Catalog */}
            {relatedProducts.length > 0 && (
              <div className="pt-4 border-t border-slate-300/60 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  More in {detailProduct.category}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {relatedProducts.map((rel) => (
                    <div
                      key={rel.id}
                      onClick={() => openDetail(rel)}
                      className="neu-card-sm p-2 cursor-pointer space-y-1"
                    >
                      <img
                        src={rel.imageUrl}
                        alt={rel.title}
                        className="w-full h-24 object-cover rounded-lg bg-white"
                      />
                      <div className="font-semibold text-[11px] truncate">{rel.title}</div>
                      <div className="font-bold text-[11px] text-[#0f214d]">
                        {formatUgx(rel.salePriceUgx ?? rel.priceUgx)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wishlist Drawer ("Items You Liked") */}
      {wishlistOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex justify-end">
          <div className="neu-surface w-full max-w-md h-full flex flex-col shadow-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-300/60">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 fill-[#f95738] text-[#f95738]" />
                <h2 className="font-heading font-bold text-lg text-[#0f214d]">
                  Saved Wishlist ({wishlistProducts.length})
                </h2>
              </div>
              <button
                onClick={() => setWishlistOpen(false)}
                className="w-8 h-8 rounded-xl neu-btn flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {wishlistProducts.length === 0 ? (
                <div className="neu-inset p-8 text-center text-xs text-slate-500">
                  Tap the heart icon on any product (&ldquo;I like this one&rdquo;) to save it here.
                </div>
              ) : (
                wishlistProducts.map((p) => (
                  <div key={p.id} className="neu-card-sm p-3 flex items-center gap-3">
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      className="w-16 h-20 object-cover rounded-xl bg-white shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="font-semibold text-xs text-slate-900 truncate">{p.title}</div>
                      <div className="font-bold text-xs text-[#0f214d]">
                        {formatUgx(p.salePriceUgx ?? p.priceUgx)}
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => {
                            onAddToCart(p, p.sizes[0] || 'M', p.colors[0] || 'Default');
                            setWishlistOpen(false);
                          }}
                          className="px-3 py-1 rounded-lg neu-btn-dark text-[11px] font-semibold cursor-pointer"
                        >
                          Move to Bag
                        </button>
                        <button
                          onClick={() => onToggleWishlist(p.id)}
                          className="px-2.5 py-1 rounded-lg neu-btn text-[11px] font-semibold text-rose-600 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Terms & Conditions Modal */}
      {termsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="neu-card max-w-lg w-full p-6 space-y-4 relative">
            <button
              onClick={() => setTermsOpen(false)}
              className="absolute right-4 top-4 w-8 h-8 rounded-full neu-btn flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-heading font-bold text-lg text-[#0f214d]">
              Terms &amp; Conditions — {settings.storeName}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
              {settings.termsText}
            </p>
            <div className="text-xs text-slate-500">
              <strong>Location:</strong> {settings.physicalAddress} ({settings.district})
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
