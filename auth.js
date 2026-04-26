



/* ── Auth View ── */
const Auth = {
  currentTab: 'login',

  switchTab(tab) {
    this.currentTab = tab;
    document.getElementById('tab-login').classList.toggle('active', tab === 'login');
    document.getElementById('tab-register').classList.toggle('active', tab === 'register');
    this.renderForm();
  },

  render() {
    this.renderForm();
  },

  renderForm() {
    const c = document.getElementById('auth-form-container');
    if (this.currentTab === 'login') {
      c.innerHTML = `
        <div id="auth-alert"></div>
        <form id="login-form" onsubmit="Auth.login(event)">
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input class="form-input" type="email" id="l-email" placeholder="admin@catalog.dev" value="admin@catalog.dev" required autocomplete="email" />
          </div>
          <div class="form-group">
            <label class="form-label">Password</label>
            <div class="input-password-wrap">
              <input class="form-input" type="password" id="l-pass" placeholder="••••••••" value="Admin@1234" required autocomplete="current-password" />
              <button type="button" class="pass-toggle" onclick="Auth.togglePass('l-pass', this)" title="Show/hide password">👁</button>
            </div>
          </div>
          <button class="btn btn-primary btn-full" type="submit" id="login-btn" style="margin-top:4px">
            <span class="btn-icon">🚀</span> Sign In
          </button>
          <div class="quick-logins">
            <span class="quick-label">Quick login:</span>
            <button type="button" class="quick-btn" onclick="Auth.fillAdmin()">👑 Admin</button>
            <button type="button" class="quick-btn" onclick="Auth.fillUser()">👤 User</button>
          </div>
        </form>`;
    } else {
      c.innerHTML = `
        <div id="auth-alert"></div>
        <form id="register-form" onsubmit="Auth.register(event)">
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input class="form-input" type="text" id="r-name" placeholder="John Doe" required autocomplete="name" />
          </div>
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input class="form-input" type="email" id="r-email" placeholder="you@example.com" required autocomplete="email" />
          </div>
          <div class="form-group">
            <label class="form-label">Password <span class="form-hint">(min 8 chars)</span></label>
            <div class="input-password-wrap">
              <input class="form-input" type="password" id="r-pass" placeholder="Min 8 characters" required autocomplete="new-password" />
              <button type="button" class="pass-toggle" onclick="Auth.togglePass('r-pass', this)" title="Show/hide password">👁</button>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Role</label>
            <select class="form-select" id="r-role">
              <option value="user">👤 User</option>
              <option value="admin">👑 Admin</option>
            </select>
          </div>
          <button class="btn btn-primary btn-full" type="submit" id="register-btn" style="margin-top:4px">
            <span class="btn-icon">✨</span> Create Account
          </button>
        </form>`;
    }
  },

  fillAdmin() {
    document.getElementById('l-email').value = 'admin@catalog.dev';
    document.getElementById('l-pass').value  = 'Admin@1234';
  },

  fillUser() {
    document.getElementById('l-email').value = 'john@catalog.dev';
    document.getElementById('l-pass').value  = 'John@1234';
  },

  togglePass(inputId, btn) {
    const inp = document.getElementById(inputId);
    if (inp.type === 'password') { inp.type = 'text'; btn.textContent = '🙈'; }
    else                          { inp.type = 'password'; btn.textContent = '👁'; }
  },

  setAlert(msg, type = 'error') {
    const el = document.getElementById('auth-alert');
    if (el) el.innerHTML = `<div class="alert alert-${type}">${msg}</div>`;
  },

  setLoading(btnId, loading, defaultText) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = loading;
    btn.innerHTML = loading
      ? `<span class="spinner-sm"></span> Please wait…`
      : defaultText;
  },

  async login(e) {
    e.preventDefault();
    const email    = document.getElementById('l-email').value.trim();
    const password = document.getElementById('l-pass').value;
    this.setLoading('login-btn', true, `<span class="btn-icon">🚀</span> Sign In`);
    const res = await Api.login({ email, password });
    this.setLoading('login-btn', false, `<span class="btn-icon">🚀</span> Sign In`);
    if (!res.ok) {
      const msg = res.data?.message || res.data?.errors?.[0]?.message || 'Login failed. Check credentials.';
      return this.setAlert(msg);
    }
    const { user, token } = res.data.data;
    Api.setToken(token);
    Api.setUser(user);
    App.showApp();
  },

  async register(e) {
    e.preventDefault();
    const name     = document.getElementById('r-name').value.trim();
    const email    = document.getElementById('r-email').value.trim();
    const password = document.getElementById('r-pass').value;
    const role     = document.getElementById('r-role').value;
    this.setLoading('register-btn', true, `<span class="btn-icon">✨</span> Create Account`);
    const res = await Api.register({ name, email, password, role });
    this.setLoading('register-btn', false, `<span class="btn-icon">✨</span> Create Account`);
    if (!res.ok) {
      const msg = res.data?.errors ? res.data.errors.map(e => e.message).join(', ') : res.data?.message || 'Registration failed.';
      return this.setAlert(msg);
    }
    const { user, token } = res.data.data;
    Api.setToken(token);
    Api.setUser(user);
    App.showApp();
  },
};
