import React, { useState } from 'react';
import { AlertTriangle, Edit3, Plus, Trash2, Upload, X } from 'lucide-react';
import { adminApi } from '../services/api';

export default function MenuManagementView({ categories, products, onRefresh }) {
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // product object or 'new'
  const [form, setForm] = useState({});
  const [uploading, setUploading] = useState(false);

  const pendingIceCreams = products.filter((p) => p.price <= 0);

  const visible = products.filter((p) => {
    if (catFilter !== 'all' && p.category_id !== catFilter) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  function openNew() {
    setForm({
      category_id: categories[0]?.id || '',
      name: '',
      description: '',
      price: 100,
      image_url: '',
      is_veg: true,
      is_active: true,
      is_available: true,
      is_popular: false,
      is_recommended: false,
      is_best_seller: false,
    });
    setEditing('new');
  }

  function openEdit(p) {
    setForm({ ...p });
    setEditing(p);
  }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing === 'new') {
        await adminApi.createProduct({ ...form, price: Number(form.price) });
      } else {
        await adminApi.updateProduct(editing.id, {
          category_id: form.category_id,
          name: form.name,
          description: form.description,
          price: Number(form.price),
          image_url: form.image_url,
          is_veg: form.is_veg,
          is_active: form.is_active,
          is_available: form.is_available,
          is_popular: form.is_popular,
          is_recommended: form.is_recommended,
          is_best_seller: form.is_best_seller,
        });
      }
      setEditing(null);
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleQuickPrice(p, newPrice) {
    const val = Number(newPrice);
    if (isNaN(val) || val < 0) return;
    try {
      await adminApi.updateProduct(p.id, { price: val });
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleToggleAvailable(p) {
    try {
      await adminApi.updateProduct(p.id, { is_available: !p.is_available });
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleDelete(p) {
    if (!confirm(`Delete "${p.name}" from menu?`)) return;
    try {
      await adminApi.deleteProduct(p.id);
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadImage(file);
      setForm((f) => ({ ...f, image_url: res.image_url }));
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-gold-light">Menu Management</h2>
          <p className="text-xs text-zinc-400">
            Price &amp; availability updates reflect immediately in the Customer App. Past orders keep their original price.
          </p>
        </div>
        <button onClick={openNew} className="gold-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs">
          <Plus className="h-4 w-4" />
          Add Menu Item
        </button>
      </div>

      {pendingIceCreams.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/30 p-4 text-xs text-amber-200">
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
          <div>
            <strong>{pendingIceCreams.length} item(s) need pricing before online ordering:</strong>{' '}
            {pendingIceCreams.map((x) => x.name).join(', ')}. Enter a price below to enable them in the Customer App.
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search menu item..."
          className="w-full sm:w-64 rounded-xl border border-zinc-700 bg-charcoal px-3.5 py-2 text-sm text-white focus:border-gold focus:outline-none"
        />
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="w-full sm:w-56 rounded-xl border border-zinc-700 bg-charcoal px-3.5 py-2 text-sm text-white focus:border-gold focus:outline-none"
        >
          <option value="all">All Categories ({products.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-gold/20 bg-charcoal">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-black/40 text-gold-light uppercase">
            <tr>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Price (₹)</th>
              <th className="p-3.5">Availability</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {visible.map((p) => (
              <tr key={p.id} className="hover:bg-white/[0.02]">
                <td className="p-3.5">
                  <div className="flex items-center gap-3">
                    {p.image_url && (
                      <img src={p.image_url} alt={p.name} className="h-10 w-10 rounded-lg object-cover" />
                    )}
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-white">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            p.is_veg ? 'bg-emerald-500' : 'bg-red-500'
                          }`}
                        />
                        {p.name}
                      </div>
                      <div className="text-[11px] text-zinc-400 line-clamp-1 max-w-xs">
                        {p.description}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="p-3.5 text-zinc-300">{p.category_name}</td>
                <td className="p-3.5">
                  <input
                    type="number"
                    min="0"
                    defaultValue={p.price}
                    onBlur={(e) => {
                      if (Number(e.target.value) !== p.price) {
                        handleQuickPrice(p, e.target.value);
                      }
                    }}
                    className={`w-24 rounded-lg border px-2.5 py-1 text-sm font-bold focus:outline-none ${
                      p.price <= 0
                        ? 'border-amber-500 bg-amber-950/40 text-amber-300'
                        : 'border-zinc-700 bg-obsidian text-gold-warm focus:border-gold'
                    }`}
                  />
                </td>
                <td className="p-3.5">
                  {p.price <= 0 ? (
                    <span className="rounded-full bg-amber-950 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                      Set Price First
                    </span>
                  ) : (
                    <button
                      onClick={() => handleToggleAvailable(p)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        p.is_available
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                          : 'bg-red-950 text-red-300 border border-red-500/40'
                      }`}
                    >
                      {p.is_available ? 'Active' : 'Sold Out'}
                    </button>
                  )}
                </td>
                <td className="p-3.5 text-right space-x-2">
                  <button
                    onClick={() => openEdit(p)}
                    className="rounded-lg border border-gold/30 p-1.5 text-gold-light hover:bg-gold hover:text-black transition"
                    title="Edit"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(p)}
                    className="rounded-lg border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/20 transition"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-gold/40 bg-charcoal p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-gold-light">
                {editing === 'new' ? 'Add New Product' : `Edit ${editing.name}`}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs text-zinc-400">Product Name</label>
                <input
                  required
                  value={form.name || ''}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">Category</label>
                <select
                  value={form.category_id || ''}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-zinc-400">Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.price ?? 0}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs text-zinc-400">Description</label>
                <textarea
                  rows={2}
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="text-xs text-zinc-400">Image URL or Upload</label>
                <div className="flex gap-2">
                  <input
                    value={form.image_url || ''}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                  />
                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-gold px-3 py-2 text-xs font-semibold text-gold hover:bg-gold hover:text-black">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? '...' : 'Upload'}
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs">
              {[
                ['is_veg', 'Vegetarian'],
                ['is_active', 'Active in Menu'],
                ['is_available', 'Available (In Stock)'],
                ['is_popular', 'Popular'],
                ['is_recommended', 'Recommended'],
                ['is_best_seller', 'Best Seller'],
              ].map(([k, lbl]) => (
                <label key={k} className="flex items-center gap-1.5 cursor-pointer text-zinc-300">
                  <input
                    type="checkbox"
                    checked={Boolean(form[k])}
                    onChange={(e) => setForm({ ...form, [k]: e.target.checked })}
                    className="accent-gold"
                  />
                  {lbl}
                </label>
              ))}
            </div>

            <button type="submit" className="gold-btn w-full rounded-xl py-2.5 text-sm">
              Save Product
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
