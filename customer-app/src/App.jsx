import React, { useEffect, useRef, useState } from 'react';
import { Phone, Mail, MapPin, Clock, X } from 'lucide-react';
import { api, createWsUrl } from './services/api';
import Navbar from './components/Navbar';
import ProductModal from './components/ProductModal';
import AuthModal from './components/AuthModal';
import InvoiceModal from './components/InvoiceModal';
import HomePage from './pages/HomePage';
import MenuPage from './pages/MenuPage';
import CartCheckoutPage from './pages/CartCheckoutPage';
import OrdersPage from './pages/OrdersPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  const [view, setView] = useState('home'); // home | menu | cart | orders | profile | favorites | notifications
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [settings, setSettings] = useState({});
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');

  const [user, setUser] = useState(null);
  const [cartItems, setCartItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('frutosh_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState('');

  const [detailProduct, setDetailProduct] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [showSupport, setShowSupport] = useState(false);

  const wsPublicRef = useRef(null);
  const wsUserRef = useRef(null);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  }

  async function loadInitialData() {
    try {
      const [cats, prods, cpns, stgs] = await Promise.all([
        api.getCategories(),
        api.getProducts(),
        api.getActiveCoupons(),
        api.getSettings(),
      ]);
      setCategories(cats);
      setProducts(prods);
      setCoupons(cpns);
      setSettings(stgs);
    } catch (e) {
      console.error(e);
    }
  }

  async function loadUserContext() {
    const token = localStorage.getItem('frutosh_customer_token');
    if (!token) return;
    try {
      const me = await api.getMe();
      setUser(me);
      const [myOrders, myNotifs, dbCart] = await Promise.all([
        api.getMyOrders(),
        api.getNotifications(),
        api.getCart(),
      ]);
      setOrders(myOrders);
      setNotifications(myNotifs);
      if (dbCart.items?.length > 0 && cartItems.length === 0) {
        setCartItems(dbCart.items);
      }
    } catch {
      localStorage.removeItem('frutosh_customer_token');
    }
  }

  useEffect(() => {
    loadInitialData();
    loadUserContext();

    // Public WebSocket for live menu price/availability updates (skip on Vercel serverless)
    const wsUrl = createWsUrl('/ws/public');
    if (wsUrl.includes('vercel.app')) return;

    const ws = new WebSocket(wsUrl);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'menu_updated') {
          api.getCategories().then(setCategories);
          api.getProducts().then(setProducts);
        }
      } catch {}
    };
    wsPublicRef.current = ws;
    return () => ws.close();
  }, []);

  useEffect(() => {
    if (!user) return;
    const wsUrl = createWsUrl(`/ws/customer/${user.id}`);
    if (wsUrl.includes('vercel.app')) {
      const id = setInterval(() => {
        if (!document.hidden) {
          api.getMyOrders().then(setOrders).catch(() => {});
          api.getNotifications().then(setNotifications).catch(() => {});
        }
      }, 20000);
      return () => clearInterval(id);
    }

    const ws = new WebSocket(wsUrl);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'order_status' || msg.type === 'payment_updated') {
          api.getMyOrders().then(setOrders);
          api.getNotifications().then(setNotifications);
          if (msg.title) showToast(msg.title);
        }
      } catch {}
    };
    wsUserRef.current = ws;
    return () => ws.close();
  }, [user?.id]);

  // Persist cart
  useEffect(() => {
    localStorage.setItem('frutosh_cart', JSON.stringify(cartItems));
    if (user) {
      api.syncCart({ items: cartItems }).catch(() => {});
    }
  }, [cartItems, user?.id]);

  const cartMap = Object.fromEntries(cartItems.map((i) => [i.product_id, i]));
  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0);
  const unreadNotifs = notifications.filter((n) => !n.is_read).length;

  function handleAddToCart(product, qty = 1, special_instructions = '') {
    setCartItems((prev) => {
      const existing = prev.find((x) => x.product_id === product.id);
      if (existing) {
        return prev.map((x) =>
          x.product_id === product.id
            ? {
                ...x,
                quantity: x.quantity + qty,
                special_instructions: special_instructions || x.special_instructions,
              }
            : x
        );
      }
      return [...prev, { product_id: product.id, quantity: qty, special_instructions }];
    });
    showToast(`Added ${product.name} to cart`);
  }

  function handleInc(productId) {
    setCartItems((prev) =>
      prev.map((x) => (x.product_id === productId ? { ...x, quantity: x.quantity + 1 } : x))
    );
  }

  function handleDec(productId) {
    setCartItems((prev) =>
      prev
        .map((x) => (x.product_id === productId ? { ...x, quantity: x.quantity - 1 } : x))
        .filter((x) => x.quantity > 0)
    );
  }

  function handleRemove(productId) {
    setCartItems((prev) => prev.filter((x) => x.product_id !== productId));
  }

  async function handleToggleFav(productId) {
    if (!user) {
      setShowAuth(true);
      return;
    }
    try {
      const updated = await api.toggleFavorite(productId);
      setUser(updated);
    } catch {}
  }

  function handleReorder(order) {
    const prodMap = Object.fromEntries(products.map((p) => [p.id, p]));
    const nextCart = [];
    for (const item of order.items) {
      const p = prodMap[item.product_id];
      if (p && p.is_available && p.price > 0) {
        nextCart.push({
          product_id: p.id,
          quantity: item.quantity,
          special_instructions: item.special_instructions || '',
        });
      }
    }
    setCartItems(nextCart);
    setView('cart');
  }

  function handleLogout() {
    localStorage.removeItem('frutosh_customer_token');
    setUser(null);
    setOrders([]);
    setNotifications([]);
    setView('home');
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      <Navbar
        view={view}
        setView={setView}
        search={search}
        setSearch={setSearch}
        cartCount={cartCount}
        user={user}
        unreadNotifs={unreadNotifs}
        onOpenAuth={() => setShowAuth(true)}
        onLogout={handleLogout}
        onOpenSupport={() => setShowSupport(true)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 min-w-0 px-3 sm:px-4 pt-5 sm:pt-6">
        {view === 'home' && (
          <HomePage
            categories={categories}
            products={products}
            coupons={coupons}
            cartMap={cartMap}
            favorites={user?.favorites || []}
            onSelectCategory={(cid) => {
              setSelectedCategory(cid);
              setView('menu');
            }}
            onAdd={(p) => handleAddToCart(p, 1)}
            onInc={handleInc}
            onDec={handleDec}
            onOpenDetail={setDetailProduct}
            onToggleFav={handleToggleFav}
            onGoMenu={() => {
              setSelectedCategory('all');
              setView('menu');
            }}
          />
        )}

        {view === 'menu' && (
          <MenuPage
            categories={categories}
            products={products}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            search={search}
            cartMap={cartMap}
            favorites={user?.favorites || []}
            onAdd={(p) => handleAddToCart(p, 1)}
            onInc={handleInc}
            onDec={handleDec}
            onOpenDetail={setDetailProduct}
            onToggleFav={handleToggleFav}
          />
        )}

        {view === 'cart' && (
          <CartCheckoutPage
            cartItems={cartItems}
            products={products}
            user={user}
            settings={settings}
            coupons={coupons}
            onInc={handleInc}
            onDec={handleDec}
            onRemove={handleRemove}
            onClearCart={() => setCartItems([])}
            onOrderPlaced={(order) => {
              setOrders((prev) => [order, ...prev]);
              setInvoiceOrder(order);
              setView('orders');
            }}
            onGoMenu={() => setView('menu')}
          />
        )}

        {view === 'orders' && (
          <OrdersPage
            orders={orders}
            user={user}
            onReorder={handleReorder}
            onViewInvoice={setInvoiceOrder}
            onRefreshOrders={() => user && api.getMyOrders().then(setOrders)}
            onOpenAuth={() => setShowAuth(true)}
          />
        )}

        {['profile', 'favorites', 'notifications'].includes(view) && (
          <ProfilePage
            mode={view}
            user={user}
            setUser={setUser}
            products={products}
            notifications={notifications}
            cartMap={cartMap}
            onAdd={(p) => handleAddToCart(p, 1)}
            onInc={handleInc}
            onDec={handleDec}
            onOpenDetail={setDetailProduct}
            onToggleFav={handleToggleFav}
            onMarkNotifsRead={async () => {
              await api.markNotificationsRead();
              api.getNotifications().then(setNotifications);
            }}
          />
        )}
      </main>

      {/* Floating Cart Bar on Mobile */}
      {cartCount > 0 && view !== 'cart' && (
        <div className="fixed bottom-4 left-4 right-4 z-30 mx-auto max-w-md no-print">
          <button
            onClick={() => setView('cart')}
            className="gold-btn flex w-full items-center justify-between rounded-2xl px-5 py-3.5 text-sm shadow-2xl"
          >
            <span>{cartCount} item(s) in cart</span>
            <span>View Cart &amp; Checkout →</span>
          </button>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed right-4 top-20 z-50 rounded-2xl border border-gold bg-charcoal px-4 py-2.5 text-xs font-semibold text-gold-light shadow-xl no-print">
          {toast}
        </div>
      )}

      {/* Modals */}
      <ProductModal
        product={detailProduct}
        user={user}
        onClose={() => setDetailProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onSuccess={(u) => {
            setUser(u);
            loadUserContext();
          }}
        />
      )}

      <InvoiceModal order={invoiceOrder} settings={settings} onClose={() => setInvoiceOrder(null)} />

      {showSupport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-3xl border border-gold/40 bg-charcoal p-6 space-y-4">
            <button
              onClick={() => setShowSupport(false)}
              className="absolute right-4 top-4 text-zinc-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-serif text-xl font-bold text-gold-light">Contact FRUTOSH CAFÉ</h3>
            <div className="space-y-3 text-sm text-zinc-300">
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-gold shrink-0" />
                <span>{settings?.contact_phone || '+91 80567 41226'}</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-gold shrink-0" />
                <span>{settings?.contact_email || 'Frutoshcafe@gmail.com'}</span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <span>{settings?.shop_address || '135, Lakshminagar Busstop Near, Mudichur, Chennai - 600048'}</span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-gold shrink-0" />
                <span>{settings?.opening_hours || '10:00 AM - 11:00 PM'}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
