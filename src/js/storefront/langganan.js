/* langganan.js — halaman Langganan pelanggan: daftar paket, berlangganan,
   kelola (jeda/lanjut/batal), buat pesanan dari paket, tukar poin loyalti. */
App.views.langganan = (function(){
  const U = App.util;

  function render(){
    const s = App.db.state;
    const me = App.auth.user();
    const pks = (s.packages || []).filter(pk => pk.active);
    const my = me ? App.subs.mine() : [];
    return `
    <div class="wrap" style="max-width:900px">
      <h1 style="font-size:22px;margin:14px 0 4px">Langganan Belanja 📅</h1>
      <p class="muted small mb8">Paket belanja rutin — hemat, tanpa perlu susun keranjang tiap kali. Jeda, lanjut, atau batalkan kapan saja.</p>

      ${!me ? `<div class="demo-cred mb8"><b>Butuh akun</b> — langganan terhubung ke profil &amp; alamatmu. <a href="#/masuk?next=%2Flangganan"><b>Masuk / daftar dulu</b></a>.</div>` : ''}

      ${my.length ? `
      <section class="section">
        <div class="sec-head"><h2>Langganan Saya (${my.length})</h2></div>
        ${my.map(sub => {
          const pk = s.packages.find(p => p.id === sub.packageId);
          if (!pk) return '';
          const st = { aktif: ['b-green', '🟢 Aktif'], jeda: ['b-amber', '⏸ Dijeda'], batal: ['b-gray', '✖ Dibatalkan'] }[sub.status];
          return `<div class="panel mb8" style="margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">
              <div><b>${pk.emoji} ${U.esc(pk.name)}</b> <span class="badge ${st[0]}" style="margin-left:6px">${st[1]}</span><br>
                <span class="tiny muted">${U.rp(pk.price)} / ${pk.frequency} • ${sub.ordersCreated} pesanan dibuat • jadwal berikutnya: ${U.dtDate(sub.nextDeliveryAt)}</span>
                ${sub.note ? `<span class="tiny muted"> • catatan: "${U.esc(sub.note)}"</span>` : ''}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${sub.status !== 'batal' ? `<button class="btn btn-primary btn-sm" onclick="App.storefront.subsOrder('${sub.id}')">🛒 Pesan Sekarang</button>` : ''}
                ${sub.status === 'aktif' ? `<button class="btn btn-ghost btn-sm" onclick="App.storefront.subsPause('${sub.id}')">⏸ Jeda</button>` : ''}
                ${sub.status === 'jeda' ? `<button class="btn btn-outline btn-sm" onclick="App.storefront.subsResume('${sub.id}')">▶ Lanjut</button>` : ''}
                ${sub.status !== 'batal' ? `<button class="btn btn-soft-danger btn-sm" onclick="App.storefront.subsCancel('${sub.id}')">✖ Batalkan</button>` : ''}
              </div>
            </div>
          </div>`;
        }).join('')}
      </section>` : (me ? '' : '')}

      <section class="section">
        <div class="sec-head"><h2>Paket Tersedia</h2></div>
        <div class="pgrid">
          ${pks.map(pk => {
            const items = (pk.items || []).map(it => { const pr = s.products.find(x => x.id === it.productId); return pr ? `${pr.emoji} ${U.esc(pr.name)} ×${it.qty}` : ''; }).filter(Boolean);
            const sudah = my.some(x => x.packageId === pk.id && x.status === 'aktif');
            return `<article class="pcard">
              <div class="p-art cgrad-8" style="font-size:44px;display:flex;align-items:center;justify-content:center">${pk.emoji}</div>
              <div class="p-body">
                <div class="p-name" style="min-height:auto">${U.esc(pk.name)}</div>
                <div class="p-price">${U.rp(pk.price)}<span class="p-unit"> / ${pk.frequency}</span></div>
                <div class="tiny muted mb8" style="margin:6px 0">${U.esc(pk.description)}</div>
                <div class="p-unit">${items.join(' • ')}</div>
                <div class="p-add">
                  ${me ? (sudah ? `<span class="badge b-green">✓ sudah aktif</span>`
                    : `<button class="btn btn-primary" onclick="App.storefront.subsJoin('${pk.id}')">📅 Berlangganan</button>`)
                    : `<a class="btn btn-primary" href="#/masuk?next=%2Flangganan">Masuk dulu</a>`}
                </div>
              </div>
            </article>`;
          }).join('')}
        </div>
      </section>

      ${(me && s.settings.features.loyalty) ? redeemSection(me) : ''}
    </div>`;
  }

  function redeemSection(me){
    const s = App.db.state;
    const cust = s.customers.find(c => c.userId === me.id);
    const poin = cust ? cust.points : 0;
    return `
    <section class="section">
      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div><h3 style="font-size:16px">💚 Poin Loyalti</h3>
          <p class="tiny muted">1 poin per Rp10.000 belanja — tukar menjadi kupon potongan tetap.</p></div>
          <div style="text-align:right"><span class="k-value" style="font-size:24px">${poin}</span><div class="tiny muted">poin kamu</div></div>
        </div>
        <div class="reorder-grid mt8" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-top:12px">
          ${App.cfg.LOYALTY_REDEEM.map((o, i) => `
            <div class="sp-stat" style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px">
              <div><b class="small">${o.points} poin</b><br><span class="tiny muted">${o.label}</span></div>
              <button class="btn ${poin >= o.points ? 'btn-primary' : 'btn-ghost'} btn-sm" ${poin >= o.points ? '' : 'disabled'} onclick="App.storefront.redeem(${i})">Tukar</button>
            </div>`).join('')}
        </div>
      </div>
    </section>`;
  }
  return { render };
})();

