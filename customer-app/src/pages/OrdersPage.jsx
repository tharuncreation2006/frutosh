import React, { useState } from 'react';
import { FileText, RefreshCw, Search, XCircle } from 'lucide-react';
import { api } from '../services/api';

const TRACK_STEPS = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready / Out' },
  { key: 'completed', label: 'Completed' },
];

function getStepIndex(status) {
  if (status === 'out_for_delivery') return 3;
  return TRACK_STEPS.findIndex((s) => s.key === status);
}

export default function OrdersPage({
  orders,
  user,
  onReorder,
  onViewInvoice,
  onRefreshOrders,
  onOpenAuth,
}) {
  const [lookupId, setLookupId] = useState('');
  const [lookedUpOrder, setLookedUpOrder] = useState(null);
  const [lookupErr, setLookupErr] = useState('');

  async function handleLookup(e) {
    e.preventDefault();
    setLookupErr('');
    if (!lookupId.trim()) return;
    try {
      const o = await api.getOrder(lookupId.trim().toUpperCase());
      setLookedUpOrder(o);
    } catch (err) {
      setLookedUpOrder(null);
      setLookupErr(err.message);
    }
  }

  async function handleCancel(orderId) {
    if (!confirm(`Cancel order ${orderId}?`)) return;
    try {
      await api.cancelOrder(orderId);
      onRefreshOrders();
    } catch (err) {
      alert(err.message);
    }
  }

  const displayOrders = lookedUpOrder ? [lookedUpOrder] : orders;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-2xl font-bold text-gold-light">
          Order Tracking &amp; History
        </h2>
        <form onSubmit={handleLookup} className="flex w-full sm:w-auto flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="Track Order ID (e.g. FRU10001)"
              className="w-full sm:w-56 rounded-full border border-gold/30 bg-charcoal py-1.5 pl-9 pr-4 text-xs text-white focus:border-gold focus:outline-none"
            />
          </div>
          <button className="shrink-0 rounded-full border border-gold px-3.5 py-1.5 text-xs font-semibold text-gold hover:bg-gold hover:text-black transition">
            Track
          </button>
          {lookedUpOrder && (
            <button
              type="button"
              onClick={() => {
                setLookedUpOrder(null);
                setLookupId('');
              }}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Reset
            </button>
          )}
        </form>
      </div>

      {lookupErr && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-2 text-xs text-red-300">
          {lookupErr}
        </div>
      )}

      {!user && !lookedUpOrder && (
        <div className="rounded-2xl border border-gold/25 bg-charcoal p-6 text-center space-y-3">
          <p className="text-sm text-zinc-300">
            Sign in to view your full order history and receive live order status alerts, or track any order by its Order ID above.
          </p>
          <button onClick={onOpenAuth} className="gold-btn rounded-full px-5 py-2 text-xs">
            Sign In
          </button>
        </div>
      )}

      {displayOrders.length === 0 ? (
        user && (
          <div className="rounded-2xl border border-gold/20 bg-charcoal p-10 text-center text-zinc-400">
            You haven&apos;t placed any orders yet.
          </div>
        )
      ) : (
        <div className="space-y-4">
          {displayOrders.map((o) => {
            const stepIdx = getStepIndex(o.order_status);
            const isClosed = ['rejected', 'cancelled'].includes(o.order_status);

            return (
              <div
                key={o.order_id}
                className="rounded-2xl border border-gold/25 bg-charcoal p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-bold text-gold-light">
                        {o.order_id}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                          isClosed
                            ? 'bg-red-950 text-red-300'
                            : o.order_status === 'completed'
                            ? 'bg-emerald-950 text-emerald-300'
                            : 'bg-gold/20 text-gold-warm'
                        }`}
                      >
                        {o.order_status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {new Date(o.created_at).toLocaleString()} · {o.order_type.replace('_', ' ')}
                      {o.table_number ? ` · Table ${o.table_number}` : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-extrabold text-gold-warm">
                      ₹{Number(o.total_amount).toFixed(0)}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {o.payment_method} ·{' '}
                      <span
                        className={
                          o.payment_status === 'paid' ? 'text-emerald-400' : 'text-amber-400'
                        }
                      >
                        {o.payment_status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress Tracker */}
                {!isClosed ? (
                  <div className="grid grid-cols-5 gap-1.5 pt-1">
                    {TRACK_STEPS.map((st, idx) => (
                      <div key={st.key} className="space-y-1">
                        <div
                          className={`h-1.5 rounded-full transition-all ${
                            idx <= stepIdx ? 'bg-gradient-to-r from-gold to-gold-warm' : 'bg-zinc-800'
                          }`}
                        />
                        <div
                          className={`text-[10px] text-center ${
                            idx <= stepIdx ? 'text-gold-light font-semibold' : 'text-zinc-500'
                          }`}
                        >
                          {st.label}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  o.rejection_reason && (
                    <div className="rounded-xl bg-red-950/40 px-3 py-2 text-xs text-red-300">
                      Reason: {o.rejection_reason}
                    </div>
                  )
                )}

                {/* Items */}
                <div className="rounded-xl bg-black/30 p-3 text-xs space-y-1">
                  {o.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-zinc-200">
                      <span>
                        {item.product_name} × {item.quantity}
                      </span>
                      <span>₹{Number(item.total).toFixed(0)}</span>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => onViewInvoice(o)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 px-3 py-1.5 text-xs font-semibold text-gold-light hover:bg-gold hover:text-black transition"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Invoice
                  </button>
                  <button
                    onClick={() => onReorder(o)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 px-3 py-1.5 text-xs font-semibold text-gold-light hover:bg-gold hover:text-black transition"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reorder
                  </button>
                  {user && o.order_status === 'placed' && (
                    <button
                      onClick={() => handleCancel(o.order_id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20 transition"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
