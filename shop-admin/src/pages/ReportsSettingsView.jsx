import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Save } from 'lucide-react';
import { adminApi, getAdminToken } from '../services/api';

export default function ReportsSettingsView({ settings, onRefresh }) {
  const [form, setForm] = useState({ ...settings });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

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
      {/* Reports Export */}
      <div className="rounded-3xl border border-gold/25 bg-charcoal p-6 space-y-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-gold-light">Sales Reports &amp; Exports</h2>
          <p className="text-xs text-zinc-400">Download complete sales, order, and product performance reports</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => downloadFile('excel')}
            className="gold-btn inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel (.xlsx)
          </button>
          <button
            onClick={() => downloadFile('pdf')}
            className="inline-flex items-center gap-2 rounded-xl border border-gold px-5 py-3 text-xs font-bold text-gold-light hover:bg-gold hover:text-black transition"
          >
            <FileText className="h-4 w-4" />
            Export PDF (.pdf)
          </button>
        </div>
      </div>

      {/* Shop Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-3xl border border-gold/25 bg-charcoal p-6 space-y-4"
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
