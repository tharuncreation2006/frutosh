import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../services/api';

export default function CouponsView({ coupons, onRefresh }) {
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState('percentage');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrder, setMinOrder] = useState(150);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await adminApi.createCoupon({
        code: code.trim().toUpperCase(),
        description,
        discount_type: discountType,
        discount_value: Number(discountValue),
        min_order_amount: Number(minOrder),
        is_active: true,
      });
      setCode('');
      setDescription('');
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function toggleActive(c) {
    await adminApi.updateCoupon(c.id, { is_active: !c.is_active });
    onRefresh();
  }

  async function remove(id) {
    if (!confirm('Delete this coupon?')) return;
    await adminApi.deleteCoupon(id);
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-gold-light">Offers &amp; Coupons</h2>
        <p className="text-xs text-zinc-400">Create promotional discount codes for FRUTOSH CAFÉ customers</p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-gold/25 bg-charcoal p-5 grid gap-3 sm:grid-cols-5 items-end"
      >
        <div>
          <label className="text-xs text-zinc-400">Code</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CAFE20"
            className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm uppercase text-white"
          />
        </div>
        <div>
          <label className="text-xs text-zinc-400">Type</label>
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed (₹)</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-zinc-400">Discount Value</label>
          <input
            type="number"
            min="1"
            required
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="text-xs text-zinc-400">Min Order (₹)</label>
          <input
            type="number"
            min="0"
            value={minOrder}
            onChange={(e) => setMinOrder(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
          />
        </div>
        <button type="submit" className="gold-btn rounded-xl py-2.5 text-xs flex items-center justify-center gap-1.5">
          <Plus className="h-4 w-4" />
          Add Coupon
        </button>
        <div className="sm:col-span-5">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Offer description (e.g., 20% off on weekend orders)"
            className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-xs text-white"
          />
        </div>
      </form>

      <div className="grid gap-3 md:grid-cols-2">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/20 bg-charcoal p-4 min-w-0"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-base font-bold text-gold-light">{c.code}</span>
                <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-[11px] font-semibold text-gold-warm">
                  {c.discount_type === 'percentage' ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`}
                </span>
              </div>
              <div className="text-xs text-zinc-400 mt-1">
                {c.description || 'Discount offer'} · Min order ₹{c.min_order_amount}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleActive(c)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                  c.is_active
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {c.is_active ? 'Active' : 'Disabled'}
              </button>
              <button onClick={() => remove(c.id)} className="text-zinc-500 hover:text-red-400">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
