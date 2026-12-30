/* db.js — data adapter. Default: LocalAdapter (localStorage).
   v0.7.5: sinkronisasi cloud otomatis — save() menandai dirty lalu
   App.sync menjadwalkan PUSH snapshot ke Supabase; pull berkala
   menarik perubahan dari perangkat lain (lihat core/sync.js).
   Sesi login (session) & keranjang (carts) TETAP per-perangkat —
   tidak ikut disinkronkan. Status: sync cloud AKTIF bila dikonfigurasi. */
App.db = (function(){
  const DIRTY_KEY = 'and_mkt_001_dirty';   /* penanda ada perubahan belum terkirim ke cloud */
  let state = null;
  let dirty = false;

  function init(){
    const raw = localStorage.getItem(App.cfg.STORE_KEY);
    if (raw){
      try { state = JSON.parse(raw); }
      catch(e){ console.warn('State korup, reseed', e); state = null; }
    }
    if (!state || state._v !== 5){ state = null; }
    /* perubahan yang belum sempat terkirim sebelum aplikasi ditutup */
    try { dirty = state ? localStorage.getItem(DIRTY_KEY) === '1' : false; } catch(e){}
    return state;
  }
  function persist(){
    try{ localStorage.setItem(App.cfg.STORE_KEY, JSON.stringify(state)); }
    catch(e){ console.error('Gagal menyimpan state', e); }
  }
  function save(){
    persist();
    dirty = true;
    try{ localStorage.setItem(DIRTY_KEY, '1'); }catch(e){}
    if (App.sync) App.sync.onSave();        /* jadwalkan push cloud (v0.7.5) */
  }
  /* simpan lokal TANPA menandai dirty — dipakai hasil pull cloud & info revisi */
  function saveLocal(){ persist(); }
  function adopt(seeded){ state = seeded; save(); }
  /* adopsi state dari cloud — sesi login & keranjang LOKAL dipertahankan */
  function adoptCloud(row){
    const localSession = state ? state.session : {};
    const localCarts = state ? state.carts : {};
    state = Object.assign({}, row.data, { session: localSession, carts: localCarts });
    state._sync = { rev: Number(row.revision) || 0, at: new Date().toISOString(), from: row.device || 'cloud' };
    dirty = false;
    try{ localStorage.removeItem(DIRTY_KEY); }catch(e){}
    persist();
  }
  /* dicatat setelah push berhasil — state lokal kini identik dengan cloud */
  function markSynced(rev, at){
    if (!state) return;
    state._sync = { rev: Number(rev) || 0, at: at || new Date().toISOString() };
    dirty = false;
    try{ localStorage.removeItem(DIRTY_KEY); }catch(e){}
    persist();
  }
  function clearDirty(){
    dirty = false;
    try{ localStorage.removeItem(DIRTY_KEY); }catch(e){}
  }
  function isDirty(){ return dirty; }
  function resetAll(){
    state = null; dirty = false;
    try{ localStorage.removeItem(App.cfg.STORE_KEY); localStorage.removeItem(DIRTY_KEY); }catch(e){}
  }
  function exportJson(){ return JSON.stringify(state, null, 2); }
  function importJson(text){
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.products) || !data.settings) throw new Error('Format data tidak dikenal');
    if (data._v !== 5) console.warn('Restore dari versi state lama (_v=' + data._v + ') — struktur mungkin perlu penyesuaian.');
    state = data; save();
  }
  return {
    init, adopt, adoptCloud, markSynced, clearDirty, isDirty,
    save, saveLocal, resetAll, exportJson, importJson,
    get state(){ return state; }
  };
})();
