import React, { useEffect, useState } from 'react';
import { Lock, MapPin, MessageCircle, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { CartItem, DeliveryLocation, DeliveryZone, StoreSettings, UserProfile } from '../types';
import { findMatchingZone, formatUgx, sanitizePhoneForWa } from '../data/starterProducts';
import { saveCustomerPinRequest, saveOrderHistory, updateUserProfile } from '../lib/storeApi';
import { DeliveryMapPicker } from './DeliveryMapPicker';
import { encodeOrderLink } from './OrderCardView';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  zones: DeliveryZone[];
  settings: StoreSettings;
  customer: UserProfile | null;
  onUpdateQty: (idx: number, delta: number) => void;
  onRemoveItem: (idx: number) => void;
  onClearCart: () => void;
  onRequireAuth: () => void;
  onUpdateUser: (profile: UserProfile) => void;
  onOrderRecorded: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  zones,
  settings,
  customer,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onRequireAuth,
  onUpdateUser,
  onOrderRecorded,
}) => {
  const [customerName, setCustomerName] = useState(customer?.name ?? '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone ?? '');
  const [deliveryNotes, setDeliveryNotes] = useState(customer?.savedNotes ?? '');
  const [mapLoc, setMapLoc] = useState<DeliveryLocation | null>(
    customer?.savedLocation ?? null
  );
  const [manualZoneId, setManualZoneId] = useState<string>(zones[0]?.id ?? '');

  useEffect(() => {
    if (customer) {
      if (!customerName) setCustomerName(customer.name);
      if (!customerPhone) setCustomerPhone(customer.phone);
      if (!deliveryNotes && customer.savedNotes) setDeliveryNotes(customer.savedNotes);
    }
  }, [customer]);

  if (!open) return null;

  const itemsSubtotal = items.reduce((sum, item) => {
    const unit = item.product.salePriceUgx ?? item.product.priceUgx;
    return sum + unit * item.quantity;
  }, 0);

  const matchedZone = mapLoc ? findMatchingZone(mapLoc.lat, mapLoc.lng, zones) : null;
  const activeZone =
    matchedZone || zones.find((z) => z.id === manualZoneId) || zones[0] || null;
  const deliveryFeeUgx = activeZone ? activeZone.feeUgx : 0;
  const grandTotal = itemsSubtotal + deliveryFeeUgx;

  const handleWhatsAppCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) {
      onRequireAuth();
      return;
    }
    if (items.length === 0 || !customerName.trim() || !customerPhone.trim()) return;

    const locationText =
      [deliveryNotes.trim(), mapLoc?.label].filter(Boolean).join(' — ') ||
      'Busia District (To be confirmed)';

    const itemsSummary = items
      .map((i) => `${i.product.title} (${i.selectedSize}, ${i.selectedColor}) x${i.quantity}`)
      .join(', ');

    // Save last used location + record history for dashboard
    const updatedUser: UserProfile = {
      ...customer,
      name: customerName.trim(),
      phone: customerPhone.trim(),
      savedNotes: deliveryNotes.trim() || customer.savedNotes,
      savedLocation: mapLoc ?? customer.savedLocation,
    };
    await updateUserProfile(updatedUser);
    onUpdateUser(updatedUser);
    await saveOrderHistory({
      userId: customer.id,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      deliveryLocation: `${locationText}${activeZone ? ` (${activeZone.name})` : ''}`,
      mapUrl: mapLoc?.mapUrl ?? null,
      itemsSummary,
      totalUgx: grandTotal,
    });
    if (mapLoc) {
      await saveCustomerPinRequest({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        label: mapLoc.label,
        lat: mapLoc.lat,
        lng: mapLoc.lng,
        mapUrl: mapLoc.mapUrl,
        inRange: Boolean(matchedZone),
      });
    }
    onOrderRecorded();

    const orderId = `MG-${Date.now().toString().slice(-5)}`;
    const outOfRange = Boolean(mapLoc && !matchedZone);
    const orderCardUrl = encodeOrderLink({
      orderId,
      createdAt: new Date().toISOString(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      deliveryLocation: locationText,
      deliveryZoneName: outOfRange ? 'Outside Preset Zones (Quote Needed)' : activeZone?.name,
      deliveryFeeUgx: outOfRange ? 0 : deliveryFeeUgx,
      itemsSubtotalUgx: itemsSubtotal,
      mapUrl: mapLoc?.mapUrl ?? null,
      totalUgx: outOfRange ? itemsSubtotal : grandTotal,
      items: items.map((item) => ({
        title: item.product.title,
        imageUrl: item.product.imageUrl,
        size: item.selectedSize,
        color: item.selectedColor,
        quantity: item.quantity,
        unitPriceUgx: item.product.salePriceUgx ?? item.product.priceUgx,
      })),
    });

    const lines = [
      `*${settings.storeName}* — New Order #${orderId}`,
      outOfRange
        ? `Items: ${formatUgx(itemsSubtotal)} • *Outside Preset Zones — Please quote transport fee for this pin!*`
        : `Items: ${formatUgx(itemsSubtotal)} + Transport (${activeZone?.name ?? 'Busia'}): ${formatUgx(deliveryFeeUgx)}`,
      `Total: *${formatUgx(outOfRange ? itemsSubtotal : grandTotal)}*`,
      '',
      `View Full Order Card (Photos & Details):`,
      orderCardUrl,
      ...(mapLoc ? ['', `Delivery Map Pin: ${mapLoc.mapUrl}`] : []),
    ];

    const waNumber = sanitizePhoneForWa(settings.whatsappNumber);
    const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    onClearCart();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex justify-end">
      <div className="neu-surface w-full max-w-md h-full flex flex-col shadow-2xl p-4 sm:p-5 overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-300/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl neu-inset flex items-center justify-center text-[#0f214d]">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading font-bold text-lg text-[#0f214d]">Your Bag</h2>
              <p className="text-xs text-slate-500">
                {items.reduce((s, i) => s + i.quantity, 0)} item(s) selected
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl neu-btn flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-4 space-y-3">
          {items.length === 0 ? (
            <div className="neu-inset p-8 text-center space-y-2 my-6">
              <ShoppingBag className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="font-semibold text-sm text-slate-700">Your bag is empty</div>
              <p className="text-xs text-slate-500">
                Add clothes, sneakers, or accessories to send an order on WhatsApp.
              </p>
            </div>
          ) : (
            items.map((item, idx) => {
              const unitPrice = item.product.salePriceUgx ?? item.product.priceUgx;
              return (
                <div
                  key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}`}
                  className="neu-card-sm p-3 flex gap-3"
                >
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.title}
                    className="w-16 h-20 object-cover rounded-xl shrink-0 bg-white"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-xs sm:text-sm text-slate-900 truncate">
                        {item.product.title}
                      </div>
                      <button
                        onClick={() => onRemoveItem(idx)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Size: <strong>{item.selectedSize}</strong> • {item.selectedColor}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-bold text-xs text-[#0f214d]">
                        {formatUgx(unitPrice * item.quantity)}
                      </span>
                      <div className="flex items-center gap-2 neu-inset px-2 py-1 rounded-lg">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, -1)}
                          className="text-slate-700 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, 1)}
                          className="text-slate-700 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <form onSubmit={handleWhatsAppCheckout} className="pt-3 border-t border-slate-300/60 space-y-3.5 pb-4">
            <div className="neu-inset p-3 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal</span>
                <span className="font-semibold">{formatUgx(itemsSubtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Transport ({activeZone?.name ?? 'Busia'})</span>
                <span className="font-semibold text-[#f95738]">{formatUgx(deliveryFeeUgx)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#0f214d] pt-1 border-t border-slate-300/60">
                <span>Total (with Transport)</span>
                <span className="font-heading text-base">{formatUgx(grandTotal)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <input
                required
                placeholder="Your Full Name *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Phone (e.g. 077...)"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                />
                <input
                  placeholder="Landmark / Gate Note"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  className="w-full px-3 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                />
              </div>
            </div>

            {customer?.savedLocation && (
              <div className="neu-inset p-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-[#0f214d] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#f95738]" /> Last Used Delivery Pin
                  </div>
                  <div className="text-[11px] text-slate-600 truncate">
                    {customer.savedLocation.label}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMapLoc(customer.savedLocation!)}
                  className="px-3 py-1.5 rounded-xl neu-btn text-[11px] font-semibold text-emerald-700 shrink-0 cursor-pointer"
                >
                  Use Again
                </button>
              </div>
            )}

            <DeliveryMapPicker value={mapLoc} onChange={setMapLoc} />

            {/* Transport Fee Pop-Up Banner */}
            {mapLoc && !matchedZone ? (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-1">
                <div className="font-bold text-rose-700 flex items-center gap-1.5">
                  <Truck className="w-4 h-4" /> Outside Preset Delivery Zones
                </div>
                <p className="text-[11px] text-rose-600">
                  Your pin has been saved for our team. We will message you the exact transport fee on WhatsApp!
                </p>
              </div>
            ) : (
              activeZone && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0f214d] flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-[#f95738]" />
                      {matchedZone
                        ? `Zone Matched: ${matchedZone.name}`
                        : 'Select Delivery Zone'}
                    </span>
                    <span className="font-extrabold text-[#f95738]">
                      +{formatUgx(deliveryFeeUgx)}
                    </span>
                  </div>
                  {!matchedZone && zones.length > 0 && (
                    <select
                      value={activeZone.id}
                      onChange={(e) => setManualZoneId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 text-xs font-medium"
                    >
                      {zones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name} — {formatUgx(z.feeUgx)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )
            )}

            {!customer ? (
              <button
                type="button"
                onClick={onRequireAuth}
                className="w-full py-3.5 rounded-2xl neu-btn-dark font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Sign In to Send Order on WhatsApp</span>
              </button>
            ) : (
              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl neu-btn-whatsapp font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send Order &amp; Map Pin on WhatsApp</span>
              </button>
            )}
            <p className="text-[11px] text-center text-slate-500">
              Sends directly to +{sanitizePhoneForWa(settings.whatsappNumber)} on WhatsApp
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
