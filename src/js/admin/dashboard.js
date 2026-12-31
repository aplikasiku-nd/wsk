/* dashboard.js — KPI Owner/Admin (dihitung dari data transaksi aktual) */
App.views.adminDashboard = (function(){
  const U = App.util;
  function metrics(){
    const s = App.db.state;
    const valid = s.orders.filter(o => o.status !== 'dibatalkan');
    const todayKey = U.dkey(new Date());
    const today = valid.filter(o => U.dkey(o.createdAt) === todayKey);
    const paid = valid; /* GMV: semua pesanan valid */
    const revenue = paid.reduce((t, o) => t + o.total, 0);
    const cogs = paid.reduce((t, o) => t + o.items.reduce((x, i) => x + i.cost * i.qty, 0), 0);
    const gross = revenue - cogs;
    const aov = paid.length ? Math.round(revenue / paid.length) : 0;
    const cust = s.customers.length;
    const repeat = s.customers.filter(c => c.orders >= 2).length;
    return { today, revenue, gross, margin: revenue ? gross / revenue * 100 : 0, aov, cust, repeat,
      orders: paid.length, lowStock: s.products.filter(p => p.active && p.stock <= p.minStock),
      nearExp: s.products.filter(p => p.active && p.expiryDate && new Date(p.expiryDate) < new Date(Date.now() + 3 * 864e5)) };
  }
  function svgBar(data){
    if (!data.length) return '';
    const W = 620, H = 170, pad = 34;
    const max = Math.max(...data.map(d => d.v), 1);
    const bw = (W - pad * 2) / data.length * 0.62;
    const gap = (W - pad * 2) / data.length;
    const bars = data.map((d, i) => {
      const h = Math.max(4, (d.v / max) * (H - pad - 34));
      const x = pad + i * gap + (gap - bw) / 2;
      return `<g><rect x="${x.toFixed(1)}" y="${(H - 26 - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="7" fill="var(--brand)" opacity="${i === data.length - 1 ? 1 : .75}"></rect>
      <text x="${(x + bw / 2).toFixed(1)}" y="${(H - 26 - h - 7).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text)">${d.lbl ? 'Rp' + (d.v / 1000).toFixed(0) + 'k' : d.v}</text>
      <text x="${(x + bw / 2).toFixed(1)}" y="${H - 9}" text-anchor="middle" font-size="10" fill="var(--muted)">${d.t}</text></g>`;
    }).join('');
    return `<svg class="svg-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik penjualan 7 hari">${bars}</svg>`;
  }
  function renderInner(){
    const me = App.auth.user();
    if (me && me.role === 'vendor') return vendorDashboard(me);
    const m = metrics();
    const s = App.db.state;
    /* v0.9.7: status toko online (cloud storefront) + peringatan keamanan */
    const linked = App.sync.linked();
    const cloudBaked = !!(App.cfg.CLOUD && App.cfg.CLOUD.url && App.cfg.CLOUD.anonKey && App.cfg.CLOUD.code);
    const demoWarn = (window.App && App._demoPwRisk) ? `
      <div class="panel mb16" style="background:var(--danger-soft,#FDECEC);border:1px solid var(--danger,#C62828);border-radius:12px;padding:12px 14px;margin-bottom:16px">
        <b class="small" style="color:var(--danger,#C62828)">⚠️ Kata sandi akun demo masih default!</b>
        <div class="tiny muted" style="margin-top:4px">Toko ini sudah publik online — siapa pun bisa masuk sebagai Owner memakai sandi demo <code>sayur123</code>. Segera ganti sandi semua akun staf di menu <a href="#/admin/pengelola"><b>Pengelola</b></a> / hapus akun demo yang tidak dipakai.</div>
      </div>` : '';
    const cloudNote = cloudBaked
      ? `<div class="panel" style="background:var(--brand-softer);padding:10px 14px;border-radius:12px;margin-bottom:16px"><span class="small">☁️ <b>Toko online aktif</b> — semua pengunjung (termasuk mode samar) otomatis melihat data toko ini${linked ? '' : ' <b>(perangkat ini belum tersambung — buka Pengaturan → Sinkronisasi)</b>'}. Pesanan pelanggan masuk otomatis ke halaman <a href="#/admin/pesanan"><b>Pesanan</b></a>.</span></div>` : '';
    const days = [];
    for (let i = 6; i >= 0; i--){
      const k = U.dkey(new Date(Date.now() - i * 864e5));
      const v = s.orders.filter(o => o.status !== 'dibatalkan' && U.dkey(o.createdAt) === k).reduce((t, o) => t + o.total, 0);
      days.push({ t: U.dayLabel(k), v, lbl: true });
    }
    const recent = [...s.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
    const top = [...s.products].sort((a, b) => (b.sold || 0) - (a.sold || 0)).slice(0, 5);
    return `
    ${demoWarn}${cloudNote}
    <div class="kpi-grid">
      <div class="kpi"><span class="k-ico cgrad-1">💰</span><span class="k-label">Penjualan hari ini</span><span class="k-value">${U.rp(m.today.reduce((t, o) => t + o.total, 0))}</span><span class="k-sub">${m.today.length} pesanan</span></div>
      <div class="kpi"><span class="k-ico cgrad-6">📦</span><span class="k-label">Total pesanan valid</span><span class="k-value">${m.orders}</span><span class="k-sub">${s.orders.filter(o => o.status === 'dibatalkan').length} dibatalkan</span></div>
      <div class="kpi"><span class="k-ico cgrad-2">🧮</span><span class="k-label">GMV / AOV</span><span class="k-value">${U.rp(m.revenue)}</span><span class="k-sub">AOV ${U.rp(m.aov)}</span></div>
      <div class="kpi"><span class="k-ico cgrad-4">📈</span><span class="k-label">Laba kotor (est.)</span><span class="k-value">${U.rp(m.gross)}</span><span class="k-sub">margin ${m.margin.toFixed(1)}%</span></div>
    </div>
    <div class="dash-grid">
      <div class="card chart-panel">
        <div class="chart-head"><h3>Penjualan 7 Hari Terakhir</h3><span>Rupiah • data aktual</span></div>
        ${svgBar(days)}
      </div>
      <div class="card chart-panel">
        <div class="chart-head"><h3>Ringkasan</h3></div>
        <div class="stat-line"><span>Pelanggan terdaftar</span><b>${m.cust}</b></div>
        <div class="stat-line"><span>Pelanggan repeat order</span><b>${m.repeat} (${m.cust ? Math.round(m.repeat / m.cust * 100) : 0}%)</b></div>
        <div class="stat-line"><span>Produk aktif</span><b>${s.products.filter(p => p.active).length} / ${s.products.length}</b></div>
        <div class="stat-line"><span>Stok menipis</span><b style="color:${m.lowStock.length ? 'var(--warn)' : 'var(--ok)'}">${m.lowStock.length} produk</b></div>
        <div class="stat-line"><span>Nilai persediaan (modal)</span><b>${U.rp(s.products.reduce((t, p) => t + p.costPrice * p.stock, 0))}</b></div>
      </div>
    </div>
    <div class="dash-grid">
      <div class="card chart-panel">
        <div class="chart-head"><h3>Pesanan Terbaru</h3><a class="link-all small" href="#/admin/pesanan">Semua →</a></div>
        <div class="recent-list">
        ${recent.map(o => `<div class="ord-row">
          <span class="badge ${o.status === 'dibatalkan' ? 'b-red' : o.status === 'selesai' ? 'b-green' : 'b-brand'}">${App.cfg.statusView(o.deliveryMethod, o.status).ico} ${App.cfg.statusView(o.deliveryMethod, o.status).label}</span>
          <b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${o.orderNo} — ${U.esc(o.customerName)}</b>
          <span class="muted small" style="flex:none">${U.dtShort(o.createdAt)}</span>
          <b class="num" style="flex:none">${U.rp(o.total)}</b></div>`).join('') || '<p class="muted small">Belum ada pesanan.</p>'}
        </div>
      </div>
      <div class="card chart-panel">
        <div class="chart-head"><h3>Perlu Perhatian</h3></div>
        <h4 class="small muted" style="margin-bottom:6px">⚠️ Stok menipis</h4>
        ${m.lowStock.slice(0, 5).map(p => `<div class="low-item"><span class="li-art cgrad-${parseInt(p.categoryId.slice(1), 10) || 0}">${p.imageUrl ? `<img src="${p.imageUrl}" alt="">` : p.emoji}</span>
          <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${U.esc(p.name)}</span>
          <b class="badge ${p.stock <= 0 ? 'b-red' : 'b-amber'}">${p.stock} ${U.esc(p.unit)}</b></div>`).join('') || '<p class="muted small">Semua stok aman ✅</p>'}
        ${m.nearExp.length ? `<h4 class="small muted" style="margin:12px 0 6px">⏰ Dekat kedaluwarsa</h4>
        ${m.nearExp.slice(0, 3).map(p => `<div class="low-item"><span class="li-art cgrad-5">${p.imageUrl ? `<img src="${p.imageUrl}" alt="">` : p.emoji}</span>
          <span style="flex:1">${U.esc(p.name)}</span><b class="badge b-amber">${U.dtShort(p.expiryDate)}</b></div>`).join('')}` : ''}
        <h4 class="small muted" style="margin:12px 0 6px">🔥 Terlaris</h4>
        ${top.map(p => `<div class="low-item"><span class="li-art cgrad-2">${p.imageUrl ? `<img src="${p.imageUrl}" alt="">` : p.emoji}</span>
          <span style="flex:1">${U.esc(p.name)}</span><b class="badge b-green">${p.sold || 0} terjual</b></div>`).join('')}
      </div>
    </div>`;
  }
  /* FIX v0.3.1: dashboard WAJIB dibungkus shell admin (sidebar + topbar),
     sama seperti halaman admin lain — sebelumnya hanya kartu KPI tanpa menu,
     sehingga Owner tidak melihat navigasi manajemen setelah login. */
  return {
    render(r){ return App.admin.layout.shell(renderInner(r), 'Dashboard'); }
  };

  /* ---------- Portal Vendor (role vendor) ---------- */
  function vendorDashboard(me){
    const s = App.db.state;
    const v = s.vendors.find(x => x.id === me.vendorId);
    if (!v) return `<div class="empty"><div class="e-ico">🤝</div><h3>Akun vendor tanpa toko</h3><p class="muted small">Hubungi admin.</p></div>`;
    const prods = s.products.filter(p => p.vendorId === v.id);
    const active = prods.filter(p => p.active);
    let gross = 0, orders = 0;
    for (const o of s.orders){
      if (o.status === 'dibatalkan') continue;
      const mine = o.items.filter(i => i.vendorId === v.id);
      if (!mine.length) continue;
      gross += mine.reduce((t2, i) => t2 + i.subtotal, 0); orders++;
    }
    const settlePaid = s.settlements.filter(x => x.vendorId === v.id && x.status === 'paid');
    const settleDraft = s.settlements.filter(x => x.vendorId === v.id && x.status === 'draft');
    const days = [];
    for (let i = 6; i >= 0; i--){
      const k = App.util.dkey(new Date(Date.now() - i * 864e5));
      let vsum = 0;
      for (const o of s.orders){
        if (o.status === 'dibatalkan' || App.util.dkey(o.createdAt) !== k) continue;
        vsum += o.items.filter(it => it.vendorId === v.id).reduce((t2, it) => t2 + it.subtotal, 0);
      }
      days.push({ t: App.util.dayLabel(k), v: vsum, lbl: true });
    }
    const top = [...prods].sort((a, b) => (b.sold || 0) - (a.sold || 0)).slice(0, 5);
    const lowStock = prods.filter(p => p.active && p.stock <= p.minStock);
    return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
      <div><h1 style="font-size:20px">Portal Mitra — ${U.esc(v.name)}</h1>
      <span class="badge ${App.cfg.VENDOR_STATUS[v.status].badge}">${App.cfg.VENDOR_STATUS[v.status].ico} ${App.cfg.VENDOR_STATUS[v.status].label}</span>
      <span class="tiny muted" style="margin-left:8px">komisi marketplace ${v.commissionRate}%</span></div>
      <a class="btn btn-outline btn-sm" href="#/admin/produk">${U.icon('plus')} Kelola Produk Saya</a>
    </div>
    <div class="kpi-grid">
      <div class="kpi"><span class="k-ico cgrad-2">💰</span><span class="k-label">Penjualan kamu (valid)</span><span class="k-value">${U.rp(gross)}</span><span class="k-sub">${orders} pesanan</span></div>
      <div class="kpi"><span class="k-ico cgrad-1">🥬</span><span class="k-label">Produk</span><span class="k-value">${active.length}</span><span class="k-sub">${prods.length} total • ${lowStock.length} menipis</span></div>
      <div class="kpi"><span class="k-ico cgrad-6">💸</span><span class="k-label">Payout diterima</span><span class="k-value">${U.rp(settlePaid.reduce((t2, x) => t2 + x.net, 0))}</span><span class="k-sub">${settlePaid.length} settlement</span></div>
      <div class="kpi"><span class="k-ico cgrad-4">📝</span><span class="k-label">Settlement menunggu</span><span class="k-value">${settleDraft.length}</span><span class="k-sub">${U.rp(settleDraft.reduce((t2, x) => t2 + x.net, 0))} draft</span></div>
    </div>
    <div class="dash-grid">
      <div class="card chart-panel">
        <div class="chart-head"><h3>Penjualanmu 7 Hari</h3><span>data aktual</span></div>
        ${svgBar(days)}
      </div>
      <div class="card chart-panel">
        <div class="chart-head"><h3>Perlu Perhatian</h3></div>
        ${lowStock.length ? `<h4 class="small muted" style="margin-bottom:6px">⚠️ Stok menipis</h4>
        ${lowStock.slice(0, 5).map(p => `<div class="low-item"><span class="li-art cgrad-${parseInt(p.categoryId.slice(1), 10) || 0}">${p.imageUrl ? `<img src="${p.imageUrl}" alt="">` : p.emoji}</span>
          <span style="flex:1">${U.esc(p.name)}</span><b class="badge b-amber">${p.stock} ${U.esc(p.unit)}</b></div>`).join('')}` : '<p class="small muted">Stok aman ✅</p>'}
        <h4 class="small muted" style="margin:12px 0 6px">🔥 Produk terlaris kamu</h4>
        ${top.map(p => `<div class="low-item"><span class="li-art cgrad-2">${p.imageUrl ? `<img src="${p.imageUrl}" alt="">` : p.emoji}</span>
          <span style="flex:1">${U.esc(p.name)}</span><b class="badge b-green">${p.sold || 0}</b></div>`).join('') || '<p class="muted small">Belum ada.</p>'}
      </div>
    </div>`;
  }
})();
