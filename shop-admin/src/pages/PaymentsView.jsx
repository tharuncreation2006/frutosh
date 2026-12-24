import React, { useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { adminApi } from '../services/api';

export default function PaymentsView({ payments, onRefresh }) {
  const [filter, setFilter] = useState('all');
  const [manualModal, setManualModal] = useState(null);
  const [method, setMethod] = useState('UPI');
  const [txnRef, setTxnRef] = useState('');
  const [notes, setNotes] = useState('');

  const visible =
    filter === 'all' ? payments : payments.filter((p) => p.status === filter);

  async function handleRecordManual(e) {
    e.preventDefault();
    try {
      await adminApi.recordManualPayment({
        order_id: manualModal.order_id,
        method,
        transaction_ref: txnRef,
        notes,
      });
      setManualModal(null);
      setTxnRef('');
      setNotes('');
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleRefund(p) {
    if (!confirm(`Mark payment for ${p.order_id} as refunded?`)) return;
    try {
      await adminApi.refundPayment(p.id, 'Refunded by shop owner');
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl font-bold text-gold-light">Payment Management</h2>
        <p className="text-xs text-zinc-400">Verify manual UPI payments, record cash receipts, and track refunds</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', 'pending', 'paid', 'refunded'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
              filter === s
                ? 'bg-gold text-black'
                : 'border border-gold/25 bg-charcoal text-zinc-300 hover:border-gold'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Mobile Cards View */}
      <div className="space-y-3 md:hidden">
        {visible.map((p) => (
          <div key={p.id} className="rounded-2xl border border-gold/20 bg-charcoal p-4 space-y-2.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono font-bold text-gold-light">{p.order_id}</div>
                <div className="font-mono text-[11px] text-zinc-400">{p.id}</div>
              </div>
              <div className="text-right">
                <div className="text-base font-extrabold text-gold-warm">₹{p.amount}</div>
                <span
                  className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                    p.status === 'paid'
                      ? 'bg-emerald-950 text-emerald-300'
                      : p.status === 'refunded'
                      ? 'bg-red-950 text-red-300'
                      : 'bg-amber-950 text-amber-300'
                  }`}
                >
                  {p.status}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2 text-[11px] text-zinc-300">
              <span>
                {p.method} · {p.transaction_ref || 'No Ref'}
              </span>
              <div className="flex gap-2">
                {p.status === 'pending' && (
                  <button
                    onClick={() => {
                      setManualModal(p);
                      setMethod(p.method || 'UPI');
                    }}
                    className="gold-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px]"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Verify / Record
                  </button>
                )}
                {p.status === 'paid' && (
                  <button
                    onClick={() => handleRefund(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-2.5 py-1 text-[11px] text-red-400 hover:bg-red-500/20"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Refund
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-gold/20 bg-charcoal">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-black/40 text-gold-light uppercase">
            <tr>
              <th className="p-3.5">Payment ID</th>
              <th className="p-3.5">Order ID</th>
              <th className="p-3.5">Method</th>
              <th className="p-3.5">Amount</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Ref / Verified By</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {visible.map((p) => (
              <tr key={p.id} className="hover:bg-white/[0.02]">
                <td className="p-3.5 font-mono text-zinc-300">{p.id}</td>
                <td className="p-3.5 font-mono font-bold text-gold-light">{p.order_id}</td>
                <td className="p-3.5 text-zinc-200">{p.method}</td>
                <td className="p-3.5 font-bold text-gold-warm">₹{p.amount}</td>
                <td className="p-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                      p.status === 'paid'
                        ? 'bg-emerald-950 text-emerald-300'
                        : p.status === 'refunded'
                        ? 'bg-red-950 text-red-300'
                        : 'bg-amber-950 text-amber-300'
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="p-3.5 text-zinc-400">
                  {p.transaction_ref || '—'} {p.verified_by ? `(${p.verified_by})` : ''}
                </td>
                <td className="p-3.5 text-right space-x-2">
                  {p.status === 'pending' && (
                    <button
                      onClick={() => {
                        setManualModal(p);
                        setMethod(p.method || 'UPI');
                      }}
                      className="gold-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px]"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Verify / Record
                    </button>
                  )}
                  {p.status === 'paid' && (
                    <button
                      onClick={() => handleRefund(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-2.5 py-1 text-[11px] text-red-400 hover:bg-red-500/20"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {manualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={handleRecordManual}
            className="w-full max-w-sm rounded-2xl border border-gold/40 bg-charcoal p-5 space-y-3"
          >
            <h3 className="font-serif text-lg font-bold text-gold-light">
              Record Payment for {manualModal.order_id}
            </h3>
            <div className="text-lg font-extrabold text-gold-warm">₹{manualModal.amount}</div>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            >
              <option>UPI</option>
              <option>Google Pay</option>
              <option>PhonePe</option>
              <option>Paytm</option>
              <option>Cash on Pickup</option>
              <option>Cash on Delivery</option>
            </select>
            <input
              type="text"
              value={txnRef}
              onChange={(e) => setTxnRef(e.target.value)}
              placeholder="UPI Ref / Receipt Note"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            />
            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setManualModal(null)}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button type="submit" className="gold-btn rounded-xl px-4 py-2 text-xs">
                Confirm Paid
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
