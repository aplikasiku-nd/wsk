/* auth.js — sesi, RBAC, audit log, notifikasi (deny-by-default) */
App.auth = (function(){
  const S = () => App.db.state;
  const user = () => { const s = S(); if (!s.session.userId) return null; return s.users.find(u => u.id === s.session.userId) || null; };
  const role = () => { const u = user(); return u ? u.role : 'guest'; };

  async function login(email, password){
    const s = S();
    const u = s.users.find(x => x.email.toLowerCase() === email.toLowerCase().trim());
    if (!u) return { ok: false, msg: 'Email tidak ditemukan.' };
    if (!u.active) return { ok: false, msg: 'Akun dinonaktifkan. Hubungi admin.' };
    const hash = await App.util.sha256(password + ':' + u.email.toLowerCase());
    if (hash !== u.pwHash) return { ok: false, msg: 'Kata sandi salah.' };
    s.session.userId = u.id;
    audit('login', `Login: ${u.name} (${u.role})`);
    App.db.save();
    return { ok: true, user: u };
  }
  async function register(name, email, phone, password){
    const s = S();
    if (s.users.some(x => x.email.toLowerCase() === email.toLowerCase())) return { ok: false, msg: 'Email sudah terdaftar.' };
    const id = App.util.uid();
    const u = { id, name: name.trim(), email: email.trim(), phone: phone.trim(), role: 'customer', active: true,
      createdAt: new Date().toISOString(), pwHash: await App.util.sha256(password + ':' + email.toLowerCase()) };
    s.users.push(u);
    s.session.userId = u.id;
    if (!s.customers.some(c => c.userId === u.id)){
      s.customers.push({ id: App.util.uid(), userId: u.id, name: u.name, phone: u.phone, email: u.email,
        address: '', createdAt: new Date().toISOString(), points: 0, orders: 0, spend: 0 });
    }
    notify(u.id, 'Selamat datang! 🎉', 'Akun kamu berhasil dibuat. Selamat belanja!');
    audit('register', `Registrasi pelanggan baru: ${u.email}`);
    App.db.save();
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
  return { user, role, login, register, logout, isAdmin, can, audit, notify, myNotifs, unreadCount, markAllRead };
})();
