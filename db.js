// 手機瀏覽器裡的資料庫（IndexedDB）。頁面和 Service Worker 共用。
// v2：shares（分享進來的影片／截圖，畫面上叫「收件匣」）、places（地點）、settings（設定）
(function (root) {
  const DB_NAME = 'foodsave';
  const DB_VERSION = 2;

  function open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('shares')) db.createObjectStore('shares', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('places')) db.createObjectStore('places', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function run(store, mode, fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const s = t.objectStore(store);
      let result;
      Promise.resolve(fn(s)).then((r) => { result = r; }, reject);
      t.oncomplete = () => { db.close(); resolve(result); };
      t.onerror = () => { db.close(); reject(t.error); };
      t.onabort = () => { db.close(); reject(t.error); };
    }));
  }

  function reqP(r) {
    return new Promise((resolve, reject) => {
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }

  function newId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  const byNewest = (a, b) => ((a.updatedAt || a.receivedAt || a.createdAt) < (b.updatedAt || b.receivedAt || b.createdAt) ? 1 : -1);

  root.FoodDB = {
    newId,
    // ---- 分享（收件匣） ----
    addShare(record) {
      const now = new Date().toISOString();
      const rec = Object.assign({ id: newId(), status: 'new', updatedAt: now }, record);
      return run('shares', 'readwrite', (s) => reqP(s.put(rec))).then(() => rec.id);
    },
    putShare(rec) {
      return run('shares', 'readwrite', (s) => reqP(s.put(rec)));
    },
    getShare(id) {
      return run('shares', 'readonly', (s) => reqP(s.get(id)));
    },
    listShares() {
      return run('shares', 'readonly', (s) => reqP(s.getAll())).then((all) => all.sort(byNewest));
    },
    deleteShare(id) {
      return run('shares', 'readwrite', (s) => reqP(s.delete(id)));
    },
    clearShares() {
      return run('shares', 'readwrite', (s) => reqP(s.clear()));
    },
    // ---- 地點 ----
    putPlace(p) {
      return run('places', 'readwrite', (s) => reqP(s.put(p)));
    },
    listPlaces() {
      return run('places', 'readonly', (s) => reqP(s.getAll())).then((all) => all.sort(byNewest));
    },
    deletePlace(id) {
      return run('places', 'readwrite', (s) => reqP(s.delete(id)));
    },
    clearPlaces() {
      return run('places', 'readwrite', (s) => reqP(s.clear()));
    },
    // ---- 設定 ----
    getSetting(key, fallback) {
      return run('settings', 'readonly', (s) => reqP(s.get(key))).then((r) => (r ? r.value : fallback));
    },
    setSetting(key, value) {
      return run('settings', 'readwrite', (s) => reqP(s.put({ key, value })));
    },
  };
})(typeof self !== 'undefined' ? self : window);
