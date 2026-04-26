/* ── Analytics View ── */
const Analytics = {
  charts: [],

  destroyCharts() {
    this.charts.forEach(c => { try { c.destroy(); } catch {} });
    this.charts = [];
  },

  async render(container) {
    this.destroyCharts();
    container.innerHTML = `
      <div class="view-enter">
        <!-- KPI Cards -->
        <div class="stat-grid" id="analytics-stats">
          ${Array(4).fill(0).map(() => `
            <div class="stat-card">
              <div class="skeleton" style="height:12px;width:60%;margin-bottom:10px;border-radius:4px"></div>
              <div class="skeleton" style="height:30px;width:40%;border-radius:4px"></div>
            </div>`).join('')}
        </div>

        <!-- Charts row -->
        <div class="charts-grid">
          <div class="chart-card">
            <div class="chart-title">🍩 Products by Category</div>
            <div class="chart-wrap"><canvas id="chart-cat"></canvas></div>
          </div>
          <div class="chart-card">
            <div class="chart-title">💰 Avg Price by Category</div>
            <div class="chart-wrap"><canvas id="chart-price"></canvas></div>
          </div>
        </div>

        <!-- Price distribution -->
        <div class="chart-card" style="margin-bottom:20px">
          <div class="chart-title">📊 Price Distribution</div>
          <div class="chart-wrap"><canvas id="chart-buckets"></canvas></div>
        </div>

        <!-- Stock levels chart -->
        <div class="chart-card" style="margin-bottom:20px">
          <div class="chart-title">📦 Total Stock by Category</div>
          <div class="chart-wrap"><canvas id="chart-stock"></canvas></div>
        </div>

        <!-- Top rated table -->
        <div class="table-wrap">
          <div class="table-header">
            <span class="table-title">🏆 Top Rated Products</span>
            <span class="badge badge-cat" style="font-size:11px">By rating average</span>
          </div>
          <div id="top-rated-body">
            <div class="loader"><div class="spinner"></div></div>
          </div>
        </div>
      </div>`;
    this.loadAll();
  },

  async loadAll() {
    const [catRes, bucketsRes, topRes] = await Promise.all([
      Api.getCategoryStats(),
      Api.getPriceBuckets(),
      Api.getTopRated(10),
    ]);
    if (catRes.ok)     this.renderCategoryStats(catRes.data.data.stats);
    if (bucketsRes.ok) this.renderBuckets(bucketsRes.data.data.buckets);
    if (topRes.ok)     this.renderTopRated(topRes.data.data.products);
    if (!catRes.ok && !bucketsRes.ok && !topRes.ok) {
      document.getElementById('analytics-stats').innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;padding:40px">
          <span class="empty-icon">⚠️</span>
          <h3>Could not load analytics</h3>
          <p>Make sure the server is running and MongoDB is connected.</p>
          <button class="btn btn-primary" style="margin-top:14px" onclick="Analytics.render(document.getElementById('view'))">Retry</button>
        </div>`;
    }
  },

  renderCategoryStats(stats) {
    const total    = stats.reduce((s, c) => s + c.productCount, 0);
    const avgPrice = stats.reduce((s, c) => s + c.avgPrice * c.productCount, 0) / (total || 1);
    const totalVal = stats.reduce((s, c) => s + c.avgPrice * c.totalStock, 0);
    const totalStock = stats.reduce((s, c) => s + c.totalStock, 0);
    const topCat   = stats.length ? stats[0].category : '—';

    document.getElementById('analytics-stats').innerHTML = `
      <div class="stat-card">
        <div class="stat-icon">📦</div>
        <div class="stat-label">Total Products</div>
        <div class="stat-value">${total.toLocaleString()}</div>
        <div class="stat-sub">${stats.length} categories</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">💰</div>
        <div class="stat-label">Avg Price</div>
        <div class="stat-value" style="color:var(--accent)">$${avgPrice.toFixed(2)}</div>
        <div class="stat-sub">across all products</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">💎</div>
        <div class="stat-label">Catalog Value</div>
        <div class="stat-value" style="color:var(--green)">$${totalVal.toLocaleString('en-US',{maximumFractionDigits:0})}</div>
        <div class="stat-sub">stock × avg price</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">📊</div>
        <div class="stat-label">Total Stock</div>
        <div class="stat-value">${totalStock.toLocaleString()}</div>
        <div class="stat-sub">Top: ${topCat}</div>
      </div>`;

    const palette  = ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981','#3b82f6','#ef4444','#06b6d4','#84cc16','#f97316'];
    const labels   = stats.map(s => s.category.charAt(0).toUpperCase() + s.category.slice(1));
    const gridColor = 'rgba(255,255,255,0.04)';
    const tickColor = '#64748b';
    const fontCfg   = { family: 'Inter', size: 12 };

    /* Donut */
    const catCtx = document.getElementById('chart-cat');
    if (catCtx) {
      const c = new Chart(catCtx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{
            data: stats.map(s => s.productCount),
            backgroundColor: palette,
            borderColor: '#07091a',
            borderWidth: 3,
            hoverOffset: 8,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { position: 'right', labels: { color: tickColor, font: fontCfg, padding: 14 } },
            tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed} products` } },
          },
          cutout: '62%',
        },
      });
      this.charts.push(c);
    }

    /* Bar: avg price */
    const priceCtx = document.getElementById('chart-price');
    if (priceCtx) {
      const c = new Chart(priceCtx, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Avg Price ($)',
            data: stats.map(s => s.avgPrice),
            backgroundColor: palette.map(p => p + 'bb'),
            borderColor: palette,
            borderWidth: 2, borderRadius: 7,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: tickColor, font: fontCfg }, grid: { color: gridColor } },
            y: { ticks: { color: tickColor, font: fontCfg, callback: v => '$' + v }, grid: { color: gridColor } },
          },
        },
      });
      this.charts.push(c);
    }

    /* Horizontal bar: stock by category */
    const stockCtx = document.getElementById('chart-stock');
    if (stockCtx) {
      const c = new Chart(stockCtx, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Total Stock',
            data: stats.map(s => s.totalStock),
            backgroundColor: palette.map(p => p + '88'),
            borderColor: palette,
            borderWidth: 2, borderRadius: 7,
          }],
        },
        options: {
          indexAxis: 'y',
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: tickColor, font: fontCfg }, grid: { color: gridColor } },
            y: { ticks: { color: tickColor, font: fontCfg }, grid: { color: gridColor } },
          },
        },
      });
      this.charts.push(c);
    }
  },

  renderBuckets(buckets) {
    const ctx = document.getElementById('chart-buckets');
    if (!ctx) return;
    const valid = buckets.filter(b => b.priceRange && b.priceRange !== 'Other');
    const c = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: valid.map(b => b.priceRange),
        datasets: [{
          label: 'Products',
          data: valid.map(b => b.count),
          backgroundColor: 'rgba(99,102,241,0.6)',
          borderColor: '#6366f1',
          borderWidth: 2, borderRadius: 7,
        }, {
          label: 'Avg Price ($)',
          data: valid.map(b => b.avgPrice),
          backgroundColor: 'rgba(16,185,129,0.35)',
          borderColor: '#10b981',
          borderWidth: 2, borderRadius: 7,
          yAxisID: 'y2',
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#64748b', font: { family: 'Inter', size: 12 }, padding: 12 } },
        },
        scales: {
          x:  { ticks: { color: '#64748b', font: { family: 'Inter' } }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y:  { position: 'left',  ticks: { color: '#64748b', font: { family: 'Inter' } }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y2: { position: 'right', ticks: { color: '#10b981', font: { family: 'Inter' }, callback: v => '$' + v }, grid: { display: false } },
        },
      },
    });
    this.charts.push(c);
  },

  renderTopRated(products) {
    const el = document.getElementById('top-rated-body');
    if (!el) return;
    if (!products.length) {
      el.innerHTML = `<div class="empty-state"><span class="empty-icon">📊</span><h3>No rated products yet</h3></div>`;
      return;
    }
    const rankColors = ['#f59e0b','#94a3b8','#cd7c4f'];
    el.innerHTML = `
      <div class="table-scroll">
        <table class="top-rated-table">
          <thead><tr>
            <th>#</th><th>Product</th><th>Category</th><th>Price</th><th>Rating</th><th>Reviews</th><th>Avg/5</th>
          </tr></thead>
          <tbody>${products.map((p, i) => `
            <tr>
              <td>
                <span class="rank-badge" style="background:${rankColors[i]||'var(--glass2)'};color:${i<3?'#000':'var(--t1)'}">
                  ${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                </span>
              </td>
              <td style="font-weight:600;max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.name}</td>
              <td><span class="badge badge-cat">${p.category}</span></td>
              <td style="color:var(--accent);font-weight:700">$${Number(p.price).toFixed(2)}</td>
              <td>
                <span style="color:var(--yellow)">★</span> ${Number(p.rating.average).toFixed(1)}
              </td>
              <td style="color:var(--t2)">${p.rating.count.toLocaleString()}</td>
              <td>
                <div class="rating-bar-wrap">
                  <div class="rating-bar" style="width:${(p.rating.average/5*100).toFixed(0)}%"></div>
                </div>
              </td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  },
};
