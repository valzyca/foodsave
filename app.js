// 美食一鍵存 v0.1：分享實測頁
const APP_VERSION = '0.1.1';

const $ = (sel) => document.querySelector(sel);
const FIELD_LABELS = { title: '標題', text: '文字', url: '連結' };

const PLATFORMS = [
  { key: 'ig', name: 'Instagram', re: /(^|\.)instagram\.com$|(^|\.)instagr\.am$/ },
  { key: 'tiktok', name: 'TikTok', re: /(^|\.)tiktok\.com$/ },
  { key: 'youtube', name: 'YouTube', re: /(^|\.)youtube\.com$|(^|\.)youtu\.be$/ },
  { key: 'fb', name: 'Facebook', re: /(^|\.)facebook\.com$|(^|\.)fb\.watch$|(^|\.)fb\.com$/ },
  { key: 'threads', name: 'Threads', re: /(^|\.)threads\.(net|com)$/ },
  { key: 'xhs', name: '小紅書', re: /(^|\.)xiaohongshu\.com$|(^|\.)xhslink\.com$/ },
  { key: 'douyin', name: '抖音', re: /(^|\.)douyin\.com$|(^|\.)iesdouyin\.com$/ },
  { key: 'gmaps', name: 'Google 地圖', re: /^maps\.app\.goo\.gl$|^goo\.gl$|(^|\.)google\.[a-z.]+$/ },
];

