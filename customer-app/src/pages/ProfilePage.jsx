import React, { useState } from 'react';
import { Bell, Heart, MapPin, Plus, Trash2, User } from 'lucide-react';
import { api } from '../services/api';
import ProductCard from '../components/ProductCard';

export default function ProfilePage({
  mode, // profile | favorites | notifications
  user,
  setUser,
  products,
  notifications,
  cartMap,
  onAdd,
  onInc,
  onDec,
  onOpenDetail,
  onToggleFav,
  onMarkNotifsRead,
}) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrText, setAddrText] = useState('');
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  if (mode === 'favorites') {
    const favProducts = products.filter((p) => (user.favorites || []).includes(p.id));
    return (
      <div className="space-y-5 pb-20">
        <div className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-red-500 fill-red-500" />
          <h2 className="font-serif text-2xl font-bold text-gold-light">Saved Favorites</h2>
        </div>
        {favProducts.length === 0 ? (
          <div className="rounded-2xl border border-gold/20 bg-charcoal p-10 text-center text-zinc-400">
            No favorite items yet. Tap the heart icon on any dish to save it here!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {favProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                qty={cartMap[p.id]?.quantity || 0}
                isFav={true}
                onAdd={onAdd}
                onInc={onInc}
                onDec={onDec}
                onOpenDetail={onOpenDetail}
                onToggleFav={onToggleFav}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'notifications') {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-gold" />
            <h2 className="font-serif text-2xl font-bold text-gold-light">Order Notifications</h2>
          </div>
          {notifications.length > 0 && (
            <button
              onClick={onMarkNotifsRead}
              className="text-xs font-semibold text-gold hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-2xl border border-gold/20 bg-charcoal p-10 text-center text-zinc-400">
            No notifications yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-4 ${
                  n.is_read
                    ? 'border-zinc-800 bg-charcoal/70'
                    : 'border-gold/40 bg-gold/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <strong className="text-sm text-gold-light">{n.title}</strong>
                  <span className="text-[11px] text-zinc-500">
                    {new Date(n.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-300">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateMe({ name, email });
      setUser(updated);
      alert('Profile updated!');
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddAddress(e) {
    e.preventDefault();
    if (!addrText.trim()) return;
    try {
      const updated = await api.addAddress({ label: addrLabel, address: addrText.trim() });
      setUser(updated);
      setAddrText('');
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleDeleteAddress(id) {
    try {
      const updated = await api.deleteAddress(id);
      setUser(updated);
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-3xl grid gap-6 md:grid-cols-2 pb-20">
      <form
        onSubmit={handleSaveProfile}
        className="min-w-0 rounded-3xl border border-gold/25 bg-charcoal p-4 sm:p-6 space-y-4 h-fit"
      >
        <div className="flex items-center gap-2 text-gold-light">
          <User className="h-5 w-5" />
          <h3 className="font-serif text-xl font-bold">My Profile</h3>
        </div>
        <div>
          <label className="text-xs text-zinc-400">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3.5 py-2 text-sm text-white focus:border-gold focus:outline-none"
          />
        </div>
        <div>
          <label className="text-xs text-zinc-400">Mobile Number</label>
          <input
            type="text"
            disabled
            value={user.phone}
            className="mt-1 w-full rounded-xl border border-zinc-800 bg-black/40 px-3.5 py-2 text-sm text-zinc-400"
          />
        </div>
        <div>
          <label className="text-xs text-zinc-400">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3.5 py-2 text-sm text-white focus:border-gold focus:outline-none"
          />
        </div>
        <button disabled={saving} className="gold-btn w-full rounded-xl py-2.5 text-sm">
          {saving ? 'Saving...' : 'Update Profile'}
        </button>
      </form>

      <div className="min-w-0 rounded-3xl border border-gold/25 bg-charcoal p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 text-gold-light">
          <MapPin className="h-5 w-5" />
          <h3 className="font-serif text-xl font-bold">Saved Addresses</h3>
        </div>

        <div className="space-y-2">
          {(user.addresses || []).length === 0 ? (
            <p className="text-xs text-zinc-500">No saved addresses yet.</p>
          ) : (
            user.addresses.map((a) => (
              <div
                key={a.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs"
              >
                <div>
                  <span className="font-bold text-gold-light">{a.label}</span>
                  <p className="text-zinc-300 mt-0.5">{a.address}</p>
                </div>
                <button
                  onClick={() => handleDeleteAddress(a.id)}
                  className="text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddAddress} className="space-y-2 border-t border-white/10 pt-3">
          <input
            type="text"
            value={addrLabel}
            onChange={(e) => setAddrLabel(e.target.value)}
            placeholder="Label (Home, Work)"
            className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-xs text-white focus:border-gold focus:outline-none"
          />
          <textarea
            rows={2}
            value={addrText}
            onChange={(e) => setAddrText(e.target.value)}
            placeholder="Full delivery address..."
            className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-xs text-white focus:border-gold focus:outline-none"
          />
          <button className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-gold py-2 text-xs font-semibold text-gold hover:bg-gold hover:text-black transition">
            <Plus className="h-3.5 w-3.5" />
            Add Address
          </button>
        </form>
      </div>
    </div>
  );
}
