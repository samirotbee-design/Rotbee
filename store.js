// ═══════════ Rotbee Local Store (IndexedDB + localStorage) ═══════════
window.Store = {
  _db: null,
  _openPromise: null,

  open() {
    if (this._db) return Promise.resolve(this._db);
    if (this._openPromise) return this._openPromise;
    this._openPromise = new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      const req = indexedDB.open('rotbee_v2', 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
        if (!db.objectStoreNames.contains('logs')) {
          const st = db.createObjectStore('logs', { keyPath: 'id', autoIncrement: true });
          st.createIndex('date', 'date', { unique: false });
        }
      };
      req.onsuccess = (e) => { this._db = e.target.result; resolve(this._db); };
      req.onerror = () => resolve(null);
    });
    return this._openPromise;
  },

  async get(key, fallback = null) {
    try {
      const ls = localStorage.getItem('rotbee_v2_' + key);
      if (ls !== null) return JSON.parse(ls);
    } catch (e) {}
    try {
      const db = await this.open();
      if (!db) return fallback;
      return await new Promise((resolve) => {
        const tx = db.transaction('kv', 'readonly');
        const r = tx.objectStore('kv').get(key);
        r.onsuccess = () => resolve(r.result !== undefined ? r.result : fallback);
        r.onerror = () => resolve(fallback);
      });
    } catch (e) { return fallback; }
  },

  async set(key, value) {
    try { localStorage.setItem('rotbee_v2_' + key, JSON.stringify(value)); } catch (e) {}
    try {
      const db = await this.open();
      if (!db) return;
      await new Promise((resolve) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(value, key);
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      });
    } catch (e) {}
  },

  async addLog(type, payload) {
    const date = new Date().toISOString().slice(0, 10);
    try {
      const db = await this.open();
      if (db) {
        await new Promise((resolve) => {
          const tx = db.transaction('logs', 'readwrite');
          tx.objectStore('logs').add({ type, date, payload, ts: Date.now() });
          tx.oncomplete = resolve;
          tx.onerror = resolve;
        });
        return;
      }
    } catch (e) {}
    const logs = JSON.parse(localStorage.getItem('rotbee_v2_logs') || '[]');
    logs.push({ type, date, payload, ts: Date.now() });
    localStorage.setItem('rotbee_v2_logs', JSON.stringify(logs));
  }
};
