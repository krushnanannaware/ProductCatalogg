/* ── Products View ── */
const Products = {
  state: {
    page: 1, limit: 12,
    search: '', category: '', minPrice: '', maxPrice: '',
    sortBy: 'createdAt', order: 'desc',
  },
  debounceTimer: null,
  categories: [],
  lastTotal: 0,

  categoryEmoji(cat) {
    const map = {
      electronics: '💻', clothing: '👕', books: '📚', home: '🏠',
      sports: '🏋️', food: '🍔', toys: '🧸', beauty: '💄',
      automotive: '🚗', garden: '🌱',
    };
    return map[(cat||'').toLowerCase()] || '📦';
  },

  categoryGradient(cat) {
    const map = {
      electronics: 'linear-gradient(135deg,rgba(99,102,241,.15),rgba(59,130,246,.08))',
      clothing:    'linear-gradient(135deg,rgba(236,72,153,.12),rgba(139,92,246,.08))',
      books:       'linear-gradient(135deg,rgba(245,158,11,.12),rgba(239,68,68,.06))',
      home:        'linear-gradient(135deg,rgba(16,185,129,.12),rgba(59,130,246,.06))',
      sports:      'linear-gradient(135deg,rgba(239,68,68,.12),rgba(245,158,11,.08))',
    };
    return map[(cat||'').toLowerCase()] || 'linear-gradient(135deg,rgba(99,102,241,.08),rgba(139,92,246,.08))';
  },

  stars(avg) {
    const n = Math.round(Math.max(0, Math.min(5, avg)));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  },

  async render(container) {
    container.innerHTML = `
      <div class="products-layout view-enter">
        <div class="filters-panel">
          <div class="filter-card">
            <div class="filter-title">
              <span>⚙️</span> Filters
              <button class="filter-reset-mini" onclick="Products.reset()" title="Reset all filters">↺</button>
            </div>

            <div class="form-group">
              <label class="filter-label">Category</label>
              <select class="filter-select" id="f-cat" onchange="Products.onFilter('category', this.value)">
                <option value="">All Categories</option>
              </select>
            </div>

            <div class="form-group">
              <label class="filter-label">Price Range</label>
              <div class="price-row">
                <input class="filter-input" type="number" id="f-min" placeholder="Min $" min="0"
                  oninput="Products.onFilter('minPrice', this.value)" />
                <input class="filter-input" type="number" id="f-max" placeholder="Max $" min="0"
                  oninput="Products.onFilter('maxPrice', this.value)" />
              </div>
            </div>

            <div class="form-group">
              <label class="filter-label">Sort By</label>
              <select class="filter-select" id="f-sort" onchange="Products.onFilter('sortBy', this.value)">
                <option value="createdAt">🕐 Newest</option>
                <option value="price">💰 Price</option>
                <option value="rating.average">⭐ Rating</option>
                <option value="name">🔤 Name</option>
                <option value="stock">📦 Stock</option>
              </select>
            </div>

            <div class="form-group">
              <label class="filter-label">Order</label>
              <select class="filter-select" id="f-order" onchange="Products.onFilter('order', this.value)">
                <option value="desc">↓ Descending</option>
                <option value="asc">↑ Ascending</option>
              </select>
            </div>

            <div class="form-group">
              <label class="filter-label">Per Page</label>
              <select class="filter-select" id="f-limit" onchange="Products.onFilter('limit', this.value)">
                <option value="6">6</option>
                <option value="12" selected>12</option>
                <option value="24">24</option>
                <option value="48">48</option>
              </select>
            </div>

            <button class="filter-reset" onclick="Products.reset()">↺ Reset All Filters</button>
          </div>

          <!-- Quick category chips -->
          <div class="filter-card" id="cat-chips-card" style="display:none">
            <div class="filter-title"><span>🏷️</span> Quick Categories</div>
            <div id="cat-chips" class="cat-chips"></div>
          </div>
        </div>

        <div class="products-main">
          <div class="search-bar" id="search-bar">
            <span class="search-icon">🔍</span>
            <input type="text" id="search-input"
              placeholder="Search by name, description, or tags…"
              oninput="Products.onSearch(this.value)"
              autocomplete="off" />
            <span class="search-count" id="search-count"></span>
            <button class="search-clear hidden" id="search-clear" onclick="Products.clearSearch()" title="Clear search">✕</button>
          </div>

          <div id="active-filters" class="active-filters"></div>

          <div id="product-grid" class="product-grid"></div>
          <div id="pagination"></div>
        </div>
      </div>`;

    await this.loadCategories();
    this.fetch();
  },

  async loadCategories() {
    const res = await Api.getCategoryStats();
    if (!res.ok) return;
    this.categories = res.data.data.stats.map(s => s.category);
    const sel = document.getElementById('f-cat');
    if (sel) {
      this.categories.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = `${this.categoryEmoji(c)} ${c.charAt(0).toUpperCase() + c.slice(1)}`;
        sel.appendChild(opt);
      });
    }
    // Render category chips
    const chipsCard = document.getElementById('cat-chips-card');
    const chips = document.getElementById('cat-chips');
    if (chipsCard && chips && this.categories.length) {
      chipsCard.style.display = '';
      chips.innerHTML = this.categories.map(c =>
        `<button class="cat-chip" id="chip-${c}" onclick="Products.quickCategory('${c}')">${this.categoryEmoji(c)} ${c}</button>`
      ).join('');
    }
  },

  quickCategory(cat) {
    const isSame = this.state.category === cat;
    this.state.category = isSame ? '' : cat;
    this.state.page = 1;
    const sel = document.getElementById('f-cat');
    if (sel) sel.value = this.state.category;
    document.querySelectorAll('.cat-chip').forEach(el => el.classList.remove('active'));
    if (!isSame) {
      const chip = document.getElementById(`chip-${cat}`);
      if (chip) chip.classList.add('active');
    }
    this.fetch();
  },

  onSearch(val) {
    clearTimeout(this.debounceTimer);
    const clearBtn = document.getElementById('search-clear');
    if (clearBtn) clearBtn.classList.toggle('hidden', !val);
    this.debounceTimer = setTimeout(() => {
      this.state.search = val;
      this.state.page = 1;
      this.fetch();
    }, 380);
  },

  clearSearch() {
    const input = document.getElementById('search-input');
    if (input) input.value = '';
    const clearBtn = document.getElementById('search-clear');
    if (clearBtn) clearBtn.classList.add('hidden');
    this.state.search = '';
    this.state.page = 1;
    this.fetch();
  },

  onFilter(key, val) {
    this.state[key] = val;
    this.state.page = 1;
    this.renderActiveFilters();
    this.fetch();
  },

  renderActiveFilters() {
    const container = document.getElementById('active-filters');
    if (!container) return;
    const chips = [];
    if (this.state.category) chips.push({ label: `📁 ${this.state.category}`, key: 'category' });
    if (this.state.minPrice)  chips.push({ label: `Min $${this.state.minPrice}`, key: 'minPrice' });
    if (this.state.maxPrice)  chips.push({ label: `Max $${this.state.maxPrice}`, key: 'maxPrice' });
    if (this.state.search)    chips.push({ label: `🔍 "${this.state.search}"`, key: 'search' });
    container.innerHTML = chips.map(ch =>
      `<span class="active-filter-chip" onclick="Products.removeFilter('${ch.key}')">${ch.label} ✕</span>`
    ).join('');
  },

  removeFilter(key) {
    this.state[key] = '';
    this.state.page = 1;
    const elMap = { category: 'f-cat', minPrice: 'f-min', maxPrice: 'f-max', search: 'search-input' };
    const el = document.getElementById(elMap[key]);
    if (el) el.value = '';
    if (key === 'search') {
      const clearBtn = document.getElementById('search-clear');
      if (clearBtn) clearBtn.classList.add('hidden');
    }
    if (key === 'category') {
      document.querySelectorAll('.cat-chip').forEach(e => e.classList.remove('active'));
    }
    this.renderActiveFilters();
    this.fetch();
  },

  reset() {
    this.state = { page: 1, limit: 12, search: '', category: '', minPrice: '', maxPrice: '', sortBy: 'createdAt', order: 'desc' };
    ['f-cat','f-min','f-max','f-sort','f-order','search-input'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const limitEl = document.getElementById('f-limit');
    if (limitEl) limitEl.value = '12';
    const sortEl = document.getElementById('f-sort');
    if (sortEl) sortEl.value = 'createdAt';
    const orderEl = document.getElementById('f-order');
    if (orderEl) orderEl.value = 'desc';
    const clearBtn = document.getElementById('search-clear');
    if (clearBtn) clearBtn.classList.add('hidden');
    document.querySelectorAll('.cat-chip').forEach(e => e.classList.remove('active'));
    this.renderActiveFilters();
    this.fetch();
  },

  async fetch() {
    const grid    = document.getElementById('product-grid');
    const countEl = document.getElementById('search-count');
    if (!grid) return;

    // Skeleton loading
    grid.innerHTML = Array(this.state.limit || 12).fill(0).map(() => `
      <div class="product-card skeleton-card">
        <div class="skeleton" style="height:140px;border-radius:var(--rlg) var(--rlg) 0 0"></div>
        <div style="padding:14px">
          <div class="skeleton" style="height:14px;margin-bottom:8px;border-radius:4px"></div>
          <div class="skeleton" style="height:14px;width:70%;margin-bottom:12px;border-radius:4px"></div>
          <div class="skeleton" style="height:22px;width:50%;border-radius:4px"></div>
        </div>
      </div>`).join('');

    const params = {};
    Object.entries(this.state).forEach(([k, v]) => { if (v !== '' && v !== undefined) params[k] = v; });
    const res = await Api.getProducts(params);

    if (!res.ok) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <span class="empty-icon">⚠️</span>
          <h3>Failed to load products</h3>
          <p>${res.data?.message || 'Unknown error'}</p>
          <button class="btn btn-primary" style="margin-top:14px" onclick="Products.fetch()">Retry</button>
        </div>`;
      return;
    }

    const { products, pagination } = res.data.data;
    this.lastTotal = pagination.total;
    if (countEl) countEl.textContent = `${pagination.total.toLocaleString()} product${pagination.total !== 1 ? 's' : ''}`;

    if (!products.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <span class="empty-icon">📭</span>
          <h3>No products found</h3>
          <p>Try adjusting your search or filters.</p>
          <button class="btn btn-secondary" style="margin-top:14px" onclick="Products.reset()">↺ Reset Filters</button>
        </div>`;
      document.getElementById('pagination').innerHTML = '';
      return;
    }

    grid.innerHTML = products.map((p, i) => this.cardHTML(p, i)).join('');
    this.renderPagination(pagination);
    // Staggered card animation
    grid.querySelectorAll('.product-card').forEach((el, i) => {
      el.style.animationDelay = `${i * 35}ms`;
      el.classList.add('card-appear');
    });
  },

  cardHTML(p, index) {
    const pid     = p._id || p.id;
    const emoji   = this.categoryEmoji(p.category);
    const inStock = p.stock > 0;
    const avg     = p.rating?.average || 0;
    const lowStock = p.stock > 0 && p.stock <= 10;
    const grad    = this.categoryGradient(p.category);
    return `
      <div class="product-card" id="pcard-${pid}" onclick="Products.showDetail('${pid}')" tabindex="0"
        onkeydown="if(event.key==='Enter')Products.showDetail('${pid}')">
        <div class="product-thumb" style="background:${grad}">
          <span class="product-emoji">${emoji}</span>
          ${!inStock ? `<span class="out-badge">Out of Stock</span>` : ''}
          ${lowStock ? `<span class="low-badge">Only ${p.stock} left</span>` : ''}
        </div>
        <div class="product-info">
          <div class="product-cat-row">
            <span class="badge badge-cat">${emoji} ${p.category}</span>
            ${p.sku ? `<span class="sku-label">${p.sku}</span>` : ''}
          </div>
          <div class="product-name" title="${p.name}">${p.name}</div>
          <div class="product-meta">
            <span class="product-price">$${Number(p.price).toFixed(2)}</span>
            <span class="product-rating" title="${avg.toFixed(1)} / 5">
              <span class="stars">${this.stars(avg)}</span>
              <span class="rating-count">(${(p.rating?.count || 0).toLocaleString()})</span>
            </span>
          </div>
          <div class="product-footer">
            <span class="badge ${inStock ? 'badge-green' : 'badge-red'}">
              ${inStock ? '✓ In Stock' : '✗ Out'}
            </span>
            <span class="stock-count">${p.stock} units</span>
          </div>
        </div>
      </div>`;
  },

  renderPagination(p) {
    const el = document.getElementById('pagination');
    if (!el) return;
    if (p.totalPages <= 1) { el.innerHTML = ''; return; }

    const pages = [];
    for (let i = 1; i <= p.totalPages; i++) {
      if (i === 1 || i === p.totalPages || Math.abs(i - p.page) <= 2) pages.push(i);
      else if (pages[pages.length - 1] !== '…') pages.push('…');
    }

    el.innerHTML = `
      <div class="pagination">
        <button class="page-btn" ${!p.hasPrevPage ? 'disabled' : ''} onclick="Products.goPage(${p.page - 1})" title="Previous">‹</button>
        ${pages.map(pg => pg === '…'
          ? `<span class="page-ellipsis">…</span>`
          : `<button class="page-btn ${pg === p.page ? 'active' : ''}" onclick="Products.goPage(${pg})">${pg}</button>`
        ).join('')}
        <button class="page-btn" ${!p.hasNextPage ? 'disabled' : ''} onclick="Products.goPage(${p.page + 1})" title="Next">›</button>
        <span class="page-info">Page ${p.page} of ${p.totalPages}</span>
      </div>`;
  },

  goPage(n) { this.state.page = n; this.fetch(); window.scrollTo(0, 0); },

  async showDetail(id) {
    App.openModal(`<div class="loader"><div class="spinner"></div></div>`);
    const res = await Api.getProduct(id);
    if (!res.ok) {
      App._closeModal();
      return App.toast('Failed to load product', 'error');
    }
    const p     = res.data.data.product;
    const emoji = this.categoryEmoji(p.category);
    const inStock = p.stock > 0;
    const avg   = p.rating?.average || 0;
    const grad  = this.categoryGradient(p.category);

    App.openModal(`
      <div class="modal-header">
        <span class="modal-title">📦 Product Details</span>
        <button class="modal-close" onclick="App._closeModal()">✕</button>
      </div>
      <div class="detail-thumb" style="background:${grad}">
        <span style="font-size:80px">${emoji}</span>
      </div>
      <div class="detail-name">${p.name}</div>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap">
        ${p.sku ? `<span class="badge badge-blue">SKU: ${p.sku}</span>` : ''}
        <span class="badge badge-cat" style="text-transform:capitalize">${p.category}</span>
        <span class="badge ${inStock ? 'badge-green' : 'badge-red'}">${inStock ? '✓ In Stock' : '✗ Out of Stock'}</span>
      </div>
      <div class="detail-desc">${p.description}</div>
      <div class="detail-grid">
        <div class="detail-item">
          <div class="detail-item-label">💰 Price</div>
          <div class="detail-item-value" style="color:var(--accent);font-size:22px;font-weight:800">$${Number(p.price).toFixed(2)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-item-label">📦 Stock</div>
          <div class="detail-item-value">${p.stock.toLocaleString()} units</div>
        </div>
        <div class="detail-item">
          <div class="detail-item-label">⭐ Rating</div>
          <div class="detail-item-value">
            ${avg.toFixed(1)} <span style="color:var(--yellow)">${this.stars(avg)}</span>
          </div>
        </div>
        <div class="detail-item">
          <div class="detail-item-label">💬 Reviews</div>
          <div class="detail-item-value">${(p.rating?.count || 0).toLocaleString()}</div>
        </div>
      </div>
      ${p.tags?.length ? `
        <div style="margin-top:18px">
          <div style="font-size:11px;color:var(--t3);font-weight:600;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Tags</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${p.tags.map(t => `<span class="badge badge-cat">#${t}</span>`).join('')}
          </div>
        </div>` : ''}
      ${p.createdBy ? `
        <div class="detail-meta-row">
          <span class="detail-meta-key">Created by</span>
          <span class="detail-meta-val">${p.createdBy?.name || '—'}</span>
        </div>` : ''}
      ${Api.isAdmin() ? `
        <div class="modal-actions" style="margin-top:18px">
          <button class="btn btn-secondary" onclick="App._closeModal()">Close</button>
          <button class="btn btn-primary" onclick="App._closeModal();setTimeout(()=>Admin.openEdit('${p._id||p.id}'),50)">✏️ Edit</button>
        </div>` : ''}
    `);
  },
};
