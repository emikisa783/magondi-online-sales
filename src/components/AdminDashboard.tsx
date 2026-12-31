import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Menu,
  Minus,
  Package,
  Plus,
  Settings,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { BannerSlide, CategoryItem, Product, StoreSettings, UserProfile } from '../types';
import { formatUgx } from '../data/starterProducts';
import {
  clearAllProducts,
  deleteBanner,
  deleteCategory,
  deleteProduct,
  saveBanner,
  saveCategory,
  saveProduct,
  saveStoreSettings,
  updateProduct,
  uploadProductImage,
} from '../lib/storeApi';

interface AdminDashboardProps {
  onBackToStore: () => void;
  banners: BannerSlide[];
  categories: CategoryItem[];
  products: Product[];
  users: UserProfile[];
  settings: StoreSettings;
  onRefresh: () => Promise<void>;
}

type AdminTab = 'overview' | 'products' | 'flash' | 'banners' | 'categories' | 'settings';

const PIE_COLORS = ['#0f214d', '#f95738', '#16a34a', '#fbbf24', '#6366f1', '#0ea5e9'];

interface PieSlice {
  label: string;
  value: number;
  color: string;
}

const DonutChart: React.FC<{ title: string; subtitle: string; slices: PieSlice[]; centerLabel: string }> = ({
  title,
  subtitle,
  slices,
  centerLabel,
}) => {
  const total = slices.reduce((s, d) => s + d.value, 0);
  let cumulative = 0;

  const gradientStops =
    total === 0
      ? '#cbd5e1 0% 100%'
      : slices
          .map((slice) => {
            const start = (cumulative / total) * 100;
            cumulative += slice.value;
            const end = (cumulative / total) * 100;
            return `${slice.color} ${start.toFixed(1)}% ${end.toFixed(1)}%`;
          })
          .join(', ');

  return (
    <div className="neu-card p-5 space-y-4">
      <div>
        <h3 className="font-heading font-bold text-sm sm:text-base text-[#0f214d]">{title}</h3>
        <p className="text-[11px] text-slate-500">{subtitle}</p>
      </div>
      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div
          className="relative w-36 h-36 rounded-full shrink-0 shadow-inner flex items-center justify-center"
          style={{ background: `conic-gradient(${gradientStops})` }}
        >
          <div className="w-20 h-20 rounded-full neu-surface flex flex-col items-center justify-center shadow">
            <span className="font-heading font-extrabold text-base text-[#0f214d]">{total}</span>
            <span className="text-[10px] font-semibold text-slate-500">{centerLabel}</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2">
          {slices.map((s) => {
            const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
            return (
              <div key={s.label} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-700 font-medium truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.label}
                </span>
                <span className="font-bold text-[#0f214d] shrink-0">
                  {s.value} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBackToStore,
  banners,
  categories,
  products,
  users,
  settings,
  onRefresh,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Product form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(categories[0]?.name || "Men's Wear");
  const [priceUgx, setPriceUgx] = useState('');
  const [salePriceUgx, setSalePriceUgx] = useState('');
  const [stockQuantity, setStockQuantity] = useState('10');
  const [material, setMaterial] = useState('');
  const [sizesText, setSizesText] = useState('S, M, L, XL');
  const [colorsText, setColorsText] = useState('Black, White');
  const [isTrending, setIsTrending] = useState(true);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('./images/bomber-jacket.jpg');
  const [galleryText, setGalleryText] = useState('');

  // Flash deal form
  const [dealProductId, setDealProductId] = useState(products[0]?.id || '');
  const [dealPriceUgx, setDealPriceUgx] = useState('');
  const [dealEndsAt, setDealEndsAt] = useState('');

  // Banner form
  const [slideBadge, setSlideBadge] = useState('NEW ARRIVALS');
  const [slideTitle, setSlideTitle] = useState('');
  const [slideSubtitle, setSlideSubtitle] = useState('');
  const [slideImg, setSlideImg] = useState('./images/bomber-jacket.jpg');
  const [slideCta, setSlideCta] = useState('Shop Now');
  const [slideCat, setSlideCat] = useState('All');

  // Category form
  const [catName, setCatName] = useState('');
  const [catSub, setCatSub] = useState('');
  const [catImg, setCatImg] = useState('./images/midi-dress.jpg');

  // Settings form
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const totalUnitsInStock = products.reduce((s, p) => s + p.stockQuantity, 0);
  const lowStockCount = products.filter((p) => p.stockQuantity <= 5).length;
  const activeFlashDeals = products.filter(
    (p) => p.flashDealEndsAt && new Date(p.flashDealEndsAt).getTime() > Date.now()
  );

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onUrl: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadProductImage(file);
      onUrl(url);
      notify('Image uploaded!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(priceUgx);
    const sale = salePriceUgx ? Number(salePriceUgx) : null;
    if (!title.trim() || !price) return;
    setBusy(true);
    try {
      const extras = galleryText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await saveProduct({
        title: title.trim(),
        description: description.trim() || 'Available at Magondi Online Sales, Busia District.',
        category,
        priceUgx: price,
        salePriceUgx: sale && sale < price ? sale : null,
        stockQuantity: Math.max(0, Number(stockQuantity) || 0),
        material: material.trim(),
        isTrending,
        sizes: sizesText.split(',').map((s) => s.trim()).filter(Boolean),
        colors: colorsText.split(',').map((c) => c.trim()).filter(Boolean),
        imageUrl: imageUrl.trim() || './images/bomber-jacket.jpg',
        galleryImages: [imageUrl.trim() || './images/bomber-jacket.jpg', ...extras],
      });
      setTitle('');
      setPriceUgx('');
      setSalePriceUgx('');
      setDescription('');
      setGalleryText('');
      await onRefresh();
      notify('Product added!');
    } finally {
      setBusy(false);
    }
  };

  const handleSetFlashDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealProductId || !dealPriceUgx || !dealEndsAt) return;
    setBusy(true);
    try {
      await updateProduct(dealProductId, {
        salePriceUgx: Number(dealPriceUgx),
        flashDealEndsAt: new Date(dealEndsAt).toISOString(),
      });
      setDealPriceUgx('');
      await onRefresh();
      notify('Flash deal activated!');
    } finally {
      setBusy(false);
    }
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slideTitle.trim()) return;
    setBusy(true);
    try {
      await saveBanner({
        badge: slideBadge.trim() || 'FEATURED',
        title: slideTitle.trim(),
        subtitle: slideSubtitle.trim(),
        imageUrl: slideImg.trim() || './images/bomber-jacket.jpg',
        ctaLabel: slideCta.trim() || 'Shop Now',
        targetCategory: slideCat,
      });
      setSlideTitle('');
      setSlideSubtitle('');
      await onRefresh();
      notify('Banner slide added!');
    } finally {
      setBusy(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setBusy(true);
    try {
      await saveCategory({
        name: catName.trim(),
        subtitle: catSub.trim() || 'Shop Collection',
        imageUrl: catImg.trim() || './images/midi-dress.jpg',
      });
      setCatName('');
      setCatSub('');
      await onRefresh();
      notify('Category added!');
    } finally {
      setBusy(false);
    }
  };

  const navItems: { id: AdminTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'overview', label: 'Overview & Analytics', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Stock', icon: Package, badge: products.length },
    { id: 'flash', label: 'Flash Deals & Timer', icon: Flame, badge: activeFlashDeals.length },
    { id: 'banners', label: 'Sliding Banners', icon: ImageIcon, badge: banners.length },
    { id: 'categories', label: 'Shop by Category', icon: Layers, badge: categories.length },
    { id: 'settings', label: 'Store & Busia Info', icon: Settings },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between space-y-6">
      <div className="space-y-4">
        <div className="flex items-center gap-2.5 px-2">
          <img
            src="./images/magondi-logo.jpg"
            alt="Magondi Logo"
            className="h-9 w-9 rounded-xl bg-white p-1 object-contain"
          />
          <div>
            <div className="font-heading font-bold text-sm text-[#0f214d]">Magondi Admin</div>
            <div className="text-[10px] font-semibold text-[#f95738] uppercase">Busia District</div>
          </div>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active ? 'neu-btn-dark' : 'text-slate-700 hover:bg-white/50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'neu-inset text-slate-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <button
        onClick={onBackToStore}
        className="w-full py-2.5 px-3 rounded-xl neu-btn text-xs font-semibold text-[#0f214d] flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Storefront
      </button>
    </div>
  );

  return (
    <div className="min-h-screen neu-surface flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 p-4 border-r border-slate-300/60">
        <div className="neu-card p-4 h-[calc(100vh-2rem)] sticky top-4">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm lg:hidden flex">
          <div className="neu-surface w-72 h-full p-4 relative">
            <button
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-3 w-8 h-8 rounded-xl neu-btn flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Right Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Mobile/Tablet Bar */}
        <header className="lg:hidden sticky top-0 z-30 neu-surface/95 backdrop-blur px-3 py-2.5 border-b border-slate-300/60 flex items-center justify-between">
          <button
            onClick={() => setMobileNavOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl neu-btn text-xs font-semibold text-[#0f214d]"
          >
            <Menu className="w-4 h-4" /> Menu
          </button>
          <span className="font-heading font-bold text-sm text-[#0f214d]">Magondi Dashboard</span>
          <button
            onClick={onBackToStore}
            className="px-3 py-1.5 rounded-xl neu-btn text-xs font-semibold text-slate-700"
          >
            Store
          </button>
        </header>

        {toast && (
          <div className="fixed bottom-5 right-5 z-50 neu-btn-dark px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xl">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {toast}
          </div>
        )}

        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-[#0f214d]">
                  Store Overview ({settings.district})
                </h1>
                <p className="text-xs text-slate-500">
                  Live inventory, registered customers, active flash deals, and banner controls
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="neu-card p-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                    <span>Registered Users</span>
                    <Users className="w-4 h-4 text-[#0f214d]" />
                  </div>
                  <div className="font-heading text-2xl font-extrabold text-[#0f214d] mt-1">
                    {users.length}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Signed up accounts</div>
                </div>

                <div className="neu-card p-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                    <span>Units in Stock</span>
                    <Package className="w-4 h-4 text-emerald-700" />
                  </div>
                  <div className="font-heading text-2xl font-extrabold text-emerald-700 mt-1">
                    {totalUnitsInStock}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Across {products.length} products ({lowStockCount} low)
                  </div>
                </div>

                <div className="neu-card p-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                    <span>Active Flash Deals</span>
                    <Flame className="w-4 h-4 text-[#f95738]" />
                  </div>
                  <div className="font-heading text-2xl font-extrabold text-[#f95738] mt-1">
                    {activeFlashDeals.length}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">With live countdown</div>
                </div>

                <div className="neu-card p-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                    <span>Banners / Categories</span>
                    <TrendingUp className="w-4 h-4 text-[#0f214d]" />
                  </div>
                  <div className="font-heading text-2xl font-extrabold text-[#0f214d] mt-1">
                    {banners.length} / {categories.length}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Homepage sections</div>
                </div>
              </div>

              {/* Pie Charts Analytics */}
              <div className="grid md:grid-cols-2 gap-5">
                <DonutChart
                  title="Stock Units by Category"
                  subtitle="Distribution of remaining items across your store"
                  centerLabel="Units"
                  slices={categories.map((cat, idx) => ({
                    label: cat.name,
                    value: products
                      .filter((p) => p.category === cat.name)
                      .reduce((s, p) => s + p.stockQuantity, 0),
                    color: PIE_COLORS[idx % PIE_COLORS.length],
                  }))}
                />
                <DonutChart
                  title="Inventory Health & Promotions"
                  subtitle="Stock status and active discounted items"
                  centerLabel="Products"
                  slices={[
                    {
                      label: 'Healthy Stock (>5)',
                      value: products.filter((p) => p.stockQuantity > 5).length,
                      color: '#16a34a',
                    },
                    {
                      label: 'Low Stock (1–5)',
                      value: products.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= 5).length,
                      color: '#fbbf24',
                    },
                    {
                      label: 'Out of Stock (0)',
                      value: products.filter((p) => p.stockQuantity === 0).length,
                      color: '#f95738',
                    },
                    {
                      label: 'On Sale / Flash Deal',
                      value: products.filter((p) => Boolean(p.salePriceUgx && p.salePriceUgx < p.priceUgx)).length,
                      color: '#0f214d',
                    },
                  ]}
                />
              </div>

              {/* Quick Stock Control */}
              <div className="neu-card p-5 space-y-3">
                <h2 className="font-heading font-bold text-base text-[#0f214d]">
                  Quick Stock Tracker (Update Remaining Stock Live)
                </h2>
                <div className="space-y-2.5">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="neu-card-sm p-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="w-11 h-12 object-cover rounded-lg bg-white shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-xs sm:text-sm text-slate-900 truncate">
                            {p.title}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Colors: {p.colors.join(', ')} • {formatUgx(p.salePriceUgx ?? p.priceUgx)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={async () => {
                            await updateProduct(p.id, { stockQuantity: p.stockQuantity - 1 });
                            await onRefresh();
                          }}
                          className="w-8 h-8 rounded-xl neu-btn flex items-center justify-center text-rose-600 cursor-pointer"
                          title="Sold 1"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span
                          className={`px-3 py-1 rounded-xl text-xs font-bold ${
                            p.stockQuantity <= 5
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {p.stockQuantity} left
                        </span>
                        <button
                          onClick={async () => {
                            await updateProduct(p.id, { stockQuantity: p.stockQuantity + 1 });
                            await onRefresh();
                          }}
                          className="w-8 h-8 rounded-xl neu-btn flex items-center justify-center text-emerald-700 cursor-pointer"
                          title="Add 1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS & STOCK */}
          {tab === 'products' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={handleAddProduct} className="lg:col-span-5 neu-card p-5 space-y-3 h-fit">
                <h2 className="font-heading font-bold text-base text-[#0f214d]">
                  Post New Product
                </h2>
                <input
                  required
                  placeholder="Product Name *"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    type="number"
                    placeholder="Price UGX"
                    value={priceUgx}
                    onChange={(e) => setPriceUgx(e.target.value)}
                    className="w-full px-3 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                  />
                  <input
                    type="number"
                    placeholder="Sale Price"
                    value={salePriceUgx}
                    onChange={(e) => setSalePriceUgx(e.target.value)}
                    className="w-full px-3 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                  />
                  <input
                    required
                    type="number"
                    placeholder="Stock Qty"
                    value={stockQuantity}
                    onChange={(e) => setStockQuantity(e.target.value)}
                    className="w-full px-3 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Sizes (S, M, L, XL)"
                    value={sizesText}
                    onChange={(e) => setSizesText(e.target.value)}
                    className="w-full px-3 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                  />
                  <input
                    placeholder="Colors (Black, Red)"
                    value={colorsText}
                    onChange={(e) => setColorsText(e.target.value)}
                    className="w-full px-3 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                  />
                </div>
                <input
                  placeholder="Material (e.g. 100% Cotton)"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                />
                <textarea
                  rows={2}
                  placeholder="Product details..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                />
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isTrending}
                    onChange={(e) => setIsTrending(e.target.checked)}
                  />
                  Feature in &ldquo;Trending Now&rdquo; section
                </label>

                <label className="w-full py-2.5 px-3 rounded-xl neu-btn text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Upload Main Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUpload(e, setImageUrl)}
                    className="hidden"
                  />
                </label>
                <input
                  placeholder="Main Image URL"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                />
                <input
                  placeholder="Extra Gallery URLs (comma separated)"
                  value={galleryText}
                  onChange={(e) => setGalleryText(e.target.value)}
                  className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl neu-btn-dark text-xs font-semibold cursor-pointer"
                >
                  Publish Product
                </button>
              </form>

              <div className="lg:col-span-7 neu-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading font-bold text-base text-[#0f214d]">
                    Inventory ({products.length})
                  </h2>
                  {products.length > 0 && (
                    <button
                      onClick={() => setConfirmClearAll(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl neu-btn text-xs font-semibold text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove Everything
                    </button>
                  )}
                </div>

                {confirmClearAll && (
                  <div className="neu-inset p-3.5 space-y-2 border border-rose-200">
                    <div className="text-xs font-bold text-rose-700">
                      Delete all {products.length} products so you can add your own?
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setConfirmClearAll(false)}
                        className="px-3 py-1.5 rounded-xl neu-btn text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={async () => {
                          await clearAllProducts();
                          setConfirmClearAll(false);
                          await onRefresh();
                          notify('All products removed!');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Yes, Remove All
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                  {products.map((p) => (
                    <div key={p.id} className="neu-card-sm p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="w-12 h-14 object-cover rounded-xl bg-white shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-xs text-slate-900 truncate">{p.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {p.category} • {formatUgx(p.salePriceUgx ?? p.priceUgx)} •{' '}
                            <strong>{p.stockQuantity} in stock</strong>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={async () => {
                            await updateProduct(p.id, { isTrending: !p.isTrending });
                            await onRefresh();
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer ${
                            p.isTrending
                              ? 'bg-[#f95738] text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {p.isTrending ? 'Trending' : 'Normal'}
                        </button>
                        <button
                          onClick={async () => {
                            await deleteProduct(p.id);
                            await onRefresh();
                            notify('Deleted');
                          }}
                          className="p-2 rounded-xl neu-btn text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* FLASH DEALS & TIMER */}
          {tab === 'flash' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={handleSetFlashDeal} className="lg:col-span-5 neu-card p-5 space-y-3.5 h-fit">
                <h2 className="font-heading font-bold text-base text-[#0f214d]">
                  Create Timed Flash Deal
                </h2>
                <select
                  value={dealProductId}
                  onChange={(e) => setDealProductId(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({formatUgx(p.priceUgx)})
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="number"
                  placeholder="Flash Deal Price (UGX)"
                  value={dealPriceUgx}
                  onChange={(e) => setDealPriceUgx(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                />
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deal Ends At (Date &amp; Time)
                  </label>
                  <input
                    required
                    type="datetime-local"
                    value={dealEndsAt}
                    onChange={(e) => setDealEndsAt(e.target.value)}
                    className="w-full px-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl neu-btn-coral text-xs font-semibold cursor-pointer"
                >
                  Activate Flash Deal
                </button>
              </form>

              <div className="lg:col-span-7 neu-card p-5 space-y-3">
                <h2 className="font-heading font-bold text-base text-[#0f214d]">
                  Active Flash Deals ({activeFlashDeals.length})
                </h2>
                {activeFlashDeals.map((d) => (
                  <div key={d.id} className="neu-card-sm p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-xs text-slate-900">{d.title}</div>
                      <div className="text-[11px] text-slate-500">
                        Deal: {formatUgx(d.salePriceUgx ?? d.priceUgx)} • Ends:{' '}
                        {new Date(d.flashDealEndsAt!).toLocaleString()}
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        await updateProduct(d.id, { flashDealEndsAt: null });
                        await onRefresh();
                        notify('Flash deal ended');
                      }}
                      className="px-3 py-1.5 rounded-xl neu-btn text-xs font-semibold text-rose-600 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDING BANNERS */}
          {tab === 'banners' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={handleAddBanner} className="lg:col-span-5 neu-card p-5 space-y-3 h-fit">
                <h2 className="font-heading font-bold text-base text-[#0f214d]">
                  Add Hero Banner Slide
                </h2>
                <input
                  placeholder="Badge (e.g. NEW SEASON)"
                  value={slideBadge}
                  onChange={(e) => setSlideBadge(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                />
                <input
                  required
                  placeholder="Banner Headline *"
                  value={slideTitle}
                  onChange={(e) => setSlideTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                />
                <textarea
                  rows={2}
                  placeholder="Banner Subtitle"
                  value={slideSubtitle}
                  onChange={(e) => setSlideSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Button Text"
                    value={slideCta}
                    onChange={(e) => setSlideCta(e.target.value)}
                    className="w-full px-3 py-2.5 neu-inset text-xs focus:outline-none"
                  />
                  <select
                    value={slideCat}
                    onChange={(e) => setSlideCat(e.target.value)}
                    className="w-full px-3 py-2.5 neu-inset text-xs focus:outline-none"
                  >
                    <option value="All">All Goods</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <label className="w-full py-2.5 px-3 rounded-xl neu-btn text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Upload Banner Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUpload(e, setSlideImg)}
                    className="hidden"
                  />
                </label>
                <input
                  placeholder="Banner Image URL"
                  value={slideImg}
                  onChange={(e) => setSlideImg(e.target.value)}
                  className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl neu-btn-dark text-xs font-semibold cursor-pointer"
                >
                  Add Slide
                </button>
              </form>

              <div className="lg:col-span-7 neu-card p-5 space-y-3">
                <h2 className="font-heading font-bold text-base text-[#0f214d]">
                  Active Slides ({banners.length})
                </h2>
                {banners.map((b) => (
                  <div key={b.id} className="neu-card-sm p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={b.imageUrl} alt={b.title} className="w-20 h-14 object-cover rounded-xl shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-[#f95738]">{b.badge}</div>
                        <div className="font-semibold text-xs text-slate-900 truncate">{b.title}</div>
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        await deleteBanner(b.id);
                        await onRefresh();
                        notify('Slide removed');
                      }}
                      className="p-2 rounded-xl neu-btn text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SHOP BY CATEGORY */}
          {tab === 'categories' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={handleAddCategory} className="lg:col-span-5 neu-card p-5 space-y-3 h-fit">
                <h2 className="font-heading font-bold text-base text-[#0f214d]">
                  Add Category Card
                </h2>
                <input
                  required
                  placeholder="Category Name (e.g. Kids Wear)"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                />
                <input
                  placeholder="Subtitle (e.g. Shirts & Shorts)"
                  value={catSub}
                  onChange={(e) => setCatSub(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                />
                <label className="w-full py-2.5 px-3 rounded-xl neu-btn text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Upload Category Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUpload(e, setCatImg)}
                    className="hidden"
                  />
                </label>
                <input
                  placeholder="Category Image URL"
                  value={catImg}
                  onChange={(e) => setCatImg(e.target.value)}
                  className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl neu-btn-dark text-xs font-semibold cursor-pointer"
                >
                  Add Category
                </button>
              </form>

              <div className="lg:col-span-7 neu-card p-5 space-y-3">
                <h2 className="font-heading font-bold text-base text-[#0f214d]">
                  Store Categories ({categories.length})
                </h2>
                {categories.map((c) => (
                  <div key={c.id} className="neu-card-sm p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img src={c.imageUrl} alt={c.name} className="w-12 h-12 object-cover rounded-xl bg-white" />
                      <div>
                        <div className="font-semibold text-xs text-slate-900">{c.name}</div>
                        <div className="text-[11px] text-slate-500">{c.subtitle}</div>
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        await deleteCategory(c.id);
                        await onRefresh();
                        notify('Category deleted');
                      }}
                      className="p-2 rounded-xl neu-btn text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STORE & BUSIA SETTINGS */}
          {tab === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                await saveStoreSettings(settingsDraft);
                await onRefresh();
                setBusy(false);
                notify('Store settings saved!');
              }}
              className="neu-card p-5 max-w-2xl space-y-4"
            >
              <h2 className="font-heading font-bold text-base text-[#0f214d]">
                Store, Contact &amp; Busia District Settings
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Store Name</label>
                  <input
                    value={settingsDraft.storeName}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, storeName: e.target.value })}
                    className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Number</label>
                  <input
                    value={settingsDraft.whatsappNumber}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">District</label>
                  <input
                    value={settingsDraft.district}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, district: e.target.value })}
                    className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
                  <input
                    value={settingsDraft.supportEmail}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })}
                    className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Physical Address</label>
                <input
                  value={settingsDraft.physicalAddress}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, physicalAddress: e.target.value })}
                  className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Banner Note</label>
                <input
                  value={settingsDraft.deliveryNote}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, deliveryNote: e.target.value })}
                  className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Terms &amp; Conditions</label>
                <textarea
                  rows={3}
                  value={settingsDraft.termsText}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, termsText: e.target.value })}
                  className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-2.5 rounded-xl neu-btn-dark text-xs font-semibold cursor-pointer"
              >
                Save Settings
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};
