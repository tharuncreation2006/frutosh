import React from 'react';
import { ArrowRight, Award, Flame, Sparkles, Tag, ThumbsUp } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { resolveMediaUrl } from '../services/api';

export default function HomePage({
  categories,
  products,
  coupons,
  cartMap,
  favorites,
  onSelectCategory,
  onAdd,
  onInc,
  onDec,
  onOpenDetail,
  onToggleFav,
  onGoMenu,
}) {
  const popular = products.filter((p) => p.is_popular).slice(0, 4);
  const recommended = products.filter((p) => p.is_recommended).slice(0, 4);
  const bestSellers = products.filter((p) => p.is_best_seller).slice(0, 4);
  const recent = products.slice(0, 4);

  return (
    <div className="space-y-12 pb-16">
      {/* Strip-Style Signboard Hero Banner */}
      <section className="overflow-hidden rounded-2xl border-2 border-gold/60 bg-black shadow-2xl shadow-gold/10">
        <div className="relative w-full bg-black">
          <img
            src="/frutosh-banner.jpg"
            alt="FRUTOSH CAFÉ — Tea | Coffee | Fresh Juice | Trendy Shakes | Bites | Momos"
            className="block w-full h-auto object-cover"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gold/40 bg-gradient-to-r from-black via-[#1a1304] to-black px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium text-zinc-200">
            <span className="font-serif italic text-gold-light">with Love and Care...</span>
            <span className="hidden sm:inline text-gold/50">|</span>
            <span className="hidden sm:inline text-zinc-300">
              Handcrafted Mojitos, Shakes, Burgers, Momos &amp; Café Bites
            </span>
          </div>
          <button
            onClick={onGoMenu}
            className="gold-btn inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm"
          >
            Explore Full Menu
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Active Offers Banner */}
      {coupons.length > 0 && (
        <section className="grid gap-3 sm:grid-cols-2">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-2xl border border-gold/30 bg-gradient-to-r from-gold/15 to-charcoal px-5 py-3.5"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-gold/20 p-2.5 text-gold-light">
                  <Tag className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono text-sm font-bold tracking-wider text-gold-light">
                    CODE: {c.code}
                  </div>
                  <div className="text-xs text-zinc-300">{c.description}</div>
                </div>
              </div>
              <span className="rounded-full border border-gold/40 px-3 py-1 text-xs font-semibold text-gold-warm">
                {c.discount_type === 'percentage' ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`}
              </span>
            </div>
          ))}
        </section>
      )}

      {/* Food Categories */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-serif text-2xl font-bold text-gold-light">Explore Categories</h3>
          <button onClick={onGoMenu} className="text-xs font-semibold text-gold hover:underline">
            View All →
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className="group overflow-hidden rounded-2xl border border-gold/20 bg-charcoal text-left transition hover:border-gold hover:-translate-y-1"
            >
              <div className="h-24 w-full overflow-hidden bg-zinc-900">
                {cat.image_url && (
                  <img
                    src={resolveMediaUrl(cat.image_url)}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                    loading="lazy"
                  />
                )}
              </div>
              <div className="p-2.5">
                <div className="text-xs font-semibold text-white group-hover:text-gold-light truncate">
                  {cat.name}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Popular */}
      {popular.length > 0 && (
        <ProductSection
          title="Popular at Frutosh"
          icon={<Flame className="h-5 w-5 text-gold-warm" />}
          items={popular}
          cartMap={cartMap}
          favorites={favorites}
          onAdd={onAdd}
          onInc={onInc}
          onDec={onDec}
          onOpenDetail={onOpenDetail}
          onToggleFav={onToggleFav}
        />
      )}

      {/* Recommended */}
      {recommended.length > 0 && (
        <ProductSection
          title="Chef's Recommended"
          icon={<ThumbsUp className="h-5 w-5 text-gold-warm" />}
          items={recommended}
          cartMap={cartMap}
          favorites={favorites}
          onAdd={onAdd}
          onInc={onInc}
          onDec={onDec}
          onOpenDetail={onOpenDetail}
          onToggleFav={onToggleFav}
        />
      )}

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <ProductSection
          title="Best-Selling Signatures"
          icon={<Award className="h-5 w-5 text-gold-warm" />}
          items={bestSellers}
          cartMap={cartMap}
          favorites={favorites}
          onAdd={onAdd}
          onInc={onInc}
          onDec={onDec}
          onOpenDetail={onOpenDetail}
          onToggleFav={onToggleFav}
        />
      )}

      {/* Recently Added */}
      {recent.length > 0 && (
        <ProductSection
          title="Freshly Added"
          icon={<Sparkles className="h-5 w-5 text-gold-warm" />}
          items={recent}
          cartMap={cartMap}
          favorites={favorites}
          onAdd={onAdd}
          onInc={onInc}
          onDec={onDec}
          onOpenDetail={onOpenDetail}
          onToggleFav={onToggleFav}
        />
      )}
    </div>
  );
}

function ProductSection({
  title,
  icon,
  items,
  cartMap,
  favorites,
  onAdd,
  onInc,
  onDec,
  onOpenDetail,
  onToggleFav,
}) {
  return (
    <section>
      <div className="mb-5 flex items-center gap-2.5">
        {icon}
        <h3 className="font-serif text-2xl font-bold text-gold-light">{title}</h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            qty={cartMap[p.id]?.quantity || 0}
            isFav={favorites.includes(p.id)}
            onAdd={onAdd}
            onInc={onInc}
            onDec={onDec}
            onOpenDetail={onOpenDetail}
            onToggleFav={onToggleFav}
          />
        ))}
      </div>
    </section>
  );
}
