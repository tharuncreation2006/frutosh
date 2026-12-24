import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { adminApi } from '../services/api';

export default function CustomersView({ customers, onRefresh }) {
  const [search, setSearch] = useState('');

  const filtered = customers.filter(
    (c) =>
      !search ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      (c.email && c.email.toLowerCase().includes(search.toLowerCase()))
  );

  async function toggleBlock(id) {
    try {
      await adminApi.toggleBlockCustomer(id);
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-gold-light">Customer Management</h2>
          <p className="text-xs text-zinc-400">View registered customers, purchase frequency &amp; account status</p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, email..."
          className="w-full sm:w-64 rounded-xl border border-zinc-700 bg-charcoal px-3.5 py-2 text-sm text-white focus:border-gold focus:outline-none"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="min-w-0 rounded-2xl border border-gold/20 bg-charcoal p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <strong className="text-base text-white">{c.name}</strong>
                  <span className="font-mono text-[11px] text-gold">{c.id}</span>
                  {c.is_blocked && (
                    <span className="rounded-full bg-red-950 px-2 py-0.5 text-[10px] text-red-300">
                      Blocked
                    </span>
                  )}
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  📞 {c.phone} {c.email ? `· ${c.email}` : ''}
                </div>
              </div>
              <button
                onClick={() => toggleBlock(c.id)}
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  c.is_blocked
                    ? 'border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10'
                    : 'border-red-500/40 text-red-400 hover:bg-red-500/10'
                }`}
              >
                {c.is_blocked ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                {c.is_blocked ? 'Unblock' : 'Block'}
              </button>
            </div>

            <div className="flex gap-4 text-xs border-y border-white/5 py-2">
              <span>
                Orders: <strong className="text-gold-light">{c.order_count}</strong>
              </span>
              <span>
                Total Spent: <strong className="text-gold-warm">₹{c.total_spent}</strong>
              </span>
            </div>

            {c.recent_orders?.length > 0 && (
              <div className="space-y-1 text-[11px] text-zinc-400">
                <div className="font-semibold text-zinc-300">Recent Orders:</div>
                {c.recent_orders.map((ro) => (
                  <div key={ro.order_id} className="flex justify-between">
                    <span>{ro.order_id} ({ro.order_status})</span>
                    <span className="text-gold-warm">₹{ro.total_amount}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
