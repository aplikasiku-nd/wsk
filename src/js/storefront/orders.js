/* orders.js (view) — riwayat pesanan, pelacakan, halaman sukses */
App.views.orders = (function(){
  const U = App.util;
  const ST = App.cfg.ORDER_STATUS;
  function myOrders(){
    const me = App.auth.user();
    const s = App.db.state;
    if (!me) return [];
    const cust = s.customers.filter(c => c.userId === me.id).map(c => c.id);
    return s.orders.filter(o => cust.includes(o.customerId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  function render(r){
    const me = App.auth.user();
    if (!me) return App.views.login.render({ segs: [], params: {} });
    const list = myOrders();
    return `
    <div class="wrap">
      <h1 style="font-size:22px;margin:14px 0 4px">Pesanan Saya</h1>
      <p class="muted small mb16">Riwayat &amp; pelacakan pesanan kamu.</p>
      ${list.length ? list.map(o => `
        <div class="ord-item">
          <div class="oi-top">
            <span class="oi-no">${o.orderNo}</span>
            ${statusBadge(o.status, o.deliveryMethod)}
          </div>
          <div class="oi-items">${o.items.map(i => `${i.emoji} ${U.esc(i.name)} ×${i.qty}`).join(' • ')}</div>
          <div class="oi-bot">
            <span class="small muted">${U.dt(o.createdAt)} • ${o.paymentMethod === 'cod' ? 'COD' : 'Transfer'} • ${o.deliveryMethod === 'pickup' ? 'Ambil di toko' : 'Diantar'}</span>
            <span><b>${U.rp(o.total)}</b> <a class="btn btn-outline btn-sm" style="margin-left:8px" href="#/pesanan/${o.orderNo}">Lacak →</a></span>
          </div>
        </div>`).join('') : `
        <div class="empty"><div class="e-ico">📦</div><h3>Belum ada pesanan</h3>
        <p class="muted small mb8">Pesanan pertamamu akan tampil di sini.</p>
        <a class="btn btn-primary" href="#/katalog">Mulai Belanja</a></div>`}
    </div>`;
  }
  function statusBadge(st, deliveryMethod){
    const v = App.cfg.statusView(deliveryMethod, st);
    const cls = { wait: 'b-amber', paid: 'b-green', run: 'b-brand', done: 'b-green', bad: 'b-red' }[v.kind] || 'b-gray';
    return `<span class="badge ${cls}">${v.ico} ${v.label}</span>`;
  }
  function trackPage(o){
    const st = App.db.state.settings;
    const tl = App.orders.timeline(o);
    const cur = App.cfg.statusView(o.deliveryMethod, o.status);
    return `
    <div class="wrap" style="max-width:860px">
      <div class="breadcrumb"><a href="#/pesanan">Pesanan</a><span class="sep">›</span><span>${o.orderNo}</span></div>
      <div class="status-hero ${cur.kind === 'bad' ? 'bad' : cur.kind === 'wait' ? 'warn' : ''}" style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center">
          <div>
            <div style="font-size:12px;opacity:.85">${o.orderNo} • ${U.dt(o.createdAt)}</div>
            <div style="font-size:22px;font-weight:800">${cur.ico} ${cur.label}</div>
            <div style="font-size:13px;opacity:.9;margin-top:2px">${o.deliveryMethod === 'pickup' ? '🏬 Ambil di toko' : '🛵 Slot ' + U.esc(o.deliverySlot || '')} • ${o.paymentMethod === 'cod' ? '💵 COD' : '🏦 Transfer'} ${o.paymentStatus === 'diterima' ? '✓ dibayar' : ''}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:12px;opacity:.85">Total${o.adjusted ? ' <span class="badge b-amber" style="font-size:10px">diperbarui ⚖</span>' : ''}</div>
            <div style="font-size:22px;font-weight:800">${U.rp(o.total)}</div>
            ${o.adjusted ? '<div style="font-size:11px;opacity:.85">setelah penyesuaian pengemasan</div>' : ''}
          </div>
        </div>
        ${o.status === 'dikirim' ? `<button class="btn btn-accent mt8" onclick="App.storefront.receiveOrder('${o.orderNo}')">${o.deliveryMethod === 'pickup' ? '🤝 Pesanan sudah saya ambil' : '🤝 Pesanan sudah saya terima'}</button>` : ''}
      </div>
      <div class="cart-layout">
        <div class="panel">
          <h3 style="font-size:15px;margin-bottom:14px">Pelacakan Pesanan</h3>
          <div class="track">
            ${tl.map(t => `<div class="tl-item ${t.cur ? 'cur' : t.done ? 'done' : 'pend'}">
              <span class="dot"></span>
              <div class="tl-t">${t.ico} ${t.label}</div>
              ${t.at ? `<div class="tl-d">${t.at}</div>` : '<div class="tl-d">—</div>'}
            </div>`).join('')}
          </div>
          ${['menunggu_pembayaran'].includes(o.status) && ['transfer', 'qris'].includes(o.paymentMethod) ? `
          <div class="panel mt16" style="background:var(--warn-soft);padding:14px">
            <b style="font-size:14px">${o.paymentMethod === 'qris' ? '📱 Bayar via QRIS' : '🏦 Selesaikan transfer'}</b>
            <div class="small mt8">Total: <b>${U.rp(o.total)}</b> — ${o.paymentMethod === 'qris' ? 'pindai kode QRIS dengan aplikasi e-wallet/bank mana pun.' : 'transfer ke salah satu rekening berikut:'}</div>
            ${o.paymentMethod === 'transfer' ? st.bankAccounts.map(b => `<div class="small mt8">🏦 ${U.esc(b.bank)} <b>${U.esc(b.no)}</b> a.n. ${U.esc(b.name)}</div>`).join('') : `<button class="btn btn-primary btn-sm mt8" onclick="App.storefront.showQris('${o.orderNo}')">📱 Lihat Kode QRIS</button>`}
            ${o.paymentStatus === 'menunggu' ? `
            <div style="border-top:1px dashed var(--line);margin-top:12px;padding-top:10px">
              <div class="small"><b>Sudah bayar?</b> Konfirmasi agar admin segera memverifikasi:</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
                <button class="btn btn-outline btn-sm" onclick="App.storefront.confirmPay('${o.orderNo}')">✅ Saya Sudah Bayar</button>
                <a class="btn btn-ghost btn-sm" href="${App.storefront.waProofLink(o.orderNo)}" target="_blank" rel="noopener">${U.waIcon()} Kirim Bukti via WA</a>
              </div>
              <div class="tiny muted mt8" style="margin-top:6px">Bisa keduanya: tandai di aplikasi <i>dan</i> kirim screenshot bukti lewat WhatsApp ke toko.</div>
            </div>` : o.paymentStatus === 'menunggu_verifikasi' ? `
            <div class="badge b-amber mt8" style="margin-top:10px">⏳ Pembayaran menunggu verifikasi admin</div>` : ''}
          </div>` : ''}
        </div>
        <div>
          <div class="panel mb8" style="margin-bottom:12px">
            <h3 style="font-size:14px;margin-bottom:10px">Rincian Item</h3>
            ${o.items.map((i, idx) => i.subState === 'pending' && i.sub ? `
            <div style="background:var(--warn-soft);border:1px dashed var(--warn);padding:12px;border-radius:12px;margin-bottom:10px">
              <b class="small">🔁 Penggantian perlu keputusanmu</b>
              <div class="small" style="margin-top:6px">${i.emoji} <b>${U.esc(i.name)} ×${i.qty}</b> tidak bisa disediakan toko — diganti <b>${i.sub.emoji} ${U.esc(i.sub.name)} ×${i.sub.qty}</b> (${U.rp(i.sub.price * i.sub.qty)}${i.sub.price * i.sub.qty !== App.orders.effSubtotal(i) ? ', ' + (i.sub.price * i.sub.qty > App.orders.effSubtotal(i) ? '+' + U.rp(i.sub.price * i.sub.qty - App.orders.effSubtotal(i)) : 'hemat ' + U.rp(App.orders.effSubtotal(i) - i.sub.price * i.sub.qty)) : ''}).</div>
              ${i.sub.note ? `<div class="tiny muted" style="margin-top:2px">💬 “${U.esc(i.sub.note)}”</div>` : ''}
              ${App.orders.canDecide(o) ? `
              <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
                <button class="btn btn-primary btn-sm" onclick="App.storefront.subApprove('${o.orderNo}',${idx})">✅ Setuju Ganti</button>
                <button class="btn btn-ghost btn-sm" onclick="App.storefront.subReject('${o.orderNo}',${idx})">✖ Tolak — refund item</button>
              </div>
              <div class="tiny muted" style="margin-top:6px">Menolak = item lama di-refund (tidak diganti apa pun). Total diperbarui otomatis.</div>`
              : '<div class="tiny muted" style="margin-top:6px">Pesanan sudah berjalan — hubungi toko via WhatsApp bila ada kendala.</div>'}
            </div>` : '').join('')}
            ${o.items.map(i => {
              const eff = App.orders.effSubtotal(i);
              const weighed = i.adjusted && i.actualQty != null;
              return `<div class="sum-row" ${i.cancelled ? 'style="opacity:.6"' : ''}>
                <span><span ${i.cancelled ? 'style="text-decoration:line-through"' : ''}>${i.emoji} ${U.esc(i.name)} ×${i.qty} ${U.esc(i.unit)}</span>
                  ${i.pwyw ? ' <span class="badge b-accent">💝 seikhlasnya</span>' : ''}
                  ${weighed ? ` <span class="tiny" style="color:var(--warn)">⚖ aktual ${i.actualQty} ${U.esc(i.unit)}</span>` : ''}
                  ${i.substituted ? ` <span class="badge b-gray" title="${U.esc((i.subOriginal || {}).name || '')}">🔁 pengganti</span>` : ''}
                  ${i.cancelled ? ` <span class="badge b-red">refund</span>` : ''}</span>
                <b>${i.cancelled ? '—' : eff !== i.subtotal ? `<s class="tiny muted">${U.rp(i.subtotal)}</s> ${U.rp(eff)}` : U.rp(eff)}</b>
              </div>
              ${i.cancelled && i.cancelReason ? `<div class="tiny muted" style="margin:-4px 0 6px">↳ ${U.esc(i.cancelReason)}</div>` : ''}`;
            }).join('')}
            ${o.discountTotal ? `<div class="sum-row disc"><span>Diskon ${U.esc(o.couponCode || '')}</span><b>−${U.rp(o.discountTotal)}</b></div>` : ''}
            <div class="sum-row"><span>Ongkir</span><span>${o.deliveryFee === 0 ? 'Gratis' : U.rp(o.deliveryFee)}</span></div>
            <div class="sum-row tot"><span>Total</span><span>${U.rp(o.total)}</span></div>
            ${o.adjusted ? '<div class="tiny" style="color:var(--warn);margin-top:6px">⚖ Total diperbarui setelah penyesuaian pengemasan (berat aktual sesuai timbangan / penggantian / pembatalan item). Ongkir &amp; poin tidak berubah.</div>' : ''}
          </div>
          <div class="panel">
            <h3 style="font-size:14px;margin-bottom:8px">Dikirim ke</h3>
            <div class="small"><b>${U.esc(o.customerName)}</b> • ${U.esc(o.phone)}</div>
            <div class="small muted mt8">${o.deliveryMethod === 'pickup' ? 'Ambil di toko — ' + U.esc(st.address) : U.esc(o.address)}</div>
            ${o.note ? `<div class="small muted mt8">📝 "${U.esc(o.note)}"</div>` : ''}
            <a class="btn btn-outline btn-sm btn-block mt16" href="${U.waLink(st.whatsapp, 'Halo, saya ingin konfirmasi pesanan ' + o.orderNo)}" target="_blank" rel="noopener">${U.waIcon()} Hubungi via WhatsApp</a>
          </div>
        </div>
      </div>
    </div>`;
  }
  return { render, myOrders, statusBadge, trackPage };
})();

/* halaman pelacakan per nomor pesanan */
App.views.orderTrack = (function(){
  const U = App.util;
  function render(r){
    const o = App.orders.byNo(r.segs[1]);
    if (!o) return App.views.notFound.render();
    return App.views.orders.trackPage(o);
  }
  return { render };
})();

/* halaman sukses setelah checkout */
App.views.success = (function(){
  const U = App.util;
  function render(r){
    const o = App.orders.byNo(r.segs[1]);
    if (!o) return App.views.notFound.render();
    const st = App.db.state.settings;
    return `
    <div class="wrap" style="max-width:640px">
      <div class="panel" style="padding:28px;margin-top:24px">
        <div class="success-ico">🎉</div>
        <h1 class="center" style="font-size:22px;margin-top:12px">Pesanan Berhasil Dibuat!</h1>
        <p class="center muted" style="margin-top:6px">Nomor pesanan kamu:</p>
        <p class="center" style="font-size:20px;font-weight:800">${o.orderNo}</p>
        <div class="center mt8">
          ${o.paymentMethod === 'qris'
            ? `<span class="badge b-amber">📱 QRIS — scan kode di halaman pelacakan (${U.rp(o.total)})</span>`
            : o.paymentMethod === 'transfer'
            ? `<span class="badge b-amber">⏳ Menunggu pembayaran — transfer ${U.rp(o.total)}</span>`
            : `<span class="badge b-brand">💵 COD — siapkan ${U.rp(o.total)} saat barang tiba</span>`}
        </div>
        ${App.db.state.settings.features.loyalty ? `<p class="center small mt16">💚 Kamu mendapat <b>${o.pointsEarned} poin</b> dari pesanan ini.</p>` : ''}
        <div class="frow mt16">
          <a class="btn btn-primary" href="#/pesanan/${o.orderNo}">Lacak Pesanan</a>
          <a class="btn btn-outline" href="${U.waLink(st.whatsapp, 'Halo, saya baru membuat pesanan ' + o.orderNo + '. Mohon diproses ya 🙏')}" target="_blank" rel="noopener">${U.waIcon()} Konfirmasi WA</a>
        </div>
        <a class="btn btn-ghost btn-block mt8" href="#/">← Kembali ke Beranda</a>
      </div>
    </div>`;
  }
  return { render };
})();
