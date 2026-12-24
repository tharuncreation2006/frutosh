import React, { useState } from 'react';
import { Printer, X, Check, Ban } from 'lucide-react';
import { adminApi } from '../services/api';

const STATUS_TABS = [
  ['all', 'All Orders'],
  ['placed', 'New / Placed'],
  ['accepted', 'Accepted'],
  ['preparing', 'Preparing'],
  ['ready', 'Ready'],
  ['out_for_delivery', 'Out for Delivery'],
  ['completed', 'Completed'],
  ['rejected', 'Rejected'],
  ['cancelled', 'Cancelled'],
];

export default function OrdersView({ orders, settings, onRefresh }) {
  const [filter, setFilter] = useState('all');
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const visible =
    filter === 'all' ? orders : orders.filter((o) => o.order_status === filter);

  async function changeStatus(orderId, status, reason = '') {
    try {
      await adminApi.updateOrderStatus(orderId, status, reason);
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  function nextAction(o) {
    switch (o.order_status) {
      case 'placed':
        return { label: 'Accept Order', next: 'accepted' };
      case 'accepted':
        return { label: 'Start Preparing', next: 'preparing' };
      case 'preparing':
        return { label: 'Mark Ready', next: 'ready' };
      case 'ready':
        return o.order_type === 'delivery'
          ? { label: 'Out for Delivery', next: 'out_for_delivery' }
          : { label: 'Complete Order', next: 'completed' };
      case 'out_for_delivery':
        return { label: 'Complete Order', next: 'completed' };
      default:
        return null;
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-gold-light">Live Order Management</h2>
          <p className="text-xs text-zinc-400">Accept, prepare, dispatch and print receipts in real time</p>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === k
                ? 'bg-gold text-black'
                : 'border border-gold/25 bg-charcoal text-zinc-300 hover:border-gold'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-charcoal p-12 text-center text-zinc-500">
          No orders in this status.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((o) => {
            const nxt = nextAction(o);
            const canReject = ['placed', 'accepted', 'preparing'].includes(o.order_status);
            return (
              <div
                key={o.order_id}
                className="min-w-0 rounded-2xl border border-gold/25 bg-charcoal p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-gold-light">
                          {o.order_id}
                        </span>
                        <span className="inline-flex items-center whitespace-nowrap rounded-full bg-gold/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-gold-warm">
                          {o.order_status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-300 mt-1">
                        <strong>{o.customer_name}</strong> · 📞 {o.customer_phone}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {new Date(o.created_at).toLocaleString()} ·{' '}
                        <span className="uppercase">{o.order_type.replace('_', ' ')}</span>
                        {o.table_number ? ` · Table ${o.table_number}` : ''}
                      </div>
                      {o.delivery_address && (
                        <div className="text-[11px] text-zinc-400 mt-0.5">
                          📍 {o.delivery_address}
                        </div>
                      )}
                    </div>

                    <div className="text-right">
                      <div className="text-xl font-extrabold text-gold-warm">
                        ₹{Number(o.total_amount).toFixed(0)}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {o.payment_method} ·{' '}
                        <span className={o.payment_status === 'paid' ? 'text-emerald-400' : 'text-amber-400'}>
                          {o.payment_status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-black/35 p-3 text-xs space-y-1">
                    {o.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-zinc-200">
                        <span>
                          {item.product_name} × {item.quantity}
                          {item.special_instructions ? (
                            <span className="text-gold-light italic ml-1">
                              ({item.special_instructions})
                            </span>
                          ) : null}
                        </span>
                        <span>₹{item.total}</span>
                      </div>
                    ))}
                  </div>

                  {o.special_instructions && (
                    <div className="text-xs italic text-amber-300">
                      Note: {o.special_instructions}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                  {nxt && (
                    <button
                      onClick={() => changeStatus(o.order_id, nxt.next)}
                      className="gold-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {nxt.label}
                    </button>
                  )}
                  {canReject && (
                    <button
                      onClick={() => {
                        setRejectModal(o.order_id);
                        setRejectReason('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/20"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
                  <button
                    onClick={() => setReceiptOrder(o)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 px-3 py-2 text-xs font-semibold text-gold-light hover:bg-gold hover:text-black transition"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Receipt
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gold/40 bg-charcoal p-5 space-y-4">
            <h3 className="font-serif text-lg font-bold text-gold-light">
              Reject Order {rejectModal}
            </h3>
            <input
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason (e.g., Item out of stock)"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3.5 py-2 text-sm text-white focus:border-gold focus:outline-none"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setRejectModal(null)}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  changeStatus(rejectModal, 'rejected', rejectReason || 'Rejected by shop');
                  setRejectModal(null);
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gold/40 bg-charcoal p-5 space-y-4">
            <div className="flex items-center justify-between no-print">
              <h3 className="font-serif text-lg font-bold text-gold-light">Order Receipt</h3>
              <button onClick={() => setReceiptOrder(null)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="rounded-xl bg-white p-4 font-mono text-xs text-black">
              <div className="text-center border-b border-dashed border-zinc-400 pb-2 mb-2">
                <div className="font-bold text-sm">
                  {settings?.shop_name || 'FRUTOSH CAFÉ'}
                </div>
                <div>{settings?.tagline || 'Freshness with Personal Touch'}</div>
                <div className="mt-1 text-[10px] leading-snug text-zinc-700">
                  {settings?.shop_address || '135, Lakshminagar Busstop Near, Mudichur, Chennai - 600048'}
                </div>
                <div className="text-[10px] text-zinc-600">
                  Ph: {settings?.contact_phone || '+91 80567 41226'}
                </div>
              </div>
              <div>Order: {receiptOrder.order_id}</div>
              <div>Customer: {receiptOrder.customer_name} ({receiptOrder.customer_phone})</div>
              <div>Type: {receiptOrder.order_type}</div>
              <hr className="my-2 border-dashed border-zinc-400" />
              {receiptOrder.items.map((x, i) => (
                <div key={i} className="flex justify-between">
                  <span>{x.product_name} ×{x.quantity}</span>
                  <span>₹{x.total}</span>
                </div>
              ))}
              <hr className="my-2 border-dashed border-zinc-400" />
              <div className="flex justify-between font-bold text-sm">
                <span>TOTAL</span>
                <span>₹{receiptOrder.total_amount}</span>
              </div>
              <div className="mt-1">
                Payment: {receiptOrder.payment_method} ({receiptOrder.payment_status})
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="gold-btn w-full rounded-xl py-2.5 text-sm no-print"
            >
              Print Bill
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