function extractUrls(str) {
  if (!str) return [];
  const m = str.match(/https?:\/\/[^\s<>"'，。、）)】]+/g) || [];
  return [...new Set(m)];
}

function allUrls(rec) {
  const f = rec.fields || {};
  const list = [];
  if (f.url) list.push(f.url.trim());
  list.push(...extractUrls(f.text), ...extractUrls(f.title));
  return [...new Set(list)];
}

function detectPlatform(rec) {
  for (const u of allUrls(rec)) {
    try {
      const host = new URL(u).hostname.toLowerCase();
      const p = PLATFORMS.find((p) => p.re.test(host));
      if (p) return p;
      return { key: 'other', name: host };
    } catch (_) { /* 不是合法網址 */ }
  }
  if ((rec.files || []).length) return { key: 'image', name: '只有圖片' };
  return { key: 'none', name: '沒有連結' };
}

function fmtTime(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function fmtSize(n) {
  if (n == null) return '';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB';
  return (n / 1024 / 1024).toFixed(1) + ' MB';
}

function viaLabel(v) {
  return v === 'manual' ? '手動貼上' : '從分享選單';
}

// ---------- 報告 ----------
function reportFor(rec, idx) {
  const f = rec.fields || {};
  const p = detectPlatform(rec);
  const lines = [];
  lines.push(`#${idx} ${fmtTime(rec.receivedAt)}｜${p.name}｜${viaLabel(rec.via)}`);
  for (const k of ['title', 'text', 'url']) {
    const v = f[k];
    lines.push(`${k}（${FIELD_LABELS[k]}）：${v ? JSON.stringify(v) : '（沒有）'}`);
  }
  const extra = Object.keys(f).filter((k) => !FIELD_LABELS[k]);
  for (const k of extra) lines.push(`${k}：${JSON.stringify(f[k])}`);
  const urls = allUrls(rec);
  if (urls.length) lines.push(`找到的連結：${urls.join(' ')}`);
  const files = rec.files || [];
  lines.push(files.length
    ? '檔案：' + files.map((x) => `${x.name || '(無檔名)'}（${x.type || '未知格式'}，${fmtSize(x.size)}）`).join('、')
    : '檔案：（沒有）');
  if (rec.error) lines.push(`錯誤：${rec.error}`);
  return lines.join('\n');
}

function fullReport(list) {
  const head = [
    `美食一鍵存 v${APP_VERSION} 分享實測報告`,
    `裝置：${navigator.userAgent}`,
    `共 ${list.length} 筆`,
    '',
  ];
  const ordered = [...list].reverse();
  return head.join('\n') + ordered.map((r, i) => reportFor(r, i + 1)).join('\n\n');
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  flash('已複製，可以貼到專案對話裡。');
}

// 用 Android 分享選單把報告（和截圖）傳到 Claude App
async function shareToClaude(text, recs) {
  if (!navigator.share) {
    await copyText(text);
    return;
  }
  const files = [];
  recs.forEach((rec) => (rec.files || []).forEach((f) => {
    if (f.blob) files.push(new File([f.blob], f.name || 'screenshot.png', { type: f.type || f.blob.type }));
  }));
  const data = { title: '美食一鍵存 分享實測報告', text };
  if (files.length && navigator.canShare && navigator.canShare({ files })) data.files = files;
  try {
    await navigator.share(data);
  } catch (err) {
    if (err && err.name === 'AbortError') return; // 使用者自己取消
    // 帶檔案分享失敗時，改成只分享文字
    if (data.files) {
      try { await navigator.share({ title: data.title, text }); return; } catch (e2) { if (e2 && e2.name === 'AbortError') return; }
    }
    await copyText(text);
    flash('這台手機無法直接分享，已改成複製，請貼到 Claude。');
  }
}

function flash(msg) {
  const el = $('#flash');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(flash.t);
  flash.t = setTimeout(() => { el.hidden = true; }, 4000);
}

// ---------- 畫面 ----------
const objectUrls = [];

async function render(highlightId) {
  objectUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  const list = await FoodDB.listShares();
  $('#count').textContent = list.length ? `（${list.length} 筆）` : '';
  renderSummary(list);

  const box = $('#list');
  box.innerHTML = '';
  if (!list.length) {
    box.innerHTML = '<p class="muted">還沒有紀錄。到短影音 App 按分享，選「美食一鍵存」。</p>';
    return;
  }
  const tpl = $('#share-tpl');
  list.forEach((rec, i) => {
    const node = tpl.content.firstElementChild.cloneNode(true);
    const p = detectPlatform(rec);
    const badge = node.querySelector('.platform');
    badge.textContent = p.name;
    badge.classList.add(p.key);
    node.querySelector('.via').textContent = viaLabel(rec.via);
    node.querySelector('time').textContent = fmtTime(rec.receivedAt);
    if (rec.id === highlightId) node.classList.add('highlight');

    const dl = node.querySelector('.fields');
    const f = rec.fields || {};
    const keys = ['title', 'text', 'url', ...Object.keys(f).filter((k) => !FIELD_LABELS[k])];
    for (const k of keys) {
      const dt = document.createElement('dt');
      dt.textContent = FIELD_LABELS[k] || k;
      const dd = document.createElement('dd');
      if (f[k]) dd.textContent = f[k];
      else { dd.textContent = '（沒有）'; dd.classList.add('empty'); }
      dl.append(dt, dd);
    }
    const urls = allUrls(rec);
    if (urls.length) {
      const dt = document.createElement('dt');
      dt.textContent = '找到連結';
      const dd = document.createElement('dd');
      urls.forEach((u, j) => {
        const a = document.createElement('a');
        a.href = u; a.textContent = u; a.target = '_blank'; a.rel = 'noopener';
        if (j) dd.append(document.createElement('br'));
        dd.append(a);
      });
      dl.append(dt, dd);
    }
    if (rec.error) {
      const dt = document.createElement('dt'); dt.textContent = '錯誤';
      const dd = document.createElement('dd'); dd.textContent = rec.error;
      dl.append(dt, dd);
    }

    const filesBox = node.querySelector('.files');
    for (const file of rec.files || []) {
      const fig = document.createElement('figure');
      if (file.blob) {
        const img = document.createElement('img');
        const u = URL.createObjectURL(file.blob);
        objectUrls.push(u);
        img.src = u; img.alt = file.name || '分享的圖片'; img.loading = 'lazy';
        fig.append(img);
      }
      const cap = document.createElement('figcaption');
      cap.textContent = `${file.name || '(無檔名)'}・${file.type || '未知'}・${fmtSize(file.size)}`
        + (file.blob ? '' : '（只記資訊，沒存檔）');
      fig.append(cap);
      filesBox.append(fig);
    }

    node.querySelector('.share-one').addEventListener('click', () => shareToClaude(reportFor(rec, list.length - i), [rec]));
    node.querySelector('.copy-one').addEventListener('click', () => copyText(reportFor(rec, list.length - i)));
    node.querySelector('.del').addEventListener('click', async () => {
      await FoodDB.deleteShare(rec.id);
      render();
    });
    box.append(node);
  });

  if (highlightId) {
    const el = box.querySelector('.highlight');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function renderSummary(list) {
  const box = $('#summary');
  if (!list.length) { box.innerHTML = '<p class="muted">還沒有分享紀錄。</p>'; return; }
  const groups = new Map();
  for (const rec of list) {
    const p = detectPlatform(rec);
    const g = groups.get(p.name) || { n: 0, title: 0, text: 0, url: 0, urlInText: 0, image: 0, video: 0 };
    const f = rec.fields || {};
    g.n++;
    if (f.title) g.title++;
    if (f.text) g.text++;
    if (f.url) g.url++;
    if (extractUrls(f.text).length) g.urlInText++;
    if ((rec.files || []).some((x) => (x.type || '').startsWith('image/'))) g.image++;
    if ((rec.files || []).some((x) => (x.type || '').startsWith('video/'))) g.video++;
    groups.set(p.name, g);
  }
  const cell = (k, n) => `<td class="${k ? 'yes' : 'no'}">${k ? `有 ${k}/${n}` : '—'}</td>`;
  let html = '<div class="scroll"><table><tr><th>來源</th><th>筆數</th><th>標題</th><th>文字</th><th>連結欄</th><th>文字裡有連結</th><th>圖片</th><th>影片檔</th></tr>';
  for (const [name, g] of groups) {
    html += `<tr><td>${escapeHtml(name)}</td><td>${g.n}</td>${cell(g.title, g.n)}${cell(g.text, g.n)}${cell(g.url, g.n)}${cell(g.urlInText, g.n)}${cell(g.image, g.n)}${cell(g.video, g.n)}</tr>`;
  }
  html += '</table></div><p class="muted">很多 App 會把連結放在「文字」裡而不是「連結」欄，所以兩欄都列出來。</p>';
  box.innerHTML = html;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- 手動貼上 ----------
async function saveManual() {
  const text = $('#manual-text').value.trim();
  const picked = [...$('#manual-files').files];
  if (!text && !picked.length) { flash('先貼上連結或選一張截圖。'); return; }
  const files = picked.map((f) => ({ field: 'manual', name: f.name, type: f.type, size: f.size, blob: f }));
  const id = await FoodDB.addShare({
    receivedAt: new Date().toISOString(),
    via: 'manual',
    keys: ['text'],
    fields: text ? { text } : {},
    files,
  });
  $('#manual-text').value = '';
  $('#manual-files').value = '';
  flash('已存成一筆紀錄。');
  render(id);
}

// ---------- Takeout ----------
async function inspectTakeout() {
  const files = [...$('#takeout-files').files];
  const out = $('#takeout-result');
  if (!files.length) return;
  out.innerHTML = '<p class="muted">讀取中…</p>';
  try {
    const { csvs, others } = await Takeout.inspect(files);
    let html = `<p>找到 <b>${csvs.length}</b> 個 CSV，共 <b>${csvs.reduce((s, c) => s + c.rowCount, 0)}</b> 列。`;
    if (others.length) html += ` 另外有 ${others.length} 個其他檔案。`;
    html += '</p><button id="copy-takeout" class="primary">複製欄位報告</button>'
      + '<p class="muted">欄位報告只有檔名、列數、欄位名稱和每欄有填的列數，不含店名和網址。</p>';
    for (const c of csvs) {
      html += `<div class="tk-file"><h3>${escapeHtml(c.name)}（${c.rowCount} 列）</h3><div class="scroll"><table><tr>`;
      html += c.header.map((h, i) => `<th>${escapeHtml(h)}<br><span class="muted">有填 ${c.filled[i]}</span></th>`).join('');
      html += '</tr>';
      for (const r of c.sample) html += '<tr>' + c.header.map((_, i) => `<td>${escapeHtml((r[i] || '').slice(0, 120))}</td>`).join('') + '</tr>';
      html += '</table></div></div>';
    }
    if (others.length) html += `<p class="muted">其他檔案：${others.map(escapeHtml).join('、')}</p>`;
    out.innerHTML = html;
    $('#copy-takeout').addEventListener('click', () => {
      const lines = [`Takeout 欄位報告（美食一鍵存 v${APP_VERSION}）`, `CSV 數：${csvs.length}`];
      for (const c of csvs) {
        lines.push(`- ${c.name}：${c.rowCount} 列；欄位：${c.header.map((h, i) => `${h}（有填 ${c.filled[i]}）`).join('、')}`);
      }
      if (others.length) lines.push(`其他檔案：${others.join('、')}`);
      copyText(lines.join('\n'));
    });
  } catch (err) {
    out.innerHTML = `<p class="danger">讀不了：${escapeHtml(err.message || err)}</p>`;
  }
}

// ---------- 安裝 ----------
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $('#install-btn').hidden = false;
});
window.addEventListener('appinstalled', () => {
  $('#install-btn').hidden = true;
  flash('安裝好了。之後從主畫面圖示開，分享選單裡也會出現「美食一鍵存」。');
});

// ---------- 啟動 ----------
function init() {
  $('#ver').textContent = 'v' + APP_VERSION;
  if (window.matchMedia('(display-mode: standalone)').matches) $('#installed-note').hidden = false;

  $('#install-btn').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    $('#install-btn').hidden = true;
  });

  $('#share-all').addEventListener('click', async () => {
    const list = await FoodDB.listShares();
    if (!list.length) { flash('還沒有紀錄可以分享。'); return; }
    shareToClaude(fullReport(list), list);
  });

  $('#copy-all').addEventListener('click', async () => {
    const list = await FoodDB.listShares();
    if (!list.length) { flash('還沒有紀錄可以複製。'); return; }
    copyText(fullReport(list));
  });

  // 清除全部要按兩次，避免誤觸
  const clearBtn = $('#clear-all');
  clearBtn.addEventListener('click', async () => {
    if (clearBtn.dataset.armed !== '1') {
      clearBtn.dataset.armed = '1';
      clearBtn.textContent = '再按一次確認清除';
      setTimeout(() => { clearBtn.dataset.armed = ''; clearBtn.textContent = '清除全部'; }, 4000);
      return;
    }
    clearBtn.dataset.armed = '';
    clearBtn.textContent = '清除全部';
    await FoodDB.clearShares();
    flash('已清除全部紀錄。');
    render();
  });

  $('#manual-save').addEventListener('click', saveManual);
  $('#takeout-files').addEventListener('change', inspectTakeout);

  const params = new URLSearchParams(location.search);
  const shared = params.get('shared');
  if (shared) {
    flash('收到分享了 ✓ 下面標橘色的是這一筆。');
    history.replaceState(null, '', location.pathname);
  }
  render(shared || undefined);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch((err) => console.error('SW 註冊失敗', err));
  }
}

init();
