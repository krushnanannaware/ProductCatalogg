/* ═══════════════════════════════════════════════════════════
   API CLIENT — Connects to the real Express / MongoDB backend
   Base URL: /api  (same origin, no CORS needed)
═══════════════════════════════════════════════════════════ */
const Api = {
  BASE: '/api',

  /* ─────────── Token / User helpers ─────────── */
  getToken:    () => localStorage.getItem('pc_token'),
  setToken:    (t) => localStorage.setItem('pc_token', t),
  removeToken: () => localStorage.removeItem('pc_token'),
  getUser:     () => { try { return JSON.parse(localStorage.getItem('pc_user')); } catch { return null; } },
  setUser:     (u) => localStorage.setItem('pc_user', JSON.stringify(u)),
  removeUser:  () => localStorage.removeItem('pc_user'),
  isLoggedIn:  () => !!localStorage.getItem('pc_token'),
  isAdmin:     () => { const u = Api.getUser(); return u && u.role === 'admin'; },
  logout()     { localStorage.removeItem('pc_token'); localStorage.removeItem('pc_user'); },

  /* ─────────── Core fetch wrapper ─────────── */
  async _req(method, path, body = null, auth = false) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) {
      const token = this.getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    try {
      const res = await fetch(`${this.BASE}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json();
      if (!res.ok) {
        // Normalise error shape: { ok: false, data: { message, errors? } }
        return { ok: false, data: json };
      }
      return { ok: true, data: json };
    } catch (err) {
      return { ok: false, data: { message: 'Network error. Is the server running?' } };
    }
  },

  get:    (path, auth = false)         => Api._req('GET',    path, null, auth),
  post:   (path, body, auth = false)   => Api._req('POST',   path, body, auth),
  put:    (path, body, auth = false)   => Api._req('PUT',    path, body, auth),
  patch:  (path, body, auth = false)   => Api._req('PATCH',  path, body, auth),
  delete: (path, auth = false)         => Api._req('DELETE', path, null, auth),

  /* ─────────── Auth ─────────── */
  async login({ email, password }) {
    return this.post('/auth/login', { email, password });
  },

  async register({ name, email, password, role }) {
    return this.post('/auth/register', { name, email, password, role });
  },

  async getMe() {
    return this.get('/auth/me', true);
  },

  /* ─────────── Products ─────────── */
  async getProducts({
    search = '', category = '', minPrice = '', maxPrice = '',
    sortBy = 'createdAt', order = 'desc', page = 1, limit = 12,
  } = {}) {
    const params = new URLSearchParams();
    if (search)   params.set('search', search);
    if (category) params.set('category', category);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sortBy)   params.set('sortBy', sortBy);
    if (order)    params.set('order', order);
    params.set('page', page);
    params.set('limit', limit);
    return this.get(`/products?${params.toString()}`);
  },

  async getProduct(id) {
    return this.get(`/products/${id}`);
  },

  async createProduct(body) {
    return this.post('/products', body, true);
  },

  async updateProduct(id, body) {
    return this.put(`/products/${id}`, body, true);
  },

  async deleteProduct(id) {
    return this.delete(`/products/${id}`, true);
  },

  /* ─────────── Stats / Aggregation ─────────── */
  async getCategoryStats() {
    return this.get('/products/stats/categories');
  },

  async getTopRated(limit = 10) {
    return this.get(`/products/stats/top-rated?limit=${limit}`);
  },

  async getPriceBuckets() {
    return this.get('/products/stats/price-buckets');
  },

  /* ─────────── Health ─────────── */
  async health() {
    return this.get('/health');
  },

  /* ─────────── Compatibility shim: setup() is a no-op now ─────────── */
  setup() {
    // No localStorage seeding needed — data lives in MongoDB
  },
};
