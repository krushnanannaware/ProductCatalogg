/* ── App Controller & Router ── */
const App = {

  init() {
    // Check server health first
    Api.health().then(res => {
      if (!res.ok) {
        this._showServerAlert();
      }
    }).catch(() => this._showServerAlert());

    if (Api.isLoggedIn()) {
      // Validate token is still valid server-side
      Api.getMe().then(res => {
        if (res.ok) {
          Api.setUser(res.data.data.user);
          this.showApp();
        } else {
          Api.logout();
          this.showAuth();
        }
      });
    } else {
      this.showAuth();
    }
  },

  _showServerAlert() {
    const existing = document.getElementById('server-alert-banner');
    if (existing) return;
    const banner = document.createElement('div');
    banner.id = 'server-alert-banner';
    banner.className = 'server-alert';
    banner.innerHTML = `
      <span>⚠️</span>
      <span>Cannot reach the server. Make sure the backend is running on port 5000 (<code>npm run dev</code>), then refresh.</span>
      <button onclick="this.parentElement.remove()">✕</button>`;
    document.body.prepend(banner);
  },

  showAuth() {
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('app').classList.add('hidden');
    Auth.render();
  },

  showApp() {
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    this.renderSidebar();
    this.route();
    window.addEventListener('hashchange', () => this.route());
  },

  route() {
    Analytics.destroyCharts();
    const hash = window.location.hash || '#products';
    document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
    const active = document.querySelector(`.nav-link[href="${hash}"]`);
    if (active) active.classList.add('active');
    const view = document.getElementById('view');
    const titles = {
      '#products':  '📦 Products',
      '#admin':     '🛡️ Admin Panel',
      '#analytics': '📊 Analytics',
    };
    document.getElementById('topbar-title').textContent = titles[hash] || '📦 Products';
    // Topbar right: search hint or breadcrumb
    document.getElementById('topbar-right').innerHTML = `
      <div class="topbar-status" id="topbar-status">
        <span class="status-dot"></span><span>Connected</span>
      </div>`;
    switch (hash) {
      case '#admin':
        if (!Api.isAdmin()) { window.location.hash = '#products'; return; }
        Admin.render(view); break;
      case '#analytics':
        Analytics.render(view); break;
      default:
        Products.render(view);
    }
  },

  renderSidebar() {
    const user    = Api.getUser();
    const isAdmin = Api.isAdmin();
    const hash    = window.location.hash || '#products';

    document.getElementById('sidebar-nav').innerHTML = `
      <div class="nav-section">Main Menu</div>
      <a class="nav-link ${hash === '#products' || !hash ? 'active' : ''}" href="#products" id="nav-products">
        <span class="nav-icon">📦</span> <span>Products</span>
      </a>
      ${isAdmin ? `<a class="nav-link ${hash === '#admin' ? 'active' : ''}" href="#admin" id="nav-admin">
        <span class="nav-icon">🛡️</span> <span>Admin Panel</span>
      </a>` : ''}
      <a class="nav-link ${hash === '#analytics' ? 'active' : ''}" href="#analytics" id="nav-analytics">
        <span class="nav-icon">📊</span> <span>Analytics</span>
      </a>
      <div class="nav-section" style="margin-top:8px">System</div>
      <a class="nav-link" href="/api/health" target="_blank" id="nav-health">
        <span class="nav-icon">❤️</span> <span>API Health</span>
      </a>`;

    document.getElementById('sidebar-footer').innerHTML = `
      <div class="user-card">
        <div class="user-avatar">${user ? user.name[0].toUpperCase() : '?'}</div>
        <div class="user-info">
          <span class="user-name">${user?.name || 'User'}</span>
          <span class="user-email">${user?.email || ''}</span>
        </div>
      </div>
      <div style="padding:0 4px 4px">
        <span class="badge ${isAdmin ? 'badge-admin' : 'badge-user'}" style="margin-bottom:10px">${user?.role || 'user'}</span>
      </div>
      <button class="logout-btn" onclick="App.logout()" id="logout-btn">🚪 Sign Out</button>`;
  },

  logout() {
    Api.logout();
    Analytics.destroyCharts();
    window.location.hash = '';
    window.removeEventListener('hashchange', () => this.route());
    this.showAuth();
  },

  /* ── Toasts ── */
  toast(msg, type = 'success', duration = 3500) {
    const wrap = document.getElementById('toasts');
    const el   = document.createElement('div');
    el.className = `toast toast-${type}`;
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    el.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
    wrap.appendChild(el);
    setTimeout(() => el.classList.add('toast-out'), duration);
    setTimeout(() => el.remove(), duration + 350);
  },

  /* ── Modal ── */
  openModal(html) {
    const overlay = document.getElementById('modal-overlay');
    document.getElementById('modal-box').innerHTML = html;
    overlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  },

  closeModal(e) {
    if (e && e.target !== document.getElementById('modal-overlay')) return;
    this._closeModal();
  },

  _closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    document.body.style.overflow = '';
  },
};

/* ── Keyboard: Escape closes modal ── */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') App._closeModal();
});

/* ── Boot ── */
document.addEventListener('DOMContentLoaded', () => { Api.setup(); App.init(); });
