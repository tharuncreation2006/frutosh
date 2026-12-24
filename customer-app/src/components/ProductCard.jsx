import React, { useEffect, useState } from 'react';
import { Heart, Minus, Plus, Sparkles } from 'lucide-react';
import { resolveMediaUrl } from '../services/api';

export default function ProductCard({
  product,
  qty = 0,
  isFav = false,
  onAdd,
  onInc,
  onDec,
  onOpenDetail,
  onToggleFav,
}) {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [product.image_url]);
  const available = product.is_available && product.price > 0;

  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-gradient-to-b from-[#1a1a20] to-charcoal transition-all duration-300 ${
        available
          ? 'border-gold/20 hover:border-gold/60 hover:-translate-y-1 hover:shadow-xl hover:shadow-gold/10'
          : 'border-zinc-800 opacity-60'
      }`}
    >
      {/* Image */}
      <div
        onClick={() => onOpenDetail(product)}
        className="relative h-44 w-full cursor-pointer overflow-hidden bg-zinc-900"
      >
        {!imgErr && product.image_url ? (
          <img
            src={resolveMediaUrl(product.image_url)}
            alt={product.name}
            onError={() => setImgErr(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gold/15 to-zinc-900">
            <Sparkles className="h-10 w-10 text-gold/40" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />

        {/* Veg / Non-Veg + Badges */}
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span
            className={`flex h-5 w-5 items-center justify-center rounded border-2 bg-black/80 ${
              product.is_veg ? 'border-emerald-500' : 'border-red-500'
            }`}
            title={product.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                product.is_veg ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            />
          </span>
          {product.is_best_seller && (
            <span className="rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">
              Best Seller
            </span>
          )}
        </div>

        {/* Favorite */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav?.(product.id);
          }}
          className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 backdrop-blur-sm transition hover:scale-110"
          title="Save to Favorites"
        >
          <Heart
            className={`h-4 w-4 ${
              isFav ? 'fill-red-500 text-red-500' : 'text-zinc-300'
            }`}
          />
        </button>

        {/* Availability pill */}
        {!available && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[2px]">
            <span className="rounded-full border border-red-500/50 bg-red-950/90 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-red-300">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div onClick={() => onOpenDetail(product)} className="cursor-pointer">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-white group-hover:text-gold-light transition line-clamp-1">
              {product.name}
            </h3>
          </div>
          <p className="mt-1 text-xs text-zinc-400 line-clamp-2 min-h-[32px]">
            {product.description || `Freshly prepared ${product.category_name || 'café special'}.`}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-2 border-t border-white/5">
          <div>
            <span className="text-lg font-extrabold text-gold-warm">
              ₹{Number(product.price).toFixed(0)}
            </span>
            <span className="ml-1.5 text-[11px] text-emerald-400">
              {available ? '• Available' : ''}
            </span>
          </div>

          {available ? (
            qty > 0 ? (
              <div className="flex items-center gap-2 rounded-full border border-gold/60 bg-black/70 px-2 py-1">
                <button
                  onClick={() => onDec(product.id)}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-gold hover:bg-gold hover:text-black transition"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[18px] text-center text-sm font-bold text-white">
                  {qty}
                </span>
                <button
                  onClick={() => onInc(product.id)}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-gold hover:bg-gold hover:text-black transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => onAdd(product)}
                className="gold-btn rounded-xl px-3.5 py-1.5 text-xs uppercase tracking-wide"
              >
                + Add
              </button>
            )
          ) : (
            <span className="text-xs font-medium text-zinc-500">Unavailable</span>
          )}
        </div>
      </div>
    </div>
  );
}
