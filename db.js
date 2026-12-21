// 手機瀏覽器裡的資料庫（IndexedDB）。頁面和 Service Worker 共用。
(function (root) {
  const DB_NAME = 'foodsave';
  const DB_VERSION = 1;

  function open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('shares')) {
          db.createObjectStore('shares', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function tx(store, mode, fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const s = t.objectStore(store);
      let result;
      Promise.resolve(fn(s)).then((r) => { result = r; });
      t.oncomplete = () => { db.close(); resolve(result); };
      t.onerror = () => { db.close(); reject(t.error); };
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

  root.FoodDB = {
    addShare(record) {
      const rec = Object.assign({ id: newId() }, record);
      return tx('shares', 'readwrite', (s) => reqP(s.put(rec))).then(() => rec.id);
    },
    listShares() {
      return tx('shares', 'readonly', (s) => reqP(s.getAll()))
        .then((all) => all.sort((a, b) => (a.receivedAt < b.receivedAt ? 1 : -1)));
    },
    deleteShare(id) {
      return tx('shares', 'readwrite', (s) => reqP(s.delete(id)));
    },
    clearShares() {
      return tx('shares', 'readwrite', (s) => reqP(s.clear()));
    },
  };
})(typeof self !== 'undefined' ? self : window);
