import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { api, resolveMediaUrl } from '../services/api';

const PAYMENT_METHODS = [
  'UPI',
  'Google Pay',
  'PhonePe',
  'Paytm',
  'Razorpay',
  'Cash on Pickup',
  'Cash on Delivery',
];

export default function CartCheckoutPage({
  cartItems,
  products,
  user,
  settings,
  coupons,
  onInc,
  onDec,
  onRemove,
  onClearCart,
  onOrderPlaced,
  onGoMenu,
}) {
  const [orderType, setOrderType] = useState('pickup'); // pickup | delivery | dine_in
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState(
    user?.addresses?.[0]?.address || ''
  );
  const [tableNumber, setTableNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [specialInstructions, setSpecialInstructions] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [pendingUpiOrder, setPendingUpiOrder] = useState(null);
  const [txnRef, setTxnRef] = useState('');

  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const detailedItems = cartItems
    .map((ci) => ({ ...ci, product: productMap[ci.product_id] }))
    .filter((ci) => ci.product);

  const subtotal = detailedItems.reduce(
    (sum, ci) => sum + ci.product.price * ci.quantity,
    0
  );
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const taxRate = Number(settings?.tax_rate ?? 5);
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = Math.round(((taxable * taxRate) / 100) * 100) / 100;

  const freeAbove = Number(settings?.free_delivery_above ?? 300);
  const baseDelivery = Number(settings?.delivery_charge ?? 30);
  const deliveryCharge =
    orderType === 'delivery' ? (subtotal >= freeAbove ? 0 : baseDelivery) : 0;

  const finalTotal = Math.round((taxable + taxAmount + deliveryCharge) * 100) / 100;

  const availablePayments = PAYMENT_METHODS.filter((m) => {
    if (m === 'Cash on Delivery' && settings?.cod_enabled === false) return false;
    if (m === 'Cash on Delivery' && orderType !== 'delivery') return false;
    if (m === 'Cash on Pickup' && orderType === 'delivery') return false;
    return true;
  });

  async function handleApplyCoupon(codeToTry) {
    const code = (codeToTry || couponInput).trim().toUpperCase();
    if (!code) return;
    setCouponError('');
    try {
      const res = await api.validateCoupon(code, subtotal);
      setAppliedCoupon({ code, discount: res.discount });
      setCouponInput(code);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    }
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    setError('');
    if (!customerName.trim() || customerPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter your name and a valid 10-digit phone number.');
      return;
    }
    if (orderType === 'delivery' && !deliveryAddress.trim()) {
      setError('Please enter a delivery address.');
      return;
    }
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setError('Please enter your table number.');
      return;
    }

    setPlacing(true);
    try {
      const order = await api.placeOrder({
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        items: detailedItems.map((ci) => ({
          product_id: ci.product_id,
          quantity: ci.quantity,
          special_instructions: ci.special_instructions || '',
        })),
        order_type: orderType,
        delivery_address: orderType === 'delivery' ? deliveryAddress.trim() : '',
        table_number: orderType === 'dine_in' ? tableNumber.trim() : '',
        special_instructions: specialInstructions.trim(),
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.code || null,
      });

      onClearCart();

      if (['UPI', 'Google Pay', 'PhonePe', 'Paytm', 'Razorpay'].includes(paymentMethod)) {
        setPendingUpiOrder(order);
      } else {
        onOrderPlaced(order);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacing(false);
    }
  }

  async function handleConfirmOnlinePayment() {
    if (!pendingUpiOrder) return;
    setPlacing(true);
    try {
      await api.verifyPayment({
        order_id: pendingUpiOrder.order_id,
        method: pendingUpiOrder.payment_method,
        transaction_ref: txnRef.trim() || `UPI${Date.now().toString().slice(-8)}`,
      });
      const updated = await api.getOrder(pendingUpiOrder.order_id);
      setPendingUpiOrder(null);
      onOrderPlaced(updated);
    } catch (err) {
      alert(err.message);
    } finally {
      setPlacing(false);
    }
  }

  if (pendingUpiOrder) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-gold/40 bg-charcoal p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold/20 text-gold-light">
          <CreditCard className="h-7 w-7" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-gold-light">
          Complete {pendingUpiOrder.payment_method} Payment
        </h2>
        <p className="text-sm text-zinc-300">
          Order <strong>{pendingUpiOrder.order_id}</strong> placed! Pay{' '}
          <strong className="text-gold-warm text-lg">₹{pendingUpiOrder.total_amount}</strong> to UPI ID:
        </p>
        <div className="rounded-xl border border-gold/40 bg-black/50 py-3 font-mono text-base font-bold text-gold-light">
          {settings?.upi_id || 'frutoshcafe@upi'}
        </div>
        <input
          type="text"
          value={txnRef}
          onChange={(e) => setTxnRef(e.target.value)}
          placeholder="Optional UPI Transaction / UTR Reference"
          className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
        />
        <div className="flex flex-col gap-2">
          <button
            onClick={handleConfirmOnlinePayment}
            disabled={placing}
            className="gold-btn w-full rounded-xl py-3 text-sm flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="h-4 w-4" />
            {placing ? 'Verifying Payment...' : 'Confirm & Verify Payment'}
          </button>
          <button
            onClick={() => {
              const o = pendingUpiOrder;
              setPendingUpiOrder(null);
              onOrderPlaced(o);
            }}
            className="rounded-xl border border-zinc-700 py-2.5 text-xs text-zinc-400 hover:text-white"
          >
            Pay Later / Verify at Shop
          </button>
        </div>
      </div>
    );
  }

  if (detailedItems.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-gold/20 bg-charcoal p-12 text-center space-y-4">
        <ShoppingBag className="mx-auto h-12 w-12 text-gold/40" />
        <h2 className="font-serif text-2xl font-bold text-gold-light">Your Cart is Empty</h2>
        <p className="text-sm text-zinc-400">
          Add delicious mojitos, burgers, shakes, or momos from the menu.
        </p>
        <button onClick={onGoMenu} className="gold-btn rounded-full px-6 py-2.5 text-sm">
          Browse Menu
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5 pb-20">
      {/* Left: Cart Items */}
      <div className="lg:col-span-3 min-w-0 space-y-4">
        <h2 className="font-serif text-2xl font-bold text-gold-light">Your Cart</h2>

        <div className="space-y-3">
          {detailedItems.map((ci) => (
            <div
              key={ci.product_id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 rounded-2xl border border-gold/20 bg-charcoal p-3.5 sm:p-4"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {ci.product.image_url && (
                  <img
                    src={resolveMediaUrl(ci.product.image_url)}
                    alt={ci.product.name}
                    className="h-14 w-14 rounded-xl object-cover shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-white break-words sm:truncate">{ci.product.name}</div>
                  <div className="text-xs text-zinc-400">₹{ci.product.price} each</div>
                  {ci.special_instructions && (
                    <div className="text-[11px] italic text-gold-light mt-0.5 break-words">
                      Note: {ci.special_instructions}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 w-full sm:w-auto border-t border-white/5 pt-2.5 sm:border-t-0 sm:pt-0">
                <div className="flex items-center gap-2 rounded-full border border-gold/40 bg-obsidian px-2.5 py-1">
                  <button
                    type="button"
                    onClick={() => onDec(ci.product_id)}
                    className="text-gold hover:text-white"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[18px] text-center text-sm font-bold">{ci.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onInc(ci.product_id)}
                    className="text-gold hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <div className="sm:w-16 text-right font-bold text-gold-warm">
                    ₹{(ci.product.price * ci.quantity).toFixed(0)}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(ci.product_id)}
                    className="text-zinc-500 hover:text-red-400 transition"
                    aria-label={`Remove ${ci.product.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Coupons */}
        <div className="rounded-2xl border border-gold/20 bg-charcoal p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-gold-light">
            <Tag className="h-4 w-4 shrink-0" />
            Apply Discount Coupon
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Enter coupon code (e.g. FRUTOSH10)"
              className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm uppercase text-white focus:border-gold focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleApplyCoupon()}
              className="shrink-0 rounded-xl border border-gold px-4 py-2 text-xs font-bold text-gold hover:bg-gold hover:text-black transition"
            >
              Apply
            </button>
          </div>
          {couponError && <p className="text-xs text-red-400">{couponError}</p>}
          {appliedCoupon && (
            <p className="text-xs text-emerald-400">
              Coupon <strong>{appliedCoupon.code}</strong> applied! You saved ₹{appliedCoupon.discount}.
            </p>
          )}
          {coupons.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {coupons.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleApplyCoupon(c.code)}
                  className="rounded-lg border border-gold/30 bg-gold/10 px-2.5 py-1 text-[11px] text-gold-light hover:bg-gold/20"
                >
                  Use {c.code}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Checkout Form */}
      <form
        onSubmit={handlePlaceOrder}
        className="lg:col-span-2 min-w-0 h-fit rounded-3xl border border-gold/30 bg-charcoal p-4 sm:p-6 space-y-4"
      >
        <h3 className="font-serif text-xl font-bold text-gold-light">Checkout &amp; Payment</h3>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Order Type */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          {[
            ['pickup', 'Pickup'],
            ...(settings?.delivery_enabled !== false ? [['delivery', 'Delivery']] : []),
            ['dine_in', 'Dine-in'],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setOrderType(k)}
              className={`rounded-xl py-2.5 font-semibold border transition ${
                orderType === k
                  ? 'border-gold bg-gold text-black'
                  : 'border-zinc-700 bg-obsidian text-zinc-300 hover:border-gold/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <input
          type="text"
          required
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="Your Full Name"
          className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3.5 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
        />
        <input
          type="tel"
          required
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          placeholder="Mobile Number (10 digits)"
          className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3.5 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
        />

        {orderType === 'dine_in' && (
          <input
            type="text"
            required
            value={tableNumber}
            onChange={(e) => setTableNumber(e.target.value)}
            placeholder="Table Number (e.g. T4)"
            className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3.5 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
          />
        )}

        {orderType === 'delivery' && (
          <div className="space-y-2">
            {user?.addresses?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {user.addresses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setDeliveryAddress(a.address)}
                    className="inline-flex items-center gap-1 rounded-lg border border-gold/30 bg-black/40 px-2.5 py-1 text-[11px] text-gold-light hover:border-gold"
                  >
                    <MapPin className="h-3 w-3" />
                    {a.label}
                  </button>
                ))}
              </div>
            )}
            <textarea
              rows={2}
              required
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Full Delivery Address & Landmark"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3.5 py-2 text-sm text-white focus:border-gold focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Payment Method</label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3.5 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
          >
            {availablePayments.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          value={specialInstructions}
          onChange={(e) => setSpecialInstructions(e.target.value)}
          placeholder="Order instructions (optional)"
          className="w-full rounded-xl border border-zinc-700 bg-obsidian px-3.5 py-2 text-sm text-white focus:border-gold focus:outline-none"
        />

        {/* Bill Summary */}
        <div className="space-y-1.5 border-t border-white/10 pt-3 text-sm">
          <div className="flex justify-between text-zinc-400">
            <span>Subtotal</span>
            <span>₹{subtotal.toFixed(2)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-emerald-400">
              <span>Discount ({appliedCoupon?.code})</span>
              <span>-₹{discount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-zinc-400">
            <span>GST ({taxRate}%)</span>
            <span>₹{taxAmount.toFixed(2)}</span>
          </div>
          {orderType === 'delivery' && (
            <div className="flex justify-between text-zinc-400">
              <span>Delivery Fee</span>
              <span>{deliveryCharge === 0 ? 'FREE' : `₹${deliveryCharge.toFixed(2)}`}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-white/10 pt-2 text-lg font-extrabold text-gold-warm">
            <span>Payable</span>
            <span>₹{finalTotal.toFixed(2)}</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={placing}
          className="gold-btn w-full rounded-xl py-3 text-sm"
        >
          {placing ? 'Placing Order...' : `Place Order · ₹${finalTotal.toFixed(0)}`}
        </button>
      </form>
    </div>
  );
}
