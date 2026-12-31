import React, { useEffect, useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { CartItem, DeliveryLocation, StoreSettings, UserProfile } from '../types';
import { formatUgx, sanitizePhoneForWa } from '../data/starterProducts';
import { DeliveryMapPicker } from './DeliveryMapPicker';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: StoreSettings;
  customer: UserProfile | null;
  onUpdateQty: (idx: number, delta: number) => void;
  onRemoveItem: (idx: number) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  settings,
  customer,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) => {
  const [customerName, setCustomerName] = useState(customer?.name ?? '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone ?? '');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [mapLoc, setMapLoc] = useState<DeliveryLocation | null>(
    customer?.savedLocation ?? null
  );

  useEffect(() => {
    if (customer) {
      if (!customerName) setCustomerName(customer.name);
      if (!customerPhone) setCustomerPhone(customer.phone);
    }
  }, [customer]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => {
    const unit = item.product.salePriceUgx ?? item.product.priceUgx;
    return sum + unit * item.quantity;
  }, 0);

  const handleWhatsAppCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || !customerName.trim() || !customerPhone.trim()) return;

    const locationText =
      [deliveryNotes.trim(), mapLoc?.label].filter(Boolean).join(' — ') ||
      'Pickup / To be confirmed';

    const lines = [
      `Hello *${settings.storeName}*, I would like to place an order:`,
      '',
      ...items.map((item, idx) => {
        const unit = item.product.salePriceUgx ?? item.product.priceUgx;
        return `${idx + 1}. *${item.product.title}* (${item.selectedSize}, ${item.selectedColor}) x${item.quantity} — ${formatUgx(
          unit * item.quantity
        )}`;
      }),
      '',
      `*Total:* ${formatUgx(subtotal)}`,
      `*Name:* ${customerName.trim()}`,
      `*Phone:* ${customerPhone.trim()}`,
      `*Delivery Area:* ${locationText}`,
      ...(mapLoc ? [`*Google Maps Pin:* ${mapLoc.mapUrl}`] : []),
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
            <div className="flex items-center justify-between text-sm font-bold text-[#0f214d]">
              <span>Order Total</span>
              <span className="font-heading text-lg">{formatUgx(subtotal)}</span>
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

            <DeliveryMapPicker value={mapLoc} onChange={setMapLoc} />

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl neu-btn-whatsapp font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Order &amp; Map Pin on WhatsApp</span>
            </button>
            <p className="text-[11px] text-center text-slate-500">
              Sends directly to +{sanitizePhoneForWa(settings.whatsappNumber)} on WhatsApp
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
