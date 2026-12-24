import React from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  Package,
  ShoppingBag,
  TrendingUp,
  XCircle,
} from 'lucide-react';

export default function DashboardView({ analytics }) {
  if (!analytics) {
    return <div className="p-8 text-zinc-400">Loading real-time dashboard...</div>;
  }

  const { kpis, daily_sales, best_sellers, category_sales, payment_stats } = analytics;
  const maxDaily = Math.max(...(daily_sales.map((d) => d.revenue) || [1]), 1);

  const primaryCards = [
    { label: "Today's Orders", val: kpis.today_orders, icon: ShoppingBag, accent: 'text-gold-light' },
    { label: "Today's Sales", val: `₹${kpis.today_revenue}`, icon: IndianRupee, accent: 'text-gold-warm' },
    { label: 'Pending Orders', val: kpis.pending_orders, icon: Clock, accent: 'text-amber-400' },
    { label: 'Active Menu Items', val: `${kpis.active_products} / ${kpis.total_products}`, icon: Package, accent: 'text-emerald-400' },
  ];

  const secondaryCards = [
    { label: 'Total Orders', val: kpis.total_orders, icon: TrendingUp },
    { label: 'Completed Orders', val: kpis.completed_orders, icon: CheckCircle2 },
    { label: 'Cancelled / Rejected', val: kpis.cancelled_orders, icon: XCircle },
    { label: 'Pending Payments', val: kpis.pending_payments, icon: CreditCard },
    { label: 'Weekly Revenue', val: `₹${kpis.weekly_revenue}`, icon: IndianRupee },
    { label: 'Monthly Revenue', val: `₹${kpis.monthly_revenue}`, icon: IndianRupee },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-gold-light">Shop Overview</h2>
        <p className="text-xs text-zinc-400">Real-time FRUTOSH CAFÉ performance &amp; revenue metrics</p>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {primaryCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-2xl border border-gold/30 bg-gradient-to-br from-[#1b1912] to-charcoal p-5"
            >
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>{c.label}</span>
                <Icon className={`h-4 w-4 ${c.accent}`} />
              </div>
              <div className={`mt-2 text-3xl font-extrabold ${c.accent}`}>{c.val}</div>
            </div>
          );
        })}
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {secondaryCards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-white/10 bg-charcoal p-4">
            <div className="text-[11px] text-zinc-400">{c.label}</div>
            <div className="mt-1 text-lg font-bold text-white">{c.val}</div>
          </div>
        ))}
      </div>

      {/* Charts & Tables */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Daily Revenue Bar Chart */}
        <div className="lg:col-span-2 min-w-0 rounded-2xl border border-gold/20 bg-charcoal p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif text-lg font-bold text-gold-light">Daily Revenue Trend</h3>
            <span className="text-xs text-zinc-400">Total: ₹{kpis.total_revenue}</span>
          </div>
          {daily_sales.length === 0 ? (
            <p className="py-12 text-center text-xs text-zinc-500">
              No sales data recorded yet. Place an order from the Customer App to see live charts.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <div className="flex items-end gap-2 h-48 pt-4 min-w-[320px]">
                {daily_sales.map((d) => (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end min-w-[28px]">
                    <span className="text-[10px] text-gold-warm font-semibold">₹{d.revenue}</span>
                    <div
                      className="w-full max-w-[38px] rounded-t-lg bg-gradient-to-t from-gold-dark to-gold-warm transition-all"
                      style={{ height: `${Math.max(8, (d.revenue / maxDaily) * 100)}%` }}
                    />
                    <span className="text-[10px] text-zinc-400">{d.date.slice(5)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Best Sellers */}
        <div className="min-w-0 rounded-2xl border border-gold/20 bg-charcoal p-4 sm:p-5 space-y-3">
          <h3 className="font-serif text-lg font-bold text-gold-light">Best-Selling Items</h3>
          {best_sellers.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">No items sold yet.</p>
          ) : (
            <div className="space-y-2.5">
              {best_sellers.slice(0, 6).map((b, i) => (
                <div
                  key={b.name}
                  className="flex items-center justify-between rounded-xl bg-black/30 px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-zinc-200">
                    <span className="text-gold mr-2">#{i + 1}</span>
                    {b.name}
                  </span>
                  <span className="shrink-0 font-bold text-gold-warm">
                    {b.quantity} sold · ₹{b.revenue}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Category & Payment Stats */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-charcoal p-5 space-y-3">
          <h3 className="font-serif text-lg font-bold text-gold-light">Category-Wise Sales</h3>
          {category_sales.length === 0 ? (
            <p className="text-xs text-zinc-500">No category sales yet.</p>
          ) : (
            <div className="space-y-2">
              {category_sales.map((cs) => (
                <div key={cs.category} className="flex justify-between text-xs border-b border-white/5 pb-1.5">
                  <span className="text-zinc-300">{cs.category} ({cs.quantity} items)</span>
                  <span className="font-bold text-gold-warm">₹{cs.revenue}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-charcoal p-5 space-y-3">
          <h3 className="font-serif text-lg font-bold text-gold-light">Payment Method Breakdown</h3>
          {payment_stats.length === 0 ? (
            <p className="text-xs text-zinc-500">No transactions yet.</p>
          ) : (
            <div className="space-y-2">
              {payment_stats.map((ps) => (
                <div key={ps.method} className="flex justify-between text-xs border-b border-white/5 pb-1.5">
                  <span className="text-zinc-300">{ps.method} ({ps.count} orders)</span>
                  <span className="font-bold text-emerald-400">₹{ps.amount}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
