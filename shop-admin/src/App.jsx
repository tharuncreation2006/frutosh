import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Tag,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { adminApi, createAdminWsUrl } from './services/api';
import DashboardView from './dashboard/DashboardView';
import OrdersView from './orders/OrdersView';
import MenuManagementView from './products/MenuManagementView';
import PaymentsView from './pages/PaymentsView';
import CustomersView from './pages/CustomersView';
import CouponsView from './pages/CouponsView';
import InventoryView from './pages/InventoryView';
import ReportsSettingsView from './pages/ReportsSettingsView';

const NAV_ITEMS = [
  ['dashboard', 'Dashboard', LayoutDashboard],
  ['orders', 'Live Orders', ClipboardList],
  ['menu', 'Menu Items', UtensilsCrossed],
  ['inventory', 'Inventory', Package],
  ['payments', 'Payments', CreditCard],
  ['customers', 'Customers', Users],
  ['coupons', 'Offers & Coupons', Tag],
  ['reports', 'Reports & Settings', BarChart3],
];

export default function App() {
  const [admin, setAdmin] = useState(null);
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [tab, setTab] = useState('dashboard');

  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [settings, setSettings] = useState({});
  const [toast, setToast] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  }

  async function loadAllData() {
    try {
      const [ana, ords, menuAll, pays, custs, cpns, inv, stgs] = await Promise.all([
        adminApi.getAnalytics(),
        adminApi.getOrders(),
        adminApi.getMenuAll(),
        adminApi.getPayments(),
        adminApi.getCustomers(),
        adminApi.getCoupons(),
        adminApi.getInventory(),
        adminApi.getSettings(),
      ]);
      setAnalytics(ana);
      setOrders(ords);
      setCategories(menuAll.categories);
      setProducts(menuAll.products);
      setPayments(pays);
      setCustomers(custs);
      setCoupons(cpns);
      setInventory(inv);
      setSettings(stgs);
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('frutosh_admin_token');
    if (!token) return;
    adminApi
      .getMe()
      .then((a) => {
        setAdmin(a);
        loadAllData();
      })
      .catch(() => localStorage.removeItem('frutosh_admin_token'));
  }, []);

  useEffect(() => {
    if (!admin) return;
    const ws = new WebSocket(createAdminWsUrl());
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'new_order') {
          showToast(`New Order ${msg.order.order_id} · ₹${msg.order.total_amount}`);
          loadAllData();
        } else if (msg.type === 'order_updated' || msg.type === 'payment_updated') {
          loadAllData();
        }
      } catch {}
    };
    return () => ws.close();
  }, [admin?.id]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginErr('');
    try {
      const res = await adminApi.login({ user_id: userId, password });
      localStorage.setItem('frutosh_admin_token', res.access_token);
      setAdmin(res.admin);
      loadAllData();
    } catch (err) {
      setLoginErr(err.message);
    }
  }

  function handleLogout() {
    localStorage.removeItem('frutosh_admin_token');
    setAdmin(null);
  }

  if (!admin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5 p-4">
        <div className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-gold/50 bg-black shadow-2xl shadow-gold/10">
          <img
            src="/frutosh-banner.jpg"
            alt="FRUTOSH CAFÉ"
            className="block w-full h-auto"
          />
        </div>
        <div className="w-full max-w-md rounded-3xl border border-gold/40 bg-charcoal p-7 shadow-2xl space-y-5">
          <div className="text-center space-y-1">
            <img
              src="/frutosh-logo.png"
              alt="FRUTOSH CAFÉ"
              className="mx-auto h-16 w-16 rounded-full object-cover ring-2 ring-gold/60 shadow-lg shadow-gold/20 mb-2"
            />
            <h1 className="font-serif text-2xl font-bold tracking-widest gold-gradient-text">
              FRUTOSH CAFÉ
            </h1>
            <p className="text-xs text-zinc-400">Shop Owner &amp; Admin Portal</p>
          </div>

          {loginErr && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs text-red-300">
              {loginErr}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="text"
              required
              autoComplete="username"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="User ID"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-3 text-sm text-white focus:border-gold focus:outline-none"
            />
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-3 text-sm text-white focus:border-gold focus:outline-none"
            />
            <button type="submit" className="gold-btn w-full rounded-xl py-3 text-sm">
              Sign In to Shop Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pendingCount = orders.filter((o) => o.order_status === 'placed').length;

  return (
    <div className="min-h-screen flex flex-col md:flex-row overflow-x-clip">
      {/* Sidebar */}
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-gold/20 bg-charcoal/90 p-4 flex flex-col justify-between no-print">
        <div>
          <div className="flex items-center justify-between md:mb-6">
            <div className="flex items-center gap-2.5">
              <img
                src="/frutosh-logo.png"
                alt="FRUTOSH CAFÉ"
                className="h-10 w-10 rounded-full object-cover ring-1 ring-gold/60 shrink-0"
              />
              <div>
                <h1 className="font-serif text-lg font-bold tracking-widest gold-gradient-text">
                  FRUTOSH CAFÉ
                </h1>
                <p className="text-[11px] text-zinc-400">Shop Admin · {admin.name}</p>
              </div>
            </div>
            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="md:hidden rounded-lg border border-gold/30 p-2 text-gold"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>

          <nav className={`space-y-1.5 mt-4 md:mt-0 ${mobileMenu ? 'block' : 'hidden md:block'}`}>
            {NAV_ITEMS.map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => {
                  setTab(key);
                  setMobileMenu(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                  tab === key
                    ? 'bg-gold text-black'
                    : 'text-zinc-300 hover:bg-white/5 hover:text-gold-light'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                {key === 'orders' && pendingCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      tab === 'orders' ? 'bg-black text-gold-light' : 'bg-red-500 text-white'
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
            <button
              onClick={handleLogout}
              className="flex md:hidden w-full items-center gap-2.5 rounded-xl border border-zinc-700 px-3.5 py-2.5 text-xs text-zinc-400 hover:border-red-500/40 hover:text-red-400 transition mt-2"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="hidden md:flex items-center gap-2 rounded-xl border border-zinc-700 px-3.5 py-2.5 text-xs text-zinc-400 hover:border-red-500/40 hover:text-red-400 transition mt-6"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8 overflow-y-auto">
        {tab === 'dashboard' && <DashboardView analytics={analytics} />}
        {tab === 'orders' && <OrdersView orders={orders} settings={settings} onRefresh={loadAllData} />}
        {tab === 'menu' && (
          <MenuManagementView
            categories={categories}
            products={products}
            onRefresh={loadAllData}
          />
        )}
        {tab === 'payments' && <PaymentsView payments={payments} onRefresh={loadAllData} />}
        {tab === 'customers' && <CustomersView customers={customers} onRefresh={loadAllData} />}
        {tab === 'coupons' && <CouponsView coupons={coupons} onRefresh={loadAllData} />}
        {tab === 'inventory' && <InventoryView inventory={inventory} onRefresh={loadAllData} />}
        {tab === 'reports' && (
          <ReportsSettingsView settings={settings} onRefresh={loadAllData} />
        )}
      </main>

      {toast && (
        <div className="fixed right-4 top-4 z-50 rounded-2xl border border-gold bg-charcoal px-4 py-3 text-xs font-bold text-gold-light shadow-2xl no-print">
          🔔 {toast}
        </div>
      )}
    </div>
  );
}
