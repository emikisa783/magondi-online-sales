import React from 'react';
import { ArrowLeft, MapPin, Phone, ShoppingBag, User } from 'lucide-react';
import { formatUgx } from '../data/starterProducts';
import { StoreSettings } from '../types';

export interface SharedOrderPayload {
  orderId: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  deliveryLocation: string;
  deliveryZoneName?: string;
  deliveryFeeUgx?: number;
  itemsSubtotalUgx?: number;
  mapUrl?: string | null;
  totalUgx: number;
  items: {
    title: string;
    imageUrl: string;
    size: string;
    color: string;
    quantity: number;
    unitPriceUgx: number;
  }[];
}

export function encodeOrderLink(payload: SharedOrderPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const base64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${window.location.origin}/?order=${base64}`;
}

export function decodeOrderFromUrl(): SharedOrderPayload | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('order');
    if (!raw) return null;
    const padded = raw.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((raw.length + 3) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as SharedOrderPayload;
  } catch {
    return null;
  }
}

interface OrderCardViewProps {
  order: SharedOrderPayload;
  settings: StoreSettings;
  onBackToStore: () => void;
}

export const OrderCardView: React.FC<OrderCardViewProps> = ({
  order,
  settings,
  onBackToStore,
}) => {
  return (
    <div className="min-h-screen w-full overflow-x-hidden neu-surface py-6 px-3 sm:px-6 flex items-center justify-center">
      <div className="max-w-lg w-full neu-card p-5 sm:p-7 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-300/60">
          <div className="flex items-center gap-2.5">
            <img
              src="./images/magondi-logo.jpg"
              alt="Magondi Logo"
              className="w-10 h-10 rounded-xl bg-white p-1 object-contain shadow-sm"
            />
            <div>
              <div className="font-heading font-extrabold text-base text-[#0f214d]">
                {settings.storeName}
              </div>
              <div className="text-[11px] font-bold text-[#f95738] uppercase tracking-wider">
                Order Card • #{order.orderId}
              </div>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
            WhatsApp Order
          </span>
        </div>

        {/* Product Items with Photos */}
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5 text-[#0f214d]" /> Ordered Items ({order.items.length})
          </div>
          {order.items.map((item, idx) => (
            <div key={idx} className="neu-card-sm p-3 flex items-center gap-3.5">
              <div className="bg-white p-1 rounded-xl shrink-0 shadow-sm">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-16 h-20 object-cover rounded-lg"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="font-heading font-bold text-sm text-[#0f214d] truncate">
                  {item.title}
                </div>
                <div className="text-xs text-slate-600">
                  Size: <strong>{item.size}</strong> • Color: <strong>{item.color}</strong>
                </div>
                <div className="flex items-center justify-between text-xs pt-0.5">
                  <span className="text-slate-500">Qty: {item.quantity}</span>
                  <span className="font-extrabold text-[#0f214d]">
                    {formatUgx(item.unitPriceUgx * item.quantity)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Subtotal, Transport Fee & Grand Total */}
        <div className="neu-inset p-4 space-y-1.5">
          {order.deliveryFeeUgx !== undefined && (
            <>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Items Subtotal</span>
                <span className="font-semibold">
                  {formatUgx(order.itemsSubtotalUgx ?? order.totalUgx - order.deliveryFeeUgx)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600 pb-1.5 border-b border-slate-300/60">
                <span>
                  Transport Fee {order.deliveryZoneName ? `(${order.deliveryZoneName})` : ''}
                </span>
                <span className="font-semibold text-[#f95738]">
                  {formatUgx(order.deliveryFeeUgx)}
                </span>
              </div>
            </>
          )}
          <div className="flex items-center justify-between pt-0.5">
            <span className="text-sm font-bold text-slate-700">Total Amount</span>
            <span className="font-heading text-xl font-extrabold text-[#0f214d]">
              {formatUgx(order.totalUgx)}
            </span>
          </div>
        </div>

        {/* Customer & Delivery Pin */}
        <div className="neu-card-sm p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-semibold text-slate-800">
              <User className="w-4 h-4 text-[#0f214d]" /> {order.customerName}
            </span>
            <a
              href={`tel:${order.customerPhone}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl neu-btn font-semibold text-[#0f214d]"
            >
              <Phone className="w-3.5 h-3.5" /> {order.customerPhone}
            </a>
          </div>

          <div className="flex items-start gap-1.5 text-slate-600 pt-1">
            <MapPin className="w-4 h-4 text-[#f95738] shrink-0 mt-0.5" />
            <span>{order.deliveryLocation}</span>
          </div>

          {order.mapUrl && (
            <a
              href={order.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full mt-2 py-2.5 rounded-xl neu-btn-whatsapp font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <MapPin className="w-4 h-4" /> Open Delivery Pin in Google Maps
            </a>
          )}
        </div>

        <button
          onClick={onBackToStore}
          className="w-full py-3 rounded-xl neu-btn text-xs font-semibold text-[#0f214d] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Open Magondi Storefront
        </button>
      </div>
    </div>
  );
};
