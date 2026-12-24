import React, { useEffect, useState } from 'react';
import { Minus, Plus, Star, X } from 'lucide-react';
import { api, resolveMediaUrl } from '../services/api';

export default function ProductModal({ product, onClose, onAddToCart, user }) {
  const [qty, setQty] = useState(1);
  const [instructions, setInstructions] = useState('');
  const [reviewsData, setReviewsData] = useState({ average_rating: 0, total_reviews: 0, reviews: [] });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    if (!product) return;
    api.getReviews(product.id).then(setReviewsData).catch(() => {});
  }, [product]);

  if (!product) return null;
  const available = product.is_available && product.price > 0;

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!user) return;
    setSubmittingRev(true);
    try {
      await api.addReview({ product_id: product.id, rating, comment });
      setComment('');
      const updated = await api.getReviews(product.id);
      setReviewsData(updated);
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingRev(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-gold/40 bg-charcoal shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-full bg-black/70 p-2 text-zinc-300 hover:text-gold transition"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Large Image */}
        <div className="relative h-64 sm:h-72 w-full bg-zinc-900">
          {product.image_url && (
            <img
              src={resolveMediaUrl(product.image_url)}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-transparent to-black/30" />
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <span className={product.is_veg ? 'text-emerald-400' : 'text-red-400'}>
                  {product.is_veg ? '● Vegetarian' : '● Non-vegetarian'}
                </span>
                <span>·</span>
                <span className={available ? 'text-emerald-400' : 'text-red-400'}>
                  {available ? 'Available' : 'Sold Out'}
                </span>
                {reviewsData.total_reviews > 0 && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-gold-warm">
                      <Star className="h-3.5 w-3.5 fill-gold-warm" />
                      {reviewsData.average_rating} ({reviewsData.total_reviews})
                    </span>
                  </>
                )}
              </div>
              <h2 className="mt-1 font-serif text-2xl font-bold text-gold-light">
                {product.name}
              </h2>
            </div>
            <div className="text-2xl font-extrabold text-gold-warm">
              ₹{Number(product.price).toFixed(0)}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-zinc-300">
            {product.description || 'Crafted fresh to order in the FRUTOSH CAFÉ kitchen.'}
          </p>

          {available && (
            <div className="space-y-4 rounded-2xl border border-gold/20 bg-black/40 p-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-1.5">
                  Special Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g., Less spicy, extra cheese, no onions..."
                  className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3.5 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm text-zinc-400">Quantity:</span>
                  <div className="flex items-center gap-2 rounded-full border border-gold/50 bg-obsidian px-3 py-1">
                    <button
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="text-gold hover:text-white"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[24px] text-center font-bold">{qty}</span>
                    <button
                      onClick={() => setQty((q) => q + 1)}
                      className="text-gold hover:text-white"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => {
                    onAddToCart(product, qty, instructions);
                    onClose();
                  }}
                  className="gold-btn flex-1 sm:flex-initial rounded-xl px-6 py-3 text-sm"
                >
                  Add to Cart · ₹{(product.price * qty).toFixed(0)}
                </button>
              </div>
            </div>
          )}

          {/* Reviews Section */}
          <div className="border-t border-white/10 pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gold">
              Customer Reviews
            </h3>

            {user ? (
              <form onSubmit={handleReviewSubmit} className="mt-3 flex flex-col gap-2 rounded-xl bg-black/30 p-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-400">Your Rating:</span>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRating(s)}
                      className="focus:outline-none"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          s <= rating ? 'fill-gold-warm text-gold-warm' : 'text-zinc-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your feedback..."
                    className="flex-1 rounded-lg border border-zinc-700 bg-obsidian px-3 py-1.5 text-sm text-white focus:border-gold focus:outline-none"
                  />
                  <button
                    disabled={submittingRev}
                    className="rounded-lg border border-gold px-3 py-1.5 text-xs font-semibold text-gold hover:bg-gold hover:text-black transition"
                  >
                    Post
                  </button>
                </div>
              </form>
            ) : (
              <p className="mt-2 text-xs text-zinc-500">Login to leave a rating & review.</p>
            )}

            <div className="mt-3 space-y-2 max-h-40 overflow-y-auto">
              {reviewsData.reviews.length === 0 ? (
                <p className="text-xs text-zinc-500">No reviews yet. Be the first!</p>
              ) : (
                reviewsData.reviews.map((r) => (
                  <div key={r.id} className="rounded-xl border border-white/5 bg-black/25 p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-200">{r.customer_name}</span>
                      <span className="text-gold-warm">{'★'.repeat(r.rating)}</span>
                    </div>
                    {r.comment && <p className="mt-1 text-zinc-400">{r.comment}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
