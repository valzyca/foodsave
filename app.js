// 吃喝玩樂地圖 v0.2：分享進來自動分析 → 確認卡 → 標籤分類
const APP_VERSION = '0.3.7';
const DEFAULT_MODEL = 'gemini-3.1-flash-lite';
const DEFAULT_MENU_MODEL = 'gemini-2.5-flash'; // 找菜單要能上網搜尋，免費方案目前只有 2.5 系列可以

const CHANGELOG = [
  ['0.3.7', '2027-01-02', '可以把 Google 地圖清單（例如「我的最愛」）裡的店匯進 App：設定 →「我的清單」選 Takeout 檔，勾「清單裡的店也一起匯入」。每家店會帶清單標籤、Google 地圖連結和你的備註，「我的最愛」裡的店狀態標成「最愛」。已存過的同名店不會重複，只補清單標籤。AI 會在背景補地區、類別、品項；有 Google 地圖金鑰的話也會對到那家店，之後就有店家照片和評分。'],
  ['0.3.6', '2027-01-02', '備份可以直接存到 Google 雲端硬碟：在「設定 → 備份」貼上 Google 登入用的用戶端 ID 後，按「備份到雲端硬碟」就會上傳到「吃喝玩樂地圖備份」資料夾，也能從雲端硬碟選一個備份還原。超過 7 天沒備份，開 App 時會提醒，按一下就備份。'],
  ['0.3.5', '2027-01-02', '備份檔現在包含截圖、封面照（包括你自選的）和菜單，換手機匯入後照片都會回來。錄影分析完就不留在手機，所以備份裡沒有錄影。之前的備份檔一樣可以匯入。'],
  ['0.3.4', '2027-01-02', '收件匣新增「🔍 用關鍵字找店」：只有網址、沒截圖的影片，打店名（可加地區）就能配對。有 Google 地圖金鑰時會列出最多 3 家讓你點選，選好後 AI 依店名補類別和品項，變成一般的確認卡；沒金鑰就只用關鍵字讓 AI 整理。'],
  ['0.3.3', '2027-01-02', '只有網址的影片：提示改成「隨時都可以從相簿補截圖或錄影」，拿掉「3 分鐘內」的說法；「從相簿補截圖或錄影」改成主按鈕。補照片本來就沒有時間限制，補完就會重新分析。'],
  ['0.3.2', '2027-01-01', '修正：在收件匣按「從相簿補截圖或錄影」（或補這支影片的截圖、換封面、讀菜單截圖）選好照片後，有時什麼都沒發生、也沒開始分析。現在選完會先顯示「收到幾個檔案」，存檔失敗也會說原因。'],
  ['0.3.1', '2026-12-30', '版面整理：收件匣每家店收成一行，點開才編輯；看板上方加一排快速篩選；店家頁的菜單收成一區，編輯和刪除移到最下面，沒照片也有頂圖；確認卡可以「＋ 自己加一家店」（AI 沒認出來的），補截圖按鈕移到截圖旁並改名「＋ 補這支影片的截圖」；AI 會幫舊地點重挑乾淨的封面（不動你自選的）；字放大一點、選檔按鈕改中文、設定頁的申請步驟收起來。'],
  ['0.3.0', '2026-12-30', '「地點」改成圖片看板：一家一張照片，點進去才看標籤、菜單、評分和編輯。封面先用 Google 地圖上那家店的照片（店家自己上傳的優先），找不到才用你分享的截圖或錄影，AI 會自動裁出食物或店面、避開文字和介面。每家店可以「換封面」：一鍵開 Google 圖片或 Pinterest 搜尋這家店，挑好的圖存到相簿再選，或貼上圖片網址。'],
  ['0.2.9', '2026-12-30', '已存入的地點可以按「編輯」直接改店名、分店、地址、限時出現時間和標籤；改了店名或地址會重設 Google 對應，請重按「⭐ Google 評分」選一次。收件匣「最近處理過的」也能「＋ 補截圖重新分析」：已存過的店標「已存過」、預設不勾，勾了只會更新那一筆，不會多一筆重複；新找到的店確認後才存入。改過店名後，用原本的店名再存進來也會認得是同一家。'],
  ['0.2.8', '2026-12-30', 'AI 分析完之後也能「＋ 補截圖或錄影」，補上後會連同原本的內容自動重新分析；重新分析時你在卡片上改過的店名、地址、標籤和勾選都會保留，新找到的店加在後面。收件匣卡片也會顯示目前有幾張截圖。'],
  ['0.2.7', '2026-12-28', '吃的喝的統一歸「美食」（原本的甜點、咖啡、飲料、酒吧改記在品項，舊資料自動轉換）。新增「清單」分類：在設定頁選 Google Takeout 匯出檔，就能把你在 Google 地圖建的清單名稱匯進來（也可以手動加），AI 分析時會從這些清單建議歸類，確認卡和編輯標籤時點一下切換。'],
  ['0.2.6', '2026-12-28', '新增 Google 評分和 App 內地圖：每個地點可按「⭐ Google 評分」查星等和評論數，同時對到 Google 地圖上的正確店家，之後「📍 Google 地圖」會直接開到那一家。新增「地圖」分頁，把定位過的地點標在 Google 地圖上，可沿用地點頁的篩選。設定頁新增 Google 地圖金鑰（先用 Demo Key）。依 Google 規定，評分不存檔、每次開 App 按了才查，位置 30 天後重查。'],
  ['0.2.5', '2026-12-28', 'App 改名「吃喝玩樂地圖」。AI 除了吃喝，也會找出景點、親子、玩樂體驗、展覽、溫泉等地點，類別多了親子、玩樂體驗、展覽、溫泉；非餐飲地點的「品項」改記玩法或亮點，也不會出現菜單按鈕。網址和已存的資料都不變。'],
  ['0.2.4', '2026-12-28', '菜單：每家店多了「🔍 搜菜單」（用 Google 搜尋店名＋地區＋菜單）、「🤖 AI 找菜單」（Gemini 上網找官網或點餐平台的菜單，附來源連結和查詢日期）、「📷 讀菜單截圖」（在 Google 地圖看到菜單照片時截圖，AI 抄成文字）。設定頁可另外選找菜單用的模型。'],
  ['0.2.3', '2026-12-28', '收件匣每一筆都有「影片網址」欄：從分享選單進來會自動帶入；只有截圖的那筆可以按「貼上」一鍵貼剪貼簿的網址，存店時會連到這個網址。'],
  ['0.2.2', '2026-12-26', '確認卡每家店都加上「📍 Google 地圖」按鈕，存入前就能用店名＋地址開 Google 地圖核對；地點頁的按鈕改成同樣樣式。'],
  ['0.2.1', '2026-12-26', '新增「時段」標籤：早餐、午餐、晚餐、宵夜、點心，AI 會先建議，確認卡和編輯標籤時點一下就能切換。AI 會盡量推測情境和價位。'],
  ['0.2.0', '2026-12-21', '分享進來自動交給 Gemini 分析截圖、螢幕錄影和 YouTube 影片，列出影片裡的每一家店和建議標籤；確認卡可以勾店、改標籤，確認後自動歸類，每家店都連回原影片。新增地點、標籤、設定三個分頁；分享連結後 3 分鐘內再分享截圖或錄影會合成同一筆；連結自動去掉追蹤參數；備份匯出匯入。'],
  ['0.1.1', '2026-12-21', '新增「分享全部給 Claude」和每筆的「分享這筆」。'],
  ['0.1.0', '2026-12-19', '第一版分享實測頁：記錄各平台分享時帶進來的內容、手動貼上、複製報告、讀 Takeout 欄位、離線可開。'],
];

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};

// ---------- 共用小工具 ----------
const PLATFORMS = [
  { key: 'ig', name: 'IG', re: /(^|\.)instagram\.com$|(^|\.)instagr\.am$/, needsMedia: true },
  { key: 'tiktok', name: 'TikTok', re: /(^|\.)tiktok\.com$/, needsMedia: true },
  { key: 'youtube', name: 'YouTube', re: /(^|\.)youtube\.com$|(^|\.)youtu\.be$/, needsMedia: false },
  { key: 'fb', name: 'Facebook', re: /(^|\.)facebook\.com$|(^|\.)fb\.watch$|(^|\.)fb\.com$/, needsMedia: true },
  { key: 'threads', name: 'Threads', re: /(^|\.)threads\.(net|com)$/, needsMedia: true },
  { key: 'xhs', name: '小紅書', re: /(^|\.)xiaohongshu\.com$|(^|\.)xhslink\.com$/, needsMedia: true },
  { key: 'douyin', name: '抖音', re: /(^|\.)douyin\.com$|(^|\.)iesdouyin\.com$/, needsMedia: true },
  { key: 'gmaps', name: 'Google 地圖', re: /^maps\.app\.goo\.gl$|^goo\.gl$|(^|\.)google\.[a-z.]+$/, needsMedia: true },
];
const TRACKING = /^(utm_\w+|igsh|igshid|dmpr|si|fbclid|gclid|mibextid|is_from_webapp|sender_device|share_\w+|_r|_t|xsec_\w+|feature|pp)$/i;

