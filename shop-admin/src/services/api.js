const API_BASE = import.meta.env.VITE_API_URL || '';

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('/uploads/') && API_BASE) {
    return `${API_BASE.replace(/\/$/, '')}${url}`;
  }
  return url;
}

export function getAdminToken() {
  return localStorage.getItem('frutosh_admin_token') || '';
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAdminToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || 'Request failed');
  }
  return data;
}

export const adminApi = {
  // Auth
  login: (body) => request('/api/auth/admin/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request('/api/auth/admin/logout', { method: 'POST' }),
  getMe: () => request('/api/auth/admin/me'),
  changePassword: (body) =>
    request('/api/auth/admin/change-password', { method: 'POST', body: JSON.stringify(body) }),

  // Analytics & Reports
  getAnalytics: () => request('/api/admin/analytics'),
  getSalesReport: (startDate, endDate, tzOffset = -new Date().getTimezoneOffset()) => {
    const params = new URLSearchParams();
    if (startDate) params.set('start_date', startDate);
    if (endDate) params.set('end_date', endDate);
    params.set('tz_offset_minutes', String(tzOffset));
    return request(`/api/admin/sales-report?${params.toString()}`);
  },
  downloadReportUrl: (type) => `${API_BASE}/api/admin/reports/${type}`,

  // Inventory
  getInventory: () => request('/api/inventory/admin'),
  createInventoryItem: (body) =>
    request('/api/inventory/admin', { method: 'POST', body: JSON.stringify(body) }),
  updateInventoryItem: (id, body) =>
    request(`/api/inventory/admin/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteInventoryItem: (id) =>
    request(`/api/inventory/admin/${id}`, { method: 'DELETE' }),

  // Menu Management
  getMenuAll: () => request('/api/menu/admin/all'),
  createCategory: (body) =>
    request('/api/menu/admin/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateCategory: (id, body) =>
    request(`/api/menu/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  createProduct: (body) =>
    request('/api/menu/admin/products', { method: 'POST', body: JSON.stringify(body) }),
  updateProduct: (id, body) =>
    request(`/api/menu/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteProduct: (id) => request(`/api/menu/admin/products/${id}`, { method: 'DELETE' }),
  uploadImage: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('/api/menu/admin/upload-image', { method: 'POST', body: fd });
  },

  // Orders
  getOrders: (status = 'all') =>
    request(`/api/orders/admin/all${status !== 'all' ? `?status=${status}` : ''}`),
  updateOrderStatus: (orderId, order_status, rejection_reason = '') =>
    request(`/api/orders/admin/${orderId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ order_status, rejection_reason }),
    }),

  // Payments
  getPayments: (status = 'all') =>
    request(`/api/payments/admin/all${status !== 'all' ? `?status=${status}` : ''}`),
  recordManualPayment: (body) =>
    request('/api/payments/admin/record-manual', { method: 'POST', body: JSON.stringify(body) }),
  refundPayment: (paymentId, notes) =>
    request(`/api/payments/admin/${paymentId}/refund`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    }),

  // Customers
  getCustomers: (search = '') =>
    request(`/api/admin/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  toggleBlockCustomer: (id) =>
    request(`/api/admin/customers/${id}/toggle-block`, { method: 'POST' }),

  // Coupons
  getCoupons: () => request('/api/coupons/admin/all'),
  createCoupon: (body) =>
    request('/api/coupons/admin', { method: 'POST', body: JSON.stringify(body) }),
  updateCoupon: (id, body) =>
    request(`/api/coupons/admin/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCoupon: (id) => request(`/api/coupons/admin/${id}`, { method: 'DELETE' }),

  // Settings & Notifications
  getSettings: () => request('/api/settings'),
  updateSettings: (values) =>
    request('/api/settings/admin', { method: 'PUT', body: JSON.stringify({ values }) }),
  getNotifications: () => request('/api/notifications/admin'),
  markNotificationsRead: () => request('/api/notifications/admin/read-all', { method: 'POST' }),
};

export function createAdminWsUrl() {
  if (API_BASE) {
    return API_BASE.replace(/^http/, 'ws') + '/ws/admin';
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/admin`;
}
