/* auth.js — sesi, RBAC, audit log, notifikasi (deny-by-default).
   v0.9.4: pelanggan daftar TANPA email — cukup nama, No. WhatsApp, sandi;
   masuk bisa via email (akun staf/demo) ATAU No. WhatsApp (pelanggan). */
App.auth = (function(){
  const S = () => App.db.state;
  const user = () => { const s = S(); if (!s.session.userId) return null; return s.users.find(u => u.id === s.session.userId) || null; };
  const role = () => { const u = user(); return u ? u.role : 'guest'; };

  /* nomor HP kanonik utk pencocokan: hanya digit; awalan 62 → 0
     (08123456789 == 628123456789 == +62 812-3456-789) */
  function canonPhone(p){
    const d = String(p || '').replace(/[^0-9]/g, '');
    return d.startsWith('62') && d.length > 10 ? '0' + d.slice(2) : d;
  }
  /* salt hash sandi: email (akun lama/staf) atau No. WA kanonik (pelanggan v0.9.4) */
  function pwSalt(u){
    return u.email ? u.email.toLowerCase() : canonPhone(u.phone);
  }
  const phoneTaken = (phone, exceptId) =>
    S().users.some(x => x.id !== exceptId && x.phone && canonPhone(x.phone) === canonPhone(phone) && canonPhone(phone).length >= 9);

  async function login(identifier, password){
    const s = S();
    const idRaw = String(identifier || '').trim();
    const canon = canonPhone(idRaw);
    const u = s.users.find(x =>
      (x.email && x.email.toLowerCase() === idRaw.toLowerCase()) ||
      (x.phone && canon.length >= 9 && canonPhone(x.phone) === canon));
    if (!u) return { ok: false, msg: 'Email / No. WhatsApp tidak ditemukan.' };
    if (!u.active) return { ok: false, msg: 'Akun dinonaktifkan. Hubungi admin.' };
    const hash = await App.util.sha256(password + ':' + pwSalt(u));
    if (hash !== u.pwHash) return { ok: false, msg: 'Kata sandi salah.' };
    s.session.userId = u.id;
    audit('login', `Login: ${u.name} (${u.role})`);
    App.db.save();
    return { ok: true, user: u };
  }
  /* register pelanggan (v0.9.4): email OPSIONAL — utama: nama, No. WA, sandi */
  async function register(name, phone, password, email=null){
    const s = S();
    if (!name || name.trim().length < 3) return { ok: false, msg: 'Nama minimal 3 karakter.' };
    if (canonPhone(phone).length < 9 || canonPhone(phone).length > 16) return { ok: false, msg: 'Nomor WhatsApp tidak valid (9–16 digit).' };
    if (phoneTaken(phone)) return { ok: false, msg: 'Nomor WhatsApp sudah terdaftar — silakan Masuk, atau daftar dengan nomor lain.' };
    if (password.length < 6) return { ok: false, msg: 'Kata sandi minimal 6 karakter.' };
    const emailClean = email ? email.trim().toLowerCase() : null;
    if (emailClean && s.users.some(x => x.email && x.email.toLowerCase() === emailClean)) return { ok: false, msg: 'Email sudah terdaftar.' };
    const id = App.util.uid();
    const u = { id, name: name.trim(), email: emailClean, phone: phone.trim(), role: 'customer', active: true,
      createdAt: new Date().toISOString(), pwHash: await App.util.sha256(password + ':' + (emailClean || canonPhone(phone))) };
    s.users.push(u);
    s.session.userId = u.id;
    if (!s.customers.some(c => c.userId === u.id)){
      s.customers.push({ id: App.util.uid(), userId: u.id, name: u.name, phone: u.phone, email: emailClean,
        address: '', createdAt: new Date().toISOString(), points: 0, orders: 0, spend: 0 });
    }
    notify(u.id, 'Selamat datang! 🎉', 'Akun kamu berhasil dibuat. Selamat belanja!');
    audit('register', `Registrasi pelanggan baru: ${u.name} (${u.email || 'WA ' + u.phone})`);
    App.db.save();
    /* v0.9.7 — kirim akun baru ke ANTREAN cloud agar terdaftar di data toko
       Owner/Admin (bisa login dari perangkat mana pun setelah dimerge). */
    try{
      if (App.sync && App.sync.enqueueAccount)
        App.sync.enqueueAccount({ user: u, customer: s.customers.find(c => c.userId === u.id) || null });
    }catch(e){ console.warn('[sync] enqueue account', e); }
    return { ok: true, user: u };
  }
  function logout(){
    const u = user();
    if (u) audit('logout', `Logout: ${u.name}`);
    S().session = {};
    App.db.save();
  }

  /* ---- RBAC ---- */
  function isAdmin(){ return ['owner','admin','kasir','gudang','vendor'].includes(role()); }
  function can(path){
    const roles = App.cfg.ADMIN_PAGES[path];
    if (!roles) return isAdmin();
    return roles.includes(role());
  }

  /* ---- audit & notifikasi ---- */
  function audit(action, detail){
    const s = S(); const u = user();
    s.auditLogs.unshift({ id: App.util.uid(), at: new Date().toISOString(), by: u ? `${u.name} (${App.cfg.ROLE_LABEL[u.role]})` : 'sistem', action, detail });
    if (s.auditLogs.length > 400) s.auditLogs.length = 400;
    App.db.save();
  }
  function notify(target, title, body, ico='🔔'){
    S().notifications.unshift({ id: App.util.uid(), at: new Date().toISOString(), forUser: typeof target === 'string' ? target : undefined,
      forRole: target === 'admin' ? 'admin' : undefined, title, body, read: false, ico });
    App.db.save();
  }
  function myNotifs(){
    const u = user(); const s = S();
    return s.notifications.filter(n => (n.forRole === 'admin' && ['owner','admin'].includes(role()))
      || (u && n.forUser === u.id));
  }
  function unreadCount(){ return myNotifs().filter(n => !n.read).length; }
  function markAllRead(){
    const u = user();
    S().notifications.forEach(n => { if ((n.forRole === 'admin' && isAdmin()) || (u && n.forUser === u.id)) n.read = true; });
    App.db.save();
  }
  return { user, role, login, register, logout, isAdmin, can, audit, notify, myNotifs, unreadCount, markAllRead, canonPhone, pwSalt, phoneTaken };
})();