const FoodUtil = {
  extractUrls(str) {
    if (!str) return [];
    const m = str.match(/https?:\/\/[^\s<>"'，。、）)】]+/g) || [];
    return [...new Set(m)];
  },
  allUrls(rec) {
    const f = rec.fields || {};
    const list = [];
    if (f.url) { const u = FoodUtil.extractUrls(f.url); list.push(...(u.length ? u : [f.url.trim()])); }
    list.push(...FoodUtil.extractUrls(f.text), ...FoodUtil.extractUrls(f.title));
    return [...new Set(list)];
  },
  cleanUrl(u) {
    try {
      const url = new URL(u);
      for (const k of [...url.searchParams.keys()]) if (TRACKING.test(k)) url.searchParams.delete(k);
      return url.toString().replace(/\?$/, '');
    } catch (_) { return u; }
  },
  platformOf(rec) {
    for (const u of FoodUtil.allUrls(rec)) {
      try {
        const host = new URL(u).hostname.toLowerCase();
        const p = PLATFORMS.find((p) => p.re.test(host));
        return p || { key: 'other', name: host.replace(/^www\./, ''), needsMedia: true };
      } catch (_) { /* 不是網址 */ }
    }
    return null;
  },
  hasMedia(rec) {
    return (rec.files || []).some((f) => f.blob && /^(image|video)\//.test(f.type || f.blob.type || ''));
  },
};
window.FoodUtil = FoodUtil;

function fmtTime(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function fmtSize(n) {
  if (n == null) return '';
  if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + ' KB';
  return (n / 1024 / 1024).toFixed(1) + ' MB';
}
function flash(msg, ms = 4000) {
  const el = $('#flash');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(flash.t);
  flash.t = setTimeout(() => { el.hidden = true; }, ms);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); } catch (_) {
    const ta = h('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  flash('已複製。');
}
// 刪除類按鈕：按一次變「再按一次確認」
function confirmButton(label, onConfirm, cls = 'danger') {
  const b = h('button', { class: cls, text: label });
  b.addEventListener('click', () => {
    if (b.dataset.armed === '1') { b.dataset.armed = ''; onConfirm(); return; }
    b.dataset.armed = '1'; b.textContent = '再按一次確認';
    setTimeout(() => { b.dataset.armed = ''; b.textContent = label; }, 4000);
  });
  return b;
}

// ---------- 標籤 ----------
const TAG_GROUPS = [
  ['list', '清單'], ['region', '地區'], ['category', '類別'], ['meal', '時段'], ['item', '品項／亮點'], ['scene', '情境'], ['price', '價位'], ['status', '狀態'], ['source', '來源'],
];
const TAG_LABEL = Object.fromEntries(TAG_GROUPS);
const STATUSES = ['想去', '去過', '最愛'];
const MEALS = ['早餐', '午餐', '晚餐', '宵夜', '點心'];
let MY_LISTS = []; // 從 Google 地圖匯入的清單名稱
const OLD_FOOD_CATEGORIES = ['甜點', '咖啡', '飲料', '酒吧'];

function emptyTags() { return Object.fromEntries(TAG_GROUPS.map(([g]) => [g, []])); }
function uniq(arr) { return [...new Set(arr.map((s) => String(s || '').trim()).filter(Boolean))]; }

function draftFromAI(p, share) {
  const platform = FoodUtil.platformOf(share);
  const tags = emptyTags();
  tags.region = uniq([p.country, p.city, p.district]);
  tags.category = uniq([p.category]);
  tags.meal = MEALS.filter((m) => (p.meals || []).includes(m));
  tags.list = MY_LISTS.filter((l) => (p.lists || []).includes(l));
  tags.item = uniq(p.items || []);
  tags.scene = uniq(p.scenes || []);
  tags.price = p.price && p.price !== '不確定' ? [p.price] : [];
  tags.status = ['想去'];
  tags.source = uniq([platform && platform.name, share.ai && share.ai.creator]);
  return {
    checked: (p.confidence == null ? 1 : p.confidence) >= 0.5,
    aliases: uniq([p.name]),
    name: p.name || '', branch: p.branch || '', address: p.address || '', phone: p.phone || '',
    eventTime: p.eventTime || '', evidence: p.evidence || '', confidence: p.confidence,
    tags,
  };
}

// 可編輯的標籤區：點 × 刪除，下面可以新增
function tagEditor(tags, onChange, { groups = TAG_GROUPS.filter(([g]) => g !== 'status'), hideEmpty = true } = {}) {
  const box = h('div', { class: 'tag-editor' });
  const draw = () => {
    box.innerHTML = '';
    for (const [g, label] of groups) {
      const row = h('div', { class: 'tag-row' }, h('span', { class: 'tag-group', text: label }));
      if (g === 'meal' || g === 'list') {
        // 時段固定五個、清單來自 Google 地圖：點一下切換
        const options = g === 'meal' ? MEALS : uniq([...MY_LISTS, ...(tags.list || [])]);
        if (g === 'list' && !options.length) continue;
        for (const m of options) {
          const on = (tags[g] || []).includes(m);
          row.append(h('button', { class: 'chip tag-' + g + (on ? '' : ' off'), 'aria-pressed': on ? 'true' : 'false', text: m, onclick: () => {
            const cur = tags[g] || [];
            tags[g] = options.filter((x) => (x === m ? !on : cur.includes(x)));
            onChange(g); draw();
          } }));
        }
        box.append(row);
        continue;
      }
      if (hideEmpty && !(tags[g] || []).length) continue;
      for (const v of tags[g] || []) {
        row.append(h('span', { class: 'chip tag-' + g }, v,
          h('button', { class: 'x', 'aria-label': '刪除 ' + v, text: '×', onclick: () => { tags[g] = tags[g].filter((x) => x !== v); onChange(g); draw(); } })));
      }
      box.append(row);
    }
    const sel = h('select', {}, ...groups.filter(([g]) => g !== 'meal' && g !== 'list').map(([g, l]) => h('option', { value: g, text: l })));
    sel.value = 'scene';
    const input = h('input', { placeholder: '新增標籤', enterkeyhint: 'done' });
    const add = () => {
      const v = input.value.trim();
      if (!v) return;
      tags[sel.value] = uniq([...(tags[sel.value] || []), ...v.split(/[,，、\s]+/)]);
      input.value = '';
      onChange(sel.value); draw();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    box.append(h('div', { class: 'tag-add' }, sel, input, h('button', { text: '加', onclick: add })));
  };
  draw();
  return box;
}

// ---------- 收件匣 ----------
const progress = new Map(); // shareId → 進度文字（只在畫面上）
let processing = false;

const STATUS_TEXT = {
  'new': '等待分析', 'analyzing': '分析中', 'need-media': '需要截圖或錄影', 'review': '請確認', 'error': '分析失敗', 'done': '已存', 'skipped': '已略過',
};

async function settings() {
  return {
    key: await FoodDB.getSetting('geminiKey', ''),
    model: await FoodDB.getSetting('geminiModel', DEFAULT_MODEL),
    auto: await FoodDB.getSetting('autoAnalyze', true),
    menuModel: await FoodDB.getSetting('menuModel', DEFAULT_MENU_MODEL),
    mapsKey: await FoodDB.getSetting('mapsKey', ''),
  };
}

async function processQueue() {
  if (processing) return;
  processing = true;
  try {
    const s = await settings();
    $('#key-warning').hidden = !!s.key;
    const list = (await FoodDB.listShares()).reverse();
    for (const share of list) {
      if (share.status !== 'new') continue;
      const platform = FoodUtil.platformOf(share);
      const canAnalyze = FoodUtil.hasMedia(share) || (platform && platform.key === 'youtube');
      if (!canAnalyze) {
        share.status = 'need-media';
        await FoodDB.putShare(share);
        continue;
      }
      if (s.key && s.auto) await analyzeShare(share.id);
    }
  } finally {
    processing = false;
    renderInbox();
  }
}

async function analyzeShare(id, { force } = {}) {
  const share = await FoodDB.getShare(id);
  if (!share) return;
  const s = await settings();
  if (!s.key) { flash('請先到「設定」輸入 Gemini 金鑰。'); go('settings'); return; }
  share.status = 'analyzing';
  share.error = null;
  await FoodDB.putShare(share);
  progress.set(id, 'AI 分析中…');
  renderInbox();
  try {
    const out = await FoodAI.analyze(share, {
      key: s.key, model: s.model, lists: MY_LISTS,
      onStatus: (t) => { progress.set(id, t); const el = $(`[data-share="${id}"] .progress`); if (el) el.textContent = t; },
    });
    share.ai = out;
    const fresh = out.places.map((p) => draftFromAI(p, share));
    // 封面照：照 AI 標的位置從截圖裁切、或從錄影擷取畫面（錄影要在刪掉前做）
    progress.set(id, '準備封面照…');
    for (const [i, p] of out.places.entries()) {
      const fi = p.photoMedia != null && p.photoMedia >= 0 ? (out.mediaFiles || [])[p.photoMedia] : undefined;
      let file = fi != null ? share.files[fi] : null;
      let box = p.photoBox;
      // AI 說沒有合適畫面（-1）就不放，免得放到不相干的圖；AI 沒回答這欄才退回第一張截圖
      if (p.photoMedia === -1) file = null;
      else if (!file || !file.blob) { file = (share.files || []).find((f) => f.blob && /^image\//.test(f.type || '')); box = null; }
      fresh[i].ownPhoto = file ? await FoodPhotos.coverFrom(file, box, p.photoTime) : null;
      fresh[i].ownPhotoAI = true;
    }
    if (share.keyword && share.keyword.google) {
      const g = share.keyword.google;
      const d = fresh.find((x) => sameName([x.name, ...(x.aliases || [])], g.name)) || fresh[0];
      if (d) { d.google = g; d.aliases = uniq([...(d.aliases || []), g.name, share.keyword.text]); if (!d.address) d.address = g.address; }
      else fresh.push(Object.assign(draftFromAI({ name: g.name, address: g.address, confidence: 1 }, share), { google: g }));
    }
    share.drafts = mergeDrafts(share.drafts || [], fresh);
    share.status = 'review';
    // 錄影分析完就不留檔案（只記資訊），截圖保留
    for (const f of share.files || []) {
      if (f.blob && /^video\//.test(f.type || '')) { f.blob = null; f.dropped = true; }
    }
  } catch (err) {
    share.status = 'error';
    share.error = String((err && err.message) || err);
  }
  progress.delete(id);
  share.updatedAt = new Date().toISOString();
  await FoodDB.putShare(share);
  if (force) renderInbox();
}

// 重新分析時保留使用者在卡片上改過的內容：同一家店用舊的（補上新標籤），舊的沒再出現也留著
function mergeDrafts(oldDrafts, newDrafts) {
  if (!oldDrafts.length) return newDrafts;
  oldDrafts.forEach((o) => { o.isNew = false; });
  const result = [];
  const used = new Set();
  for (const nd of newDrafts) {
    const od = oldDrafts.find((o, i) => !used.has(i) && sameName([o.name, ...(o.aliases || [])], nd.name));
    if (od) {
      used.add(oldDrafts.indexOf(od));
      for (const [g] of TAG_GROUPS) {
        // 使用者刪掉的標籤不要又跑回來：只補新的群組內容到原本是空的群組
        if (!(od.touched || []).includes(g) && !(od.tags[g] || []).length && (nd.tags[g] || []).length) od.tags[g] = nd.tags[g];
      }
      if (!od.address && nd.address) od.address = nd.address;
      if (!od.branch && nd.branch) od.branch = nd.branch;
      if (!od.eventTime && nd.eventTime) od.eventTime = nd.eventTime;
      od.aliases = uniq([...(od.aliases || []), ...(nd.aliases || [])]);
      if (!od.google && nd.google) od.google = nd.google;
      if (!od.ownPhoto && nd.ownPhoto) { od.ownPhoto = nd.ownPhoto; od.ownPhotoAI = true; }
      result.push(od);
    } else {
      nd.isNew = true;
      result.push(nd);
    }
  }
  oldDrafts.forEach((o, i) => { if (!used.has(i)) result.push(o); });
  return result;
}

async function confirmShare(share) {
  if ((share.drafts || []).some((d) => d.checked && !d.name.trim())) { flash('有勾選的店還沒填店名，請填好或取消勾選。'); return; }
  const chosen = (share.drafts || []).filter((d) => d.checked && d.name.trim());
  if (!chosen.length) { flash('請至少勾一家，或按「略過」。'); return; }
  const places = await FoodDB.listPlaces();
  const ids = [];
  for (const d of chosen) {
    const p = await upsertPlace(places, d, share);
    d.savedId = p.id;
    ids.push(p.id);
  }
  share.status = 'done';
  share.savedPlaceIds = uniq([...(share.reopened ? share.savedPlaceIds || [] : []), ...ids]);
  share.reopened = false;
  share.updatedAt = new Date().toISOString();
  await FoodDB.putShare(share);
  flash(`已存 ${chosen.length} 家，到「地點」可以看到。`);
  renderAll();
}

function normName(s) { return String(s || '').replace(/[\s()（）［］\[\]・·]/g, '').toLowerCase(); }
function sameName(names, name) { const n = normName(name); return !!n && names.some((x) => normName(x) === n); }

async function upsertPlace(places, d, share) {
  const platform = FoodUtil.platformOf(share);
  const urls = FoodUtil.allUrls(share).map(FoodUtil.cleanUrl);
  const source = {
    shareId: share.id,
    url: urls[0] || '',
    platform: platform ? platform.name : '截圖',
    creator: (share.ai && share.ai.creator) || '',
    summary: (share.ai && share.ai.summary) || '',
    savedAt: new Date().toISOString(),
  };
  const district = (d.tags.region || [])[2] || '';
  const byId = d.alreadySaved ? places.find((p) => p.id === d.alreadySaved) : null;
  const found = byId || places.find((p) => sameName([p.name, ...(p.aliases || [])], d.name)
    && (!p.branch || !d.branch || normName(p.branch) === normName(d.branch))
    && (!district || !(p.tags.region || [])[2] || (p.tags.region || [])[2] === district));
  const now = new Date().toISOString();
  if (found) {
    for (const [g] of TAG_GROUPS) found.tags[g] = uniq([...(found.tags[g] || []), ...(d.tags[g] || [])]);
    if (!found.address && d.address) found.address = d.address;
    if (!(found.google && found.google.placeId) && d.google) found.google = d.google;
    if (!found.branch && d.branch) found.branch = d.branch;
    if (d.eventTime) found.eventTime = d.eventTime;
    if ((!found.ownPhoto || !found.ownPhotoAI) && d.ownPhoto) { found.ownPhoto = d.ownPhoto; found.ownPhotoAI = !!d.ownPhotoAI; }
    if (byId) { found.name = d.name.trim() || found.name; found.branch = d.branch.trim(); found.address = d.address.trim(); }
    found.aliases = uniq([...(found.aliases || []), ...(d.aliases || []), d.name]);
    if (!found.sources.some((s) => s.shareId === share.id)) found.sources.push(source);
    found.updatedAt = now;
    await FoodDB.putPlace(found);
    return found;
  }
  const p = {
    id: FoodDB.newId(), name: d.name.trim(), branch: d.branch.trim(), address: d.address.trim(), phone: d.phone || '',
    eventTime: d.eventTime || '', tags: JSON.parse(JSON.stringify(d.tags)), note: '', sources: [source], createdAt: now, updatedAt: now,
    aliases: uniq([d.name, ...(d.aliases || [])]),
    ownPhoto: d.ownPhoto || null,
    ownPhotoAI: !!d.ownPhotoAI,
    google: d.google || undefined,
  };
  if (!p.tags.status.length) p.tags.status = ['想去'];
  places.push(p);
  await FoodDB.putPlace(p);
  return p;
}

const objectUrls = [];
function blobUrl(b) { const u = URL.createObjectURL(b); objectUrls.push(u); return u; }

async function renderInbox() {
  objectUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  const list = await FoodDB.listShares();
  const open = list.filter((s) => !['done', 'skipped'].includes(s.status));
  const closed = list.filter((s) => ['done', 'skipped'].includes(s.status)).slice(0, 15);
  const n = $('#inbox-n');
  const pending = open.filter((s) => s.status !== 'analyzing').length;
  n.hidden = !pending; n.textContent = pending;

  const box = $('#inbox-list');
  box.innerHTML = '';
  if (!open.length) {
    box.append(h('div', { class: 'card empty' },
      h('p', { text: '沒有待處理的分享。' }),
      h('p', { class: 'muted', text: '在 IG、TikTok、YouTube 等 App 看到好吃好玩的影片時按「分享」→「吃喝玩樂地圖」。IG 和 Threads 只會傳網址，請接著再分享一張展開貼文說明的截圖，或一段螢幕錄影。' })));
  }
  for (const s of open) box.append(shareCard(s));
  if (closed.length) {
    const det = h('details', { class: 'card closed-list' }, h('summary', { text: `最近處理過的（${closed.length}）` }));
    for (const s of closed) det.append(shareCard(s, true));
    box.append(det);
  }
}

function shareCard(share, compact) {
  const platform = FoodUtil.platformOf(share);
  const urls = FoodUtil.allUrls(share).map(FoodUtil.cleanUrl);
  const card = h('article', { class: 'card share st-' + share.status, 'data-share': share.id });
  card.append(h('div', { class: 'share-head' },
    h('span', { class: 'badge p-' + (platform ? platform.key : 'image'), text: platform ? platform.name : '截圖／錄影' }),
    h('span', { class: 'state', text: STATUS_TEXT[share.status] || share.status }),
    (share.files || []).length ? h('span', { class: 'muted', text: `🖼 ${(share.files || []).length}` }) : null,
    h('time', { class: 'muted', text: fmtTime(share.receivedAt) })));

  if (compact) {
    if (urls.length) card.append(h('div', { class: 'links' }, ...urls.map((u) => h('a', { href: u, target: '_blank', rel: 'noopener', text: u }))));
  } else {
    card.append(urlField(share, urls));
  }
  const files = share.files || [];
  if (files.length && !compact) {
    const fb = h('div', { class: 'files' });
    for (const f of files) {
      if (f.blob && /^image\//.test(f.type || '')) fb.append(h('img', { src: blobUrl(f.blob), alt: '截圖', loading: 'lazy' }));
      else fb.append(h('span', { class: 'file-meta', text: `${/^video\//.test(f.type || '') ? '🎬 錄影' : '檔案'} ${fmtSize(f.size)}${f.dropped ? '（已分析，未保留）' : ''}` }));
    }
    card.append(fb);
  }
  if (!compact && ['review', 'error', 'new'].includes(share.status)) {
    card.append(h('button', { class: 'add-media', text: '＋ 補這支影片的截圖', onclick: () => pickMediaFor(share) }));
  }

  const actions = h('div', { class: 'actions small' });
  if (compact) {
    if (share.status === 'done') card.append(h('p', { class: 'muted', text: `存了 ${(share.savedPlaceIds || []).length} 家。${share.ai && share.ai.summary ? share.ai.summary : ''}` }));
    actions.append(h('button', { text: '＋ 補這支影片的截圖', onclick: () => pickMediaFor(share) }));
    actions.append(confirmButton('刪除', async () => { await FoodDB.deleteShare(share.id); renderInbox(); }));
    card.append(actions);
    return card;
  }

  if (share.status === 'analyzing') {
    card.append(h('p', { class: 'progress', text: progress.get(share.id) || 'AI 分析中…' }));
  } else if (share.status === 'need-media') {
    card.append(h('p', { class: 'hint', text: `${platform ? platform.name : '這個平台'} 只傳來網址，AI 看不到影片內容。隨時都可以按下面「從相簿補截圖或錄影」，選展開貼文說明的截圖或螢幕錄影，補完就會開始分析。` }));
    card.append(h('p', { class: 'kw-label', text: '或是知道店名？用關鍵字找店：' }), keywordFinder(share));
    actions.append(h('button', { class: 'primary', text: '從相簿補截圖或錄影', onclick: () => pickMediaFor(share) }));
    actions.append(h('button', { text: '只用網址分析', onclick: () => analyzeShare(share.id, { force: true }) }));
  } else if (share.status === 'new') {
    actions.append(h('button', { class: 'primary', text: '開始分析', onclick: () => analyzeShare(share.id, { force: true }) }));
  } else if (share.status === 'error') {
    card.append(h('p', { class: 'error', text: share.error || '分析失敗' }));
    actions.append(h('button', { class: 'primary', text: '重新分析', onclick: () => analyzeShare(share.id, { force: true }) }));
  } else if (share.status === 'review') {
    card.append(reviewBlock(share));
    if (!(share.drafts || []).length) card.append(h('p', { class: 'kw-label', text: '🔍 用關鍵字找店：' }), keywordFinder(share));
  }
  if (share.status === 'error' || share.status === 'new') card.append(h('p', { class: 'kw-label', text: '🔍 或用關鍵字找店：' }), keywordFinder(share));

  if (share.status === 'review') {
    actions.append(h('button', { class: 'primary', text: '存入勾選的店', onclick: () => confirmShare(share) }));
    actions.append(h('button', { text: '重新分析', onclick: () => analyzeShare(share.id, { force: true }) }));
  }
  if (share.status !== 'analyzing') {
    actions.append(h('button', { text: '略過', onclick: async () => { share.status = 'skipped'; await FoodDB.putShare(share); renderInbox(); } }));
    actions.append(confirmButton('刪除', async () => { await FoodDB.deleteShare(share.id); renderInbox(); }));
  }
  card.append(actions);

  const raw = h('details', { class: 'raw' }, h('summary', { text: '原始分享內容' }),
    h('pre', { text: rawReport(share) }),
    h('button', { text: '複製', onclick: () => copyText(rawReport(share)) }));
  card.append(raw);
  return card;
}

// 影片網址欄：從分享選單進來會自動帶入；只有截圖時可以一鍵貼上
function urlField(share, urls) {
  const input = h('input', { type: 'url', value: urls[0] || '', placeholder: '影片網址（從分享選單進來會自動帶入）', inputmode: 'url' });
  const open = h('a', { class: 'button-like', target: '_blank', rel: 'noopener', text: '開啟' });
  const sync = () => { open.href = input.value || '#'; open.hidden = !input.value; };
  const save = async (v) => {
    const u = FoodUtil.extractUrls(v)[0] || v.trim();
    input.value = u ? FoodUtil.cleanUrl(u) : '';
    share.fields = Object.assign({}, share.fields, { url: input.value });
    // 換網址時把文字裡的舊網址拿掉，避免兩個網址混在一起
    if (share.fields.text) share.fields.text = share.fields.text.replace(/https?:\/\/\S+/g, '').trim();
    share.updatedAt = new Date().toISOString();
    await FoodDB.putShare(share);
    sync();
    renderInbox();
  };
  input.addEventListener('change', () => save(input.value));
  const paste = h('button', { text: '貼上', onclick: async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (!FoodUtil.extractUrls(t).length) { flash('剪貼簿裡沒有網址。'); return; }
      save(t);
    } catch (_) { input.focus(); flash('無法讀剪貼簿，請長按欄位貼上。'); }
  } });
  sync();
  return h('div', { class: 'url-field' },
    h('label', { class: 'muted', text: urls.length ? '影片網址（已自動帶入）' : '影片網址（這筆沒有網址，可以貼上）' }),
    h('div', { class: 'url-row' }, input, paste, open));
}

function rawReport(share) {
  const f = share.fields || {};
  const lines = [`收到：${share.receivedAt}（${share.via === 'manual' ? '手動加入' : '分享選單'}${share.mergedCount ? `，合併 ${share.mergedCount} 次分享` : ''}）`];
  for (const k of ['title', 'text', 'url']) lines.push(`${k}：${f[k] ? JSON.stringify(f[k]) : '（沒有）'}`);
  for (const x of share.files || []) lines.push(`檔案：${x.name || ''}（${x.type || '未知'}，${fmtSize(x.size)}）`);
  if (share.ai) {
    lines.push(`AI 模型：${share.ai.model}`);
    if (share.ai.usage) lines.push(`用量：輸入 ${share.ai.usage.promptTokenCount || '?'} token，輸出 ${share.ai.usage.candidatesTokenCount || '?'} token`);
  }
  if (share.error) lines.push('錯誤：' + share.error);
  return lines.join('\n');
}

function reviewBlock(share) {
  const ai = share.ai || {};
  const wrap = h('div', { class: 'review' });
  if (ai.summary) wrap.append(h('p', { class: 'summary', text: ai.summary }));
  share.drafts = share.drafts || [];
  if (!share.drafts.length) {
    wrap.append(h('p', { class: 'hint', text: (ai.needMore || 'AI 沒找到店家。') + ' 可以按上面「＋ 補這支影片的截圖」補一張看得到招牌或店名的畫面，或按下面「＋ 自己加一家店」。' }));
  } else if (ai.needMore) wrap.append(h('p', { class: 'muted', text: '提醒：' + ai.needMore }));
  const save = () => FoodDB.putShare(share);
  share.drafts.forEach((d) => {
    const cand = h('div', { class: 'cand' + (d.checked ? '' : ' off') + (d.open ? ' open' : '') });
    const cb = h('input', { type: 'checkbox', 'aria-label': '存這家' });
    cb.checked = d.checked;
    cb.addEventListener('change', () => { d.checked = cb.checked; cand.classList.toggle('off', !d.checked); save(); });
    const field = (key, ph) => {
      const i = h('input', { value: d[key] || '', placeholder: ph });
      if (d.manual && key === 'name' && !d.name) setTimeout(() => i.focus(), 50);
      i.addEventListener('change', () => {
        d[key] = i.value; if (d.manual && key === 'name') d.aliases = uniq([i.value]);
        save(); line.querySelector('b').textContent = (d.name + (d.branch ? ' ' + d.branch : '')) || '（還沒填店名）';
      });
      return h('label', { class: 'field' }, ph + (d.manual && key === 'name' ? '（必填）' : ''), i);
    };
    const thumb = d.ownPhoto ? h('img', { class: 'cand-thumb', src: blobUrl(d.ownPhoto), alt: '' })
      : h('div', { class: 'cand-thumb ph', text: CAT_EMOJI[(d.tags.category || [])[0]] || '📍' });
    const sub = [(d.tags.region || []).slice(-1)[0], (d.tags.category || [])[0], ...(d.tags.item || []).slice(0, 2)].filter(Boolean).join('・');
    const body = h('div', { class: 'cand-body' });
    const line = h('div', { class: 'cand-line' }, cb, thumb,
      h('button', { class: 'cand-main', 'aria-expanded': d.open ? 'true' : 'false', onclick: () => {
        d.open = !d.open; cand.classList.toggle('open', d.open);
        line.querySelector('.cand-main').setAttribute('aria-expanded', d.open ? 'true' : 'false');
        if (d.open && !body.firstChild) fill();
      } },
        h('b', { text: d.name + (d.branch ? ' ' + d.branch : '') }),
        h('span', { class: 'cand-sub' }, sub,
          d.confidence != null && d.confidence < 0.7 ? h('span', { class: 'low', text: '不太確定' }) : null,
          d.isNew ? h('span', { class: 'new-badge', text: '新找到' }) : null,
          d.alreadySaved ? h('span', { class: 'saved-badge', text: '已存過' }) : null),
        h('span', { class: 'chev', 'aria-hidden': 'true', text: '›' })));
    const fill = () => {
      body.append(h('div', { class: 'grid2' }, field('name', '店名'), field('branch', '分店')), field('address', '地址'));
      if (d.alreadySaved) body.append(h('p', { class: 'muted', text: '這家已經存過，勾起來會更新那一筆。' }));
      if (d.eventTime) body.append(h('div', { class: 'event' }, field('eventTime', '限時出現')));
      if (d.evidence) body.append(h('p', { class: 'muted', text: '依據：' + d.evidence }));
      body.append(tagEditor(d.tags, (g) => { if (g) d.touched = uniq([...(d.touched || []), g]); save(); }, { hideEmpty: true }));
      body.append(h('div', { class: 'actions small' },
        h('a', { class: 'button-like map-btn', href: mapsUrl(d), target: '_blank', rel: 'noopener', text: '📍 在 Google 地圖確認',
          onclick: (e) => { e.currentTarget.href = mapsUrl(d); } }),
        d.manual ? h('button', { class: 'quiet', text: '移除這家', onclick: () => { share.drafts = share.drafts.filter((x) => x !== d); FoodDB.putShare(share).then(renderInbox); } }) : null));
    };
    if (d.open) fill();
    cand.append(line, body);
    if (d.manual && !d.name) line.querySelector('b').textContent = '（還沒填店名）';
    wrap.append(cand);
  });
  wrap.append(h('button', { class: 'add-place', text: '＋ 自己加一家店', onclick: () => {
    const platform = FoodUtil.platformOf(share);
    const tags = emptyTags();
    const other = share.drafts[0];
    tags.region = other ? [...(other.tags.region || [])] : [];
    tags.status = ['想去'];
    tags.source = uniq([platform && platform.name, share.ai && share.ai.creator]);
    share.drafts.push({ manual: true, checked: true, open: true, isNew: false, aliases: [], name: '', branch: '', address: '', phone: '', eventTime: '', evidence: '', tags,
      touched: TAG_GROUPS.map(([g]) => g) });
    FoodDB.putShare(share).then(renderInbox);
  } }));
  return wrap;
}

// 選檔：input 一定要掛在頁面上。沒掛上去的話，Android 開相簿的這段時間
// Chrome 可能把它回收，選完照片就什麼都沒發生（v0.3.1 的問題）。
function pickFiles(accept, multiple, onFiles) {
  const input = h('input', { type: 'file', accept, class: 'picker-hidden' });
  input.multiple = !!multiple;
  document.body.append(input);
  input.addEventListener('change', async () => {
    const files = [...input.files];
    input.remove();
    if (!files.length) return;
    try { await onFiles(files); } catch (err) { console.error(err); flash('✗ 加入檔案失敗：' + ((err && err.message) || err), 6000); }
  }, { once: true });
  input.addEventListener('cancel', () => input.remove(), { once: true });
  input.click();
}

// 🔍 用關鍵字找店：沒有截圖時，打店名（可加地區）配對
function keywordFinder(share) {
  const box = h('div', { class: 'kw-box' });
  const input = h('input', { type: 'search', placeholder: '店名或「店名 地區」，例如 無名飯糰 八德', enterkeyhint: 'search', value: (share.keyword && share.keyword.text) || '' });
  const out = h('div', { class: 'kw-results' });
  const use = async (text, google) => {
    const sh = (await FoodDB.getShare(share.id)) || share;
    sh.keyword = { text, google: google ? { placeId: google.placeId, mapsUri: google.mapsUri, name: google.name, address: google.address, location: google.location, locationAt: google.location ? new Date().toISOString() : null } : null };
    await FoodDB.putShare(sh);
    flash('配對好了，AI 整理資料中…');
    analyzeShare(sh.id, { force: true });
  };
  const run = async () => {
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    const s = await settings();
    if (!s.key) { flash('請先到「設定」輸入 Gemini 金鑰。'); return; }
    if (!s.mapsKey) { use(text, null); return; }
    out.innerHTML = '';
    out.append(h('p', { class: 'progress', text: '在 Google 地圖找…' }));
    let list = [];
    try { list = await FoodMaps.search({ name: text }, s.mapsKey); }
    catch (err) { out.innerHTML = ''; out.append(h('p', { class: 'error', text: '✗ ' + err.message })); }
    out.innerHTML = '';
    if (!list.length) out.append(h('p', { class: 'muted', text: 'Google 地圖找不到，可以換個關鍵字，或直接用關鍵字讓 AI 整理。' }));
    else out.append(h('p', { class: 'muted', text: '是哪一家？點一下就配對：' }));
    for (const c of list) {
      out.append(h('button', { class: 'kw-cand', onclick: () => use(text, c) },
        h('b', { text: c.name }), h('span', { text: c.address }),
        c.rating != null ? h('span', { class: 'muted', text: `★ ${c.rating.toFixed(1)}（${c.count.toLocaleString()}）` }) : null));
    }
    out.append(h('button', { class: 'quiet', text: list.length ? '都不是，直接用「' + text + '」' : '直接用「' + text + '」', onclick: () => use(text, null) }));
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
  box.append(h('div', { class: 'url-row' }, input, h('button', { class: 'primary', 'aria-label': '搜尋', text: '🔍 找店', onclick: run })), out);
  return box;
}

function pickMediaFor(share) {
  pickFiles('image/*,video/*', true, async (files) => {
    flash(`收到 ${files.length} 個檔案，存檔中…`);
    share = (await FoodDB.getShare(share.id)) || share;
    share.files = (share.files || []).concat(files.map((f) => ({ field: 'manual', name: f.name, type: f.type, size: f.size, blob: f })));
    if (share.status === 'done' || share.status === 'skipped') await reopenShare(share);
    share.status = 'new';
    share.updatedAt = new Date().toISOString();
    await FoodDB.putShare(share);
    flash(`已補上 ${files.length} 個檔案，重新分析中。你改過的內容會保留。`);
    const s = await settings();
    renderInbox();
    if (s.key && !s.auto) analyzeShare(share.id, { force: true }); else processQueue();
  });
}

// 已處理過的影片再補截圖：已存的店改用地點現在的資料，標「已存過」、預設不勾
async function reopenShare(share) {
  const places = await FoodDB.listPlaces();
  for (const d of share.drafts || []) {
    const p = d.savedId && places.find((x) => x.id === d.savedId);
    if (p) {
      Object.assign(d, {
        name: p.name, branch: p.branch || '', address: p.address || '', eventTime: p.eventTime || '',
        tags: JSON.parse(JSON.stringify(p.tags)), alreadySaved: p.id, checked: false, isNew: false,
        aliases: uniq([...(d.aliases || []), ...(p.aliases || []), p.name]),
        touched: TAG_GROUPS.map(([g]) => g),
      });
    } else if (d.savedId) {
      d.savedId = null; // 那一筆已經刪掉了
    }
  }
  share.reopened = true;
}

async function saveManual() {
  const text = $('#manual-text').value.trim();
  const picked = [...$('#manual-files').files];
  if (!text && !picked.length) { flash('先貼上連結或選一張截圖。'); return; }
  await FoodDB.addShare({
    receivedAt: new Date().toISOString(),
    via: 'manual',
    fields: text ? { text } : {},
    files: picked.map((f) => ({ field: 'manual', name: f.name, type: f.type, size: f.size, blob: f })),
  });
  $('#manual-text').value = '';
  $('#manual-files').value = '';
  processQueue();
}

// ---------- 地點 ----------
let filters = []; // [{g, v}]

function mapsUrl(p) {
  if (p.google && p.google.mapsUri) return p.google.mapsUri;
  const q = [p.name, p.branch, p.address].filter(Boolean).join(' ');
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
}

async function renderPlaces() {
  const all = await FoodDB.listPlaces();
  const q = $('#place-search').value.trim().toLowerCase();
  // 快速篩選：狀態、類別、時段、清單裡實際有用到的，依數量排
  const count = (g, v) => all.filter((p) => (p.tags[g] || []).includes(v)).length;
  const quick = [];
  for (const g of ['status', 'category', 'meal', 'list']) {
    const vals = uniq(all.flatMap((p) => p.tags[g] || []));
    const order = g === 'status' ? ['最愛', '想去', '去過'] : g === 'meal' ? MEALS : null;
    vals.sort((a, b) => order ? order.indexOf(a) - order.indexOf(b) : count(g, b) - count(g, a));
    for (const v of vals) quick.push({ g, v });
  }
  const qf = $('#quick-filters');
  qf.innerHTML = '';
  qf.hidden = all.length < 2 || quick.length < 2;
  for (const o of quick) {
    const on = filters.some((f) => f.g === o.g && f.v === o.v);
    qf.append(h('button', { class: 'qchip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', text: (o.v === '最愛' ? '♥ ' : '') + o.v, onclick: () => {
      filters = on ? filters.filter((f) => !(f.g === o.g && f.v === o.v)) : [...filters, o];
      renderPlaces();
    } }));
  }
  const af = $('#active-filters');
  af.innerHTML = '';
  for (const f of filters.filter((x) => !quick.some((o) => o.g === x.g && o.v === x.v))) {
    af.append(h('span', { class: 'chip active tag-' + f.g }, `${TAG_LABEL[f.g]}：${f.v}`,
      h('button', { class: 'x', text: '×', 'aria-label': '移除篩選', onclick: () => { filters = filters.filter((x) => x !== f); renderPlaces(); } })));
  }
  const list = filteredPlaces(all);
  const box = $('#places-list');
  box.innerHTML = '';
  box.append(h('p', { class: 'muted count', text: `${list.length} 個地點${filters.length || q ? `（共 ${all.length}）` : ''}` }));
  if (!all.length) box.append(h('div', { class: 'card empty', text: '還沒有地點。分享影片進來、在收件匣確認後就會出現在這裡。' }));
  const pending = all.filter((p) => p.needsTags).length;
  if (pending) box.append(h('p', { class: 'muted', text: `${pending} 家從 Google 地圖清單匯入的店，AI 正在背景補標籤（每次開 App 補一些）。` }));
  const grid = h('div', { class: 'board' });
  for (const p of list) grid.append(placeTile(p));
  box.append(grid);
  const s = await settings();
  const unmatched = list.filter((p) => !(p.google && p.google.placeId)).length;
  if (s.mapsKey && unmatched) {
    box.append(h('div', { class: 'card' },
      h('p', { class: 'muted', text: `${unmatched} 家還沒對到 Google 地圖，所以還沒有店家照片。可以到每家的「⭐ Google 評分」選對分店，或一次自動對（用第一個搜尋結果）。` }),
      h('button', { text: `自動對到 Google（${Math.min(unmatched, 10)} 家）`, onclick: async (e) => { e.target.disabled = true; await matchMissing(list); } })));
  }
  if (openPlaceId) {
    const p = all.find((x) => x.id === openPlaceId);
    if (p) showPlace(p); else closePlace();
  }
  loadStorePhotos(list);
}

// ---------- 看板 ----------
let openPlaceId = null;
const photoUrls = new Map(); // place.id → object URL（自己的照片）

function ownPhotoUrl(p) {
  if (!p.ownPhoto) return '';
  if (!photoUrls.has(p.id)) photoUrls.set(p.id, URL.createObjectURL(p.ownPhoto));
  return photoUrls.get(p.id);
}

// 封面優先順序：自己指定的 > Google 地圖店家照片 > 分享的截圖／錄影
function coverOf(p) {
  if (p.cover && p.cover.kind === 'url') return { src: p.cover.url, label: '自選', credit: p.cover.from || '' };
  if (p.cover && p.cover.kind === 'blob' && p.cover.blob) {
    if (!photoUrls.has(p.id + ':c')) photoUrls.set(p.id + ':c', URL.createObjectURL(p.cover.blob));
    return { src: photoUrls.get(p.id + ':c'), label: '自選' };
  }
  const g = p.google && p.google.placeId ? FoodMaps.cachedPhoto(p.google.placeId) : undefined;
  if (g && g.uri && !(p.cover && p.cover.kind === 'own')) return { src: g.uri, label: g.owner ? '店家照片' : 'Google 地圖', credit: g.author, creditUri: g.authorUri, google: true };
  if (p.ownPhoto) return { src: ownPhotoUrl(p), label: '我的截圖' };
  return null;
}

const CAT_EMOJI = { 美食: '🍜', 住宿: '🛏', 景點: '🏞', 親子: '🧸', 玩樂體驗: '🎡', 展覽: '🖼', 購物: '🛍', 玩具店: '🧸', 露營: '⛺', 步道: '🥾', 溫泉: '♨️', 汽車: '🚗' };

function placeTile(p) {
  const c = coverOf(p);
  const r = FoodMaps.cachedRating(p);
  const st = (p.tags.status || [])[0];
  const sub = [(p.tags.region || []).slice(-1)[0], (p.tags.item || [])[0]].filter(Boolean).join('・');
  const tile = h('button', { class: 'tile', 'data-place': p.id, onclick: () => { openPlaceId = p.id; showPlace(p); } },
    c ? h('img', { src: c.src, alt: p.name, loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (e) => { e.target.replaceWith(h('div', { class: 'ph', text: CAT_EMOJI[(p.tags.category || [])[0]] || '📍' })); } })
      : h('div', { class: 'ph', text: CAT_EMOJI[(p.tags.category || [])[0]] || '📍' }),
    st && st !== '想去' ? h('span', { class: 'tile-st', text: st === '最愛' ? '♥ 最愛' : '✓ 去過' }) : null,
    r ? h('span', { class: 'tile-rate', text: '★ ' + r.rating.toFixed(1) }) : null,
    p.eventTime ? h('span', { class: 'tile-event', text: '限時' }) : null,
    h('div', { class: 'tile-text' }, h('b', { text: p.name + (p.branch ? ' ' + p.branch : '') }), sub ? h('span', { text: sub }) : null));
  return tile;
}

function showPlace(p) {
  const sheet = $('#place-sheet');
  sheet.innerHTML = '';
  const c = coverOf(p);
  sheet.append(h('div', { class: 'sheet-top' },
    h('button', { class: 'sheet-close', text: '← 返回', onclick: closePlace })));
  if (!c) {
    sheet.append(h('div', { class: 'hero hero-ph' }, h('span', { class: 'hero-emoji', text: CAT_EMOJI[(p.tags.category || [])[0]] || '📍' }),
      h('span', { class: 'hero-label', text: '還沒有照片，可以在下面換封面' })));
  } else {
    sheet.append(h('div', { class: 'hero' }, h('img', { src: c.src, alt: p.name, referrerpolicy: 'no-referrer', onerror: (e) => {
      e.target.closest('.hero').replaceWith(h('div', { class: 'card warn', text: c.label === '自選' ? '這張圖讀不到，有些網站不讓別的 App 直接顯示圖片。請把圖長按存到相簿，再按下面的「從相簿選」。' : '照片讀不到，等一下再試。' }));
    } }),
      h('span', { class: 'hero-label' }, c.label, c.credit ? (c.creditUri ? h('a', { href: c.creditUri, target: '_blank', rel: 'noopener', text: '・' + c.credit }) : '・' + c.credit) : null)));
  }
  sheet.append(placeCard(p));
  if (isFoodPlace(p)) sheet.append(menuBlock(p));
  sheet.append(coverPicker(p));
  sheet.append(placeMore(p));
  sheet.hidden = false;
  document.body.classList.add('sheet-open');
}

function closePlace() {
  openPlaceId = null;
  $('#place-sheet').hidden = true;
  document.body.classList.remove('sheet-open');
}

// 換封面：Google 圖片、Pinterest 搜尋（自己挑）、相簿、圖片網址、用回截圖
function coverPicker(p) {
  const q = [p.name, p.branch, (p.tags.region || []).slice(1).join('')].filter(Boolean).join(' ');
  const save = async (cover, msg) => { p.cover = cover; p.updatedAt = new Date().toISOString(); await FoodDB.putPlace(p); photoUrls.delete(p.id + ':c'); flash(msg); renderPlaces(); };
  const fromGallery = () => {
    pickFiles('image/*', false, async ([f]) => {
      const blob = await FoodPhotos.coverFrom({ blob: f, type: f.type }, [0, 0, 1000, 1000]);
      if (!blob) throw new Error('這張圖讀不到，換一張試試');
      await save({ kind: 'blob', blob }, '已換封面。');
    });
  };
  const fromUrl = () => {
    const wrap = h('div', { class: 'url-row' });
    const i = h('input', { type: 'url', placeholder: '貼上圖片網址（長按圖片 →「複製圖片網址」）' });
    wrap.append(i, h('button', { class: 'primary', text: '用這張', onclick: () => {
      const u = FoodUtil.extractUrls(i.value)[0];
      if (!u) { flash('這不是網址。'); return; }
      let from = ''; try { from = new URL(u).hostname.replace(/^www\./, ''); } catch (_) { /* ignore */ }
      save({ kind: 'url', url: u, from }, '已換封面。');
    } }));
    box.append(wrap);
    i.focus();
  };
  const box = h('section', { class: 'card cover-pick' }, h('h2', { text: '換封面' }),
    h('p', { class: 'muted', text: '在 Google 圖片或 Pinterest 找到這家店的好照片，長按存到相簿再按「從相簿選」，或複製圖片網址貼上。' }),
    h('div', { class: 'actions small' },
      h('a', { class: 'button-like', href: 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(q), target: '_blank', rel: 'noopener', text: '🔍 Google 圖片' }),
      h('a', { class: 'button-like', href: 'https://www.pinterest.com/search/pins/?q=' + encodeURIComponent(q), target: '_blank', rel: 'noopener', text: '🔍 Pinterest' }),
      h('button', { text: '從相簿選', onclick: fromGallery }),
      h('button', { text: '貼上圖片網址', onclick: fromUrl }),
      p.ownPhoto ? h('button', { text: '用我的截圖', onclick: () => save({ kind: 'own' }, '封面改用你的截圖。') }) : null,
      p.cover ? h('button', { text: '恢復自動', onclick: () => save(null, '封面改回自動挑選。') }) : null));
  return box;
}

// 有 Google 金鑰、已對到店家的，背景抓店家照片（不存檔，只在這次開 App 有效）
let photoLoading = false;
async function loadStorePhotos(list) {
  const s = await settings();
  if (!s.mapsKey || photoLoading) return;
  const todo = list.filter((p) => p.google && p.google.placeId && FoodMaps.cachedPhoto(p.google.placeId) === undefined && !(p.cover && p.cover.kind !== 'own'));
  if (!todo.length) return;
  photoLoading = true;
  try {
    for (const p of todo) {
      try {
        await FoodMaps.storePhoto(p.google.placeId, s.mapsKey);
        const old = document.querySelector(`.tile[data-place="${p.id}"]`);
        if (old) old.replaceWith(placeTile(p));
      } catch (err) {
        console.warn('店家照片', p.name, err.message);
        if (/次數用完|權限|金鑰/.test(err.message)) break;
      }
    }
  } finally { photoLoading = false; }
}

async function matchMissing(list) {
  const s = await settings();
  let ok = 0;
  for (const p of list.filter((x) => !(x.google && x.google.placeId)).slice(0, 10)) {
    try {
      const c = (await FoodMaps.search(p, s.mapsKey))[0];
      if (c) { FoodMaps.attach(p, c); await FoodDB.putPlace(p); ok++; }
    } catch (err) { flash('✗ ' + err.message, 5000); break; }
  }
  flash(`對到 ${ok} 家。分店不對的話，點進去按「⭐ Google 評分」重選。`, 5000);
  renderPlaces();
}

// 店家頁：基本資料＋主按鈕 → 菜單 → 換封面 → 編輯／刪除
function placeCard(p) {
  const card = h('article', { class: 'card place' });
  card.append(h('div', { class: 'place-head' },
    h('h2', { text: p.name + (p.branch ? ' ' + p.branch : '') }),
    statusPicker(p)));
  if (p.address) card.append(h('p', { class: 'addr', text: p.address }));
  card.append(ratingBlock(p));
  if (p.eventTime) card.append(h('p', { class: 'event', text: '限時出現：' + p.eventTime }));
  if (p.note) card.append(h('p', { class: 'note', text: '📝 ' + p.note }));
  if (p.needsTags) card.append(h('p', { class: 'muted', text: 'AI 還在補地區、類別、品項…' }));
  const chips = h('div', { class: 'chips' });
  for (const [g] of TAG_GROUPS) {
    if (g === 'status') continue;
    for (const v of p.tags[g] || []) {
      chips.append(h('button', { class: 'chip tag-' + g, text: v, title: '篩選「' + v + '」', onclick: () => { closePlace(); addFilter(g, v); } }));
    }
  }
  card.append(chips);
  const srcs = h('div', { class: 'sources' });
  for (const s of p.sources) {
    srcs.append(s.url
      ? h('a', { href: s.url, target: '_blank', rel: 'noopener', class: 'src' }, `▶ 看影片：${s.platform}${s.creator ? ' @' + s.creator : ''}`)
      : h('span', { class: 'src muted', text: `🖼 ${s.platform}（只有截圖）` }));
  }
  card.append(srcs);
  card.append(h('a', { class: 'button-like primary map-btn wide', href: mapsUrl(p), target: '_blank', rel: 'noopener', text: '📍 在 Google 地圖開啟' }));
  return card;
}

function placeMore(p) {
  const editBox = h('div', { class: 'edit-box', hidden: true });
  return h('section', { class: 'place-more' },
    h('div', { class: 'actions small' },
      h('button', { class: 'quiet', text: '✎ 編輯店名、地址、標籤', onclick: () => {
        editBox.hidden = !editBox.hidden;
        if (!editBox.hidden && !editBox.firstChild) editBox.append(...placeEditor(p));
      } }),
      confirmButton('刪除這個地點', async () => { await FoodDB.deletePlace(p.id); closePlace(); renderPlaces(); }, 'danger quiet')),
    editBox);
}

// ---------- Google 評分 ----------
function stars(r) { return '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r)); }

function ratingBlock(p) {
  const box = h('div', { class: 'rating-box' });
  const draw = (msg) => {
    box.innerHTML = '';
    const r = FoodMaps.cachedRating(p);
    if (r) {
      box.append(h('span', { class: 'rating' }, h('b', { text: r.rating.toFixed(1) }), ' ', h('span', { class: 'stars', text: stars(r.rating) }),
        ` ${r.count.toLocaleString()} 則評論`), h('span', { class: 'muted', text: '・Google 地圖' }));
    } else if (p.google && p.google.placeId && !msg) {
      box.append(h('span', { class: 'muted', text: '已對到 Google 地圖：' + (p.google.name || p.name) }));
    }
    if (msg) box.append(h('span', { class: msg.startsWith('✗') ? 'error' : 'progress', text: msg }));
    box.append(h('button', { class: 'small-btn', text: r ? '重新整理' : '⭐ Google 評分', onclick: fetchRating }));
  };
  const fetchRating = async () => {
    const s = await settings();
    if (!s.mapsKey) { flash('請先到「設定」輸入 Google 地圖金鑰。'); go('settings'); return; }
    draw('查詢中…');
    try {
      if (p.google && p.google.placeId) {
        const c = await FoodMaps.details(p.google.placeId, s.mapsKey);
        FoodMaps.attach(p, c);
        await FoodDB.putPlace(p);
        draw();
        return;
      }
      const list = await FoodMaps.search(p, s.mapsKey);
      if (!list.length) { draw('✗ Google 地圖找不到這家，可以改店名或地址再試。'); return; }
      // 讓你確認是哪一家（同名分店很多時）
      box.innerHTML = '';
      box.append(h('p', { class: 'muted', text: '是哪一家？' }));
      for (const c of list) {
        box.append(h('div', { class: 'gcand' },
          h('div', {}, h('b', { text: c.name }), h('br'), h('span', { class: 'muted', text: c.address }),
            c.rating != null ? h('div', { class: 'rating', text: `${c.rating.toFixed(1)} ${stars(c.rating)}（${c.count.toLocaleString()}）` }) : null),
          h('button', { class: 'primary', text: '是這家', onclick: async () => {
            FoodMaps.attach(p, c);
            p.updatedAt = new Date().toISOString();
            await FoodDB.putPlace(p);
            renderPlaces();
          } })));
      }
      box.append(h('button', { text: '都不是', onclick: () => draw() }));
    } catch (err) {
      draw('✗ ' + ((err && err.message) || err));
    }
  };
  draw();
  return box;
}

// ---------- 地圖 ----------
let gmap = null;
let gmarkers = [];
let ginfo = null;

function filteredPlaces(all) {
  const q = $('#place-search').value.trim().toLowerCase();
  // 同一組（例如兩個類別）是「或」，不同組是「且」
  const groups = uniq(filters.map((f) => f.g));
  return all.filter((p) => groups.every((g) => filters.some((f) => f.g === g && (p.tags[g] || []).includes(f.v)))
    && (!q || [p.name, p.branch, p.address, ...Object.values(p.tags).flat(), ...p.sources.map((s) => s.summary)].join(' ').toLowerCase().includes(q)));
}

async function renderMap() {
  const s = await settings();
  const st = $('#map-status');
  const af = $('#map-filters');
  af.innerHTML = '';
  for (const f of filters) af.append(h('span', { class: 'chip active tag-' + f.g, text: `${TAG_LABEL[f.g]}：${f.v}` }));
  if (filters.length) af.append(h('button', { class: 'link', text: '清除篩選', onclick: () => { filters = []; renderMap(); } }));
  if (!s.mapsKey) { st.textContent = '請先到「設定」輸入 Google 地圖金鑰（Demo Key 就可以）。'; return; }
  const list = filteredPlaces(await FoodDB.listPlaces());
  const located = list.filter((p) => FoodMaps.locationOf(p));
  const missing = list.filter((p) => !FoodMaps.locationOf(p));
  st.textContent = `地圖上 ${located.length} 個地點` + (missing.length ? `，${missing.length} 個還沒定位。` : '。');
  $('#locate-missing').hidden = !missing.length;
  $('#locate-missing').textContent = `定位還沒定位的（${Math.min(missing.length, 10)} 家）`;
  try {
    await FoodMaps.loadMapsJs(s.mapsKey);
    const { Map, InfoWindow } = await google.maps.importLibrary('maps');
    const { AdvancedMarkerElement } = await google.maps.importLibrary('marker');
    if (!gmap) {
      gmap = new Map($('#map'), { center: { lat: 23.7, lng: 121 }, zoom: 7, mapId: 'DEMO_MAP_ID', gestureHandling: 'greedy', clickableIcons: false });
      ginfo = new InfoWindow();
    }
    gmarkers.forEach((m) => { m.map = null; });
    gmarkers = [];
    const bounds = new google.maps.LatLngBounds();
    for (const p of located) {
      const loc = FoodMaps.locationOf(p);
      const m = new AdvancedMarkerElement({ map: gmap, position: loc, title: p.name });
      m.addListener('click', () => {
        const r = FoodMaps.cachedRating(p);
        const div = h('div', { class: 'info' }, h('b', { text: p.name + (p.branch ? ' ' + p.branch : '') }),
          r ? h('div', { text: `${r.rating.toFixed(1)} ${stars(r.rating)}（${r.count.toLocaleString()}）` }) : null,
          h('div', { class: 'muted', text: [...(p.tags.category || []), ...(p.tags.item || []).slice(0, 3)].join('・') }),
          h('a', { href: mapsUrl(p), target: '_blank', rel: 'noopener', text: '📍 開 Google 地圖' }),
          ...(p.sources || []).filter((x) => x.url).slice(0, 2).map((x) => h('a', { href: x.url, target: '_blank', rel: 'noopener', text: '▶ ' + x.platform })));
        ginfo.setContent(div);
        ginfo.open({ map: gmap, anchor: m });
      });
      gmarkers.push(m);
      bounds.extend(loc);
    }
    if (located.length === 1) { gmap.setCenter(FoodMaps.locationOf(located[0])); gmap.setZoom(15); }
    else if (located.length > 1) gmap.fitBounds(bounds, 40);
  } catch (err) {
    st.textContent = '✗ ' + ((err && err.message) || err);
  }
}

// 只定位第一個搜尋結果；同名分店請到地點頁按「⭐ Google 評分」自己選
async function locateMissing() {
  const s = await settings();
  const list = filteredPlaces(await FoodDB.listPlaces()).filter((p) => !FoodMaps.locationOf(p)).slice(0, 10);
  const st = $('#map-status');
  let ok = 0;
  for (const [i, p] of list.entries()) {
    st.textContent = `定位中 ${i + 1}/${list.length}：${p.name}`;
    try {
      const c = p.google && p.google.placeId ? await FoodMaps.details(p.google.placeId, s.mapsKey) : (await FoodMaps.search(p, s.mapsKey))[0];
      if (c) { FoodMaps.attach(p, c); await FoodDB.putPlace(p); ok++; }
    } catch (err) {
      st.textContent = '✗ ' + err.message;
      return;
    }
  }
  flash(`定位了 ${ok} 家。自動定位用第一個搜尋結果，分店不對的話到「地點」按「⭐ Google 評分」重選。`, 6000);
  renderMap();
}

// ---------- 菜單 ----------
const FOOD_CATEGORIES = ['美食', ...OLD_FOOD_CATEGORIES];
function isFoodPlace(p) {
  const c = p.tags.category || [];
  return !c.length || c.some((x) => FOOD_CATEGORIES.includes(x)) || (p.tags.meal || []).length > 0;
}

function menuSearchUrl(p) {
  const region = (p.tags.region || []).slice(1).join(' ');
  return 'https://www.google.com/search?q=' + encodeURIComponent([p.name, p.branch, region, '菜單'].filter(Boolean).join(' '));
}

function menuBlock(p) {
  const box = h('section', { class: 'card menu-box' }, h('h2', { text: '菜單' }));
  const status = h('p', { class: 'progress', hidden: true });
  const run = async (label, fn) => {
    const s = await settings();
    if (!s.key) { flash('請先到「設定」輸入 Gemini 金鑰。'); return; }
    status.hidden = false; status.textContent = label;
    try {
      const out = await fn(s);
      p.menus = p.menus || [];
      p.menus.unshift(Object.assign({ id: FoodDB.newId(), fetchedAt: new Date().toISOString() }, out));
      p.updatedAt = new Date().toISOString();
      await FoodDB.putPlace(p);
      flash(out.found && out.items.length ? `找到 ${out.items.length} 個品項。` : '沒找到菜單，詳情看下面說明。');
      renderPlaces();
    } catch (err) {
      status.textContent = '✗ ' + ((err && err.message) || err);
      status.className = 'error';
    }
  };
  const pick = () => {
    pickFiles('image/*', true, (files) => run('AI 讀菜單截圖中…', async (s) => Object.assign(
      await FoodAI.readMenuImages(files, p, { key: s.key, model: s.model }), { kind: 'screenshot', sources: [] })));
  };
  box.append(h('div', { class: 'actions small' },
    h('button', { text: 'AI 上網找', onclick: () => run('AI 上網找菜單中…（約 10 到 30 秒）', async (s) => Object.assign(
      await FoodAI.findMenu(p, { key: s.key, model: s.menuModel }), { kind: 'web' })) }),
    h('button', { text: '讀菜單截圖', onclick: pick }),
    h('a', { class: 'button-like', href: menuSearchUrl(p), target: '_blank', rel: 'noopener', text: '自己搜尋' })));
  if (!(p.menus || []).length) box.append(h('p', { class: 'muted', text: '還沒有菜單。「AI 上網找」會搜尋網路上的菜單；在 Google 地圖截了菜單照片的話，用「讀菜單截圖」最準。' }));
  box.append(status);

  for (const m of p.menus || []) {
    const kind = m.kind === 'screenshot' ? '截圖' : 'AI 上網找';
    const det = h('details', { class: 'menu' },
      h('summary', {}, `菜單（${kind}，${fmtTime(m.fetchedAt)} 查詢${m.updated ? '，資料日期 ' + m.updated : ''}）`, h('span', { class: 'n', text: ` ${m.items.length} 項` })));
    if (m.items.length) {
      let section = null;
      const ul = h('ul', { class: 'menu-items' });
      for (const it of m.items) {
        if (it.section && it.section !== section) { section = it.section; ul.append(h('li', { class: 'menu-sec', text: section })); }
        ul.append(h('li', {}, h('span', { text: it.name }), h('span', { class: 'price', text: it.price || '' })));
      }
      det.append(ul);
    }
    if (m.note) det.append(h('p', { class: 'muted', text: m.note }));
    det.append(h('p', { class: 'muted', text: '菜單可能不是最新的，價格以店家現場為準。' }));
    if ((m.sources || []).length) {
      det.append(h('div', { class: 'sources' }, ...m.sources.map((s) => h('a', { href: s.url, target: '_blank', rel: 'noopener', class: 'src', text: '來源：' + (s.title || '網頁') }))));
    }
    det.append(confirmButton('刪除這份菜單', async () => { p.menus = p.menus.filter((x) => x.id !== m.id); await FoodDB.putPlace(p); renderPlaces(); }));
    box.append(det);
  }
  return box;
}

// 已存地點的編輯：店名、分店、地址、限時時間、標籤
function placeEditor(p) {
  const save = async () => { p.updatedAt = new Date().toISOString(); await FoodDB.putPlace(p); };
  const field = (key, ph, resetsGoogle) => {
    const i = h('input', { value: p[key] || '', placeholder: ph });
    i.addEventListener('change', async () => {
      const v = i.value.trim();
      if (v === (p[key] || '')) return;
      if (key === 'name' && p.name) p.aliases = uniq([...(p.aliases || []), p.name]);
      p[key] = v;
      if (resetsGoogle && p.google) {
        delete p.google;
        flash('店名或地址改了，Google 對應已重設，請重按「⭐ Google 評分」選一次。', 5000);
      }
      await save();
    });
    return h('label', { class: 'field' }, ph, i);
  };
  return [
    h('div', { class: 'grid2' }, field('name', '店名', true), field('branch', '分店', true)),
    field('address', '地址', true),
    field('eventTime', '限時出現（餐車、市集才需要）', false),
    tagEditor(p.tags, () => save()),
    h('button', { class: 'primary', text: '完成', onclick: () => renderPlaces() }),
  ];
}

function statusPicker(p) {
  const sel = h('select', { class: 'status-pick' }, ...STATUSES.map((s) => h('option', { value: s, text: s })));
  sel.value = (p.tags.status || [])[0] || '想去';
  sel.addEventListener('change', async () => { p.tags.status = [sel.value]; p.updatedAt = new Date().toISOString(); await FoodDB.putPlace(p); });
  return sel;
}

function addFilter(g, v) {
  if (!filters.some((f) => f.g === g && f.v === v)) filters.push({ g, v });
  go('places');
}

// ---------- 標籤 ----------
async function renderTags() {
  const all = await FoodDB.listPlaces();
  const box = $('#tags-list');
  box.innerHTML = '';
  if (!all.length) { box.append(h('div', { class: 'card empty', text: '還沒有標籤。存了地點以後，這裡會依地區、類別、品項、情境等列出所有標籤。' })); return; }
  for (const [g, label] of TAG_GROUPS) {
    const counts = new Map();
    for (const p of all) for (const v of p.tags[g] || []) counts.set(v, (counts.get(v) || 0) + 1);
    if (!counts.size) continue;
    const sec = h('section', { class: 'card' }, h('h2', { text: label }));
    const chips = h('div', { class: 'chips' });
    [...counts.entries()].sort((a, b) => b[1] - a[1]).forEach(([v, n]) => {
      chips.append(h('button', { class: 'chip tag-' + g, onclick: () => { filters = [{ g, v }]; go('places'); } }, v, h('span', { class: 'n', text: n })));
    });
    sec.append(chips);
    box.append(sec);
  }
}

// ---------- 設定 ----------
async function renderSettings() {
  const s = await settings();
  $('#gemini-key').value = s.key;
  $('#gemini-model').value = s.model;
  $('#auto-analyze').checked = s.auto;
  $('#menu-model').value = s.menuModel;
  $('#maps-key').value = s.mapsKey;
  $('#drive-client').value = await FoodDB.getSetting('driveClientId', '');
  $('#drive-remind').checked = await FoodDB.getSetting('driveRemind', true);
  renderBackupInfo();
  $('#key-status').textContent = s.key ? '已有金鑰。' : '還沒輸入金鑰。';
}

async function saveKey() {
  const key = $('#gemini-key').value.trim();
  const model = $('#gemini-model').value.trim() || DEFAULT_MODEL;
  await FoodDB.setSetting('geminiKey', key);
  await FoodDB.setSetting('geminiModel', model);
  await FoodDB.setSetting('autoAnalyze', $('#auto-analyze').checked);
  await FoodDB.setSetting('menuModel', $('#menu-model').value.trim() || DEFAULT_MENU_MODEL);
  await FoodDB.setSetting('mapsKey', $('#maps-key').value.trim());
  const st = $('#key-status');
  if (!key) { st.textContent = '已清除金鑰。'; return; }
  st.textContent = '測試中…';
  try {
    await FoodAI.testKey(key);
    st.textContent = '✓ 金鑰可以用。';
    st.className = 'ok';
    processQueue();
  } catch (err) {
    st.textContent = '✗ ' + err.message;
    st.className = 'error';
  }
}

// 備份：截圖、封面照、菜單截圖都一起存（轉成文字放進 JSON）。錄影分析完就不留在手機，所以備份裡也沒有。
function blobToData(b) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
}
async function packBlobs(v) {
  if (v instanceof Blob) return { __blob: true, type: v.type, data: await blobToData(v) };
  if (Array.isArray(v)) return Promise.all(v.map(packBlobs));
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = await packBlobs(x);
    return o;
  }
  return v;
}
async function unpackBlobs(v) {
  if (v && v.__blob && typeof v.data === 'string') return (await fetch(v.data)).blob();
  if (Array.isArray(v)) return Promise.all(v.map(unpackBlobs));
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = await unpackBlobs(x);
    return o;
  }
  return v;
}

async function buildBackup() {
  const places = await FoodDB.listPlaces();
  const shares = await FoodDB.listShares();
  const nImg = shares.reduce((n, s) => n + (s.files || []).filter((f) => f.blob).length, 0);
  const data = { app: 'foodsave', version: APP_VERSION, backupFormat: 2, exportedAt: new Date().toISOString(),
    places: await packBlobs(places), shares: await packBlobs(shares) };
  return { blob: new Blob([JSON.stringify(data)], { type: 'application/json' }), nImg, name: `foodsave-backup-${new Date().toISOString().slice(0, 10)}.json` };
}

async function exportBackup() {
  flash('打包備份中（含截圖），照片多的話要等一下…', 10000);
  const { blob, nImg } = await buildBackup();
  const a = h('a', { href: URL.createObjectURL(blob), download: `foodsave-backup-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove();
  flash(`已匯出備份檔（${fmtSize(blob.size)}，含 ${nImg} 張截圖）。記得存到雲端硬碟。`, 6000);
}
// ---------- Google 雲端硬碟備份 ----------
async function driveSettings() {
  return { clientId: await FoodDB.getSetting('driveClientId', ''), folder: await FoodDB.getSetting('driveFolder', '') };
}
function driveStatus(t, cls = 'muted') { const el = $('#drive-status'); el.textContent = t; el.className = cls; }

async function driveBackup({ auto } = {}) {
  const ds = await driveSettings();
  if (!ds.clientId) { go('settings'); driveStatus('請先貼上用戶端 ID。', 'error'); return; }
  try {
    const tokenP = FoodDrive.getToken(ds.clientId); // 先開登入視窗（要在按鈕當下）
    flash('打包備份中（含截圖）…', 15000);
    const [{ blob, nImg, name }] = await Promise.all([buildBackup(), tokenP]);
    flash(`上傳到雲端硬碟中（${fmtSize(blob.size)}）…`, 60000);
    const r = await FoodDrive.upload(blob, name.replace('.json', `-${new Date().toTimeString().slice(0, 5).replace(':', '')}.json`), ds);
    await FoodDB.setSetting('driveFolder', r.folder);
    await FoodDB.setSetting('lastBackupAt', new Date().toISOString());
    flash(`已備份到雲端硬碟「${FoodDrive.FOLDER}」資料夾（${fmtSize(blob.size)}，含 ${nImg} 張截圖）。`, 6000);
    renderBackupInfo();
    $('#backup-remind').hidden = true;
  } catch (err) {
    flash('✗ ' + err.message, 8000);
    driveStatus('✗ ' + err.message, 'error');
  }
}

async function driveRestoreList() {
  const ds = await driveSettings();
  if (!ds.clientId) { driveStatus('請先貼上用戶端 ID。', 'error'); return; }
  const box = $('#drive-files');
  box.innerHTML = '';
  try {
    driveStatus('讀取雲端硬碟…');
    const r = await FoodDrive.list(ds);
    await FoodDB.setSetting('driveFolder', r.folder);
    driveStatus(r.files.length ? '選一個備份還原（只會新增或補回，不會刪掉手機上的資料）：' : '雲端硬碟裡還沒有備份。');
    for (const f of r.files) {
      box.append(h('button', { class: 'kw-cand', onclick: async () => {
        try {
          driveStatus('下載中…');
          const blob = await FoodDrive.download(f.id, ds);
          await importBackup(blob);
          driveStatus('已還原「' + f.name + '」。', 'ok');
          box.innerHTML = '';
        } catch (err) { driveStatus('✗ ' + err.message, 'error'); }
      } }, h('b', { text: f.name }), h('span', { text: `${fmtTime(f.createdTime)}・${fmtSize(Number(f.size) || 0)}` })));
    }
  } catch (err) { driveStatus('✗ ' + err.message, 'error'); }
}

async function renderBackupInfo() {
  const last = await FoodDB.getSetting('lastBackupAt', '');
  const el = $('#backup-last');
  if (el) el.textContent = last ? '上次備份到雲端硬碟：' + fmtTime(last) : '還沒備份到雲端硬碟。';
}

// 每週提醒：網頁 App 沒辦法在背景偷偷上傳（Google 登入要你按一下），所以開 App 時超過 7 天就提醒
async function checkBackupRemind() {
  const ds = await driveSettings();
  if (!ds.clientId || !(await FoodDB.getSetting('driveRemind', true))) return;
  if (!(await FoodDB.listPlaces()).length) return;
  const last = await FoodDB.getSetting('lastBackupAt', '');
  const days = last ? (Date.now() - Date.parse(last)) / 86400000 : 99;
  if (days >= 7) {
    const b = $('#backup-remind');
    $('#backup-remind-text').textContent = last ? `已經 ${Math.floor(days)} 天沒備份了。` : '還沒備份到雲端硬碟。';
    b.hidden = false;
  }
}

async function importBackup(file) {
  try {
    flash('讀取備份中…', 10000);
    const data = JSON.parse(await file.text());
    if (data.app !== 'foodsave') throw new Error('這不是吃喝玩樂地圖的備份檔');
    const places = await unpackBlobs(data.places || []);
    const shares = await unpackBlobs(data.shares || []);
    for (const p of places) await FoodDB.putPlace(p);
    let n = 0;
    for (const s of shares) {
      const cur = await FoodDB.getShare(s.id);
      if (!cur) { await FoodDB.putShare(s); n += (s.files || []).filter((f) => f.blob).length; continue; }
      // 手機上已經有這一筆：只把手機上缺的截圖補回來
      let changed = false;
      (cur.files || []).forEach((f, i) => { const b = (s.files || [])[i]; if (!f.blob && b && b.blob) { f.blob = b.blob; changed = true; n++; } });
      if (changed) await FoodDB.putShare(cur);
    }
    flash(`已匯入 ${places.length} 個地點${n ? `、${n} 張截圖` : ''}。`, 6000);
    renderAll();
  } catch (err) {
    flash('匯入失敗：' + err.message, 6000);
  }
}

async function backfillPhotos() {
  const places = (await FoodDB.listPlaces()).filter((p) => !p.ownPhoto);
  if (!places.length) return;
  const shares = await FoodDB.listShares();
  let n = 0;
  for (const p of places) {
    for (const src of p.sources || []) {
      const s = shares.find((x) => x.id === src.shareId);
      // 一支影片介紹好幾家時，截圖不一定是這家，就不拿來當封面
      if (!s || (s.drafts || []).length > 1) continue;
      const file = (s.files || []).find((f) => f.blob && /^image\//.test(f.type || ''));
      if (!file) continue;
      p.ownPhoto = await FoodPhotos.coverFrom(file, null);
      if (p.ownPhoto) { await FoodDB.putPlace(p); n++; break; }
    }
  }
  if (n && !$('#view-places').hidden) renderPlaces();
}

// v0.3.1：舊地點的封面是直接取截圖上半部，常帶到字幕和按鈕；請 AI 重挑一次。
// 你自己選過封面的（相簿、網址、「用我的截圖」）一律不動。
async function repickCovers() {
  const s = await settings();
  if (!s.key || !navigator.onLine) return;
  const places = (await FoodDB.listPlaces()).filter((p) => !p.cover && !p.ownPhotoAI && !p.coverTried);
  if (!places.length) return;
  const shares = await FoodDB.listShares();
  const done = new Set();
  let n = 0, calls = 0;
  for (const p of places) {
    if (done.has(p.id)) continue;
    const src = (p.sources || []).map((x) => shares.find((sh) => sh.id === x.shareId)).find((sh) => sh && (sh.files || []).some((f) => f.blob && /^image\//.test(f.type || '')));
    if (!src) { p.coverTried = true; await FoodDB.putPlace(p); continue; }
    if (calls >= 8) break; // 每次開 App 最多問 8 次，省免費額度
    const imgs = src.files.filter((f) => f.blob && /^image\//.test(f.type || ''));
    const group = places.filter((x) => !done.has(x.id) && (x.sources || []).some((y) => y.shareId === src.id));
    let covers;
    try { calls++; covers = await FoodAI.pickCovers(imgs.map((f) => f.blob), group.map((x) => x.name), { key: s.key, model: s.model }); }
    catch (err) { console.warn('重挑封面', err.message); return; }
    for (const x of group) {
      done.add(x.id);
      const c = covers.find((k) => sameName([x.name, ...(x.aliases || [])], k.name)) || (group.length === 1 ? covers[0] : null);
      if (!c) { x.coverTried = true; await FoodDB.putPlace(x); continue; }
      const f = c.media >= 0 ? imgs[c.media] : null;
      x.ownPhoto = f ? await FoodPhotos.coverFrom(f, c.box) : null;
      x.ownPhotoAI = true;
      photoUrls.delete(x.id);
      await FoodDB.putPlace(x);
      n++;
    }
  }
  if (n && !$('#view-places').hidden && !openPlaceId) renderPlaces();
}

// ---------- 匯入 Google 地圖清單裡的店 ----------
const FAVORITE_LIST = /^(我的最愛|最愛|favou?rites?|お気に入り)$/i;

async function importListPlaces(lists) {
  const places = await FoodDB.listPlaces();
  const now = new Date().toISOString();
  let added = 0, updated = 0, skipped = 0;
  for (const { list, places: rows } of lists) {
    for (const r of rows) {
      const found = places.find((p) => sameName([p.name, ...(p.aliases || [])], r.title) || (r.url && p.google && p.google.mapsUri === r.url));
      if (found) {
        found.tags.list = uniq([...(found.tags.list || []), list]);
        if (FAVORITE_LIST.test(list)) found.tags.status = ['最愛'];
        if (r.note && !(found.note || '').includes(r.note)) found.note = [found.note, r.note].filter(Boolean).join('\n');
        if (!found.google && r.url) found.google = { mapsUri: r.url };
        found.updatedAt = now;
        await FoodDB.putPlace(found);
        updated++;
        continue;
      }
      const tags = emptyTags();
      tags.list = [list];
      tags.status = [FAVORITE_LIST.test(list) ? '最愛' : '想去'];
      tags.source = ['Google 地圖清單'];
      const p = {
        id: FoodDB.newId(), name: r.title, branch: '', address: '', aliases: [r.title], tags,
        note: [r.note, r.comment].filter(Boolean).join('\n'),
        sources: [{ platform: 'Google 地圖清單', url: r.url || '', summary: '從「' + list + '」匯入', savedAt: now }],
        google: r.url ? { mapsUri: r.url } : undefined,
        needsTags: true, createdAt: now, updatedAt: now,
      };
      places.push(p);
      await FoodDB.putPlace(p);
      added++;
    }
  }
  return { added, updated, skipped };
}

// 背景補標籤：先對到 Google 地圖（拿地址、之後才有店家照片和評分），再請 AI 一次補 20 家。
// 每次開 App 最多對 20 家、問 AI 5 次，省 Demo Key 和免費額度，剩下的下次開 App 再補。
let enriching = false;
async function enrichImported() {
  if (enriching) return;
  const s = await settings();
  if (!s.key || !navigator.onLine) return;
  enriching = true;
  try {
    let todo = (await FoodDB.listPlaces()).filter((p) => p.needsTags);
    if (!todo.length) return;
    if (s.mapsKey) {
      let n = 0;
      for (const p of todo) {
        if (n >= 20) break;
        if (p.google && p.google.placeId) continue;
        n++;
        try {
          const c = (await FoodMaps.search(p, s.mapsKey))[0];
          if (c && (sameName([p.name], c.name) || normName(c.name).includes(normName(p.name)) || normName(p.name).includes(normName(c.name)))) {
            const keep = p.google && p.google.mapsUri;
            FoodMaps.attach(p, c);
            if (keep && !p.google.mapsUri) p.google.mapsUri = keep;
            await FoodDB.putPlace(p);
          }
        } catch (err) { console.warn('對 Google', err.message); break; }
      }
    }
    for (let round = 0; round < 5 && todo.length; round++) {
      const batch = todo.slice(0, 20);
      todo = todo.slice(20);
      let out;
      try {
        out = await FoodAI.tagPlaces(batch.map((p) => ({ name: p.name, address: p.address, list: (p.tags.list || []).join('、'), note: p.note })), { key: s.key, model: s.model });
      } catch (err) { console.warn('補標籤', err.message); break; }
      for (const [i, p] of batch.entries()) {
        const a = out.find((x) => x.i === i);
        p.needsTags = false;
        if (a && a.sure) {
          const t = p.tags;
          const fill = (g, v) => { if (!(t[g] || []).length && v.length) t[g] = v; };
          fill('region', uniq([a.country, a.city, a.district]));
          fill('category', uniq([a.category]));
          fill('item', uniq(a.items || []));
          fill('meal', MEALS.filter((m) => (a.meals || []).includes(m)));
          fill('scene', uniq(a.scenes || []));
          fill('price', a.price && a.price !== '不確定' ? [a.price] : []);
        }
        await FoodDB.putPlace(p);
      }
      if (!$('#view-places').hidden && !openPlaceId) renderPlaces();
    }
  } finally { enriching = false; }
}

// ---------- 我的清單（Google 地圖） ----------
async function loadLists() { MY_LISTS = await FoodDB.getSetting('myLists', []); }

async function saveLists(lists) {
  MY_LISTS = uniq(lists);
  await FoodDB.setSetting('myLists', MY_LISTS);
  renderLists();
}

function renderLists() {
  const box = $('#my-lists');
  box.innerHTML = '';
  if (!MY_LISTS.length) { box.append(h('p', { class: 'muted', text: '還沒有清單。' })); return; }
  const chips = h('div', { class: 'chips' });
  for (const l of MY_LISTS) {
    chips.append(h('span', { class: 'chip tag-list' }, l,
      h('button', { class: 'x', text: '×', 'aria-label': '移除 ' + l, onclick: () => saveLists(MY_LISTS.filter((x) => x !== l)) })));
  }
  box.append(chips);
}

// 從 Takeout 匯出檔讀清單名稱：每個清單是一個 CSV，檔名就是清單名稱
async function importListNames() {
  const files = [...$('#lists-files').files];
  const out = $('#lists-import');
  if (!files.length) return;
  out.textContent = '讀取中…';
  try {
    const { csvs } = await Takeout.inspect(files);
    const found = csvs.map((c) => ({ name: c.name.split('/').pop().replace(/\.csv$/i, ''), rows: c.rowCount }))
      .filter((x) => x.name);
    if (!found.length) { out.textContent = '這個檔案裡沒有找到清單（CSV）。請確認 Takeout 有勾「已儲存」或「地圖（你的地點）」。'; return; }
    out.innerHTML = '';
    out.append(h('p', { text: `找到 ${found.length} 個清單，勾選要匯入的：` }));
    const boxes = found.map((x) => {
      const cb = h('input', { type: 'checkbox' });
      cb.checked = true;
      out.append(h('label', { class: 'check' }, cb, `${x.name}（${x.rows} 個地點）`, MY_LISTS.includes(x.name) ? h('span', { class: 'muted', text: '已有' }) : null));
      return [cb, x.name];
    });
    const withPlaces = h('input', { type: 'checkbox' });
    withPlaces.checked = true;
    out.append(h('label', { class: 'check' }, withPlaces, '清單裡的店也一起匯入（AI 會在背景補地區、類別、品項）'));
    out.append(h('button', { class: 'primary', text: '匯入', onclick: async (e) => {
      e.target.disabled = true;
      const picked = boxes.filter(([cb]) => cb.checked).map(([, n]) => n);
      // 已經有的清單也可以再勾一次匯入裡面的店
      await saveLists([...MY_LISTS, ...picked]);
      if (!withPlaces.checked) { out.innerHTML = ''; flash(`已匯入 ${picked.length} 個清單名稱。`); return; }
      const lists = (await Takeout.readLists(files)).filter((l) => picked.includes(l.list));
      const r = await importListPlaces(lists);
      out.innerHTML = '';
      out.append(h('p', { class: 'ok', text: `已匯入 ${picked.length} 個清單：新增 ${r.added} 家，已存過的 ${r.updated} 家補上清單標籤${r.skipped ? `，${r.skipped} 列沒有店名略過` : ''}。AI 正在背景補標籤，可以先去「地點」看。` }));
      renderPlaces();
      enrichImported();
    } }));
  } catch (err) {
    out.textContent = '讀不了：' + (err.message || err);
  }
}

async function inspectTakeout() {
  const files = [...$('#takeout-files').files];
  const out = $('#takeout-result');
  if (!files.length) return;
  out.textContent = '讀取中…';
  try {
    const { csvs, others } = await Takeout.inspect(files);
    out.innerHTML = '';
    out.append(h('p', { text: `找到 ${csvs.length} 個 CSV，共 ${csvs.reduce((s, c) => s + c.rowCount, 0)} 列。` }));
    const lines = [`Takeout 欄位報告（吃喝玩樂地圖 v${APP_VERSION}）`, `CSV 數：${csvs.length}`];
    for (const c of csvs) lines.push(`- ${c.name}：${c.rowCount} 列；欄位：${c.header.map((x, i) => `${x}（有填 ${c.filled[i]}）`).join('、')}`);
    if (others.length) lines.push('其他檔案：' + others.join('、'));
    out.append(h('button', { class: 'primary', text: '複製欄位報告', onclick: () => copyText(lines.join('\n')) }));
    out.append(h('pre', { text: lines.join('\n') }));
  } catch (err) {
    out.textContent = '讀不了：' + (err.message || err);
  }
}

// ---------- 分頁 ----------
function go(view) {
  if (view !== 'places') closePlace();
  for (const v of ['inbox', 'places', 'map', 'tags', 'settings']) $('#view-' + v).hidden = v !== view;
  $$('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.go === view));
  if (view === 'inbox') renderInbox();
  if (view === 'places') renderPlaces();
  if (view === 'tags') renderTags();
  if (view === 'map') renderMap();
  if (view === 'settings') renderSettings();
  window.scrollTo(0, 0);
}
function renderAll() { renderInbox(); renderPlaces(); renderTags(); }

// ---------- 安裝 ----------
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; $('#install-btn').hidden = false; });

// ---------- 啟動 ----------
// 自訂樣式的選檔按鈕：顯示選了什麼
document.addEventListener('change', (e) => {
  const i = e.target;
  if (!(i instanceof HTMLInputElement) || i.type !== 'file') return;
  const span = i.parentElement && i.parentElement.querySelector('.file-name');
  if (span) span.textContent = i.files.length ? (i.files.length === 1 ? i.files[0].name : `已選 ${i.files.length} 個檔案`) : '';
});

async function init() {
  $('#ver').textContent = 'v' + APP_VERSION;
  $('#changelog').append(...CHANGELOG.map(([v, d, t]) => h('p', {}, h('b', { text: `v${v}（${d}）` }), '：' + t)));
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
  $('#manual-save').addEventListener('click', saveManual);
  $('#place-search').addEventListener('input', () => renderPlaces());
  $('#save-key').addEventListener('click', saveKey);
  $('#save-maps-key').addEventListener('click', async () => {
    await FoodDB.setSetting('mapsKey', $('#maps-key').value.trim());
    $('#maps-key-status').textContent = $('#maps-key').value.trim() ? '已儲存。到「地點」按「⭐ Google 評分」試試看。' : '已清除。';
  });
  $('#locate-missing').addEventListener('click', locateMissing);
  $('#lists-files').addEventListener('change', importListNames);
  $('#list-add').addEventListener('click', () => {
    const v = $('#list-new').value.trim();
    if (v) { saveLists([...MY_LISTS, ...v.split(/[,，、]+/)]); $('#list-new').value = ''; }
  });
  $('#export-backup').addEventListener('click', exportBackup);
  $('#drive-save').addEventListener('click', async () => {
    const v = $('#drive-client').value.trim();
    if (v && !/\.apps\.googleusercontent\.com$/.test(v)) { driveStatus('這看起來不是用戶端 ID，應該以 .apps.googleusercontent.com 結尾。', 'error'); return; }
    await FoodDB.setSetting('driveClientId', v);
    driveStatus(v ? '已儲存。按「備份到雲端硬碟」試一次，第一次會請你登入並允許。' : '已清除。', v ? 'ok' : 'muted');
  });
  $('#drive-backup').addEventListener('click', () => driveBackup());
  $('#drive-restore').addEventListener('click', driveRestoreList);
  $('#drive-remind').addEventListener('change', (e) => FoodDB.setSetting('driveRemind', e.target.checked));
  $('#backup-remind-go').addEventListener('click', () => driveBackup());
  $('#backup-remind-later').addEventListener('click', async () => {
    $('#backup-remind').hidden = true;
    await FoodDB.setSetting('lastBackupAt', new Date(Date.now() - 4 * 86400000).toISOString()); // 3 天後再提醒
  });
  checkBackupRemind();
  // 先載好 Google 登入，按備份時才不會被當成「不是你按的」而擋掉登入視窗
  FoodDB.getSetting('driveClientId', '').then((id) => { if (id && navigator.onLine) FoodDrive.loadGis().catch(() => {}); });
  $('#import-backup').addEventListener('change', (e) => e.target.files[0] && importBackup(e.target.files[0]));
  $('#takeout-files').addEventListener('change', inspectTakeout);
  $('#install-btn').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('#install-btn').hidden = true;
  });

  await loadLists();
  renderLists();
  // v0.2.7：甜點、咖啡、飲料、酒吧併入「美食」，原本的類別改記在品項
  for (const p of await FoodDB.listPlaces()) {
    const cat = p.tags.category || [];
    const old = cat.filter((c) => OLD_FOOD_CATEGORIES.includes(c));
    if (old.length) {
      p.tags.category = uniq([...cat.filter((c) => !OLD_FOOD_CATEGORIES.includes(c)), '美食']);
      p.tags.item = uniq([...old, ...(p.tags.item || [])]);
      await FoodDB.putPlace(p);
    }
  }
  for (const s of await FoodDB.listShares()) {
    let changed = false;
    for (const d of s.drafts || []) {
      if (!d.tags) continue;
      const cat = d.tags.category || [];
      const old = cat.filter((c) => OLD_FOOD_CATEGORIES.includes(c));
      if (old.length) {
        d.tags.category = uniq([...cat.filter((c) => !OLD_FOOD_CATEGORIES.includes(c)), '美食']);
        d.tags.item = uniq([...old, ...(d.tags.item || [])]);
        changed = true;
      }
    }
    if (changed) await FoodDB.putShare(s);
  }
  // v0.3.0：已存的地點從原本分享的截圖補封面（沒有 AI 標的位置，就取截圖上半部）
  backfillPhotos().then(repickCovers).then(enrichImported).catch((e) => console.warn('背景工作', e));
  // v0.1 留下的舊紀錄沒有狀態，當成新的
  for (const s of await FoodDB.listShares()) {
    if (!s.status) { s.status = 'new'; s.updatedAt = s.receivedAt; await FoodDB.putShare(s); }
    // 上次分析到一半就關掉 App 的，重新排隊
    else if (s.status === 'analyzing') { s.status = 'new'; await FoodDB.putShare(s); }
  }

  const params = new URLSearchParams(location.search);
  if (params.get('shared')) {
    flash('收到分享了 ✓');
    history.replaceState(null, '', location.pathname);
  }
  go('inbox');
  processQueue();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) processQueue(); });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch((err) => console.error('SW 註冊失敗', err));
  }
}

init();
