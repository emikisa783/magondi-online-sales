import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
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
  Truck,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  BannerSlide,
  CategoryItem,
  CustomerPinRequest,
  DeliveryZone,
  OrderHistoryItem,
  Product,
  StoreSettings,
  UserProfile,
} from '../types';
import { formatUgx } from '../data/starterProducts';
import {
  clearAllProducts,
  deleteBanner,
  deleteCategory,
  deleteDeliveryZone,
  deleteProduct,
  markPinRequestAssigned,
  saveBanner,
  saveCategory,
  saveDeliveryZone,
  saveProduct,
  saveStoreSettings,
  updateDeliveryZoneFee,
  updateProduct,
  uploadProductImage,
} from '../lib/storeApi';

interface AdminDashboardProps {
  onBackToStore: () => void;
  banners: BannerSlide[];
  categories: CategoryItem[];
  products: Product[];
  users: UserProfile[];
  history: OrderHistoryItem[];
  zones: DeliveryZone[];
  pinRequests: CustomerPinRequest[];
  settings: StoreSettings;
  onRefresh: () => Promise<void>;
}

type AdminTab = 'overview' | 'products' | 'flash' | 'banners' | 'categories' | 'zones' | 'users' | 'terms' | 'settings';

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
  history,
  zones,
  pinRequests,
  settings,
  onRefresh,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    localStorage.getItem('magondi_sidebar_collapsed') === 'true'
  );
  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('magondi_sidebar_collapsed', String(next));
      return next;
    });
  };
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

  // Delivery Zone form
  const [zoneName, setZoneName] = useState('');
  const [zoneLat, setZoneLat] = useState('0.4608');
  const [zoneLng, setZoneLng] = useState('34.0922');
  const [zoneRadius, setZoneRadius] = useState('5');
  const [zoneFee, setZoneFee] = useState('5000');
  const [pinFeeDrafts, setPinFeeDrafts] = useState<Record<string, string>>({});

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
    { id: 'zones', label: 'Shipping & Zones', icon: Truck, badge: zones.length },
    { id: 'users', label: 'Registered Users', icon: Users, badge: users.length },
    { id: 'terms', label: 'Terms & Conditions', icon: FileText },
    { id: 'settings', label: 'Store & Busia Info', icon: Settings },
  ];

  const renderSidebar = (collapsed: boolean) => (
    <div className="flex flex-col h-full justify-between space-y-6">
      <div className="space-y-4">
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-2 px-1`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="./images/magondi-logo.jpg"
              alt="Magondi Logo"
              className="h-9 w-9 rounded-xl bg-white p-1 object-contain shrink-0"
            />
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-heading font-bold text-sm text-[#0f214d] truncate">Magondi Admin</div>
                <div className="text-[10px] font-semibold text-[#f95738] uppercase truncate">Busia District</div>
              </div>
            )}
          </div>
          <button
            onClick={toggleSidebar}
            className="hidden lg:flex w-7 h-7 rounded-lg neu-btn items-center justify-center text-slate-600 cursor-pointer shrink-0"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                title={item.label}
                onClick={() => {
                  setTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
                } py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active ? 'neu-btn-dark' : 'text-slate-700 hover:bg-white/50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </span>
                {!collapsed && item.badge !== undefined && (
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
        title="Back to Storefront"
        className="w-full py-2.5 px-3 rounded-xl neu-btn text-xs font-semibold text-[#0f214d] flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
        {!collapsed && <span>Back to Storefront</span>}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen w-full overflow-x-hidden neu-surface flex">
      {/* Desktop Left Sidebar (Expandable & Collapsible) */}
      <aside
        className={`hidden lg:block shrink-0 p-4 border-r border-slate-300/60 transition-all duration-200 ${
          sidebarCollapsed ? 'w-24' : 'w-64'
        }`}
      >
        <div className="neu-card p-3.5 h-[calc(100vh-2rem)] sticky top-4">
          {renderSidebar(sidebarCollapsed)}
        </div>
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
            {renderSidebar(false)}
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

          {/* SHIPPING & DELIVERY ZONES */}
          {tab === 'zones' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!zoneName.trim()) return;
                  setBusy(true);
                  try {
                    await saveDeliveryZone({
                      name: zoneName.trim(),
                      lat: Number(zoneLat) || 0.4608,
                      lng: Number(zoneLng) || 34.0922,
                      radiusKm: Math.max(0.5, Number(zoneRadius) || 5),
                      feeUgx: Math.max(0, Number(zoneFee) || 0),
                    });
                    setZoneName('');
                    await onRefresh();
                    notify('Delivery zone added!');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="lg:col-span-5 neu-card p-5 space-y-3 h-fit"
              >
                <h2 className="font-heading font-bold text-base text-[#0f214d]">
                  Add Busia Delivery Zone &amp; Fee
                </h2>
                <p className="text-[11px] text-slate-500">
                  When a customer pins their location within this radius, this transport fee pops up automatically.
                </p>
                <input
                  required
                  placeholder="Area / Zone Name (e.g. Majanji Trading Centre)"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  className="w-full px-3.5 py-2.5 neu-inset text-xs focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-1">Center Lat</label>
                    <input
                      type="number"
                      step="any"
                      value={zoneLat}
                      onChange={(e) => setZoneLat(e.target.value)}
                      className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-1">Center Lng</label>
                    <input
                      type="number"
                      step="any"
                      value={zoneLng}
                      onChange={(e) => setZoneLng(e.target.value)}
                      className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-1">Range (km)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      value={zoneRadius}
                      onChange={(e) => setZoneRadius(e.target.value)}
                      className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-1">Transport Fee (UGX)</label>
                    <input
                      type="number"
                      min="0"
                      value={zoneFee}
                      onChange={(e) => setZoneFee(e.target.value)}
                      className="w-full px-3 py-2 neu-inset text-xs focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl neu-btn-dark text-xs font-semibold cursor-pointer"
                >
                  Save Delivery Zone
                </button>
              </form>

              <div className="lg:col-span-7 neu-card p-5 space-y-3">
                <h2 className="font-heading font-bold text-base text-[#0f214d]">
                  Configured Transport Zones ({zones.length})
                </h2>
                {zones.map((z) => (
                  <div key={z.id} className="neu-card-sm p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-xs sm:text-sm text-[#0f214d]">{z.name}</div>
                      <div className="text-[11px] text-slate-500">
                        Radius: {z.radiusKm} km • GPS: {z.lat.toFixed(4)}, {z.lng.toFixed(4)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-xl">
                        {formatUgx(z.feeUgx)}
                      </span>
                      <button
                        onClick={async () => {
                          await updateDeliveryZoneFee(z.id, z.feeUgx + 1000);
                          await onRefresh();
                        }}
                        className="px-2 py-1 rounded-lg neu-btn text-[10px] font-bold cursor-pointer"
                        title="Increase UGX 1,000"
                      >
                        +1k
                      </button>
                      <button
                        onClick={async () => {
                          await updateDeliveryZoneFee(z.id, Math.max(0, z.feeUgx - 1000));
                          await onRefresh();
                        }}
                        className="px-2 py-1 rounded-lg neu-btn text-[10px] font-bold cursor-pointer"
                        title="Decrease UGX 1,000"
                      >
                        -1k
                      </button>
                      <button
                        onClick={async () => {
                          await deleteDeliveryZone(z.id);
                          await onRefresh();
                          notify('Zone deleted');
                        }}
                        className="p-2 rounded-xl neu-btn text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Saved Customer Pins & Out-of-Range Requests */}
                <div className="pt-4 border-t border-slate-300/60 space-y-2.5">
                  <h3 className="font-heading font-bold text-sm text-[#0f214d]">
                    Customer Pinned Locations ({pinRequests.length})
                  </h3>
                  {pinRequests.length === 0 ? (
                    <div className="neu-inset p-4 text-xs text-slate-500">
                      Customer delivery pins will appear here so you can assign transport fees in one click.
                    </div>
                  ) : (
                    pinRequests.map((req) => (
                      <div key={req.id} className="neu-card-sm p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 flex items-center gap-2">
                            <span>{req.label}</span>
                            {!req.inRange && !req.assigned && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                                Needs Fee
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {req.customerName} ({req.customerPhone}) • {req.lat.toFixed(4)}, {req.lng.toFixed(4)}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={req.mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-xl neu-btn text-[11px] font-semibold text-[#0f214d]"
                          >
                            Map
                          </a>
                          <input
                            type="number"
                            min="0"
                            placeholder="Fee UGX"
                            value={pinFeeDrafts[req.id] ?? '5000'}
                            onChange={(e) =>
                              setPinFeeDrafts({ ...pinFeeDrafts, [req.id]: e.target.value })
                            }
                            className="w-24 px-2.5 py-1.5 neu-inset text-[11px] focus:outline-none"
                          />
                          <button
                            onClick={async () => {
                              const fee = Math.max(0, Number(pinFeeDrafts[req.id] ?? '5000') || 0);
                              setBusy(true);
                              try {
                                await saveDeliveryZone({
                                  name: req.label,
                                  lat: req.lat,
                                  lng: req.lng,
                                  radiusKm: 4,
                                  feeUgx: fee,
                                });
                                await markPinRequestAssigned(req.id);
                                await onRefresh();
                                notify(`Saved "${req.label}" at ${formatUgx(fee)}!`);
                              } finally {
                                setBusy(false);
                              }
                            }}
                            className="px-3 py-1.5 rounded-xl neu-btn-dark text-[11px] font-semibold cursor-pointer"
                          >
                            Save Fee
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* REGISTERED USERS & CUSTOMER HISTORY */}
          {tab === 'users' && (
            <div className="space-y-6">
              <div className="neu-card p-5 space-y-4">
                <div>
                  <h2 className="font-heading font-bold text-base text-[#0f214d]">
                    Registered Users ({users.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Customers and admins who have signed in to Magondi Online Sales
                  </p>
                </div>

                {users.length === 0 ? (
                  <div className="neu-inset p-8 text-center text-xs text-slate-500">
                    No registered users recorded yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {users.map((u) => (
                      <div
                        key={u.id}
                        className="neu-card-sm p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-xs sm:text-sm text-slate-900 truncate">
                            {u.name || 'Unnamed User'}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {u.email} {u.phone ? `• ${u.phone}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              u.role === 'admin'
                                ? 'bg-[#0f214d] text-white'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {u.role}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="neu-card p-5 space-y-4">
                <div>
                  <h2 className="font-heading font-bold text-base text-[#0f214d]">
                    Customer Order History &amp; Saved Locations ({history.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Records what each customer requested on WhatsApp and their delivery pin
                  </p>
                </div>

                {history.length === 0 ? (
                  <div className="neu-inset p-8 text-center text-xs text-slate-500">
                    No customer history recorded yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {history.map((h) => (
                      <div key={h.id} className="neu-card-sm p-3.5 space-y-1.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#0f214d]">
                            {h.customerName} ({h.customerPhone})
                          </span>
                          <span className="font-extrabold text-emerald-700">
                            {formatUgx(h.totalUgx)}
                          </span>
                        </div>
                        <div className="text-slate-700">{h.itemsSummary}</div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span>Location: {h.deliveryLocation}</span>
                          {h.mapUrl && (
                            <a
                              href={h.mapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#f95738] font-bold hover:underline"
                            >
                              Open Saved Map Pin →
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TERMS & CONDITIONS TAB */}
          {tab === 'terms' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  await saveStoreSettings(settingsDraft);
                  await onRefresh();
                  setBusy(false);
                  notify('Terms & Conditions published!');
                }}
                className="lg:col-span-7 neu-card p-5 space-y-4"
              >
                <div>
                  <h2 className="font-heading font-bold text-base text-[#0f214d]">
                    Terms &amp; Conditions Editor
                  </h2>
                  <p className="text-xs text-slate-500">
                    Write your own rules for delivery, returns, and WhatsApp payments in Busia District
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    {
                      label: '+ Delivery Policy',
                      text: '\n• Delivery within Busia Town takes 1–3 hours after WhatsApp confirmation.',
                    },
                    {
                      label: '+ Returns & Exchanges',
                      text: '\n• Items can be exchanged within 48 hours if unworn with tags attached.',
                    },
                    {
                      label: '+ Payment Rules',
                      text: '\n• Pay via Cash on Delivery or MTN/Airtel Mobile Money upon inspection.',
                    },
                  ].map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() =>
                        setSettingsDraft({
                          ...settingsDraft,
                          termsText: (settingsDraft.termsText + tpl.text).trim(),
                        })
                      }
                      className="px-3 py-1.5 rounded-xl neu-btn text-[11px] font-semibold text-[#0f214d] cursor-pointer"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={9}
                  value={settingsDraft.termsText}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, termsText: e.target.value })}
                  placeholder="Enter your store Terms & Conditions..."
                  className="w-full px-4 py-3 neu-inset text-xs leading-relaxed focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={busy}
                  className="px-6 py-3 rounded-xl neu-btn-dark text-xs font-semibold cursor-pointer"
                >
                  Save &amp; Publish Terms
                </button>
              </form>

              <div className="lg:col-span-5 neu-card p-5 space-y-3 h-fit">
                <div className="text-xs font-bold uppercase tracking-wider text-[#f95738]">
                  Live Customer Preview
                </div>
                <h3 className="font-heading font-bold text-base text-[#0f214d]">
                  Terms &amp; Conditions — {settingsDraft.storeName}
                </h3>
                <div className="neu-inset p-4 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {settingsDraft.termsText || 'No terms added yet.'}
                </div>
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
