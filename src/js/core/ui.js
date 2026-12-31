/* ui.js — modal, toast, confirm, stepper */
App.ui = (function(){
  const U = App.util;
  function toast(msg, type='ok'){
    const root = document.getElementById('toast-root');
    const t = document.createElement('div');
    const ico = type === 'ok' ? '✅' : type === 'err' ? '⚠️' : 'ℹ️';
    t.className = 'toast ' + (type === 'err' ? 'err' : type === 'warn' ? 'warn' : 'ok');
    t.innerHTML = `<span class="tico">${ico}</span><span>${U.esc(msg)}</span>`;
    root.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 350); }, 3200);
  }
  function open(title, bodyHtml, footHtml='', wide=false){
    close();
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop" id="mback">
      <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
        <div class="modal-head"><h3>${U.esc(title)}</h3>
          <button class="top-ico" aria-label="Tutup" onclick="App.ui.close()">${U.icon('x')}</button></div>
        <div class="modal-body">${bodyHtml}</div>
        ${footHtml ? `<div class="modal-foot">${footHtml}</div>` : ''}
      </div></div>`;
    root.querySelector('#mback').addEventListener('click', e => { if (e.target.id === 'mback') close(); });
    document.addEventListener('keydown', escClose);
  }
  function escClose(e){ if (e.key === 'Escape') close(); }
  function close(){ document.getElementById('modal-root').innerHTML = ''; document.removeEventListener('keydown', escClose); }
  function confirm({ title='Konfirmasi', message='', okLabel='Ya, lanjutkan', danger=false }){
    return new Promise(resolve => {
      open(title, `<p style="font-size:14.5px">${message}</p>`,
        `<button class="btn btn-ghost" id="cf-no">Batal</button>
         <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="cf-yes">${U.esc(okLabel)}</button>`);
      document.getElementById('cf-no').onclick = () => { close(); resolve(false); };
      document.getElementById('cf-yes').onclick = () => { close(); resolve(true); };
    });
  }
  /* stepper kuantitas — dipakai kartu, detail, keranjang */
  function stepper(id, qty, opts={}){
    const { min = 0, step = 1, small = false } = opts;
    return `<div class="qty-step" role="group" aria-label="Jumlah">
      <button ${qty <= min ? 'disabled' : ''} onclick="App.ui.step('${id}',-1)" aria-label="Kurangi">${U.icon('minus')}</button>
      <span class="qv">${qty}</span>
      <button onclick="App.ui.step('${id}',1)" aria-label="Tambah">${U.icon('plus')}</button>
    </div>`;
  }
  function step(key, dir){
    const fn = window.App._qtyHandlers && App._qtyHandlers[key];
    if (fn) fn(dir);
  }

  /* ---------- emoji picker (v0.9.0) — pilihan ikon untuk form admin ---------- */
  const EMOJI_GROUPS = [
    ['Sayuran', '🥬 🥒 🌽 🥔 🍠 🥦 🍆 🍅 🫑 🌶️ 🧄 🧅 🫚 🌿 🥗 🫛 🎍'],
    ['Buah', '🍎 🍏 🍌 🍊 🍋 🍉 🍇 🍓 🫐 🍒 🥭 🍍 🥥 🥝 🍑 🍐 🥑 🍈'],
    ['Daging & Ikan', '🍗 🍖 🥩 🥓 🍤 🦐 🦀 🐟 🦑 🦞 🦪 🌭'],
    ['Telur & Susu', '🥚 🥛 🧈 🧀 🍦 🥧'],
    ['Sembako', '🍚 🌾 🧂 🍞 🥖 🫙 🫘 🥜 🍯 🍶'],
    ['Makanan', '🍜 🍝 🍲 🍱 🍛 🍙 🍥 🍘 🍕 🍔 🍟 🥪 🌮 🌯 🥟 🥠 🍿'],
    ['Camilan & Minuman', '☕ 🍵 🧋 🥤 🧃 🍹 🍫 🍬 🍭 🍪 🎂 🧁 🍰 🥨 🍩 🍡'],
    ['Rumah Tangga', '🧼 🧽 🧴 🧻 🧺 🪥 🧹 🕯️ 🧯 🪣 🔦'],
    ['Simbol & Lainnya', '🛒 🛍️ 🏷️ 💰 🪙 💵 💳 🎁 🎉 ⭐ ✨ ❤️ 🔥 ⚡ 📦 🚚 🏪 ⏰ 📅 🌱 🌳 ☀️ 🌈 ✅ 😊 😍 🥰 😋 🤤 👍 🙏']
  ];
  function emojiPicker(inputId){
    const input = document.getElementById(inputId);
    if (!input) return;
    /* toggle: bila sudah terbuka, tutup */
    const existing = document.querySelector('.emoji-pop');
    if (existing){ existing.remove(); return; }
    let total = 0;
    const html = EMOJI_GROUPS.map(([name, str]) => {
      const list = str.trim().split(/\s+/);
      total += list.length;
      return `<div class="emoji-group">
        <div class="eg-name">${U.esc(name)}</div>
        <div class="emoji-grid">${list.map(e =>
          `<button type="button" class="emoji-btn" onclick="App.ui.pickEmoji('${e}', '${inputId}')" title="Pilih ${e}">${e}</button>`).join('')}</div>
      </div>`;
    }).join('');
    const pop = document.createElement('div');
    pop.className = 'emoji-pop';
    pop.innerHTML = `
      <div class="emoji-pop-bar">
        <span class="small" style="font-weight:800">😊 Pilih Emoji (${total} pilihan)</span>
        <button type="button" class="btn btn-ghost btn-sm" onclick="this.closest('.emoji-pop').remove()">✕ Tutup</button>
      </div>
      <div class="emoji-pop-scroll">${html}</div>`;
    const row = input.closest('.emoji-pick-row') || input.parentElement;
    row.insertAdjacentElement('afterend', pop);
  }
  function pickEmoji(emoji, inputId){
    const pop = document.querySelector('.emoji-pop');
    if (pop) pop.remove();
    const el = document.getElementById(inputId);
    if (!el) return;
    el.value = emoji;
    el.dispatchEvent(new Event('input', { bubbles: true }));   /* picu live preview bila ada */
    App.ui.toast('Emoji dipilih: ' + emoji, 'ok');
  }
  return { toast, open, close, confirm, stepper, step, emojiPicker, pickEmoji };
})();