/* aksi langganan & tukar poin (helpers storefront) */
App.storefront.subsJoin = async function(packageId){
  const res = App.subs.subscribe(packageId, '');
  if (res.ok){ App.ui.toast('Berlangganan aktif 📅 — jadwal berikutnya dihitung otomatis.'); }
  else App.ui.toast(res.msg, 'err');
  App.router.render();
};
App.storefront.subsPause = async function(id){
  const ok = await App.ui.confirm({ title: 'Jeda langganan?', message: 'Pengiriman rutin dihentikan sementara; kamu bisa lanjut kapan saja.', okLabel: 'Ya, jeda' });
  if (!ok) return;
  const r = App.subs.setStatus(id, 'jeda');
  App.ui.toast(r.ok ? 'Langganan dijeda ⏸' : r.msg, r.ok ? 'warn' : 'err');
  App.router.render();
};
App.storefront.subsResume = function(id){
  const r = App.subs.setStatus(id, 'aktif');
  App.ui.toast(r.ok ? 'Langganan dilanjutkan ▶' : r.msg, r.ok ? 'ok' : 'err');
  App.router.render();
};
App.storefront.subsCancel = async function(id){
  const ok = await App.ui.confirm({ title: 'Batalkan langganan?', danger: true, message: 'Langganan dihentikan dan tidak dihitung ulang. Kamu bisa berlangganan lagi kapan saja.', okLabel: 'Ya, batalkan' });
  if (!ok) return;
  const r = App.subs.setStatus(id, 'batal');
  App.ui.toast(r.ok ? 'Langganan dibatalkan.' : r.msg, r.ok ? 'warn' : 'err');
  App.router.render();
};
App.storefront.subsOrder = async function(subId){
  const sub = App.db.state.subscriptions.find(x => x.id === subId);
  const pk = App.db.state.packages.find(p => p.id === sub.packageId);
  const s = App.db.state;
  const ok = await App.ui.confirm({ title: 'Pesan paket sekarang?',
    message: `Pesan <b>${U2(pk.name)}</b> sekarang (${U2s(pk.price)})? Jadwal berikutnya dihitung ulang setelah pesanan.`,
    okLabel: 'Ya, pesan' });
  if (!ok) return;
  const res = App.subs.orderNow(subId, 'kirim', s.settings.delivery.slots[1] || '-', 'cod');
  if (res.ok){ App.ui.toast('Pesanan paket dibuat: ' + res.orderNo); App.router.go('/sukses/' + res.orderNo); }
  else App.ui.toast(res.msg, 'err');
};
App.storefront.subsPage = function(packageId){
  App.router.go('/langganan');
  setTimeout(() => { const btn = document.querySelector(`button[onclick*="${packageId}"]`); }, 50);
};
App.storefront.redeem = function(idx){
  const res = App.subs.redeemPoints(idx);
  if (res.ok){
    App.ui.toast(`Kupon ${res.code} berhasil dibuat 🎟️ — sisa poin ${res.sisaPoin}. Pakai di keranjang!`);
  } else App.ui.toast(res.msg, 'err');
  App.router.render();
};
function U2(s){ return App.util.esc(s); }
function U2s(n){ return App.util.rp(n); }
