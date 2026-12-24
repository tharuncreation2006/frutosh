import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Edit3,
  Minus,
  Package,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';

function getTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getExpiryStatus(expiryDate, todayStr) {
  if (!expiryDate) return { code: 'none', label: 'No Expiry', cls: 'bg-zinc-800 text-zinc-400 border-zinc-700' };
  const diffMs = new Date(`${expiryDate}T00:00:00`) - new Date(`${todayStr}T00:00:00`);
  const days = Math.round(diffMs / 86400000);
  if (days < 0) {
    return { code: 'expired', label: `Expired (${Math.abs(days)}d ago)`, cls: 'bg-red-950 text-red-300 border-red-500/40' };
  }
  if (days === 0) {
    return { code: 'soon', label: 'Expires Today', cls: 'bg-amber-950 text-amber-300 border-amber-500/40' };
  }
  if (days <= 7) {
    return { code: 'soon', label: `Expires in ${days}d`, cls: 'bg-amber-950 text-amber-300 border-amber-500/40' };
  }
  return { code: 'fresh', label: 'Fresh', cls: 'bg-emerald-950 text-emerald-300 border-emerald-500/40' };
}

export default function InventoryView({ inventory = [], onRefresh }) {
  const todayStr = getTodayStr();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | soon | expired | low
  const [editing, setEditing] = useState(null); // null | 'new' | item
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const stats = useMemo(() => {
    let totalValue = 0;
    let expiringSoon = 0;
    let expired = 0;
    let lowStock = 0;
    for (const item of inventory) {
      totalValue += Number(item.count || 0) * Number(item.price || 0);
      if (Number(item.count || 0) <= 5) lowStock += 1;
      const st = getExpiryStatus(item.expiry_date, todayStr);
      if (st.code === 'soon') expiringSoon += 1;
      if (st.code === 'expired') expired += 1;
    }
    return { totalItems: inventory.length, totalValue, expiringSoon, expired, lowStock };
  }, [inventory, todayStr]);

  const visible = useMemo(() => {
    return inventory.filter((item) => {
      if (search && !item.name.toLowerCase().includes(search.toLowerCase()) && !(item.category || '').toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      const st = getExpiryStatus(item.expiry_date, todayStr);
      if (filter === 'soon' && st.code !== 'soon') return false;
      if (filter === 'expired' && st.code !== 'expired') return false;
      if (filter === 'low' && Number(item.count || 0) > 5) return false;
      return true;
    });
  }, [inventory, search, filter, todayStr]);

  function openNew() {
    setForm({
      name: '',
      category: 'Ingredients',
      count: 1,
      unit: 'pcs',
      price: 0,
      stock_date: todayStr,
      expiry_date: '',
      notes: '',
    });
    setEditing('new');
  }

  function openEdit(item) {
    setForm({ ...item });
    setEditing(item);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        category: form.category || 'General',
        count: Number(form.count || 0),
        unit: form.unit || 'pcs',
        price: Number(form.price || 0),
        stock_date: form.stock_date || todayStr,
        expiry_date: form.expiry_date || null,
        notes: form.notes || '',
      };
      if (editing === 'new') {
        await adminApi.createInventoryItem(payload);
      } else {
        await adminApi.updateInventoryItem(editing.id, payload);
      }
      setEditing(null);
      onRefresh();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickCount(item, delta) {
    const nextCount = Math.max(0, Number(item.count || 0) + delta);
    try {
      await adminApi.updateInventoryItem(item.id, { count: nextCount });
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleDelete(item) {
    if (!confirm(`Delete "${item.name}" from inventory?`)) return;
    try {
      await adminApi.deleteInventoryItem(item.id);
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-gold-light">Inventory Management</h2>
          <p className="text-xs text-zinc-400">
            Track stock count, unit price, purchase date, and expiry dates
          </p>
        </div>
        <button onClick={openNew} className="gold-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs">
          <Plus className="h-4 w-4" />
          Add Inventory Item
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-gold/25 bg-charcoal p-4">
          <div className="text-[11px] text-zinc-400 uppercase">Total Stock Items</div>
          <div className="mt-1 text-2xl font-extrabold text-white">{stats.totalItems}</div>
        </div>
        <div className="rounded-2xl border border-gold/25 bg-charcoal p-4">
          <div className="text-[11px] text-zinc-400 uppercase">Total Stock Value</div>
          <div className="mt-1 text-2xl font-extrabold text-gold-warm">
            ₹{stats.totalValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-500/30 bg-charcoal p-4">
          <div className="text-[11px] text-amber-300 uppercase">Expiring Within 7d</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-300">{stats.expiringSoon}</div>
        </div>
        <div className="rounded-2xl border border-red-500/30 bg-charcoal p-4">
          <div className="text-[11px] text-red-300 uppercase">Expired / Low Stock</div>
          <div className="mt-1 text-2xl font-extrabold text-red-300">
            {stats.expired} <span className="text-xs font-normal text-zinc-400">/ {stats.lowStock} low</span>
          </div>
        </div>
      </div>

      {(stats.expired > 0 || stats.expiringSoon > 0) && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/30 p-3.5 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            {stats.expired > 0 && <strong>{stats.expired} item(s) expired. </strong>}
            {stats.expiringSoon > 0 && <span>{stats.expiringSoon} item(s) expiring within 7 days.</span>}
          </span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search inventory item or category..."
          className="w-full sm:w-64 rounded-xl border border-zinc-700 bg-charcoal px-3.5 py-2 text-sm text-white focus:border-gold focus:outline-none"
        />
        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            ['all', `All (${inventory.length})`],
            ['soon', `Expiring Soon (${stats.expiringSoon})`],
            ['expired', `Expired (${stats.expired})`],
            ['low', `Low Stock ≤5 (${stats.lowStock})`],
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
                filter === k
                  ? 'bg-gold text-black'
                  : 'border border-gold/25 bg-charcoal text-zinc-300 hover:border-gold'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Cards View */}
      <div className="space-y-3 md:hidden">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-gold/20 bg-charcoal p-8 text-center text-xs text-zinc-400">
            <Package className="mx-auto mb-2 h-8 w-8 text-gold/30" />
            No inventory items yet. Click &ldquo;Add Inventory Item&rdquo; to track stock.
          </div>
        ) : (
          visible.map((item) => {
            const st = getExpiryStatus(item.expiry_date, todayStr);
            const val = Number(item.count || 0) * Number(item.price || 0);
            return (
              <div key={item.id} className="rounded-2xl border border-gold/20 bg-charcoal p-3.5 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-white truncate">{item.name}</div>
                    <div className="text-[11px] text-zinc-400">
                      {item.category}
                      {item.notes ? ` · ${item.notes}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg border border-gold/30 p-1.5 text-gold-light hover:bg-gold hover:text-black transition"
                      title="Edit"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="rounded-lg border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/20 transition"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2.5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-obsidian px-2 py-1">
                    <button
                      type="button"
                      onClick={() => handleQuickCount(item, -1)}
                      className="text-gold hover:text-white"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-[44px] text-center font-bold text-white">
                      {item.count} {item.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuickCount(item, 1)}
                      className="text-gold hover:text-white"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-gold-warm">₹{Number(item.price).toFixed(2)}</span>
                    <span className="text-zinc-400"> · Val ₹{val.toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-300">
                  <span>Date: {item.stock_date}</span>
                  <div className="flex items-center gap-1.5">
                    <span>Exp: {item.expiry_date || '—'}</span>
                    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-gold/20 bg-charcoal">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-black/40 text-gold-light uppercase">
            <tr>
              <th className="p-3.5">Item</th>
              <th className="p-3.5">Count</th>
              <th className="p-3.5">Price (₹)</th>
              <th className="p-3.5">Value</th>
              <th className="p-3.5">Date</th>
              <th className="p-3.5">Expiry Date</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-zinc-400">
                  <Package className="mx-auto mb-2 h-8 w-8 text-gold/30" />
                  No inventory items yet. Click &ldquo;Add Inventory Item&rdquo; to track stock.
                </td>
              </tr>
            ) : (
              visible.map((item) => {
                const st = getExpiryStatus(item.expiry_date, todayStr);
                const val = Number(item.count || 0) * Number(item.price || 0);
                return (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="p-3.5">
                      <div className="font-semibold text-white">{item.name}</div>
                      <div className="text-[11px] text-zinc-400">
                        {item.category}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-obsidian px-2 py-1">
                        <button
                          type="button"
                          onClick={() => handleQuickCount(item, -1)}
                          className="text-gold hover:text-white"
                          title="Decrease count"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[44px] text-center font-bold text-white">
                          {item.count} {item.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickCount(item, 1)}
                          className="text-gold hover:text-white"
                          title="Increase count"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="p-3.5 font-semibold text-gold-warm">
                      ₹{Number(item.price).toFixed(2)}
                    </td>
                    <td className="p-3.5 font-semibold text-zinc-200">
                      ₹{val.toFixed(2)}
                    </td>
                    <td className="p-3.5 text-zinc-300 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                        {item.stock_date}
                      </span>
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <span className="text-zinc-200">{item.expiry_date || '—'}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                          {st.label}
                        </span>
                      </div>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="rounded-lg border border-gold/30 p-1.5 text-gold-light hover:bg-gold hover:text-black transition"
                        title="Edit"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="rounded-lg border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/20 transition"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-3xl border border-gold/40 bg-charcoal p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-gold-light">
                {editing === 'new' ? 'Add Inventory Item' : `Edit ${editing.name}`}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs text-zinc-400">Item Name</label>
                <input
                  required
                  value={form.name || ''}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Mozzarella Cheese, Mint Leaves, Fries Pack"
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">Category</label>
                <input
                  value={form.category || ''}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Ingredients, Dairy, Packaging..."
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">Unit</label>
                <select
                  value={form.unit || 'pcs'}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                >
                  {['pcs', 'kg', 'g', 'L', 'ml', 'packs', 'boxes', 'bottles'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-zinc-400">Count (Quantity)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={form.count ?? 0}
                  onChange={(e) => setForm({ ...form, count: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">Price per Unit (₹)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={form.price ?? 0}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">Date (Stock / Purchase Date)</label>
                <input
                  type="date"
                  required
                  value={form.stock_date || todayStr}
                  onChange={(e) => setForm({ ...form, stock_date: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">Expiry Date</label>
                <input
                  type="date"
                  value={form.expiry_date || ''}
                  onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs text-zinc-400">Notes (optional)</label>
                <input
                  value={form.notes || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Supplier, batch, or storage note"
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>
            </div>

            <button type="submit" disabled={saving} className="gold-btn w-full rounded-xl py-2.5 text-sm">
              {saving ? 'Saving...' : 'Save Inventory Item'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
