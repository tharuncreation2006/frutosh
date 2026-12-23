import React, { useState } from 'react';
import ProductCard from '../components/ProductCard';

export default function MenuPage({
  categories,
  products,
  selectedCategory,
  setSelectedCategory,
  search,
  cartMap,
  favorites,
  onAdd,
  onInc,
  onDec,
  onOpenDetail,
  onToggleFav,
}) {
  const [vegFilter, setVegFilter] = useState('all'); // all | veg | nonveg

  const filtered = products.filter((p) => {
    if (selectedCategory !== 'all' && p.category_id !== selectedCategory) return false;
    if (vegFilter === 'veg' && !p.is_veg) return false;
    if (vegFilter === 'nonveg' && p.is_veg) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const grouped = categories
    .filter((c) => selectedCategory === 'all' || c.id === selectedCategory)
    .map((c) => ({
      category: c,
      items: filtered.filter((p) => p.category_id === c.id),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6 pb-20">
      {/* Category Pills & Veg Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              selectedCategory === 'all'
                ? 'bg-gold text-black'
                : 'border border-gold/25 bg-charcoal text-gold-light hover:border-gold'
            }`}
          >
            All Menu
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedCategory === c.id
                  ? 'bg-gold text-black'
                  : 'border border-gold/25 bg-charcoal text-gold-light hover:border-gold'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 self-start rounded-full border border-gold/25 bg-charcoal p-1 text-xs">
          {[
            ['all', 'All'],
            ['veg', '● Veg'],
            ['nonveg', '● Non-Veg'],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setVegFilter(k)}
              className={`rounded-full px-3 py-1 font-medium transition ${
                vegFilter === k
                  ? 'bg-gold text-black font-bold'
                  : k === 'veg'
                  ? 'text-emerald-400'
                  : k === 'nonveg'
                  ? 'text-red-400'
                  : 'text-zinc-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Sections */}
      {grouped.length === 0 ? (
        <div className="rounded-3xl border border-gold/20 bg-charcoal p-12 text-center">
          <p className="text-zinc-400">No matching menu items found.</p>
        </div>
      ) : (
        grouped.map(({ category, items }) => (
          <section key={category.id} className="space-y-4">
            <div className="border-b border-gold/20 pb-2">
              <h2 className="font-serif text-2xl font-bold text-gold-light">
                {category.name}
              </h2>
              {category.description && (
                <p className="text-xs text-zinc-400">{category.description}</p>
              )}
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
        ))
      )}
    </div>
  );
}
