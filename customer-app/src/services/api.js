const API_BASE = import.meta.env.VITE_API_URL || '';

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('/uploads/') && API_BASE) {
    return `${API_BASE.replace(/\/$/, '')}${url}`;
  }
  return url;
}

function getToken() {
  return localStorage.getItem('frutosh_customer_token') || '';
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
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

export const api = {
  // Menu & Settings
  getCategories: () => request('/api/menu/categories'),
  getProducts: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/menu/products${qs ? `?${qs}` : ''}`);
  },
  getSettings: () => request('/api/settings'),

  // Auth & Profile
  register: (body) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  requestOtp: (phone) => request('/api/auth/otp/request', { method: 'POST', body: JSON.stringify({ phone }) }),
  verifyOtp: (body) => request('/api/auth/otp/verify', { method: 'POST', body: JSON.stringify(body) }),
  forgotPassword: (body) => request('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify(body) }),
  getMe: () => request('/api/auth/me'),
  updateMe: (body) => request('/api/auth/me', { method: 'PUT', body: JSON.stringify(body) }),
  addAddress: (body) => request('/api/auth/me/addresses', { method: 'POST', body: JSON.stringify(body) }),
  deleteAddress: (id) => request(`/api/auth/me/addresses/${id}`, { method: 'DELETE' }),
  toggleFavorite: (productId) => request(`/api/auth/me/favorites/${productId}`, { method: 'POST' }),

  // Cart
  getCart: () => request('/api/cart'),
  syncCart: (body) => request('/api/cart', { method: 'PUT', body: JSON.stringify(body) }),
  clearCart: () => request('/api/cart', { method: 'DELETE' }),

  // Orders & Payments
  placeOrder: (body) => request('/api/orders', { method: 'POST', body: JSON.stringify(body) }),
  getMyOrders: () => request('/api/orders/my'),
  getOrder: (orderId) => request(`/api/orders/${orderId}`),
  cancelOrder: (orderId) => request(`/api/orders/${orderId}/cancel`, { method: 'POST' }),
  verifyPayment: (body) => request('/api/payments/verify', { method: 'POST', body: JSON.stringify(body) }),

  // Coupons, Reviews & Notifications
  getActiveCoupons: () => request('/api/coupons/active'),
  validateCoupon: (code, subtotal) =>
    request('/api/coupons/validate', { method: 'POST', body: JSON.stringify({ code, subtotal }) }),
  getReviews: (productId) => request(`/api/reviews/product/${productId}`),
  addReview: (body) => request('/api/reviews', { method: 'POST', body: JSON.stringify(body) }),
  getNotifications: () => request('/api/notifications/my'),
  markNotificationsRead: () => request('/api/notifications/my/read-all', { method: 'POST' }),
};

export function createWsUrl(path) {
  if (API_BASE) {
    return API_BASE.replace(/^http/, 'ws') + path;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${path}`;
}
