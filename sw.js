// 美食一鍵存 Service Worker
// 版本號改了，舊快取就會清掉。每次發版請和 app.js 的 APP_VERSION 一起改。
const VERSION = '0.1.0';
const CACHE = 'foodsave-' + VERSION;
const SHELL = [
  './',
  './index.html',
  './app.js',
  './db.js',
  './takeout.js',
  './style.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

importScripts('./db.js');

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // 從其他 App 按「分享」進來：Chrome 會用 POST 送到 share-target
  if (event.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
    event.respondWith(handleShare(event.request));
    return;
  }

  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

  // 先用網路，失敗才用快取，這樣更新後馬上看得到新版
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(event.request, copy));
        return res;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});

async function handleShare(request) {
  let id = '';
  try {
    const form = await request.formData();
    const record = await buildRecord(form);
    id = await FoodDB.addShare(record);
  } catch (err) {
    id = await FoodDB.addShare({
      receivedAt: new Date().toISOString(),
      via: 'share-target',
      error: String(err && err.message || err),
      fields: {}, files: [],
    });
  }
  return Response.redirect('./?shared=' + encodeURIComponent(id), 303);
}

async function buildRecord(form) {
  const fields = {};
  const files = [];
  const keys = [];
  for (const [key, value] of form.entries()) {
    keys.push(key);
    if (typeof value === 'string') {
      fields[key] = value;
    } else {
      const meta = { field: key, name: value.name, type: value.type, size: value.size };
      // 只保留圖片（截圖）本身；影片只記檔名、格式、大小，不存檔案
      if (value.type && value.type.startsWith('image/')) {
        meta.blob = value;
      }
      files.push(meta);
    }
  }
  return {
    receivedAt: new Date().toISOString(),
    via: 'share-target',
    keys,
    fields,
    files,
  };
}
