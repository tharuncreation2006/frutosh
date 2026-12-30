import React from 'react';
import { Printer, X } from 'lucide-react';

export default function InvoiceModal({ order, settings, onClose }) {
  if (!order) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-gold/40 bg-charcoal p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between no-print">
          <h3 className="font-serif text-lg font-bold text-gold-light">Tax Invoice / Receipt</h3>
          <button onClick={onClose} className="rounded-full p-1 text-zinc-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="rounded-xl bg-white p-5 font-mono text-xs text-black shadow-inner">
          <div className="text-center border-b border-dashed border-zinc-400 pb-3 mb-3">
            <div className="text-base font-bold tracking-widest">
              {settings?.shop_name || 'FRUTOSH CAFÉ'}
            </div>
            <div className="text-[11px] text-zinc-600">
              {settings?.tagline || 'Freshness with Personal Touch'}
            </div>
            <div className="mt-1 text-[10px] leading-snug text-zinc-700">
              {settings?.shop_address || '135, Lakshminagar Busstop Near, Mudichur, Chennai - 600048'}
            </div>
            <div className="text-[10px] text-zinc-600">
              Ph: {settings?.contact_phone || '+91 80567 41226'}
            </div>
          </div>

          <div className="space-y-1 mb-3 text-[11px]">
            <div className="flex justify-between">
              <span>Order ID:</span>
              <strong>{order.order_id}</strong>
            </div>
            <div className="flex justify-between">
              <span>Date:</span>
              <span>{new Date(order.created_at).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Customer:</span>
              <span>{order.customer_name} ({order.customer_phone})</span>
            </div>
            <div className="flex justify-between">
              <span>Order Type:</span>
              <span className="uppercase">{order.order_type.replace('_', ' ')}</span>
            </div>
            {order.delivery_address && (
              <div className="text-zinc-700">Addr: {order.delivery_address}</div>
            )}
            {order.table_number && (
              <div className="text-zinc-700">Table: {order.table_number}</div>
            )}
          </div>

          <div className="border-t border-b border-dashed border-zinc-400 py-2 space-y-1.5">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex justify-between">
                <span>
                  {item.product_name} × {item.quantity}
                </span>
                <span>₹{Number(item.total).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="mt-3 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{Number(order.subtotal).toFixed(2)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({order.coupon_code})</span>
                <span>-₹{Number(order.discount).toFixed(2)}</span>
              </div>
            )}
            {order.tax_amount > 0 && (
              <div className="flex justify-between">
                <span>Taxes (GST)</span>
                <span>₹{Number(order.tax_amount).toFixed(2)}</span>
              </div>
            )}
            {order.delivery_charge > 0 && (
              <div className="flex justify-between">
                <span>Delivery</span>
                <span>₹{Number(order.delivery_charge).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-zinc-400 pt-2 text-sm font-bold">
              <span>TOTAL</span>
              <span>₹{Number(order.total_amount).toFixed(2)}</span>
            </div>
          </div>

          <div className="mt-3 border-t border-dashed border-zinc-400 pt-2 text-center text-[11px]">
            <div>
              Payment: {order.payment_method} ({order.payment_status.toUpperCase()})
            </div>
            <div className="mt-1 font-semibold">Thank you for visiting FRUTOSH CAFÉ!</div>
          </div>
        </div>

        <div className="mt-4 flex gap-2 no-print">
          <button
            onClick={() => window.print()}
            className="gold-btn flex-1 rounded-xl py-2.5 text-sm flex items-center justify-center gap-2"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <button
            onClick={onClose}
            className="rounded-xl border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 hover:border-gold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
