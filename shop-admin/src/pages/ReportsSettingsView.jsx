import React, { useEffect, useState } from 'react';
import { Calendar, FileSpreadsheet, FileText, Printer, Save } from 'lucide-react';
import { adminApi, getAdminToken } from '../services/api';

function formatLocalDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function ReportsSettingsView({ settings, onRefresh }) {
  const todayStr = formatLocalDate(new Date());
  const [form, setForm] = useState({ ...settings });
  const [saving, setSaving] = useState(false);

  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [salesReport, setSalesReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

  async function fetchSales(s = startDate, e = endDate) {
    setLoadingReport(true);
    try {
      const data = await adminApi.getSalesReport(s, e);
      setSalesReport(data);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoadingReport(false);
    }
  }

  useEffect(() => {
    fetchSales(todayStr, todayStr);
  }, []);

  function applyPreset(daysBackStart, daysBackEnd = 0) {
    const now = new Date();
    const s = new Date(now);
    s.setDate(now.getDate() - daysBackStart);
    const e = new Date(now);
    e.setDate(now.getDate() - daysBackEnd);
    const sStr = formatLocalDate(s);
    const eStr = formatLocalDate(e);
    setStartDate(sStr);
    setEndDate(eStr);
    fetchSales(sStr, eStr);
  }

  async function handlePrintSales() {
    await fetchSales(startDate, endDate);
    setTimeout(() => window.print(), 100);
  }

  async function downloadFile(type) {
    const res = await fetch(adminApi.downloadReportUrl(type), {
      headers: { Authorization: `Bearer ${getAdminToken()}` },
    });
    if (!res.ok) return alert('Failed to export report');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = type === 'excel' ? 'frutosh_cafe_report.xlsx' : 'frutosh_cafe_report.pdf';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateSettings({
        ...form,
        tax_rate: Number(form.tax_rate || 0),
        delivery_charge: Number(form.delivery_charge || 0),
        free_delivery_above: Number(form.free_delivery_above || 0),
      });
      onRefresh();
      alert('Shop settings saved!');
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Reports Export & Printable Sales */}
      <div className="rounded-3xl border border-gold/25 bg-charcoal p-6 space-y-5 print:border-none print:bg-white print:p-0 print:text-black">
        <div className="flex flex-wrap items-start justify-between gap-4 no-print">
          <div>
            <h2 className="font-serif text-2xl font-bold text-gold-light">Sales Reports &amp; Exports</h2>
            <p className="text-xs text-zinc-400">
              Print today&apos;s sales or any custom date range, or export complete Excel &amp; PDF reports
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => downloadFile('excel')}
              className="gold-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel (.xlsx)
            </button>
            <button
              onClick={() => downloadFile('pdf')}
              className="inline-flex items-center gap-2 rounded-xl border border-gold px-4 py-2.5 text-xs font-bold text-gold-light hover:bg-gold hover:text-black transition"
            >
              <FileText className="h-4 w-4" />
              Export PDF (.pdf)
            </button>
          </div>
        </div>

        {/* Date Controls for Printing Sales */}
        <div className="rounded-2xl border border-gold/20 bg-obsidian/70 p-4 space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => applyPreset(0, 0)}
                className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
                  startDate === todayStr && endDate === todayStr
                    ? 'bg-gold text-black'
                    : 'border border-gold/30 text-gold-light hover:border-gold'
                }`}
              >
                Today&apos;s Sales
              </button>
              <button
                type="button"
                onClick={() => applyPreset(1, 1)}
                className="rounded-full border border-gold/30 px-3.5 py-1.5 font-semibold text-gold-light hover:border-gold transition"
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => applyPreset(6, 0)}
                className="rounded-full border border-gold/30 px-3.5 py-1.5 font-semibold text-gold-light hover:border-gold transition"
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => applyPreset(29, 0)}
                className="rounded-full border border-gold/30 px-3.5 py-1.5 font-semibold text-gold-light hover:border-gold transition"
              >
                Last 30 Days
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrintSales}
              disabled={loadingReport}
              className="gold-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
            >
              <Printer className="h-4 w-4" />
              {startDate === todayStr && endDate === todayStr
                ? "Print Today's Sales"
                : 'Print Selected Sales'}
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-3 pt-1">
            <div>
              <label className="text-[11px] text-zinc-400 flex items-center gap-1">
                <Calendar className="h-3 w-3" /> From Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 rounded-xl border border-zinc-700 bg-charcoal px-3 py-1.5 text-xs text-white focus:border-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] text-zinc-400 flex items-center gap-1">
                <Calendar className="h-3 w-3" /> To Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 rounded-xl border border-zinc-700 bg-charcoal px-3 py-1.5 text-xs text-white focus:border-gold focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => fetchSales(startDate, endDate)}
              disabled={loadingReport}
              className="rounded-xl border border-gold px-4 py-2 text-xs font-semibold text-gold-light hover:bg-gold hover:text-black transition"
            >
              {loadingReport ? 'Loading...' : 'View Sales'}
            </button>
          </div>
        </div>

        {/* Printable Sales Report Sheet */}
        {salesReport && (
          <div className="rounded-2xl border border-gold/25 bg-black/40 p-5 space-y-5 print:border print:border-zinc-300 print:bg-white print:text-black">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3 print:border-zinc-300">
              <div>
                <h3 className="font-serif text-lg font-bold text-gold-light print:text-black">
                  {settings?.shop_name || 'FRUTOSH CAFÉ'} — Sales Report
                </h3>
                <p className="text-[11px] text-zinc-400 print:text-zinc-600">
                  {settings?.shop_address || '135, Lakshminagar Busstop Near, Mudichur, Chennai - 600048'} · Ph:{' '}
                  {settings?.contact_phone || '+91 80567 41226'}
                </p>
              </div>
              <div className="text-right text-xs">
                <div className="font-bold text-gold-warm print:text-black">
                  {salesReport.start_date === salesReport.end_date
                    ? `Date: ${salesReport.start_date}`
                    : `Period: ${salesReport.start_date} to ${salesReport.end_date}`}
                </div>
                <div className="text-[11px] text-zinc-400 print:text-zinc-600">
                  Printed: {new Date().toLocaleString()}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl border border-white/10 bg-charcoal p-3 print:border-zinc-300 print:bg-zinc-50">
                <div className="text-zinc-400 print:text-zinc-600">Valid / Total Orders</div>
                <div className="mt-1 text-lg font-bold text-white print:text-black">
                  {salesReport.summary.valid_orders}{' '}
                  <span className="text-xs font-normal text-zinc-400 print:text-zinc-600">
                    / {salesReport.summary.total_orders}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-charcoal p-3 print:border-zinc-300 print:bg-zinc-50">
                <div className="text-zinc-400 print:text-zinc-600">Gross Sales</div>
                <div className="mt-1 text-lg font-bold text-gold-warm print:text-black">
                  ₹{Number(salesReport.summary.gross_sales).toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-charcoal p-3 print:border-zinc-300 print:bg-zinc-50">
                <div className="text-zinc-400 print:text-zinc-600">Paid Collected</div>
                <div className="mt-1 text-lg font-bold text-emerald-400 print:text-black">
                  ₹{Number(salesReport.summary.paid_amount).toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-charcoal p-3 print:border-zinc-300 print:bg-zinc-50">
                <div className="text-zinc-400 print:text-zinc-600">GST / Discounts</div>
                <div className="mt-1 text-sm font-bold text-white print:text-black">
                  ₹{Number(salesReport.summary.tax_amount).toFixed(2)}{' '}
                  <span className="text-xs font-normal text-zinc-400 print:text-zinc-600">
                    / -₹{Number(salesReport.summary.discount).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {salesReport.payment_breakdown.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-gold-light print:text-black">
                  Payment Method Breakdown
                </h4>
                <div className="flex flex-wrap gap-2 text-xs">
                  {salesReport.payment_breakdown.map((pm) => (
                    <div
                      key={pm.method}
                      className="rounded-xl border border-gold/25 bg-charcoal px-3 py-2 print:border-zinc-300 print:bg-white"
                    >
                      <span className="font-semibold text-white print:text-black">{pm.method}</span>:{' '}
                      {pm.count} order(s) ·{' '}
                      <strong className="text-gold-warm print:text-black">
                        ₹{Number(pm.amount).toFixed(2)}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {salesReport.item_sales.length > 0 && (
              <div className="overflow-x-auto">
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-gold-light print:text-black">
                  Item-wise Sales Summary
                </h4>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-zinc-400 print:border-zinc-300 print:text-zinc-700">
                      <th className="py-1.5 pr-3">Item</th>
                      <th className="py-1.5 pr-3">Qty Sold</th>
                      <th className="py-1.5 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 print:divide-zinc-200">
                    {salesReport.item_sales.map((it) => (
                      <tr key={it.name}>
                        <td className="py-1.5 pr-3 text-white print:text-black">{it.name}</td>
                        <td className="py-1.5 pr-3 text-zinc-300 print:text-black">{it.quantity}</td>
                        <td className="py-1.5 text-right font-semibold text-gold-warm print:text-black">
                          ₹{Number(it.revenue).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="overflow-x-auto">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-gold-light print:text-black">
                Orders ({salesReport.orders.length})
              </h4>
              {salesReport.orders.length === 0 ? (
                <p className="text-xs text-zinc-400 print:text-zinc-600">
                  No orders recorded for the selected date range.
                </p>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-zinc-400 print:border-zinc-300 print:text-zinc-700">
                      <th className="py-1.5 pr-3">Order ID</th>
                      <th className="py-1.5 pr-3">Date &amp; Time</th>
                      <th className="py-1.5 pr-3">Customer</th>
                      <th className="py-1.5 pr-3">Payment</th>
                      <th className="py-1.5 pr-3">Status</th>
                      <th className="py-1.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 print:divide-zinc-200">
                    {salesReport.orders.map((o) => (
                      <tr key={o.order_id}>
                        <td className="py-1.5 pr-3 font-mono font-semibold text-gold-light print:text-black">
                          {o.order_id}
                        </td>
                        <td className="py-1.5 pr-3 text-zinc-300 print:text-black">{o.local_time}</td>
                        <td className="py-1.5 pr-3 text-white print:text-black">{o.customer_name}</td>
                        <td className="py-1.5 pr-3 text-zinc-300 print:text-black">
                          {o.payment_method} ({o.payment_status})
                        </td>
                        <td className="py-1.5 pr-3 uppercase text-[10px] text-zinc-300 print:text-black">
                          {o.order_status}
                        </td>
                        <td className="py-1.5 text-right font-bold text-gold-warm print:text-black">
                          ₹{Number(o.total_amount).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Shop Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-3xl border border-gold/25 bg-charcoal p-6 space-y-4 no-print"
      >
        <h3 className="font-serif text-xl font-bold text-gold-light">Shop Configuration</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs text-zinc-400">UPI ID for Payments</label>
            <input
              value={form.upi_id || ''}
              onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">GST / Tax Rate (%)</label>
            <input
              type="number"
              step="0.5"
              value={form.tax_rate ?? 5}
              onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Delivery Charge (₹)</label>
            <input
              type="number"
              value={form.delivery_charge ?? 30}
              onChange={(e) => setForm({ ...form, delivery_charge: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Free Delivery Above (₹)</label>
            <input
              type="number"
              value={form.free_delivery_above ?? 300}
              onChange={(e) => setForm({ ...form, free_delivery_above: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Contact Phone</label>
            <input
              value={form.contact_phone || ''}
              onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Contact Email</label>
            <input
              type="email"
              value={form.contact_email || ''}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs text-zinc-400">Shop Address</label>
            <input
              value={form.shop_address || ''}
              onChange={(e) => setForm({ ...form, shop_address: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Opening Hours</label>
            <input
              value={form.opening_hours || ''}
              onChange={(e) => setForm({ ...form, opening_hours: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2 text-xs">
          <label className="flex items-center gap-2 cursor-pointer text-zinc-200">
            <input
              type="checkbox"
              checked={form.delivery_enabled !== false}
              onChange={(e) => setForm({ ...form, delivery_enabled: e.target.checked })}
              className="accent-gold"
            />
            Enable Delivery Orders
          </label>
          <label className="flex items-center gap-2 cursor-pointer text-zinc-200">
            <input
              type="checkbox"
              checked={form.cod_enabled !== false}
              onChange={(e) => setForm({ ...form, cod_enabled: e.target.checked })}
              className="accent-gold"
            />
            Enable Cash on Delivery (COD)
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="gold-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
