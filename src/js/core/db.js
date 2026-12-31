/* db.js — data adapter. Default: LocalAdapter (mode demo, data di browser).
   Antarmuka CRUD dirancang agar dapat diganti ke SupabaseAdapter tanpa
   mengubah UI (lihat docs/08-deployment). Status: DEMO. */
App.db = (function(){
  let state = null;
  function init(){
    const raw = localStorage.getItem(App.cfg.STORE_KEY);
    if (raw){
      try { state = JSON.parse(raw); }
      catch(e){ console.warn('State korup, reseed', e); state = null; }
    }
    if (!state || state._v !== 5){ state = null; }
    return state;
  }
  function adopt(seeded){ state = seeded; save(); }
  function save(){
    try{ localStorage.setItem(App.cfg.STORE_KEY, JSON.stringify(state)); }
    catch(e){ console.error('Gagal menyimpan state', e); }
    /* sinkronisasi cloud multi-perangkat (v0.8.0) — push otomatis bila aktif */
    if (window.App && App.sync) App.sync.onChange();
  }
  function resetAll(){ localStorage.removeItem(App.cfg.STORE_KEY); }
  function exportJson(){ return JSON.stringify(state, null, 2); }
  function importJson(text){
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.products) || !data.settings) throw new Error('Format data tidak dikenal');
    if (data._v !== 5) console.warn('Restore dari versi state lama (_v=' + data._v + ') — struktur mungkin perlu penyesuaian.');
    state = data; save();
  }
  return {
    init, adopt, save, resetAll, exportJson, importJson,
    get state(){ return state; }
  };
})();
