/* ── Admin Panel ── */
const Admin = {
  page: 1, limit: 15,
  search: '', searchTimer: null,

  categoryEmoji(cat) {
    const map = { electronics:'💻',clothing:'👕',books:'📚',home:'🏠',sports:'🏋️',food:'🍔',toys:'🧸',beauty:'💄',automotive:'🚗',garden:'🌱' };
    return map[(cat||'').toLowerCase()] || '📦';
  },

  async render(container) {
    container.innerHTML = `
      <div class="view-enter">
        <!-- Stats bar -->
        <div class="admin-stats" id="admin-stats">
          <div class="stat-card">
            <div class="stat-label">Total Products</div>
            <div class="stat-value" id="astat-total">—</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Active Products</div>
            <div class="stat-value" style="color:var(--green)" id="astat-active">—</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Total Value</div>
            <div class="stat-value" style="color:var(--accent)" id="astat-value">—</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Low Stock Items</div>
            <div class="stat-value" style="color:var(--yellow)" id="astat-lowstock">—</div>
          </div>
        </div>

        <div class="table-wrap">
          <div class="table-header">
            <div style="display:flex;align-items:center;gap:14px;flex:1">
              <span class="table-title">🛡️ Product Management</span>
              <div class="admin-search-wrap">
                <input type="text" class="admin-search-input" id="admin-search"
                  placeholder="Search products…" oninput="Admin.onSearch(this.value)"
                  autocomplete="off" />
              </div>
            </div>
            <button class="btn btn-primary btn-sm" onclick="Admin.openCreate()" id="add-product-btn">
              ＋ Add Product
            </button>
          </div>
          <div id="admin-table-body"></div>
        </div>
        <div id="admin-pagination"></div>
      </div>`;
    this.fetch();
  },

  onSearch(val) {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.search = val;
      this.page   = 1;
      this.fetch();
    }, 350);
  },

  async fetch() {
    const body = document.getElementById('admin-table-body');
    if (!body) return;
    body.innerHTML = `<div class="loader"><div class="spinner"></div><span>Loading…</span></div>`;

    const params = { page: this.page, limit: this.limit };
    if (this.search) params.search = this.search;
    const res = await Api.getProducts(params);

    if (!res.ok) {
      body.innerHTML = `<div class="loader"><p style="color:var(--red)">⚠️ ${res.data?.message || 'Error loading products'}</p></div>`;
      return;
    }

    const { products, pagination } = res.data.data;

    // Update stats
    this._updateStats(products, pagination.total);

    if (!products.length) {
      body.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">📭</span>
          <h3>${this.search ? 'No matching products' : 'No products yet'}</h3>
          <p>${this.search ? 'Try a different search.' : 'Click "+ Add Product" to create your first product.'}</p>
        </div>`;
      return;
    }

    body.innerHTML = `
      <div class="table-scroll">
        <table>
          <thead><tr>
            <th>#</th>
            <th>Product</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Rating</th>
            <th>Status</th>
            <th>Actions</th>
          </tr></thead>
          <tbody>${products.map((p, i) => this.rowHTML(p, (this.page - 1) * this.limit + i + 1)).join('')}</tbody>
        </table>
      </div>`;
    this.renderPagination(pagination);
  },

  _updateStats(products, total) {
    const totalEl    = document.getElementById('astat-total');
    const activeEl   = document.getElementById('astat-active');
    const valueEl    = document.getElementById('astat-value');
    const lowStockEl = document.getElementById('astat-lowstock');
    if (totalEl)    totalEl.textContent    = total.toLocaleString();
    const active   = products.filter(p => p.isActive !== false).length;
    if (activeEl)   activeEl.textContent   = active;
    const value    = products.reduce((s, p) => s + p.price * p.stock, 0);
    if (valueEl)    valueEl.textContent    = '$' + value.toLocaleString('en-US', { maximumFractionDigits: 0 });
    const low      = products.filter(p => p.stock > 0 && p.stock <= 10).length;
    if (lowStockEl) lowStockEl.textContent = low;
  },

  rowHTML(p, rowNum) {
    const pid = p._id || p.id;
    const avg = p.rating?.average || 0;
    const lowStock = p.stock > 0 && p.stock <= 10;
    return `<tr id="row-${pid}">
      <td><span style="color:var(--t3);font-size:12px">${rowNum}</span></td>
      <td>
        <div class="td-product">
          <span class="td-emoji">${this.categoryEmoji(p.category)}</span>
          <div>
            <div class="td-name" title="${p.name}">${p.name}</div>
            ${p.sku ? `<div class="td-sku">${p.sku}</div>` : ''}
          </div>
        </div>
      </td>
      <td><span class="badge badge-cat">${this.categoryEmoji(p.category)} ${p.category}</span></td>
      <td class="td-price">$${Number(p.price).toFixed(2)}</td>
      <td>
        <span class="${lowStock ? 'low-stock-warn' : ''}" style="font-weight:600">${p.stock}</span>
        <span style="font-size:11px;color:var(--t3)"> units</span>
        ${lowStock ? `<span class="badge badge-yellow" style="margin-left:4px">Low</span>` : ''}
      </td>
      <td>
        <span style="color:var(--yellow)">★</span> ${avg.toFixed(1)}
        <span style="color:var(--t3);font-size:11px">(${(p.rating?.count||0).toLocaleString()})</span>
      </td>
      <td><span class="badge ${p.isActive !== false ? 'badge-green' : 'badge-red'}">${p.isActive !== false ? '● Active' : '○ Inactive'}</span></td>
      <td>
        <div class="td-actions">
          <button class="btn btn-secondary btn-sm" onclick="Admin.openEdit('${pid}')" title="Edit product">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="Admin.confirmDelete('${pid}','${p.name.replace(/'/g,"\\'").replace(/"/g,'&quot;')}')" title="Delete product">🗑️</button>
        </div>
      </td>
    </tr>`;
  },

  renderPagination(p) {
    const el = document.getElementById('admin-pagination');
    if (!el || p.totalPages <= 1) { if (el) el.innerHTML = ''; return; }
    el.innerHTML = `
      <div class="pagination" style="margin-top:16px">
        <button class="page-btn" ${!p.hasPrevPage?'disabled':''} onclick="Admin.goPage(${p.page-1})">‹</button>
        <span class="page-info">Page ${p.page} of ${p.totalPages} · ${p.total} total</span>
        <button class="page-btn" ${!p.hasNextPage?'disabled':''} onclick="Admin.goPage(${p.page+1})">›</button>
      </div>`;
  },

  goPage(n) { this.page = n; this.fetch(); },

  /* ─ Form ─ */
  productFormHTML(p = {}) {
    const categories = ['electronics','clothing','books','home','sports','food','toys','beauty','automotive','garden'];
    return `
      <div class="form-group">
        <label class="form-label">Product Name <span class="required">*</span></label>
        <input class="form-input" id="p-name" value="${(p.name||'').replace(/"/g,'&quot;')}" placeholder="e.g. Sony WH-1000XM5" required maxlength="120" />
      </div>
      <div class="form-group">
        <label class="form-label">Description <span class="required">*</span></label>
        <textarea class="form-textarea" id="p-desc" placeholder="Describe the product…" required maxlength="2000">${p.description||''}</textarea>
        <span class="char-count" id="desc-count">${(p.description||'').length}/2000</span>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Category <span class="required">*</span></label>
          <select class="form-select" id="p-cat">
            ${categories.map(c => `<option value="${c}" ${p.category===c?'selected':''}>${c.charAt(0).toUpperCase()+c.slice(1)}</option>`).join('')}
            <option value="other" ${p.category&&!categories.includes(p.category)?'selected':''}>Other</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Price ($) <span class="required">*</span></label>
          <input class="form-input" type="number" id="p-price" value="${p.price||''}" min="0.01" step="0.01" required placeholder="0.00" />
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Stock Quantity</label>
          <input class="form-input" type="number" id="p-stock" value="${p.stock??0}" min="0" placeholder="0" />
        </div>
        <div class="form-group">
          <label class="form-label">SKU</label>
          <input class="form-input" id="p-sku" value="${(p.sku||'').replace(/"/g,'&quot;')}" placeholder="e.g. PROD-001" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Tags <span class="form-hint">(comma separated)</span></label>
        <input class="form-input" id="p-tags" value="${(p.tags||[]).join(', ')}" placeholder="wireless, bluetooth, premium" />
      </div>
      <div class="form-group">
        <label class="form-label">Status</label>
        <select class="form-select" id="p-active">
          <option value="true"  ${p.isActive!==false?'selected':''}>✅ Active</option>
          <option value="false" ${p.isActive===false?'selected':''}>❌ Inactive</option>
        </select>
      </div>`;
  },

  getFormData() {
    const tags = document.getElementById('p-tags').value
      .split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
    return {
      name:        document.getElementById('p-name').value.trim(),
      description: document.getElementById('p-desc').value.trim(),
      category:    document.getElementById('p-cat').value.trim().toLowerCase(),
      price:       parseFloat(document.getElementById('p-price').value),
      stock:       parseInt(document.getElementById('p-stock').value) || 0,
      sku:         document.getElementById('p-sku').value.trim() || undefined,
      tags,
      isActive:    document.getElementById('p-active').value === 'true',
    };
  },

  _attachDescCounter() {
    const ta = document.getElementById('p-desc');
    const ct = document.getElementById('desc-count');
    if (ta && ct) {
      ta.addEventListener('input', () => { ct.textContent = `${ta.value.length}/2000`; });
    }
  },

  openCreate() {
    App.openModal(`
      <div class="modal-header">
        <span class="modal-title">➕ Add New Product</span>
        <button class="modal-close" onclick="App._closeModal()">✕</button>
      </div>
      <form id="product-form" onsubmit="Admin.submitCreate(event)">
        ${this.productFormHTML()}
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" onclick="App._closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary" id="create-btn">
            <span class="btn-icon">✨</span> Create Product
          </button>
        </div>
      </form>`);
    this._attachDescCounter();
  },

  async submitCreate(e) {
    e.preventDefault();
    const btn = document.getElementById('create-btn');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-sm"></span> Creating…`;
    const res = await Api.createProduct(this.getFormData());
    btn.disabled = false;
    btn.innerHTML = `<span class="btn-icon">✨</span> Create Product`;
    if (!res.ok) {
      const msg = res.data?.errors ? res.data.errors.map(e => e.message).join(', ') : res.data?.message || 'Failed to create.';
      return App.toast(msg, 'error');
    }
    App._closeModal();
    App.toast('✅ Product created successfully!', 'success');
    this.fetch();
  },

  async openEdit(id) {
    App.openModal(`<div class="loader"><div class="spinner"></div></div>`);
    const res = await Api.getProduct(id);
    if (!res.ok) {
      App._closeModal();
      return App.toast('Failed to load product', 'error');
    }
    const p = res.data.data.product;
    App.openModal(`
      <div class="modal-header">
        <span class="modal-title">✏️ Edit Product</span>
        <button class="modal-close" onclick="App._closeModal()">✕</button>
      </div>
      <form id="product-form" onsubmit="Admin.submitEdit(event,'${id}')">
        ${this.productFormHTML(p)}
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" onclick="App._closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary" id="edit-btn">
            <span class="btn-icon">💾</span> Save Changes
          </button>
        </div>
      </form>`);
    this._attachDescCounter();
  },

  async submitEdit(e, id) {
    e.preventDefault();
    const btn = document.getElementById('edit-btn');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-sm"></span> Saving…`;
    const res = await Api.updateProduct(id, this.getFormData());
    btn.disabled = false;
    btn.innerHTML = `<span class="btn-icon">💾</span> Save Changes`;
    if (!res.ok) {
      const msg = res.data?.errors ? res.data.errors.map(e => e.message).join(', ') : res.data?.message || 'Failed to update.';
      return App.toast(msg, 'error');
    }
    App._closeModal();
    App.toast('✅ Product updated!', 'success');
    this.fetch();
  },

  confirmDelete(id, name) {
    App.openModal(`
      <div class="modal-header">
        <span class="modal-title" style="color:var(--red)">🗑️ Delete Product</span>
        <button class="modal-close" onclick="App._closeModal()">✕</button>
      </div>
      <div class="confirm-icon">⚠️</div>
      <p class="confirm-msg">You are about to delete</p>
      <p class="confirm-name">"${name}"</p>
      <p style="text-align:center;font-size:12px;color:var(--t3);margin-bottom:4px">This will <strong>soft-delete</strong> the product (can be restored later).</p>
      <div class="modal-actions">
        <button class="btn btn-secondary" onclick="App._closeModal()">Cancel</button>
        <button class="btn btn-danger" id="confirm-del-btn" onclick="Admin.submitDelete('${id}')">Yes, Delete</button>
      </div>`);
  },

  async submitDelete(id) {
    const btn = document.getElementById('confirm-del-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Deleting…'; }
    const res = await Api.deleteProduct(id);
    App._closeModal();
    if (!res.ok) return App.toast(res.data?.message || 'Delete failed', 'error');
    App.toast('Product deleted.', 'success');
    this.fetch();
  },
};
