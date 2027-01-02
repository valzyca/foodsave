// 吃喝玩樂地圖 Service Worker
// 版本號改了，舊快取就會清掉。每次發版請和 app.js 的 APP_VERSION 一起改。
const VERSION = '0.3.6';
const CACHE = 'foodsave-' + VERSION;
const SHELL = [
  './',
  './index.html',
  './app.js',
  './ai.js',
  './maps.js',
  './photos.js',
  './drive.js',
  './db.js',
  './takeout.js',
  './style.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
];
// 分享連結後幾分鐘內再分享截圖／錄影，就合成同一筆
const MERGE_WINDOW_MS = 3 * 60 * 1000;
const MERGEABLE = ['new', 'need-media', 'review', 'error'];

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
    const incoming = buildRecord(form);
    id = await mergeOrAdd(incoming);
  } catch (err) {
    id = await FoodDB.addShare({
      receivedAt: new Date().toISOString(),
      via: 'share-target',
      status: 'error',
      error: '接收分享時出錯：' + String((err && err.message) || err),
      fields: {}, files: [],
    });
  }
  return Response.redirect('./?shared=' + encodeURIComponent(id), 303);
}

function buildRecord(form) {
  const fields = {};
  const files = [];
  for (const [key, value] of form.entries()) {
    if (typeof value === 'string') {
      if (value) fields[key] = value;
    } else if (value && value.size) {
      // 截圖和螢幕錄影都先存起來給 AI 讀；錄影分析完就會刪掉
      files.push({ field: key, name: value.name, type: value.type, size: value.size, blob: value });
    }
  }
  return { receivedAt: new Date().toISOString(), via: 'share-target', fields, files };
}

async function mergeOrAdd(incoming) {
  const list = await FoodDB.listShares();
  const last = list[0];
  const now = Date.now();
  if (last && MERGEABLE.includes(last.status) && now - Date.parse(last.updatedAt || last.receivedAt) < MERGE_WINDOW_MS) {
    const f = Object.assign({}, last.fields || {});
    for (const [k, v] of Object.entries(incoming.fields)) {
      if (!f[k]) f[k] = v;
      else if (!f[k].includes(v)) f[k] = f[k] + '\n' + v;
    }
    last.fields = f;
    last.files = (last.files || []).concat(incoming.files);
    last.status = 'new';
    last.ai = null;
    last.error = null;
    last.mergedCount = (last.mergedCount || 1) + 1;
    last.updatedAt = new Date().toISOString();
    await FoodDB.putShare(last);
    return last.id;
  }
  return FoodDB.addShare(incoming);
}
