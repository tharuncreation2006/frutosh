import React from 'react';
import {
  Bell,
  Heart,
  Search,
  ShoppingBag,
  User,
  ClipboardList,
  Phone,
  LogOut,
} from 'lucide-react';

export default function Navbar({
  view,
  setView,
  search,
  setSearch,
  cartCount,
  user,
  unreadNotifs,
  onOpenAuth,
  onLogout,
  onOpenSupport,
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-gold/20 bg-obsidian/90 backdrop-blur-xl no-print">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        {/* Brand */}
        <button
          onClick={() => setView('home')}
          className="flex items-center gap-2.5 sm:gap-3 text-left group min-w-0"
        >
          <img
            src="/frutosh-logo.png"
            alt="FRUTOSH CAFÉ"
            className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-full object-cover ring-1 ring-gold/60 shadow-lg shadow-gold/15 group-hover:scale-105 transition"
          />
          <div className="min-w-0">
            <h1 className="font-serif text-lg sm:text-2xl font-bold tracking-[0.12em] sm:tracking-[0.18em] gold-gradient-text truncate">
              FRUTOSH CAFÉ
            </h1>
            <p className="text-[10px] sm:text-[11px] italic tracking-wider text-zinc-400 truncate">
              Freshness with Personal Touch
            </p>
          </div>
        </button>

        {/* Search */}
        <div className="order-3 w-full md:order-2 md:w-80 lg:w-96">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (view !== 'menu' && view !== 'home') setView('menu');
              }}
              placeholder="Search mojitos, burgers, momos, fries..."
              className="w-full rounded-full border border-gold/25 bg-charcoal/90 py-2 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="order-2 flex items-center gap-2 md:order-3">
          <button
            onClick={() => setView('menu')}
            className={`hidden sm:inline-flex rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              view === 'menu'
                ? 'bg-gold text-black font-semibold'
                : 'text-gold-light hover:bg-white/5'
            }`}
          >
            Menu
          </button>

          <button
            onClick={() => setView('orders')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition ${
              view === 'orders'
                ? 'bg-gold text-black font-semibold'
                : 'border border-gold/25 text-gold-light hover:border-gold'
            }`}
            title="Track & Order History"
          >
            <ClipboardList className="h-4 w-4" />
            <span className="hidden lg:inline">Orders</span>
          </button>

          {user && (
            <button
              onClick={() => setView('favorites')}
              className={`rounded-full p-2 transition ${
                view === 'favorites'
                  ? 'bg-gold text-black'
                  : 'border border-gold/25 text-gold-light hover:border-gold'
              }`}
              title="Favorites"
            >
              <Heart className="h-4 w-4" />
            </button>
          )}

          {user && (
            <button
              onClick={() => setView('notifications')}
              className={`relative rounded-full p-2 transition ${
                view === 'notifications'
                  ? 'bg-gold text-black'
                  : 'border border-gold/25 text-gold-light hover:border-gold'
              }`}
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {unreadNotifs}
                </span>
              )}
            </button>
          )}

          <button
            onClick={onOpenSupport}
            className="hidden sm:inline-flex rounded-full border border-gold/25 p-2 text-gold-light hover:border-gold transition"
            title="Contact Shop"
          >
            <Phone className="h-4 w-4" />
          </button>

          <button
            onClick={() => setView('cart')}
            className="gold-btn relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
            {cartCount > 0 && (
              <span className="rounded-full bg-black px-2 py-0.5 text-xs font-bold text-gold-light">
                {cartCount}
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setView('profile')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition ${
                  view === 'profile'
                    ? 'border-gold bg-gold/20 text-gold-light'
                    : 'border-gold/30 text-zinc-200 hover:border-gold'
                }`}
              >
                <User className="h-4 w-4 text-gold" />
                <span className="hidden sm:inline max-w-[90px] truncate">{user.name.split(' ')[0]}</span>
              </button>
              <button
                onClick={onLogout}
                className="rounded-full border border-zinc-700 p-2 text-zinc-400 hover:border-red-500/50 hover:text-red-400 transition"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="rounded-full border border-gold px-4 py-1.5 text-sm font-semibold text-gold-light hover:bg-gold hover:text-black transition"
            >
              Login
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
